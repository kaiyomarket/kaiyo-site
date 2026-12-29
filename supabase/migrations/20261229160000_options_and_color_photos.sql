-- Modèles à deux menus (ex. Taille × Coloris), jusqu'à 150 par annonce,
-- et photos : 6 générales + 1 par valeur « visuelle » (le coloris, ou le modèle s'il n'y a qu'un menu).

-- Noms des menus de l'annonce (ex. « Taille », « Coloris »). Le 2e est facultatif.
alter table public.listings
  add column option1_name text not null default 'Modèle' check (char_length(option1_name) between 1 and 30),
  add column option2_name text check (char_length(option2_name) between 1 and 30);

-- Valeurs de chaque modèle (ex. « 3.0 » et « BK »). Le nom affiché (label) reste « 3.0 – BK ».
alter table public.listing_variants
  add column option1 text,
  add column option2 text check (char_length(option2) between 1 and 40);
update public.listing_variants set option1 = left(label, 40) where option1 is null;
alter table public.listing_variants
  alter column option1 set not null,
  add constraint listing_variants_option1_len check (char_length(option1) between 1 and 40);
create unique index listing_variants_combo_idx on public.listing_variants (listing_id, option1, coalesce(option2, ''));

create or replace function private.check_variant_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.listing_variants where listing_id = new.listing_id) >= 150 then
    raise exception '150 modèles maximum' using errcode = '23514';
  end if;
  return new;
end $$;

-- Photos : on remplace le lien « photo → modèle » par « photo → valeur visuelle » (le coloris).
alter table public.listing_photos add column option_value text check (char_length(option_value) between 1 and 40);
update public.listing_photos p set option_value = left(v.label, 40)
  from public.listing_variants v where v.id = p.variant_id;
drop trigger listing_photos_variant on public.listing_photos;
drop function private.check_photo_variant();
alter table public.listing_photos drop column variant_id;
create unique index listing_photos_value_idx on public.listing_photos (listing_id, option_value) where option_value is not null;

-- 6 photos générales maximum (les photos de coloris ne comptent pas).
create or replace function private.check_photo_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.option_value is null and (
    select count(*) from public.listing_photos where listing_id = new.listing_id and option_value is null
  ) >= 6 then
    raise exception '6 photos générales maximum' using errcode = '23514', hint = 'photos';
  end if;
  return new;
end $$;

-- Droits sur les nouvelles colonnes.
grant insert (shop_id, category, title, brand, description, sale_terms, status, option1_name, option2_name) on public.listings to authenticated;
grant update (category, title, brand, description, sale_terms, status, option1_name, option2_name) on public.listings to authenticated;
grant insert (listing_id, label, option1, option2, price_cents, stock, weight_g, position) on public.listing_variants to authenticated;
grant update (label, option1, option2, price_cents, stock, weight_g, position) on public.listing_variants to authenticated;
grant insert (listing_id, path, position, option_value) on public.listing_photos to authenticated;
grant update (position, option_value) on public.listing_photos to authenticated;
