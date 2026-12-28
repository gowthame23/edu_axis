import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../../models/User.js';
import Payment from '../../models/Payment.js';
import Attendance from '../../models/Attendance.js';
import Grade from '../../models/Grade.js';
import Course from '../../models/Course.js';
import {
  getStudentAnalytics,
  getAtRiskStudents,
} from '../../controllers/admin/analyticsController.js';
import { getCourses } from '../../controllers/admin/coursesController.js';

// Admin "Class Management" analytics: per-student attendance, grades and payments.
// Values are hand-computed from the seeded data below. The query-count tests make
// sure the number of database queries does not grow with the number of students
// (the old code ran 3 queries per student).

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);

afterAll(async () => {
  mongoose.set('debug', false);
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

const SCHOOL = new mongoose.Types.ObjectId();
const OTHER_SCHOOL = new mongoose.Types.ObjectId();
const COURSE = new mongoose.Types.ObjectId();
const TEACHER = new mongoose.Types.ObjectId();
const ids = {
  s1: new mongoose.Types.ObjectId(),
  s2: new mongoose.Types.ObjectId(),
  s3: new mongoose.Types.ObjectId(),
  s4: new mongoose.Types.ObjectId(),
  other: new mongoose.Types.ObjectId(),
};

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const student = (_id, name, schoolId = SCHOOL, grade = '10') => ({
  _id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  studentId: name.toUpperCase(),
  grade,
  role: 'student',
  status: 'active',
  schoolId,
  createdAt: new Date('2026-01-01'),
});

const attendance = (studentId, statuses, startDaysAgo = 1, schoolId = SCHOOL) =>
  statuses.map((status, i) => ({
    schoolId,
    studentId,
    courseId: COURSE,
    markedBy: TEACHER,
    date: daysAgo(startDaysAgo + i),
    status,
  }));

const grades = (studentId, scores, schoolId = SCHOOL) =>
  scores.map((score, i) => ({
    schoolId,
    studentId,
    subject: 'Math',
    score,
    maxScore: 100,
    type: 'test',
    title: `Test ${i + 1}`,
  }));

const payment = (studentId, amount, status, schoolId = SCHOOL) => ({
  schoolId,
  studentId,
  studentName: 'x',
  studentEmail: 'x@example.com',
  feeTitle: 'Tuition',
  amount,
  paymentMethod: 'cash',
  status,
});

beforeEach(async () => {
  for (const key in mongoose.connection.collections) {
    await mongoose.connection.collections[key].deleteMany({});
  }
  await User.collection.insertMany([
    student(ids.s1, 'Asha'),
    student(ids.s2, 'Bala'),
    student(ids.s3, 'Chen'),
    student(ids.s4, 'Dev', SCHOOL, '9'),
    student(ids.other, 'Eve', OTHER_SCHOOL),
  ]);
  await Attendance.collection.insertMany([
    // s1: 4 present + 1 late + 1 absent = 5/6 -> 83%
    ...attendance(ids.s1, ['present', 'present', 'present', 'present', 'late', 'absent']),
    // s2: 2 present + 3 absent -> 40%
    ...attendance(ids.s2, ['present', 'present', 'absent', 'absent', 'absent']),
    // s3: only 2 records -> not enough data
    ...attendance(ids.s3, ['present', 'present']),
    // s4: all older than 30 days -> ignored, so not enough attendance data
    ...attendance(ids.s4, ['absent', 'absent', 'absent', 'absent', 'absent', 'absent'], 40),
    // other school: must never be counted
    ...attendance(ids.other, ['absent', 'absent', 'absent', 'absent', 'absent'], 1, OTHER_SCHOOL),
  ]);
  await Grade.collection.insertMany([
    ...grades(ids.s1, [90, 80, 70]), // 80 -> Good
    ...grades(ids.s2, [50, 40, 60]), // 50 -> Needs Improvement
    ...grades(ids.s3, [99]), // 1 grade -> not enough data
    ...grades(ids.s4, [55, 55, 55]), // 55 -> Needs Improvement
    ...grades(ids.other, [10, 10, 10], OTHER_SCHOOL),
  ]);
  await Payment.collection.insertMany([
    payment(ids.s1, 100, 'completed'),
    payment(ids.s1, 50, 'completed'),
    payment(ids.s1, 30, 'pending'),
    payment(ids.s2, 70, 'failed'),
    payment(ids.other, 999, 'completed', OTHER_SCHOOL),
  ]);
});

const run = (handler, query = {}) =>
  new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        resolve(this);
        return this;
      },
    };
    handler({ schoolId: SCHOOL, query, params: {}, body: {} }, res);
  });

const countStatQueries = async (fn) => {
  let count = 0;
  mongoose.set('debug', (collection) => {
    if (['payments', 'attendances', 'grades'].includes(collection)) count += 1;
  });
  try {
    await fn();
  } finally {
    mongoose.set('debug', false);
  }
  return count;
};

