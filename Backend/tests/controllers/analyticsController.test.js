import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import PerformanceAnalytic from '../../models/PerformanceAnalytic.js';
import {
  getClassPerformanceReport,
  getAtRiskStudents,
} from '../../controllers/analyticsController.js';

let mongod;

const createMockRes = () => {
  const res = {};
  res.statusCode = 200;
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe('Analytics controller', () => {
  const schoolA = new mongoose.Types.ObjectId();
  const schoolB = new mongoose.Types.ObjectId();
  const course1 = new mongoose.Types.ObjectId();

  it('1. Correctly places scores into exact bucket boundaries: [0, 60, 75, 90, 101]', async () => {
    // Scores: 59.99 (below), 60.00 (average), 74.99 (average), 75.00 (good), 89.99 (good), 90.00 (excellent), 100.00 (excellent)
    const testScores = [59.99, 60.0, 74.99, 75.0, 89.99, 90.0, 100.0];
    for (const score of testScores) {
      await PerformanceAnalytic.create({
        schoolId: schoolA,
        studentId: new mongoose.Types.ObjectId(),
        courseId: course1,
        tests: {
          quizzesTaken: 1,
          averageScore: score,
          scores: [score],
        },
        attendance: { percentage: 85 },
        riskLevel: score < 60 ? 'high' : 'low',
      });
    }

    const req = {
      params: { courseId: course1.toString() },
      user: { schoolId: schoolA.toString() },
    };
    const res = createMockRes();

    await getClassPerformanceReport(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    const dist = res.body.data.distribution;
    expect(dist.below).toBe(1); // 59.99
    expect(dist.average).toBe(2); // 60.00, 74.99
    expect(dist.good).toBe(2); // 75.00, 89.99
    expect(dist.excellent).toBe(2); // 90.00, 100.00
    expect(res.body.data.totalStudents).toBe(7);
  });

  it('2a. Computes exact median for odd datasets (N = 5)', async () => {
    // Scores: 50, 60, 70, 80, 90 -> median should be exactly 70.0
    const scores = [50, 60, 70, 80, 90];
    for (const score of scores) {
      await PerformanceAnalytic.create({
        schoolId: schoolA,
        studentId: new mongoose.Types.ObjectId(),
        courseId: course1,
        tests: { averageScore: score, scores: [score] },
        attendance: { percentage: 80 },
      });
    }

    const req = {
      params: { courseId: course1.toString() },
      user: { schoolId: schoolA.toString() },
    };
    const res = createMockRes();

    await getClassPerformanceReport(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.classMedian).toBe(70.0);
    expect(res.body.data.classAverage).toBe(70.0);
  });

  it('2b. Computes exact median for even datasets (N = 4)', async () => {
    // Scores: 60, 70, 80, 90 -> median should be (70 + 80) / 2 = 75.0
    const scores = [60, 70, 80, 90];
    for (const score of scores) {
      await PerformanceAnalytic.create({
        schoolId: schoolA,
        studentId: new mongoose.Types.ObjectId(),
        courseId: course1,
        tests: { averageScore: score, scores: [score] },
        attendance: { percentage: 80 },
      });
    }

    const req = {
      params: { courseId: course1.toString() },
      user: { schoolId: schoolA.toString() },
    };
    const res = createMockRes();

    await getClassPerformanceReport(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.classMedian).toBe(75.0);
  });

  it('3. Handles empty course gracefully with zero counts and no 500 error', async () => {
    const emptyCourse = new mongoose.Types.ObjectId();
    const req = {
      params: { courseId: emptyCourse.toString() },
      user: { schoolId: schoolA.toString() },
    };
    const res = createMockRes();

    await getClassPerformanceReport(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalStudents).toBe(0);
    expect(res.body.data.classAverage).toBe(0);
    expect(res.body.data.classMedian).toBe(0);
    expect(res.body.data.distribution.below).toBe(0);
    expect(res.body.data.distribution.average).toBe(0);
    expect(res.body.data.distribution.good).toBe(0);
    expect(res.body.data.distribution.excellent).toBe(0);
  });

  it('4. Enforces strict multi-tenant isolation (School A cannot see School B data)', async () => {
    // School A student
    await PerformanceAnalytic.create({
      schoolId: schoolA,
      studentId: new mongoose.Types.ObjectId(),
      courseId: course1,
      tests: { averageScore: 95 },
      riskLevel: 'high',
    });

    // School B student in same course ID
    await PerformanceAnalytic.create({
      schoolId: schoolB,
      studentId: new mongoose.Types.ObjectId(),
      courseId: course1,
      tests: { averageScore: 40 },
      riskLevel: 'critical',
    });

    // School A requests at-risk students
    const reqA = {
      params: { courseId: course1.toString() },
      user: { schoolId: schoolA.toString() },
    };
    const resA = createMockRes();
    await getAtRiskStudents(reqA, resA);

    expect(resA.statusCode).toBe(200);
    expect(resA.body.count).toBe(1);
    // School A sees only 1 record (its own)
    expect(resA.body.data[0].tests.averageScore).toBe(95);

    // School B requests at-risk students
    const reqB = {
      params: { courseId: course1.toString() },
      user: { schoolId: schoolB.toString() },
    };
    const resB = createMockRes();
    await getAtRiskStudents(reqB, resB);

    expect(resB.statusCode).toBe(200);
    expect(resB.body.count).toBe(1);
    expect(resB.body.data[0].tests.averageScore).toBe(40);
  });

  it('5. Rejects invalid / non-hex ObjectIds with HTTP 400', async () => {
    const invalidReq = {
      params: { courseId: 'invalid-not-a-24-hex-id' },
      user: { schoolId: schoolA.toString() },
    };
    const res = createMockRes();

    await getClassPerformanceReport(invalidReq, res);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Invalid courseId format');
  });
});
