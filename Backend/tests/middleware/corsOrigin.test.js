import { afterEach, describe, expect, it } from 'vitest';
import { corsOptionsDelegate, isOriginAllowed } from '../../config/cors.js';

// The CORS origin check is also the CSRF defence (cross-site writes carry an
// Origin header and are refused before any route runs). It used to accept
// every *.onrender.com origin, so any app hosted on Render could call the API
// with a logged-in user's cookie and read the answers.

const request = (origin, host = 'eduaxis.onrender.com', protocol = 'https') => ({
  protocol,
  get(name) {
    const n = name.toLowerCase();
    if (n === 'host') return host;
    if (n === 'origin') return origin;
    return undefined;
  },
});

const runDelegate = (req) =>
  new Promise((resolve) => {
    corsOptionsDelegate(req, (err, options) => resolve({ err, options }));
  });

const savedEnv = { ...process.env };
afterEach(() => {
  process.env.CORS_ORIGINS = savedEnv.CORS_ORIGINS;
  process.env.RENDER_EXTERNAL_URL = savedEnv.RENDER_EXTERNAL_URL;
  if (savedEnv.CORS_ORIGINS === undefined) delete process.env.CORS_ORIGINS;
  if (savedEnv.RENDER_EXTERNAL_URL === undefined) delete process.env.RENDER_EXTERNAL_URL;
});

describe('CORS origin check', () => {
  it('refuses other onrender.com apps', async () => {
    expect(isOriginAllowed('https://attacker.onrender.com', request())).toBe(false);
    const { err } = await runDelegate(request('https://attacker.onrender.com'));
    expect(err).toMatchObject({ statusCode: 403 });
  });

  it("allows the app's own origin (frontend served by this server)", async () => {
    const { err, options } = await runDelegate(
      request('https://eduaxis.onrender.com'),
    );
    expect(err).toBeNull();
    expect(options).toMatchObject({ origin: true, credentials: true });
  });

  it('allows requests without an Origin header', () => {
    expect(isOriginAllowed(undefined, request())).toBe(true);
  });

  it('allows configured origins and RENDER_EXTERNAL_URL', () => {
    process.env.CORS_ORIGINS = 'https://school.example.com, https://other.example.com';
    process.env.RENDER_EXTERNAL_URL = 'https://eduaxis-api.onrender.com/';
    const req = request(undefined, 'internal:10000', 'http');
    expect(isOriginAllowed('https://other.example.com', req)).toBe(true);
    expect(isOriginAllowed('https://eduaxis-api.onrender.com', req)).toBe(true);
    expect(isOriginAllowed('http://localhost:5173', req)).toBe(true);
    expect(isOriginAllowed('https://evil.example.com', req)).toBe(false);
  });
});
