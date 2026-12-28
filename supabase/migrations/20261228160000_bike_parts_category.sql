-- «قطع غيار الدراجات»: the fifth category of «المركبات», for parts of bicycles, electric bikes and motorcycles.
begin;
insert into public.catalog_categories(id,parent_id,name,attributes,active,position)
values('b2000000-0000-4000-8000-000000002905','b1000000-0000-4000-8000-000000000029','قطع غيار الدراجات','[{"key":"part","label":"نوع القطعة","variant":false,"type":"text","options":[],"required":false},{"key":"fits","label":"تناسب","variant":false,"type":"select","options":["دراجات هوائية","دراجات كهربائية","دراجات نارية","أكثر من نوع"],"required":false},{"key":"size","label":"المقاس","variant":true,"type":"text","options":[],"required":false},{"key":"warranty","label":"الضمان","variant":false,"type":"text","options":[],"required":false}]',true,4)
on conflict(id) do nothing;
commit;
