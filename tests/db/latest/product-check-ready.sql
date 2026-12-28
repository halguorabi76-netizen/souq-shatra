-- The sell page is told whether the automatic check can answer, and nothing about the key.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(cond boolean,msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAILED: %',msg; end if; raise notice 'ok - %',msg; end $$;
begin;
insert into private.product_check_config(id) values(1) on conflict do nothing;
update private.product_check_config set enabled=true,service_key=null,last_fail=null,last_fail_at=null,last_ok_at=null where id=1;
select pg_temp.ok(public.product_check_ready(),'before the first check the page asks it');
update private.product_check_config set last_fail='no_key',last_fail_at=now() where id=1;
select pg_temp.ok(not public.product_check_ready(),'no key: nobody waits');
update private.product_check_config set last_ok_at=now()+interval '1 second' where id=1;
select pg_temp.ok(public.product_check_ready(),'an answer after that: asked again');
update private.product_check_config set last_ok_at=null,service_key=repeat('k',30) where id=1;
select pg_temp.ok(public.product_check_ready(),'a key added by the admin: asked at once');
update private.product_check_config set enabled=false where id=1;
select pg_temp.ok(not public.product_check_ready(),'switched off: nobody waits');
select pg_temp.ok(not has_function_privilege('anon','public.product_check_ready()','execute') and has_function_privilege('authenticated','public.product_check_ready()','execute'),'signed-in people only');
rollback;
