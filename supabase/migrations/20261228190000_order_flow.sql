-- The order goes straight from the customer to the drivers (owner's decision, 28 Dec 2026).
-- Before: an order waited for the store's approval as well as a driver's. Now the first driver who takes it starts it,
-- the store and the customer learn at once who is coming, one press by the driver says "collected and on the way",
-- and the driver's "delivered" ends it. The store can still say "not available" until the driver has collected the goods.

alter table public.delivery_tracking add column if not exists received_at timestamptz;
comment on column public.delivery_tracking.received_at is 'The customer pressed "received". Optional: only the driver''s "delivered" ends an order.';
insert into public.delivery_config(key,value) values('PICKUP_MIN',10) on conflict(key) do nothing;

-- A notice reaches an open app the moment it is written, not at the next look. Everyone still sees only their own (row rules).
do $$begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='account_notifications') then
  alter publication supabase_realtime add table public.account_notifications;
 end if;
end$$;

-- Taking an order is the approval. The row lock lets one driver through; the next one finds it taken.
create or replace function private.claim_delivery_existing(p_order uuid) returns void language plpgsql security definer set search_path='' as $$
declare v public.orders%rowtype;
begin
 if not exists(select 1 from public.delivery_workers w join public.profiles p on p.id=w.user_id where w.user_id=(select auth.uid()) and w.approved and w.amount_due<w.debt_limit and not p.disabled) then
  raise exception 'driver unavailable or debt limit reached';
 end if;
 select * into v from public.orders where id=p_order for update;
 if not found or v.status not in ('new','accepted') or v.driver_id is not null then raise exception 'order no longer available';end if;
 update public.orders set driver_id=(select auth.uid()),status='accepted' where id=p_order;
end $$;

-- A driver may skip an order that nobody has taken yet, whether or not the store has touched it.
create or replace function public.decline_delivery(p_order uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.delivery_workers where user_id=(select auth.uid())) then raise exception 'driver required';end if;
 if not exists(select 1 from public.orders where id=p_order and status in ('new','accepted') and driver_id is null) then raise exception 'order not available';end if;
 insert into public.delivery_declines(driver_id,order_id) values((select auth.uid()),p_order) on conflict do nothing;
end $$;

