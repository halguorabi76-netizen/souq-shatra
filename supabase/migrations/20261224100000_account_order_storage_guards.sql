-- Account, order and storage guards: what each kind of account may do is decided here, in the database.
set local lock_timeout='6s';

-- 1. A stopped admin account loses admin rights at once.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path to '' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin' and not disabled);
$$;

-- 2. A phone number counts as somebody's own only when WhatsApp confirmed it at sign-in.
create or replace function private.verified_phone_tail(p_user uuid) returns text language sql stable security definer set search_path to '' as $$
 select private.phone_tail(coalesce(nullif(u.phone,''),case when u.email_confirmed_at is not null then substring(u.email from '^wac?([0-9]{8,15})@phone\.souq-shatra\.invalid$') end))
 from auth.users u where u.id=p_user
$$;
create or replace function public.can_reset_workspace() returns boolean language plpgsql stable security definer set search_path to '' as $$
declare v_user uuid:=auth.uid(); v_tail text;
begin
 if v_user is null or not public.is_active_user() then return false; end if;
 if public.is_admin() then return true; end if;
 v_tail:=private.verified_phone_tail(v_user);
 if v_tail is null or v_tail !~ '^7[0-9]{9}$' then return false; end if;
 return exists(select 1 from public.workspace_reset_phones where phone_tail=v_tail)
  or exists(select 1 from public.profiles p where p.role='admin' and not p.disabled and p.id<>v_user and private.user_phone_tail(p.id)=v_tail);
end $$;

-- 3. Opening a store or driver account from an approved number. When WhatsApp hides the number the
-- details wait for the admin instead; only a shop that receives visitors shows its address.
create or replace function public.claim_professional_invite(p_role text,p_store_name text,p_kind text,p_description text,p_address text,p_lat double precision,p_lon double precision,p_vehicle text)
returns text language plpgsql security definer set search_path to '' as $$
declare v_user uuid:=auth.uid(); v_tail text; v_invite uuid; v_store public.stores%rowtype; v_name text; v_phone text; v_email text; v_hidden boolean; v_wait boolean:=false; v_address text:=btrim(coalesce(p_address,'')); v_public text;
begin
 if v_user is null or not public.is_active_user() then raise exception 'login required'; end if;
 if coalesce(p_role,'') not in ('seller','driver') then raise exception 'invalid role'; end if;
 v_tail:=private.verified_phone_tail(v_user);
 select p.full_name,p.phone,u.email,coalesce(u.raw_app_meta_data->>'login'='whatsapp',false) into v_name,v_phone,v_email,v_hidden from auth.users u join public.profiles p on p.id=u.id where u.id=v_user;
 select id into v_invite from public.professional_invites where phone_tail=v_tail and role=p_role and used_at is null for update;
 if v_invite is null then
  if v_hidden and coalesce(v_tail,'')='' and exists(select 1 from public.professional_invites where phone_tail=private.phone_tail(v_phone) and role=p_role and used_at is null) then v_wait:=true;
  else raise exception 'not invited'; end if;
 end if;
 if length(v_address) not between 3 and 500 then raise exception 'address required'; end if;
 if p_role='seller' then
  if length(btrim(coalesce(p_store_name,''))) not between 2 and 100 or coalesce(p_kind,'') not in ('physical','online','social','personal','other') then raise exception 'store details required'; end if;
  v_public:=case when p_kind='physical' then v_address else '' end;
  select * into v_store from public.stores where owner_id=v_user for update;
  if v_wait and v_store.id is not null and (v_store.approved or v_store.removed) then raise exception 'not invited'; end if;
  if v_store.id is null then
   insert into public.stores(owner_id,name,phone,address,description,store_kind,approved,removed)
    values(v_user,btrim(p_store_name),coalesce(v_phone,''),v_public,left(btrim(coalesce(p_description,'')),1000),p_kind,not v_wait,false) returning * into v_store;
  else
   update public.stores set name=btrim(p_store_name),address=v_public,description=left(btrim(coalesce(p_description,'')),1000),store_kind=p_kind,approved=not v_wait,removed=false where id=v_store.id;
  end if;
  insert into public.store_pickups(store_id,pickup_address,latitude,longitude) values(v_store.id,v_address,p_lat,p_lon)
   on conflict(store_id) do update set pickup_address=excluded.pickup_address,latitude=excluded.latitude,longitude=excluded.longitude;
  if not v_wait then update public.profiles set role='seller' where id=v_user and role='buyer'; end if;
 else
  if length(btrim(coalesce(p_vehicle,''))) not between 2 and 160 then raise exception 'vehicle required'; end if;
  if v_wait and exists(select 1 from public.delivery_workers where user_id=v_user) then raise exception 'not invited'; end if;
  insert into public.driver_profiles(user_id,full_name,phone,email,address,vehicle) values(v_user,coalesce(nullif(btrim(v_name),''),'سائق'),coalesce(v_phone,''),coalesce(v_email,''),v_address,btrim(p_vehicle))
   on conflict(user_id) do update set full_name=excluded.full_name,phone=excluded.phone,address=excluded.address,vehicle=excluded.vehicle,updated_at=now();
  insert into public.delivery_workers(user_id,approved) values(v_user,not v_wait) on conflict(user_id) do update set approved=true;
  update public.profiles set role='driver' where id=v_user and role='buyer';
 end if;
 if v_wait then
  perform private.notify_admins('hidden-number:'||p_role||':'||v_user,case when p_role='seller' then 'بائع ينتظر موافقتك' else 'سائق ينتظر موافقتك' end,coalesce(nullif(btrim(v_name),''),'صاحب الحساب')||' كتب رقمًا موافَقًا عليه، لكن واتساب يخفي رقمه الحقيقي. تأكد منه قبل الموافقة: '||coalesce(v_phone,''));
  return 'pending';
 end if;
 update public.professional_invites set used_by=v_user,used_at=now() where id=v_invite;
 return p_role;
