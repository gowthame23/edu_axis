import { schoolRoom } from '../../config/socket.js';
import Announcement from '../../models/Announcement.js';
import LeaveRequest from '../../models/LeaveRequest.js';
import StudyMaterial from '../../models/StudyMaterial.js';
import { assertSameSchoolCourse } from '../../middleware/tenantGuards.js';
import { guardOrRespond } from './helpers.js';

// Post announcement
export const postAnnouncement = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { title, content, targetAudience, priority, courseId } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required',
      });
    }

    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'Course is required',
      });
    }

    // Find the course to get the grade
    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        notFoundMessage: 'Course not found',
        forbiddenMessage: 'Not allowed to post announcement for this course',
      }),
    );
    if (!course) return;

    // Create announcement in database
    const announcement = await Announcement.create({
      schoolId,
      title,
      content,
      createdBy: teacherId,
      createdByRole: 'teacher',
      targetAudience: targetAudience || 'students',
      priority: priority || 'normal',
      courseId,
      grade: String(course.grade),
      isActive: true,
    });

    // Populate creator details and course
    await announcement.populate('createdBy', 'name email');
    await announcement.populate('courseId', 'name code grade');

    // Emit realtime socket event for students of this grade
    try {
      const io = req.app.get('io');
      if (io) {
        io.to(schoolRoom(req.schoolId)).emit('announcementCreated', {
          announcement: {
            _id: announcement._id,
            title: announcement.title,
            content: announcement.content,
            priority: announcement.priority,
            targetAudience: announcement.targetAudience,
            createdBy: announcement.createdBy,
            courseId: announcement.courseId,
            grade: announcement.grade,
            createdAt: announcement.createdAt,
          },
          grade: announcement.grade,
        });
      }
    } catch (e) {
      console.warn('Socket emit (announcementCreated) failed:', e.message);
    }

    res.status(201).json({
      success: true,
      message: 'Announcement posted successfully',
      announcement,
    });
  } catch (error) {
    console.error('Post announcement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get teacher's announcements
export const getAnnouncements = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;

    const announcements = await Announcement.find({
      schoolId,
      createdBy: teacherId,
      isActive: true,
    })
      .populate('courseId', 'name code grade')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      announcements,
    });
  } catch (error) {
    console.error('Get announcements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Delete announcement
export const deleteAnnouncement = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const { id } = req.params;

    // Find announcement
    const announcement = await Announcement.findOne({ _id: id, schoolId });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found',
      });
    }

    // Verify teacher owns this announcement
    if (String(announcement.createdBy) !== String(teacherId)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this announcement',
      });
    }

    // Soft delete by setting isActive to false
    announcement.isActive = false;
    await announcement.save();

    res.json({
      success: true,
      message: 'Announcement deleted successfully',
    });
  } catch (error) {
    console.error('Delete announcement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Apply for leave
export const applyLeave = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { leaveType, startDate, endDate, reason } = req.body;

    // Validation
    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date',
      });
    }

    // Create leave request
    const leaveRequest = new LeaveRequest({
      schoolId,
      requesterId: teacherId,
      requesterRole: 'teacher',
      type: leaveType,
      startDate: start,
      endDate: end,
      reason,
      status: 'pending',
    });

    await leaveRequest.save();

    // Populate requester info
    await leaveRequest.populate('requesterId', 'name email');

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully',
      leaveRequest,
    });
  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get teacher's leave requests
export const getLeaveRequests = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;

    const requests = await LeaveRequest.find({
      schoolId,
      requesterId: teacherId,
    })
      .populate('requesterId', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      leaveRequests: requests,
    });
  } catch (error) {
    console.error('Get leave requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Upload study material
export const uploadStudyMaterial = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { title, description, grade, courseId } = req.body;

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: 'No file uploaded' });
    }

    if (!title || !grade || !courseId) {
      return res.status(400).json({
        success: false,
        message: 'Title, grade, and course are required',
      });
    }

    // Verify the course belongs to the teacher
    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        forbiddenMessage: 'You can only upload materials for your courses',
      }),
    );
    if (!course) return;

    const studyMaterial = new StudyMaterial({
      schoolId,
      title,
      description,
      grade: parseInt(grade),
      courseId,
      subject: course.name,
      fileUrl: `/uploads/study-materials/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      uploadedBy: teacherId,
    });

    await studyMaterial.save();

    res.status(201).json({
      success: true,
      message: 'Study material uploaded successfully',
      material: studyMaterial,
    });
  } catch (error) {
    console.error('Upload study material error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Get study materials uploaded by teacher
export const getMyStudyMaterials = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;

    const materials = await StudyMaterial.find({
      schoolId,
      uploadedBy: teacherId,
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
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Delete study material
export const deleteStudyMaterial = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { id } = req.params;

    const material = await StudyMaterial.findOne({
      _id: id,
      schoolId,
      uploadedBy: teacherId,
    });

    if (!material) {
      return res
        .status(404)
        .json({ success: false, message: 'Study material not found' });
    }

    await StudyMaterial.deleteOne({ _id: id });

    res.json({
      success: true,
      message: 'Study material deleted successfully',
    });
  } catch (error) {
    console.error('Delete study material error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};
