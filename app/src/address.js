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

// ເມືອງ ຂອງແຕ່ລະແຂວງ (148 ເມືອງ, ບໍ່ມີຄຳວ່າ 'ເມືອງ' ນຳໜ້າ)
export const DISTRICTS = {
  'ນະຄອນຫຼວງວຽງຈັນ': ['ຈັນທະບູລີ', 'ສີໂຄດຕະບອງ', 'ໄຊເສດຖາ', 'ສີສັດຕະນາກ', 'ນາຊາຍທອງ', 'ໄຊທານີ', 'ຫາດຊາຍຟອງ', 'ສັງທອງ', 'ປາກງື່ມ'],
  'ຜົ້ງສາລີ': ['ຜົ້ງສາລີ', 'ໃໝ່', 'ຂວາ', 'ສຳພັນ', 'ບຸນເໜືອ', 'ຍອດອູ', 'ບຸນໃຕ້'],
  'ຫຼວງນ້ຳທາ': ['ຫຼວງນ້ຳທາ', 'ສີງ', 'ລອງ', 'ວຽງພູຄາ', 'ນາແລ'],
  'ອຸດົມໄຊ': ['ໄຊ', 'ຫຼາ', 'ນາໝໍ້', 'ງາ', 'ແບ່ງ', 'ຮຸນ', 'ປາກແບ່ງ'],
  'ບໍ່ແກ້ວ': ['ຫ້ວຍຊາຍ', 'ຕົ້ນເຜິ້ງ', 'ເມິງ', 'ຜາອຸດົມ', 'ປາກທາ'],
  'ຫຼວງພະບາງ': ['ຫຼວງພະບາງ', 'ຊຽງເງິນ', 'ນານ', 'ປາກອູ', 'ນ້ຳບາກ', 'ງອຍ', 'ປາກແຊງ', 'ໂພນໄຊ', 'ຈອມເພັດ', 'ວຽງຄຳ', 'ພູຄູນ', 'ໂພນທອງ'],
  'ຫົວພັນ': ['ຊຳເໜືອ', 'ຊຽງຄໍ້', 'ວຽງທອງ', 'ວຽງໄຊ', 'ຫົວເມືອງ', 'ຊຳໃຕ້', 'ສົບເບົາ', 'ແອດ', 'ກວັນ', 'ຊ່ອນ'],
  'ໄຊຍະບູລີ': ['ໄຊຍະບູລີ', 'ຄອບ', 'ຫົງສາ', 'ເງິນ', 'ຊຽງຮ່ອນ', 'ພຽງ', 'ປາກລາຍ', 'ແກ່ນທ້າວ', 'ບໍ່ແຕນ', 'ທົ່ງມີໄຊ', 'ໄຊສະຖານ'],
  'ຊຽງຂວາງ': ['ແປກ', 'ຄຳ', 'ໜອງແຮດ', 'ຄູນ', 'ໝອກໃໝ່', 'ພູກູດ', 'ຜາໄຊ'],
  'ວຽງຈັນ': ['ໂພນໂຮງ', 'ທຸລະຄົມ', 'ແກ້ວອຸດົມ', 'ກາສີ', 'ວັງວຽງ', 'ເຟືອງ', 'ຊະນະຄາມ', 'ແມດ', 'ວຽງຄຳ', 'ຫີນເຫີບ', 'ໝື່ນ'],
  'ບໍລິຄຳໄຊ': ['ປາກຊັນ', 'ທ່າພະບາດ', 'ປາກກະດິງ', 'ບໍລິຄັນ', 'ຄຳເກີດ', 'ວຽງທອງ', 'ໄຊຈຳພອນ'],
  'ຄຳມ່ວນ': ['ທ່າແຂກ', 'ມະຫາໄຊ', 'ໜອງບົກ', 'ຫີນບູນ', 'ຍົມມະລາດ', 'ບົວລະພາ', 'ນາກາຍ', 'ເຊບັ້ງໄຟ', 'ໄຊບົວທອງ', 'ຄູນຄຳ'],
  'ສະຫວັນນະເຂດ': ['ໄກສອນ ພົມວິຫານ', 'ອຸທຸມພອນ', 'ອາດສະພັງທອງ', 'ພີນ', 'ເຊໂປນ', 'ນອງ', 'ທ່າປາງທອງ', 'ສອງຄອນ', 'ຈຳພອນ', 'ຊົນນະບູລີ', 'ໄຊບູລີ', 'ວີລະບຸລີ', 'ອາດສະພອນ', 'ໄຊພູທອງ', 'ພະລານໄຊ'],
  'ສາລະວັນ': ['ສາລະວັນ', 'ຕະໂອ້ຍ', 'ຕຸ້ມລານ', 'ລະຄອນເພັງ', 'ວາປີ', 'ຄົງເຊໂດນ', 'ເລົ່າງາມ', 'ສະມ້ວຍ'],
  'ເຊກອງ': ['ລະມາມ', 'ກະເລິມ', 'ດາກຈຶງ', 'ທ່າແຕງ'],
  'ຈຳປາສັກ': ['ປາກເຊ', 'ຊະນະສົມບູນ', 'ບາຈຽງຈະເລີນສຸກ', 'ປາກຊ່ອງ', 'ປະທຸມພອນ', 'ໂພນທອງ', 'ຈຳປາສັກ', 'ສຸຂຸມາ', 'ມູນລະປະໂມກ', 'ໂຂງ'],
  'ອັດຕະປື': ['ໄຊເຊດຖາ', 'ສາມັກຄີໄຊ', 'ສະໜາມໄຊ', 'ສານໄຊ', 'ພູວົງ'],
  'ໄຊສົມບູນ': ['ອະນຸວົງ', 'ລ້ອງແຈ້ງ', 'ລ້ອງຊານ', 'ຮົ່ມ', 'ທ່າໂທມ'],
};

const norm = (s) => String(s || '').replace(/^(ເມືອງ|ບ້ານ|Muang|Mueang|Ban)\s*/i, '').replace(/\s+/g, '').trim();
// ຫາເມືອງໃນລາຍຊື່ ທີ່ກົງກັບຊື່ຈາກແຜນທີ່
export function matchDistrict(province, name) {
  const n = norm(name);
  if (!n) return '';
  const list = DISTRICTS[province] || [];
  return list.find((d) => norm(d) === n) || list.find((d) => n.includes(norm(d)) || norm(d).includes(n)) || '';
}
// ຫາບ້ານໃນລາຍຊື່ ທີ່ກົງກັບຊື່ຈາກແຜນທີ່
export function matchVillage(list, name) {
  const n = norm(name);
  if (!n) return '';
  return list.find((v) => norm(v) === n) || '';
}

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