create or replace function private.track_delivery_order() returns trigger language plpgsql security definer set search_path='' as $$
declare v_stage text; t public.delivery_tracking%rowtype; n integer; taken boolean;
begin
 if tg_op='INSERT' then
  insert into public.delivery_tracking(order_id,last_status_at,prep_time_snapshot) values(new.id,new.created_at,(select prep_time_min from public.stores where id=new.store_id));
  perform private.record_delivery_event(new.id,'stage','NEW');return new;
 end if;
 insert into public.delivery_tracking(order_id,last_status_at,prep_time_snapshot) values(new.id,now(),(select prep_time_min from public.stores where id=new.store_id)) on conflict do nothing;
 select * into t from public.delivery_tracking where order_id=new.id for update;
 taken:=new.driver_id is distinct from old.driver_id and new.driver_id is not null;
 if taken then
  perform pg_advisory_xact_lock(hashtextextended(new.driver_id::text,0));
  select coalesce(max(queue_rank),0)+1 into n from public.delivery_tracking x join public.orders o on o.id=x.order_id where o.driver_id=new.driver_id and o.status not in ('delivered','cancelled');
  update public.delivery_tracking set driver_accepted_at=now(),accepted_driver_id=new.driver_id,queue_rank=n,stage='DRIVER_ACCEPTED',last_status_at=now(),updated_at=now() where order_id=new.id;
  perform private.record_delivery_event(new.id,'stage','DRIVER_ACCEPTED');
 end if;
 -- "accepted" that comes with the driver is the driver's step, already written above; it is not the store's.
 if new.status is distinct from old.status and not (taken and new.status='accepted') then
  v_stage:=case new.status when 'new' then 'NEW' when 'accepted' then 'STORE_ACCEPTED' when 'delivery' then 'ON_THE_WAY' when 'delivered' then 'DELIVERED' when 'cancelled' then 'CANCELLED' end;
  update public.delivery_tracking set stage=v_stage,store_accepted_at=case when new.status='accepted' then now() else store_accepted_at end,
   picked_up_at=case when new.status='delivery' then coalesce(picked_up_at,now()) else picked_up_at end,
   on_the_way_at=case when new.status='delivery' then now() else on_the_way_at end,delivered_at=case when new.status='delivered' then now() else delivered_at end,cancelled_at=case when new.status='cancelled' then now() else cancelled_at end,last_status_at=now(),updated_at=now() where order_id=new.id;
  perform private.record_delivery_event(new.id,'stage',v_stage);
  if new.status='cancelled' then
   if t.accepted_driver_id is not null then
    insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id) values(t.accepted_driver_id,'order:status:'||new.id||':cancelled','status','أُلغي الطلب',
     case when auth.uid()=new.buyer_id then 'تم إلغاء الطلب من الزبون بعد بلاغ التأخر.' when public.owns_store(new.store_id) then 'المتجر أبلغ أن المنتج غير متوفر. لا تذهب لاستلامه.' else 'ألغت الإدارة هذا الطلب.' end,new.id) on conflict do nothing;
   end if;
   perform private.record_delivery_event(new.id,'cancel',v_stage,jsonb_build_object('after_driver',t.driver_accepted_at is not null,'timeline',to_jsonb(t),'batch',new.delivery_batch_id));
   -- The repeat warning is about customers who cancel on drivers, not about a store that ran out.
   if auth.uid()=new.buyer_id then
    select count(*) into n from public.delivery_events e where e.kind='cancel' and e.actor_id=new.buyer_id and e.buyer_id=new.buyer_id and e.driver_id=t.accepted_driver_id and e.store_id=new.store_id and e.details->>'after_driver'='true' and e.created_at>=now()-interval '30 days';
    if n>=3 then
     insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
     select id,'delivery:repeat:'||new.buyer_id||':'||t.accepted_driver_id||':'||new.store_id||':'||to_char(now(),'YYYY-MM-DD'),'warning','تكرار الإلغاء بعد قبول السائق','تكرر الإلغاء بين نفس الزبون والسائق والمتجر '||n||' مرات خلال 30 يومًا. للمراجعة اليدوية فقط.',new.id from public.profiles where role='admin' and not disabled on conflict do nothing;
    end if;
   end if;
  end if;
 end if;return new;
end $$;

