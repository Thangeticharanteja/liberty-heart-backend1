// database/db.js — SQLite setup with all tables
const sqlite3 = require('sqlite3').verbose();
const path    = require('path');
const bcrypt  = require('bcryptjs');
const fs      = require('fs');

const DB_PATH = process.env.DB_PATH || './database/hospital.db';
const dbDir   = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) console.error('DB connection error:', err.message);
  else     console.log('✅ Connected to SQLite database');
});

db.run('PRAGMA journal_mode=WAL');
db.run('PRAGMA foreign_keys=ON');

function init(callback) {
  db.serialize(() => {

    // ── Admins table ──
    db.run(`
      CREATE TABLE IF NOT EXISTS admins (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        username   TEXT UNIQUE NOT NULL,
        password   TEXT NOT NULL,
        email      TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── Blog posts table ──
    db.run(`
      CREATE TABLE IF NOT EXISTS blogs (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        title       TEXT NOT NULL,
        slug        TEXT UNIQUE NOT NULL,
        excerpt     TEXT,
        content     TEXT NOT NULL,
        category    TEXT DEFAULT 'Health',
        author      TEXT DEFAULT 'Dr. Hemachandra Tokala',
        image_url   TEXT,
        published   INTEGER DEFAULT 1,
        featured    INTEGER DEFAULT 0,
        views       INTEGER DEFAULT 0,
        created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── Appointments table ──
    db.run(`
      CREATE TABLE IF NOT EXISTS appointments (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        phone      TEXT NOT NULL,
        email      TEXT,
        date       TEXT,
        time       TEXT,
        service    TEXT,
        message    TEXT,
        status     TEXT DEFAULT 'pending',
        notes      TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── Contact messages table ──
    db.run(`
      CREATE TABLE IF NOT EXISTS contacts (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL,
        phone      TEXT,
        email      TEXT,
        subject    TEXT,
        message    TEXT NOT NULL,
        read       INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── Seed default admin ──
    const adminUser = process.env.ADMIN_USERNAME || 'admin';
    const adminPass = process.env.ADMIN_PASSWORD || 'Liberty@2025!';
    const hash = bcrypt.hashSync(adminPass, 10);

    db.run(
      `INSERT OR IGNORE INTO admins (username, password, email) VALUES (?,?,?)`,
      [adminUser, hash, 'admin@libertyheartsurgery.com'],
      (err) => { if (!err) console.log(`✅ Admin ready: username="${adminUser}"`); }
    );

    // ── Seed sample blogs ──
    const sampleBlogs = [
      {
        title:    '10 Warning Signs of Heart Disease You Should Never Ignore',
        slug:     'heart-disease-warning-signs',
        excerpt:  'Early detection saves lives. Learn the critical symptoms that indicate cardiac risk.',
        content:  'Heart disease remains the leading cause of mortality worldwide. Early detection is crucial. Watch for these 10 warning signs: chest pain or discomfort, shortness of breath, irregular heartbeat, fatigue, dizziness, swelling in legs, pain radiating to arm or jaw, cold sweats, nausea, and reduced exercise tolerance. If you experience any combination of these symptoms, seek immediate medical attention. Dr. Hemachandra Tokala at Liberty Heart Hospital is available 24 hours for cardiac emergencies.',
        category: 'Heart Health',
        author:   'Dr. Hemachandra Tokala',
        featured: 1
      },
      {
        title:    'Varicose Veins: Modern Laser Treatment vs Traditional Surgery',
        slug:     'varicose-veins-laser-vs-surgery',
        excerpt:  'Laser procedures offer same-day discharge, no scarring, and faster recovery.',
        content:  'Varicose veins affect millions of people and can cause significant discomfort. Modern laser ablation (EVLA), Radiofrequency Ablation (RFA), and medical glue (VenaSeal) have revolutionised treatment. Compared to traditional vein stripping surgery, these minimally invasive procedures offer: same-day discharge, no general anaesthesia required, minimal scarring, faster return to normal activities, lower complication rates, and excellent cosmetic outcomes. At Liberty Heart Hospital, Dr. Tokala specialises in all three modern techniques.',
        category: 'Vascular Care',
        author:   'Liberty Heart Hospital'
      },
      {
        title:    'What to Expect After Bypass Surgery: A Complete Recovery Guide',
        slug:     'bypass-surgery-recovery-guide',
        excerpt:  'Recovery after CABG requires patience. Our guide covers all milestones.',
        content:  'Coronary Artery Bypass Grafting (CABG) is a major surgical procedure that requires careful post-operative management. The recovery timeline: Days 1-3 in cardiac ICU, Days 4-7 in ward, 6-8 weeks at home before returning to light activities, 3 months for full recovery. Key recovery tips: take all prescribed medications, attend follow-up appointments, gradually increase walking distance, follow the cardiac diet, avoid lifting heavy objects for 8 weeks, and monitor for warning signs. Contact Liberty Heart Hospital immediately if you experience fever, chest pain, wound discharge, or shortness of breath.',
        category: 'Patient Education',
        author:   'Dr. Hemachandra Tokala'
      }
    ];

    const stmt = db.prepare(`
      INSERT OR IGNORE INTO blogs (title, slug, excerpt, content, category, author, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    sampleBlogs.forEach(b => stmt.run(b.title, b.slug, b.excerpt, b.content, b.category, b.author, b.featured||0));
    stmt.finalize(() => {
      console.log('✅ Sample blogs seeded');
      if (callback) callback();
    });
  });
}

module.exports = { db, init };
