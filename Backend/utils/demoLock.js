/**
 * The public demo logins are shared by every visitor. If one visitor could
 * change their password, email or role, or delete them, the demo would break
 * for everyone after them. List them in DEMO_LOCKED_EMAILS (comma-separated)
 * on the demo server; with the variable unset nothing is locked.
 */
const lockedEmails = () =>
  (process.env.DEMO_LOCKED_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const isLockedDemoEmail = (email) =>
  typeof email === 'string' &&
  lockedEmails().includes(email.trim().toLowerCase());

export const isLockedDemoAccount = (user) =>
  Boolean(user?.email) &&
  lockedEmails().includes(String(user.email).toLowerCase());

export const DEMO_LOCK_MESSAGE =
  'This is a shared demo account, so its login details cannot be changed.';
