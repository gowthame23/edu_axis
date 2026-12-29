// Load .env before any other module reads process.env (ES module imports run first).
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import helmet from 'helmet';
import morgan from 'morgan';
import { Server as SocketIOServer } from 'socket.io';
import swaggerUi from 'swagger-ui-express';

// Import configurations
import connectDB from './config/database.js';
import { corsOptionsDelegate, socketCorsOptions } from './config/cors.js';
import helmetOptions from './config/helmet.js';
import { registerSocketHandlers } from './config/socket.js';
import logger from './config/logger.js';
import swaggerSpec from './docs/swagger.js';
import { initRedis } from './services/cacheService.js';

// Import routes
import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import teacherRoutes from './routes/teacherRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import enrollmentRoutes from './routes/enrollmentRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import feedbackRoutes from './routes/feedbackRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import webServiceRoutes from './routes/webServiceRoutes.js';

// Import middleware
import errorHandler, { notFound } from './middleware/errorHandler.js';
import safeJsonErrors from './middleware/safeJsonErrors.js';


// Handle uncaught exceptions (must be at the top)
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥', err);
  process.exit(1);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// Parse query strings flat (?a=1&b=2). The default 'extended' parser turns
// ?grade[$ne]=x into an object, which MongoDB would read as an operator.
app.set('query parser', 'simple');
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();
initRedis();

// Security Middleware (must be first)
app.use(helmet(helmetOptions)); // Secure HTTP headers
app.use(cors(corsOptionsDelegate)); // CORS + origin check (also the CSRF defence)

// How many proxies sit in front of the app, so req.ip is the visitor's own
// address (the login limit counts per address). 1 = Render alone; set
// TRUST_PROXY_HOPS=2 when the site reaches the API through Vercel first.
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);

// Morgan stream to Winston logger (logs to file only, no console spam)
const morganStream = {
  write: (message) => {
    logger.info(message.trim());
  },
};

// Custom Morgan token for device type
morgan.token('device', (req) => {
  const ua = req.headers['user-agent'] || '';
  const isMobile = /mobile|android|iphone|ipad|phone/i.test(ua);
  return isMobile ? 'Mobile' : 'Desktop';
});

// Request logging - same compact format to both console and file
const logFormat =
  ':method :url :status :res[content-length] - :response-time ms - :device';
app.use(morgan(logFormat)); // Console
app.use(morgan(logFormat, { stream: morganStream })); // File

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
// Bad-input 500s become 400s, and internal error text stays on the server.
app.use(safeJsonErrors);

// API documentation (Swagger)
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Socket.IO setup
const io = new SocketIOServer(server, {
  cors: socketCorsOptions,
});

// Every socket must be logged in; rooms come from the verified user (config/socket.js)
registerSocketHandlers(io);

// Make io available in routes/controllers
app.set('io', io);

// Health check endpoint (no rate limit)
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'EduAxis backend is running',
    health: '/api/health',
    docs: '/api-docs',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'EduAxis API is running!',
    timestamp: new Date().toISOString(),
  });
});

// No general API limit: 100 requests / 15 min per IP is too low for the
// dashboards. Login and register use the strict authLimiter (routes/authRoutes.js).
// app.use('/api', apiLimiter);

// CSRF: cross-site writes are refused by the origin check in config/cors.js
// (a browser always sends Origin on cross-site POST/PUT/PATCH/DELETE).
app.use('/api/auth', authRoutes);
app.use('/api/superadmin', superAdminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/administrator', adminRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api', webServiceRoutes);

// Serve frontend static build in production
const frontendDistPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res, next) => {
    if (
      req.originalUrl.startsWith('/api') ||
      req.originalUrl.startsWith('/uploads') ||
      req.originalUrl.startsWith('/api-docs')
    ) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

// 404 handler - must be after all routes
app.use(notFound);

// Global error handler - must be last
app.use(errorHandler);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...', {
    error: err.message,
    stack: err.stack,
  });
  server.close(() => {
    process.exit(1);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('👋 SIGTERM RECEIVED. Shutting down gracefully');
  server.close(() => {
    logger.info('💥 Process terminated!');
  });
});

server.listen(PORT, () => {
  logger.info(`🚀 Server is running on http://localhost:${PORT}`);
  logger.info(`📝 Environment: ${process.env.NODE_ENV}`);
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