end $$;

-- 4. Orders are made only through the checkout that works out the route and the delivery fee.
revoke execute on function public.place_order(uuid,jsonb,text,text,text,text) from public,anon,authenticated;
revoke execute on function public.place_order_with_delivery_zone(uuid,jsonb,text,text,text,text,text,integer,integer) from public,anon,authenticated;
create or replace function private.order_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
 if auth.uid() is null or public.is_admin() then return new; end if;
 if length(new.customer_name)>120 or length(new.address)>600 or length(new.note)>1500 or new.customer_phone !~ '^[0-9+ ()٠-٩-]{10,20}$' then raise exception 'راجع الاسم ورقم الهاتف والعنوان'; end if;
 if (select count(*) from public.orders where buyer_id=new.buyer_id and status='new')>=30
  or (select count(*) from public.orders where buyer_id=new.buyer_id and created_at>now()-interval '1 hour')>=40 then
  raise exception 'لديك طلبات كثيرة تنتظر المتاجر؛ انتظر الرد عليها ثم أعد المحاولة'; end if;
 return new;
end $$;
drop trigger if exists order_guard on public.orders;
create trigger order_guard before insert on public.orders for each row execute function private.order_guard();
create or replace function private.order_item_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
 if auth.uid() is not null and exists(select 1 from public.products where id=new.product_id and review_status<>'approved') then raise exception 'product unavailable'; end if;
 return new;
end $$;
drop trigger if exists order_item_guard on public.order_items;
create trigger order_item_guard before insert on public.order_items for each row execute function private.order_item_guard();

create or replace function public.set_order_payment_method(p_orders uuid[],p_method text) returns void language plpgsql security definer set search_path to '' as $$
begin
 if auth.uid() is null or not public.is_active_user() then raise exception 'active account required'; end if;
 if p_method not in ('cod','zaincash','card') or cardinality(p_orders) not between 1 and 30 then raise exception 'invalid payment method'; end if;
 if p_method<>'cod' and not coalesce((select (payment_methods->>p_method)::boolean from public.platform_settings where id=true),false) then raise exception 'invalid payment method'; end if;
 if exists(select 1 from public.orders where id=any(p_orders) and (buyer_id<>auth.uid() or payment_status<>'unpaid' or status in ('delivered','cancelled'))) then raise exception 'not permitted'; end if;
 update public.orders set payment_method=p_method where id=any(p_orders);