create or replace function private.notify_order_activity() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; summary text; label text; driver text; taken boolean;
begin
 select s.owner_id into owner_id from public.stores s where s.id=new.store_id;
 select coalesce(string_agg(i.product_name||' × '||i.quantity,'، ' order by i.id),'طلب #'||right(new.id::text,6)) into summary from public.order_items i where i.order_id=new.id;
 if tg_op='INSERT' then
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
  select r,'order:new:'||new.id,'order','طلب جديد من زبون',summary,new.id
  from (select owner_id r union select p.id from public.profiles p where p.role='admin' and not p.disabled) recipients where r is not null on conflict do nothing;
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
  select w.user_id,'order:offer:'||new.id,'delivery_offer','طلب جديد متاح للتوصيل',summary,new.id
  from public.delivery_workers w join public.profiles p on p.id=w.user_id
  where w.approved and w.amount_due<w.debt_limit and not p.disabled on conflict do nothing;
  return new;
 end if;
 taken:=new.driver_id is distinct from old.driver_id and new.driver_id is not null;
 if taken then
  select coalesce(nullif(btrim(d.full_name),''),nullif(btrim(p.full_name),''),'سائق التوصيل') into driver from public.profiles p left join public.driver_profiles d on d.user_id=p.id where p.id=new.driver_id;
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
  select r,'order:assigned:'||new.id||':'||new.driver_id,'assigned',
   case when r=new.driver_id then 'أخذت الطلب' when r=new.buyer_id then 'تم قبول طلبك' when r=owner_id then 'المندوب '||driver||' قادم إليك' else 'المندوب '||driver||' أخذ الطلب' end,
   case when r=new.buyer_id and r<>new.driver_id then 'المندوب '||driver||' يستلمه من المتجر: ' when r=owner_id and r<>new.driver_id then 'جهّز له: ' else '' end||summary,new.id
  from (select unnest(array[owner_id,new.buyer_id,new.driver_id]) r union select p.id from public.profiles p where p.role='admin' and not p.disabled) recipients where r is not null on conflict do nothing;
 end if;
 -- The offer is over: it leaves the other drivers' screens now, without a new sound on their phones.
 if taken or (new.status='cancelled' and old.status is distinct from 'cancelled' and old.driver_id is null) then
  update public.account_notifications n set read_at=coalesce(n.read_at,now()),title=case when not taken then 'أُلغي هذا الطلب' when n.recipient_id=new.driver_id then 'أخذت هذا الطلب' else 'أخذ الطلب مندوب آخر' end
  where n.order_id=new.id and n.event_kind='delivery_offer';
 end if;
 if new.status is distinct from old.status and not (taken and new.status='accepted') then
  label:=case new.status when 'accepted' then 'المتجر يجهّز الطلب' when 'delivery' then 'استلم المندوب الطلب' when 'delivered' then 'اكتمل توصيل الطلب' when 'cancelled' then 'أُلغي الطلب' else 'تحديث الطلب' end;
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
  select r,'order:status:'||new.id||':'||new.status,'status',case when r=new.buyer_id and new.status='delivery' then 'طلبك في طريقه إليك' when r=new.buyer_id and new.status='delivered' then 'تم تسليم طلبك' else label end,summary,new.id
  from (select unnest(array[owner_id,new.buyer_id,new.driver_id]) r union select p.id from public.profiles p where p.role='admin' and not p.disabled) recipients where r is not null on conflict do nothing;
 end if;
 return new;
end $$;

