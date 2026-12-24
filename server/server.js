import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import { connectDB } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';

// Import Routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import walletRoutes from './routes/walletRoutes.js';
import liveRoomRoutes from './routes/liveRoomRoutes.js';
import membershipRoutes from './routes/membershipRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import hostRoutes from './routes/hostRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';

// Sockets
import { registerVideoSocket } from './sockets/videoSocket.js';
import { registerChatSocket } from './sockets/chatSocket.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);

// Trust Render's reverse proxy so express-rate-limit gets real client IPs
app.set('trust proxy', 1);

// Allowed CORS origins (comma-separated CLIENT_URL / CLIENT_URLS supported)
const configuredOrigins = [
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : []),
  ...(process.env.CLIENT_URLS ? process.env.CLIENT_URLS.split(',') : []),
]
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const devOrigins =
  process.env.NODE_ENV !== 'production'
    ? ['http://localhost:5173', 'http://127.0.0.1:5173']
    : [];

const allowedOrigins = [...new Set([...configuredOrigins, ...devOrigins])];
const allowVercelPreviews = process.env.ALLOW_VERCEL_PREVIEWS === 'true';

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  if (configuredOrigins.length === 0) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) return true;
  if (allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  return false;
};

const corsOriginHandler = (origin, callback) => {
  if (isOriginAllowed(origin)) {
    return callback(null, true);
  }
  console.warn(`[CORS Blocked Origin]: ${origin}`);
  return callback(new Error('Not allowed by CORS'));
};

if (process.env.NODE_ENV === 'production' && configuredOrigins.length === 0) {
  console.warn(
    '[CORS Warning] CLIENT_URL is not set. Allowing all origins until CLIENT_URL is configured on Render.'
  );
}

// Socket.IO Setup with CORS
const io = new Server(server, {
  maxHttpBufferSize: 10 * 1024 * 1024, // 10MB for admin photo uploads
  cors: {
    origin: corsOriginHandler,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  },
});

// Database connection
connectDB();

// Security Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: corsOriginHandler,
    credentials: true,
  })
);

// Logging
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Body Parser
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Static uploads folder for screenshots and images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rate Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'Jazz Video Consultation & Booking Platform',
    timestamp: new Date(),
  });
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/users', userRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/live-rooms', liveRoomRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/host', hostRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);

// Serve Client Production Build (when deployed together), else show API status
const clientDistPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      status: 'online',
      service: 'jayu-backend',
      health: '/api/health',
      timestamp: new Date(),
    });
  });
}

// Socket.IO Event Registrations
io.on('connection', (socket) => {
  console.log(`[Socket.IO Client Connected]: ${socket.id}`);

  // Register WebRTC signaling handlers
  registerVideoSocket(io, socket);

  // Register Live Chat room handlers
  registerChatSocket(io, socket);

  socket.on('disconnect', () => {
    console.log(`[Socket.IO Client Disconnected]: ${socket.id}`);
  });
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`  🤠 JAZZ PLATFORM BACKEND RUNNING ON PORT ${PORT} `);
  console.log(`  - Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`  - Direct UPI + Screenshot Payment Mode Active`);
  console.log(`=======================================================`);
});

export { app, server, io };

