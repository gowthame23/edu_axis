import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import School from '../../models/School.js';
import User from '../../models/User.js';
import Course from '../../models/Course.js';
import Assignment from '../../models/Assignment.js';
import {
  getSuperAdminDashboard,
  getAllSchools,
  getSchoolById,
  createSchool,
  deleteSchool,
  updateSchoolStatus,
} from '../../controllers/superAdmin/schoolController.js';

// Calls each super admin school handler for real (in-memory MongoDB), so a missing model
// import in schoolController.js turns into a failed test instead of a runtime 500.

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);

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

// catchAsync does not return its promise, so wait for either res.json() or next(err).
const run = (handler, req = {}) =>
  new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        resolve({ res: this, err: null });
        return this;
      },
    };
    handler({ params: {}, query: {}, body: {}, ...req }, res, (err) =>
      resolve({ res, err }),
    );
  });

const makeSchool = (overrides = {}) =>
  School.create({
    name: 'Test School',
    code: 'TST',
    email: 'office@test-school.example.edu',
    phone: '9000000010',
    status: 'active',
    ...overrides,
  });

describe('Super admin school handlers', () => {
  it('dashboard: summarises all schools', async () => {
    await makeSchool();
    await makeSchool({ code: 'TS2', email: 'two@test-school.example.edu', status: 'pending' });

    const { res, err } = await run(getSuperAdminDashboard);

    expect(err).toBeNull();
    expect(res.body.data.totalSchools).toBe(2);
    expect(res.body.data.activeSchools).toBe(1);
    expect(res.body.data.pendingSchools).toBe(1);
  });

  it('list: returns schools and filters by status', async () => {
    await makeSchool();
    await makeSchool({ code: 'TS2', email: 'two@test-school.example.edu', status: 'suspended' });

    const all = await run(getAllSchools);
    expect(all.err).toBeNull();
    expect(all.res.body.count).toBe(2);

    const suspended = await run(getAllSchools, { query: { status: 'suspended' } });
    expect(suspended.res.body.count).toBe(1);
    expect(suspended.res.body.data[0].code).toBe('TS2');
  });

  it('view: returns one school with its people, courses and assignment count', async () => {
    const school = await makeSchool();
    const teacher = await User.create({
      name: 'View Teacher',
      email: 'view.teacher@example.edu',
      password: 'Plain@12345',
      role: 'teacher',
      schoolId: school._id,
    });
    await User.create({
      name: 'View Student',
      email: 'view.student@example.edu',
      password: 'Plain@12345',
      role: 'student',
      schoolId: school._id,
      grade: '6',
    });
    const course = await Course.collection.insertOne({ name: 'Maths', code: 'M6', schoolId: school._id, teacher: teacher._id });
    await Assignment.collection.insertOne({ title: 'Homework 1', schoolId: school._id, course: course.insertedId });

    const { res, err } = await run(getSchoolById, { params: { id: String(school._id) } });

    expect(err).toBeNull();
    expect(res.body.data.school.code).toBe('TST');
    expect(res.body.data.details.students).toHaveLength(1);
    expect(res.body.data.details.teachers).toHaveLength(1);
    expect(res.body.data.details.courses).toHaveLength(1);
    expect(res.body.data.details.totalAssignments).toBe(1);
  });

  it('view: unknown school id gives 404', async () => {
    const { err } = await run(getSchoolById, {
      params: { id: String(new mongoose.Types.ObjectId()) },
    });
    expect(err?.statusCode).toBe(404);
  });

  it('create: makes the school and its first admin', async () => {
    const { res, err } = await run(createSchool, {
      body: {
        name: 'New School',
        code: 'new',
        email: 'Office@New-School.example.edu',
        phone: '9000000011',
        adminUser: { name: 'New Admin', email: 'new.admin@example.edu', password: 'Plain@12345' },
      },
    });

    expect(err).toBeNull();
    expect(res.statusCode).toBe(201);
    expect(res.body.data.school.code).toBe('NEW');
    expect(res.body.data.admin.role).toBe('admin');
    const admin = await User.findOne({ email: 'new.admin@example.edu' });
    expect(String(admin.schoolId)).toBe(String(res.body.data.school._id));
  });

  it('create: refuses a duplicate school code', async () => {
    await makeSchool();
    const { err } = await run(createSchool, {
      body: { name: 'Copy', code: 'tst', email: 'copy@example.edu', phone: '9000000012' },
    });
    expect(err?.statusCode).toBe(400);
  });

  it('delete: refuses while the school still has users, then deletes once empty', async () => {
    const school = await makeSchool();
    const user = await User.create({
      name: 'Last Admin',
      email: 'last.admin@example.edu',
      password: 'Plain@12345',
      role: 'admin',
      schoolId: school._id,
    });

    const blocked = await run(deleteSchool, { params: { id: String(school._id) } });
    expect(blocked.err?.statusCode).toBe(400);
    expect(await School.countDocuments()).toBe(1);

    await User.deleteOne({ _id: user._id });
    const done = await run(deleteSchool, { params: { id: String(school._id) } });
    expect(done.err).toBeNull();
    expect(await School.countDocuments()).toBe(0);
  });

  it('change status: suspending suspends users, re-activating restores them', async () => {
    const school = await makeSchool();
    await User.create({
      name: 'Status Teacher',
      email: 'status.teacher@example.edu',
      password: 'Plain@12345',
      role: 'teacher',
      schoolId: school._id,
    });

    const suspended = await run(updateSchoolStatus, {
      params: { id: String(school._id) },
      body: { status: 'suspended' },
    });
    expect(suspended.err).toBeNull();
    expect((await School.findById(school._id)).status).toBe('suspended');
    expect((await User.findOne({ schoolId: school._id })).status).toBe('suspended');

    const active = await run(updateSchoolStatus, {
      params: { id: String(school._id) },
      body: { status: 'active' },
    });
    expect(active.err).toBeNull();
    expect((await User.findOne({ schoolId: school._id })).status).toBe('active');
  });

  it('change status: rejects an invalid status', async () => {
    const school = await makeSchool();
    const { err } = await run(updateSchoolStatus, {
      params: { id: String(school._id) },
      body: { status: 'deleted' },
    });
    expect(err?.statusCode).toBe(400);
  });
});