-- "Not available": the store may cancel after a driver took the order, until the driver has collected it.
create or replace function public.set_order_status(p_order uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype; i record;
begin
 select * into o from public.orders where id=p_order for update;
 if not found then raise exception 'order not found'; end if;
 if auth.uid() is null or not public.is_active_user() or not (public.is_admin() or public.owns_store(o.store_id) or (o.buyer_id=auth.uid() and p_status='cancelled' and ((o.status in ('new','accepted') and o.driver_id is null) or (o.status in ('new','accepted','delivery') and exists(select 1 from public.delivery_tracking where order_id=o.id and late_reported_at is not null))))) then raise exception 'not permitted'; end if;
 if not ((o.buyer_id=auth.uid() and p_status='cancelled' and o.status in ('new','accepted','delivery') and exists(select 1 from public.delivery_tracking where order_id=o.id and late_reported_at is not null))
   or (o.status='new' and p_status in ('accepted','cancelled'))
   or (o.status='accepted' and p_status='delivery' and o.driver_id is not null and (public.owns_store(o.store_id) or public.is_admin()))
   or (o.status='accepted' and p_status='cancelled' and (o.driver_id is null or public.is_admin() or (public.owns_store(o.store_id) and not exists(select 1 from public.delivery_tracking where order_id=o.id and picked_up_at is not null))))
   or (o.driver_id is null and o.status='delivery' and p_status='cancelled')) then raise exception 'invalid transition'; end if;
 update public.orders set status=p_status,driver_id=case when p_status='cancelled' then null else driver_id end where id=p_order;
 if p_status='cancelled' then
 perform set_config('souq.inventory_reason','cancelled_order',true);perform set_config('souq.inventory_order',p_order::text,true);
 for i in select product_id,variant_id,sum(quantity)::integer qty from public.order_items where order_id=p_order and product_id is not null group by product_id,variant_id order by product_id,variant_id loop
 perform 1 from public.products where id=i.product_id for update;
 if i.variant_id is not null then update public.product_variants set stock=stock+i.qty where id=i.variant_id and product_id=i.product_id;
 elsif not exists(select 1 from public.products where id=i.product_id and has_variants) then update public.products set stock=stock+i.qty where id=i.product_id;
 else
 update public.products set legacy_stock_reserve=legacy_stock_reserve+i.qty where id=i.product_id;
 insert into public.product_stock_movements(store_id,product_id,product_name,delta,balance,reason,actor_id,order_id) select store_id,id,name,i.qty,legacy_stock_reserve,'legacy_cancel_after_conversion',auth.uid(),p_order from public.products where id=i.product_id;
 end if;
 end loop;
 end if;
end $$;

-- TAKEN: the driver's one press at the store. The order is on its way at once; with several stores on one route,
-- when the last of them has been collected. The older steps stay for apps that are still open.
create or replace function private.delivery_stage(p_order uuid,p_stage text) returns void language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype;t public.delivery_tracking%rowtype;m record;
begin
 if auth.uid() is null or not public.is_active_user() then raise exception 'active account required';end if;
 -- The whole route is locked first and in one order, so two presses on it never wait for each other.
 if p_stage='TAKEN' then perform 1 from public.orders where delivery_batch_id=(select delivery_batch_id from public.orders where id=p_order) order by id for update;end if;
 select * into o from public.orders where id=p_order for update;
 if p_stage='TAKEN' and found and o.driver_id=auth.uid() and o.status in ('delivery','delivered') then return;end if;
 if not found or o.status in ('delivered','cancelled') then raise exception 'invalid order';end if;
 select * into t from public.delivery_tracking where order_id=o.id for update;
 if p_stage='READY' then
  if not public.owns_store(o.store_id) or o.status<>'accepted' then raise exception 'store acceptance required';end if;
  if t.ready_at is not null then return;end if;
  update public.delivery_tracking set ready_at=now(),stage=case when picked_up_at is null then p_stage else stage end,last_status_at=now(),updated_at=now() where order_id=o.id;
  if o.driver_id is not null and t.picked_up_at is null then
   insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id) values(o.driver_id,'order:ready:'||o.id,'status','الطلب جاهز للاستلام','جهّزه المتجر وينتظرك.',o.id) on conflict do nothing;
  end if;
 elsif p_stage='TAKEN' then
  perform private.delivery_stage(o.id,'PICKED_UP');
  if not exists(select 1 from public.orders a join public.delivery_tracking x on x.order_id=a.id where a.delivery_batch_id=o.delivery_batch_id and a.driver_id=auth.uid() and a.status='accepted' and x.picked_up_at is null) then
   for m in select a.id from public.orders a where (a.id=o.id or a.delivery_batch_id=o.delivery_batch_id) and a.driver_id=auth.uid() and a.status='accepted' order by a.id loop
    perform private.delivery_stage(m.id,'ON_THE_WAY');
   end loop;
  end if;
  return;
 elsif p_stage in ('PICKED_UP','ON_THE_WAY') then
  if o.driver_id is distinct from auth.uid() or not exists(select 1 from public.delivery_workers where user_id=auth.uid() and approved) or o.status not in ('accepted','delivery') then raise exception 'assigned driver required';end if;
  if p_stage='PICKED_UP' then
   if t.picked_up_at is not null then return;end if;
   update public.delivery_tracking set picked_up_at=now(),stage=p_stage,last_status_at=now(),updated_at=now() where order_id=o.id;
  else
   if t.on_the_way_at is not null then return;end if;
   perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
   update public.delivery_tracking x set queue_rank=queue_rank+1,updated_at=now() from public.orders a where a.id=x.order_id and a.driver_id=auth.uid() and a.status not in ('delivered','cancelled') and a.id<>o.id;
   update public.delivery_tracking set queue_rank=1 where order_id=o.id;
   -- Preserve existing delivery_step transition and finance behavior.
   update public.delivery_tracking set started_at=now(),picked_up_at=coalesce(picked_up_at,now()),updated_at=now() where order_id=o.id;
   perform public.delivery_step(o.id,'delivery');
  end if;
 else raise exception 'invalid stage';end if;
 perform private.record_delivery_event(o.id,'stage',p_stage,private.delivery_assessment(o.id));
