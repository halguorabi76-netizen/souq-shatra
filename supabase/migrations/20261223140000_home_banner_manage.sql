-- One home banner system, managed from the admin panel (home_banners).
-- Before this the form could not save: empty texts were sent as null, and links such as
-- «product:<id>» were refused by the link check. A banner can now also use a product's own
-- picture, so it follows the product and disappears with it.
begin;

alter table public.home_banners add column if not exists product_id uuid references public.products(id) on delete cascade;
alter table public.home_banners add column if not exists palette text not null default 'blue';
alter table public.home_banners alter column image_path drop not null;

alter table public.home_banners drop constraint if exists home_banners_link_check;
alter table public.home_banners add constraint home_banners_link_check check(
 length(link)<=300 and (link='' or link ~ '^#/' or link ~ '^https://' or link in ('used','bargain','offers','stores','products')
  or link ~ '^(product|store):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'));
alter table public.home_banners drop constraint if exists home_banners_palette_check;
alter table public.home_banners add constraint home_banners_palette_check check(palette in ('blue','lavender','turquoise','orange'));
alter table public.home_banners drop constraint if exists home_banners_picture_check;
alter table public.home_banners add constraint home_banners_picture_check check((image_path is null)<>(product_id is null));

create index if not exists home_banners_product_idx on public.home_banners(product_id);

commit;
