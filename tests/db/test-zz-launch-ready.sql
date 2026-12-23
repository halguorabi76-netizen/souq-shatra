-- Reports, blocks, private numbers, approvals tied to the proven number, closing a seller or driver account, phone notifications.
\set ON_ERROR_STOP 1
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub',coalesce(u::text,''),false); perform set_config('role',case when u is null then 'postgres' else 'authenticated' end,false); end $$;
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
create or replace function pg_temp.fails(q text,want text) returns void language plpgsql as $$
begin
 begin execute q; exception when others then
  if sqlerrm not ilike '%'||want||'%' then raise exception 'FAILED: expected «%», got «%»',want,sqlerrm; end if; raise notice 'ok - refused: %',want; return; end;
 raise exception 'FAILED: % should have been refused (%)',q,want;
end $$;

select pg_temp.ok((select count(*) from public.catalog_categories where parent_id is null)>=20,'sellers have the main sections to choose from');

insert into auth.users(id,email,phone) values
 ('77a00000-0000-4000-8000-000000000000','admin7@test','9647700000770'),
 ('77a10000-0000-4000-8000-000000000000','b7@test','9647700000771'),
 ('77a20000-0000-4000-8000-000000000000','s7@test','9647700000772'),
 ('77a30000-0000-4000-8000-000000000000','d7@test','9647700000773'),
 ('77a40000-0000-4000-8000-000000000000','x7@test',null),
 ('77a50000-0000-4000-8000-000000000000','wac9647700000775@phone.souq-shatra.invalid',null);
insert into public.profiles(id,full_name,phone,role) values
 ('77a00000-0000-4000-8000-000000000000','مدير','07700000770','admin'),('77a10000-0000-4000-8000-000000000000','زبون','07700000771','buyer'),
 ('77a20000-0000-4000-8000-000000000000','بائع','07700000772','seller'),('77a30000-0000-4000-8000-000000000000','سائق','07700000773','driver'),
 ('77a40000-0000-4000-8000-000000000000','منتحل','07700000779','buyer'),('77a50000-0000-4000-8000-000000000000','زبون ثان','07700000775','buyer')
 on conflict(id) do update set full_name=excluded.full_name,phone=excluded.phone,role=excluded.role;
insert into public.stores(id,owner_id,name,approved) values('00000000-0000-0000-0000-0000000077b1','77a20000-0000-4000-8000-000000000000','محل السبعة',true);
insert into public.products(id,store_id,name,price,stock,active) values('00000000-0000-0000-0000-0000000077b2','00000000-0000-0000-0000-0000000077b1','منتج',1000,3,true);
insert into public.driver_profiles(user_id,full_name,phone,email,address,vehicle) values('77a30000-0000-4000-8000-000000000000','سائق','07700000773','d7@test','الشطرة','دراجة') on conflict do nothing;
insert into public.delivery_workers(user_id,approved) values('77a30000-0000-4000-8000-000000000000',true);
-- The full schema also asks for the customer's details; the small test schema has no such columns.
do $$begin
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='orders' and column_name='customer_name') then
  execute $q$insert into public.orders(id,store_id,buyer_id,driver_id,status,customer_name,customer_phone,address,total) values('00000000-0000-0000-0000-0000000077c1','00000000-0000-0000-0000-0000000077b1','77a10000-0000-4000-8000-000000000000','77a30000-0000-4000-8000-000000000000','delivery','زبون','07700000771','الشطرة',1000)$q$;
 else
  execute $q$insert into public.orders(id,store_id,buyer_id,driver_id,status) values('00000000-0000-0000-0000-0000000077c1','00000000-0000-0000-0000-0000000077b1','77a10000-0000-4000-8000-000000000000','77a30000-0000-4000-8000-000000000000','delivery')$q$;
 end if;
end$$;
insert into public.used_listings(id,owner_id,title,status,expires_at) values('00000000-0000-0000-0000-0000000077d1','77a50000-0000-4000-8000-000000000000','دراجة للبيع','active',now()+interval '5 days');

-- Private number.
select pg_temp.as_user('77a10000-0000-4000-8000-000000000000');
select pg_temp.fails($$select public.used_listing_contact('00000000-0000-0000-0000-0000000077d1')$$,'permission denied');

