import mongoose from 'mongoose';
import PerformanceAnalytic from '../models/PerformanceAnalytic.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Submission from '../models/Submission.js';
import Attendance from '../models/Attendance.js';

// Strict 24-character hexadecimal ObjectId validator
export const isValidObjectId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return /^[0-9a-fA-F]{24}$/.test(id);
};

export const toObjectId = (id) => {
  return isValidObjectId(id) ? new mongoose.Types.ObjectId(id) : id;
};

// Get student performance analytics
export const getStudentPerformance = async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    const { schoolId } = req.user;

    if (studentId && !isValidObjectId(studentId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid studentId format' });
    }
    if (courseId && courseId !== 'undefined' && !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid courseId format' });
    }

    const query = {
      studentId: toObjectId(studentId),
      schoolId: toObjectId(schoolId),
    };

    if (courseId && courseId !== 'undefined') {
      query.courseId = toObjectId(courseId);
    }

    const analytics = await PerformanceAnalytic.findOne(query);

    if (!analytics) {
      return res.status(404).json({
        success: false,
        message: 'Performance analytics not found',
      });
    }

    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (err) {
    console.error('Error fetching performance:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch performance analytics',
      error: err.message,
    });
  }
};

// Calculate and update student analytics
export const updateStudentPerformance = async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    const { schoolId } = req.user;

    // Get quiz attempts
    const quizAttempts = await QuizAttempt.find({
      studentId,
      courseId,
      schoolId,
      status: 'passed',
    });

    const quizScores = quizAttempts.map((q) => q.percentageScore);

    // Get submissions (assignments)
    const submissions = await Submission.find({
      studentId,
      courseId,
      schoolId,
    });

    const submissionScores = submissions.map((s) => s.score || 0);

    // Get attendance
    const attendance = await Attendance.find({
      studentId,
      courseId,
      schoolId,
    });

    const totalClasses = attendance.length;
    const presentClasses = attendance.filter(
      (a) => a.status === 'present',
    ).length;

    // Determine risk level
    const riskFactors = [];
    if (
      submissionScores.length > 0 &&
      submissionScores.reduce((a, b) => a + b) / submissionScores.length < 50
    ) {
      riskFactors.push('Low Assignment Scores');
    }
    if (
      quizScores.length > 0 &&
      quizScores.reduce((a, b) => a + b) / quizScores.length < 50
    ) {
      riskFactors.push('Failing Tests');
    }
    if (totalClasses > 0 && presentClasses / totalClasses < 0.75) {
      riskFactors.push('Low Attendance');
    }

    const riskLevel =
      riskFactors.length > 1
        ? 'critical'
        : riskFactors.length > 0
          ? 'high'
          : 'low';

    // Update or create analytics
    const analytics = await PerformanceAnalytic.findOneAndUpdate(
      { studentId, courseId, schoolId },
      {
        assignments: {
          completed: submissions.filter((s) => s.status === 'submitted').length,
          pending: submissions.filter((s) => s.status === 'pending').length,
          averageScore:
            submissionScores.length > 0
              ? submissionScores.reduce((a, b) => a + b) /
                submissionScores.length
              : 0,
          scores: submissionScores,
        },
        tests: {
          quizzesTaken: quizAttempts.length,
          averageScore:
            quizScores.length > 0
              ? quizScores.reduce((a, b) => a + b) / quizScores.length
              : 0,
          highestScore: quizScores.length > 0 ? Math.max(...quizScores) : 0,
          lowestScore: quizScores.length > 0 ? Math.min(...quizScores) : 0,
          scores: quizScores,
        },
        attendance: {
          totalClasses,
          classesAttended: presentClasses,
          percentage:
            totalClasses > 0 ? (presentClasses / totalClasses) * 100 : 0,
        },
        riskFactors,
        riskLevel,
        lastUpdated: new Date(),
      },
      { upsert: true, new: true },
    );

    res.status(200).json({
      success: true,
      message: 'Performance analytics updated',
      data: analytics,
    });
  } catch (err) {
    console.error('Error updating performance:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to update performance analytics',
      error: err.message,
    });
  }
};

// Get at-risk students (MongoDB Aggregation Pipeline with $match, $lookup, $project)
export const getAtRiskStudents = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { schoolId } = req.user;

    if (courseId && courseId !== 'undefined' && !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid courseId format' });
    }

    const matchStage = {
      schoolId: toObjectId(schoolId),
      riskLevel: { $in: ['high', 'critical'] },
    };

    if (courseId && courseId !== 'undefined') {
      matchStage.courseId = toObjectId(courseId);
    }

    const atRiskStudents = await PerformanceAnalytic.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'users',
          localField: 'studentId',
          foreignField: '_id',
          as: 'student',
        },
      },
      {
        $unwind: { path: '$student', preserveNullAndEmptyArrays: true },
      },
      {
        $project: {
          schoolId: 0,
          'student.password': 0,
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: atRiskStudents,
      count: atRiskStudents.length,
    });
  } catch (err) {
    console.error('Error fetching at-risk students:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch at-risk students',
      error: err.message,
    });
  }
};

