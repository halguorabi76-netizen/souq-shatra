-- A short number for every product (1001, 1002, …), so the admin can find one among thousands, for the
-- banner above all. The database gives it once: nobody can choose it, change it or use it twice, and a
-- number is not given again after its product is deleted. Products that exist now get theirs here, and
-- no other field of theirs changes. Everybody who can read a product can read its number.
begin;
alter table public.products add column code integer generated always as identity (start with 1001);
alter table public.products add constraint products_code_key unique (code);
revoke all on sequence public.products_code_seq from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
