-- Whether the automatic check can answer now. The sell page asks once when it opens: with no working key the check
-- can only say «none», so the customer is not kept waiting for it. Nothing about who publishes changes: an item
-- without a clean check waits for the admin (private.used_check_on_insert), and a breach is refused when a key works.
create or replace function public.product_check_ready() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select enabled and (service_key is not null or last_fail is distinct from 'no_key' or coalesce(last_ok_at>last_fail_at,false)) from private.product_check_config where id=1),true)
$$;
revoke all on function public.product_check_ready() from public,anon;
grant execute on function public.product_check_ready() to authenticated;
notify pgrst,'reload schema';
