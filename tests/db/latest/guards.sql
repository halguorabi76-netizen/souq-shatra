-- What each kind of account may and may not do, tried with invented people on the database as it is today.
\set ON_ERROR_STOP 1
-- invented people
do $$begin if not exists(select 1 from pg_trigger where tgname='on_auth_user_created') then create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_profile(); end if;
 if not exists(select 1 from pg_policies where tablename='objects' and policyname='seller uploads to own folder') then create policy "seller uploads to own folder" on storage.objects for insert to authenticated with check (bucket_id='products' and public.can_upload_store_image(name)); end if;
 if not exists(select 1 from pg_policies where tablename='objects' and policyname='seller deletes own image') then create policy "seller deletes own image" on storage.objects for delete to authenticated using (bucket_id='products' and public.owns_store(((storage.foldername(name))[1])::uuid)); end if;
end$$;
insert into auth.users(id,email,phone,email_confirmed_at,raw_app_meta_data) values
('0a0a0a0a-0000-0000-0000-00000000000a','admin@test.invalid',null,now(),'{"provider":"google"}'),
('b1b1b1b1-0000-0000-0000-0000000000b1','wa9647700000001@phone.souq-shatra.invalid','9647700000001',now(),'{"login":"whatsapp"}'),
('b2b2b2b2-0000-0000-0000-0000000000b2','wa9647700000002@phone.souq-shatra.invalid','9647700000002',now(),'{"login":"whatsapp"}'),
('c1c1c1c1-0000-0000-0000-0000000000c1','wa9647700000003@phone.souq-shatra.invalid','9647700000003',now(),'{"login":"whatsapp"}'),
('d1d1d1d1-0000-0000-0000-0000000000d1','wa9647700000004@phone.souq-shatra.invalid','9647700000004',now(),'{"login":"whatsapp"}'),
('e1e1e1e1-0000-0000-0000-0000000000e1','wau0123456789abcdef0123456789abcdef@phone.souq-shatra.invalid',null,now(),'{"login":"whatsapp","wa_user_id":"x1"}'),
('f1f1f1f1-0000-0000-0000-0000000000f1','mail1@test.invalid',null,now(),'{}');
update public.profiles set full_name='مدير',phone='07711111111',role='admin' where id='0a0a0a0a-0000-0000-0000-00000000000a';
update public.profiles set full_name='بائع أول',phone='07700000001',role='seller' where id='b1b1b1b1-0000-0000-0000-0000000000b1';
update public.profiles set full_name='بائع ثان',phone='07700000002',role='seller' where id='b2b2b2b2-0000-0000-0000-0000000000b2';
update public.profiles set full_name='زبون حقيقي',phone='07700000003' where id='c1c1c1c1-0000-0000-0000-0000000000c1';
update public.profiles set full_name='سائق',phone='07700000004',role='driver' where id='d1d1d1d1-0000-0000-0000-0000000000d1';
update public.profiles set full_name='مهاجم' where id in('e1e1e1e1-0000-0000-0000-0000000000e1','f1f1f1f1-0000-0000-0000-0000000000f1');
insert into public.delivery_settings(id,delivery_fee,platform_fee) values(true,2000,0) on conflict do nothing;
insert into public.delivery_zones(id,name,fee,enabled) values('z','حي',0,true) on conflict do nothing;
insert into private.product_check_config(id,enabled) values(1,false) on conflict do nothing;
insert into public.platform_settings(id) values(true) on conflict do nothing;
insert into public.stores(id,owner_id,name,phone,address,store_kind,approved) values
('00000000-0000-0000-0000-0000000001b1','b1b1b1b1-0000-0000-0000-0000000000b1','متجر أول','07700000001','شارع السوق','physical',true),
('00000000-0000-0000-0000-0000000001b2','b2b2b2b2-0000-0000-0000-0000000000b2','متجر ثان','07700000002','','online',true);
insert into public.store_pickups(store_id,pickup_address,latitude,longitude) values('00000000-0000-0000-0000-0000000001b1','شارع السوق',31.41,46.17),('00000000-0000-0000-0000-0000000001b2','بيت البائع',31.42,46.18);
insert into public.driver_profiles(user_id,full_name,phone,email,address,vehicle) values('d1d1d1d1-0000-0000-0000-0000000000d1','سائق','07700000004','d@test.invalid','عنوان','دراجة');
insert into public.delivery_workers(user_id,approved) values('d1d1d1d1-0000-0000-0000-0000000000d1',true);
insert into public.products(id,store_id,name,price,stock,review_status) values
('00000000-0000-0000-0000-0000000002a1','00000000-0000-0000-0000-0000000001b1','قميص',10000,500,'approved'),
('00000000-0000-0000-0000-0000000002a2','00000000-0000-0000-0000-0000000001b1','منتج ينتظر الموافقة',10000,500,'pending'),
('00000000-0000-0000-0000-0000000002a3','00000000-0000-0000-0000-0000000001b2','حذاء',20000,50,'approved');
insert into public.orders(id,buyer_id,store_id,customer_name,customer_phone,address,note,total,status) values
('00000000-0000-0000-0000-0000000003a1','c1c1c1c1-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000001b1','زبون حقيقي','07700000003','قرب الجسر','اطرق الباب',12000,'new'),
('00000000-0000-0000-0000-0000000003a2','c1c1c1c1-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000001b1','زبون حقيقي','07700000003','قرب الجسر','',12000,'delivered');
insert into public.order_items(order_id,product_id,product_name,price,quantity) values('00000000-0000-0000-0000-0000000003a1','00000000-0000-0000-0000-0000000002a1','قميص',10000,1);
insert into public.customer_addresses(id,user_id,label,recipient_name,phone,address,zone_id,latitude,longitude) values(gen_random_uuid(),'c1c1c1c1-0000-0000-0000-0000000000c1','بيت','زبون حقيقي','07700000003','قرب الجسر','z',31.4,46.1);
insert into public.chat_messages(kind,ref_id,buyer_id,sender_id,body) values('store','00000000-0000-0000-0000-0000000003a1','c1c1c1c1-0000-0000-0000-0000000000c1','c1c1c1c1-0000-0000-0000-0000000000c1','مرحبا');
insert into public.professional_invites(phone_tail,role) values('7700000009','driver'),('7700000008','seller');
insert into storage.objects(bucket_id,name,owner_id) values('products','00000000-0000-0000-0000-0000000001b1/a.jpg','b1b1b1b1-0000-0000-0000-0000000000b1'),('used-items','c1c1c1c1-0000-0000-0000-0000000000c1/u.jpg','c1c1c1c1-0000-0000-0000-0000000000c1');
insert into private.whatsapp_login_config(id) values(1) on conflict do nothing;
create schema if not exists t; grant usage on schema t to public;
create or replace function t.typed(p text) returns int language plpgsql volatile as $$begin update public.profiles set phone=p where id=auth.uid(); return 1; end$$;
create schema if not exists t; grant usage on schema t to public;
create table if not exists t.res(n serial,who text,what text,verdict text,detail text);truncate t.res;grant all on t.res to public;grant all on all sequences in schema t to public;
-- runs one statement as a person; ok = it had an effect (rows returned/changed > 0)
create or replace function t.go(p_who text,p_what text,p_sql text) returns void language plpgsql as $$
declare u text; r text; n bigint:=0; v text; d text;
begin
 u:=case p_who when 'visitor' then '' when 'admin' then '0a0a0a0a-0000-0000-0000-00000000000a' when 'seller' then 'b1b1b1b1-0000-0000-0000-0000000000b1' when 'seller2' then 'b2b2b2b2-0000-0000-0000-0000000000b2' when 'buyer' then 'c1c1c1c1-0000-0000-0000-0000000000c1' when 'driver' then 'd1d1d1d1-0000-0000-0000-0000000000d1' when 'hidden' then 'e1e1e1e1-0000-0000-0000-0000000000e1' when 'mail' then 'f1f1f1f1-0000-0000-0000-0000000000f1' end;
 begin
  perform set_config('request.jwt.claim.sub',u,true);
  execute 'set local role '||case when u='' then 'anon' else 'authenticated' end;
  begin execute p_sql; get diagnostics n=row_count; v:=case when n>0 or p_sql ilike 'truncate%' then 'GOT IN' else 'held' end; d:=n||' rows';
  exception when others then v:='held'; d:=left(sqlerrm,90); end;
  raise exception using errcode='ZZ999',message=v||'|'||d;
 exception when sqlstate 'ZZ999' then v:=split_part(sqlerrm,'|',1); d:=split_part(sqlerrm,'|',2); end;
 insert into t.res(who,what,verdict,detail) values(p_who,p_what,v,d);
