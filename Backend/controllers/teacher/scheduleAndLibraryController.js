import { schoolRoom } from '../../config/socket.js';
import LibraryResource from '../../models/LibraryResource.js';
import Course from '../../models/Course.js';
import Timetable from '../../models/Timetable.js';
import Schedule from '../../models/Schedule.js';
import { assertSameSchoolCourse } from '../../middleware/tenantGuards.js';
import { guardOrRespond } from './helpers.js';

// Get teacher timetable (all timetables for active classes)
export const getTeacherTimetable = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    if (!teacherId)
      return res.status(401).json({ success: false, message: 'Unauthorized' });

    const now = new Date();
    // Find courses taught by this teacher
    const courses = await Course.find({ teacherId, schoolId }).select(
      'grade section',
    );

    if (courses.length === 0) {
      return res.json({
        success: true,
        timetables: [],
        message: 'No courses assigned',
      });
    }

    // Build query for all classes this teacher teaches
    const classQueries = courses.map((c) => ({
      grade: String(c.grade),
      section: c.section || 'All',
    }));

    // Also include 'All' section timetables for each grade
    const grades = [...new Set(courses.map((c) => String(c.grade)))];
    grades.forEach((grade) => {
      classQueries.push({ grade, section: 'All' });
    });

    // Find active timetables for those classes
    const timetables = await Timetable.find({
      schoolId,
      isActive: true,
      effectiveFrom: { $lte: now },
      $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
      $and: [
        {
          $or: classQueries,
        },
      ],
    }).select(
      'grade section academicYear semester file effectiveFrom effectiveTo',
    );

    res.json({ success: true, timetables });
  } catch (error) {
    console.error('Get teacher timetable error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Create or update a class schedule entry
export const createScheduleEntry = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { courseId, grade, subject, dayOfWeek, startTime, endTime, room } =
      req.body;

    if (!teacherId)
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (
      !courseId ||
      !grade ||
      !subject ||
      !dayOfWeek ||
      !startTime ||
      !endTime
    ) {
      return res
        .status(400)
        .json({ success: false, message: 'Missing required fields' });
    }

    const course = await guardOrRespond(
      res,
      assertSameSchoolCourse(courseId, schoolId, {
        teacherId,
        forbiddenMessage: 'You can only schedule classes for your courses',
      }),
    );
    if (!course) return;

    // Optional overlap check: ensure no overlapping times for same teacher and day
    const overlap = await Schedule.findOne({
      schoolId,
      teacherId,
      dayOfWeek,
      $or: [
        {
          $and: [
            { startTime: { $lt: endTime } },
            { endTime: { $gt: startTime } },
          ],
        },
      ],
    });
    if (overlap) {
      return res.status(409).json({
        success: false,
        message: 'Time slot overlaps with an existing class',
      });
    }

    const entry = await Schedule.create({
      schoolId,
      teacherId,
      courseId,
      grade: String(grade),
      subject,
      dayOfWeek,
      startTime,
      endTime,
      room: room || '',
    });

    // Emit realtime schedule update to all clients
    try {
      const io = req.app.get('io');
      if (io) {
        await entry.populate('courseId', 'name code grade');
        // Include a concise payload with routing hints so teacher UIs for the same grade/course can refetch
        io.to(schoolRoom(req.schoolId)).emit('scheduleUpdated', {
          entry,
          courseId: String(entry.courseId?._id || courseId),
          grade: String(entry.grade),
          dayOfWeek: entry.dayOfWeek,
          startTime: entry.startTime,
          endTime: entry.endTime,
        });
      }
    } catch (e) {
      console.warn('Socket emit (scheduleUpdated) failed:', e.message);
    }

    res.status(201).json({ success: true, entry });
  } catch (error) {
    console.error('Create schedule entry error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// List weekly schedule for teacher (optionally by course)
export const getMySchedule = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { courseId } = req.query;
    if (!teacherId)
      return res.status(401).json({ success: false, message: 'Unauthorized' });

    // Find courses taught by this teacher
    const myCourses = await Course.find({ teacherId, schoolId }).select(
      '_id grade',
    );
    const myCourseIds = myCourses.map((c) => c._id);
    const myGrades = [...new Set(myCourses.map((c) => String(c.grade)))];

    // Build query: include own entries, and entries for courses this teacher teaches
    const query = {
      schoolId,
      $or: [
        { teacherId },
        { courseId: { $in: myCourseIds } },
        { grade: { $in: myGrades } },
      ],
    };
    if (courseId) {
      // Narrow to a specific course if provided
      query.$and = [{ courseId }];
    }

    const entries = await Schedule.find(query)
      .populate({
        path: 'courseId',
        select: 'name code grade teacherId',
        populate: { path: 'teacherId', select: 'name email' },
      })
      .populate('teacherId', 'name email')
      .sort({ dayOfWeek: 1, startTime: 1 });

    res.json({ success: true, entries });
  } catch (error) {
    console.error('Get schedule error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete a class schedule entry (teacher can delete only own entries)
export const deleteScheduleEntry = async (req, res) => {
  try {
    const teacherId = req.user?._id || req.user?.id;
    const schoolId = req.schoolId;
    const { id } = req.params;
    if (!teacherId)
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!id)
      return res
        .status(400)
        .json({ success: false, message: 'Schedule entry id is required' });

    const entry = await Schedule.findOne({ _id: id, schoolId }).populate(
      'courseId',
      'name code grade',
    );
    if (!entry)
      return res
        .status(404)
        .json({ success: false, message: 'Schedule entry not found' });

    if (String(entry.teacherId) !== String(teacherId)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own scheduled classes',
      });
    }

    await Schedule.deleteOne({ _id: id });

    // Emit realtime update to all clients to refresh
    try {
      const io = req.app.get('io');
      if (io) {
        io.to(schoolRoom(req.schoolId)).emit('scheduleUpdated', {
          action: 'deleted',
          entryId: String(id),
          courseId: String(entry.courseId?._id || entry.courseId),
          grade: String(entry.grade),
          dayOfWeek: entry.dayOfWeek,
          startTime: entry.startTime,
          endTime: entry.endTime,
        });
      }
    } catch (_) {
      // best-effort step: a failure here must not block the delete
    }

    return res.json({ success: true, message: 'Schedule entry deleted' });
  } catch (error) {
    console.error('Delete schedule entry error:', error);
    return res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Teacher: Create library resource (auto-publish for their grade/course)
export const createLibraryResource = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const {
      title,
      description,
      author,
      category,
      tags,
      grade = 'All',
      courseId,
      linkUrl,
    } = req.body;
    if (!title)
      return res
        .status(400)
        .json({ success: false, message: 'Title is required' });

    if (courseId) {
      const course = await guardOrRespond(
        res,
        assertSameSchoolCourse(courseId, schoolId, {
          teacherId,
          forbiddenMessage: 'Not allowed to publish for this course',
        }),
      );
      if (!course) return;
    }

    const resource = new LibraryResource({
      schoolId,
      title,
      description: description || '',
      author: author || '',
      category: category || 'General',
      tags: tags
        ? Array.isArray(tags)
          ? tags
          : String(tags)
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
        : [],
      grade: String(grade || 'All'),
      courseId: courseId || undefined,
      isExternal: !!linkUrl,
      linkUrl: linkUrl || '',
      createdBy: teacherId,
      isActive: true,
    });

    if (req.file) {
      resource.file = {
        path: `/uploads/library/${req.file.filename}`,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype,
      };
    }

    await resource.save();
    res
      .status(201)
      .json({ success: true, message: 'Resource published', resource });
  } catch (error) {
    console.error('Create library resource error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

export const listMyLibraryResources = async (req, res) => {
  try {
    const teacherId = req.user?._id;
    const schoolId = req.schoolId;
    const resources = await LibraryResource.find({
      schoolId,
      createdBy: teacherId,
      isActive: true,
    }).sort({ createdAt: -1 });
    res.json({ success: true, resources });
  } catch (error) {
    console.error('List library resources error:', error);
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
