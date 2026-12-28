-- A customer can report a store's product, as they already can a used listing or a conversation. The same limits stay:
-- signed-in accounts only, one open report per person for each product (a second one updates it), twenty a day.
-- The admin can hide a reported product; hiding is the same switch as in the admin's product page and can be undone there.
-- Only adds to what is there: no row changes. Both functions are the ones in use today with the new kind added.
begin;
alter table public.content_reports drop constraint content_reports_kind_check;
alter table public.content_reports add constraint content_reports_kind_check check(kind in ('used','chat','product'));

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
 elsif p_kind='product' then
  -- Only what a customer can see now, and never one's own store.
  select s.owner_id,p.name,jsonb_build_object('title',p.name,'description',left(p.description,600),'price',p.price,'image',p.image_path,'store',s.name,'code',p.code)
   into v_reported,v_title,v_evidence from public.products p join public.stores s on s.id=p.store_id
   where p.id=p_ref and p.active and not p.blocked and p.review_status='approved' and s.approved and not s.removed;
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
   values(v_admin,'report:'||v_id,'content_report','بلاغ جديد من مستخدم',case p_kind when 'used' then 'عن الإعلان: '||left(v_title,80) when 'product' then 'عن المنتج: '||left(v_title,80) else 'عن محادثة داخل التطبيق' end)
   on conflict(recipient_id,event_key) do nothing;
 end loop;
 return 'sent';
end $$;
revoke all on function public.report_content(text,text,uuid,uuid,text,text) from public,anon;
grant execute on function public.report_content(text,text,uuid,uuid,text,text) to authenticated;

create or replace function public.admin_close_report(p_id uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
declare r public.content_reports;
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 select * into r from public.content_reports where id=p_id and status='open' for update;
 if not found then raise exception 'report closed'; end if;
 if p_action='remove_listing' and r.kind='used' then
  update public.used_listings set status='removed' where id=r.ref_id;
 elsif p_action='remove_listing' and r.kind='product' then
  update public.products set blocked=true where id=r.ref_id;
 elsif p_action='disable_account' and r.reported_id is not null then
  perform public.admin_set_account_disabled(r.reported_id,true);
  update public.used_listings set status='removed' where owner_id=r.reported_id and status in ('active','pending');
 elsif p_action not in ('dismiss','resolve') then raise exception 'invalid action'; end if;
 update public.content_reports set status=case when p_action='dismiss' then 'dismissed' else 'resolved' end,closed_at=now(),closed_by=auth.uid() where id=p_id;
 update public.account_notifications set read_at=now() where event_key='report:'||p_id and read_at is null;
end $$;
revoke all on function public.admin_close_report(uuid,text) from public,anon;
grant execute on function public.admin_close_report(uuid,text) to authenticated;
commit;
