import express from 'express';
import {
  getStudentEnrollments,
  getAvailableCourses,
  enrollCourse,
  getCourseEnrollmentStats,
  updateEnrollment,
  dropCourse,
} from '../controllers/enrollmentController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { studentSelfOnly } from '../middleware/tenantGuards.js';
import { registerObjectIdParams } from '../middleware/validateObjectIds.js';

const router = express.Router();
// Malformed ids in the URL get a 400 here instead of a 500 from Mongoose.
registerObjectIdParams(router);

router.use(authMiddleware);

// Get student enrollments
router.get('/student/:studentId', studentSelfOnly(), getStudentEnrollments);

// Get available courses for enrollment
router.get('/available/:studentId', studentSelfOnly(), getAvailableCourses);

// Enroll in a course
router.post('/enroll', enrollCourse);

// Get enrollment statistics
router.get('/stats/:courseId', getCourseEnrollmentStats);

// Update enrollment (grades, attendance, etc.)
// Only staff change marks; a student must never edit their own grade.
router.put('/:enrollmentId', roleMiddleware('teacher', 'admin'), updateEnrollment);

// Drop a course
router.delete('/drop/:enrollmentId', dropCourse);

export default router;
