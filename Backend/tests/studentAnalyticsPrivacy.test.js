import { describe, expect, it, vi } from 'vitest';
import {
  getStudentPerformance,
  getPerformanceTrend,
  getGradeBreakdown,
} from '../controllers/studentAnalyticsController.js';

const createRes = () => {
  const res = {};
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

describe('A student only sees their own analytics', () => {
  const me = '65000000000000000000000a';
  const classmate = '65000000000000000000000b';

  it.each([
    ['performance', getStudentPerformance],
    ['trend', getPerformanceTrend],
    ['breakdown', getGradeBreakdown],
  ])('blocks a classmate\'s %s', async (_name, handler) => {
    const req = {
      params: { studentId: classmate },
      query: {},
      user: { _id: me, role: 'student', schoolId: 'school-a' },
    };
    const res = createRes();

    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.body.success).toBe(false);
  });
});
