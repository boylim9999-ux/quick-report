-- ລາຍຊື່ບ້ານ ສຳລັບໃຫ້ແອັບສະແດງເປັນລາຍການເລືອກ
-- ແລ່ນເທື່ອດຽວໃນ Supabase → SQL Editor → Run
create table if not exists villages (
  id bigserial primary key,
  province text not null,   -- ຊື່ແຂວງ ເຊັ່ນ ນະຄອນຫຼວງວຽງຈັນ
  district text not null,   -- ຊື່ເມືອງ ບໍ່ມີຄຳວ່າ "ເມືອງ" ເຊັ່ນ ສີສັດຕະນາກ
  name text not null,       -- ຊື່ບ້ານ ບໍ່ມີຄຳວ່າ "ບ້ານ" ເຊັ່ນ ໂພນສະຫວ່າງ
  unique (province, district, name)
);
alter table villages enable row level security;
grant select on villages to anon, authenticated;
drop policy if exists "anyone reads villages" on villages;
create policy "anyone reads villages" on villages for select to anon, authenticated using (true);
-- ເຈົ້າໜ້າທີ່ເພີ່ມ/ລຶບບ້ານໄດ້
grant insert, update, delete on villages to authenticated;
grant usage on sequence villages_id_seq to authenticated;
drop policy if exists "admin edits villages" on villages;
create policy "admin edits villages" on villages for all to authenticated
  using (exists (select 1 from admins a where a.email = auth.jwt() ->> 'email'))
  with check (exists (select 1 from admins a where a.email = auth.jwt() ->> 'email'));
