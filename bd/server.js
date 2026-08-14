import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import config from './config/index.js';
import { connectDB } from './config/database.js';
import { notFound, errorHandler } from './middleware/error.js';
import { initSocket } from './sockets/index.js';

// Route imports
import authRoutes from './routes/auth.js';
import songRoutes from './routes/songs.js';
import albumRoutes from './routes/albums.js';
import playlistRoutes from './routes/playlists.js';
import userRoutes from './routes/users.js';
import roomRoutes from './routes/rooms.js';
import commentRoutes from './routes/comments.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';
import analyticsRoutes from './routes/analytics.js';
import messageRoutes from './routes/messages.js';

const app = express();

// Core middleware
app.use(
  cors({
    origin: config.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// Rate limiting — general API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // 300 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/', apiLimiter);

// Stricter limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'tunehub-api', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/songs', songRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/playlists', playlistRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/messages', messageRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server + Socket.IO
const server = app.listen(config.port, async () => {
  await connectDB();
  console.log(`[Server] TuneHub API running on port ${config.port}`);
  initSocket(server);
});

export { server };