end $$;

-- "Received" is the customer's own word and never required: it tells the driver, and stays on record. It ends nothing.
create or replace function private.customer_delivery_action(p_order uuid,p_action text) returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype;t public.delivery_tracking%rowtype; report jsonb; contact text;
begin
 if auth.uid() is null or not public.is_active_user() then raise exception 'active account required';end if;
 select * into o from public.orders where id=p_order for update;
 if p_action='received' then
  if not found or o.buyer_id<>auth.uid() or o.driver_id is null or o.status not in ('delivery','delivered') then raise exception 'not permitted';end if;
  update public.delivery_tracking set received_at=now(),updated_at=now() where order_id=o.id and received_at is null;
  if found then
   perform private.record_delivery_event(o.id,'received');
   if o.status='delivery' then
    insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id) values(o.driver_id,'order:received:'||o.id,'status','الزبون استلم الطلب','اضغط «تم تسليم الطلب» لإنهائه.',o.id) on conflict do nothing;
   end if;
  end if;
  return jsonb_build_object('received',true);
 end if;
 if not found or o.buyer_id<>auth.uid() or o.driver_id is null or o.status in ('cancelled','delivered') then raise exception 'not permitted';end if;
 if p_action='help' then
  perform private.record_delivery_event(o.id,'help',null,private.delivery_assessment(o.id));
  select coalesce(d.phone,p.phone) into contact from public.profiles p left join public.driver_profiles d on d.user_id=p.id where p.id=o.driver_id;
  return jsonb_build_object('phone',contact);
 elsif p_action='late' then
  if not private.delivery_is_stalled(o.id) then raise exception 'لم تتحقق مدة التأخر بعد';end if;
  select * into t from public.delivery_tracking where order_id=o.id for update;
  if t.late_reported_at is null then
   report:=private.delivery_assessment(o.id);update public.delivery_tracking set late_reported_at=now(),updated_at=now() where order_id=o.id;
   perform private.record_delivery_event(o.id,'late',null,report);
   insert into public.account_notifications(recipient_id,event_key,event_kind,title,body,order_id)
   select id,'delivery:late:'||o.id,'warning','بلاغ تأخر طلب','طلب #'||right(o.id::text,6)||' · ترتيب الطلب: '||coalesce(report->>'queue_rank','غير مسجل')||' · الطلبات النشطة: '||coalesce(report->>'active_orders','0')||' · '||(report->>'inference')||' · سجل المراحل: '||coalesce((report->'timeline')::text,'{}'),o.id from public.profiles where role='admin' and not disabled on conflict do nothing;
  end if;return jsonb_build_object('cancel_allowed',true);
 end if;raise exception 'invalid action';
end $$;

