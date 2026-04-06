// routes/appointments.js — Appointment booking & management
const express = require('express');
const { db }  = require('../database/db');
const auth    = require('../middleware/auth');

const router = express.Router();

// POST /api/appointments — create booking (public)
router.post('/', (req, res) => {
  const { name, phone, email, date, time, service, message } = req.body;
  if (!name || !phone)
    return res.status(400).json({ error: 'Name and phone are required' });

  db.run(
    `INSERT INTO appointments (name,phone,email,date,time,service,message)
     VALUES (?,?,?,?,?,?,?)`,
    [name, phone, email||'', date||'', time||'', service||'General Consultation', message||''],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({
        id: this.lastID,
        message: 'Appointment booked successfully! We will confirm within the hour.',
        booking_id: `LH-${String(this.lastID).padStart(4,'0')}`
      });
    }
  );
});

// GET /api/appointments — all appointments (admin only)
router.get('/', auth, (req, res) => {
  const status = req.query.status;
  let sql    = 'SELECT * FROM appointments';
  let params = [];
  if (status) { sql += ' WHERE status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// PATCH /api/appointments/:id/status — update status (admin)
router.patch('/:id/status', auth, (req, res) => {
  const { status, notes } = req.body;
  const valid = ['pending','confirmed','completed','cancelled'];
  if (!valid.includes(status))
    return res.status(400).json({ error: `Status must be one of: ${valid.join(', ')}` });

  db.run(
    'UPDATE appointments SET status=?, notes=? WHERE id=?',
    [status, notes||'', req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM appointments WHERE id=?', [req.params.id], (err, row) => res.json(row));
    }
  );
});

// DELETE /api/appointments/:id (admin)
router.delete('/:id', auth, (req, res) => {
  db.run('DELETE FROM appointments WHERE id=?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Appointment deleted' });
  });
});

// GET /api/appointments/stats — dashboard stats (admin)
router.get('/stats/summary', auth, (req, res) => {
  db.all(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status='pending'   THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status='confirmed' THEN 1 ELSE 0 END) AS confirmed,
      SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed,
      SUM(CASE WHEN DATE(created_at)=DATE('now') THEN 1 ELSE 0 END) AS today
    FROM appointments
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows[0]);
  });
});

module.exports = router;
