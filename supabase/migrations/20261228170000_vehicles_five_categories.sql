-- «المركبات» without whole cars: three kinds of bikes, then parts for bikes and parts for cars.
-- The old main section «قطع سيارات» had no products; it is closed (not deleted), so car parts have one place.
begin;
do $$ begin
 if exists(select 1 from public.products where catalog_category_id in('b1000000-0000-4000-8000-000000000019','b2000000-0000-4000-8000-000000001901','b2000000-0000-4000-8000-000000001902','b2000000-0000-4000-8000-000000001903','b2000000-0000-4000-8000-000000002901','b2000000-0000-4000-8000-000000002905') or category='قطع سيارات') then
  raise exception 'a product uses a category that closes or changes its name: move it first';
 end if;
end $$;
insert into public.catalog_categories(id,parent_id,name,attributes,active,position)
values('b2000000-0000-4000-8000-000000002906','b1000000-0000-4000-8000-000000000029','قطع غيار سيارات','[{"key":"part_group","label":"قسم القطعة","variant":false,"type":"select","options":["قطع محرك","هيكل وإضاءة","ملحقات سيارات"],"required":false},{"key":"part","label":"نوع القطعة","variant":false,"type":"text","options":[],"required":false},{"key":"compatibility","label":"السيارات المناسبة","variant":false,"type":"text","options":[],"required":false},{"key":"manufacturer","label":"الشركة المصنعة","variant":false,"type":"text","options":[],"required":false},{"key":"warranty","label":"الضمان","variant":false,"type":"text","options":[],"required":false}]',true,4)
on conflict(id) do nothing;
update public.catalog_categories set name='قطع غيار دراجات' where id='b2000000-0000-4000-8000-000000002905';
update public.catalog_categories c set position=v.position from (values
 ('b2000000-0000-4000-8000-000000002904'::uuid,0),('b2000000-0000-4000-8000-000000002902'::uuid,1),('b2000000-0000-4000-8000-000000002903'::uuid,2),
 ('b2000000-0000-4000-8000-000000002905'::uuid,3),('b2000000-0000-4000-8000-000000002906'::uuid,4),('b2000000-0000-4000-8000-000000002901'::uuid,5)) v(id,position) where c.id=v.id;
update public.catalog_categories set active=false where id in('b2000000-0000-4000-8000-000000002901','b1000000-0000-4000-8000-000000000019','b2000000-0000-4000-8000-000000001901','b2000000-0000-4000-8000-000000001902','b2000000-0000-4000-8000-000000001903');
commit;
