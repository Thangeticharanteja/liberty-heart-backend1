// routes/admin.js — Admin dashboard & stats
const express = require('express');
const { db }  = require('../database/db');
const auth    = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/dashboard — overview stats
router.get('/dashboard', auth, (req, res) => {
  const stats = {};

  db.get('SELECT COUNT(*) AS total FROM blogs WHERE published=1', [], (err, r) => {
    stats.blogs_published = r?.total || 0;
    db.get('SELECT COUNT(*) AS total FROM blogs', [], (err, r) => {
      stats.blogs_total = r?.total || 0;
      db.get('SELECT COUNT(*) AS total FROM appointments', [], (err, r) => {
        stats.appointments_total = r?.total || 0;
        db.get("SELECT COUNT(*) AS total FROM appointments WHERE status='pending'", [], (err, r) => {
          stats.appointments_pending = r?.total || 0;
          db.get("SELECT COUNT(*) AS total FROM appointments WHERE DATE(created_at)=DATE('now')", [], (err, r) => {
            stats.appointments_today = r?.total || 0;
            db.get('SELECT SUM(views) AS total FROM blogs', [], (err, r) => {
              stats.total_blog_views = r?.total || 0;
              db.all('SELECT * FROM appointments ORDER BY created_at DESC LIMIT 5', [], (err, recent) => {
                res.json({ stats, recent_appointments: recent || [] });
              });
            });
          });
        });
      });
    });
  });
});

module.exports = router;
