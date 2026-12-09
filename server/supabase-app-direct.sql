-- ໃຫ້ແອັບເຊື່ອມ Supabase ໂດຍກົງ (ໃຊ້ Publishable key)
-- ວາງໃນ Supabase → SQL Editor → Run (ເຮັດຫຼັງຈາກ supabase.sql)

grant usage on schema public to anon;
grant select on categories to anon;
-- ອ່ານລາຍງານໄດ້ ແຕ່ບໍ່ເຫັນຊື່ ແລະ ເບີໂທຂອງຜູ້ລາຍງານ
grant select (id, category, description, latitude, longitude, province, district, village, photo_path, status, device_id, created_at, updated_at) on reports to anon;
grant insert (category, description, latitude, longitude, province, district, village, photo_path, device_id, reporter_name, reporter_phone) on reports to anon;
grant usage, select on all sequences in schema public to anon;

drop policy if exists "app read categories" on categories;
create policy "app read categories" on categories for select to anon using (true);

drop policy if exists "app read reports" on reports;
create policy "app read reports" on reports for select to anon using (true);

drop policy if exists "app add reports" on reports;
create policy "app add reports" on reports for insert to anon
  with check (status = 'new' and char_length(coalesce(description, '')) <= 200);

drop policy if exists "app upload photos" on storage.objects;
create policy "app upload photos" on storage.objects for insert to anon
  with check (bucket_id = 'photos');
