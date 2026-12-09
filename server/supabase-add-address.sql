-- ເພີ່ມ ແຂວງ / ເມືອງ / ບ້ານ ໃສ່ຖານຂໍ້ມູນທີ່ມີຢູ່ແລ້ວ
-- ວາງໃນ Supabase → SQL Editor → Run (ເທື່ອດຽວ)

alter table reports add column if not exists province text;
alter table reports add column if not exists district text;
alter table reports add column if not exists village  text;

grant select (province, district, village) on reports to anon;
grant insert (province, district, village) on reports to anon;

-- ຕາຕະລາງເບິ່ງພາສາລາວ (ລຶບອັນເກົ່າ ແລ້ວສ້າງໃໝ່ພ້ອມທີ່ຢູ່)
drop view if exists "ລາຍງານ";
create view "ລາຍງານ" with (security_invoker = true) as
select
  r.id                                   as "ລະຫັດ",
  c.name_lo                              as "ປະເພດບັນຫາ",
  r.description                          as "ລາຍລະອຽດ",
  case r.status
    when 'new' then 'ໃໝ່'
    when 'in_progress' then 'ກຳລັງແກ້ໄຂ'
    when 'resolved' then 'ແກ້ໄຂແລ້ວ'
  end                                    as "ສະຖານະ",
  r.province                             as "ແຂວງ",
  r.district                             as "ເມືອງ",
  r.village                              as "ບ້ານ",
  r.reporter_name                        as "ຊື່ຜູ້ລາຍງານ",
  r.reporter_phone                       as "ເບີໂທ",
  to_char(r.created_at at time zone 'Asia/Vientiane', 'DD/MM/YYYY HH24:MI') as "ວັນທີລາຍງານ",
  'https://www.google.com/maps?q=' || r.latitude || ',' || r.longitude as "ແຜນທີ່",
  r.photo_path                           as "ຮູບ"
from reports r
left join categories c on c.code = r.category
order by r.id desc;
