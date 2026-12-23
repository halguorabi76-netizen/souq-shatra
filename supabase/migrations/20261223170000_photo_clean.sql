-- Cleaning a product photo's background is a free monthly allowance shared by the whole market.
-- The website's worker asks here first, with the seller's own sign-in: only an approved store's own photo, and only while the allowance lasts.
create table if not exists public.photo_cleans(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  image_path text not null,
  created_at timestamptz not null default now()
);
create index if not exists photo_cleans_time_idx on public.photo_cleans(created_at);
create unique index if not exists photo_cleans_path_idx on public.photo_cleans(image_path);
alter table public.photo_cleans enable row level security;
revoke all on public.photo_cleans from public, anon, authenticated;

create or replace function public.photo_clean_begin(p_path text) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
 if v_user is null or not public.is_active_user() or p_path is null or p_path !~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,120}$' or not public.can_upload_store_image(p_path) then return false; end if;
 -- The same photo again costs nothing.
 if exists(select 1 from public.photo_cleans where image_path=p_path and user_id=v_user) then return true; end if;
 perform pg_advisory_xact_lock(hashtext('photo_clean'));
 if (select count(*) from public.photo_cleans where user_id=v_user and created_at>now()-interval '1 day')>=60
  or (select count(*) from public.photo_cleans where created_at>=date_trunc('month',now() at time zone 'utc') at time zone 'utc')>=4800 then return false; end if;
 insert into public.photo_cleans(user_id,image_path) values(v_user,p_path) on conflict do nothing;
 return found;
end $$;
revoke all on function public.photo_clean_begin(text) from public, anon;
grant execute on function public.photo_clean_begin(text) to authenticated;
notify pgrst,'reload schema';
