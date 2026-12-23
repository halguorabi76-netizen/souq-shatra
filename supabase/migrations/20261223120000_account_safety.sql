-- Account safety: phone numbers stay private, an approval can only be used from the approved number,
-- and a seller or driver can close their account from the app.
begin;

-- 1) The app never shows a used-listing owner's number, so no signed-in user may read it either.
revoke all on function public.used_listing_contact(uuid) from public,anon,authenticated;

-- 2) The number proven by WhatsApp: the verified phone of the account, or the number inside the private
--    address of a shopping account kept beside a seller or driver account. When WhatsApp hides the number
--    the profile number is still used, as before, but only for accounts that WhatsApp sign-in made: an
--    account opened with an email could type any approved number and take someone else's store.
create or replace function private.verified_phone_tail(p_user uuid) returns text
language sql stable security definer set search_path='' as $$
 select private.phone_tail(coalesce(nullif(u.phone,''),substring(u.email from '^wac?([0-9]{8,15})@phone\.souq-shatra\.invalid$'),
  case when u.raw_app_meta_data->>'login'='whatsapp' then p.phone end))
 from auth.users u join public.profiles p on p.id=u.id where u.id=p_user
$$;
revoke all on function private.verified_phone_tail(uuid) from public,anon,authenticated;

create or replace function public.claim_professional_invite(p_role text,p_store_name text,p_kind text,p_description text,p_address text,p_lat double precision,p_lon double precision,p_vehicle text) returns text
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_tail text; v_invite uuid; v_store uuid; v_name text; v_phone text; v_email text;
begin
 if v_user is null or not public.is_active_user() then raise exception 'login required'; end if;
 v_tail:=private.verified_phone_tail(v_user);
 select p.full_name,p.phone,u.email into v_name,v_phone,v_email from auth.users u join public.profiles p on p.id=u.id where u.id=v_user;
 select id into v_invite from public.professional_invites where phone_tail=v_tail and role=p_role and used_at is null for update;
 if v_invite is null then raise exception 'not invited'; end if;
 if length(btrim(coalesce(p_address,'')))<3 then raise exception 'address required'; end if;
 if p_role='seller' then
  if length(btrim(coalesce(p_store_name,'')))<2 or coalesce(p_kind,'') not in ('physical','online','social','personal','other') then raise exception 'store details required'; end if;
  select id into v_store from public.stores where owner_id=v_user for update;
  if v_store is null then
   insert into public.stores(owner_id,name,phone,address,description,store_kind,approved,removed)
    values(v_user,btrim(p_store_name),coalesce(v_phone,''),btrim(p_address),left(btrim(coalesce(p_description,'')),1000),p_kind,true,false) returning id into v_store;
  else
   update public.stores set name=btrim(p_store_name),address=btrim(p_address),description=left(btrim(coalesce(p_description,'')),1000),store_kind=p_kind,approved=true,removed=false where id=v_store;
  end if;
  insert into public.store_pickups(store_id,pickup_address,latitude,longitude) values(v_store,btrim(p_address),p_lat,p_lon)
   on conflict(store_id) do update set pickup_address=excluded.pickup_address,latitude=excluded.latitude,longitude=excluded.longitude;
  update public.profiles set role='seller' where id=v_user and role='buyer';
 elsif p_role='driver' then
  if length(btrim(coalesce(p_vehicle,'')))<2 then raise exception 'vehicle required'; end if;
  insert into public.driver_profiles(user_id,full_name,phone,email,address,vehicle) values(v_user,coalesce(nullif(btrim(v_name),''),'سائق'),coalesce(v_phone,''),coalesce(v_email,''),btrim(p_address),btrim(p_vehicle))
   on conflict(user_id) do update set full_name=excluded.full_name,phone=excluded.phone,address=excluded.address,vehicle=excluded.vehicle,updated_at=now();
  insert into public.delivery_workers(user_id,approved) values(v_user,true) on conflict(user_id) do update set approved=true;
  update public.profiles set role='driver' where id=v_user and role='buyer';
 else raise exception 'invalid role'; end if;
 update public.professional_invites set used_by=v_user,used_at=now() where id=v_invite;
 return p_role;
end $$;
revoke all on function public.claim_professional_invite(text,text,text,text,text,double precision,double precision,text) from public,anon;
grant execute on function public.claim_professional_invite(text,text,text,text,text,double precision,double precision,text) to authenticated;

-- 3) Closing a seller or driver account. Called only by the whatsapp-login edge function, which has already
--    checked who is asking. Orders stay in the records of the other side, without the closed account's details.
--    Answers: closed, admin, open_orders (something is still being prepared or delivered), dues (money not settled).
create or replace function public.close_professional_account(p_user uuid) returns text
language plpgsql security definer set search_path='' as $$
declare v_store uuid; v_mark text:='deleted_'||substr(md5(p_user::text||clock_timestamp()::text),1,16);
begin
 if exists(select 1 from public.profiles where id=p_user and role='admin') then return 'admin'; end if;
 select id into v_store from public.stores where owner_id=p_user for update;
 perform 1 from public.delivery_workers where user_id=p_user for update;
 if exists(select 1 from public.orders where status in ('new','accepted','delivery') and (store_id=v_store or driver_id=p_user)) then return 'open_orders'; end if;
 if exists(select 1 from public.delivery_workers where user_id=p_user and amount_due>0)
  or exists(select 1 from public.delivery_payments where driver_id=p_user and status='pending')
  or exists(select 1 from public.payment_requests where store_id=v_store and status='pending')
  or coalesce((select sum(amount) from public.ledger_entries where (party_type='store' and party_id=v_store) or (party_type='driver' and party_id=p_user)),0)<>0
 then return 'dues'; end if;
 -- The username guard only accepts changes while the account is still a seller or driver.
 if exists(select 1 from public.profiles where id=p_user and username is not null)
  and (exists(select 1 from public.stores where id=v_store and not removed) or exists(select 1 from public.delivery_workers where user_id=p_user)) then
  update public.profiles set username=v_mark where id=p_user;
 end if;
 if v_store is not null then
  update public.products set active=false where store_id=v_store and active;
  delete from public.store_pickups where store_id=v_store;
  delete from public.seller_customers where store_id=v_store;
  delete from public.seller_workspace_settings where store_id=v_store;
  update public.stores set name='متجر محذوف',description='',address='محذوف',phone='',social_url='',image_path=null,approved=false,removed=true where id=v_store;
 end if;
 update public.delivery_workers set approved=false where user_id=p_user;
 delete from public.driver_profiles where user_id=p_user;
 delete from public.professional_invites where used_by=p_user;
 update public.used_listings set status='removed' where owner_id=p_user and status in ('active','pending');
 update public.profiles set role='buyer' where id=p_user;
 return 'closed';
end $$;
revoke all on function public.close_professional_account(uuid) from public,anon,authenticated;
grant execute on function public.close_professional_account(uuid) to service_role;

-- 4) These functions already refuse a visitor who is not signed in; the permission now says the same.
do $$declare f text; begin
 foreach f in array array['public.available_delivery_orders()','public.decline_delivery(uuid)','public.register_driver()','public.submit_delivery_payment(integer,text)'] loop
  if to_regprocedure(f) is not null then
   execute 'revoke execute on function '||f||' from public,anon';
   execute 'grant execute on function '||f||' to authenticated';
  end if;
 end loop;
end$$;

commit;
