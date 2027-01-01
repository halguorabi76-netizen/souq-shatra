-- A customer reports a store's product; the admin sees it and can hide it.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
create or replace function pg_temp.refused(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return ''; exception when others then return sqlerrm; end $$;
begin;
insert into auth.users(id,email) values('ac000000-0000-4000-8000-000000000001','rp-seller@test'),('ac000000-0000-4000-8000-000000000002','rp-buyer@test'),('ac000000-0000-4000-8000-000000000003','rp-admin@test');
insert into public.profiles(id,full_name,phone) values('ac000000-0000-4000-8000-000000000001','بائع','07700000301'),('ac000000-0000-4000-8000-000000000002','زبون','07700000302'),('ac000000-0000-4000-8000-000000000003','مدير','07700000303') on conflict do nothing;
update public.profiles set role='seller' where id='ac000000-0000-4000-8000-000000000001';
update public.profiles set role='buyer' where id='ac000000-0000-4000-8000-000000000002';
update public.profiles set role='admin' where id='ac000000-0000-4000-8000-000000000003';
insert into public.stores(id,owner_id,name,phone,address,store_kind,approved) values('ac000000-0000-4000-8000-0000000000b1','ac000000-0000-4000-8000-000000000001','متجر البلاغ','07700000301','شارع السوق','physical',true);
insert into private.product_check_config(id,enabled) values(1,false) on conflict do nothing;
insert into public.platform_settings(id) values(true) on conflict do nothing;
insert into public.products(id,store_id,name,description,price,review_status) values
 ('ac000000-0000-4000-8000-0000000000a1','ac000000-0000-4000-8000-0000000000b1','ساعة','وصف',1000,'approved'),
 ('ac000000-0000-4000-8000-0000000000a2','ac000000-0000-4000-8000-0000000000b1','ينتظر','',1000,'pending');
create function pg_temp.report(p uuid,why text default 'fraud') returns text language sql as $$ select public.report_content('product',null,p,null,why,'') $$;
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000002',true);
set local role authenticated;
select pg_temp.ok(pg_temp.report('ac000000-0000-4000-8000-0000000000a1')='sent','a customer reports a product');
select pg_temp.ok(pg_temp.report('ac000000-0000-4000-8000-0000000000a1','wrong')='updated','again on the same product only updates the first');
select pg_temp.ok(pg_temp.refused($q$select pg_temp.report('ac000000-0000-4000-8000-0000000000a2')$q$)='not allowed','a product customers cannot see cannot be reported');
select pg_temp.ok(pg_temp.refused($q$select public.report_content('store',null,'ac000000-0000-4000-8000-0000000000b1',null,'fraud','')$q$)='invalid kind','no other kind');
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000001',true);
select pg_temp.ok(pg_temp.refused($q$select pg_temp.report('ac000000-0000-4000-8000-0000000000a1')$q$)='not allowed','a seller cannot report the own store');
select set_config('request.jwt.claim.sub','',true);
select pg_temp.ok(pg_temp.refused($q$select pg_temp.report('ac000000-0000-4000-8000-0000000000a1')$q$)<>'','a visitor cannot report');
select set_config('request.jwt.claim.sub','ac000000-0000-4000-8000-000000000003',true);
select pg_temp.ok((select count(*)=1 and bool_and(r->>'reason'='wrong' and r->>'reported_id'='ac000000-0000-4000-8000-000000000001' and r#>>'{evidence,title}'='ساعة' and r#>>'{evidence,store}'='متجر البلاغ' and (r#>>'{evidence,code}')::int>=1001) from jsonb_array_elements(public.admin_reports()) r where r->>'kind'='product'),'the admin sees one report with the product and its store');
select pg_temp.ok((select count(*)=1 from public.account_notifications where recipient_id='ac000000-0000-4000-8000-000000000003' and event_kind='content_report' and body='عن المنتج: ساعة'),'the admin gets one notice');
select public.admin_close_report((select id from public.content_reports where kind='product'),'remove_listing');
reset role;
select pg_temp.ok((select blocked from public.products where id='ac000000-0000-4000-8000-0000000000a1') and not (select blocked from public.products where id='ac000000-0000-4000-8000-0000000000a2'),'only the reported product is hidden');
select pg_temp.ok((select status='resolved' from public.content_reports where kind='product'),'the report is closed');
select pg_temp.ok(not has_function_privilege('anon','public.report_content(text,text,uuid,uuid,text,text)','execute') and not has_function_privilege('anon','public.admin_close_report(uuid,text)','execute'),'both functions stay closed to visitors');
rollback;
