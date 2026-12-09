# Quick Report — ແອັບລາຍງານບັນຫາໃນເມືອງ (ລາວ / English)

ແອັບ Android ສຳລັບປະຊາຊົນລາຍງານບັນຫາໃນເມືອງ (ຖະໜົນເປ່ເພ, ໄຟຈະລາຈອນ, ນ້ຳຮົ່ວ, ຂີ້ເຫຍື້ອ…)
ພ້ອມ GPS, ຖ່າຍຮູບ ແລະ ແຜນທີ່. ຂໍ້ມູນຖືກສົ່ງໄປເກັບໃນຖານຂໍ້ມູນຜ່ານ API.

```
quick-report/
├── app/                     ແອັບມືຖື (Capacitor + JavaScript)
│   ├── src/i18n.js          ຂໍ້ຄວາມສອງພາສາ ລາວ/English  ← ແກ້ຄຳສັບຢູ່ນີ້
│   ├── src/api.js           ການເຊື່ອມຕໍ່ API
│   ├── src/main.js          ໜ້າຈໍ ແລະ ການເຮັດວຽກຂອງແອັບ
│   ├── src/style.css        ສີ ແລະ ຮູບແບບ
│   └── android/             ໂປຣເຈັກ Android (ໃຊ້ສ້າງ APK)
├── server/                  ເຊີບເວີ API + ຖານຂໍ້ມູນ
│   ├── server.js            API (Express)
│   ├── schema.sql           ໂຄງສ້າງຕາຕະລາງຖານຂໍ້ມູນ
│   └── public/index.html    ໜ້າເຈົ້າໜ້າທີ່ (Admin) ເບິ່ງ/ປ່ຽນສະຖານະລາຍງານ
└── .github/workflows/build-apk.yml   ສ້າງ APK ອັດຕະໂນມັດຢູ່ GitHub
```

---

## 1. ເປີດເຊີບເວີ API + ຖານຂໍ້ມູນ

