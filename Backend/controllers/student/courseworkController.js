import User from '../../models/User.js';
import Course from '../../models/Course.js';
import Assignment from '../../models/Assignment.js';
import Submission from '../../models/Submission.js';
import StudyMaterial from '../../models/StudyMaterial.js';
import { assertSameSchoolStudent } from '../../middleware/tenantGuards.js';

// Get student assignments
export const getAssignments = async (req, res) => {
  try {
    const studentId = req.user?._id;
    const schoolId = req.schoolId;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required',
      });
    }

    // Load student to determine grade
    const student = await User.findOne({
      _id: studentId,
      schoolId,
      role: 'student',
    });
    if (!student || student.role !== 'student') {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }

    // Assignments targeted to student's grade (and active)
    const assignments = await Assignment.find({
      schoolId,
      grade: String(student.grade),
      status: 'active',
    })
      .populate('courseId', 'name code')
      .populate('teacherId', 'name')
      .sort({ dueDate: -1, createdAt: -1 });

    // Get all submissions for this student
    const submissions = await Submission.find({
      schoolId,
      studentId: student._id,
    }).select('assignmentId status marks submittedAt gradedAt');

    // Create a map of assignmentId -> submission
    const submissionMap = {};
    submissions.forEach((sub) => {
      submissionMap[sub.assignmentId.toString()] = {
        status: sub.status,
        marks: sub.marks,
        submittedAt: sub.submittedAt,
        gradedAt: sub.gradedAt,
      };
    });

    // Attach submission info to each assignment
    const assignmentsWithSubmissions = assignments.map((assignment) => {
      const assignmentObj = assignment.toObject();
      const submission = submissionMap[assignment._id.toString()];

      if (submission) {
        assignmentObj.submissionStatus = submission.status;
        assignmentObj.submittedAt = submission.submittedAt;
        assignmentObj.marks = submission.marks;
        assignmentObj.gradedAt = submission.gradedAt;
      } else {
        assignmentObj.submissionStatus = 'pending';
      }

      return assignmentObj;
    });

    res.json({
      success: true,
      assignments: assignmentsWithSubmissions,
    });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Submit assignment
export const submitAssignment = async (req, res) => {
  try {
    const studentId = req.user._id;
    const schoolId = req.schoolId;
    const { assignmentId, content, comments } = req.body; // Added 'comments'

    if (!assignmentId) {
      return res.status(400).json({
        success: false,
        message: 'Assignment ID is required',
      });
    }

    // Check if assignment exists
    const assignment = await Assignment.findOne({
      _id: assignmentId,
      schoolId,
      grade: String(req.user.grade),
      status: 'active',
    });
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found',
      });
    }

    // Check if already submitted
    const existingSubmission = await Submission.findOne({
      schoolId,
      assignmentId,
      studentId,
    });

    if (existingSubmission) {
      return res.status(400).json({
        success: false,
        message:
          'Assignment already submitted. Contact your teacher to resubmit.',
      });
    }

    // Enforce due date: block submissions after due date
    const now = new Date();
    if (assignment.dueDate && now > assignment.dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Submission closed. The due date has passed.',
      });
    }

    // Build attachments list from uploaded files and optional link fields
    const attachments = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        attachments.push({
          name: file.originalname,
          filename: file.filename,
          path: `/uploads/submissions/${file.filename}`,
          size: file.size,
          mimetype: file.mimetype,
        });
      }
    }
    // Optional single link
    if (req.body.link) {
      attachments.push({ url: req.body.link, name: 'Link' });
    }
    // Optional links as JSON array
    if (req.body.links) {
      try {
        const parsed = JSON.parse(req.body.links);
        if (Array.isArray(parsed)) {
          parsed.forEach((u) => {
            if (typeof u === 'string') attachments.push({ url: u });
            else if (u && typeof u === 'object') attachments.push(u);
          });
        }
      } catch (_) {
        // best-effort step: a failure here must not block the submission
      }
    }

    // 5. Create submission
    const submission = await Submission.create({
      schoolId,
      assignmentId,
      studentId,
      content: content || '',
      comments: comments || '',
      files: attachments,
      attachments: attachments, // For backward compatibility
      status: 'submitted',
      submittedAt: new Date(),
    });

    // 6. Populate details for response
    await submission.populate('assignmentId');
    await submission.populate('assignmentId.courseId');
    await submission.populate('gradedBy', 'name');

    res.json({
      success: true,
      message: 'Assignment submitted successfully',
      submission,
    });
  } catch (error) {
    console.error('Submit assignment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get submission details for a specific assignment
export const getSubmissionDetails = async (req, res) => {
  try {
    const studentId = req.user._id;
    const schoolId = req.schoolId;
    const { assignmentId } = req.params;

    const submission = await Submission.findOne({
      schoolId,
      assignmentId,
      studentId,
    })
      .populate('assignmentId', 'title description dueDate totalMarks')
      .populate('gradedBy', 'name');

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'No submission found for this assignment',
      });
    }

    res.json({
      success: true,
      submission,
    });
  } catch (error) {
    console.error('Get submission details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get study materials for student's grade
export const getStudyMaterials = async (req, res) => {
  try {
    const schoolId = req.schoolId;
    const student = await assertSameSchoolStudent(req.user.id, schoolId, {
      notFoundMessage: 'Student not found',
      forbiddenMessage: 'Student is not in your school',
    });

    // Find all courses for the student's grade
    const courses = await Course.find({ schoolId, grade: student.grade });
    const courseIds = courses.map((c) => c._id);

    // Get materials for those courses
    const materials = await StudyMaterial.find({
      schoolId,
      grade: student.grade,
      courseId: { $in: courseIds },
    })
      .populate('uploadedBy', 'name email')
      .populate('courseId', 'name code')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      materials,
    });
  } catch (error) {
    console.error('Get study materials error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({
      success: false,
      message: status === 500 ? 'Server error' : error.message,
      error: error.message,
    });
  }
};