-- Reports.
select pg_temp.ok(public.report_content('used',null,'00000000-0000-0000-0000-0000000077d1',null,'fraud','صورة مسروقة')='sent','a customer reports a used listing');
select pg_temp.ok(public.report_content('used',null,'00000000-0000-0000-0000-0000000077d1',null,'spam','')='updated','a second report of the same thing updates the first');
select pg_temp.fails($$select public.report_content('used',null,'00000000-0000-0000-0000-0000000077d1',null,'x','')$$,'invalid reason');
select pg_temp.ok((select count(*) from public.content_reports)=0,'a customer cannot read reports');
select pg_temp.fails('select public.admin_reports()','admin required');
select public.send_chat_message('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','هل ما زال متوفرًا؟');
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select pg_temp.ok(public.report_content('chat','used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','abuse','')='sent','the owner reports the conversation');
select pg_temp.fails($$select public.report_content('used',null,'00000000-0000-0000-0000-0000000077d1',null,'fraud','')$$,'not allowed');

-- Blocks.
select pg_temp.ok(public.set_chat_block('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000',true),'the owner blocks the customer');
select pg_temp.fails($$select public.send_chat_message('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','رد')$$,'conversation closed');
select pg_temp.as_user('77a10000-0000-4000-8000-000000000000');
select pg_temp.fails($$select public.send_chat_message('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','مرحبا')$$,'conversation closed');
select pg_temp.ok((public.chat_block_state('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000')->>'mine')='false','the blocked person is not told who blocked');
select pg_temp.ok((select count(*) from public.user_blocks)=0,'nobody sees another person''s blocks');
select public.set_chat_block('driver','00000000-0000-0000-0000-0000000077c1','77a10000-0000-4000-8000-000000000000',true);
select pg_temp.ok(public.send_chat_message('driver','00000000-0000-0000-0000-0000000077c1','77a10000-0000-4000-8000-000000000000','أنا عند الباب') is not null,'an order on its way keeps its conversation open');
select pg_temp.as_user('77a40000-0000-4000-8000-000000000000');
select pg_temp.fails($$select public.set_chat_block('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000',true)$$,'not allowed');
select pg_temp.fails($$select public.report_content('chat','used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','abuse','')$$,'not allowed');
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select public.set_chat_block('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000',false);
select pg_temp.ok(public.send_chat_message('used','00000000-0000-0000-0000-0000000077d1','77a10000-0000-4000-8000-000000000000','متوفر') is not null,'unblocking opens the conversation again');

-- The admin sees and closes them.
select pg_temp.as_user('77a00000-0000-4000-8000-000000000000');
select pg_temp.ok(jsonb_array_length(public.admin_reports())=2,'the admin sees both reports');
select pg_temp.ok((select count(*) from public.account_notifications where event_kind='content_report')=2,'the admin is notified');
select public.admin_close_report((select id from public.content_reports where kind='used'),'remove_listing');
select public.admin_close_report((select id from public.content_reports where kind='chat'),'dismiss');
select pg_temp.ok(jsonb_array_length(public.admin_reports())=0,'closed reports leave the list');
select pg_temp.as_user(null);
select pg_temp.ok((select status from public.used_listings where id='00000000-0000-0000-0000-0000000077d1')='removed','the reported listing is removed');

-- An approval belongs to the number that was proven, never to a number typed in the profile.
insert into public.professional_invites(phone_tail,role) values('7700000779','seller'),('7700000775','seller');
select pg_temp.as_user('77a40000-0000-4000-8000-000000000000');
select pg_temp.fails($$select public.claim_professional_invite('seller','محل منتحل','physical','','الشطرة',31.4,46.1,null)$$,'not invited');
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select pg_temp.ok(public.claim_professional_invite('seller','محل حقيقي','physical','','الشطرة',31.4,46.1,null)='seller','the approved person opens the store');
select pg_temp.as_user(null);

-- Closing a seller or driver account.
select pg_temp.ok(public.close_professional_account('77a20000-0000-4000-8000-000000000000')='open_orders','a store with an open order stays open');
select pg_temp.ok(public.close_professional_account('77a00000-0000-4000-8000-000000000000')='admin','the admin account is not closed here');
update public.orders set status='delivered' where id='00000000-0000-0000-0000-0000000077c1';
update public.delivery_workers set amount_due=500 where user_id='77a30000-0000-4000-8000-000000000000';
select pg_temp.ok(public.close_professional_account('77a30000-0000-4000-8000-000000000000')='dues','a driver who owes the platform settles first');
update public.delivery_workers set amount_due=0 where user_id='77a30000-0000-4000-8000-000000000000';
delete from public.ledger_entries where party_id in ('77a30000-0000-4000-8000-000000000000','00000000-0000-0000-0000-0000000077b1');
select pg_temp.ok(public.close_professional_account('77a30000-0000-4000-8000-000000000000')='closed','the driver account closes');
select pg_temp.ok(not exists(select 1 from public.driver_profiles where user_id='77a30000-0000-4000-8000-000000000000'),'the driver''s details are gone');
select pg_temp.ok(public.close_professional_account('77a20000-0000-4000-8000-000000000000')='closed','the store closes');
select pg_temp.ok((select name='متجر محذوف' and removed and not approved and phone='' from public.stores where id='00000000-0000-0000-0000-0000000077b1'),'the store keeps no personal details');
select pg_temp.ok(not (select active from public.products where id='00000000-0000-0000-0000-0000000077b2'),'its products leave the market');
select pg_temp.ok(exists(select 1 from public.orders where id='00000000-0000-0000-0000-0000000077c1'),'the customer keeps the order');
select pg_temp.as_user('77a10000-0000-4000-8000-000000000000');
select pg_temp.fails($$select public.close_professional_account('77a50000-0000-4000-8000-000000000000')$$,'permission denied');

