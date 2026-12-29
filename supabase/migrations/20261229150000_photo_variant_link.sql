-- Une photo peut montrer un modèle précis (ex. le coloris vert) : choisir la photo choisit le modèle, et inversement.
alter table public.listing_photos
  add column variant_id uuid references public.listing_variants (id) on delete set null;

-- Le modèle doit appartenir à la même annonce que la photo.
create function private.check_photo_variant() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.variant_id is not null and not exists (
    select 1 from public.listing_variants where id = new.variant_id and listing_id = new.listing_id
  ) then
    raise exception 'Modèle d''une autre annonce' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function private.check_photo_variant() from public, anon, authenticated;
create trigger listing_photos_variant before insert or update of variant_id on public.listing_photos
  for each row execute function private.check_photo_variant();

grant update (position, variant_id) on public.listing_photos to authenticated;