end $$;
create or replace function private.rating_guard() returns trigger language plpgsql security definer set search_path to '' as $$
begin
 if exists(select 1 from public.stores where id=new.store_id and owner_id=new.buyer_id) then raise exception 'not allowed'; end if;
 return new;
end $$;
drop trigger if exists rating_guard on public.store_ratings;
create trigger rating_guard before insert or update on public.store_ratings for each row execute function private.rating_guard();

-- 5. Password sign-in looks first at the accounts that really own the number.
create or replace function public.prepare_phone_login(p_phone text,p_role text,p_client_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_tail text:=right(regexp_replace(coalesce(p_phone,''),'[^0-9]','','g'),10); v_key text; v_count integer; v_limited boolean:=false; v_emails jsonb;
begin
 if v_tail !~ '^7[0-9]{9}$' or p_role is null or p_role not in ('buyer','seller','driver') or coalesce(p_client_key,'') !~ '^[a-f0-9]{64}$' then
  return jsonb_build_object('limited',false,'emails','[]'::jsonb);
 end if;
 delete from private.phone_login_limits where window_start<now()-interval '1 day';
 for v_key in select k from unnest(array['ip:'||p_client_key,'phone:'||v_tail]) k order by k loop
  insert into private.phone_login_limits as l(key,window_start,attempts) values(v_key,now(),1)
  on conflict(key) do update set
   attempts=case when l.window_start<now()-interval '15 minutes' then 1 else least(l.attempts+1,10000) end,
   window_start=case when l.window_start<now()-interval '15 minutes' then now() else l.window_start end
  returning attempts into v_count;
  if v_count>(case when left(v_key,3)='ip:' then 60 else 10 end) then v_limited:=true; end if;
 end loop;
 if v_limited then return jsonb_build_object('limited',true,'emails','[]'::jsonb); end if;
 select coalesce(jsonb_agg(email order by own desc,created_at desc),'[]'::jsonb) into v_emails from (
  select u.email,u.created_at,coalesce(private.verified_phone_tail(p.id)=v_tail,false) own from public.profiles p join auth.users u on u.id=p.id
  where not p.disabled and u.email is not null
  and (private.phone_tail(p.phone)=v_tail or private.verified_phone_tail(p.id)=v_tail
   or p_role='seller' and exists(select 1 from public.stores s where s.owner_id=p.id and not s.removed and private.phone_tail(s.phone)=v_tail)
   or p_role='driver' and exists(select 1 from public.driver_profiles d where d.user_id=p.id and private.phone_tail(d.phone)=v_tail))
  and (p_role='buyer'
   or p_role='seller' and exists(select 1 from public.stores s where s.owner_id=p.id and not s.removed)
   or p_role='driver' and (exists(select 1 from public.delivery_workers w where w.user_id=p.id) or exists(select 1 from public.driver_profiles d where d.user_id=p.id)))
  order by own desc,u.created_at desc limit 3) m;
 return jsonb_build_object('limited',false,'emails',v_emails);
end $$;

-- 6. WhatsApp sign-in: an address nobody confirmed never keeps a password; phones behind one shared
-- internet address no longer block each other.
create or replace function public.whatsapp_login_claim(p_code text,p_secret_hash text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r private.whatsapp_logins; v_user auth.users;
begin
 select * into r from private.whatsapp_logins where code=p_code and secret_hash=p_secret_hash and consumed_at is null for update;
 if not found or (r.verified_at is null and r.expires_at<=now()) then return jsonb_build_object('status','expired'); end if;
 if r.verified_at is null then return jsonb_build_object('status','pending'); end if;
 update private.whatsapp_logins set consumed_at=now() where id=r.id;
 if r.phone is not null then
  update auth.users set encrypted_password='' where email in ('wa'||r.phone||'@phone.souq-shatra.invalid','wac'||r.phone||'@phone.souq-shatra.invalid') and email_confirmed_at is null and coalesce(encrypted_password,'')<>'';
  select * into v_user from auth.users where phone=r.phone limit 1;
 end if;
 if v_user.id is null and r.wa_user_id is not null then select * into v_user from auth.users where raw_app_meta_data->>'wa_user_id'=r.wa_user_id limit 1; end if;
 return jsonb_build_object('status','verified','phone',r.phone,'wa_user_id',r.wa_user_id,'user_id',v_user.id,'email',v_user.email);
end $$;
create or replace function public.whatsapp_login_start(p_secret_hash text,p_client_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_code text;
begin
 delete from private.whatsapp_logins where created_at<now()-interval '1 day';
 update private.whatsapp_logins set consumed_at=now() where consumed_at is null and expires_at<now();
 if (select count(*) from private.whatsapp_logins where client_key=p_client_key and created_at>now()-interval '10 minutes')>=20 then return jsonb_build_object('limited',true); end if;
 for i in 1..20 loop
  v_code:=lpad((('x'||substr(replace(gen_random_uuid()::text,'-',''),1,8))::bit(32)::bigint % 1000000)::text,6,'0');
  begin
   insert into private.whatsapp_logins(code,secret_hash,client_key) values(v_code,p_secret_hash,p_client_key);
   return jsonb_build_object('code',v_code);
  exception when unique_violation then null;
  end;
 end loop;
 raise exception 'no free code';
end $$;

-- A new account keeps a name of sensible length.
create or replace function public.new_profile() returns trigger language plpgsql security definer set search_path to '' as $$
begin
 insert into public.profiles(id,full_name,phone)
 values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),160),
  case when coalesce(new.raw_user_meta_data->>'contact_phone','') ~ '^[0-9]{10,15}$' then new.raw_user_meta_data->>'contact_phone' else '' end);
 return new;
