-- Reports and blocks: anyone signed in can report a used listing or a conversation, and can block the
-- other person in a conversation. Reports reach the admins; blocks stop messages both ways.
begin;

create table if not exists public.content_reports(
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid references public.profiles(id) on delete set null,
 reported_id uuid references public.profiles(id) on delete set null,
 kind text not null check(kind in ('used','chat')),
 chat_kind text check(chat_kind in ('used','order','store','driver')),
 ref_id uuid not null,
 buyer_id uuid,
 reason text not null check(reason in ('fraud','banned','abuse','spam','wrong','other')),
 note text not null default '' check(char_length(note)<=500),
 -- What was reported, kept as it was on that day: the listing, or the last messages of the conversation.
 evidence jsonb not null default '{}'::jsonb check(pg_column_size(evidence)<20000),
 status text not null default 'open' check(status in ('open','resolved','dismissed')),
 created_at timestamptz not null default now(),
 closed_at timestamptz,
 closed_by uuid references public.profiles(id) on delete set null
);
create unique index if not exists content_reports_one_open on public.content_reports(reporter_id,kind,ref_id,coalesce(buyer_id,'00000000-0000-0000-0000-000000000000'::uuid)) where status='open';
create index if not exists content_reports_open_idx on public.content_reports(status,created_at desc);
alter table public.content_reports enable row level security;
revoke all on public.content_reports from public,anon,authenticated;
grant select on public.content_reports to authenticated;
drop policy if exists content_reports_admin_read on public.content_reports;
create policy content_reports_admin_read on public.content_reports for select to authenticated
 using((select public.is_admin()) and (select public.is_active_user()));

