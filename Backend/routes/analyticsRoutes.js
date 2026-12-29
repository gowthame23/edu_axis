import express from 'express';
import {
  getStudentPerformance,
  updateStudentPerformance,
  getAtRiskStudents,
  getClassPerformanceReport,
  getPerformanceTrend,
} from '../controllers/analyticsController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { registerObjectIdParams } from '../middleware/validateObjectIds.js';
import { studentSelfOnly } from '../middleware/tenantGuards.js';

const router = express.Router();
// Malformed ids in the URL get a 400 here instead of a 500 from Mongoose.
registerObjectIdParams(router);

router.use(authMiddleware);

// Get student performance (with optional courseId)
router.get('/student/:studentId/:courseId', studentSelfOnly(), getStudentPerformance);
router.get('/student/:studentId', studentSelfOnly(), getStudentPerformance);

// Update student performance (admin can trigger)
router.post(
  '/update/:studentId/:courseId',
  roleMiddleware('admin'),
  updateStudentPerformance,
);

// Get at-risk students
router.get(
  '/at-risk/:courseId',
  roleMiddleware('teacher', 'admin'),
  getAtRiskStudents,
);

// Get class performance report
router.get(
  '/class-report/:courseId',
  roleMiddleware('teacher', 'admin'),
  getClassPerformanceReport,
);

// Get performance trend (with optional courseId)
router.get('/trend/:studentId/:courseId', studentSelfOnly(), getPerformanceTrend);
router.get('/trend/:studentId', studentSelfOnly(), getPerformanceTrend);

export default router;
