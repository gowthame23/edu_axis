import { schoolRoom } from '../../config/socket.js';
import User from '../../models/User.js';
import LeaveRequest from '../../models/LeaveRequest.js';
import {
  cacheKey,
  delCacheByPattern,
  getOrSetCache,
} from '../../services/cacheService.js';

import { escapeRegex } from '../../utils/escapeRegex.js';
import { isLockedDemoAccount, DEMO_LOCK_MESSAGE } from '../../utils/demoLock.js';
// Get all users
export const getUsers = async (req, res) => {
  try {
    const { role, q } = req.query;
    const key = cacheKey('admin-users', [req.schoolId, role || 'all', q || '']);

    const { payload, cacheHit } = await getOrSetCache(
      key,
      async () => {
        const filter = { schoolId: req.schoolId };
        if (role && role !== 'all') filter.role = role;
        if (q && q.trim()) {
          filter.$or = [
            { name: { $regex: escapeRegex(q), $options: 'i' } },
            { email: { $regex: escapeRegex(q), $options: 'i' } },
          ];
        }

        const users = await User.find(filter)
          .select('-password')
          .sort({ createdAt: -1 })
          .lean();
        return { users };
      },
      120,
    );

    res.setHeader('X-Cache', cacheHit ? 'HIT' : 'MISS');
    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// A school admin can only manage people inside their own school, so these are
// the only roles they may give. 'superadmin' runs the whole platform and is
// never handed out from a school's admin screen.
const SCHOOL_ROLES = ['student', 'teacher', 'admin'];

// Fields a school admin may change on an existing user. Anything else in the
// request (schoolId, tokenVersion, status flags, ...) is ignored.
const EDITABLE_USER_FIELDS = [
  'name',
  'email',
  'role',
  'phone',
  'dateOfBirth',
  'grade',
  'section',
  'subject',
  'gradesTeaching',
];

// Create new user
export const createUser = async (req, res) => {
  try {
    const { name, email, role, password, phone, dateOfBirth, grade, section } =
      req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required',
      });
    }

    const newRole = String(role || 'student').toLowerCase();
    if (!SCHOOL_ROLES.includes(newRole)) {
      return res.status(403).json({
        success: false,
        message: 'A school admin can only add students, teachers or admins.',
      });
    }

    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    const userData = {
      name,
      email,
      password, // Will be hashed by pre-save hook
      role: newRole,
      schoolId: req.schoolId, // Add school context from auth middleware
      phone,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
    };

    // Add student-specific fields
    if (grade) userData.grade = grade;
    if (section) userData.section = section;

    const newUser = await User.create(userData);

    await delCacheByPattern(`admin-users:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'User created successfully',
      user: newUser.toJSON(),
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
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Update user
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};

    const user = await User.findOne({ _id: id, schoolId: req.schoolId });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }
    if (
      isLockedDemoAccount(user) &&
      (body.password || body.email !== undefined || body.role !== undefined)
    ) {
      return res.status(403).json({ success: false, message: DEMO_LOCK_MESSAGE });
    }

    if (body.role !== undefined) {
      const newRole = String(body.role).toLowerCase();
      if (!SCHOOL_ROLES.includes(newRole)) {
        return res.status(403).json({
          success: false,
          message: 'A school admin can only give the student, teacher or admin role.',
        });
      }
      body.role = newRole;
    }
    if (body.email) body.email = String(body.email).toLowerCase();
    if (body.dateOfBirth) body.dateOfBirth = new Date(body.dateOfBirth);

    for (const field of EDITABLE_USER_FIELDS) {
      if (body[field] !== undefined) user[field] = body[field];
    }
    // Setting the password on the document (not via a raw update) lets the
    // pre-save hook hash it; bumping tokenVersion signs the user out elsewhere.
    if (body.password) {
      user.password = body.password;
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    }
    await user.save();
    const updatedUser = await User.findById(user._id).select('-password');

    await delCacheByPattern(`admin-users:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'User updated successfully',
      user: updatedUser,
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
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Delete user
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const target = await User.findOne({ _id: id, schoolId: req.schoolId })
      .select('email')
      .lean();
    if (isLockedDemoAccount(target)) {
      return res.status(403).json({ success: false, message: DEMO_LOCK_MESSAGE });
    }
    const deleted = await User.findOneAndDelete({
      _id: id,
      schoolId: req.schoolId,
    });

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }

    await delCacheByPattern(`admin-users:${req.schoolId}:*`);

    res.json({
      success: true,
      message: 'User deleted successfully',
      id,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Get leave requests (admin)
export const getLeaveRequests = async (req, res) => {
  try {
    const { status = 'pending' } = req.query;
    const filter = { schoolId: req.schoolId };
    if (status !== 'all') filter.status = status;
    const requests = await LeaveRequest.find(filter)
      .populate('requesterId', 'name email role grade section')
      .sort({ createdAt: -1 });
    res.json({ success: true, leaveRequests: requests });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};

// Decide a leave request (approve/reject)
export const decideLeaveRequest = async (req, res) => {
  try {
    const admin = req.user;
    const { id } = req.params;
    const { action, remarks } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid action' });
    }

    const lr = await LeaveRequest.findOne({ _id: id, schoolId: req.schoolId });
    if (!lr)
      return res
        .status(404)
        .json({ success: false, message: 'Leave request not found' });

    lr.status = action === 'approve' ? 'approved' : 'rejected';
    lr.reviewedBy = admin._id;
    lr.reviewedAt = new Date();
    lr.reviewRemarks = remarks || '';
    await lr.save();

    // Populate requesterId and return the updated document
    const populatedLR = await LeaveRequest.findOne({
      _id: id,
      schoolId: req.schoolId,
    })
      .populate('requesterId', 'name email role grade section')
      .populate('reviewedBy', 'name');

    // Emit updates
    const io = req.app.get('io');
    if (io) {
      io.to(schoolRoom(req.schoolId)).emit('leaveRequestUpdated', {
        id: lr._id,
        status: lr.status,
        reviewedBy: { id: String(admin._id), name: admin.name },
        reviewedAt: lr.reviewedAt,
        reviewRemarks: lr.reviewRemarks,
      });
    }

    res.json({
      success: true,
      message: `Leave ${lr.status}`,
      leaveRequest: populatedLR,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: 'Server error', error: error.message });
  }
};
