// ທີ່ຢູ່: ແຂວງ, ເມືອງ, ບ້ານ / Address helpers (Laos)

// 18 ແຂວງ ຂອງ ສປປ ລາວ (ລາວ, English)
export const PROVINCES = [
  ['ນະຄອນຫຼວງວຽງຈັນ', 'Vientiane Capital'],
  ['ຜົ້ງສາລີ', 'Phongsaly'],
  ['ຫຼວງນ້ຳທາ', 'Luang Namtha'],
  ['ອຸດົມໄຊ', 'Oudomxay'],
  ['ບໍ່ແກ້ວ', 'Bokeo'],
  ['ຫຼວງພະບາງ', 'Luang Prabang'],
  ['ຫົວພັນ', 'Houaphanh'],
  ['ໄຊຍະບູລີ', 'Xayaboury'],
  ['ຊຽງຂວາງ', 'Xiengkhouang'],
  ['ວຽງຈັນ', 'Vientiane Province'],
  ['ບໍລິຄຳໄຊ', 'Bolikhamxay'],
  ['ຄຳມ່ວນ', 'Khammouane'],
  ['ສະຫວັນນະເຂດ', 'Savannakhet'],
  ['ສາລະວັນ', 'Salavan'],
  ['ເຊກອງ', 'Sekong'],
  ['ຈຳປາສັກ', 'Champasak'],
  ['ອັດຕະປື', 'Attapeu'],
  ['ໄຊສົມບູນ', 'Xaisomboun'],
];

const strip = (s, words) => {
  let v = String(s || '').trim();
  for (const w of words) if (v.startsWith(w)) v = v.slice(w.length).trim();
  return v;
};

// ຫາແຂວງທີ່ກົງກັນ ຈາກຊື່ທີ່ແຜນທີ່ສົ່ງມາ (ລາວ ຫຼື ອັງກິດ)
export function matchProvince(name) {
  const n = String(name || '').toLowerCase();
  if (!n) return '';
  if (n.includes('ນະຄອນຫຼວງ') || n.includes('capital') || n.includes('prefecture')) return PROVINCES[0][0];
  for (const [lo, en] of PROVINCES.slice(1)) {
    if (n.includes(lo) || n.includes(en.toLowerCase().replace(' province', ''))) return lo;
  }
  return '';
}

// ຊອກທີ່ຢູ່ຈາກພິກັດ GPS ຜ່ານ OpenStreetMap (ຕ້ອງມີອິນເຕີເນັດ)
export async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&addressdetails=1&accept-language=lo,en&lat=${lat}&lon=${lng}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const a = (await res.json()).address || {};
    return {
      province: matchProvince(a.state || a.province || a.city),
      district: strip(a.county || a.city_district || a.district || a.municipality || a.town || a.city, ['ເມືອງ', 'Muang', 'Mueang']),
      village: strip(a.village || a.suburb || a.neighbourhood || a.hamlet || a.quarter, ['ບ້ານ', 'Ban']),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
