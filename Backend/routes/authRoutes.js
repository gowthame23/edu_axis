import express from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser,
  changePassword,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { authLimiter, accountLoginLimiter } from '../config/rateLimit.js';

const router = express.Router();

// authLimiter: 5 failed attempts per IP per 15 minutes (successful ones don't count)
// accountLoginLimiter: 5 wrong passwords per account per 15 minutes, whatever the address
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, accountLoginLimiter, login);
router.post('/logout', logout);
router.get('/me', authMiddleware, getCurrentUser); // Protected route
router.post('/change-password', authMiddleware, changePassword); // Protected route

export default router;
