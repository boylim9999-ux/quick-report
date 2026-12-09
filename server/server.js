// Quick Report API — Node.js (>= 22.13) + Express + SQLite (built-in node:sqlite)
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync, unlink } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';   // ລະຫັດຜູ້ດູແລ — ປ່ຽນກ່ອນໃຊ້ຈິງ
const DATA_DIR = process.env.DATA_DIR || './data';
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------- ຖານຂໍ້ມູນ / database ----------
const db = new DatabaseSync(path.join(DATA_DIR, 'quickreport.db'));
db.exec('PRAGMA foreign_keys = ON;');
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

// ---------- ອັບໂຫຼດຮູບ / photo upload ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, randomUUID() + (path.extname(file.originalname).toLowerCase() || '.jpg')),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\//.test(file.mimetype)),
});

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use('/admin', express.static(new URL('./public', import.meta.url).pathname));

const STATUSES = ['new', 'in_progress', 'resolved'];
const requireAdmin = (req, res, next) =>
  req.get('x-admin-key') === ADMIN_KEY ? next() : res.status(401).json({ error: 'Unauthorized' });

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.get('/api/categories', (_req, res) => {
  res.json(db.prepare('SELECT code, name_lo, name_en FROM categories ORDER BY sort_order').all());
});

// ລາຍການລາຍງານ: ?device_id= &status= &category= &limit=
app.get('/api/reports', (req, res) => {
  const where = [], args = [];
  for (const f of ['device_id', 'status', 'category']) {
    if (req.query[f]) { where.push(`${f} = ?`); args.push(String(req.query[f])); }
  }
  const limit = Math.min(Number(req.query.limit) || 100, 1000);
  const rows = db.prepare(
    `SELECT id, category, description, latitude, longitude, photo_path, status, created_at, updated_at
       FROM reports ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY id DESC LIMIT ${limit}`).all(...args);
  res.json(rows);
});

app.get('/api/reports/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM reports WHERE id = ?').get(Number(req.params.id));
  row ? res.json(row) : res.status(404).json({ error: 'Not found' });
});

// ສ້າງລາຍງານໃໝ່ (multipart/form-data, ຊ່ອງ "photo" ບັງຄັບ)
app.post('/api/reports', upload.single('photo'), (req, res) => {
  const b = req.body || {};
  const fail = (msg) => { if (req.file) unlink(req.file.path, () => {}); res.status(400).json({ error: msg }); };
  const lat = Number(b.latitude), lng = Number(b.longitude);
  if (!req.file) return res.status(400).json({ error: 'photo is required' });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return fail('valid latitude/longitude required');
  if (!db.prepare('SELECT 1 FROM categories WHERE code = ?').get(String(b.category)))
    return fail('unknown category');

  const info = db.prepare(
    `INSERT INTO reports (category, description, latitude, longitude, photo_path, device_id, reporter_name, reporter_phone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(String(b.category), String(b.description || '').slice(0, 200), lat, lng,
        '/uploads/' + req.file.filename, b.device_id || null, b.reporter_name || null, b.reporter_phone || null);
  res.status(201).json(db.prepare('SELECT * FROM reports WHERE id = ?').get(info.lastInsertRowid));
});

// ປ່ຽນສະຖານະ (ສຳລັບເຈົ້າໜ້າທີ່) — header: x-admin-key
app.patch('/api/reports/:id/status', requireAdmin, (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'status must be ' + STATUSES.join('|') });
  const r = db.prepare("UPDATE reports SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, Number(req.params.id));
  r.changes ? res.json({ ok: true }) : res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => res.status(400).json({ error: err.message }));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Quick Report API: http://localhost:${PORT}  (admin: http://localhost:${PORT}/admin/)`);
});
