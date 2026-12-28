import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../../models/User.js';
import { authMiddleware } from '../../middleware/auth.js';
import { logout, changePassword } from '../../controllers/authController.js';

// A JWT used to stay valid for 7 days even after logout or a password change.
// Now each token carries the user's tokenVersion ("tv"); logout and password
// change raise it, and the auth middleware refuses tokens with an old value.

let mongod;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-key-12345';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

let user;

beforeEach(async () => {
  await User.deleteMany({});
  // superadmin: no school, so the middleware needs no School document
  user = await User.create({
    name: 'Root',
    email: 'root@example.com',
    password: 'OldPassword1',
    role: 'superadmin',
  });
});

const response = () => {
  const res = {
    statusCode: 200,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    cookie(name, value) {
      this.cookies[name] = value;
      return this;
    },
    clearCookie(name) {
      this.cookies[name] = null;
      return this;
    },
  };
  return res;
};

// Runs the middleware; resolves to null when the request is let through,
// or to the error passed to next().
const authenticate = (token) =>
  new Promise((resolve) => {
    const req = { cookies: { authToken: token }, headers: {} };
    authMiddleware(req, response(), (err) => resolve(err || null));
  });

describe('JWT revocation with tokenVersion', () => {
  it('accepts a fresh token', async () => {
    expect(await authenticate(user.generateAuthToken())).toBeNull();
  });

  it('still accepts tokens issued before tokenVersion existed', async () => {
    const legacy = jwt.sign({ _id: user._id }, process.env.JWT_SECRET);
    expect(await authenticate(legacy)).toBeNull();
  });

  it('refuses the token after logout', async () => {
    const token = user.generateAuthToken();
    const res = response();
    await logout({ cookies: { authToken: token }, headers: {} }, res);
    expect(res.body.success).toBe(true);
    expect(res.cookies.authToken).toBeNull();

    const err = await authenticate(token);
    expect(err).toMatchObject({ statusCode: 401 });
  });

  it('logout without a valid token still clears the cookie', async () => {
    const res = response();
    await logout({ cookies: { authToken: 'garbage' }, headers: {} }, res);
    expect(res.body.success).toBe(true);
    expect(res.cookies.authToken).toBeNull();
  });

  it('password change ends old sessions and gives this one a new token', async () => {
    const oldToken = user.generateAuthToken();
    const res = response();
    await changePassword(
      {
        user: { _id: user._id },
        body: { currentPassword: 'OldPassword1', newPassword: 'NewPassword2' },
        headers: {},
      },
      res,
    );
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.cookies.authToken).toBe(res.body.token);

    expect(await authenticate(oldToken)).toMatchObject({ statusCode: 401 });
    expect(await authenticate(res.body.token)).toBeNull();
  });

  it('does not leak tokenVersion in user JSON', () => {
    expect(user.toJSON()).not.toHaveProperty('tokenVersion');
  });
});
