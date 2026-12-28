import express from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser,
  changePassword,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { authLimiter } from '../config/rateLimit.js';

const router = express.Router();

// authLimiter: 5 failed attempts per IP per 15 minutes (successful ones don't count)
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authMiddleware, getCurrentUser); // Protected route
router.post('/change-password', authMiddleware, changePassword); // Protected route

export default router;
