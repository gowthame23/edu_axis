/**
 * CORS Configuration
 * Handles Cross-Origin Resource Sharing settings for the application
 *
 * This is also the CSRF defence: browsers send an Origin header with every
 * cross-site POST/PUT/PATCH/DELETE, and a request from an origin that is not
 * allowed is stopped here (403) before it reaches any route, so a page on
 * another site cannot act with the user's auth cookie.
 */
import { AppError } from '../middleware/errorHandler.js';

/**
 * Get allowed origins from environment variable or use defaults
 * @returns {Array<string>} Array of allowed origins
 */
const getAllowedOrigins = () => {
  const defaultOrigins = [
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
  ];

  const envOrigins = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN;
  const parsedEnvOrigins = (envOrigins || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Render sets RENDER_EXTERNAL_URL to the service's own https URL.
  const renderUrl = (process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');

  return [
    ...new Set([
      ...defaultOrigins,
      ...parsedEnvOrigins,
      ...(renderUrl ? [renderUrl] : []),
    ]),
  ];
};

/**
 * Is a request from `origin` allowed? No Origin header (same-origin GET,
 * curl, mobile apps) is allowed; otherwise the origin must be configured or
 * be this server's own address (the frontend is served by this app in
 * production). Any other site, including other *.onrender.com apps, is not.
 */
export const isOriginAllowed = (origin, req) => {
  if (!origin) return true;
  if (getAllowedOrigins().includes(origin)) return true;
  const selfOrigin = req ? `${req.protocol}://${req.get('host')}` : null;
  return origin === selfOrigin;
};

/**
 * CORS options configuration
 */
export const corsOptions = {
  credentials: true, // Allow cookies and authorization headers
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400, // 24 hours - how long preflight requests can be cached
  optionsSuccessStatus: 200,
};

/**
 * Per-request CORS options (needs the request to know this server's own
 * origin). Disallowed origins end the request with 403.
 */
export const corsOptionsDelegate = (req, callback) => {
  const origin = req.get('origin');
  if (isOriginAllowed(origin, req)) {
    callback(null, { ...corsOptions, origin: true });
  } else {
    console.warn(`⚠️  CORS blocked request from origin: ${origin}`);
    callback(new AppError('Not allowed by CORS', 403));
  }
};

/**
 * Socket.IO CORS configuration
 */
export const socketCorsOptions = {
  origin: getAllowedOrigins(),
  credentials: true,
  methods: ['GET', 'POST'],
};

export default corsOptions;
