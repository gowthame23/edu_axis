import { schoolRoom } from '../../config/socket.js';
import Course from '../../models/Course.js';
import Announcement from '../../models/Announcement.js';
import Timetable from '../../models/Timetable.js';
import LeaveRequest from '../../models/LeaveRequest.js';
import Schedule from '../../models/Schedule.js';
import LibraryResource from '../../models/LibraryResource.js';
import {
  cacheKey,
  delCacheByPattern,
  getOrSetCache,
} from '../../services/cacheService.js';
import { CACHE_TTL } from './constants.js';

// Get student timetable
export const getTimetable = async (req, res) => {
  try {
    const student = req.user; // User is already loaded by auth middleware
    const schoolId = req.schoolId;

    // Find active timetable for student's grade and section (or grade-wide 'All')
    const now = new Date();
    const sectionValue = student.section ? String(student.section) : 'All';

    // Prefer section-specific if available
    let timetableDoc = await Timetable.findOne({
      schoolId,
      grade: student.grade,
      section: sectionValue,
      isActive: true,
      effectiveFrom: { $lte: now },
      $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
    });

    // Fallback to 'All' if no section-specific timetable
    if (!timetableDoc && sectionValue !== 'All') {
      timetableDoc = await Timetable.findOne({
        schoolId,
        grade: student.grade,
        section: 'All',
        isActive: true,
        effectiveFrom: { $lte: now },
        $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
      });
    }

    if (!timetableDoc) {
      return res.json({
        success: true,
        timetable: null,
        message: 'No timetable uploaded yet for your class',
      });
    }

    res.json({
      success: true,
      timetable: {
        grade: timetableDoc.grade,
        section: timetableDoc.section,
        academicYear: timetableDoc.academicYear,
        semester: timetableDoc.semester,
        file: timetableDoc.file,
        effectiveFrom: timetableDoc.effectiveFrom,
        effectiveTo: timetableDoc.effectiveTo,
      },
    });
  } catch (error) {
    console.error('Get timetable error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Weekly class schedule for student (by grade and enrolled courses)
export const getSchedule = async (req, res) => {
  try {
    const student = req.user;
    const schoolId = req.schoolId;
    if (!student)
      return res.status(401).json({ success: false, message: 'Unauthorized' });

    // Find active courses for the student's grade
    const courses = await Course.find({
      schoolId,
      status: 'active',
      grade: Number(student.grade),
    }).select('_id name grade');
    const courseIds = courses.map((c) => c._id);

    const entries = await Schedule.find({
      schoolId,
      courseId: { $in: courseIds },
    })
      .populate('courseId', 'name code grade')
      .sort({ dayOfWeek: 1, startTime: 1 });

    res.json({ success: true, entries });
  } catch (error) {
    console.error('Get student schedule error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create a leave request (student)
export const createLeaveRequest = async (req, res) => {
  try {
    const student = req.user;
    const { startDate, endDate, reason, type } = req.body;

    if (!startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'startDate, endDate and reason are required',
      });
    }

    // Server-side validation for date logic
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start) || isNaN(end)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid date format' });
    }
    if (start < today) {
      return res
        .status(400)
        .json({ success: false, message: 'Start date cannot be in the past' });
    }
    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be before start date',
      });
    }

    const lr = await LeaveRequest.create({
      schoolId: req.schoolId,
      requesterId: student._id,
      requesterRole: 'student',
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason,
      type: type || 'other',
    });

    // Notify admins via socket
    const io = req.app.get('io');
    if (io) {
      io.to(schoolRoom(req.schoolId)).emit('leaveRequestCreated', {
        id: lr._id,
        requester: {
          id: String(student._id),
          name: student.name,
          role: 'student',
        },
        startDate: lr.startDate,
        endDate: lr.endDate,
        days: lr.days,
        type: lr.type,
        status: lr.status,
      });
    }

    res.json({
      success: true,
      message: 'Leave request submitted',
      leaveRequest: lr,
    });
  } catch (error) {
    console.error('Create leave request error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get own leave requests (student)
export const getMyLeaveRequests = async (req, res) => {
  try {
    const studentId = req.user._id;
    const items = await LeaveRequest.find({
      schoolId: req.schoolId,
      requesterId: studentId,
      requesterRole: 'student',
    }).sort({ createdAt: -1 });
    res.json({ success: true, leaveRequests: items });
  } catch (error) {
    console.error('Get my leave requests error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get announcements
export const getAnnouncements = async (req, res) => {
  try {
    const student = req.user; // Loaded by auth middleware

    const key = cacheKey('student-announcements', [
      req.schoolId,
      student._id,
      student.grade,
    ]);
    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const announcements = await Announcement.find({
          schoolId: req.schoolId,
          isActive: true,
          hiddenBy: { $ne: student._id },
          $or: [{ targetAudience: 'all' }, { targetAudience: 'students' }],
          $and: [
            {
              $or: [
                { grade: { $exists: false } },
                { grade: null },
                { grade: String(student.grade) },
              ],
            },
            {
              $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
            },
          ],
        })
          .populate('createdBy', 'name')
          .populate('courseId', 'name code')
          .sort({ priority: -1, createdAt: -1 })
          .limit(20)
          .lean();

        return {
          success: true,
          announcements,
        };
      },
      CACHE_TTL.ANNOUNCEMENTS,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.json(payload);
  } catch (error) {
    console.error('Get announcements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Mark announcement as read
export const markAnnouncementAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user._id;

    const announcement = await Announcement.findOne({
      _id: id,
      schoolId: req.schoolId,
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found',
      });
    }

    // Add student to readBy array if not already there
    if (!announcement.readBy.includes(studentId)) {
      announcement.readBy.push(studentId);
      await announcement.save();
    }

    await delCacheByPattern(
      `student-announcements:${req.schoolId}:${studentId}:*`,
    );

    res.json({
      success: true,
      message: 'Announcement marked as read',
    });
  } catch (error) {
    console.error('Mark announcement as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Hide/Delete announcement for student
export const hideAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user._id;

    const announcement = await Announcement.findOne({
      _id: id,
      schoolId: req.schoolId,
    });

    if (!announcement) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found',
      });
    }

    // Add student to hiddenBy array if not already there
    if (!announcement.hiddenBy.includes(studentId)) {
      announcement.hiddenBy.push(studentId);
      await announcement.save();
    }

    await delCacheByPattern(
      `student-announcements:${req.schoolId}:${studentId}:*`,
    );

    res.json({
      success: true,
      message: 'Announcement deleted',
    });
  } catch (error) {
    console.error('Hide announcement error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Clear all announcements for student
export const clearAllAnnouncements = async (req, res) => {
  try {
    const studentId = req.user._id;
    const student = req.user;

    // Find all announcements visible to this student
    const announcements = await Announcement.find({
      schoolId: req.schoolId,
      isActive: true,
      hiddenBy: { $ne: studentId },
      $or: [{ targetAudience: 'all' }, { targetAudience: 'students' }],
      $and: [
        {
          $or: [
            { grade: { $exists: false } },
            { grade: null },
            { grade: String(student.grade) },
          ],
        },
        {
          $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        },
      ],
    });

    // Add student to hiddenBy array for all announcements
    const updatePromises = announcements.map((announcement) => {
      if (!announcement.hiddenBy.includes(studentId)) {
        announcement.hiddenBy.push(studentId);
        return announcement.save();
      }
      return Promise.resolve();
    });

    await Promise.all(updatePromises);

    await delCacheByPattern(
      `student-announcements:${req.schoolId}:${studentId}:*`,
    );

    res.json({
      success: true,
      message: `${announcements.length} announcements cleared`,
      count: announcements.length,
    });
  } catch (error) {
    console.error('Clear all announcements error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

// Library resources (catalog mode)
export const getLibraryResources = async (req, res) => {
  try {
    const student = req.user;
    const studentGrade = String(student.grade || 'All');
    const { search, category, tag } = req.query || {};

    const query = { schoolId: req.schoolId, isActive: true, $and: [] };
    query.$and.push({ $or: [{ grade: 'All' }, { grade: studentGrade }] });
    if (category) query.$and.push({ category });
    if (tag) query.$and.push({ tags: tag });
    if (search) query.$and.push({ $text: { $search: search } });
    if (!query.$and.length) delete query.$and;

    const key = cacheKey('student-library', [
      req.schoolId,
      student._id,
      studentGrade,
      search,
      category,
      tag,
    ]);
    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const resources = await LibraryResource.find(query)
          .select('_id title author category isExternal linkUrl file tags')
          .sort({ createdAt: -1 })
          .limit(100)
          .lean();

        const availableResources = resources.map((resource) => ({
          _id: resource._id,
          title: resource.title,
          author: resource.author,
          category: resource.category,
          available: 1,
          downloadUrl: resource.isExternal
            ? resource.linkUrl
            : resource.file?.path || '',
          fileType: resource.isExternal
            ? 'link'
            : resource.file?.mimetype || 'file',
          tags: resource.tags,
        }));

        return {
          success: true,
          library: {
            availableResources,
            borrowedBooks: [],
            overdueItems: 0,
          },
        };
      },
      CACHE_TTL.LIBRARY,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.json(payload);
  } catch (error) {
    console.error('Get library resources error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