describe('admin getStudentAnalytics', () => {
  it('computes attendance, scores, payments and risk per student', async () => {
    const res = await run(getStudentAnalytics);
    expect(res.statusCode).toBe(200);
    const byName = Object.fromEntries(res.body.data.map((s) => [s.name, s]));
    expect(Object.keys(byName).sort()).toEqual(['Asha', 'Bala', 'Chen', 'Dev']);

    expect(byName.Asha).toMatchObject({
      attendance: 83,
      averageScore: 80,
      performanceLevel: 'Good',
      totalPaid: 150,
      pendingPayments: 1,
      isAtRisk: false,
      hasEnoughData: true,
    });
    expect(byName.Bala).toMatchObject({
      attendance: 40,
      averageScore: 50,
      performanceLevel: 'Needs Improvement',
      totalPaid: 0,
      pendingPayments: 0,
      isAtRisk: true,
    });
    expect(byName.Chen).toMatchObject({
      attendance: 0,
      averageScore: 0,
      performanceLevel: 'No Data',
      isAtRisk: false,
      hasEnoughData: false,
    });
    expect(byName.Dev).toMatchObject({
      attendance: 0,
      averageScore: 55,
      isAtRisk: true,
    });
    // sorted by grade, then name
    expect(res.body.data.map((s) => s.name)).toEqual(['Asha', 'Bala', 'Chen', 'Dev']);
  });

  it('keeps the filters working', async () => {
    const perf = await run(getStudentAnalytics, { performanceLevel: 'Needs Improvement' });
    expect(perf.body.data.map((s) => s.name).sort()).toEqual(['Bala', 'Dev']);
    const att = await run(getStudentAnalytics, { attendanceRange: '80-100' });
    expect(att.body.data.map((s) => s.name)).toEqual(['Asha']);
    const grade = await run(getStudentAnalytics, { grade: '9' });
    expect(grade.body.data.map((s) => s.name)).toEqual(['Dev']);
  });

  it('treats search text literally (no regex errors)', async () => {
    const res = await run(getStudentAnalytics, { search: '(' });
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual([]);
    const dot = await run(getStudentAnalytics, { search: 'a.h' });
    expect(dot.body.data).toEqual([]); // "." is not a wildcard any more
    const name = await run(getStudentAnalytics, { search: 'ash' });
    expect(name.body.data.map((s) => s.name)).toEqual(['Asha']);
  });

  it('uses a fixed number of queries, not 3 per student', async () => {
    const queries = await countStatQueries(() => run(getStudentAnalytics));
    expect(queries).toBeLessThanOrEqual(3);
  });
});

describe('admin getAtRiskStudents', () => {
  it('returns only at-risk students with reasons and severity', async () => {
    const res = await run(getAtRiskStudents);
    expect(res.statusCode).toBe(200);
    const byName = Object.fromEntries(res.body.data.map((s) => [s.name, s]));
    expect(Object.keys(byName).sort()).toEqual(['Bala', 'Dev']);
    expect(byName.Bala).toMatchObject({
      attendance: 40,
      averageScore: 50,
      severity: 'High',
      reasons: ['Low Attendance (40%)', 'Low Performance (50%)'],
    });
    expect(byName.Dev).toMatchObject({
      attendance: 0,
      averageScore: 55,
      severity: 'Medium',
      reasons: ['Low Performance (55%)'],
    });
  });

  it('uses a fixed number of queries, not 2 per student', async () => {
    const queries = await countStatQueries(() => run(getAtRiskStudents));
    expect(queries).toBeLessThanOrEqual(2);
  });
});

describe('admin getCourses', () => {
  const course = (code, grade, schoolId = SCHOOL) => ({
    schoolId,
    name: `Course ${code}`,
    code,
    credits: 3,
    grade,
    status: 'active',
    createdAt: new Date(),
  });

  beforeEach(async () => {
    await User.collection.insertOne({
      ...student(new mongoose.Types.ObjectId(), 'Inactive'),
      status: 'inactive',
    });
    await Course.collection.insertMany([
      course('MATH10', 10),
      course('SCI9', 9),
      course('ART11', 11),
      course('OTHER10', 10, OTHER_SCHOOL),
    ]);
  });

  it('counts active students in the course grade, only in this school', async () => {
    const res = await run(getCourses);
    expect(res.statusCode).toBe(200);
    const byCode = Object.fromEntries(res.body.courses.map((c) => [c.code, c.students]));
    // grade 10: Asha, Bala, Chen (Eve is another school, Inactive is inactive)
    expect(byCode).toEqual({ MATH10: 3, SCI9: 1, ART11: 0 });
  });

  it('counts students with one query, not one per course', async () => {
    let userQueries = 0;
    mongoose.set('debug', (collection) => {
      if (collection === 'users') userQueries += 1;
    });
    try {
      await run(getCourses);
    } finally {
      mongoose.set('debug', false);
    }
    expect(userQueries).toBeLessThanOrEqual(1);
  });
});
