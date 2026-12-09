// ຊັ້ນຖານຂໍ້ມູນ / Data layer
// - ມີ SUPABASE_URL + SUPABASE_SERVICE_KEY → ໃຊ້ Supabase (Postgres + Storage) ສຳລັບໃຊ້ງານຈິງ
// - ບໍ່ມີ → ໃຊ້ SQLite + ໂຟນເດີ uploads ໃນເຄື່ອງ (ສຳລັບທົດລອງ)
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const STATUSES = ['new', 'in_progress', 'resolved'];
const LIST_COLS = 'id, category, description, latitude, longitude, province, district, village, photo_path, status, created_at, updated_at';

// ວັນທີແບບດຽວກັນທັງສອງລະບົບ: "YYYY-MM-DD HH:MM:SS" (UTC)
const fmt = (d) => (d ? new Date(d).toISOString().slice(0, 19).replace('T', ' ') : d);
const norm = (r) => r && { ...r, created_at: fmt(r.created_at), updated_at: fmt(r.updated_at) };
const ext = (file) => (path.extname(file.originalname || '').toLowerCase() || '.jpg').replace(/[^.a-z0-9]/g, '');

export async function openDb() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) return supabaseDb();
  return sqliteDb();
}

/* ---------------- Supabase (ອອນລາຍ / online) ---------------- */
async function supabaseDb() {
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const BUCKET = process.env.SUPABASE_BUCKET || 'photos';
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

  return {
    kind: 'supabase',
    async listCategories() {
      return must(await sb.from('categories').select('code, name_lo, name_en').order('sort_order'));
    },
    async categoryExists(code) {
      return must(await sb.from('categories').select('code').eq('code', code).limit(1)).length > 0;
    },
    async listReports(filters, limit) {
      let q = sb.from('reports').select(LIST_COLS).order('id', { ascending: false }).limit(limit);
      for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
      return must(await q).map(norm);
    },
    async getReport(id) {
      return norm(must(await sb.from('reports').select('*').eq('id', id).maybeSingle()));
    },
    async savePhoto(file) {
      const name = randomUUID() + ext(file);
      must(await sb.storage.from(BUCKET).upload(name, file.buffer, { contentType: file.mimetype, upsert: false }));
      return '/photos/' + name;
    },
    photoPublicUrl(name) {
      return sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
    },
    async createReport(row) {
      return norm(must(await sb.from('reports').insert(row).select('*').single()));
    },
    async updateStatus(id, status) {
      const rows = must(await sb.from('reports').update({ status, updated_at: new Date().toISOString() }).eq('id', id).select('id'));
      return rows.length > 0;
    },
  };
}

/* ---------------- SQLite (ໃນເຄື່ອງ / local) ---------------- */
async function sqliteDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFileSync, mkdirSync, writeFileSync } = await import('node:fs');
  const DATA_DIR = process.env.DATA_DIR || './data';
  const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, 'quickreport.db'));
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

  return {
    kind: 'sqlite',
    uploadDir: UPLOAD_DIR,
    async listCategories() {
      return db.prepare('SELECT code, name_lo, name_en FROM categories ORDER BY sort_order').all();
    },
    async categoryExists(code) {
      return !!db.prepare('SELECT 1 FROM categories WHERE code = ?').get(code);
    },
    async listReports(filters, limit) {
      const keys = Object.keys(filters);
      const where = keys.length ? 'WHERE ' + keys.map((k) => `${k} = ?`).join(' AND ') : '';
      return db.prepare(`SELECT ${LIST_COLS} FROM reports ${where} ORDER BY id DESC LIMIT ${limit}`).all(...Object.values(filters));
    },
    async getReport(id) {
      return db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
    },
    async savePhoto(file) {
      const name = randomUUID() + ext(file);
      writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
      return '/photos/' + name;
    },
    photoPublicUrl: null,
    async createReport(r) {
      const info = db.prepare(
        `INSERT INTO reports (category, description, latitude, longitude, province, district, village, photo_path, device_id, reporter_name, reporter_phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(r.category, r.description, r.latitude, r.longitude, r.province, r.district, r.village, r.photo_path, r.device_id, r.reporter_name, r.reporter_phone);
      return db.prepare('SELECT * FROM reports WHERE id = ?').get(info.lastInsertRowid);
    },
    async updateStatus(id, status) {
      return db.prepare("UPDATE reports SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id).changes > 0;
    },
  };
}

export { STATUSES };
