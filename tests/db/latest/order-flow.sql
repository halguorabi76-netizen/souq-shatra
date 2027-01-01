-- The order's way from the customer to the driver to delivery, tried with invented people. Everything is rolled back.
\set ON_ERROR_STOP 1
begin;
do $$
declare s uuid:=gen_random_uuid(); s2 uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); d2 uuid:=gen_random_uuid(); a uuid:=gen_random_uuid();
 m uuid:=gen_random_uuid(); m2 uuid:=gen_random_uuid(); p uuid:=gen_random_uuid(); p2 uuid:=gen_random_uuid(); q jsonb; r jsonb; o uuid; o2 uuid; x jsonb; ids jsonb; refused boolean;
begin
 insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at,raw_app_meta_data) select u,'of-'||u||'@example.invalid',jsonb_build_object('full_name',n),now(),'{"provider":"google"}' from (values(s,'بائع'),(s2,'بائع ثان'),(b,'زبون'),(d,'علي كاظم'),(d2,'حسن'),(a,'مدير')) v(u,n);
 insert into public.profiles(id,full_name) select u,n from (values(s,'بائع'),(s2,'بائع ثان'),(b,'زبون'),(d,'علي كاظم'),(d2,'حسن'),(a,'مدير')) v(u,n) on conflict(id) do update set full_name=excluded.full_name;
 update public.profiles set role='admin' where id=a; update public.profiles set role='driver' where id in(d,d2); update public.profiles set role='seller' where id in(s,s2);
 update public.profiles set phone='0781'||left(translate(id::text,'abcdef-','1234567'),7) where id in (s,s2,b,d,d2,a);
 insert into public.stores(id,owner_id,name,phone,address,approved,prep_time_min) values(m,s,'متجر أ','07811111111','شارع',true,null),(m2,s2,'متجر ب','07811111112','شارع',true,25);
 insert into public.store_pickups(store_id,pickup_address,latitude,longitude) values(m,'شارع',31.41,46.17),(m2,'شارع',31.42,46.18) on conflict(store_id) do update set latitude=excluded.latitude,longitude=excluded.longitude;
 insert into public.products(id,store_id,name,price,stock,image_path,review_status) values(p,m,'قميص',10000,5,m||'/shirt.jpg','approved'),(p2,m2,'حذاء',20000,5,null,'approved');
 insert into public.driver_profiles(user_id,full_name,phone,email,address,vehicle) values(d,'علي كاظم','07822222222','d@x.invalid','عنوان','دراجة'),(d2,'حسن','07822222223','d2@x.invalid','عنوان','سيارة');
 insert into public.delivery_workers(user_id,approved) values(d,true),(d2,true) on conflict(user_id) do update set approved=true;
 insert into public.delivery_settings(id,delivery_fee,platform_fee) values(true,2000,0) on conflict do nothing;

 -- one store
 perform set_config('request.jwt.claim.sub',b::text,true);
 q:=public.quote_delivery_route(array[m],31.40,46.16);
 ids:=public.place_route_order(jsonb_build_array(jsonb_build_object('store',m,'lines',jsonb_build_array(jsonb_build_object('id',p,'quantity',2)))),'زبون','07833333333','','قرب الجسر','',31.40,46.16,(q->>'delivery_fee')::integer,q->>'fingerprint',(select platform_fee from public.delivery_settings where id),gen_random_uuid());
 o:=(ids->>0)::uuid;
 assert (select stock from public.products where id=p)=3,'stock is taken once';
 assert (select count(*) from public.account_notifications where order_id=o and event_kind='delivery_offer' and recipient_id in(d,d2))=2,'both drivers are told at once';
 perform set_config('request.jwt.claim.sub',d::text,true);
 r:=public.delivery_offer_details();select v into x from jsonb_array_elements(r) v where v->>'order_id'=o::text;
 assert x is not null,'the offer is there before any store approval';
 assert x->'items'->0->>'image_path'=m||'/shirt.jpg' and (x->'items'->0->>'quantity')::int=2,'the offer shows the picture';
 assert x::text not like '%07833333333%' and x::text not like '%زبون%','the offer hides the customer';
 -- a skip works on a fresh order
 perform set_config('request.jwt.claim.sub',d2::text,true);
 perform public.decline_delivery(o);
 assert not exists(select 1 from jsonb_array_elements(public.delivery_offer_details()) v where v->>'order_id'=o::text),'a skipped order leaves the list';
 delete from public.delivery_declines where order_id=o;
 -- the first driver has it, the second does not
 perform set_config('request.jwt.claim.sub',d::text,true);
 perform public.claim_route_delivery(o);
 perform set_config('request.jwt.claim.sub',d2::text,true);
 refused:=false;begin perform public.claim_route_delivery(o);exception when others then refused:=sqlerrm='order no longer available';end;assert refused,'one winner';
 assert (select status='accepted' and driver_id=d from public.orders where id=o),'taking it is the approval';
 assert (select stage='DRIVER_ACCEPTED' and driver_accepted_at is not null and store_accepted_at is null from public.delivery_tracking where order_id=o),'the step is the driver''s';
 assert (select title='المندوب علي كاظم قادم إليك' from public.account_notifications where order_id=o and recipient_id=s and event_kind='assigned'),'the store learns who comes';
 assert (select title='تم قبول طلبك' from public.account_notifications where order_id=o and recipient_id=b and event_kind='assigned'),'the customer sees it accepted';
 assert not exists(select 1 from public.account_notifications where order_id=o and event_key like 'order:status:%:accepted'),'no second notice for the same step';
 assert (select read_at is not null and title='أخذ الطلب مندوب آخر' from public.account_notifications where order_id=o and recipient_id=d2 and event_kind='delivery_offer'),'the other driver''s offer is closed';
 -- what each side reads
 perform set_config('request.jwt.claim.sub',b::text,true);
 x:=public.participant_orders(null,null,null,o)->0;
 assert x->>'driver_name'='علي كاظم' and x->>'driver_vehicle'='دراجة' and x->'order_items'->0->>'image_path'=m||'/shirt.jpg','the customer sees the driver and the picture';
 assert (x->>'eta_at')::timestamptz between now()+interval '15 minutes' and now()+interval '40 minutes','a time to expect: '||(x->>'eta_at');
 assert x->'internal'='null'::jsonb,'the inner numbers stay inside';
 refused:=false;begin perform public.set_order_status(o,'cancelled');exception when others then refused:=true;end;assert refused,'the customer cannot cancel on a driver';
 refused:=false;begin perform public.customer_delivery_action(o,'received');exception when others then refused:=true;end;assert refused,'nothing to receive yet';
 -- the driver collects: on the way with one press, twice is harmless
 perform set_config('request.jwt.claim.sub',d2::text,true);
 refused:=false;begin perform public.delivery_stage(o,'TAKEN');exception when others then refused:=true;end;assert refused,'only its own driver collects';
 perform set_config('request.jwt.claim.sub',s::text,true);
 perform public.delivery_stage(o,'READY');
 assert exists(select 1 from public.account_notifications where order_id=o and recipient_id=d and title='الطلب جاهز للاستلام'),'the driver learns it is ready';
 perform set_config('request.jwt.claim.sub',d::text,true);
 perform public.delivery_stage(o,'TAKEN');perform public.delivery_stage(o,'TAKEN');
 assert (select o1.status='delivery' and t.stage='ON_THE_WAY' and t.picked_up_at is not null and t.on_the_way_at is not null from public.orders o1 join public.delivery_tracking t on t.order_id=o1.id where o1.id=o),'collected and on the way';
 assert (select title='طلبك في طريقه إليك' from public.account_notifications where order_id=o and recipient_id=b and event_key like '%:delivery'),'the customer is told';
 perform set_config('request.jwt.claim.sub',s::text,true);
 refused:=false;begin perform public.set_order_status(o,'cancelled');exception when others then refused:=true;end;assert refused,'the store cannot cancel what the driver holds';
 -- "received" is only the customer's word
 perform set_config('request.jwt.claim.sub',b::text,true);
 assert (public.participant_orders(null,null,null,o)->0->>'eta_at')::timestamptz<now()+interval '25 minutes','the road only';
 perform public.customer_delivery_action(o,'received');perform public.customer_delivery_action(o,'received');
 assert (select status='delivery' from public.orders where id=o),'it does not end the order';
 assert (select count(*)=1 from public.account_notifications where order_id=o and recipient_id=d and event_key='order:received:'||o),'the driver is told once';
 perform set_config('request.jwt.claim.sub',d::text,true);
 perform public.delivery_step(o,'delivered');
 assert (select status='delivered' from public.orders where id=o),'the driver ends it';
 assert (select stock from public.products where id=p)=3,'stock stays sold';

 -- two stores on one route
 perform set_config('request.jwt.claim.sub',b::text,true);
 q:=public.quote_delivery_route(array[m,m2],31.40,46.16);
 ids:=public.place_route_order(jsonb_build_array(jsonb_build_object('store',m,'lines',jsonb_build_array(jsonb_build_object('id',p,'quantity',1))),jsonb_build_object('store',m2,'lines',jsonb_build_array(jsonb_build_object('id',p2,'quantity',1)))),'زبون','07833333333','','قرب الجسر','',31.40,46.16,(q->>'delivery_fee')::integer,q->>'fingerprint',(select platform_fee from public.delivery_settings where id),gen_random_uuid());
 select id into o from public.orders where store_id=m and id in(select value::uuid from jsonb_array_elements_text(ids));select id into o2 from public.orders where store_id=m2 and id in(select value::uuid from jsonb_array_elements_text(ids));
 perform set_config('request.jwt.claim.sub',d::text,true);
 select v into x from jsonb_array_elements(public.delivery_offer_details()) v where v->>'order_id'=o::text;
 assert jsonb_array_length(x->'items')=2 and jsonb_array_length(x->'stores')=2,'the offer shows the whole route';
 perform public.claim_route_delivery(o2);
 assert (select count(*)=2 from public.orders where id in(o,o2) and driver_id=d and status='accepted'),'one press takes the route';
 perform public.delivery_stage(o,'TAKEN');
 assert (select status='accepted' from public.orders where id=o) and (select stage='PICKED_UP' from public.delivery_tracking where order_id=o),'still at the stores';
 -- the second store has run out
 perform set_config('request.jwt.claim.sub',s::text,true);
 refused:=false;begin perform public.set_order_status(o2,'cancelled');exception when others then refused:=true;end;assert refused,'not another store''s order';
 perform public.delivery_stage(o,'READY');
 assert (select stage='PICKED_UP' from public.delivery_tracking where order_id=o),'a late "ready" does not step back';
 perform set_config('request.jwt.claim.sub',s2::text,true);
 perform public.set_order_status(o2,'cancelled');perform public.set_cancel_reason(o2,'المنتج غير متوفر');
 assert (select stock from public.products where id=p2)=5,'the goods come back to the stock';
 assert (select body like 'المتجر أبلغ%' from public.account_notifications where order_id=o2 and recipient_id=d and event_key like '%:cancelled'),'the driver knows why';
 assert not exists(select 1 from public.account_notifications where event_key like 'delivery:repeat:%' and order_id=o2),'a store that ran out is no suspicion on the customer';
 perform set_config('request.jwt.claim.sub',d::text,true);
 perform public.delivery_stage(o,'TAKEN');
 assert (select status='delivery' from public.orders where id=o),'the rest goes on its way';

 -- nobody has taken it: the customer may still cancel, and the offer closes
 perform set_config('request.jwt.claim.sub',b::text,true);
 q:=public.quote_delivery_route(array[m],31.40,46.16);
 ids:=public.place_route_order(jsonb_build_array(jsonb_build_object('store',m,'lines',jsonb_build_array(jsonb_build_object('id',p,'quantity',1)))),'زبون','07833333333','','قرب الجسر','',31.40,46.16,(q->>'delivery_fee')::integer,q->>'fingerprint',(select platform_fee from public.delivery_settings where id),gen_random_uuid());
 o:=(ids->>0)::uuid;
 assert public.customer_order_action(o,'cancel','')='cancelled','the customer cancels before a driver';
 assert (select read_at is not null and title='أُلغي هذا الطلب' from public.account_notifications where order_id=o and recipient_id=d and event_kind='delivery_offer'),'the offer is closed';
 raise notice 'ok - order flow';
end$$;
-- closed helpers stay closed
do $$begin
 assert not has_function_privilege('authenticated','private.delivery_eta(uuid)','execute') and not has_function_privilege('authenticated','private.order_lines(uuid)','execute'),'helpers are closed';
end$$;
rollback;
