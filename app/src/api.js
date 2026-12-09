// ການເຊື່ອມຕໍ່ API / API client
// ລໍຖ້າໄດ້ເຖິງ 60 ວິນາທີ ເພາະເຊີບເວີຟຣີຂອງ Render ອາດກຳລັງຕື່ນ
// ທີ່ຢູ່ເຊີບເວີຕັ້ງໄດ້ໃນໜ້າ Profile ໂດຍບໍ່ຕ້ອງ build ແອັບໃໝ່.
import { Preferences } from '@capacitor/preferences';

export const DEFAULT_API = import.meta.env.VITE_API_URL || 'http://10.0.2.2:3000';

export async function getSetting(key, fallback = '') {
  const { value } = await Preferences.get({ key });
  return value ?? fallback;
}
export const setSetting = (key, value) => Preferences.set({ key, value: String(value) });

async function base() {
  return (await getSetting('apiUrl', DEFAULT_API)).replace(/\/+$/, '');
}

// ລະຫັດເຄື່ອງ (ໃຊ້ແຍກ "ລາຍງານຂອງຂ້ອຍ") / device id to find "my reports"
export async function deviceId() {
  let id = await getSetting('deviceId');
  if (!id) {
    id = (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(16).slice(2));
    await setSetting('deviceId', id);
  }
  return id;
}

async function request(path, options = {}) {
  const ctrl = new AbortController();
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

export const health = () => request('/api/health');
export const listCategories = () => request('/api/categories');
export const listReports = (params = {}) => request('/api/reports?' + new URLSearchParams(params));

export async function createReport({ category, description, lat, lng, photoBlob, name, phone }) {
  const fd = new FormData();
  fd.append('category', category);
  fd.append('description', description || '');
  fd.append('latitude', lat);
  fd.append('longitude', lng);
  fd.append('device_id', await deviceId());
  if (name) fd.append('reporter_name', name);
  if (phone) fd.append('reporter_phone', phone);
  fd.append('photo', photoBlob, 'photo.jpg');
  return request('/api/reports', { method: 'POST', body: fd });
}

export const photoUrl = async (p) => (p ? (await base()) + p : '');
