/**
 * Rate Limiting Configuration
 * Protects against brute-force attacks
 */

import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { isLockedDemoEmail } from '../utils/demoLock.js';

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Don't count health checks against the rate limit
    return req.path === '/health';
  },
});

// Strict rate limiter for authentication endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login requests per windowMs
  skipSuccessfulRequests: true, // Don't count successful requests
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes.',
  },
});

// Wrong passwords per account (email), not per address. On the live site
// requests come through Vercel and Render's proxies, so the address the IP
// limit sees can change on every request. Keying on the email still slows
// down anyone guessing one account's password. The email is only kept hashed.
export const accountLoginKey = (req) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  return (
    'acct:' +
    crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
  );
};

export const accountLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 wrong passwords for one account
  skipSuccessfulRequests: true,
  keyGenerator: accountLoginKey,
  // Shared demo logins have public passwords; counting wrong tries on them
  // would only let one visitor lock the demo for everyone.
  skip: (req) => isLockedDemoEmail(req.body?.email),
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for file uploads
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // Limit each IP to 20 uploads per hour
  message: {
    success: false,
    message: 'Too many file uploads, please try again later.',
  },
});

export default { apiLimiter, authLimiter, accountLoginLimiter, uploadLimiter };
