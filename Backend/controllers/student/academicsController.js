import User from '../../models/User.js';
import Course from '../../models/Course.js';
import Assignment from '../../models/Assignment.js';
import Announcement from '../../models/Announcement.js';
import Attendance from '../../models/Attendance.js';
import Submission from '../../models/Submission.js';
import Grade from '../../models/Grade.js';
import { assertSameSchoolStudent } from '../../middleware/tenantGuards.js';
import { cacheKey, getOrSetCache } from '../../services/cacheService.js';
import { CACHE_TTL } from './constants.js';

// Get student dashboard data
export const getDashboard = async (req, res) => {
  try {
    const studentId = req.user?._id;
    const schoolId = req.schoolId;

    const key = cacheKey('student-dashboard', [schoolId, studentId]);
    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const student = await User.findOne({
          _id: studentId,
          role: 'student',
          schoolId,
        }).select('_id grade');

        if (!student) {
          return {
            status: 404,
            body: {
              success: false,
              message: 'Student not found',
            },
          };
        }

        const [
          pendingAssignments,
          totalCourses,
          totalAttendance,
          presentCount,
          completedAssignments,
          totalAssignments,
          grades,
        ] = await Promise.all([
          Assignment.countDocuments({
            schoolId,
            grade: String(student.grade),
            status: 'active',
          }),
          Course.countDocuments({
            schoolId,
            status: 'active',
            grade: Number(student.grade),
          }),
          Attendance.countDocuments({ schoolId, studentId: student._id }),
          Attendance.countDocuments({
            schoolId,
            studentId: student._id,
            status: 'present',
          }),
          Submission.countDocuments({
            schoolId,
            studentId: student._id,
            status: { $in: ['submitted', 'graded'] },
          }),
          Assignment.countDocuments({
            schoolId,
            grade: String(student.grade),
            status: 'active',
          }),
          Grade.find({ schoolId, studentId: student._id })
            .select('score')
            .lean(),
        ]);

        const attendancePercentage =
          totalAttendance > 0
            ? Math.round((presentCount / totalAttendance) * 100)
            : 0;

        let averageGrade = 0;
        if (grades.length > 0) {
          const totalScore = grades.reduce(
            (sum, grade) => sum + grade.score,
            0,
          );
          averageGrade = Math.round(totalScore / grades.length);
        }

        return {
          status: 200,
          body: {
            success: true,
            stats: {
              totalCourses,
              attendance: attendancePercentage,
              completedAssignments,
              totalAssignments,
              pendingAssignments,
              averageGrade,
              totalGrades: grades.length,
            },
          },
        };
      },
      CACHE_TTL.DASHBOARD,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.status(payload.status).json(payload.body);
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get student courses
export const getCourses = async (req, res) => {
  try {
    // Determine student from auth context only
    const studentId = req.user?._id;
    const schoolId = req.schoolId;
    if (!studentId) {
      return res
        .status(400)
        .json({ success: false, message: 'Student ID is required' });
    }

    const key = cacheKey('student-courses', [schoolId, studentId]);
    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const student = await User.findOne({
          _id: studentId,
          schoolId,
          role: 'student',
        })
          .select('grade')
          .lean();
        if (!student) {
          return {
            status: 404,
            body: { success: false, message: 'Student not found' },
          };
        }

        const courses = await Course.find({
          schoolId,
          status: 'active',
          grade: Number(student.grade),
        })
          .populate('teacherId', 'name email')
          .lean();

        return { status: 200, body: { success: true, courses } };
      },
      CACHE_TTL.COURSES,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.status(payload.status).json(payload.body);
  } catch (error) {
    console.error('Get courses error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get student grades
export const getGrades = async (req, res) => {
  try {
    const studentId = req.user?._id;
    const schoolId = req.schoolId;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required',
      });
    }

    // Pull graded submissions for this student and join assignment/course where available
    const gradedSubmissions = await Submission.find({
      schoolId,
      studentId,
      status: 'graded',
    })
      .populate({
        path: 'assignmentId',
        select: 'title totalMarks subject courseId',
        populate: { path: 'courseId', select: 'name code' },
      })
      .sort({ gradedAt: -1, updatedAt: -1 });

    const grades = gradedSubmissions.map((submission) => {
      const a = submission.assignmentId || {};
      const course = a.courseId || {};
      const subjectName = course.name || a.subject || 'N/A';
      const totalMarks = a.totalMarks || 100;
      return {
        _id: submission._id,
        subject: subjectName,
        assignment: a.title || 'Assignment',
        marks: submission.marks ?? 0,
        totalMarks: totalMarks,
        total: totalMarks,
        grade: calculateGrade(submission.marks ?? 0, totalMarks),
        date:
          submission.gradedAt || submission.updatedAt || submission.createdAt,
        createdAt:
          submission.gradedAt || submission.updatedAt || submission.createdAt,
        courseCode: course.code || undefined,
        feedback: submission.feedback || undefined,
        courseId: course,
        assignmentId: { title: a.title },
        course: subjectName,
      };
    });

    res.json({ success: true, grades });
  } catch (error) {
    console.error('Get grades error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Helper function to calculate grade
function calculateGrade(marks, total) {
  const percentage = (marks / total) * 100;
  if (percentage >= 90) return 'A+';
  if (percentage >= 85) return 'A';
  if (percentage >= 80) return 'A-';
  if (percentage >= 75) return 'B+';
  if (percentage >= 70) return 'B';
  if (percentage >= 65) return 'B-';
  if (percentage >= 60) return 'C+';
  if (percentage >= 55) return 'C';
  if (percentage >= 50) return 'C-';
  return 'F';
}

// Get student attendance
export const getAttendance = async (req, res) => {
  try {
    const studentId = req.user?._id;
    const schoolId = req.schoolId;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required',
      });
    }

    const attendanceRecords = await Attendance.find({ schoolId, studentId })
      .populate('courseId', 'name code')
      .sort({ date: -1 });

    const total = attendanceRecords.length;
    const present = attendanceRecords.filter(
      (a) => a.status === 'present',
    ).length;
    const absent = attendanceRecords.filter(
      (a) => a.status === 'absent',
    ).length;
    const late = attendanceRecords.filter((a) => a.status === 'late').length;
    const excused = attendanceRecords.filter(
      (a) => a.status === 'excused',
    ).length;

    res.json({
      success: true,
      attendance: {
        overall: total > 0 ? Math.round((present / total) * 100) : 0,
        present,
        absent,
        late,
        excused,
        total,
        records: attendanceRecords,
      },
    });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get course details
export const getCourseDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const schoolId = req.schoolId;
    const student = req.user;

    const course = await Course.findOne({
      _id: id,
      schoolId,
      status: 'active',
      grade: Number(student.grade),
    }).populate('teacherId', 'name email');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    // Get assignments for this course
    const assignments = await Assignment.find({
      schoolId,
      courseId: id,
      status: 'active',
    })
      .sort({ dueDate: -1 })
      .limit(5);

    // Get announcements for this course
    const announcements = await Announcement.find({
      schoolId,
      courseId: id,
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      course: {
        ...course.toObject(),
        recentAssignments: assignments,
        recentAnnouncements: announcements,
      },
    });
  } catch (error) {
    console.error('Get course details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get teachers for messaging
export const getTeachers = async (req, res) => {
  try {
    const studentId = req.user._id;
    const schoolId = req.schoolId;

    const key = cacheKey('student-teachers', [schoolId, studentId]);
    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const student = await assertSameSchoolStudent(studentId, schoolId, {
          notFoundMessage: 'Student not found',
          forbiddenMessage: 'Student is not in your school',
        });

        const courses = await Course.find({
          schoolId,
          grade: Number(student.grade),
          status: 'active',
        })
          .populate('teacherId', 'name email')
          .lean();

        const teachersMap = new Map();
        courses.forEach((course) => {
          if (course.teacherId && course.teacherId._id) {
            teachersMap.set(String(course.teacherId._id), {
              _id: course.teacherId._id,
              name: course.teacherId.name,
              email: course.teacherId.email,
              subject: course.name,
            });
          }
        });

        return { success: true, data: Array.from(teachersMap.values()) };
      },
      CACHE_TTL.TEACHERS,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    return res.json(payload);
  } catch (error) {
    console.error('Get teachers error:', error);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: status === 500 ? 'Server error' : error.message,
    });
  }
};
