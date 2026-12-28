import crypto from 'crypto';

// Constant-time string comparison for secrets (signatures, API keys).
// Both values are hashed first so inputs of different lengths can be
// compared without timingSafeEqual throwing and without leaking the length.
export const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const digest = (value) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(a), digest(b));
};

export default safeEqual;
