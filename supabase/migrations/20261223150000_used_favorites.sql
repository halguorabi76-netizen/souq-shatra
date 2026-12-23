-- Used listings a customer saved. Products keep using product_interactions; this table is only for people's own ads.
begin;
create table if not exists public.used_favorites(
 user_id uuid not null references public.profiles(id) on delete cascade,
 listing_id uuid not null references public.used_listings(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,listing_id)
);
create index if not exists used_favorites_listing_idx on public.used_favorites(listing_id);
alter table public.used_favorites enable row level security;
revoke all on public.used_favorites from public,anon,authenticated;
grant select,insert,delete on public.used_favorites to authenticated;
drop policy if exists used_favorites_own_read on public.used_favorites;
create policy used_favorites_own_read on public.used_favorites for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists used_favorites_own_add on public.used_favorites;
create policy used_favorites_own_add on public.used_favorites for insert to authenticated
 with check(user_id=(select auth.uid()) and (select public.is_active_user())
  and exists(select 1 from public.used_listings l where l.id=listing_id and l.status='active'));
drop policy if exists used_favorites_own_delete on public.used_favorites;
create policy used_favorites_own_delete on public.used_favorites for delete to authenticated using(user_id=(select auth.uid()));
commit;