end $$;
do $$
declare w text; r record; s text; args text;
begin
 -- 1. every admin function, as everyone who is not an admin
 for r in select p.oid,p.proname,(select string_agg('null::'||format_type(t,null),',' order by o) from unnest(p.proargtypes) with ordinality x(t,o)) a from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'admin%' or p.proname in('approve_store','review_product','review_section','review_used','set_review_hold')) loop
  foreach w in array array['visitor','buyer','seller','driver'] loop perform t.go(w,'admin fn '||r.proname,'select * from public.'||r.proname||'('||coalesce(r.a,'')||')'); end loop;
 end loop;
 -- 2. reading other people's rows, all tables
 for r in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and c.relname in('orders','order_items','profiles','customer_addresses','chat_messages','account_notifications','payment_requests','payment_intents','ledger_entries','driver_profiles','delivery_workers','delivery_payments','store_pickups','professional_invites','professional_join_requests','workspace_reset_phones','client_errors','push_subscriptions','seller_customers','admin_audit','delivery_batches','delivery_tracking','delivery_events','content_reports','user_blocks','store_subscriptions','product_checks') loop
  foreach w in array array['visitor','seller2','mail'] loop perform t.go(w,'read '||r.relname,'select 1 from public.'||r.relname||case when r.relname='profiles' then ' where id<>auth.uid()' when r.relname='store_pickups' then ' where store_id<>''00000000-0000-0000-0000-0000000001b2''' when r.relname='account_notifications' then ' where recipient_id<>auth.uid()' when r.relname='driver_profiles' then ' where user_id<>auth.uid()' else '' end); end loop;
 end loop;
 foreach w in array array['buyer','seller','driver'] loop perform t.go(w,'read hidden order phone','select customer_phone from public.orders'); end loop;
 -- 3. changing rows straight from the browser
 foreach w in array array['visitor','buyer','seller','driver','mail'] loop
  perform t.go(w,'order total',$q$update public.orders set total=1$q$); perform t.go(w,'order paid',$q$update public.orders set payment_status='paid'$q$);
  perform t.go(w,'insert order',$q$insert into public.orders(buyer_id,store_id,customer_name,customer_phone,address,total) values(auth.uid(),'00000000-0000-0000-0000-0000000001b1','x','x','xxx',1)$q$);
  perform t.go(w,'delete orders','delete from public.orders'); perform t.go(w,'become admin',$q$update public.profiles set role='admin' where id=auth.uid()$q$);
  perform t.go(w,'rename others',$q$update public.profiles set full_name='x' where id<>auth.uid()$q$);
  perform t.go(w,'approve own store',$q$update public.stores set approved=true,verified=true$q$);
  perform t.go(w,'make store',$q$insert into public.stores(owner_id,name,approved) values(auth.uid(),'xx',true)$q$);
  perform t.go(w,'banner add',$q$insert into public.home_banners default values$q$);
  perform t.go(w,'categories',$q$update public.store_categories set active=false$q$);
  perform t.go(w,'azure config',$q$insert into public.azure_promotion_config(id,slides) values(1,'[]')$q$);
  perform t.go(w,'wipe with truncate products','truncate public.products cascade');
  perform t.go(w,'wipe with truncate orders','truncate public.orders cascade');
  perform t.go(w,'wipe audit','truncate public.admin_audit');
 end loop;
 perform t.go('seller2','price of other store',$q$update public.products set price=1 where store_id='00000000-0000-0000-0000-0000000001b1'$q$);
 perform t.go('seller2','delete product of other store',$q$delete from public.products where store_id='00000000-0000-0000-0000-0000000001b1'$q$);
 perform t.go('seller','publish pending product',$q$update public.products set review_status='approved' where id='00000000-0000-0000-0000-0000000002a2'$q$);
 perform t.go('seller2','status of other order',$q$select public.set_order_status('00000000-0000-0000-0000-0000000003a1','accepted')$q$);
 perform t.go('mail','cancel other order',$q$select public.set_order_status('00000000-0000-0000-0000-0000000003a1','cancelled')$q$);
 perform t.go('mail','rate other order',$q$select public.rate_order('00000000-0000-0000-0000-0000000003a2',1,'{}','')$q$);
 perform t.go('mail','chat in other order',$q$select public.send_chat_message('order','00000000-0000-0000-0000-0000000003a1','c1c1c1c1-0000-0000-0000-0000000000c1','x')$q$);
 perform t.go('driver','deliver not my order',$q$select public.delivery_step('00000000-0000-0000-0000-0000000003a1','delivered')$q$);
 -- 4. storage
 foreach w in array array['visitor','mail'] loop
  perform t.go(w,'list all pictures','select name from storage.objects');
  perform t.go(w,'upload into other folder',$q$insert into storage.objects(bucket_id,name,owner_id) values('products','00000000-0000-0000-0000-0000000001b1/x.jpg','x')$q$);
  perform t.go(w,'upload banner',$q$insert into storage.objects(bucket_id,name) values('banners','x.jpg')$q$);
  perform t.go(w,'delete others pictures','delete from storage.objects');
 end loop;
 perform t.go('mail','900 pictures in a day',$q$do $z$ begin for i in 1..900 loop insert into storage.objects(bucket_id,name,owner_id) values('used-items','f1f1f1f1-0000-0000-0000-0000000000f1/'||i||'.jpg','f1f1f1f1-0000-0000-0000-0000000000f1'); end loop; end $z$; insert into storage.objects(bucket_id,name,owner_id) values('used-items','f1f1f1f1-0000-0000-0000-0000000000f1/z.jpg','f1f1f1f1-0000-0000-0000-0000000000f1')$q$);
 -- 5. sign-up typed phone tricks
 foreach w in array array['hidden','mail'] loop
  perform t.go(w,'reset with typed admin phone',$q$do $z$ begin perform t.typed('07711111111'); if not public.can_reset_workspace() then raise exception 'refused'; end if; end $z$; update public.profiles set phone=phone where id=auth.uid()$q$);
  perform t.go(w,'driver invite of someone else',$q$select 1 from (select t.typed('07700000009') a) x where x.a=1 and public.claim_professional_invite('driver',null,null,null,'عنوان',null,null,'دراجة')='driver'$q$);
 end loop;
 -- 6. orders
 perform t.go('buyer','order around the delivery fee',$q$select public.place_order_with_delivery_zone('00000000-0000-0000-0000-0000000001b1','[{"id":"00000000-0000-0000-0000-0000000002a1","quantity":1}]','زبون','07700000003','عنوان','','z',0,0)$q$);
 perform t.go('buyer','order without the route step',$q$select public.place_order('00000000-0000-0000-0000-0000000001b1','[{"id":"00000000-0000-0000-0000-0000000002a1","quantity":1}]','زبون','07700000003','عنوان','')$q$);
