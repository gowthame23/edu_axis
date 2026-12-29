import User from '../../models/User.js';
import Course from '../../models/Course.js';
import Fee from '../../models/Fee.js';
import Payment from '../../models/Payment.js';
import Attendance from '../../models/Attendance.js';
import Grade from '../../models/Grade.js';

import { escapeRegex } from '../../utils/escapeRegex.js';
import { boundedInt } from '../../utils/boundedInt.js';
// Get payment statistics
export const getPaymentStats = async (req, res) => {
  try {
    // Get completed payments count
    const completedPayments = await Payment.countDocuments({
      schoolId: req.schoolId,
      status: 'completed',
    });

    // Get total amount from completed payments
    const totalAmount = await Payment.aggregate([
      { $match: { schoolId: req.schoolId, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // Get payment breakdown by method
    const paymentsByMethod = await Payment.aggregate([
      { $match: { schoolId: req.schoolId, status: 'completed' } },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          total: { $sum: '$amount' },
        },
      },
    ]);

    // Calculate total expected fees (for all active fees)
    const allFees = await Fee.find({ schoolId: req.schoolId });
    const allStudents = await User.find({
      schoolId: req.schoolId,
      role: 'student',
    });

    let totalExpectedAmount = 0;
    let totalExpectedPayments = 0; // Total number of expected payments

    for (const fee of allFees) {
      let applicableStudentCount = 0;

      if (fee.appliesTo === 'all') {
        applicableStudentCount = allStudents.length;
      } else if (
        fee.appliesTo === 'specific' &&
        fee.grades &&
        fee.grades.length > 0
      ) {
        applicableStudentCount = allStudents.filter((student) =>
          fee.grades.includes(student.grade?.toString()),
        ).length;
      }

      totalExpectedAmount += fee.amount * applicableStudentCount;
      totalExpectedPayments += applicableStudentCount; // Each student = 1 expected payment
    }

    const collectedAmount = totalAmount[0]?.total || 0;
    const outstandingAmount = Math.max(
      0,
      totalExpectedAmount - collectedAmount,
    );

    res.json({
      success: true,
      data: {
        total: totalExpectedPayments, // Expected number of payments
        completed: completedPayments,
        totalAmount: collectedAmount,
        expectedAmount: totalExpectedAmount,
        outstandingAmount: outstandingAmount,
        byMethod: paymentsByMethod,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get monthly payment trends for charts
export const getPaymentTrends = async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const monthsNum = boundedInt(months, 6, 1, 60);

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - monthsNum);

    // Get completed payments grouped by month
    const completedPayments = await Payment.aggregate([
      {
        $match: {
          schoolId: req.schoolId,
          status: 'completed',
          paymentDate: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$paymentDate' },
            month: { $month: '$paymentDate' },
          },
          collected: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Get all fees (not just in date range, to capture all outstanding amounts)
    const fees = await Fee.find({
      schoolId: req.schoolId,
    });

    // Get all students in the school for fee calculation
    const allStudents = await User.find({
      schoolId: req.schoolId,
      role: 'student',
    });

    // Calculate total expected fees per month and overall outstanding
    const expectedByMonth = {};
    let totalOutstanding = 0;

    for (const fee of fees) {
      const feeDate = new Date(fee.dueDate);
      const monthKey = `${feeDate.getFullYear()}-${feeDate.getMonth() + 1}`;

      // Determine how many students this fee applies to
      let applicableStudentCount = 0;

      if (fee.appliesTo === 'all') {
        // Fee applies to all students
        applicableStudentCount = allStudents.length;
      } else if (
        fee.appliesTo === 'specific' &&
        fee.grades &&
        fee.grades.length > 0
      ) {
        // Fee applies to specific grades
        applicableStudentCount = allStudents.filter((student) =>
          fee.grades.includes(student.grade?.toString()),
        ).length;
      }

      // Calculate total expected for this fee (fee amount × number of students)
      const totalExpected = fee.amount * applicableStudentCount;
      expectedByMonth[monthKey] =
        (expectedByMonth[monthKey] || 0) + totalExpected;
      totalOutstanding += totalExpected;
    }

    // Get total collected amount across all time
    const totalCollectedResult = await Payment.aggregate([
      { $match: { schoolId: req.schoolId, status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalCollected = totalCollectedResult[0]?.total || 0;
    const remainingOutstanding = Math.max(0, totalOutstanding - totalCollected);

    // Format data for frontend charts
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    const trendData = [];

    for (let i = monthsNum - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const monthKey = `${year}-${month}`;

      // Find collected amount for this month
      const monthData = completedPayments.find(
        (p) => p._id.year === year && p._id.month === month,
      );

      const collected = monthData ? monthData.collected : 0;
      const expected = expectedByMonth[monthKey] || 0;

      // For current month, show all remaining outstanding
      // For past months, show what was expected vs collected for that month
      let pending;
      if (i === 0) {
        // Current/most recent month - show all outstanding
        pending = remainingOutstanding;
      } else {
        // Historical months - show month-specific pending
        pending = Math.max(0, expected - collected);
      }

      trendData.push({
        month: monthNames[date.getMonth()],
        collected: collected,
        pending: pending,
      });
    }

    res.json({
      success: true,
      data: trendData,
    });
  } catch (error) {
    console.error('Payment trends error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Export payments to CSV
export const exportPayments = async (req, res) => {
  try {
    const {
      type = 'payments',
      studentName,
      paymentMethod,
      status,
      startDate,
      endDate,
    } = req.query;
    const exportType = String(type).toLowerCase();
    const formatDate = (value) =>
      value ? new Date(value).toISOString().slice(0, 10) : '';
    const escapeCsv = (value) => {
      if (value === null || value === undefined) return '';
      const stringValue = String(value);
      if (/[",\n]/.test(stringValue)) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    };
    const toCsv = (columns, rows) => {
      const header = columns.map((c) => escapeCsv(c.label)).join(',');
      const body = rows.map((row) =>
        columns.map((c) => escapeCsv(row[c.key])).join(','),
      );
      return [header, ...body].join('\n');
    };

    let columns = [];
    let rows = [];

    if (exportType === 'students') {
      const students = await User.find({
        schoolId: req.schoolId,
        role: 'student',
      })
        .select('name email phone studentId grade status createdAt')
        .sort({ createdAt: -1 })
        .lean();
      columns = [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'grade', label: 'Grade' },
        { key: 'status', label: 'Status' },
        { key: 'createdAt', label: 'Created Date' },
      ];
      rows = students.map((s) => ({
        ...s,
        createdAt: formatDate(s.createdAt),
      }));
    } else if (exportType === 'teachers') {
      const teachers = await User.find({
        schoolId: req.schoolId,
        role: 'teacher',
      })
        .select(
          'name email phone teacherId subject gradesTeaching status createdAt',
        )
        .sort({ createdAt: -1 })
        .lean();
      columns = [
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'teacherId', label: 'Teacher ID' },
        { key: 'subject', label: 'Subject' },
        { key: 'gradesTeaching', label: 'Grades Teaching' },
        { key: 'status', label: 'Status' },
        { key: 'createdAt', label: 'Created Date' },
      ];
      rows = teachers.map((t) => ({
        ...t,
        gradesTeaching: Array.isArray(t.gradesTeaching)
          ? t.gradesTeaching.join('|')
          : '',
        createdAt: formatDate(t.createdAt),
      }));
    } else if (exportType === 'courses') {
      const courses = await Course.find({ schoolId: req.schoolId })
        .select(
          'name code grade teacher credits semester status description createdAt',
        )
        .sort({ createdAt: -1 })
        .lean();
      columns = [
        { key: 'name', label: 'Name' },
        { key: 'code', label: 'Code' },
        { key: 'grade', label: 'Grade' },
        { key: 'teacher', label: 'Teacher' },
        { key: 'credits', label: 'Credits' },
        { key: 'semester', label: 'Semester' },
        { key: 'status', label: 'Status' },
        { key: 'description', label: 'Description' },
        { key: 'createdAt', label: 'Created Date' },
      ];
      rows = courses.map((c) => ({
        ...c,
        createdAt: formatDate(c.createdAt),
      }));
    } else if (exportType === 'attendance') {
      const attendanceRows = await Attendance.find({ schoolId: req.schoolId })
        .populate('studentId', 'name email studentId')
        .populate('courseId', 'name code')
        .populate('markedBy', 'name')
        .sort({ date: -1 })
        .lean();
      columns = [
        { key: 'date', label: 'Date' },
        { key: 'studentName', label: 'Student Name' },
        { key: 'studentEmail', label: 'Student Email' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'courseName', label: 'Course' },
        { key: 'courseCode', label: 'Course Code' },
        { key: 'status', label: 'Status' },
        { key: 'markedBy', label: 'Marked By' },
        { key: 'remarks', label: 'Remarks' },
      ];
      rows = attendanceRows.map((a) => ({
        date: formatDate(a.date),
        studentName: a.studentId?.name || '',
        studentEmail: a.studentId?.email || '',
        studentId: a.studentId?.studentId || '',
        courseName: a.courseId?.name || '',
        courseCode: a.courseId?.code || '',
        status: a.status,
        markedBy: a.markedBy?.name || '',
        remarks: a.remarks || '',
      }));
    } else if (exportType === 'grades') {
      const gradeRows = await Grade.find({ schoolId: req.schoolId })
        .populate('studentId', 'name email studentId')
        .populate('courseId', 'name')
        .sort({ date: -1 })
        .lean();
      columns = [
        { key: 'date', label: 'Date' },
        { key: 'studentName', label: 'Student Name' },
        { key: 'studentEmail', label: 'Student Email' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'subject', label: 'Subject' },
        { key: 'course', label: 'Course' },
        { key: 'score', label: 'Score' },
        { key: 'maxScore', label: 'Max Score' },
        { key: 'percentage', label: 'Percentage' },
        { key: 'type', label: 'Type' },
        { key: 'title', label: 'Title' },
        { key: 'semester', label: 'Semester' },
        { key: 'remarks', label: 'Remarks' },
      ];
      rows = gradeRows.map((g) => ({
        date: formatDate(g.date),
        studentName: g.studentId?.name || '',
        studentEmail: g.studentId?.email || '',
        studentId: g.studentId?.studentId || '',
        subject: g.subject,
        course: g.courseId?.name || '',
        score: g.score,
        maxScore: g.maxScore,
        percentage: g.maxScore ? ((g.score / g.maxScore) * 100).toFixed(2) : '',
        type: g.type,
        title: g.title,
        semester: g.semester,
        remarks: g.remarks || '',
      }));
    } else {
      const query = { schoolId: req.schoolId };

      if (studentName && studentName.trim()) {
        query.$or = [
          { studentName: { $regex: escapeRegex(String(studentName).trim()), $options: 'i' } },
          { studentEmail: { $regex: escapeRegex(String(studentName).trim()), $options: 'i' } },
        ];
      }
      if (paymentMethod && paymentMethod !== 'all')
        query.paymentMethod = paymentMethod;
      if (status && status !== 'all') query.status = status;
      if (startDate || endDate) {
        query.paymentDate = {};
        if (startDate) query.paymentDate.$gte = new Date(startDate);
        if (endDate) query.paymentDate.$lte = new Date(endDate);
      }

      const payments = await Payment.find(query)
        .populate('studentId', 'studentId')
        .sort({ paymentDate: -1 })
        .lean();
      columns = [
        { key: 'receiptNumber', label: 'Receipt Number' },
        { key: 'date', label: 'Date' },
        { key: 'studentName', label: 'Student Name' },
        { key: 'studentEmail', label: 'Student Email' },
        { key: 'studentId', label: 'Student ID' },
        { key: 'feeTitle', label: 'Fee Title' },
        { key: 'amount', label: 'Amount' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'transactionId', label: 'Transaction ID' },
        { key: 'status', label: 'Status' },
        { key: 'remarks', label: 'Remarks' },
      ];
      rows = payments.map((p) => ({
        receiptNumber: p.receiptNumber,
        date: formatDate(p.paymentDate),
        studentName: p.studentName,
        studentEmail: p.studentEmail,
        studentId: p.studentId?.studentId || '',
        feeTitle: p.feeTitle,
        amount: p.amount,
        paymentMethod: p.paymentMethod,
        transactionId: p.transactionId || '',
        status: p.status,
        remarks: p.remarks || '',
      }));
    }

    const csv = toCsv(columns, rows);
    const filename = `${exportType}_export_${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
