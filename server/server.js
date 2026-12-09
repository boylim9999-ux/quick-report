// Quick Report API — Node.js (>= 22.13) + Express
// ຖານຂໍ້ມູນ: Supabase (ອອນລາຍ) ຫຼື SQLite (ໃນເຄື່ອງ) — ເບິ່ງ db.js
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import { openDb, STATUSES } from './db.js';

const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.ADMIN_KEY || 'change-me';   // ລະຫັດຜູ້ດູແລ — ປ່ຽນກ່ອນໃຊ້ຈິງ
const db = await openDb();

// ຮູບຖືກເກັບໃນໜ່ວຍຄວາມຈຳກ່ອນ ແລ້ວຈຶ່ງບັນທຶກ (ໃສ່ Supabase ຫຼື ໂຟນເດີ)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\//.test(file.mimetype)),
});

const app = express();
app.use(cors());
app.use(express.json());
app.use('/admin', express.static(new URL('./public', import.meta.url).pathname));
app.get('/', (_req, res) => res.redirect('/admin/'));

// ຮູບພາບ: /photos/<ຊື່ໄຟລ໌>
app.get('/photos/:name', (req, res) => {
  const name = path.basename(req.params.name);
  if (db.photoPublicUrl) return res.redirect(302, db.photoPublicUrl(name));
  res.sendFile(path.resolve(db.uploadDir, name), { maxAge: '7d' }, (err) => err && res.status(404).end());
});

const requireAdmin = (req, res, next) =>
  req.get('x-admin-key') === ADMIN_KEY ? next() : res.status(401).json({ error: 'Unauthorized' });
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

app.get('/api/health', (_req, res) => res.json({ ok: true, db: db.kind, time: new Date().toISOString() }));

app.get('/api/categories', wrap(async (_req, res) => res.json(await db.listCategories())));

// ລາຍການລາຍງານ: ?device_id= &status= &category= &limit=
app.get('/api/reports', wrap(async (req, res) => {
  const filters = {};
  for (const f of ['device_id', 'status', 'category']) if (req.query[f]) filters[f] = String(req.query[f]);
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 1000);
  res.json(await db.listReports(filters, limit));
}));

app.get('/api/reports/:id', wrap(async (req, res) => {
  const row = await db.getReport(Number(req.params.id));
  row ? res.json(row) : res.status(404).json({ error: 'Not found' });
}));

// ສ້າງລາຍງານໃໝ່ (multipart/form-data, ຊ່ອງ "photo" ບັງຄັບ)
app.post('/api/reports', upload.single('photo'), wrap(async (req, res) => {
  const b = req.body || {};
  const lat = Number(b.latitude), lng = Number(b.longitude);
  if (!req.file) return res.status(400).json({ error: 'photo is required' });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return res.status(400).json({ error: 'valid latitude/longitude required' });
  if (!(await db.categoryExists(String(b.category)))) return res.status(400).json({ error: 'unknown category' });

  const photo_path = await db.savePhoto(req.file);
  const row = await db.createReport({
    category: String(b.category),
    description: String(b.description || '').slice(0, 200),
    latitude: lat, longitude: lng, photo_path,
    province: b.province ? String(b.province).slice(0, 60) : null,
    district: b.district ? String(b.district).slice(0, 60) : null,
    village: b.village ? String(b.village).slice(0, 60) : null,
    device_id: b.device_id || null,
    reporter_name: b.reporter_name ? String(b.reporter_name).slice(0, 100) : null,
    reporter_phone: b.reporter_phone ? String(b.reporter_phone).slice(0, 30) : null,
  });
  res.status(201).json(row);
}));

// ປ່ຽນສະຖານະ (ສຳລັບເຈົ້າໜ້າທີ່) — header: x-admin-key
app.patch('/api/reports/:id/status', requireAdmin, wrap(async (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'status must be ' + STATUSES.join('|') });
  (await db.updateStatus(Number(req.params.id), status)) ? res.json({ ok: true }) : res.status(404).json({ error: 'Not found' });
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: err.message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Quick Report API on port ${PORT} — database: ${db.kind} — admin: /admin/`);
});
