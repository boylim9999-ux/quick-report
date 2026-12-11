// ການເຊື່ອມຕໍ່ຂໍ້ມູນ / Data access — 3 ໂໝດ:
// 1. ມີ SUPABASE_PUBLISHABLE_KEY ໃນ config.js → ເຊື່ອມ Supabase ໂດຍກົງ
// 2. ມີທີ່ຢູ່ເຊີບເວີໃນໜ້າ Profile → ເຊື່ອມເຊີບເວີ API (Node.js)
// 3. ບໍ່ມີທັງສອງ → ໂໝດທົດລອງ: ເກັບຂໍ້ມູນໄວ້ໃນໂທລະສັບນີ້ເທົ່ານັ້ນ
import { Preferences } from '@capacitor/preferences';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, PHOTO_BUCKET } from './config.js';

export const DEFAULT_API = import.meta.env.VITE_API_URL || '';
const sb = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } })
  : null;
export const usesSupabase = !!sb;

export async function getSetting(key, fallback = '') {
  const { value } = await Preferences.get({ key });
  return value ?? fallback;
}
export const setSetting = (key, value) => Preferences.set({ key, value: String(value) });

// ລະຫັດເຄື່ອງ (ໃຊ້ແຍກ "ລາຍງານຂອງຂ້ອຍ") / device id to find "my reports"
export async function deviceId() {
  let id = await getSetting('deviceId');
  if (!id) {
    id = (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2));
    await setSetting('deviceId', id);
  }
  return id;
}

const uuid = () => crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2);
const fmt = (d) => (d ? new Date(d).toISOString().slice(0, 19).replace('T', ' ') : d);
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const LIST_COLS = 'id, category, description, latitude, longitude, province, district, village, photo_path, status, created_at, updated_at';

/* ---------- ໂໝດທົດລອງ (ໃນໂທລະສັບ) / local demo mode ---------- */
export async function mode() {
  if (sb) return 'supabase';
  return (await getSetting('apiUrl', DEFAULT_API)).trim() ? 'server' : 'local';
}
const LOCAL_CATS = ['road', 'traffic_light', 'water_leak', 'drain', 'garbage', 'streetlight', 'flood', 'other'];
async function localAll() {
  try { return JSON.parse(await getSetting('localReports', '[]')); } catch { return []; }
}
// ຫຍໍ້ຮູບໃຫ້ນ້ອຍລົງກ່ອນເກັບ (ກວ້າງສຸດ 800px)
function shrinkPhoto(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 800 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

/* ---------- ເຊີບເວີ API (ທາງເລືອກ) / REST server ---------- */
async function base() {
  return (await getSetting('apiUrl', DEFAULT_API)).replace(/\/+$/, '');
}
async function request(path, options = {}) {
  const ctrl = new AbortController();
  // ລໍຖ້າໄດ້ເຖິງ 60 ວິນາທີ ເພາະເຊີບເວີຟຣີອາດກຳລັງຕື່ນ
  const timer = setTimeout(() => ctrl.abort(), 60000);
  try {
    const res = await fetch((await base()) + path, { ...options, signal: ctrl.signal });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
    return body;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- ຟັງຊັນທີ່ແອັບໃຊ້ / functions used by the app ---------- */
export async function health() {
  if ((await mode()) === 'local') return { ok: true, db: 'local' };
  if (sb) { must(await sb.from('categories').select('code').limit(1)); return { ok: true, db: 'supabase' }; }
  return request('/api/health');
}

export async function listCategories() {
  if ((await mode()) === 'local') return LOCAL_CATS.map((code) => ({ code }));
  if (sb) return must(await sb.from('categories').select('code, name_lo, name_en').order('sort_order'));
  return request('/api/categories');
}

export async function listReports(params = {}) {
  if ((await mode()) === 'local') return localAll();
  if (sb) {
    let q = sb.from('reports').select(LIST_COLS).order('id', { ascending: false }).limit(Math.min(Number(params.limit) || 100, 1000));
    if (params.device_id) q = q.eq('device_id', params.device_id);
    return must(await q).map((r) => ({ ...r, created_at: fmt(r.created_at), updated_at: fmt(r.updated_at) }));
  }
  return request('/api/reports?' + new URLSearchParams(params));
}

export async function createReport({ category, description, lat, lng, photoBlob, name, phone, province, district, village }) {
  if ((await mode()) === 'local') {
    const all = await localAll();
    const now = fmt(new Date());
    all.unshift({
      id: (all[0]?.id || 0) + 1, category, description: (description || '').slice(0, 200),
      latitude: lat, longitude: lng, photo_path: await shrinkPhoto(photoBlob),
      province, district, village, status: 'new', created_at: now, updated_at: now,
    });
    await setSetting('localReports', JSON.stringify(all.slice(0, 50)));
    return { ok: true };
  }
  if (sb) {
    const path = uuid() + '.jpg';
    must(await sb.storage.from(PHOTO_BUCKET).upload(path, photoBlob, { contentType: photoBlob.type || 'image/jpeg' }));
    const photo_path = sb.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
    must(await sb.from('reports').insert({
      category, description: (description || '').slice(0, 200), latitude: lat, longitude: lng, photo_path,
      device_id: await deviceId(), reporter_name: name || null, reporter_phone: phone || null,
      province: province || null, district: district || null, village: village || null,
    }));
    return { ok: true };
  }
  const fd = new FormData();
  fd.append('category', category);
  fd.append('description', description || '');
  fd.append('latitude', lat);
  fd.append('longitude', lng);
  fd.append('device_id', await deviceId());
  if (name) fd.append('reporter_name', name);
  if (phone) fd.append('reporter_phone', phone);
  for (const [k, v] of Object.entries({ province, district, village })) if (v) fd.append(k, v);
  fd.append('photo', photoBlob, 'photo.jpg');
  return request('/api/reports', { method: 'POST', body: fd });
}

export const photoUrl = async (p) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : (await base()) + p);

// ລາຍຊື່ບ້ານ ຂອງເມືອງໜຶ່ງ: ຈາກຕາຕະລາງ villages + ບ້ານທີ່ເຄີຍມີຄົນລາຍງານ
const villageCache = {};
export async function listVillages(province, district) {
  if (!province || !district) return [];
  const key = province + '|' + district;
  if (villageCache[key]) return villageCache[key];
  const names = new Set();
  if (sb) {
    try {
      const { data } = await sb.from('villages').select('name').eq('province', province).eq('district', district).limit(2000);
      (data || []).forEach((r) => r.name && names.add(r.name.trim()));
    } catch {}
    try {
      const { data } = await sb.from('reports').select('village').eq('province', province).eq('district', district).neq('village', '').limit(1000);
      (data || []).forEach((r) => r.village && names.add(r.village.trim()));
    } catch {}
  }
  const list = [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, 'lo'));
  villageCache[key] = list;
  return list;
}
