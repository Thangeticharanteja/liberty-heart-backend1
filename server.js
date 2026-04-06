// ═══════════════════════════════════════════════════════════
//  LIBERTY HEART & VASCULAR SURGERY HOSPITAL — BACKEND API
//  Node.js + Express + SQLite
//  Routes: /api/blogs  /api/appointments  /api/admin
// ═══════════════════════════════════════════════════════════

require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const fs         = require('fs');
const db         = require('./database/db');

const authRouter         = require('./routes/auth');
const blogsRouter        = require('./routes/blogs');
const appointmentsRouter = require('./routes/appointments');
const adminRouter        = require('./routes/admin');

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Ensure upload dir exists ──
const uploadDir = path.join(__dirname, process.env.UPLOAD_DIR || './uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// ── Middleware ──
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5500', 'http://127.0.0.1:5500', '*'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Serve uploaded images ──
app.use('/uploads', express.static(uploadDir));

// ── Serve admin panel ──
app.use('/admin', express.static(path.join(__dirname, 'admin-panel')));

// ── Health check ──
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    hospital: 'Liberty Heart & Vascular Surgery Hospital',
    time: new Date().toISOString()
  });
});

// ── API Routes ──
app.use('/api/auth',         authRouter);
app.use('/api/blogs',        blogsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/admin',        adminRouter);

// ── 404 handler ──
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handler ──
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ── Start ──
db.init(() => {
  app.listen(PORT, () => {
    console.log(`\n🏥 Liberty Heart Hospital API`);
    console.log(`   Running at: http://localhost:${PORT}`);
    console.log(`   Admin panel: http://localhost:${PORT}/admin`);
    console.log(`   Health: http://localhost:${PORT}/health\n`);
  });
});
