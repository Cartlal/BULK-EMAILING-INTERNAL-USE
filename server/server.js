/**
 * KLE Tech Bulk Email Automation System
 * Main server entry point
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const fs = require('fs');

const authRoutes = require('./routes/authRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const emailRoutes = require('./routes/emailRoutes');
const { requireAuth } = require('./middleware/auth');
const connectDB = require('./config/db');

// Connect to MongoDB
connectDB();

const app = express();
const PORT = process.env.PORT || 3000;

// Project root (one level up from server/)
const ROOT_DIR = path.join(__dirname, '..');

// Ensure required directories exist
const dirs = ['uploads', 'logs'];
dirs.forEach((dir) => {
  const dirPath = path.join(ROOT_DIR, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// ─── Middleware ──────────────────────────────────────────────

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'kle-tech-bulk-email-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
    },
  })
);

// Static files
app.use(express.static(path.join(ROOT_DIR, 'public')));

// ─── Routes ─────────────────────────────────────────────────

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/email', emailRoutes);

// Page routes
app.get('/login', (req, res) => {
  if (req.session && req.session.isAuthenticated) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(ROOT_DIR, 'views', 'login.html'));
});

app.get('/dashboard', requireAuth, (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'views', 'dashboard.html'));
});

// Root redirect
app.get('/', (req, res) => {
  if (req.session && req.session.isAuthenticated) {
    return res.redirect('/dashboard');
  }
  res.redirect('/login');
});

// ─── Error Handling ─────────────────────────────────────────

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Start Server ───────────────────────────────────────────

app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║   KLE Tech Bulk Email Automation System             ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║   🌐 Server:     http://localhost:${PORT}              ║`);
  console.log(`║   🔑 Login:      http://localhost:${PORT}/login        ║`);
  console.log(`║   📊 Dashboard:  http://localhost:${PORT}/dashboard    ║`);
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log('║   Default credentials: admin / admin123             ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
