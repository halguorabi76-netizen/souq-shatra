-- Saving people's own ads: each person sees and changes only their own saved list.
\set ON_ERROR_STOP 1
create or replace function pg_temp.as_user(u uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub',coalesce(u::text,''),false); perform set_config('role',case when u is null then 'postgres' else 'authenticated' end,false); end $$;
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
create or replace function pg_temp.refused(q text) returns void language plpgsql as $$
begin
 begin execute q; exception when insufficient_privilege then raise notice 'ok - refused: %',q; return; end;
 raise exception 'FAILED: % should have been refused',q;
end $$;
insert into auth.users(id,email,phone) values
 ('78a10000-0000-4000-8000-000000000000','a8@test','9647700000781'),('78a20000-0000-4000-8000-000000000000','b8@test','9647700000782');
insert into public.profiles(id,full_name,phone,role) values
 ('78a10000-0000-4000-8000-000000000000','زبون','07700000781','buyer'),('78a20000-0000-4000-8000-000000000000','صاحب الإعلان','07700000782','buyer')
 on conflict(id) do update set full_name=excluded.full_name;
insert into public.used_listings(id,owner_id,title,price,status,expires_at) values
 ('00000000-0000-0000-0000-0000000078b1','78a20000-0000-4000-8000-000000000000','دراجة',90000,'active',now()+interval '20 days'),
 ('00000000-0000-0000-0000-0000000078b2','78a20000-0000-4000-8000-000000000000','قديم',5000,'sold',now()+interval '20 days');
select pg_temp.as_user('78a10000-0000-4000-8000-000000000000');
insert into public.used_favorites(user_id,listing_id) values('78a10000-0000-4000-8000-000000000000','00000000-0000-0000-0000-0000000078b1');
select pg_temp.ok((select count(*) from public.used_favorites)=1,'a customer saves an ad and sees it');
select pg_temp.refused($q$insert into public.used_favorites(user_id,listing_id) values('78a20000-0000-4000-8000-000000000000','00000000-0000-0000-0000-0000000078b1')$q$);
select pg_temp.refused($q$insert into public.used_favorites(user_id,listing_id) values('78a10000-0000-4000-8000-000000000000','00000000-0000-0000-0000-0000000078b2')$q$);
select pg_temp.as_user('78a20000-0000-4000-8000-000000000000');
select pg_temp.ok((select count(*) from public.used_favorites)=0,'nobody else sees the saved list');
delete from public.used_favorites;
select pg_temp.as_user(null);
select pg_temp.ok((select count(*) from public.used_favorites where user_id='78a10000-0000-4000-8000-000000000000')=1,'nobody else can empty it');
set role anon;
select pg_temp.refused('select * from public.used_favorites');
reset role;
select pg_temp.as_user('78a10000-0000-4000-8000-000000000000');
delete from public.used_favorites where listing_id='00000000-0000-0000-0000-0000000078b1';
select pg_temp.ok((select count(*) from public.used_favorites)=0,'the customer removes it');
select pg_temp.as_user(null);
