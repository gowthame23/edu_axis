import { afterEach, describe, expect, it, vi } from 'vitest';
import { studentSelfOnly } from '../middleware/tenantGuards.js';
import { safeJsonErrors } from '../middleware/safeJsonErrors.js';
import { boundedInt } from '../utils/boundedInt.js';
import enrollmentRouter from '../routes/enrollmentRoutes.js';
import { login } from '../controllers/authController.js';
import { updateEnrollment } from '../controllers/enrollmentController.js';
import { getQuiz, startQuizAttempt } from '../controllers/quizController.js';
import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';

const createRes = () => {
  const res = { statusCode: 200 };
  res.status = vi.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn((data) => {
    res.body = data;
    return res;
  });
  return res;
};

afterEach(() => vi.restoreAllMocks());

const me = '65000000000000000000000a';
const classmate = '65000000000000000000000b';

describe('A student can only open their own records', () => {
  it('stops a student asking for a classmate', () => {
    const next = vi.fn();
    studentSelfOnly()(
      { params: { studentId: classmate }, user: { _id: me, role: 'student' } },
      {},
      next,
    );
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('lets a student open their own record', () => {
    const next = vi.fn();
    studentSelfOnly()(
      { params: { studentId: me }, user: { _id: me, role: 'student' } },
      {},
      next,
    );
    expect(next).toHaveBeenCalledWith();
  });

  it('keeps teachers out of what a student wrote about them', () => {
    const next = vi.fn();
    studentSelfOnly('studentId', ['admin'])(
      { params: { studentId: classmate }, user: { _id: me, role: 'teacher' } },
      {},
      next,
    );
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
});

describe('Marks can only be changed by staff', () => {
  it('refuses a student who tries to edit an enrollment', () => {
    const layer = enrollmentRouter.stack.find(
      (l) => l.route?.path === '/:enrollmentId' && l.route.methods.put,
    );
    // The first guard on the route is the role check.
    const guard = layer.route.stack[0].handle;
    const next = vi.fn();
    guard({ user: { _id: me, role: 'student' } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it('refuses a teacher who does not teach the course', async () => {
    vi.spyOn(Enrollment, 'findOne').mockReturnValue({
      select: () => ({ lean: async () => ({ courseId: 'course-1' }) }),
    });
    vi.spyOn(Course, 'exists').mockResolvedValue(null);
    const update = vi.spyOn(Enrollment, 'findOneAndUpdate');
    const res = createRes();
    await updateEnrollment(
      {
        params: { enrollmentId: 'enr-1' },
        body: { marks: 100 },
        user: { _id: me, role: 'teacher', schoolId: 'school-a' },
        schoolId: 'school-a',
      },
      res,
    );
    expect(res.statusCode).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });
});

describe('Quiz answers stay hidden from students', () => {
  const quiz = {
    _id: 'quiz-1',
    duration: 10,
    questions: [{ question: '2+2?', options: ['3', '4'], correctAnswer: '4' }],
  };

  it('getQuiz leaves out the correct answers for a student', async () => {
    vi.spyOn(Quiz, 'findOne').mockReturnValue({
      populate: () => ({ lean: async () => structuredClone(quiz) }),
    });
    const res = createRes();
    await getQuiz(
      { params: { quizId: 'quiz-1' }, user: { _id: me, role: 'student', schoolId: 's' } },
      res,
    );
    expect(res.body.data.questions[0].correctAnswer).toBeUndefined();
    expect(res.body.data.questions[0].question).toBe('2+2?');
  });

  it('starting an attempt uses the student\'s own id and hides answers', async () => {
    vi.spyOn(Quiz, 'findOne').mockResolvedValue(structuredClone(quiz));
    const save = vi
      .spyOn(QuizAttempt.prototype, 'save')
      .mockImplementation(async function () {
        return this;
      });
    const res = createRes();
    await startQuizAttempt(
      {
        body: { quizId: 'quiz-1', studentId: classmate, courseId: 'c' },
        user: { _id: me, role: 'student', schoolId: 's' },
      },
      res,
    );
    expect(res.statusCode).toBe(201);
    expect(String(save.mock.contexts[0].studentId)).toBe(me);
    expect(res.body.data.questions[0].correctAnswer).toBeUndefined();
  });
});

describe('Bad input gets a clear 400, never internal error text', () => {
  const run = (status, body) => {
    const res = createRes();
    const sent = {};
    res.json = vi.fn((b) => {
      sent.body = b;
      return res;
    });
    safeJsonErrors({ method: 'GET', originalUrl: '/x' }, res, () => {});
    res.status(status);
    res.json(body);
    return { res, sent };
  };

  it('turns a database cast error into a 400', () => {
    const { res, sent } = run(500, {
      success: false,
      message: 'Server error',
      error: 'Cast to ObjectId failed for value "-1"',
    });
    expect(res.statusCode).toBe(400);
    expect(sent.body.error).toBeUndefined();
  });

  it('keeps a real server error a 500 but hides the detail', () => {
    const { res, sent } = run(500, {
      success: false,
      message: 'Server error',
      error: 'connection reset by peer',
    });
    expect(res.statusCode).toBe(500);
    expect(sent.body.error).toBeUndefined();
  });

  it('refuses a login where the email is not text', async () => {
    const res = createRes();
    await login({ body: { email: { $gt: '' }, password: 'whatever1' } }, res);
    expect(res.statusCode).toBe(400);
  });
});

describe('Numbers from the address bar are kept in range', () => {
  it.each([
    ['999999999999', 60],
    ['-5', 1],
    ['abc', 6],
    [undefined, 6],
    ['12', 12],
  ])('months=%s gives %s', (value, expected) => {
    expect(boundedInt(value, 6, 1, 60)).toBe(expected);
  });
});