ຕ້ອງມີ [Node.js](https://nodejs.org) ລຸ້ນ 22.13 ຂຶ້ນໄປ (ແນະນຳ 24).

```bash
cd server
npm install
npm start
```

- API ເຮັດວຽກທີ່ `http://localhost:3000`
- ໜ້າເຈົ້າໜ້າທີ່: `http://localhost:3000/admin/`
- ຖານຂໍ້ມູນ SQLite ຈະຖືກສ້າງອັດຕະໂນມັດທີ່ `server/data/quickreport.db`, ຮູບຢູ່ `server/data/uploads/`
- ປ່ຽນລະຫັດຜູ້ດູແລ: `ADMIN_KEY=ລະຫັດລັບ npm start` (ຄ່າເລີ່ມຕົ້ນ `change-me` — ຕ້ອງປ່ຽນກ່ອນໃຊ້ຈິງ)

### ລາຍການ API

| Method | Path | ໜ້າທີ່ |
|---|---|---|
| GET | `/api/health` | ກວດວ່າເຊີບເວີເຮັດວຽກ |
| GET | `/api/categories` | ລາຍການປະເພດບັນຫາ (ລາວ + English) |
| GET | `/api/reports?device_id=&status=&category=&limit=` | ລາຍການລາຍງານ |
| GET | `/api/reports/:id` | ລາຍງານດຽວ |
| POST | `/api/reports` | ສົ່ງລາຍງານໃໝ່ (multipart: `category`, `description`, `latitude`, `longitude`, `photo`, `device_id`) |
| PATCH | `/api/reports/:id/status` | ປ່ຽນສະຖານະ `new` / `in_progress` / `resolved` (header `x-admin-key`) |

ຢາກໃຊ້ MySQL ຫຼື PostgreSQL ແທນ SQLite: ເອົາ `schema.sql` ໄປສ້າງຕາຕະລາງ ແລ້ວປ່ຽນສ່ວນ "ຖານຂໍ້ມູນ" ໃນ `server.js` ໃຫ້ໃຊ້ library `mysql2` ຫຼື `pg`.

## 2. ສ້າງໄຟລ໌ APK (ຟຣີ ຜ່ານ GitHub)

1. ສ້າງບັນຊີ [github.com](https://github.com) ແລະ ສ້າງ repository ໃໝ່
2. ອັບໂຫຼດໂຟນເດີ `quick-report` ທັງໝົດຂຶ້ນໄປ (ລວມທັງໂຟນເດີ `.github`)
3. ໄປທີ່ແຖບ **Actions** → **Build APK** → ລໍປະມານ 5–10 ນາທີ
4. ເມື່ອສຳເລັດ (ເຄື່ອງໝາຍສີຂຽວ) ກົດເຂົ້າໄປ → ດາວໂຫຼດ **QuickReport-apk** (ເປັນ .zip, ແຕກອອກຈະໄດ້ `app-debug.apk`)
5. ສົ່ງໄຟລ໌ APK ເຂົ້າໂທລະສັບ Android → ເປີດຕິດຕັ້ງ (ອະນຸຍາດ "ຕິດຕັ້ງແອັບທີ່ບໍ່ຮູ້ແຫຼ່ງທີ່ມາ")

ຕັ້ງທີ່ຢູ່ API ໃຫ້ຢູ່ໃນແອັບເລີຍ: Actions → Build APK → **Run workflow** → ໃສ່ `api_url` (ເຊັ່ນ `https://api.example.la`).

ຫຼື ຖ້າມີ Android Studio ໃນຄອມ: `cd app && npm install && npm run cap:sync && npx cap open android` ແລ້ວກົດ Build › Build APK.

## 3. ເຊື່ອມແອັບກັບເຊີບເວີ

ໃນແອັບ ໄປທີ່ **ໂປຣໄຟລ໌ / Profile** → ໃສ່ **ທີ່ຢູ່ເຊີບເວີ API** → ກົດ **ທົດສອບການເຊື່ອມຕໍ່**.

- ທົດລອງໃນ Wi-Fi ດຽວກັນ: ໃຊ້ IP ຂອງຄອມທີ່ເປີດເຊີບເວີ ເຊັ່ນ `http://192.168.1.10:3000`
  (ເບິ່ງ IP: Windows `ipconfig`, Mac/Linux `ifconfig`; ອາດຕ້ອງອະນຸຍາດ port 3000 ໃນ firewall)
- Android Emulator: `http://10.0.2.2:3000` (ຄ່າເລີ່ມຕົ້ນ)
- ໃຊ້ຈິງ: ເອົາໂຟນເດີ `server` ຂຶ້ນ VPS ຫຼື hosting ທີ່ຮອງຮັບ Node.js ແລ້ວໃຊ້ `https://…`

## 3.1 ໃຊ້ງານຈິງເທິງອິນເຕີເນັດ (ຟຣີ): Supabase + Render

1. **Supabase** (supabase.com) → New project → **SQL Editor** → ວາງ `server/supabase.sql` → Run
2. Supabase → Project Settings → **API Keys**: ກ໊ອບ **Project URL** ແລະ **service_role / secret key** (ຫ້າມເປີດເຜີຍ key ນີ້)
3. **Render** (render.com) → ເຂົ້າສູ່ລະບົບດ້ວຍ GitHub → New → **Blueprint** → ເລືອກ repo `quick-report`
4. ໃສ່ `SUPABASE_URL` ແລະ `SUPABASE_SERVICE_KEY` → Deploy
5. ໄດ້ທີ່ຢູ່ເຊັ່ນ `https://quick-report-api.onrender.com` → ໃສ່ໃນແອັບ (Profile) ຫຼື ໃນ GitHub → Settings → Secrets and variables → Actions → Variables → `API_URL`
6. ລະຫັດຜູ້ດູແລ (`ADMIN_KEY`) ເບິ່ງໄດ້ໃນ Render → Environment. ໜ້າເຈົ້າໜ້າທີ່: `https://…onrender.com/admin/`

ເຊີບເວີຟຣີຂອງ Render ຈະນອນຫຼັບ ຫຼັງບໍ່ມີຄົນໃຊ້ 15 ນາທີ. ການເປີດຄັ້ງທຳອິດອາດຊ້າ ~1 ນາທີ.

## 4. ທົດລອງແອັບໃນຄອມ (ບໍ່ຕ້ອງມີໂທລະສັບ)

```bash
cd app
npm install
VITE_API_URL=http://localhost:3000 npm run dev
```
ເປີດ `http://localhost:5173` ໃນ Chrome ແລະ ກົດ F12 → ໂໝດມືຖື.

## ໝາຍເຫດ

- ແຜນທີ່ໃຊ້ OpenStreetMap — ຕ້ອງມີອິນເຕີເນັດ
- APK ຈາກ GitHub ເປັນລຸ້ນ debug (ໃຊ້ທົດລອງ/ນຳສະເໜີໄດ້). ຖ້າຈະຂຶ້ນ Google Play ຕ້ອງສ້າງ release APK/AAB ທີ່ເຊັນດ້ວຍ keystore ຂອງເຈົ້າເອງ
- ປ່ຽນຊື່ແພັກເກັດແອັບ (`la.quickreport.app`) ໃນ `app/capacitor.config.json` ກ່ອນເຜີຍແຜ່ຈິງ
