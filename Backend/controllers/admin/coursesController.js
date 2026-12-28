import mongoose from 'mongoose';
import User from '../../models/User.js';
import Course from '../../models/Course.js';

// Get all courses
export const getCourses = async (req, res) => {
  try {
    const courses = await Course.find({ schoolId: req.schoolId }).sort({
      createdAt: -1,
    });

    // Count active students per grade with one query (not one per course).
    const grades = [...new Set(courses.map((course) => String(course.grade)))];
    const students = await User.find({
      schoolId: req.schoolId,
      role: 'student',
      grade: { $in: grades },
      status: 'active',
    })
      .select('grade')
      .lean();
    const countByGrade = new Map();
    for (const student of students) {
      const grade = String(student.grade);
      countByGrade.set(grade, (countByGrade.get(grade) || 0) + 1);
    }

    const coursesWithStudentCount = courses.map((course) => ({
      ...course.toObject(),
      students: countByGrade.get(String(course.grade)) || 0,
    }));

    res.json({ courses: coursesWithStudentCount });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getTeacherSubjects = async (req, res) => {
  try {
    const { teacherId } = req.params;
    if (!mongoose.isValidObjectId(teacherId)) {
      return res.status(400).json({ success: false, message: 'Invalid teacher id' });
    }

    // Validate teacher exists and belongs to this school
    const teacher = await User.findOne({
      _id: teacherId,
      schoolId: req.schoolId,
      role: 'teacher',
      status: 'active',
    }).select('name email teacherId phone');

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
      });
    }

    // Get all courses/subjects taught by this teacher
    const courses = await Course.find({
      schoolId: req.schoolId,
      teacherId: teacherId,
    }).sort({ grade: 1, name: 1 });

    // Calculate student count for each course
    const coursesWithDetails = await Promise.all(
      courses.map(async (course) => {
        const studentCount = await User.countDocuments({
          schoolId: req.schoolId,
          role: 'student',
          grade: String(course.grade),
          status: 'active',
        });

        return {
          _id: course._id,
          name: course.name,
          code: course.code,
          description: course.description,
          grade: course.grade,
          credits: course.credits,
          semester: course.semester,
          status: course.status,
          students: studentCount,
          createdAt: course.createdAt,
        };
      }),
    );

    // Group subjects by similar names (case-insensitive) for counting
    const subjectGroups = {};
    coursesWithDetails.forEach((course) => {
      const normalizedName = course.name.toLowerCase().trim();
      if (!subjectGroups[normalizedName]) {
        subjectGroups[normalizedName] = {
          displayName: course.name,
          count: 0,
          courses: [],
        };
      }
      subjectGroups[normalizedName].count++;
      subjectGroups[normalizedName].courses.push(course);
    });

    const groupedSubjects = Object.values(subjectGroups);

    res.json({
      success: true,
      teacher: {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        teacherId: teacher.teacherId,
        phone: teacher.phone,
      },
      subjects: coursesWithDetails,
      groupedSubjects: groupedSubjects,
      totalSubjects: coursesWithDetails.length,
      activeSubjects: coursesWithDetails.filter((c) => c.status === 'active')
        .length,
      uniqueSubjects: groupedSubjects.length,
    });
  } catch (error) {
    console.error('Error fetching teacher subjects:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

export const createCourse = async (req, res) => {
  try {
    const {
      name,
      code,
      description,
      teacher,
      teacherId: providedTeacherId,
      credits,
      grade,
      semester,
    } = req.body;

    // Prefer explicit teacherId if provided, otherwise resolve by name
    let teacherId = providedTeacherId || null;
    if (!teacherId && teacher && teacher !== 'TBD' && teacher.trim() !== '') {
      const teacherUser = await User.findOne({
        name: teacher,
        role: 'teacher',
        schoolId: req.schoolId,
      });
      if (teacherUser) teacherId = teacherUser._id;
    }

    const newCourse = await Course.create({
      schoolId: req.schoolId,
      name,
      code,
      teacherId,
      teacher: teacher || 'TBD',
      description,
      credits,
      grade,
      semester: semester || 'Annual',
    });

    res.json({
      success: true,
      message: 'Course created successfully',
      course: newCourse,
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
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: 'Course code already exists' });
    }
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update course
export const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // If teacherId provided explicitly, keep it. Otherwise, if teacher name provided, resolve to teacherId
    if (updates.teacherId) {
      // keep provided teacherId
    } else if (
      updates.teacher &&
      updates.teacher !== 'TBD' &&
      updates.teacher.trim() !== ''
    ) {
      const teacherUser = await User.findOne({
        name: updates.teacher,
        role: 'teacher',
        schoolId: req.schoolId,
      });
      if (teacherUser) {
        updates.teacherId = teacherUser._id;
      }
    }

    const course = await Course.findOneAndUpdate(
      { _id: id, schoolId: req.schoolId },
      updates,
      { new: true, runValidators: true },
    );

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: 'Course not found' });
    }

    res.json({
      success: true,
      message: 'Course updated successfully',
      course,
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
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: 'Course code already exists' });
    }
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete course
export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findOneAndDelete({
      _id: id,
      schoolId: req.schoolId,
    });

    if (!course) {
      return res
        .status(404)
        .json({ success: false, message: 'Course not found' });
    }

    res.json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Fee management