-- Without a store approval the preparation time counts from the driver's acceptance.
create or replace function private.delivery_assessment(p_order uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('timeline',to_jsonb(t),'queue_rank',t.queue_rank,'active_orders',(select count(*) from public.orders a where a.driver_id=o.driver_id and a.status not in ('delivered','cancelled')),'expected_min',b.quote->'expected_min','stalled',private.delivery_is_stalled(o.id),
 'inference',case when s.started is null then 'لم يأخذ الطلب مندوب بعد' when t.ready_at is null and t.picked_up_at is null and now()>s.started+make_interval(mins=>t.prep_time_snapshot) then 'تأخر تجهيز المتجر (استنتاج معلوماتي)' when t.ready_at>s.started+make_interval(mins=>t.prep_time_snapshot) then 'تجاوز المتجر وقت التجهيز (استنتاج معلوماتي)' when coalesce(t.ready_at,t.picked_up_at) is not null and coalesce(t.delivered_at,now())>coalesce(t.ready_at,t.picked_up_at)+make_interval(secs=>coalesce((b.quote->>'expected_min')::double precision,120)*60) then 'تأخر لدى السائق بعد التجهيز (استنتاج معلوماتي)' else 'الأوقات المتاحة لا تحدد المتسبب؛ مراجعة يدوية' end)
 from public.orders o left join public.delivery_tracking t on t.order_id=o.id left join public.delivery_batches b on b.id=o.delivery_batch_id cross join lateral (select coalesce(t.store_accepted_at,t.driver_accepted_at) started) s where o.id=p_order
$$;

-- When the customer can expect the order. Until it is collected: the driver's way to the store and the store's preparation
-- (PICKUP_MIN, or the store's own time when longer), then the road (MIN_PER_KM) and a margin (BUFFER_MIN), and the roads of
-- the orders this driver delivers first. The numbers are the administration's, in the route settings.
create or replace function private.delivery_eta(p_order uuid) returns timestamptz language sql stable security definer set search_path='' as $$
 select case when o.driver_id is null or o.status not in ('accepted','delivery') or b.id is null then null else
  case when t.on_the_way_at is not null then t.on_the_way_at+make_interval(secs=>60*(road.own+before.mins))
   else t.driver_accepted_at+make_interval(secs=>60*((b.quote->>'expected_min')::double precision+greatest((c->>'PICKUP_MIN')::double precision-coalesce(t.prep_time_snapshot,0),0)+before.mins)) end end
 from public.orders o join public.delivery_tracking t on t.order_id=o.id left join public.delivery_batches b on b.id=o.delivery_batch_id
 cross join (select private.delivery_settings_json() c) cfg
 cross join lateral (select (b.quote->>'route_km')::double precision*(c->>'MIN_PER_KM')::double precision+(c->>'BUFFER_MIN')::double precision own) road
 cross join lateral (select coalesce(sum(x.mins),0) mins from (select distinct on (a.delivery_batch_id) (ab.quote->>'route_km')::double precision*(c->>'MIN_PER_KM')::double precision+(c->>'BUFFER_MIN')::double precision mins
  from public.orders a join public.delivery_tracking at on at.order_id=a.id join public.delivery_batches ab on ab.id=a.delivery_batch_id
  where a.driver_id=o.driver_id and a.status in ('accepted','delivery') and a.delivery_batch_id is distinct from o.delivery_batch_id and at.queue_rank<t.queue_rank) x) before
 where o.id=p_order
$$;
revoke all on function private.delivery_eta(uuid) from public,anon,authenticated;

-- One picture per line of an order: the chosen kind's own picture, or the product's.
create or replace function private.order_lines(p_order uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(i)||jsonb_build_object('image_path',coalesce(nullif(i.variant_snapshot->>'image_path',''),v.image_path,p.image_path)) order by i.id),'[]'::jsonb)
 from public.order_items i left join public.products p on p.id=i.product_id left join public.product_variants v on v.id=i.variant_id where i.order_id=p_order
$$;
revoke all on function private.order_lines(uuid) from public,anon,authenticated;

create or replace function private.participant_orders(p_buyer uuid default null,p_store uuid default null,p_driver uuid default null,p_order uuid default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_active_user() then return '[]';end if;
 return coalesce((select jsonb_agg((to_jsonb(o)-'customer_phone'-'note'-'address')||jsonb_build_object(
 'customer_phone',case when public.is_admin() or o.buyer_id=auth.uid() or o.driver_id=auth.uid() or (o.driver_id is not null and public.owns_store(o.store_id)) then o.customer_phone else null end,
 'address',case when public.is_admin() or o.buyer_id=auth.uid() or o.driver_id=auth.uid() or (o.driver_id is not null and public.owns_store(o.store_id)) then o.address else regexp_replace(o.address,'[0-9٠-٩۰-۹]([[:space:]()+.−-]*[0-9٠-٩۰-۹]){6,}','[رقم مخفي]','g') end,
 'note',case when public.is_admin() or o.buyer_id=auth.uid() or o.driver_id=auth.uid() or (o.driver_id is not null and public.owns_store(o.store_id)) then o.note else regexp_replace(o.note,'[0-9٠-٩۰-۹]([[:space:]()+.−-]*[0-9٠-٩۰-۹]){6,}','[رقم مخفي]','g') end,
 'order_items',private.order_lines(o.id),
 'order_customer_actions',(select to_jsonb(a) from public.order_customer_actions a where a.order_id=o.id),
 'tracking',to_jsonb(t)-'prep_time_snapshot', 'can_report_late',private.delivery_is_stalled(o.id),
 'eta_at',private.delivery_eta(o.id),
 'driver_name',(select coalesce(nullif(btrim(d.full_name),''),p.full_name) from public.profiles p left join public.driver_profiles d on d.user_id=p.id where p.id=o.driver_id),
 'driver_vehicle',(select d.vehicle from public.driver_profiles d where d.user_id=o.driver_id),
 'route_km',b.quote->'route_km','route',b.quote->'route','customer_lat',b.latitude,'customer_lng',b.longitude,
 'internal',case when public.is_admin() then private.delivery_assessment(o.id) else null end) order by o.created_at desc)
 from public.orders o left join public.delivery_tracking t on t.order_id=o.id left join public.delivery_batches b on b.id=o.delivery_batch_id
 where (public.is_admin() or o.buyer_id=auth.uid() or public.owns_store(o.store_id) or o.driver_id=auth.uid())
 and (p_buyer is null or o.buyer_id=p_buyer) and (p_store is null or o.store_id=p_store) and (p_driver is null or o.driver_id=p_driver) and (p_order is null or o.id=p_order)),'[]');
end $$;

-- What a driver sees before taking an order: the goods with their picture, every store on the route, the way and the fee.
create or replace function private.delivery_offer_details() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.is_active_user() then return '[]';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('order_id',d.order_id,'store_name',d.store_name,'created_at',d.created_at,
 'address',regexp_replace(o.address,'[0-9٠-٩۰-۹]([[:space:]()+.−-]*[0-9٠-٩۰-۹]){6,}','[رقم مخفي]','g'),'latitude',b.latitude,'longitude',b.longitude,'route_km',b.quote->'route_km',
 'delivery_fee',case when o.delivery_batch_id is null then d.delivery_fee else (select sum(a.delivery_fee) from public.orders a where a.delivery_batch_id=o.delivery_batch_id and a.status<>'cancelled') end,'batch_id',o.delivery_batch_id,
 'stores',(select jsonb_agg(distinct s.name) from public.orders a join public.stores s on s.id=a.store_id where a.id=o.id or (a.delivery_batch_id=o.delivery_batch_id and a.status<>'cancelled')),
 'items',(select jsonb_agg(jsonb_build_object('name',l->>'product_name','quantity',(l->>'quantity')::integer,'image_path',l->>'image_path')) from public.orders a cross join lateral jsonb_array_elements(private.order_lines(a.id)) l where a.id=o.id or (a.delivery_batch_id=o.delivery_batch_id and a.status<>'cancelled'))))
 from public.available_delivery_orders() d join public.orders o on o.id=d.order_id left join public.delivery_batches b on b.id=o.delivery_batch_id),'[]');
end $$;

-- Orders that a driver had already taken and that were still waiting for the store go on without it.
update public.orders set status='accepted' where status='new' and driver_id is not null;
update public.delivery_tracking t set stage='DRIVER_ACCEPTED' from public.orders o where o.id=t.order_id and o.status='accepted' and o.driver_id is not null and t.stage='STORE_ACCEPTED';
