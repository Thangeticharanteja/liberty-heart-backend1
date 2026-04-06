// routes/blogs.js — Full CRUD for blog posts
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { db }  = require('../database/db');
const auth    = require('../middleware/auth');

const router = express.Router();

// ── Multer for image uploads ──
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const name = `blog-${Date.now()}${ext}`;
    cb(null, name);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    cb(null, allowed.test(file.mimetype));
  }
});

function slugify(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
}

// ── GET /api/blogs — public, paginated ──
router.get('/', (req, res) => {
  const limit  = parseInt(req.query.limit)  || 10;
  const offset = parseInt(req.query.offset) || 0;
  const cat    = req.query.category;
  const search = req.query.search;

  let sql    = 'SELECT id,title,slug,excerpt,category,author,image_url,featured,views,created_at FROM blogs WHERE published=1';
  let params = [];

  if (cat)    { sql += ' AND category=?';               params.push(cat); }
  if (search) { sql += ' AND (title LIKE ? OR excerpt LIKE ?)'; params.push(`%${search}%`,`%${search}%`); }

  sql += ' ORDER BY featured DESC, created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ── GET /api/blogs/:slug — single post (increments view count) ──
router.get('/:slug', (req, res) => {
  db.get('SELECT * FROM blogs WHERE slug=? AND published=1', [req.params.slug], (err, row) => {
    if (err)  return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Post not found' });
    db.run('UPDATE blogs SET views=views+1 WHERE id=?', [row.id]);
    res.json(row);
  });
});

// ── POST /api/blogs — create (auth required) ──
router.post('/', auth, upload.single('image'), (req, res) => {
  const { title, excerpt, content, category, author, published, featured } = req.body;
  if (!title || !content)
    return res.status(400).json({ error: 'Title and content are required' });

  const slug      = slugify(title) + '-' + Date.now();
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  db.run(
    `INSERT INTO blogs (title,slug,excerpt,content,category,author,image_url,published,featured)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [title, slug, excerpt||'', content, category||'Health', author||'Dr. Hemachandra Tokala',
     image_url, published!==undefined?+published:1, featured?1:0],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM blogs WHERE id=?', [this.lastID], (err, row) => res.status(201).json(row));
    }
  );
});

// ── PUT /api/blogs/:id — update (auth required) ──
router.put('/:id', auth, upload.single('image'), (req, res) => {
  const { title, excerpt, content, category, author, published, featured } = req.body;
  const id = req.params.id;

  db.get('SELECT * FROM blogs WHERE id=?', [id], (err, existing) => {
    if (!existing) return res.status(404).json({ error: 'Post not found' });

    const image_url = req.file ? `/uploads/${req.file.filename}` : existing.image_url;
    db.run(
      `UPDATE blogs SET title=?,excerpt=?,content=?,category=?,author=?,image_url=?,
       published=?,featured=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`,
      [title||existing.title, excerpt||existing.excerpt, content||existing.content,
       category||existing.category, author||existing.author, image_url,
       published!==undefined?+published:existing.published, featured?1:0, id],
      (err) => {
        if (err) return res.status(500).json({ error: err.message });
        db.get('SELECT * FROM blogs WHERE id=?', [id], (err, row) => res.json(row));
      }
    );
  });
});

// ── PATCH /api/blogs/:id/publish — toggle publish ──
router.patch('/:id/publish', auth, (req, res) => {
  db.run('UPDATE blogs SET published=NOT published WHERE id=?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    db.get('SELECT id,title,published FROM blogs WHERE id=?', [req.params.id], (err, row) => res.json(row));
  });
});

// ── DELETE /api/blogs/:id — delete (auth required) ──
router.delete('/:id', auth, (req, res) => {
  db.run('DELETE FROM blogs WHERE id=?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Post not found' });
    res.json({ message: 'Blog deleted successfully' });
  });
});

// ── GET /api/blogs/admin/all — all posts including drafts (auth) ──
router.get('/admin/all', auth, (req, res) => {
  db.all('SELECT * FROM blogs ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

module.exports = router;
