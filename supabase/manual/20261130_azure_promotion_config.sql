begin;

create table if not exists public.azure_promotion_config (
  id smallint primary key check (id = 1),
  slides jsonb not null check (
    case when jsonb_typeof(slides) = 'array'
         then jsonb_array_length(slides) between 1 and 3
              and octet_length(slides::text) <= 16384
         else false end
  )
);

alter table public.azure_promotion_config enable row level security;
revoke all on public.azure_promotion_config from public, anon, authenticated;
grant select on public.azure_promotion_config to anon, authenticated;
grant insert, update on public.azure_promotion_config to authenticated;

drop policy if exists azure_promotion_read on public.azure_promotion_config;
create policy azure_promotion_read on public.azure_promotion_config
  for select to anon, authenticated using (true);

drop policy if exists azure_promotion_insert_admin on public.azure_promotion_config;
create policy azure_promotion_insert_admin on public.azure_promotion_config
  for insert to authenticated with check (
    (select public.is_admin()) and (select public.is_active_user())
  );

drop policy if exists azure_promotion_update_admin on public.azure_promotion_config;
create policy azure_promotion_update_admin on public.azure_promotion_config
  for update to authenticated
  using ((select public.is_admin()) and (select public.is_active_user()))
  with check ((select public.is_admin()) and (select public.is_active_user()));

commit;
