-- The person who sent a used item hears about it when the admin approves it and it appears in the market.
-- The row also reaches their phone when they turned phone notifications on (trigger push_notice).
-- An item that was published at once, or refused, sends nothing.
create or replace function private.used_published_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.account_notifications(recipient_id,event_key,event_kind,title,body)
 values(new.owner_id,'used:published:'||new.id,'approval','نُشر غرضك في السوق',
  'تمت الموافقة على «'||left(new.title,80)||'»، وهو الآن معروض أمام أهل الشطرة. نتمنى لك بيعًا موفقًا.')
 on conflict(recipient_id,event_key) do nothing;
 return new;
end $$;
revoke all on function private.used_published_notice() from public,anon,authenticated;
drop trigger if exists used_published_notice on public.used_listings;
create trigger used_published_notice after update of status on public.used_listings for each row
 when (old.status='pending' and new.status='active') execute function private.used_published_notice();
