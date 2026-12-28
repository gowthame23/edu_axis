import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import School from '../../models/School.js';
import User from '../../models/User.js';
import Payment from '../../models/Payment.js';
import LeaveRequest from '../../models/LeaveRequest.js';

// Saves real documents so the model save hooks actually run.
// Mongoose 9 removed the `next` callback from pre middleware; a hook written the
// old way fails every save with "next is not a function", and no other test here saves these models.

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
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

describe('Model save hooks', () => {
  const schoolId = new mongoose.Types.ObjectId();

  it('User: hashes a new password and assigns a student ID', async () => {
    const student = await User.create({
      name: 'Hook Student',
      email: 'hook.student@example.edu',
      password: 'Plain@12345',
      role: 'student',
      schoolId,
      grade: '5',
    });

    expect(student.password).not.toBe('Plain@12345');
    expect(await bcrypt.compare('Plain@12345', student.password)).toBe(true);
    expect(student.studentId).toMatch(/^STU\d+$/);
  });

  it('User: assigns a teacher ID and does not re-hash an unchanged password', async () => {
    const teacher = await User.create({
      name: 'Hook Teacher',
      email: 'hook.teacher@example.edu',
      password: 'Plain@12345',
      role: 'teacher',
      schoolId,
    });
    expect(teacher.teacherId).toMatch(/^TCH\d+$/);

    const hashed = teacher.password;
    teacher.phone = '9000000000';
    await teacher.save();
    expect(teacher.password).toBe(hashed);
  });

  it('User: post-save hook refreshes the school stats', async () => {
    const school = await School.create({
      _id: schoolId,
      name: 'Hook Test School',
      code: 'HOOKS',
      email: 'office@hook-school.example.edu',
      phone: '9000000001',
    });
    expect(school.stats.totalStudents).toBe(0);

    await User.create({
      name: 'Counted Student',
      email: 'counted.student@example.edu',
      password: 'Plain@12345',
      role: 'student',
      schoolId,
      grade: '7',
    });

    const refreshed = await School.findById(schoolId);
    expect(refreshed.stats.totalStudents).toBe(1);
  });

  it('Payment: generates a receipt number when none is given', async () => {
    const payment = await Payment.create({
      schoolId,
      studentName: 'Hook School',
      feeTitle: 'Plan subscription',
      amount: 100,
      paymentMethod: 'UPI',
      paymentType: 'subscription',
    });

    expect(payment.receiptNumber).toMatch(/^RCP\d+$/);
  });

  it('LeaveRequest: counts the leave days inclusively', async () => {
    const leave = await LeaveRequest.create({
      schoolId,
      requesterId: new mongoose.Types.ObjectId(),
      requesterRole: 'teacher',
      startDate: new Date('2026-01-05'),
      endDate: new Date('2026-01-07'),
      reason: 'Family event',
    });

    expect(leave.days).toBe(3);
  });
});
