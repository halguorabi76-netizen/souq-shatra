-- Every product has its own short number, given by the database and by nobody else.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
create or replace function pg_temp.refused(p_sql text) returns boolean language plpgsql as $$
begin execute p_sql; return false; exception when others then return true; end $$;
begin;
insert into auth.users(id,email,phone,email_confirmed_at,raw_app_meta_data) values('ab000000-0000-4000-8000-000000000001','wa9647700000101@phone.souq-shatra.invalid','9647700000101',now(),'{"login":"whatsapp"}');
insert into public.profiles(id,full_name,phone,role) values('ab000000-0000-4000-8000-000000000001','بائع الرموز','07700000101','seller') on conflict(id) do update set role='seller',phone=excluded.phone,full_name=excluded.full_name;
insert into public.stores(id,owner_id,name,phone,address,store_kind,approved) values('ab000000-0000-4000-8000-000000000002','ab000000-0000-4000-8000-000000000001','متجر الرموز','07700000101','شارع السوق','physical',true);
insert into private.product_check_config(id,enabled) values(1,false) on conflict do nothing;
insert into public.platform_settings(id) values(true) on conflict do nothing;
insert into public.products(id,store_id,name,price,review_status) values('ab000000-0000-4000-8000-0000000000a1','ab000000-0000-4000-8000-000000000002','منتج من الإدارة',1000,'approved');
-- as the seller, the way the product form saves
select set_config('request.jwt.claim.sub','ab000000-0000-4000-8000-000000000001',true);
set local role authenticated;
select public.save_product_bundle(null,'ab000000-0000-4000-8000-000000000002',jsonb_build_object('name','منتج من البائع','price',1500,'stock',7,'category','أخرى','attributes','{}'::jsonb,'active',true,'code',5),'[]') as saved \gset
select pg_temp.ok((select b.code=a.code+1 and a.code>=1001 from public.products a,public.products b where a.id='ab000000-0000-4000-8000-0000000000a1' and b.id=:'saved'),'the form gives the next number, whatever the page sends');
select pg_temp.ok(pg_temp.refused($q$insert into public.products(store_id,name,price,code) values('ab000000-0000-4000-8000-000000000002','رمز مختار',1000,1)$q$),'a seller cannot choose a number');
select pg_temp.ok(pg_temp.refused(format('update public.products set code=1 where id=%L',:'saved')),'or change one');
select code as before from public.products where id=:'saved' \gset
update public.products set price=1700 where id=:'saved';
select pg_temp.ok((select code=:before from public.products where id=:'saved'),'an edit keeps the number');
reset role;
select pg_temp.ok(pg_temp.refused(format('update public.products set code=1 where id=%L',:'saved')),'the owner of the database cannot rewrite one by mistake either');
select pg_temp.ok((select count(*)=count(distinct code) and count(*)=count(code) from public.products),'no product without a number, no number twice');
select pg_temp.ok(not has_sequence_privilege('anon','public.products_code_seq','usage') and not has_sequence_privilege('authenticated','public.products_code_seq','usage'),'the counter is closed');
delete from public.products where id=:'saved';
insert into public.products(store_id,name,price) values('ab000000-0000-4000-8000-000000000002','بعد الحذف',1000);
select pg_temp.ok((select code>:before from public.products where name='بعد الحذف'),'a deleted product''s number is not given again');
set local role anon;
select pg_temp.ok((select code>=1001 from public.products where id='ab000000-0000-4000-8000-0000000000a1'),'a visitor can read the number of a published product');
rollback;
