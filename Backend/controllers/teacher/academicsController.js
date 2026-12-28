import { schoolRoom } from '../../config/socket.js';
import Submission from '../../models/Submission.js';
import Assignment from '../../models/Assignment.js';
import Attendance from '../../models/Attendance.js';
import {
  assertSameSchoolCourse,
  assertSameSchoolStudent,
} from '../../middleware/tenantGuards.js';
import { guardOrRespond } from './helpers.js';

// Mark attendance
export const markAttendance = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { studentId, courseId, status, date, remarks } = req.body;

    if (!studentId || !courseId || !status) {
      return res.status(400).json({
        success: false,
        message: 'studentId, courseId and status are required',
      });
    }
    if (!['present', 'absent', 'late', 'excused'].includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid status value' });
    }

    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        forbiddenMessage: 'Not allowed to mark attendance for this course',
      }),
    );
    if (!course) return;

    const student = await guardOrRespond(
      res,
      assertSameSchoolStudent(studentId, schoolId, {
        notFoundMessage: 'Student not found in your school',
        forbiddenMessage: 'Student not found in your school',
      }),
    );
    if (!student) return;

    // Keep only the day part of the date, so one day can't be saved twice
    const d = date ? new Date(date) : new Date();
    const dateNormalized = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()),
    );

    // Upsert attendance record for the day
    const attendance = await Attendance.findOneAndUpdate(
      { schoolId, studentId, courseId, date: dateNormalized },
      {
        $set: {
          schoolId,
          status,
          remarks: remarks || '',
          markedBy: teacherId,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).populate('courseId', 'name code');

    // Emit realtime update to clients
    const io = req.app.get('io');
    if (io) {
      io.to(schoolRoom(req.schoolId)).emit('attendanceUpdated', {
        studentId: String(studentId),
        courseId: String(courseId),
        record: attendance,
      });
    }

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendance,
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// Get attendance for a course on a specific day (defaults to today)
export const getAttendanceForCourse = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { courseId, date } = req.query;

    if (!courseId) {
      return res
        .status(400)
        .json({ success: false, message: 'courseId is required' });
    }

    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        select: 'teacherId',
        notFoundMessage: 'Course not found',
        forbiddenMessage: 'Not allowed to view attendance for this course',
      }),
    );
    if (!course) return;

    const d = date ? new Date(date) : new Date();
    const startOfDay = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()),
    );
    const endOfDay = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + 1),
    );

    const records = await Attendance.find({
      schoolId,
      courseId,
      date: { $gte: startOfDay, $lt: endOfDay },
    })
      .select('studentId status remarks date')
      .populate('studentId', 'name email studentId grade');

    res.json({ success: true, records });
  } catch (error) {
    console.error('Get attendance error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Submit grades
export const submitGrades = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { assignmentId, studentId, marks, feedback } = req.body;

    if (!assignmentId || !studentId || typeof marks !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'assignmentId, studentId and numeric marks are required',
      });
    }

    // Validate teacher exists (optional; role middleware already ensures role)
    if (!teacherId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Load assignment to validate totalMarks and optional relationships
    const assignment = await Assignment.findOne({
      _id: assignmentId,
      teacherId,
      schoolId,
    });
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found or access denied',
      });
    }

    // Validate student exists
    const student = await guardOrRespond(
      res,
      assertSameSchoolStudent(studentId, schoolId, {
        notFoundMessage: 'Student not found in your school',
        forbiddenMessage: 'Student not found in your school',
      }),
    );
    if (!student) return;

    // Bounds check for marks
    const totalMarks = assignment.totalMarks || 100;
    if (marks < 0 || marks > totalMarks) {
      return res.status(400).json({
        success: false,
        message: `Marks must be between 0 and ${totalMarks}`,
      });
    }

    // Find existing submission; if not present, create one so grades can be recorded
    let submission = await Submission.findOne({
      assignmentId,
      studentId,
      schoolId,
    });
    if (!submission) {
      submission = new Submission({
        schoolId,
        assignmentId,
        studentId,
        status: 'submitted',
        submittedAt: new Date(),
      });
    }

    submission.marks = marks;
    submission.feedback = feedback || submission.feedback;
    submission.status = 'graded';
    submission.gradedAt = new Date();
    submission.gradedBy = teacherId;
    await submission.save();

    res.json({
      success: true,
      message: 'Grade recorded successfully',
      submission,
    });
  } catch (error) {
    console.error('Submit grades error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get assignments (real data)
export const getAssignments = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const assignments = await Assignment.find({ teacherId, schoolId })
      .populate('courseId', 'name code grade')
      .sort({ createdAt: -1 });
    res.json({ success: true, assignments });
  } catch (error) {
    console.error('Get assignments error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// List student submissions for a specific assignment
export const getSubmissionsForAssignment = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { assignmentId } = req.params;

    if (!assignmentId) {
      return res
        .status(400)
        .json({ success: false, message: 'assignmentId is required' });
    }

    // Verify the assignment belongs to this teacher
    const assignment = await Assignment.findOne({
      _id: assignmentId,
      schoolId,
    }).populate('courseId', 'name code grade teacherId');
    if (!assignment) {
      return res
        .status(404)
        .json({ success: false, message: 'Assignment not found' });
    }
    if (String(assignment.teacherId) !== String(teacherId)) {
      return res.status(403).json({
        success: false,
        message: 'Not allowed to view submissions for this assignment',
      });
    }

    const submissions = await Submission.find({ assignmentId, schoolId })
      .populate('studentId', 'name email studentId grade section')
      .populate('gradedBy', 'name')
      .sort({ submittedAt: -1 });

    // Ensure all submissions have the correct structure
    const formattedSubmissions = submissions.map((sub) => ({
      _id: sub._id,
      assignmentId: sub.assignmentId,
      studentId: sub.studentId,
      content: sub.content || '',
      comments: sub.comments || '',
      files: sub.files || [],
      attachments: sub.attachments || sub.files || [],
      submittedAt: sub.submittedAt,
      status: sub.status,
      marks: sub.marks,
      feedback: sub.feedback,
      gradedAt: sub.gradedAt,
      gradedBy: sub.gradedBy,
    }));

    res.json({
      success: true,
      submissions: formattedSubmissions,
      assignment: {
        _id: assignment._id,
        title: assignment.title,
        dueDate: assignment.dueDate,
        totalMarks: assignment.totalMarks,
        courseId: assignment.courseId,
      },
    });
  } catch (error) {
    console.error('Get submissions for assignment error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create assignment
export const createAssignment = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    // Data comes from multipart form, so fields are in req.body and files in req.files
    const { title, description, courseId, dueDate, totalMarks } = req.body;

    if (!title || !courseId || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Title, courseId and dueDate are required',
      });
    }

    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        forbiddenMessage: 'Course not found or access denied',
      }),
    );
    if (!course) return;

    // Process uploaded files
    const attachments = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        attachments.push({
          name: file.originalname,
          filename: file.filename, // stored filename on server
          path: `/uploads/assignments/${file.filename}`,
          size: file.size,
          mimetype: file.mimetype,
        });
      }
    }

    const assignment = await Assignment.create({
      schoolId,
      title,
      description: description || '',
      subject: course.name,
      grade: String(course.grade),
      section: 'All',
      teacherId,
      courseId,
      dueDate: new Date(dueDate),
      totalMarks: totalMarks ? Number(totalMarks) : 100,
      attachments,
      status: 'active',
    });

    await assignment.populate('courseId', 'name code grade');

    // Emit realtime socket event so students (by grade) can refresh assignments list
    try {
      const io = req.app.get('io');
      if (io) {
        io.to(schoolRoom(req.schoolId)).emit('assignmentCreated', {
          assignment: {
            _id: assignment._id,
            title: assignment.title,
            description: assignment.description,
            dueDate: assignment.dueDate,
            totalMarks: assignment.totalMarks,
            courseId: assignment.courseId, // populated doc
            attachments: assignment.attachments,
            status: assignment.status,
            grade: assignment.grade,
          },
          grade: assignment.grade,
          courseId: String(assignment.courseId?._id || assignment.courseId),
        });
      }
    } catch (e) {
      console.warn('Socket emit (assignmentCreated) failed:', e.message);
    }

    res
      .status(201)
      .json({ success: true, message: 'Assignment created', assignment });
  } catch (error) {
    console.error('Create assignment error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
