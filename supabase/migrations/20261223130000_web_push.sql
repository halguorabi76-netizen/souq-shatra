-- Phone notifications (Web Push): a new row in account_notifications also reaches the phones where the
-- person turned notifications on, even when the site is closed. Free: no paid service and no account.
-- Needs the «push» edge function from this repository. Without it, nothing else changes.
begin;

do $$begin create extension if not exists pg_net; exception when others then raise notice 'pg_net is not available here: %',sqlerrm; end$$;

create table if not exists public.push_subscriptions(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 endpoint text not null unique check(endpoint ~ '^https://' and char_length(endpoint)<=1000),
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
 auth text not null check(auth ~ '^[A-Za-z0-9_-]{16,40}$'),
 created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;
grant select,delete on public.push_subscriptions to authenticated;
grant select,delete on public.push_subscriptions to service_role;
drop policy if exists push_subscriptions_own_read on public.push_subscriptions;
create policy push_subscriptions_own_read on public.push_subscriptions for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists push_subscriptions_own_delete on public.push_subscriptions;
create policy push_subscriptions_own_delete on public.push_subscriptions for delete to authenticated using(user_id=(select auth.uid()));

-- One phone belongs to whoever is signed in on it now.
create or replace function public.save_push_subscription(p_endpoint text,p_p256dh text,p_auth text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_active_user() then raise exception 'login required'; end if;
 insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values(auth.uid(),p_endpoint,p_p256dh,p_auth)
  on conflict(endpoint) do update set user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,created_at=now();
 delete from public.push_subscriptions where user_id=auth.uid() and id not in (select id from public.push_subscriptions where user_id=auth.uid() order by created_at desc limit 5);
end $$;
revoke all on function public.save_push_subscription(text,text,text) from public,anon;
grant execute on function public.save_push_subscription(text,text,text) to authenticated;

-- The key pair is made by the edge function on its first use and kept here; only the service may read it.
create table if not exists private.push_config(
 id smallint primary key default 1 check(id=1),
 public_key text,
 private_jwk jsonb,
 hook_secret text not null default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 function_url text not null
);
insert into private.push_config(function_url) values('https://nbktyynshqldyerqtjrd.supabase.co/functions/v1/push') on conflict(id) do nothing;
revoke all on private.push_config from public,anon,authenticated;

create or replace function public.push_config() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('public_key',public_key,'private_jwk',private_jwk,'hook_secret',hook_secret) from private.push_config where id=1
$$;
revoke all on function public.push_config() from public,anon,authenticated;
grant execute on function public.push_config() to service_role;

-- The first pair saved wins, so two requests at the same moment end up with the same key.
create or replace function public.push_config_keys(p_public text,p_private jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 update private.push_config set public_key=p_public,private_jwk=p_private where id=1 and public_key is null;
 return public.push_config();
end $$;
revoke all on function public.push_config_keys(text,jsonb) from public,anon,authenticated;
grant execute on function public.push_config_keys(text,jsonb) to service_role;

create or replace function private.push_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare v_url text; v_secret text;
begin
 if new.read_at is not null or new.event_kind in ('like','favorite','professional_login') then return new; end if;
 if not exists(select 1 from public.push_subscriptions where user_id=new.recipient_id) then return new; end if;
 select function_url,hook_secret into v_url,v_secret from private.push_config where id=1;
 begin
  execute 'select net.http_post(url:=$1,body:=$2,headers:=$3,timeout_milliseconds:=8000)'
   using v_url,jsonb_build_object('id',new.id),jsonb_build_object('Content-Type','application/json','x-push-secret',v_secret);
 exception when others then null; -- A phone notification must never stop an order or a message.
 end;
 return new;
end $$;
drop trigger if exists push_notice on public.account_notifications;
create trigger push_notice after insert or update of created_at on public.account_notifications for each row execute function private.push_notice();

commit;
