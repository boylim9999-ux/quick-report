-- ໂຄງສ້າງຖານຂໍ້ມູນ Quick Report / Quick Report database schema (SQLite)
-- ປັບໃຊ້ກັບ MySQL/PostgreSQL ໄດ້ ໂດຍປ່ຽນ AUTOINCREMENT ແລະ ປະເພດວັນທີ.

CREATE TABLE IF NOT EXISTS categories (
  code        TEXT PRIMARY KEY,          -- ລະຫັດ: road, garbage, ...
  name_lo     TEXT NOT NULL,             -- ຊື່ພາສາລາວ
  name_en     TEXT NOT NULL,             -- English name
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reports (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  category        TEXT NOT NULL REFERENCES categories(code),
  description     TEXT,
  latitude        REAL NOT NULL,
  longitude       REAL NOT NULL,
  province        TEXT,                  -- ແຂວງ
  district        TEXT,                  -- ເມືອງ
  village         TEXT,                  -- ບ້ານ
  photo_path      TEXT,                  -- /uploads/xxxx.jpg
  status          TEXT NOT NULL DEFAULT 'new'
                  CHECK (status IN ('new','in_progress','resolved')),
  device_id       TEXT,                  -- ແຍກລາຍງານຂອງແຕ່ລະເຄື່ອງ
  reporter_name   TEXT,
  reporter_phone  TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_device ON reports(device_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);

INSERT OR IGNORE INTO categories (code, name_lo, name_en, sort_order) VALUES
  ('road',          'ຖະໜົນເປ່ເພ',          'Road damage',          1),
  ('traffic_light', 'ໄຟສັນຍານຈະລາຈອນ',     'Traffic light',        2),
  ('water_leak',    'ນ້ຳຮົ່ວ',              'Water leak',           3),
  ('drain',         'ຝາທໍ່ / ທໍ່ລະບາຍນ້ຳ',   'Manhole / Drain cover',4),
  ('garbage',       'ຂີ້ເຫຍື້ອ',             'Garbage',              5),
  ('streetlight',   'ໄຟທາງ',               'Street light',         6),
  ('flood',         'ນ້ຳຖ້ວມ',              'Flooding',             7),
  ('other',         'ອື່ນໆ',                'Other',                8);
