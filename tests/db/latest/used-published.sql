-- The person who sent a used item is told once when it is approved, and only them.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
create or replace function pg_temp.told(u uuid) returns bigint language sql as $$ select count(*) from public.account_notifications where recipient_id=u and event_key like 'used:%' $$;
insert into auth.users(id,email) values('00000000-0000-0000-0000-00000000aa01','used-admin@test'),('00000000-0000-0000-0000-00000000aa02','used-owner@test'),('00000000-0000-0000-0000-00000000aa03','used-other@test') on conflict do nothing;
insert into public.profiles(id,full_name,phone) values('00000000-0000-0000-0000-00000000aa01','مدير','07819990101'),('00000000-0000-0000-0000-00000000aa02','زبون','07819990102'),('00000000-0000-0000-0000-00000000aa03','زبون آخر','07819990103') on conflict do nothing;
update public.profiles set role='admin' where id='00000000-0000-0000-0000-00000000aa01';
update public.profiles set role='buyer' where id in('00000000-0000-0000-0000-00000000aa02','00000000-0000-0000-0000-00000000aa03');
insert into public.platform_settings(id) values(true) on conflict do nothing;
insert into private.product_check_config(id,enabled) values(1,false) on conflict do nothing;
-- The customer sends two items through the site's own function.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000aa02',false);set role authenticated;
select public.create_used_listing_simple(E'كلنس\nجديد',5000,array['00000000-0000-0000-0000-00000000aa02/1.jpg'],null) as one \gset
select public.create_used_listing_simple('كرسي',null,array['00000000-0000-0000-0000-00000000aa02/2.jpg'],null) as two \gset
do $$begin perform private.used_published_notice(); raise exception 'the notice can be called from the site'; exception when insufficient_privilege then null; end$$;
reset role;
select pg_temp.ok((select count(*) from public.used_listings where id in(:'one',:'two') and status='pending')=2,'both items wait');
select pg_temp.ok(pg_temp.told('00000000-0000-0000-0000-00000000aa02')=0,'waiting sends nothing');
-- The admin decides.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000aa01',false);set role authenticated;
select public.review_used(:'one','hold');
reset role;select pg_temp.ok(pg_temp.told('00000000-0000-0000-0000-00000000aa02')=0,'holding sends nothing');set role authenticated;
select public.review_used(:'one','approve');select public.review_used(:'two','reject');
reset role;
select pg_temp.ok((select status from public.used_listings where id=:'one')='active','the approved item is live');
select pg_temp.ok(exists(select 1 from public.account_notifications where recipient_id='00000000-0000-0000-0000-00000000aa02' and event_key='used:published:'||:'one' and event_kind='approval' and title='نُشر غرضك في السوق' and body like '%«كلنس»%' and read_at is null),'the owner is told which item is live');
select pg_temp.ok(pg_temp.told('00000000-0000-0000-0000-00000000aa02')=1,'the refused item does not say published');
-- Renewing or selling later says nothing more.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000aa02',false);set role authenticated;
select public.used_listing_action(:'one','renew');select public.used_listing_action(:'one','sold');
select pg_temp.ok((select count(*) from public.account_notifications where event_key like 'used:%')=1,'the owner reads it');
reset role;select pg_temp.ok(pg_temp.told('00000000-0000-0000-0000-00000000aa02')=1,'one notice only');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000aa03',false);set role authenticated;
select pg_temp.ok((select count(*) from public.account_notifications where event_key like 'used:%')=0,'nobody else can read it');
reset role;
