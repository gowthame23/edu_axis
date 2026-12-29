import express from 'express';
import {
  submitFeedback,
  getCourseFeedback,
  getStudentFeedback,
  getModuleFeedback,
  getFeedbackDashboard,
  reviewFeedback,
} from '../controllers/feedbackController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';
import { registerObjectIdParams } from '../middleware/validateObjectIds.js';
import { studentSelfOnly } from '../middleware/tenantGuards.js';

const router = express.Router();
// Malformed ids in the URL get a 400 here instead of a 500 from Mongoose.
registerObjectIdParams(router);

router.use(authMiddleware);

// Submit feedback
router.post('/', submitFeedback);

// Get student's own feedback history
// Teachers are left out: they must not see what a given student wrote about them.
router.get('/student/:studentId', studentSelfOnly('studentId', ['admin']), getStudentFeedback);

// Get course feedback
router.get('/course/:courseId', getCourseFeedback);

// Get module feedback
router.get('/module/:moduleId', getModuleFeedback);

// Get feedback dashboard (admin)
router.get('/dashboard', roleMiddleware('admin'), getFeedbackDashboard);

// Review feedback (admin)
router.put('/:feedbackId/review', roleMiddleware('admin'), reviewFeedback);

export default router;
