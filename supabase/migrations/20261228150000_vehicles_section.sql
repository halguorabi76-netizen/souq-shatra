-- «المركبات»: a main section with cars, motorcycles, electric bikes and bicycles.
-- Bicycles had a place under «رياضة»; that one is closed (not deleted), so a bicycle has one place only.
-- To add a category later, add one more line like the four below, or use the sections page in the admin portal.
begin;
do $$ begin
 if exists(select 1 from public.products where catalog_category_id='b2000000-0000-4000-8000-000000002204') then
  raise exception 'a product uses the bicycles category under sports: move it first';
 end if;
end $$;
-- Sellers see it just before «قطع سيارات».
update public.catalog_categories set position=position+1
where parent_id is null and position>=(select position from public.catalog_categories where id='b1000000-0000-4000-8000-000000000019')
 and not exists(select 1 from public.catalog_categories where id='b1000000-0000-4000-8000-000000000029');
insert into public.catalog_categories(id,parent_id,name,attributes,active,position)
values('b1000000-0000-4000-8000-000000000029',null,'المركبات','[{"key":"brand","label":"الماركة","variant":false,"type":"text","options":[],"required":false},{"key":"model","label":"الموديل","variant":false,"type":"text","options":[],"required":false},{"key":"year","label":"سنة الصنع","variant":false,"type":"number","options":[],"required":false},{"key":"color","label":"اللون","variant":true,"type":"text","options":[],"required":false}]',true,
 coalesce((select position-1 from public.catalog_categories where id='b1000000-0000-4000-8000-000000000019'),18))
on conflict(id) do nothing;
insert into public.catalog_categories(id,parent_id,name,attributes,active,position)
select v.id::uuid,v.parent_id::uuid,v.name,v.attributes::jsonb,v.active,v.position from (values
 ('b2000000-0000-4000-8000-000000002901','b1000000-0000-4000-8000-000000000029','سيارات','[{"key":"origin","label":"بلد المنشأ","variant":false,"type":"text","options":[],"required":false},{"key":"km","label":"العدّاد (كم)","variant":false,"type":"number","options":[],"required":false},{"key":"gear","label":"ناقل الحركة","variant":false,"type":"select","options":["عادي","أوتوماتيك"],"required":false},{"key":"fuel","label":"الوقود","variant":false,"type":"select","options":["بنزين","ديزل","كهرباء","هجين","غاز"],"required":false},{"key":"engine","label":"حجم المحرك","variant":false,"type":"text","options":[],"required":false}]',true,0),
 ('b2000000-0000-4000-8000-000000002902','b1000000-0000-4000-8000-000000000029','دراجات نارية','[{"key":"km","label":"العدّاد (كم)","variant":false,"type":"number","options":[],"required":false},{"key":"gear","label":"ناقل الحركة","variant":false,"type":"select","options":["عادي","أوتوماتيك"],"required":false},{"key":"engine","label":"حجم المحرك","variant":false,"type":"text","options":[],"required":false}]',true,1),
 ('b2000000-0000-4000-8000-000000002903','b1000000-0000-4000-8000-000000000029','دراجات كهربائية','[{"key":"battery","label":"البطارية","variant":true,"type":"text","options":[],"required":false},{"key":"range","label":"المدى بالشحنة الواحدة (كم)","variant":false,"type":"number","options":[],"required":false},{"key":"power","label":"قدرة المحرك (واط)","variant":false,"type":"number","options":[],"required":false},{"key":"speed","label":"السرعة القصوى (كم/س)","variant":false,"type":"number","options":[],"required":false},{"key":"km","label":"العدّاد (كم)","variant":false,"type":"number","options":[],"required":false},{"key":"warranty","label":"الضمان","variant":false,"type":"text","options":[],"required":false}]',true,2),
 ('b2000000-0000-4000-8000-000000002904','b1000000-0000-4000-8000-000000000029','دراجات هوائية','[{"key":"wheel","label":"حجم العجلة","variant":true,"type":"text","options":[],"required":false},{"key":"frame_size","label":"مقاس الإطار","variant":true,"type":"text","options":[],"required":false},{"key":"gears","label":"عدد السرعات","variant":true,"type":"number","options":[],"required":false},{"key":"brakes","label":"نوع الفرامل","variant":false,"type":"text","options":[],"required":false},{"key":"age","label":"الفئة العمرية","variant":false,"type":"text","options":[],"required":false}]',true,3)
) as v(id,parent_id,name,attributes,active,position)
on conflict(id) do nothing;
update public.catalog_categories set active=false where id='b2000000-0000-4000-8000-000000002204';
commit;