// Get class performance report (MongoDB Aggregation Pipeline with $facet, $group, $bucket)
export const getClassPerformanceReport = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { schoolId } = req.user;

    if (courseId && !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid courseId format' });
    }

    const courseObjId = toObjectId(courseId);
    const schoolObjId = toObjectId(schoolId);

    const aggResults = await PerformanceAnalytic.aggregate([
      {
        $match: {
          courseId: courseObjId,
          schoolId: schoolObjId,
        },
      },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalStudents: { $sum: 1 },
                classAverage: { $avg: '$tests.averageScore' },
                averageAttendance: { $avg: '$attendance.percentage' },
                atRiskCount: {
                  $sum: {
                    $cond: [
                      { $in: ['$riskLevel', ['high', 'critical']] },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          scores: [
            { $project: { score: '$tests.averageScore' } },
            { $sort: { score: 1 } },
          ],
          distribution: [
            {
              $bucket: {
                groupBy: '$tests.averageScore',
                boundaries: [0, 60, 75, 90, 101],
                default: 'below',
                output: { count: { $sum: 1 } },
              },
            },
          ],
        },
      },
    ]);

    const summary = aggResults[0]?.summary[0] || {
      totalStudents: 0,
      classAverage: 0,
      averageAttendance: 0,
      atRiskCount: 0,
    };

    const sortedScores = (aggResults[0]?.scores || [])
      .map((s) => s.score)
      .filter((s) => s != null && !isNaN(s));
    let trueMedian = 0;
    if (sortedScores.length > 0) {
      const mid = Math.floor(sortedScores.length / 2);
      trueMedian =
        sortedScores.length % 2 !== 0
          ? sortedScores[mid]
          : (sortedScores[mid - 1] + sortedScores[mid]) / 2;
    }

    const buckets = aggResults[0]?.distribution || [];
    const distMap = {
      below: buckets.find((b) => b._id === 0)?.count || 0,
      average: buckets.find((b) => b._id === 60)?.count || 0,
      good: buckets.find((b) => b._id === 75)?.count || 0,
      excellent: buckets.find((b) => b._id === 90)?.count || 0,
    };

    const report = {
      totalStudents: summary.totalStudents,
      classAverage: Math.round((summary.classAverage || 0) * 10) / 10,
      classMedian: Math.round(trueMedian * 10) / 10,
      distribution: distMap,
      averageAttendance: Math.round((summary.averageAttendance || 0) * 10) / 10,
      atRiskCount: summary.atRiskCount,
    };

    res.status(200).json({
      success: true,
      data: report,
    });
  } catch (err) {
    console.error('Error fetching class report:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class performance report',
      error: err.message,
    });
  }
};

// Get student performance trend (MongoDB Aggregation Pipeline with $match, $sort, $project)
export const getPerformanceTrend = async (req, res) => {
  try {
    const { studentId, courseId } = req.params;
    const { schoolId } = req.user;

    if (studentId && !isValidObjectId(studentId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid studentId format' });
    }
    if (courseId && courseId !== 'undefined' && !isValidObjectId(courseId)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid courseId format' });
    }

    const matchStage = {
      studentId: toObjectId(studentId),
      schoolId: toObjectId(schoolId),
    };

    if (courseId && courseId !== 'undefined') {
      matchStage.courseId = toObjectId(courseId);
    }

    const quizAttempts = await QuizAttempt.aggregate([
      { $match: matchStage },
      { $sort: { createdAt: 1 } },
      {
        $project: {
          score: '$percentageScore',
          date: '$createdAt',
        },
      },
    ]);

    const trend = quizAttempts.map((q) => ({
      date: new Date(q.date).toLocaleDateString(),
      score: q.score,
    }));

    // Determine trend direction
    if (trend.length > 1) {
      const recentScores = trend.slice(-5);
      const oldScores = trend.slice(0, Math.max(1, trend.length - 5));
      const recentAvg =
        recentScores.reduce((a, b) => a + b.score, 0) / recentScores.length;
      const oldAvg =
        oldScores.reduce((a, b) => a + b.score, 0) / oldScores.length;
      const trendDirection =
        recentAvg > oldAvg
          ? 'improving'
          : recentAvg < oldAvg
            ? 'declining'
            : 'stable';

      return res.status(200).json({
        success: true,
        data: {
          trend,
          direction: trendDirection,
          recentAverage: recentAvg,
          previousAverage: oldAvg,
        },
      });
    }

    res.status(200).json({
      success: true,
      data: {
        trend,
        direction: 'no-data',
      },
    });
  } catch (err) {
    console.error('Error fetching performance trend:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch performance trend',
      error: err.message,
    });
  }
};
