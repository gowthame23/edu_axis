import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { accountLoginLimiter } from '../config/rateLimit.js';

// A tiny app with the real limiter in front of a fake login:
// only "RightPass-1" is the correct password.
let server;
let base;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.post('/login', accountLoginLimiter, (req, res) => {
    if (req.body.password === 'RightPass-1') return res.json({ success: true });
    return res.status(401).json({ success: false });
  });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

const tryLogin = (email, password, fakeIp) =>
  fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': fakeIp },
    body: JSON.stringify({ email, password }),
  });

describe('Wrong passwords are limited per account, whatever the address', () => {
  it('stops the 6th wrong password for one account, even from new addresses', async () => {
    for (let i = 1; i <= 5; i += 1) {
      const res = await tryLogin('guess.me@school.edu', 'wrong', `203.0.113.${i}`);
      expect(res.status).toBe(401);
    }
    const sixth = await tryLogin('Guess.Me@school.edu', 'wrong', '203.0.113.99');
    expect(sixth.status).toBe(429);
  });

  it('leaves other accounts alone', async () => {
    const res = await tryLogin('someone.else@school.edu', 'RightPass-1', '203.0.113.7');
    expect(res.status).toBe(200);
  });

  it('does not count successful logins', async () => {
    for (let i = 0; i < 7; i += 1) {
      const res = await tryLogin('regular@school.edu', 'RightPass-1', '203.0.113.8');
      expect(res.status).toBe(200);
    }
  });
});

describe('The shared demo logins cannot be locked by wrong passwords', () => {
  it('keeps letting visitors into a locked demo account', async () => {
    process.env.DEMO_LOCKED_EMAILS = 'student@greenwood.edu';
    try {
      for (let i = 0; i < 7; i += 1) {
        const res = await tryLogin('student@greenwood.edu', 'wrong', `203.0.113.${i}`);
        expect(res.status).toBe(401);
      }
      const ok = await tryLogin('student@greenwood.edu', 'RightPass-1', '203.0.113.9');
      expect(ok.status).toBe(200);
    } finally {
      delete process.env.DEMO_LOCKED_EMAILS;
    }
  });
});
