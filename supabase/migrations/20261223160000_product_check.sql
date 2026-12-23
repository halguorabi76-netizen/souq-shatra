-- Check before publishing, and sections typed by sellers.
--  * Every new product, edit and used listing is checked once by the «product-check» function: photos + words, 0 to 100.
--    clean → published, doubtful / no answer → waits for the admin, clear breach → refused with the reason.
--  * The result is written only by that function. The browser cannot claim a clean result: the tables below decide.
--  * A store's first products still wait for the admin, as before.
--  * A section typed by a seller goes to the admin; the product is shown under «أخرى» until the decision, then moves by itself.
-- Nothing in existing products, listings or sections is changed by this file.

-- ===== What is not allowed (the admin edits this list) =====
create table if not exists public.moderation_rules(
  id uuid primary key default gen_random_uuid(),
  label text not null check (length(btrim(label)) between 2 and 80),
  details text not null default '' check (length(details) <= 300),
  action text not null default 'block' check (action in ('block','review')),
  active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.moderation_rules enable row level security;
revoke all on public.moderation_rules from anon, authenticated;
grant select on public.moderation_rules to anon, authenticated;
drop policy if exists "active rules are readable" on public.moderation_rules;
create policy "active rules are readable" on public.moderation_rules for select to anon, authenticated using (active or public.is_admin());
insert into public.moderation_rules(label,details,action,position)
 select * from (values
  ('المحتوى الإباحي أو الخادش للحياء','صور عارية أو إيحاء جنسي أو كلام بذيء','block',1),
  ('الأسلحة','أسلحة نارية وذخيرة ومتفجرات وكواتم','block',2),
  ('المخدرات','مخدرات وحبوب ممنوعة وأدواتها','block',3),
  ('الكحول','مشروبات كحولية بكل أنواعها','block',4),
  ('الأدوية','أدوية وحقن ومنشطات تباع في الصيدليات فقط','block',5),
  ('المسروق','كلام يدل على أن الغرض مسروق أو بلا أوراق مطلوبة','review',6),
  ('المقلّد','منتج يُعرض على أنه أصلي وهو تقليد لعلامة معروفة','review',7)
 ) v(a,b,c,d) where not exists(select 1 from public.moderation_rules);

-- ===== Settings and the service key (never readable from a browser) =====
create table if not exists private.product_check_config(
  id smallint primary key default 1 check (id=1),
  enabled boolean not null default true,
  service_key text check (service_key is null or length(service_key) between 20 and 300),
  clean_max smallint not null default 15 check (clean_max between 0 and 60),
  block_min smallint not null default 90 check (block_min between 61 and 100),
  daily_per_user integer not null default 60 check (daily_per_user between 1 and 1000),
  daily_total integer not null default 1000 check (daily_total between 1 and 100000),
  last_ok_at timestamptz, last_fail_at timestamptz, last_fail text,
  updated_at timestamptz not null default now()
);
insert into private.product_check_config(id) values(1) on conflict do nothing;
alter table private.product_check_config enable row level security;
revoke all on private.product_check_config from public, anon, authenticated;

-- ===== One row per check =====
create table if not exists public.product_checks(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bucket text not null check (bucket in ('products','used-items')),
  image_paths text[] not null check (cardinality(image_paths) between 0 and 12),
  name text not null default '',
  description text not null default '',
  verdict text not null default 'waiting' check (verdict in ('waiting','clean','doubt','block','none')),
  score smallint check (score between 0 and 100),
  rule text, reason text,
  suggestion jsonb not null default '{}'::jsonb check (pg_column_size(suggestion) < 8000),
  created_at timestamptz not null default now()
);
create index if not exists product_checks_user_idx on public.product_checks(user_id,created_at desc);
create index if not exists product_checks_paths_idx on public.product_checks using gin(image_paths);
alter table public.product_checks enable row level security;
revoke all on public.product_checks from anon, authenticated;
grant select on public.product_checks to authenticated;
drop policy if exists "own checks and admin" on public.product_checks;
create policy "own checks and admin" on public.product_checks for select to authenticated using (user_id=(select auth.uid()) or public.is_admin());

alter table public.products add column if not exists check_id uuid references public.product_checks(id) on delete set null;
alter table public.used_listings add column if not exists check_id uuid references public.product_checks(id) on delete set null;

-- A photo that was checked, or is in use, can never be swapped for another file under the same name.
create or replace function public.picture_path_free(p_bucket text, p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select case
  when p_bucket not in ('products','used-items') then true
  when exists(select 1 from public.product_checks where bucket=p_bucket and image_paths @> array[p_path]) then false
  when p_bucket='products' then not exists(select 1 from public.products where image_path=p_path or pending_changes->>'image_path'=p_path)
   and not exists(select 1 from public.product_variants where image_path=p_path)
  else not exists(select 1 from public.used_listings where image_paths @> array[p_path] or image_path=p_path) end
$$;
revoke all on function public.picture_path_free(text,text) from public, anon;
grant execute on function public.picture_path_free(text,text) to authenticated, service_role;
drop policy if exists "checked pictures keep their file" on storage.objects;
create policy "checked pictures keep their file" on storage.objects as restrictive for insert to authenticated with check (public.picture_path_free(bucket_id,name));

-- ===== Used by the function only (service role) =====
create or replace function public.product_check_begin(p_user uuid, p_bucket text, p_paths text[], p_name text, p_description text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare cfg private.product_check_config%rowtype; v_path text; v_old public.product_checks%rowtype; v_id uuid; v_paths text[]:=coalesce(p_paths,'{}');
 v_name text:=btrim(coalesce(p_name,'')); v_desc text:=btrim(coalesce(p_description,''));
begin
 if not exists(select 1 from public.profiles where id=p_user and not disabled) then raise exception 'login required'; end if;
 if p_bucket not in ('products','used-items') or cardinality(v_paths)>12 or length(v_name)>150 or length(v_desc)>5000 then raise exception 'invalid check'; end if;
 foreach v_path in array v_paths loop
  if v_path is null or length(v_path)>200 or not ((p_bucket='used-items' and split_part(v_path,'/',1)=p_user::text)
    or (p_bucket='products' and exists(select 1 from public.stores s where s.id::text=split_part(v_path,'/',1) and s.owner_id=p_user))) then raise exception 'invalid image'; end if;
 end loop;
 select * into v_old from private.find_check(p_user,p_bucket,v_paths,v_name,v_desc);
 if v_old.id is not null then return jsonb_build_object('id',v_old.id,'done',true,'verdict',v_old.verdict,'score',v_old.score,'rule',v_old.rule,'reason',v_old.reason,'suggestion',v_old.suggestion); end if;
 select * into cfg from private.product_check_config where id=1;
 perform pg_advisory_xact_lock(hashtext('product_check:'||p_user::text));
 if not cfg.enabled then return jsonb_build_object('done',true,'verdict','none','why','off'); end if;
 if (select count(*) from public.product_checks where user_id=p_user and created_at>now()-interval '1 day')>=cfg.daily_per_user
  or (select count(*) from public.product_checks where created_at>now()-interval '1 day')>=cfg.daily_total then return jsonb_build_object('done',true,'verdict','none','why','limit'); end if;
 insert into public.product_checks(user_id,bucket,image_paths,name,description) values(p_user,p_bucket,v_paths,v_name,v_desc) returning id into v_id;
 return jsonb_build_object('id',v_id,'done',false,'key',cfg.service_key,
  'rules',(select coalesce(jsonb_agg(jsonb_build_object('label',label,'details',details) order by position,created_at),'[]') from public.moderation_rules where active),
  'sections',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',case when r.id is null then c.name else r.name||' / '||c.name end) order by coalesce(r.position,c.position),r.id nulls first,c.position),'[]')
    from public.catalog_categories c left join public.catalog_categories r on r.id=c.parent_id where c.active and coalesce(r.active,true)));
end $$;

-- The service gives a number; the limits set by the admin decide what it means.
create or replace function public.product_check_finish(p_id uuid, p_score integer, p_rule text, p_reason text, p_suggestion jsonb, p_error text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare cfg private.product_check_config%rowtype; v_verdict text; v_action text; c public.product_checks%rowtype;
begin
 select * into cfg from private.product_check_config where id=1;
 select action into v_action from public.moderation_rules where active and label=p_rule limit 1;
 v_verdict:=case when p_error is not null or p_score is null or p_score not between 0 and 100 then 'none'
  when p_score<=cfg.clean_max and v_action is null then 'clean'
  when p_score>=cfg.block_min and v_action='block' then 'block' else 'doubt' end;
 update public.product_checks set verdict=v_verdict,score=case when v_verdict='none' then null else p_score end,rule=case when v_action is null then null else p_rule end,
  reason=nullif(left(btrim(coalesce(p_reason,'')),300),''),suggestion=case when jsonb_typeof(p_suggestion)='object' then p_suggestion else '{}'::jsonb end
  where id=p_id and verdict='waiting' returning * into c;
 if c.id is null then raise exception 'check closed'; end if;
 update private.product_check_config set last_ok_at=case when v_verdict='none' then last_ok_at else now() end,
  last_fail_at=case when v_verdict='none' then now() else last_fail_at end,last_fail=case when v_verdict='none' then left(p_error,80) else last_fail end where id=1;
 return jsonb_build_object('id',c.id,'done',true,'verdict',c.verdict,'score',c.score,'rule',c.rule,'reason',c.reason,'suggestion',c.suggestion);
end $$;

-- The newest finished check of exactly these words that covers all these photos. Words the check itself suggested count as checked.
create or replace function private.find_check(p_user uuid, p_bucket text, p_paths text[], p_name text, p_description text)
returns public.product_checks language sql stable security definer set search_path='' as $$
 select c.* from public.product_checks c where c.user_id=p_user and c.bucket=p_bucket and c.verdict in ('clean','doubt','block') and c.image_paths @> p_paths
  and ((c.name=btrim(coalesce(p_name,'')) and c.description=btrim(coalesce(p_description,'')))
   or (btrim(coalesce(p_name,'')) in (c.name,c.suggestion->>'name') and btrim(coalesce(p_description,'')) in ('',c.description,c.suggestion->>'description')))
  and c.created_at>now()-interval '7 days'
 order by c.created_at desc limit 1
$$;

-- Three clear breaches in a month and everything from that account waits for the admin again.
create or replace function private.publishes_alone(p_user uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select (select count(*) from public.product_checks where user_id=p_user and verdict='block' and created_at>now()-interval '30 days')<3
$$;
create or replace function private.refuse_breach(c public.product_checks) returns void
language plpgsql immutable set search_path='' as $$
begin if c.verdict='block' then raise exception 'not_allowed: %',coalesce(c.reason,c.rule,'') using errcode='P0001'; end if; end $$;

-- ===== Sections typed by sellers =====
create or replace function private.section_key(p text) returns text language sql immutable set search_path='' as $$
 -- أ إ آ → ا، ة → ه، ى → ي، بلا تشكيل ولا «ال» ولا «و» منفصلة، والمسافات واحدة.
 select btrim(regexp_replace(regexp_replace(regexp_replace(' '||translate(regexp_replace(lower(coalesce(p,'')),'[\u064B-\u0652\u0640]','','g'),'أإآٱةىؤئ','اااا'||'هيوي')||' ',
  '[^0-9a-z\u0621-\u064A]+',' ','g'),' (وال|لل|ال|و )',' ','g'),'\s+',' ','g'))
$$;
create table if not exists public.section_requests(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 2 and 80),
  name_key text not null,
  parent_id uuid references public.catalog_categories(id) on delete set null,
  store_id uuid references public.stores(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','merged','rejected')),
  category_id uuid references public.catalog_categories(id) on delete set null,
  created_at timestamptz not null default now(), decided_at timestamptz
);
create unique index if not exists section_requests_key on public.section_requests(name_key,coalesce(parent_id,'00000000-0000-0000-0000-000000000000'::uuid));
alter table public.section_requests enable row level security;
revoke all on public.section_requests from anon, authenticated;
grant select on public.section_requests to authenticated;
drop policy if exists "own section requests and admin" on public.section_requests;
create policy "own section requests and admin" on public.section_requests for select to authenticated using (public.is_admin() or (store_id is not null and public.owns_store(store_id)));
alter table public.products add column if not exists section_request_id uuid references public.section_requests(id) on delete set null;

-- Where a typed name belongs: an existing section or sub-section with the same name, or a request to the admin.
create or replace function private.typed_section(p_name text, p_parent uuid, p_store uuid, out o_category uuid, out o_request uuid)
language plpgsql security definer set search_path='' as $$
declare k text:=private.section_key(p_name); r public.section_requests%rowtype; v_admin uuid;
begin
 if length(k)<2 then return; end if;
 select c.id into o_category from public.catalog_categories c left join public.catalog_categories p on p.id=c.parent_id
  where c.active and coalesce(p.active,true) and (p_parent is null or c.parent_id=p_parent) and private.section_key(c.name)=k order by (c.parent_id is not null),c.position limit 1;
 if o_category is not null then return; end if;
 insert into public.section_requests(name,name_key,parent_id,store_id) values(left(btrim(regexp_replace(p_name,'\s+',' ','g')),80),k,p_parent,p_store) on conflict do nothing returning * into r;
 if r.id is not null then
  for v_admin in select id from public.profiles where role='admin' and not disabled loop
   insert into public.account_notifications(recipient_id,event_key,event_kind,title,body)
    values(v_admin,'section:'||r.id,'section_request','قسم جديد كتبه تاجر','«'||r.name||'» ينتظر قرارك في لوحة الإدارة') on conflict(recipient_id,event_key) do nothing;
  end loop;
 else
  select * into r from public.section_requests where name_key=k and parent_id is not distinct from p_parent;
 end if;
 if r.status in ('approved','merged') then
  select c.id into o_category from public.catalog_categories c left join public.catalog_categories p on p.id=c.parent_id where c.id=r.category_id and c.active and coalesce(p.active,true);
 elsif r.status='pending' then o_request:=r.id; end if;
end $$;

create or replace function private.place_product(inout p public.products, p_category uuid) language plpgsql stable security definer set search_path='' as $$
declare c public.catalog_categories%rowtype; r public.catalog_categories%rowtype;
begin
 select * into c from public.catalog_categories where id=p_category; if c.id is null then return; end if;
 select * into r from public.catalog_categories where id=c.parent_id;
 p.category:=coalesce(r.name,c.name); p.catalog_category_id:=c.id; p.section_request_id:=null;
 p.attributes:=p.attributes||jsonb_build_object('_selling',coalesce(p.attributes->'_selling','{}'::jsonb)||jsonb_build_object('section',coalesce(r.name,c.name),'subcategory',''));
end $$;

-- Reads what the seller typed. A product that already sits in an old typed section keeps it while it is not changed.
create or replace function private.sort_typed_section(inout p public.products, p_old public.products) language plpgsql security definer set search_path='' as $$
declare v_cat uuid; v_req uuid; v_sub text:=btrim(coalesce(p.attributes->'_selling'->>'subcategory','')); v_root uuid;
begin
 if p.catalog_category_id is null then
  if btrim(coalesce(p.category,'')) in ('','أخرى') then p.category:='أخرى'; if p_old.id is null then p.section_request_id:=null; end if; return; end if;
  if p_old.id is not null and p_old.catalog_category_id is null and p.category=p_old.category then return; end if;
  select o_category,o_request into v_cat,v_req from private.typed_section(p.category,null,p.store_id);
  if v_cat is not null then p:=private.place_product(p,v_cat);
  else p.category:='أخرى'; p.section_request_id:=v_req; end if;
 else
  p.section_request_id:=null;
  select id into v_root from public.catalog_categories where id=p.catalog_category_id and parent_id is null;
  if v_root is not null and v_sub<>'' then
   select o_category,o_request into v_cat,v_req from private.typed_section(v_sub,v_root,p.store_id);
   if v_cat is not null then p:=private.place_product(p,v_cat); else p.section_request_id:=v_req; end if;
  end if;
 end if;
end $$;

-- ===== The gates =====
create or replace function private.product_review_on_insert() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_limit integer; v_approved integer; c public.product_checks; v_on boolean;
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  new.check_id:=null; new.pending_changes:=null; new.review_hold:=false;
  new:=private.sort_typed_section(new,null::public.products);
  select enabled into v_on from private.product_check_config where id=1;
  select * into c from private.find_check(auth.uid(),'products',array_remove(array[new.image_path],null),new.name,new.description);
  perform private.refuse_breach(c); new.check_id:=c.id;
  select coalesce(product_review_count,5) into v_limit from public.platform_settings where id=true;
  select count(*) into v_approved from public.products where store_id=new.store_id and review_status='approved';
  new.review_status:=case when v_approved>=coalesce(v_limit,5) and (not v_on or (c.verdict='clean' and private.publishes_alone(auth.uid()))) then 'approved' else 'pending' end;
  return new;
end $$;

create or replace function private.product_review_on_update() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_changes jsonb:='{}'::jsonb; k text; v_old jsonb; v_new jsonb; c public.product_checks; v_free text[]:='{}'; v_on boolean;
begin
  if auth.uid() is null or public.is_admin() or current_setting('souq.review_note',true)='on' then return new; end if;
  -- Review fields are the admin's alone.
  new.review_status:=old.review_status; new.pending_changes:=old.pending_changes; new.review_hold:=old.review_hold; new.check_id:=old.check_id;
  new.section_request_id:=old.section_request_id;
  if new.category is distinct from old.category or new.catalog_category_id is distinct from old.catalog_category_id
   or new.attributes->'_selling'->>'subcategory' is distinct from old.attributes->'_selling'->>'subcategory' then new:=private.sort_typed_section(new,old); end if;
  v_old:=to_jsonb(old); v_new:=to_jsonb(new);
  foreach k in array array['name','description','category','price','compare_at_price','image_path','variant','sku'] loop
    if v_new->k is distinct from v_old->k then v_changes:=v_changes||jsonb_build_object(k,v_new->k); end if;
  end loop;
  if v_changes='{}'::jsonb then return new; end if;
  if v_changes ?| array['name','description','image_path'] then
   select * into c from private.find_check(auth.uid(),'products',case when v_changes ? 'image_path' and new.image_path is not null then array[new.image_path] else '{}'::text[] end,new.name,new.description);
   perform private.refuse_breach(c); new.check_id:=c.id;
  end if;
  if old.review_status='approved' then
    -- Clean words, photo or section are applied at once. Price and codes wait for the admin as before.
    select enabled into v_on from private.product_check_config where id=1;
    if v_on and private.publishes_alone(auth.uid()) then
     if c.verdict='clean' then v_free:=array['name','description','image_path','category']; elsif not v_changes ?| array['name','description','image_path'] then v_free:=array['category']; end if;
    end if;
    foreach k in array v_free loop v_changes:=v_changes-k; if new.pending_changes is not null then new.pending_changes:=nullif(new.pending_changes-k,'{}'::jsonb); end if; end loop;
    if v_changes='{}'::jsonb then return new; end if;
    new.pending_changes:=coalesce(new.pending_changes,'{}'::jsonb)||v_changes;
    foreach k in array array['name','description','category','price','compare_at_price','image_path','variant','sku'] loop
     if v_changes ? k then case k when 'name' then new.name:=old.name; when 'description' then new.description:=old.description;
      when 'category' then new.category:=old.category; when 'price' then new.price:=old.price; when 'compare_at_price' then new.compare_at_price:=old.compare_at_price;
      when 'image_path' then new.image_path:=old.image_path; when 'variant' then new.variant:=old.variant; else new.sku:=old.sku; end case; end if;
    end loop;
  elsif old.review_status='rejected' then
    new.review_status:='pending';
  end if;
  return new;
end $$;

-- Photos of product options: a new photo on a product customers can see waits unless its check was clean.
create table if not exists public.variant_photo_holds(
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  image_path text not null, created_at timestamptz not null default now()
);
alter table public.variant_photo_holds enable row level security;
revoke all on public.variant_photo_holds from anon, authenticated;
grant select on public.variant_photo_holds to authenticated;
drop policy if exists "photo holds for admin" on public.variant_photo_holds;
create policy "photo holds for admin" on public.variant_photo_holds for select to authenticated using (public.is_admin());

create or replace function private.variant_photo_review() returns trigger
language plpgsql security definer set search_path='' as $$
declare c public.product_checks; v_status text; v_on boolean;
begin
 if auth.uid() is null or public.is_admin() or current_setting('souq.review_note',true)='on' or new.image_path is null or (tg_op='UPDATE' and new.image_path is not distinct from old.image_path) then return null; end if;
 select review_status into v_status from public.products where id=new.product_id;
 select enabled into v_on from private.product_check_config where id=1;
 select p.* into c from public.product_checks p where p.user_id=auth.uid() and p.bucket='products' and p.verdict in ('clean','doubt','block') and p.image_paths @> array[new.image_path] order by p.created_at desc limit 1;
 perform private.refuse_breach(c);
 if not v_on or v_status<>'approved' or (c.verdict='clean' and private.publishes_alone(auth.uid())) then delete from public.variant_photo_holds where variant_id=new.id; return null; end if;
 insert into public.variant_photo_holds(variant_id,product_id,image_path) values(new.id,new.product_id,new.image_path)
  on conflict(variant_id) do update set image_path=excluded.image_path,created_at=now();
 perform set_config('souq.review_note','on',true);
 update public.product_variants set image_path=case when tg_op='UPDATE' then old.image_path end where id=new.id;
 update public.products set pending_changes=coalesce(pending_changes,'{}'::jsonb)||'{"variant_photos":true}'::jsonb where id=new.product_id;
 perform set_config('souq.review_note','',true);
 return null;
end $$;
drop trigger if exists variant_photo_review on public.product_variants;
create trigger variant_photo_review after insert or update of image_path on public.product_variants for each row execute function private.variant_photo_review();

-- Same decisions as before, plus the photos that waited.
create or replace function public.review_product(p_id uuid, p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare p public.products%rowtype; c jsonb;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'not permitted'; end if;
  select * into p from public.products where id=p_id for update;
  if not found then raise exception 'product not found'; end if;
  if p_decision='hold' then update public.products set review_hold=true where id=p_id; return; end if;
  if p_decision not in ('approve','reject') then raise exception 'invalid decision'; end if;
  c:=p.pending_changes;
  if c is not null then
    if p_decision='approve' then
      update public.product_variants v set image_path=h.image_path from public.variant_photo_holds h where h.variant_id=v.id and h.product_id=p_id;
      update public.products set
        name=coalesce(c->>'name',name), description=case when c ? 'description' then c->>'description' else description end,
        category=coalesce(c->>'category',category), price=coalesce((c->>'price')::integer,price),
        compare_at_price=case when c ? 'compare_at_price' then (c->>'compare_at_price')::integer else compare_at_price end,
        image_path=case when c ? 'image_path' then c->>'image_path' else image_path end,
        variant=case when c ? 'variant' then c->>'variant' else variant end, sku=case when c ? 'sku' then c->>'sku' else sku end,
        pending_changes=null, review_hold=false, review_status=case when review_status='pending' then 'approved' else review_status end
      where id=p_id;
    else
      update public.products set pending_changes=null, review_hold=false where id=p_id;
    end if;
    delete from public.variant_photo_holds where product_id=p_id;
  else
    update public.products set review_status=case when p_decision='approve' then 'approved' else 'rejected' end, review_hold=false where id=p_id;
  end if;
end $$;

-- Used listings: a clean check shows the item at once; anything else waits as before.
create or replace function private.used_check_on_insert() returns trigger
language plpgsql security definer set search_path='' as $$
declare c public.product_checks; v_on boolean;
begin
 if auth.uid() is null or public.is_admin() then return new; end if;
 new.check_id:=null; new.status:='pending';
 select enabled into v_on from private.product_check_config where id=1;
 select * into c from private.find_check(auth.uid(),'used-items',coalesce(new.image_paths,array_remove(array[new.image_path],null)),'',new.description);
 perform private.refuse_breach(c); new.check_id:=c.id;
 if v_on and c.verdict='clean' and private.publishes_alone(auth.uid()) then new.status:='active'; end if;
 return new;
end $$;
drop trigger if exists a_used_check_insert on public.used_listings;
create trigger a_used_check_insert before insert on public.used_listings for each row execute function private.used_check_on_insert();

-- Options of a product that still waits are not readable by customers.
drop policy if exists "visible variants" on public.product_variants;
create policy "visible variants" on public.product_variants for select to anon, authenticated using (exists(select 1 from public.products p where p.id=product_variants.product_id
 and (public.owns_store(p.store_id) or public.is_admin() or (p.active and not p.blocked and p.review_status='approved' and not product_variants.archived
  and exists(select 1 from public.stores s where s.id=p.store_id and s.approved and not s.removed)))));

-- ===== The admin's side =====
create or replace function public.admin_check_overview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 return jsonb_build_object(
  'settings',(select jsonb_build_object('enabled',enabled,'has_key',service_key is not null,'clean_max',clean_max,'block_min',block_min,'last_ok_at',last_ok_at,'last_fail_at',last_fail_at,'last_fail',last_fail) from private.product_check_config where id=1),
  'today',(select jsonb_build_object('clean',count(*) filter(where verdict='clean'),'doubt',count(*) filter(where verdict='doubt'),'block',count(*) filter(where verdict='block'),'none',count(*) filter(where verdict in ('none','waiting'))) from public.product_checks where created_at>now()-interval '1 day'),
  'rules',(select coalesce(jsonb_agg(to_jsonb(r) order by r.position,r.created_at),'[]') from public.moderation_rules r),
  'sections',(select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'name',q.name,'parent_id',q.parent_id,'parent',(select name from public.catalog_categories where id=q.parent_id),'store',(select name from public.stores where id=q.store_id),'created_at',q.created_at,
    'products',(select count(*) from public.products where section_request_id=q.id),'image',(select image_path from public.products where section_request_id=q.id and image_path is not null order by created_at limit 1)) order by q.created_at),'[]') from public.section_requests q where q.status='pending'),
  'checks',(select coalesce(jsonb_object_agg(c.id,jsonb_build_object('verdict',c.verdict,'score',c.score,'rule',c.rule,'reason',c.reason)),'{}') from public.product_checks c
    where c.id in (select check_id from public.products where review_status='pending' or pending_changes is not null union select check_id from public.used_listings where status='pending')),
  'variant_photos',(select coalesce(jsonb_agg(jsonb_build_object('product_id',product_id,'image_path',image_path)),'[]') from public.variant_photo_holds));
end $$;

create or replace function public.review_section(p_id uuid, p_decision text, p_name text, p_parent uuid, p_target uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare q public.section_requests%rowtype; v_cat uuid; v_root text; v_leaf text; v_name text; v_moved integer:=0; v_owner uuid; p public.products%rowtype; r public.products%rowtype;
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 select * into q from public.section_requests where id=p_id for update;
 if q.id is null or q.status<>'pending' then raise exception 'request closed'; end if;
 if p_decision='reject' then
  update public.section_requests set status='rejected',decided_at=now() where id=p_id;
  update public.products set section_request_id=null where section_request_id=p_id;
  return jsonb_build_object('moved',0);
 elsif p_decision='merge' then
  select id into v_cat from public.catalog_categories where id=p_target and active; if v_cat is null then raise exception 'category unavailable'; end if;
 elsif p_decision='approve' then
  v_name:=btrim(regexp_replace(coalesce(nullif(btrim(p_name),''),q.name),'\s+',' ','g'));
  if length(v_name) not between 2 and 80 or private.section_key(v_name)='' then raise exception 'invalid name'; end if;
  if p_parent is not null and not exists(select 1 from public.catalog_categories where id=p_parent and parent_id is null and active) then raise exception 'category unavailable'; end if;
  select id into v_cat from public.catalog_categories where active and parent_id is not distinct from p_parent and private.section_key(name)=private.section_key(v_name) limit 1;
  if v_cat is null then insert into public.catalog_categories(name,parent_id,position) values(v_name,p_parent,(select coalesce(max(position),0)+1 from public.catalog_categories where parent_id is not distinct from p_parent)) returning id into v_cat; end if;
 else raise exception 'invalid decision'; end if;
 update public.section_requests set status=case when p_decision='merge' then 'merged' else 'approved' end,category_id=v_cat,decided_at=now() where id=p_id;
 -- The products that waited, and the ones still carrying the typed name from before.
 for p in select * from public.products where section_request_id=p_id or (q.parent_id is null and catalog_category_id is null and category<>'أخرى' and private.section_key(category)=q.name_key) for update loop
  r:=private.place_product(p,v_cat);
  update public.products set category=r.category,catalog_category_id=r.catalog_category_id,attributes=r.attributes,section_request_id=null,
   pending_changes=case when pending_changes ? 'category' then nullif(pending_changes-'category','{}'::jsonb) else pending_changes end where id=p.id;
  v_moved:=v_moved+1;
 end loop;
 select owner_id into v_owner from public.stores where id=q.store_id;
 if v_owner is not null then
  select name into v_leaf from public.catalog_categories where id=v_cat;
  insert into public.account_notifications(recipient_id,event_key,event_kind,title,body)
   values(v_owner,'section_done:'||q.id,'section_request',case when p_decision='merge' then 'وُضع منتجك في قسمه' else 'أُضيف القسم الذي كتبته' end,'منتجك الآن في قسم «'||v_leaf||'»') on conflict(recipient_id,event_key) do nothing;
 end if;
 return jsonb_build_object('moved',v_moved,'category',v_cat);
end $$;

create or replace function public.admin_save_rule(p_id uuid, p_label text, p_details text, p_action text, p_active boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 if p_id is null then insert into public.moderation_rules(label,details,action,active,position) values(btrim(p_label),btrim(coalesce(p_details,'')),p_action,coalesce(p_active,true),(select coalesce(max(position),0)+1 from public.moderation_rules));
 else update public.moderation_rules set label=btrim(p_label),details=btrim(coalesce(p_details,'')),action=p_action,active=coalesce(p_active,true) where id=p_id; if not found then raise exception 'rule not found'; end if; end if;
end $$;
create or replace function public.admin_save_check_settings(p_enabled boolean, p_key text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not (public.is_admin() and public.is_active_user()) then raise exception 'admin required'; end if;
 if p_key is not null and (p_key !~ '^[A-Za-z0-9_.-]+$' or length(p_key) not between 20 and 300) then raise exception 'invalid key'; end if;
 update private.product_check_config set enabled=coalesce(p_enabled,enabled),service_key=coalesce(p_key,service_key),updated_at=now() where id=1;
end $$;

-- Sections typed before this file: listed for the admin's decision. Their products stay exactly where they are until then.
insert into public.section_requests(name,name_key,store_id)
 select distinct on (private.section_key(p.category)) left(btrim(p.category),80),private.section_key(p.category),p.store_id from public.products p
 where p.catalog_category_id is null and p.review_status='approved' and length(private.section_key(p.category))>=2 and p.category<>'أخرى'
  and not exists(select 1 from public.catalog_categories c where private.section_key(c.name)=private.section_key(p.category))
 order by private.section_key(p.category),p.created_at on conflict do nothing;

revoke all on function public.product_check_begin(uuid,text,text[],text,text), public.product_check_finish(uuid,integer,text,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.product_check_begin(uuid,text,text[],text,text), public.product_check_finish(uuid,integer,text,text,jsonb,text) to service_role;
revoke all on function public.admin_check_overview(), public.review_section(uuid,text,text,uuid,uuid), public.admin_save_rule(uuid,text,text,text,boolean), public.admin_save_check_settings(boolean,text) from public, anon;
grant execute on function public.admin_check_overview(), public.review_section(uuid,text,text,uuid,uuid), public.admin_save_rule(uuid,text,text,text,boolean), public.admin_save_check_settings(boolean,text) to authenticated;
revoke all on function private.find_check(uuid,text,text[],text,text), private.publishes_alone(uuid), private.refuse_breach(public.product_checks), private.section_key(text), private.typed_section(text,uuid,uuid),
 private.place_product(public.products,uuid), private.sort_typed_section(public.products,public.products), private.product_review_on_insert(), private.product_review_on_update(), private.variant_photo_review(), private.used_check_on_insert() from public, anon, authenticated;
notify pgrst,'reload schema';
