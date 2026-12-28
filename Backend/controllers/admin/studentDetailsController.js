import User from '../../models/User.js';
import Fee from '../../models/Fee.js';
import Payment from '../../models/Payment.js';
import Attendance from '../../models/Attendance.js';
import Grade from '../../models/Grade.js';
import Remark from '../../models/Remark.js';

// Get one student's full details
export const getStudentDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const student = await User.findOne({
      _id: id,
      schoolId: req.schoolId,
      role: 'student',
    }).select('-password');

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }

    // Get payment history
    const payments = await Payment.find({
      schoolId: req.schoolId,
      studentId: id,
    })
      .populate('feeId', 'title amount dueDate semester')
      .sort({ createdAt: -1 });

    // Get fee obligations
    const allFees = await Fee.find({
      schoolId: req.schoolId,
      $or: [
        { appliesTo: 'all' },
        { appliesTo: 'grade-specific', grades: student.grade },
      ],
      status: 'active',
    });

    const feeDetails = allFees.map((fee) => {
      const payment = payments.find(
        (p) => p.feeId?._id.toString() === fee._id.toString(),
      );
      return {
        feeId: fee._id,
        title: fee.title,
        amount: fee.amount,
        dueDate: fee.dueDate,
        semester: fee.semester,
        status: payment?.status || 'pending',
        paidAmount: payment?.amount || 0,
        paidDate: payment?.createdAt,
      };
    });

    // Get real grades data
    const grades = await Grade.find({
      schoolId: req.schoolId,
      studentId: id,
    }).sort({ date: -1 });

    // Calculate average score
    const averageScore =
      grades.length > 0
        ? Math.round(
            grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) /
              grades.length,
          )
        : 0;

    // Calculate subject-wise performance and trends
    const subjectMap = new Map();
    grades.forEach((grade) => {
      if (!subjectMap.has(grade.subject)) {
        subjectMap.set(grade.subject, []);
      }
      subjectMap.get(grade.subject).push({
        score: (grade.score / grade.maxScore) * 100,
        date: grade.date,
      });
    });

    const subjects = Array.from(subjectMap.entries()).map(([name, scores]) => {
      const avgScore = Math.round(
        scores.reduce((sum, s) => sum + s.score, 0) / scores.length,
      );

      // Determine trend: compare recent scores with older ones
      let trend = 'stable';
      if (scores.length >= 2) {
        const recentAvg =
          scores
            .slice(0, Math.ceil(scores.length / 2))
            .reduce((sum, s) => sum + s.score, 0) /
          Math.ceil(scores.length / 2);
        const olderAvg =
          scores
            .slice(Math.ceil(scores.length / 2))
            .reduce((sum, s) => sum + s.score, 0) /
          (scores.length - Math.ceil(scores.length / 2));

        if (recentAvg > olderAvg + 5) trend = 'up';
        else if (recentAvg < olderAvg - 5) trend = 'down';
      }

      return { name, score: avgScore, trend };
    });

    // Get recent tests
    const recentTests = grades.slice(0, 5).map((g) => ({
      name: g.title,
      score: g.score,
      date: g.date,
      total: g.maxScore,
    }));

    // Get real attendance data
    const allAttendance = await Attendance.find({
      schoolId: req.schoolId,
      studentId: id,
    }).sort({ date: -1 });

    // Overall attendance
    const totalDays = allAttendance.length;
    const presentDays = allAttendance.filter(
      (a) => a.status === 'present' || a.status === 'late',
    ).length;
    const overallAttendance =
      totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    // This month attendance
    const thisMonthStart = new Date();
    thisMonthStart.setDate(1);
    thisMonthStart.setHours(0, 0, 0, 0);

    const thisMonthRecords = allAttendance.filter(
      (a) => a.date >= thisMonthStart,
    );
    const thisMonthPresent = thisMonthRecords.filter(
      (a) => a.status === 'present' || a.status === 'late',
    ).length;
    const thisMonthAttendance =
      thisMonthRecords.length > 0
        ? Math.round((thisMonthPresent / thisMonthRecords.length) * 100)
        : 0;

    // Last month attendance
    const lastMonthStart = new Date();
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    lastMonthStart.setDate(1);
    lastMonthStart.setHours(0, 0, 0, 0);

    const lastMonthEnd = new Date(thisMonthStart);
    lastMonthEnd.setDate(0);

    const lastMonthRecords = allAttendance.filter(
      (a) => a.date >= lastMonthStart && a.date < thisMonthStart,
    );
    const lastMonthPresent = lastMonthRecords.filter(
      (a) => a.status === 'present' || a.status === 'late',
    ).length;
    const lastMonthAttendance =
      lastMonthRecords.length > 0
        ? Math.round((lastMonthPresent / lastMonthRecords.length) * 100)
        : 0;

    // Monthly attendance data for last 6 months
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - i);
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      monthEnd.setDate(0);

      const monthRecords = allAttendance.filter(
        (a) => a.date >= monthStart && a.date <= monthEnd,
      );
      const monthPresent = monthRecords.filter(
        (a) => a.status === 'present' || a.status === 'late',
      ).length;
      const monthPercentage =
        monthRecords.length > 0
          ? Math.round((monthPresent / monthRecords.length) * 100)
          : 0;

      monthlyData.push({
        month: monthStart.toLocaleString('default', { month: 'short' }),
        percentage: monthPercentage,
      });
    }

    // Get remarks
    const remarks = await Remark.find({ schoolId: req.schoolId, studentId: id })
      .populate('teacherId', 'name')
      .populate('adminId', 'name')
      .sort({ date: -1 })
      .limit(10);

    const performanceData = {
      attendance: overallAttendance,
      averageScore: averageScore,
      subjects: subjects,
      recentTests: recentTests,
    };

    const attendanceData = {
      overall: overallAttendance,
      thisMonth: thisMonthAttendance,
      lastMonth: lastMonthAttendance,
      monthlyData: monthlyData,
    };

    res.json({
      success: true,
      data: {
        student: {
          id: student._id,
          name: student.name,
          email: student.email,
          studentId: student.studentId,
          grade: student.grade,
          phone: student.phone,
          dateOfBirth: student.dateOfBirth,
          enrolledDate: student.createdAt,
          status: student.status,
        },
        performance: performanceData,
        attendance: attendanceData,
        fees: feeDetails,
        payments: payments.map((p) => ({
          id: p._id,
          feeTitle: p.feeId?.title || 'N/A',
          amount: p.amount,
          status: p.status,
          method: p.method,
          transactionId: p.transactionId,
          date: p.createdAt,
        })),
        remarks: remarks.map((r) => ({
          id: r._id,
          type: r.type,
          content: r.content,
          date: r.date,
          isPositive: r.isPositive,
          by: r.teacherId?.name || r.adminId?.name || 'System',
        })),
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