end $$;

-- 7. Browsers keep only the table rights that a screen uses; anything new starts closed.
do $$declare t record; begin
 for t in select format('%I.%I',n.nspname,c.relname) n from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' loop
  execute format('revoke truncate,references,trigger on table %s from anon,authenticated',t.n);
  execute format('revoke insert,update,delete on table %s from anon',t.n);
  if current_setting('server_version_num')::integer>=170000 then execute format('revoke maintain on table %s from anon,authenticated',t.n); end if;
 end loop;
end$$;
revoke insert,update,delete on public.orders,public.order_items,public.store_categories from authenticated;
revoke insert,delete on public.profiles,public.stores from authenticated;
revoke insert on public.products from authenticated;
grant insert(id,store_id,name,description,category,price,stock,image_path,active,sku,variant,low_stock_threshold,compare_at_price,store_category,catalog_category_id,attributes) on public.products to authenticated;
revoke update on public.products,public.stores,public.profiles from authenticated;
grant update(store_id,name,description,category,price,stock,image_path,active,sku,variant,low_stock_threshold,compare_at_price) on public.products to authenticated;
grant update(name,description,address,phone,social_url,storefront_settings,image_path,open_time,close_time) on public.stores to authenticated;
grant update(full_name,phone) on public.profiles to authenticated;
do $$declare f record; begin
 for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'admin\_%' or p.proname in ('approve_store','register_store')) loop
  execute format('revoke execute on function %s from public,anon',f.s);
 end loop;
 for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='public' and p.proname in ('new_profile','order_fee_snapshot')) or (n.nspname='private' and p.prorettype='trigger'::regtype) loop
  execute format('revoke execute on function %s from public,anon,authenticated',f.s);
 end loop;
