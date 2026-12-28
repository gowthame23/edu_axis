import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { registerObjectIdParams } from '../../middleware/validateObjectIds.js';

let server;
let base;

beforeAll(async () => {
  const router = express.Router();
  registerObjectIdParams(router);
  router.get('/users/:id', (req, res) => res.json({ ok: true }));
  router.get('/check/:quizId/:studentId', (req, res) => res.json({ ok: true }));
  router.get('/school/:schoolCode', (req, res) => res.json({ ok: true }));

  const app = express();
  app.use('/api', router);
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => new Promise((resolve) => server.close(resolve)));

describe('registerObjectIdParams', () => {
  it('lets a valid ObjectId through', async () => {
    const res = await fetch(`${base}/users/65000000000000000000000a`);
    expect(res.status).toBe(200);
  });

  it('returns 400 for a malformed id instead of reaching the controller', async () => {
    const res = await fetch(`${base}/users/not-an-id`);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ success: false, message: 'Invalid id' });
  });

  it('checks every id param in the path', async () => {
    const res = await fetch(`${base}/check/65000000000000000000000a/123`);
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe('Invalid studentId');
  });

  it('leaves text params such as schoolCode alone', async () => {
    const res = await fetch(`${base}/school/GREENWOOD-01`);
    expect(res.status).toBe(200);
  });
});