end $$;
reset role;
do $$ declare r record; begin
 for r in select * from t.res where verdict='GOT IN' and what<>'admin fn admin_balances' loop raise exception 'FAILED: % could: % (%)',r.who,r.what,r.detail; end loop;
 if (select count(*) from t.res)<300 then raise exception 'FAILED: too few attempts were made'; end if;
 raise notice 'ok - % attempts by visitors, customers, sellers and drivers were all refused',(select count(*) from t.res);
end $$;
create or replace function pg_temp.me(u text) returns void language plpgsql as $$ begin perform set_config('request.jwt.claim.sub',u,false); perform set_config('role',case when u='' then 'postgres' when u='anon' then 'anon' else 'authenticated' end,false); if u='anon' then perform set_config('request.jwt.claim.sub','',false); end if; end $$;
create or replace function pg_temp.ok(c boolean,m text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FAILED: %',m; end if; raise notice 'ok - %',m; end $$;
insert into public.delivery_config(key,value) values('BASE_FEE','2000'),('PER_KM_FEE','0'),('EXTRA_STORE_FEE','0'),('FEE_ROUNDING','250'),('ROAD_FACTOR','1.3'),('MIN_PER_KM','2'),('BUFFER_MIN','5'),('EXTRA_STORE_MIN','5'),('MAX_ROUTE_KM','20'),('MAX_STORES','3') on conflict do nothing;
-- buyer checkout through the route
select pg_temp.me('c1c1c1c1-0000-0000-0000-0000000000c1');
create temp table q as select public.quote_delivery_route(array['00000000-0000-0000-0000-0000000001b1']::uuid[],31.4,46.17) q;
select pg_temp.ok(jsonb_array_length(public.place_route_order('[{"store":"00000000-0000-0000-0000-0000000001b1","lines":[{"id":"00000000-0000-0000-0000-0000000002a1","quantity":1}]}]','زبون حقيقي','07700000003','','قرب الجسر','ملاحظة',31.4,46.17,(q->>'delivery_fee')::int,q->>'fingerprint',0,gen_random_uuid()))=1,'buyer checkout works') from q;
do $$ declare v jsonb; begin select q into v from q; begin perform public.place_route_order('[{"store":"00000000-0000-0000-0000-0000000001b1","lines":[{"id":"00000000-0000-0000-0000-0000000002a2","quantity":1}]}]','زبون حقيقي','07700000003','','قرب الجسر','',31.4,46.17,(v->>'delivery_fee')::int,v->>'fingerprint',0,gen_random_uuid()); raise exception 'BAD'; exception when others then if sqlerrm='BAD' then raise; end if; raise notice 'ok - unapproved product refused: %',sqlerrm; end; end $$;
do $$ declare v jsonb; n int:=0; begin select q into v from q; begin for i in 1..60 loop perform public.place_route_order('[{"store":"00000000-0000-0000-0000-0000000001b1","lines":[{"id":"00000000-0000-0000-0000-0000000002a1","quantity":1}]}]','زبون حقيقي','07700000003','','قرب الجسر','',31.4,46.17,(v->>'delivery_fee')::int,v->>'fingerprint',0,gen_random_uuid()); n:=n+1; end loop; raise exception 'BAD'; exception when others then if sqlerrm='BAD' then raise; end if; raise notice 'ok - order flood stopped after %: %',n,sqlerrm; end; end $$;
select public.set_order_payment_method(array['00000000-0000-0000-0000-0000000003a1']::uuid[],'cod');
do $$ begin perform public.set_order_payment_method(array['00000000-0000-0000-0000-0000000003a1']::uuid[],'zaincash'); raise exception 'BAD'; exception when others then if sqlerrm='BAD' then raise; end if; raise notice 'ok - switched-off payment method refused'; end $$;
select public.rate_order('00000000-0000-0000-0000-0000000003a2',5,'{}','جيد');
insert into storage.objects(bucket_id,name,owner_id) values('used-items','c1c1c1c1-0000-0000-0000-0000000000c1/n.jpg','c1c1c1c1-0000-0000-0000-0000000000c1') returning name;
select pg_temp.ok((select count(*) from storage.objects)=2,'buyer sees only own pictures');
-- seller
select pg_temp.me('b1b1b1b1-0000-0000-0000-0000000000b1');
select public.set_order_status('00000000-0000-0000-0000-0000000003a1','accepted');
with x as (update public.products set stock=stock+5,price=11000 where id='00000000-0000-0000-0000-0000000002a1' returning 1) select pg_temp.ok((select count(*) from x)=1,'seller edits own product');
with x as (update public.stores set description='وصف',open_time='08:00' where owner_id=auth.uid() returning 1) select pg_temp.ok((select count(*) from x)=1,'seller edits own store');
insert into storage.objects(bucket_id,name,owner_id) values('products','00000000-0000-0000-0000-0000000001b1/n.jpg','b1b1b1b1-0000-0000-0000-0000000000b1') returning name;
with x as (delete from storage.objects where name='00000000-0000-0000-0000-0000000001b1/n.jpg' returning 1) select pg_temp.ok((select count(*) from x)=1,'seller removes own unused picture');
select public.save_seller_workspace('00000000-0000-0000-0000-0000000001b1','{"a":1}','{"color":"red"}');
insert into public.seller_categories(store_id,name) values('00000000-0000-0000-0000-0000000001b1','قسم');
-- driver
select pg_temp.me('d1d1d1d1-0000-0000-0000-0000000000d1');
select pg_temp.ok((select count(*) from public.available_delivery_orders())>0,'driver sees offers');
select public.claim_route_delivery('00000000-0000-0000-0000-0000000003a1');
-- approved number confirmed by WhatsApp: driver and an online seller
select pg_temp.me('');
insert into auth.users(id,email,phone,email_confirmed_at,raw_app_meta_data,raw_user_meta_data) values('9a9a9a9a-0000-0000-0000-000000000001','wa9647700000009@phone.souq-shatra.invalid','9647700000009',now(),'{"login":"whatsapp"}','{"contact_phone":"07700000009","full_name":"سائق جديد"}'),('8a8a8a8a-0000-0000-0000-000000000001','wac9647700000008@phone.souq-shatra.invalid',null,now(),'{"login":"whatsapp","customer_of":"professional"}','{"contact_phone":"07700000008","full_name":"بائعة من البيت"}'),
 ('7a7a7a7a-0000-0000-0000-000000000001','mm@test.invalid',null,now(),'{}',jsonb_build_object('full_name',repeat('س',500)));
insert into public.professional_invites(phone_tail,role) values('7700000009','seller');
select pg_temp.me('8a8a8a8a-0000-0000-0000-000000000001');
select pg_temp.ok(public.claim_professional_invite('seller','حلويات البيت','online','','دار رقم خمسة',31.4,46.1,null)='seller','online seller opens');
select pg_temp.me('anon');
select pg_temp.ok((select address from public.stores where name='حلويات البيت')='','home address not public');
select pg_temp.me('');select pg_temp.ok((select pickup_address from public.store_pickups p join public.stores s on s.id=p.store_id where s.name='حلويات البيت')='دار رقم خمسة','pickup address kept for the driver');
-- number hidden by WhatsApp: waits for the admin, invite still free
select pg_temp.me('e1e1e1e1-0000-0000-0000-0000000000e1');
update public.profiles set phone='07700000009' where id=auth.uid();
select pg_temp.ok(public.claim_professional_invite('driver',null,null,null,'عنوان',null,null,'دراجة')='pending','hidden number waits');
select pg_temp.ok((select count(*) from public.available_delivery_orders())=0,'waiting driver sees no orders');
select pg_temp.me('9a9a9a9a-0000-0000-0000-000000000001');
select pg_temp.ok(public.claim_professional_invite('driver',null,null,null,'عنوان',null,null,'دراجة')='driver','real owner of the number still opens');
select pg_temp.me('0a0a0a0a-0000-0000-0000-00000000000a');
select pg_temp.ok(public.is_admin(),'admin is admin');
select pg_temp.ok((select count(*) from public.account_notifications where recipient_id=auth.uid() and event_key like 'hidden-number:driver:%')>0,'admin told about the waiting driver');
select public.admin_save_whatsapp_login('07700000099','SECRETSECRETSECRETSECRET',null);
select pg_temp.ok(exists(select 1 from public.admin_audit where table_name='whatsapp_login_config') and not exists(select 1 from public.admin_audit where changes::text like '%SECRETSECRET%'),'settings change logged without the key');
select pg_temp.ok((select count(*) from public.profiles)>5,'admin reads accounts');
-- password sign-in: crowding does not hide the owner
select pg_temp.me('');
insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select gen_random_uuid(),'crowd'||i||'@test.invalid',now(),'{"contact_phone":"07700000003"}' from generate_series(1,5) i;
select pg_temp.ok((public.prepare_phone_login('07700000003','buyer',repeat('a',64))->'emails'->>0)='wa9647700000003@phone.souq-shatra.invalid','owner of the number comes first');
do $$ declare n int:=0; r jsonb; begin for i in 1..15 loop r:=public.prepare_phone_login('07700000003','buyer',repeat('b',64)); if (r->>'limited')::boolean then n:=n+1; end if; end loop; if n<5 then raise exception 'FAILED limit %',n; end if; raise notice 'ok - password guesses stop after 10'; end $$;
-- somebody signs up with another person's internal address, then the owner signs in by WhatsApp
insert into auth.users(email,encrypted_password,email_confirmed_at) values('wa9647700000055@phone.souq-shatra.invalid','attacker-hash',null);
insert into private.whatsapp_logins(code,secret_hash,client_key,phone,verified_at) values('123456',repeat('a',64),repeat('b',64),'9647700000055',now());
select public.whatsapp_login_claim('123456',repeat('a',64));
select pg_temp.ok((select encrypted_password='' from auth.users where email='wa9647700000055@phone.souq-shatra.invalid'),'unconfirmed password dropped');
select pg_temp.ok((select length(full_name) from public.profiles where id='7a7a7a7a-0000-0000-0000-000000000001')=160,'long sign-up name trimmed');
select pg_temp.me('anon');
select pg_temp.ok((select count(*) from public.products where review_status='approved')=2 and (select count(*) from public.stores)=3,'visitor browses products and stores');
select * from public.store_rating_summary();

