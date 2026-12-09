-- ວາງໄຟລ໌ນີ້ທັງໝົດໃນ Supabase → SQL Editor → ກົດ Run (ເຮັດເທື່ອດຽວ)
-- Paste all of this into Supabase → SQL Editor → Run (once)

create table if not exists categories (
  code        text primary key,
  name_lo     text not null,
  name_en     text not null,
  sort_order  int  not null default 0
);

create table if not exists reports (
  id              bigint generated always as identity primary key,
  category        text not null references categories(code),
  description     text,
  latitude        double precision not null,
  longitude       double precision not null,
  province        text,
  district        text,
  village         text,
  photo_path      text,
  status          text not null default 'new' check (status in ('new','in_progress','resolved')),
  device_id       text,
  reporter_name   text,
  reporter_phone  text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists idx_reports_device on reports(device_id);
create index if not exists idx_reports_status on reports(status);

insert into categories (code, name_lo, name_en, sort_order) values
  ('road',          'ຖະໜົນເປ່ເພ',          'Road damage',           1),
  ('traffic_light', 'ໄຟສັນຍານຈະລາຈອນ',     'Traffic light',         2),
  ('water_leak',    'ນ້ຳຮົ່ວ',              'Water leak',            3),
  ('drain',         'ຝາທໍ່ / ທໍ່ລະບາຍນ້ຳ',   'Manhole / Drain cover', 4),
  ('garbage',       'ຂີ້ເຫຍື້ອ',             'Garbage',               5),
  ('streetlight',   'ໄຟທາງ',               'Street light',          6),
  ('flood',         'ນ້ຳຖ້ວມ',              'Flooding',              7),
  ('other',         'ອື່ນໆ',                'Other',                 8)
on conflict (code) do nothing;

-- ປິດການເຂົ້າເຖິງໂດຍກົງຈາກພາຍນອກ: ມີແຕ່ເຊີບເວີ (service key) ທີ່ອ່ານ/ຂຽນໄດ້
-- Lock tables: only the server (service role key) can read/write
alter table categories enable row level security;
alter table reports    enable row level security;

-- ໃຫ້ສິດເຊີບເວີ (service_role) ອ່ານ/ຂຽນຕາຕະລາງຜ່ານ Data API
grant usage on schema public to service_role;
grant all on table categories, reports to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ບ່ອນເກັບຮູບ (public = ເປີດເບິ່ງຮູບໄດ້ຜ່ານລິ້ງ)
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;
