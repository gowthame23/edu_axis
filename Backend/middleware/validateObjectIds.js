/**
 * Rejects malformed MongoDB ids in URL params with a 400 before any controller runs.
 * Without this, a bad id like /users/abc reaches Mongoose, throws a CastError,
 * and most controllers' own try/catch turn it into a 500.
 */
import mongoose from 'mongoose';

// Every route param that holds a Mongo ObjectId. (schoolCode is a text code, so it is not here.)
export const OBJECT_ID_PARAMS = [
  'id',
  'studentId',
  'courseId',
  'quizId',
  'enrollmentId',
  'assignmentId',
  'userId',
  'teacherId',
  'paymentId',
  'otherUserId',
  'moduleId',
  'messageId',
  'feedbackId',
  'attemptId',
];

export const registerObjectIdParams = (router) => {
  for (const name of OBJECT_ID_PARAMS) {
    router.param(name, (req, res, next, value) => {
      if (!mongoose.isValidObjectId(value)) {
        return res
          .status(400)
          .json({ success: false, message: `Invalid ${name}` });
      }
      next();
    });
  }
  return router;
};
