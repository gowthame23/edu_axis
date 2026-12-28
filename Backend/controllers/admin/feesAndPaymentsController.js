import User from '../../models/User.js';
import Fee from '../../models/Fee.js';
import Payment from '../../models/Payment.js';
import { assertSameSchoolStudent } from '../../middleware/tenantGuards.js';
import { delCacheByPattern } from '../../services/cacheService.js';

import { escapeRegex } from '../../utils/escapeRegex.js';
// Get all fees
export const getFees = async (req, res) => {
  try {
    const fees = await Fee.find({ schoolId: req.schoolId }).sort({
      createdAt: -1,
    });
    res.json({ success: true, fees });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create new fee
export const createFee = async (req, res) => {
  try {
    const {
      title,
      amount,
      description,
      dueDate,
      academicYear,
      semester,
      appliesTo,
      grades,
    } = req.body;

    if (!title || !amount || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, amount, and due date are required',
      });
    }

    const newFee = await Fee.create({
      schoolId: req.schoolId,
      title,
      amount,
      description,
      dueDate: new Date(dueDate),
      academicYear,
      semester,
      appliesTo: appliesTo || 'all',
      grades: appliesTo === 'grade-specific' ? grades : [],
    });

    await delCacheByPattern(`student-fees:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'Fee created successfully',
      fee: newFee,
    });
  } catch (error) {
    if (error.statusCode) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors)
        .map((e) => e.message)
        .join(', ');
      return res.status(400).json({ success: false, message: messages });
    }
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update fee
export const updateFee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (updates.dueDate) updates.dueDate = new Date(updates.dueDate);

    const updatedFee = await Fee.findOneAndUpdate(
      { _id: id, schoolId: req.schoolId },
      updates,
      { new: true, runValidators: true },
    );

    if (!updatedFee) {
      return res.status(404).json({ success: false, message: 'Fee not found' });
    }

    await delCacheByPattern(`student-fees:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'Fee updated successfully',
      fee: updatedFee,
    });
  } catch (error) {
    if (error.statusCode) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors)
        .map((e) => e.message)
        .join(', ');
      return res.status(400).json({ success: false, message: messages });
    }
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete fee
export const deleteFee = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if fee exists
    const fee = await Fee.findOne({ _id: id, schoolId: req.schoolId });
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee not found' });
    }

    // Check if there are any completed payments for this fee
    const completedPayments = await Payment.countDocuments({
      schoolId: req.schoolId,
      feeId: id,
      status: 'completed',
    });

    if (completedPayments > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete fee. ${completedPayments} student(s) have already paid this fee.`,
        paymentsCount: completedPayments,
      });
    }

    // Delete the fee
    await Fee.findOneAndDelete({ _id: id, schoolId: req.schoolId });

    // Also delete any pending/failed payments for this fee
    await Payment.deleteMany({
      schoolId: req.schoolId,
      feeId: id,
      status: { $in: ['pending', 'failed'] },
    });

    await delCacheByPattern(`student-fees:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'Fee deleted successfully',
      id,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Payment management

// Get all payments with filters
export const getPayments = async (req, res) => {
  try {
    const { studentName, paymentMethod, status, startDate, endDate } =
      req.query;
    const query = { schoolId: req.schoolId };

    // Filter by student name
    if (studentName && studentName.trim()) {
      query.$or = [
        { studentName: { $regex: escapeRegex(String(studentName).trim()), $options: 'i' } },
        { studentEmail: { $regex: escapeRegex(String(studentName).trim()), $options: 'i' } },
      ];
    }

    // Filter by payment method
    if (paymentMethod && paymentMethod !== 'all') {
      query.paymentMethod = paymentMethod;
    }

    // Filter by status
    if (status && status !== 'all') {
      query.status = status;
    }

    // Filter by date range
    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }

    const payments = await Payment.find(query)
      .populate('studentId', 'name email phone studentId')
      .populate('feeId', 'title amount')
      .sort({ paymentDate: -1 });

    const dedupedPayments = (() => {
      const completedRazorpayPayments = payments.filter(
        (payment) =>
          payment.status === 'completed' && payment.razorpayPaymentId,
      );

      const latestByEntity = new Map();
      for (const payment of completedRazorpayPayments) {
        const key =
          payment.paymentType === 'subscription'
            ? `subscription:${String(payment.schoolId)}`
            : `fee:${String(payment.studentId || '')}:${String(payment.feeId || payment.feeTitle || '')}`;

        if (!latestByEntity.has(key)) {
          latestByEntity.set(key, payment);
        }
      }

      return Array.from(latestByEntity.values());
    })();

    // Calculate stats
    const totalAmount = dedupedPayments.reduce((sum, p) => sum + p.amount, 0);
    const completedPayments = dedupedPayments.filter(
      (p) => p.status === 'completed',
    ).length;

    res.json({
      success: true,
      payments: dedupedPayments,
      stats: {
        total: dedupedPayments.length,
        completed: completedPayments,
        totalAmount,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create payment (for testing or manual entry)
export const createPayment = async (req, res) => {
  try {
    const { studentId, feeId, amount, paymentMethod, transactionId, remarks } =
      req.body;

    if (!studentId || !feeId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Student ID, Fee ID, amount, and payment method are required',
      });
    }

    // Get student and fee details
    const student = await assertSameSchoolStudent(studentId, req.schoolId, {
      notFoundMessage: 'Student not found',
      forbiddenMessage: 'Student is not in your school',
    });
    const fee = await Fee.findOne({ _id: feeId, schoolId: req.schoolId });

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }

    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee not found' });
    }

    const newPayment = await Payment.create({
      schoolId: req.schoolId,
      studentId,
      studentName: student.name,
      studentEmail: student.email,
      feeId,
      feeTitle: fee.title,
      amount,
      paymentMethod,
      transactionId,
      remarks,
      status: 'completed',
    });

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      payment: newPayment,
    });
  } catch (error) {
    if (error.statusCode) {
      return res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors)
        .map((e) => e.message)
        .join(', ');
      return res.status(400).json({ success: false, message: messages });
    }
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Send fee reminder emails
export const sendFeeReminders = async (req, res) => {
  try {
    const { feeId } = req.body;

    if (!feeId) {
      return res
        .status(400)
        .json({ success: false, message: 'Fee ID is required' });
    }

    const fee = await Fee.findOne({ _id: feeId, schoolId: req.schoolId });
    if (!fee) {
      return res.status(404).json({ success: false, message: 'Fee not found' });
    }

    // Get all students who haven't paid
    const allStudents = await User.find({
      schoolId: req.schoolId,
      role: 'student',
      status: 'active',
    });
    const paidStudentIds = await Payment.find({
      schoolId: req.schoolId,
      feeId,
      status: 'completed',
    }).distinct('studentId');

    const unpaidStudents = allStudents.filter(
      (s) => !paidStudentIds.some((id) => id.toString() === s._id.toString()),
    );

    // No email is sent: the backend has no email service. This returns the list of
    // students with unpaid fees so the admin can follow up ("Reminders prepared").
    const reminders = unpaidStudents.map((s) => ({
      studentId: s._id,
      name: s.name,
      email: s.email,
      feeTitle: fee.title,
      amount: fee.amount,
      dueDate: fee.dueDate,
    }));

    res.json({
      success: true,
      message: `Reminders prepared for ${reminders.length} students`,
      reminders,
      count: reminders.length,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Class management APIs