create table if not exists public.user_blocks(
 blocker_id uuid not null references public.profiles(id) on delete cascade,
 blocked_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),
 check(blocker_id<>blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks(blocked_id);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from public,anon,authenticated;
grant select,delete on public.user_blocks to authenticated;
drop policy if exists user_blocks_own_read on public.user_blocks;
create policy user_blocks_own_read on public.user_blocks for select to authenticated using(blocker_id=(select auth.uid()));
drop policy if exists user_blocks_own_delete on public.user_blocks;
create policy user_blocks_own_delete on public.user_blocks for delete to authenticated using(blocker_id=(select auth.uid()));

-- The other person in a two-person conversation (null when the caller is not part of it).
create or replace function private.chat_other(p_kind text,p_ref uuid,p_buyer uuid) returns uuid
language sql stable security definer set search_path='' as $$
 select case when auth.uid()=any(m) and cardinality(m)=2 then (select x from unnest(m) x where x<>auth.uid() limit 1) end
 from (select private.chat_members(p_kind,p_ref,p_buyer) m) s
$$;
revoke all on function private.chat_other(text,uuid,uuid) from public,anon,authenticated;

-- An order being delivered keeps its conversation open: the customer, the store and the driver still need each other.
create or replace function private.chat_blocked(p_kind text,p_ref uuid,p_buyer uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select case when p_kind in ('store','driver') and exists(select 1 from public.orders where id=p_ref and status in ('new','accepted','delivery')) then false
  else exists(select 1 from public.user_blocks b,(select private.chat_other(p_kind,p_ref,p_buyer) id) o
   where (b.blocker_id=auth.uid() and b.blocked_id=o.id) or (b.blocker_id=o.id and b.blocked_id=auth.uid())) end
$$;
revoke all on function private.chat_blocked(text,uuid,uuid) from public,anon,authenticated;

create or replace function public.set_chat_block(p_kind text,p_ref uuid,p_buyer uuid,p_on boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_other uuid;
begin
 if v_user is null or not public.is_active_user() then raise exception 'login required'; end if;
 v_other:=private.chat_other(p_kind,p_ref,p_buyer);
 if v_other is null then raise exception 'not allowed'; end if;
 if p_on then insert into public.user_blocks(blocker_id,blocked_id) values(v_user,v_other) on conflict do nothing;
 else delete from public.user_blocks where blocker_id=v_user and blocked_id=v_other; end if;
 return p_on;
end $$;
revoke all on function public.set_chat_block(text,uuid,uuid,boolean) from public,anon;
grant execute on function public.set_chat_block(text,uuid,uuid,boolean) to authenticated;

-- Did I block the other person, and does an order in progress keep the conversation open?
create or replace function public.chat_block_state(p_kind text,p_ref uuid,p_buyer uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('mine',exists(select 1 from public.user_blocks where blocker_id=auth.uid() and blocked_id=private.chat_other(p_kind,p_ref,p_buyer)),
  'closed',private.chat_blocked(p_kind,p_ref,p_buyer),'can_block',private.chat_other(p_kind,p_ref,p_buyer) is not null)
$$;
revoke all on function public.chat_block_state(text,uuid,uuid) from public,anon;
grant execute on function public.chat_block_state(text,uuid,uuid) to authenticated;

create or replace function public.report_content(p_kind text,p_chat_kind text,p_ref uuid,p_buyer uuid,p_reason text,p_note text) returns text
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_reported uuid; v_evidence jsonb:='{}'; v_title text; v_id uuid; v_admin uuid; v_note text:=left(btrim(coalesce(p_note,'')),500);
begin
 if v_user is null or not public.is_active_user() then raise exception 'login required'; end if;
 if p_reason is null or p_reason not in ('fraud','banned','abuse','spam','wrong','other') then raise exception 'invalid reason'; end if;
 if (select count(*) from public.content_reports where reporter_id=v_user and created_at>now()-interval '1 day')>=20 then raise exception 'too many reports'; end if;
 if p_kind='used' then
  select l.owner_id,l.title,jsonb_build_object('title',l.title,'description',left(l.description,600),'price',l.price,'image',l.image_path)
   into v_reported,v_title,v_evidence from public.used_listings l where l.id=p_ref and l.status in ('active','sold');
  if v_reported is null or v_reported=v_user then raise exception 'not allowed'; end if;
 elsif p_kind='chat' then
  v_reported:=private.chat_other(p_chat_kind,p_ref,p_buyer);
  if v_reported is null then raise exception 'not allowed'; end if;
  select jsonb_build_object('messages',coalesce(jsonb_agg(jsonb_build_object('mine',m.sender_id=v_user,'body',left(m.body,300),'at',m.created_at) order by m.created_at),'[]')) into v_evidence
   from (select * from public.chat_messages where kind=p_chat_kind and ref_id=p_ref and buyer_id=p_buyer order by created_at desc limit 10) m;
  v_title:='محادثة';
 else raise exception 'invalid kind'; end if;
 select id into v_id from public.content_reports where reporter_id=v_user and kind=p_kind and ref_id=p_ref and buyer_id is not distinct from (case when p_kind='chat' then p_buyer end) and status='open';
 if v_id is not null then
  update public.content_reports set reason=p_reason,note=v_note,evidence=v_evidence where id=v_id;
  return 'updated';
 end if;
 insert into public.content_reports(reporter_id,reported_id,kind,chat_kind,ref_id,buyer_id,reason,note,evidence)
  values(v_user,v_reported,p_kind,case when p_kind='chat' then p_chat_kind end,p_ref,case when p_kind='chat' then p_buyer end,p_reason,v_note,v_evidence) returning id into v_id;
 for v_admin in select id from public.profiles where role='admin' and not disabled loop
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body)
   values(v_admin,'report:'||v_id,'content_report','بلاغ جديد من مستخدم',case when p_kind='used' then 'عن الإعلان: '||left(v_title,80) else 'عن محادثة داخل التطبيق' end)
   on conflict(recipient_id,event_key) do nothing;
 end loop;
 return 'sent';
end $$;
revoke all on function public.report_content(text,text,uuid,uuid,text,text) from public,anon;
grant execute on function public.report_content(text,text,uuid,uuid,text,text) to authenticated;

create or replace function public.admin_reports() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 return coalesce((select jsonb_agg(r order by r.created_at desc) from (
  select c.id,c.kind,c.chat_kind,c.ref_id,c.buyer_id,c.reason,c.note,c.evidence,c.status,c.created_at,c.reported_id,
   rp.full_name reporter_name,rp.phone reporter_phone,rd.full_name reported_name,rd.phone reported_phone,rd.disabled reported_disabled,rd.role reported_role,
   (select count(*) from public.content_reports x where x.reported_id=c.reported_id) reported_total
  from public.content_reports c left join public.profiles rp on rp.id=c.reporter_id left join public.profiles rd on rd.id=c.reported_id
  where c.status='open' order by c.created_at desc limit 100) r),'[]'::jsonb);
end $$;
revoke all on function public.admin_reports() from public,anon;
grant execute on function public.admin_reports() to authenticated;

create or replace function public.admin_close_report(p_id uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.content_reports;
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 select * into r from public.content_reports where id=p_id and status='open' for update;
 if not found then raise exception 'report closed'; end if;
 if p_action='remove_listing' and r.kind='used' then
  update public.used_listings set status='removed' where id=r.ref_id;
 elsif p_action='disable_account' and r.reported_id is not null then
  perform public.admin_set_account_disabled(r.reported_id,true);
  update public.used_listings set status='removed' where owner_id=r.reported_id and status in ('active','pending');
 elsif p_action not in ('dismiss','resolve') then raise exception 'invalid action'; end if;
 update public.content_reports set status=case when p_action='dismiss' then 'dismissed' else 'resolved' end,closed_at=now(),closed_by=auth.uid() where id=p_id;
 update public.account_notifications set read_at=now() where event_key='report:'||p_id and read_at is null;
end $$;
revoke all on function public.admin_close_report(uuid,text) from public,anon;
grant execute on function public.admin_close_report(uuid,text) to authenticated;

-- The same message function as before, with one new line: a block stops the message.
create or replace function public.send_chat_message(p_kind text,p_ref uuid,p_buyer uuid,p_body text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); v_members uuid[]; v_id uuid; v_name text; v_title text; v_body text:=btrim(coalesce(p_body,'')); r uuid;
begin
 if v_user is null or not public.is_active_user() then raise exception 'login required'; end if;
 if p_kind not in ('used','order','store','driver') or char_length(v_body) not between 1 and 1000 then raise exception 'invalid message'; end if;
 v_members:=private.chat_members(p_kind,p_ref,p_buyer);
 if v_members is null or not v_user=any(v_members) then raise exception 'not allowed'; end if;
 if private.chat_blocked(p_kind,p_ref,p_buyer) then raise exception 'conversation closed'; end if;
 if p_kind='used' then
  -- Only the interested buyer opens a used-item thread, and only while the item is on sale.
  if not exists(select 1 from public.chat_messages where kind='used' and ref_id=p_ref and buyer_id=p_buyer) then
   if v_user<>p_buyer then raise exception 'not allowed'; end if;
   if not exists(select 1 from public.used_listings where id=p_ref and status='active' and expires_at>now()) then raise exception 'item unavailable'; end if;
  end if;
 end if;
 if (select count(*) from public.chat_messages where sender_id=v_user and created_at>now()-interval '1 minute')>=20 then raise exception 'too many messages'; end if;
 insert into public.chat_messages(kind,ref_id,buyer_id,sender_id,body) values(p_kind,p_ref,p_buyer,v_user,v_body) returning id into v_id;
 select nullif(btrim(full_name),'') into v_name from public.profiles where id=v_user;
 v_title:=case when p_kind='used' then 'رسالة عن «'||coalesce((select title from public.used_listings where id=p_ref),'غرض')||'»'
  when p_kind='driver' then 'رسالة التوصيل · الطلب #'||upper(right(p_ref::text,6))
  when p_kind='store' then 'رسالة المتجر · الطلب #'||upper(right(p_ref::text,6))
  else 'رسالة عن الطلب #'||upper(right(p_ref::text,6)) end;
 foreach r in array v_members loop
  if r<>v_user then
   insert into public.account_notifications(recipient_id,event_key,event_kind,title,body)
    values(r,'chat:'||p_kind||':'||p_ref||':'||p_buyer,'message',v_title,coalesce(v_name||': ','')||left(v_body,120))
    on conflict(recipient_id,event_key) do update set title=excluded.title,body=excluded.body,read_at=null,created_at=now();
  end if;
 end loop;
 return v_id;
end $$;
revoke all on function public.send_chat_message(text,uuid,uuid,text) from public,anon;
grant execute on function public.send_chat_message(text,uuid,uuid,text) to authenticated;

commit;
