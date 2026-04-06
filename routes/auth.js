// routes/auth.js — Admin login & token refresh
const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { db }  = require('../database/db');
const auth    = require('../middleware/auth');

const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'liberty_secret';

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ error: 'Username and password required' });

  db.get('SELECT * FROM admins WHERE username = ?', [username], (err, admin) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });

    bcrypt.compare(password, admin.password, (err, match) => {
      if (!match) return res.status(401).json({ error: 'Invalid credentials' });
      const token = jwt.sign(
        { id: admin.id, username: admin.username },
        SECRET,
        { expiresIn: '24h' }
      );
      res.json({ token, username: admin.username, message: 'Login successful' });
    });
  });
});

// GET /api/auth/me — verify token
router.get('/me', auth, (req, res) => {
  res.json({ admin: req.admin, message: 'Token valid' });
});

// POST /api/auth/change-password
router.post('/change-password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword)
    return res.status(400).json({ error: 'Both passwords required' });
  if (newPassword.length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters' });

  db.get('SELECT * FROM admins WHERE id = ?', [req.admin.id], (err, admin) => {
    if (!admin) return res.status(404).json({ error: 'Admin not found' });
    bcrypt.compare(currentPassword, admin.password, (err, match) => {
      if (!match) return res.status(401).json({ error: 'Current password is incorrect' });
      const hash = bcrypt.hashSync(newPassword, 10);
      db.run('UPDATE admins SET password = ? WHERE id = ?', [hash, admin.id], () => {
        res.json({ message: 'Password changed successfully' });
      });
    });
  });
});

module.exports = router;
