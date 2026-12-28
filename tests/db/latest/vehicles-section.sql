-- «المركبات» with its five categories, and bicycles in one place only.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
select pg_temp.ok((select array_agg(c.name order by c.position)=array['دراجات هوائية','دراجات نارية','دراجات كهربائية','قطع غيار دراجات','قطع غيار سيارات'] from public.catalog_categories c join public.catalog_categories r on r.id=c.parent_id where r.name='المركبات' and c.active),'five categories in order');
select pg_temp.ok((select v.position+1=p.position from public.catalog_categories v,public.catalog_categories p where v.name='المركبات' and p.name='قطع سيارات' and v.parent_id is null and p.parent_id is null),'just before car parts');
select pg_temp.ok((select count(*)=count(distinct position) from public.catalog_categories where parent_id is null),'no two sections share a place');
select pg_temp.ok(not exists(select 1 from public.catalog_categories where name='دراجات' and active),'the old bicycles place is closed');
select pg_temp.ok(exists(select 1 from public.catalog_categories where name='دراجات'),'and not deleted');
select pg_temp.ok(not exists(select 1 from public.catalog_categories where active and (name in('سيارات','قطع سيارات','قطع محرك','هيكل وإضاءة','ملحقات سيارات'))),'car parts have one place, and whole cars none');