end$$;
alter default privileges in schema public revoke all on tables from anon,authenticated;
alter default privileges in schema public revoke all on sequences from anon,authenticated;
alter default privileges in schema public revoke execute on functions from anon,authenticated;
alter default privileges revoke execute on functions from public;
alter table private.push_config enable row level security;

-- 8. Pictures stay public by their link, but nobody can list other people's folders or fill the storage.
create or replace function public.picture_quota_free() returns boolean language sql stable security definer set search_path to '' as $$
 select public.is_admin() or (select count(*) from storage.objects where owner_id=(select auth.uid())::text and created_at>now()-interval '1 day')
  < case when exists(select 1 from public.stores where owner_id=(select auth.uid()) and approved and not removed) then 1500 else 80 end
$$;
revoke execute on function public.picture_quota_free() from public,anon;
grant execute on function public.picture_quota_free() to authenticated,service_role;
drop policy if exists "daily picture limit" on storage.objects;
create policy "daily picture limit" on storage.objects as restrictive for insert to authenticated with check (public.picture_quota_free());
drop policy if exists "product images public" on storage.objects;
drop policy if exists "used item images public" on storage.objects;
drop policy if exists "banner images public" on storage.objects;
drop policy if exists "own picture folder read" on storage.objects;
create policy "own picture folder read" on storage.objects for select to authenticated using (
 (bucket_id='products' and public.can_upload_store_image(name))
 or (bucket_id='used-items' and split_part(name,'/',1)=(select auth.uid())::text)
 or (bucket_id in ('products','used-items','banners') and (select public.is_admin())));
drop policy if exists "approved seller image delete gate" on storage.objects;
create policy "approved seller image delete gate" on storage.objects as restrictive for delete to authenticated using (bucket_id<>'products' or public.can_upload_store_image(objects.name));

-- 9. Sensible sizes for typed text.
alter table public.profiles add constraint profiles_text_sizes check (length(full_name)<=160 and length(phone)<=20 and phone !~ '[<>"'']');
alter table public.stores add constraint stores_text_sizes check (length(description)<=2000 and length(address)<=500 and length(phone)<=20 and length(social_url)<=300 and pg_column_size(storefront_settings)<2000);
alter table public.products add constraint products_text_sizes check (length(description)<=5000 and length(category)<=80 and length(sku)<=80 and length(variant)<=200 and length(image_path)<=400 and pg_column_size(attributes)<16000);
alter table public.seller_workspace_settings add constraint seller_workspace_settings_size check (pg_column_size(settings)<20000);
alter table public.products alter column category set default 'أخرى';

-- 10. The admin log covers every table the admin can change; settings that hold keys log names only.
create or replace function private.log_admin_secret_change() returns trigger language plpgsql security definer set search_path to '' as $$
declare v jsonb;
begin
 if auth.uid() is null or not public.is_admin() then return new; end if;
 select jsonb_object_agg(k,'changed') into v from jsonb_object_keys(to_jsonb(new)) k where to_jsonb(new)->k is distinct from to_jsonb(old)->k and k<>'updated_at';
 if v is null then return new; end if;
 insert into public.admin_audit(actor,actor_name,action,table_name,row_id,changes) values(auth.uid(),(select full_name from public.profiles where id=auth.uid()),tg_op,tg_table_name,null,v);
 return new;
end $$;
do $$declare t text; begin
 foreach t in array array['azure_promotion_config','moderation_rules','store_categories','content_reports','professional_join_requests','promotions','promotion_placements','seller_plans','store_subscriptions','payment_requests','ledger_entries','section_requests'] loop
  execute format('drop trigger if exists admin_audit_%1$s on public.%1$I',t);
  execute format('create trigger admin_audit_%1$s after insert or update or delete on public.%1$I for each row execute function private.log_admin_change()',t);
 end loop;
 foreach t in array array['whatsapp_login_config','product_check_config'] loop
  execute format('drop trigger if exists admin_audit_%1$s on private.%1$I',t);
  execute format('create trigger admin_audit_%1$s after update on private.%1$I for each row execute function private.log_admin_secret_change()',t);
 end loop;
end$$;
