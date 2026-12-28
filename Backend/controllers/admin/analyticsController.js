import User from '../../models/User.js';
import Payment from '../../models/Payment.js';
import Attendance from '../../models/Attendance.js';
import Grade from '../../models/Grade.js';

import { escapeRegex } from '../../utils/escapeRegex.js';
// Get class overview with statistics
export const getClassOverview = async (req, res) => {
  try {
    const students = await User.find({
      schoolId: req.schoolId,
      role: 'student',
      status: 'active',
    }).select('name email grade studentId createdAt');

    // Calculate grade-wise statistics
    const gradeStats = {};
    for (let i = 1; i <= 12; i++) {
      const gradeStudents = students.filter((s) => s.grade === String(i));
      gradeStats[i] = {
        total: gradeStudents.length,
      };
    }

    // Overall statistics
    const totalStudents = students.length;

    res.json({
      success: true,
      data: {
        totalStudents,
        gradeStats,
        recentEnrollments: students
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5)
          .map((s) => ({
            id: s._id,
            name: s.name,
            studentId: s.studentId,
            grade: s.grade,
            enrolledDate: s.createdAt,
          })),
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Load the last 30 days of attendance, all grades and (optionally) all payments
// for many students in one query each, grouped by student id. This replaces
// running 2-3 queries per student (the N+1 problem).
const loadStudentStats = async (schoolId, studentIds, { withPayments = true } = {}) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const [attendance, grades, payments] = await Promise.all([
    Attendance.find({
      schoolId,
      studentId: { $in: studentIds },
      date: { $gte: thirtyDaysAgo },
    })
      .select('studentId status')
      .lean(),
    Grade.find({ schoolId, studentId: { $in: studentIds } })
      .select('studentId score maxScore')
      .lean(),
    withPayments
      ? Payment.find({ schoolId, studentId: { $in: studentIds } })
          .select('studentId status amount')
          .lean()
      : [],
  ]);
  const byStudent = (docs) => {
    const map = new Map();
    for (const doc of docs) {
      const key = String(doc.studentId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(doc);
    }
    return map;
  };
  return {
    attendance: byStudent(attendance),
    grades: byStudent(grades),
    payments: byStudent(payments),
  };
};

// Get detailed student analytics
export const getStudentAnalytics = async (req, res) => {
  try {
    const { grade, search, performanceLevel, attendanceRange } = req.query;

    // Build query
    let query = { schoolId: req.schoolId, role: 'student', status: 'active' };

    if (grade && grade !== 'all') {
      query.grade = grade;
    }

    if (search) {
      query.$or = [
        { name: { $regex: escapeRegex(search), $options: 'i' } },
        { email: { $regex: escapeRegex(search), $options: 'i' } },
        { studentId: { $regex: escapeRegex(search), $options: 'i' } },
      ];
    }

    const students = await User.find(query)
      .select('name email grade studentId phone dateOfBirth createdAt')
      .sort({ grade: 1, name: 1 });

    // Payment, attendance and grade data for all students: 3 queries in total
    const stats = await loadStudentStats(
      req.schoolId,
      students.map((s) => s._id),
    );

    const studentsWithAnalytics = students.map((student) => {
      const key = String(student._id);
      // Payment statistics
      const payments = stats.payments.get(key) || [];
      const totalPaid = payments.reduce(
        (sum, p) => sum + (p.status === 'completed' ? p.amount : 0),
        0,
      );
      const pendingPayments = payments.filter(
        (p) => p.status === 'pending',
      ).length;

      // Attendance in the last 30 days
      const attendanceRecords = stats.attendance.get(key) || [];

      const totalDays = attendanceRecords.length;
      const presentDays = attendanceRecords.filter(
        (a) => a.status === 'present' || a.status === 'late',
      ).length;

      // Average score from grades
      const grades = stats.grades.get(key) || [];

      // Check if we have enough data to calculate meaningful metrics
      const hasEnoughAttendanceData = totalDays >= 5;
      const hasEnoughGradeData = grades.length >= 3;

      // Calculate attendance only if we have enough data, otherwise show N/A
      const attendance = hasEnoughAttendanceData
        ? totalDays > 0
          ? Math.round((presentDays / totalDays) * 100)
          : 0
        : null; // null indicates "No data yet"

      const averageScore = hasEnoughGradeData
        ? Math.round(
            grades.reduce((sum, g) => sum + (g.score / g.maxScore) * 100, 0) /
              grades.length,
          )
        : null; // null indicates "No data yet"

      // Determine performance level
      let performanceLevel = 'No Data';
      if (averageScore !== null) {
        if (averageScore >= 90) performanceLevel = 'Excellent';
        else if (averageScore >= 75) performanceLevel = 'Good';
        else if (averageScore >= 60) performanceLevel = 'Average';
        else performanceLevel = 'Needs Improvement';
      }

      // Check if at-risk - only if we have sufficient data
      const isAtRisk =
        (hasEnoughAttendanceData && attendance < 75) ||
        (hasEnoughGradeData && averageScore < 60);

      return {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        grade: student.grade,
        phone: student.phone,
        dateOfBirth: student.dateOfBirth,
        enrolledDate: student.createdAt,
        attendance: attendance !== null ? attendance : 0, // Display 0 but don't use for risk calculation
        averageScore: averageScore !== null ? averageScore : 0, // Display 0 but don't use for risk calculation
        performanceLevel: performanceLevel,
        totalPaid: totalPaid,
        pendingPayments: pendingPayments,
        isAtRisk: isAtRisk,
        hasEnoughData: hasEnoughAttendanceData || hasEnoughGradeData, // New field to indicate data sufficiency
      };
    });

    // Apply filters
    let filtered = studentsWithAnalytics;

    if (performanceLevel && performanceLevel !== 'all') {
      filtered = filtered.filter(
        (s) => s.performanceLevel === performanceLevel,
      );
    }

    if (attendanceRange) {
      const [min, max] = attendanceRange.split('-').map(Number);
      filtered = filtered.filter(
        (s) => s.attendance >= min && s.attendance <= max,
      );
    }

    res.json({
      success: true,
      data: filtered,
      count: filtered.length,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get at-risk students
export const getAtRiskStudents = async (req, res) => {
  try {
    const students = await User.find({
      schoolId: req.schoolId,
      role: 'student',
      status: 'active',
    })
      .select('name email grade studentId')
      .sort({ grade: 1, name: 1 });

    // Attendance and grade data for all students: 2 queries in total
    const stats = await loadStudentStats(
      req.schoolId,
      students.map((s) => s._id),
      { withPayments: false },
    );

    const atRiskStudents = students.map((student) => {
      const key = String(student._id);
      // Attendance in the last 30 days
      const attendanceRecords = stats.attendance.get(key) || [];

      const totalDays = attendanceRecords.length;
      const presentDays = attendanceRecords.filter(
        (a) => a.status === 'present' || a.status === 'late',
      ).length;

      // Average score from grades
      const grades = stats.grades.get(key) || [];

      // IMPORTANT: Only calculate risk if there's sufficient data
      // Minimum threshold: at least 5 attendance records OR at least 3 grades
      const hasEnoughAttendanceData = totalDays >= 5;
      const hasEnoughGradeData = grades.length >= 3;

      // Skip students without sufficient data - they're not at risk, just new/no assessments yet
      if (!hasEnoughAttendanceData && !hasEnoughGradeData) {
        return null;
      }

      const attendance =
        totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
      const averageScore =
        grades.length > 0
          ? Math.round(
              grades.reduce(
                (sum, g) => sum + (g.score / g.maxScore) * 100,
                0,
              ) / grades.length,
            )
          : 0;

      // Only flag attendance as low if we have enough data
      const isLowAttendance = hasEnoughAttendanceData && attendance < 75;
      // Only flag performance as low if we have enough data
      const isLowPerformance = hasEnoughGradeData && averageScore < 60;

      const isAtRisk = isLowAttendance || isLowPerformance;

      if (!isAtRisk) return null;

      const reasons = [];
      if (isLowAttendance) reasons.push(`Low Attendance (${attendance}%)`);
      if (isLowPerformance)
        reasons.push(`Low Performance (${averageScore}%)`);

      return {
        id: student._id,
        name: student.name,
        email: student.email,
        studentId: student.studentId,
        grade: student.grade,
        attendance: attendance,
        averageScore: averageScore,
        reasons: reasons,
        severity: isLowAttendance && isLowPerformance ? 'High' : 'Medium',
      };
    });

    const filtered = atRiskStudents.filter((s) => s !== null);

    res.json({
      success: true,
      data: filtered,
      count: filtered.length,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
