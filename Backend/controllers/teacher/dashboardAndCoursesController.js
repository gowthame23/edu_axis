import Submission from '../../models/Submission.js';
import Assignment from '../../models/Assignment.js';
import User from '../../models/User.js';
import Course from '../../models/Course.js';
import Schedule from '../../models/Schedule.js';
import { assertSameSchoolCourse } from '../../middleware/tenantGuards.js';
import { guardOrRespond } from './helpers.js';

// Get teacher dashboard data
export const getDashboard = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;

    // Find courses assigned to this teacher
    const teacherCourses = await Course.find({ teacherId, schoolId });
    const courseIds = teacherCourses.map((c) => c._id);

    // Calculate total students across all teacher's courses
    const uniqueGrades = [...new Set(teacherCourses.map((c) => c.grade))];
    const totalStudents = await User.countDocuments({
      schoolId,
      role: 'student',
      grade: { $in: uniqueGrades },
    });

    // Calculate pending grading (submissions not yet graded)
    const pendingGrading = await Submission.countDocuments({
      assignmentId: {
        $in: await Assignment.find({
          schoolId,
          courseId: { $in: courseIds },
        }).distinct('_id'),
      },
      schoolId,
      grade: null,
    });

    // Calculate classes today from schedule
    const today = new Date();
    const dayOfWeek = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ][today.getDay()];

    const classesToday = await Schedule.countDocuments({
      schoolId,
      teacherId,
      dayOfWeek,
    });

    res.json({
      stats: {
        totalCourses: teacherCourses.length,
        totalStudents,
        pendingGrading,
        classesToday,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get teacher courses
export const getCourses = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;

    // Find all courses assigned to this teacher
    const courses = await Course.find({ teacherId, schoolId }).sort({
      grade: 1,
      name: 1,
    });

    // Calculate actual student count for each course based on grade
    const coursesWithStudentCount = await Promise.all(
      courses.map(async (course) => {
        const studentCount = await User.countDocuments({
          schoolId,
          role: 'student',
          grade: course.grade,
        });

        return {
          ...course.toObject(),
          students: studentCount,
        };
      }),
    );

    res.json({
      success: true,
      courses: coursesWithStudentCount,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get students list
export const getStudents = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { courseId, grade } = req.query;

    let query = { role: 'student', schoolId };

    // If courseId is provided, find the course and filter by its grade
    if (courseId) {
      const course = await guardOrRespond(
        res,
        assertSameSchoolCourse(courseId, schoolId, {
          teacherId,
          notFoundMessage: 'Course not found',
          forbiddenMessage: 'Course not found or access denied',
        }),
      );
      if (!course) return;
      query.grade = course.grade;
    }
    // If grade is provided directly, filter by grade
    else if (grade) {
      query.grade = Number(grade);
    }

    // Fetch students with optional filtering
    const students = await User.find(query)
      .select('name email studentId grade')
      .sort({ name: 1 });

    res.json({
      success: true,
      students,
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};
