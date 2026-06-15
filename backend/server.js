const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const fs = require('fs');

console.log('HF_TOKEN:', process.env.HF_TOKEN);
console.log('MONGO_URI defined:', !!process.env.MONGO_URI);

// Ensure logs dir
if (!fs.existsSync('logs')) fs.mkdirSync('logs');

const app = express();
connectDB();

// ── Global Middleware ─────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(morgan('dev'));

// Auth rate limiter (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { message: 'Too many requests, please try again later.' }
});

// General limiter
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });

// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/emotion', apiLimiter, require('./routes/emotion'));
app.use('/api/spotify', apiLimiter, require('./routes/spotify'));
app.use('/api/text', apiLimiter, require('./routes/text'));
app.use('/api/weather', apiLimiter, require('./routes/weather'));
app.use('/api/combine', apiLimiter, require('./routes/combine'));
app.use('/api/playlist', apiLimiter, require('./routes/playlist'));
app.use('/api/history', apiLimiter, require('./routes/history'));
app.use('/api/analytics', apiLimiter, require('./routes/analytics'));

logger.info('Registered routes: /api/auth, /api/emotion, /api/spotify, /api/text, /api/weather, /api/combine, /api/playlist, /api/history, /api/analytics');

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// 404
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));

module.exports = app;