-- Phone notifications.
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/abc',repeat('A',87),repeat('B',22));
select pg_temp.ok((select count(*) from public.push_subscriptions)=1,'the customer saved this phone');
select pg_temp.fails($$select public.save_push_subscription('http://insecure',repeat('A',87),repeat('B',22))$$,'violates check');
select pg_temp.fails('select public.push_config()','permission denied');
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select pg_temp.ok((select count(*) from public.push_subscriptions)=0,'nobody sees another person''s phone');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/abc',repeat('A',87),repeat('B',22));
select pg_temp.as_user(null);
select pg_temp.ok((select user_id from public.push_subscriptions)='77a50000-0000-4000-8000-000000000000','a phone follows whoever signed in on it last');
insert into public.account_notifications(recipient_id,event_key,event_kind,title) values('77a50000-0000-4000-8000-000000000000','test:push','order','x');
select pg_temp.ok(exists(select 1 from public.account_notifications where event_key='test:push'),'a notification is saved even when the phone cannot be reached');

-- Home banners managed from the admin panel: a product's own picture or an uploaded one, admin only.
select pg_temp.as_user(null);
insert into public.stores(id,owner_id,name,approved) values('00000000-0000-0000-0000-0000000077c1','77a00000-0000-4000-8000-000000000000','محل البنر',true) on conflict do nothing;
insert into public.products(id,store_id,name,price,stock,active) values('00000000-0000-0000-0000-0000000077c2','00000000-0000-0000-0000-0000000077c1','منتج البنر',1000,3,true);
update public.profiles set role='admin',disabled=false where id='77a00000-0000-4000-8000-000000000000';
delete from public.home_banners;
select pg_temp.as_user('77a00000-0000-4000-8000-000000000000');
insert into public.home_banners(product_id,title,subtitle,cta,link,palette,position) values('00000000-0000-0000-0000-0000000077c2','عنوان','','تسوق الآن','product:00000000-0000-0000-0000-0000000077c2','orange',1);
insert into public.home_banners(image_path,link,position,active) values('wide.jpg','offers',2,false);
select pg_temp.fails($q$insert into public.home_banners(title) values('بلا صورة')$q$,'home_banners_picture_check');
select pg_temp.fails($q$insert into public.home_banners(image_path,link) values('a.jpg','javascript:alert(1)')$q$,'home_banners_link_check');
select pg_temp.fails($q$insert into public.home_banners(image_path,palette) values('a.jpg','red')$q$,'home_banners_palette_check');
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select pg_temp.ok((select count(*) from public.home_banners)=1,'a customer sees the shown banner and not the hidden one');
select pg_temp.fails($q$insert into public.home_banners(image_path) values('a.jpg')$q$,'row-level security');
update public.home_banners set active=false;delete from public.home_banners;
select pg_temp.ok((select count(*) from public.home_banners)=1,'a customer cannot hide or delete a banner');
select pg_temp.as_user(null);
delete from public.products where id='00000000-0000-0000-0000-0000000077c2';
select pg_temp.ok((select count(*) from public.home_banners where product_id is not null)=0,'a banner goes with its deleted product');

-- The shop's banner (three slides with wooden shelves): the admin saves it, everyone sees it, nobody else changes it.
select pg_temp.as_user('77a00000-0000-4000-8000-000000000000');
insert into public.azure_promotion_config(id,slides) values(1,'[{"title":"أول"}]') on conflict(id) do update set slides=excluded.slides;
insert into public.azure_promotion_config(id,slides) values(1,'[{"title":"ثان"}]') on conflict(id) do update set slides=excluded.slides;
select pg_temp.as_user('77a50000-0000-4000-8000-000000000000');
select pg_temp.ok((select slides->0->>'title' from public.azure_promotion_config where id=1)='ثان','a customer sees the saved banner');
update public.azure_promotion_config set slides='[{"title":"تخريب"}]';
select pg_temp.ok((select slides->0->>'title' from public.azure_promotion_config where id=1)='ثان','a customer cannot change the banner');
select pg_temp.as_user(null);
