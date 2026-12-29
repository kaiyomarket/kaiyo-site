-- Statut d'un ponton (magasin)
create type public.shop_status as enum ('en_attente', 'valide', 'refuse', 'suspendu');

-- Les pontons : un par compte pour commencer
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  legal_name text not null check (char_length(legal_name) between 2 and 120),
  siret text not null unique check (siret ~ '^[0-9]{14}$'),
  address_line text not null check (char_length(address_line) between 3 and 160),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  city text not null check (char_length(city) between 2 and 80),
  country text not null default 'FR' check (country in ('FR')),
  phone text not null check (char_length(phone) between 6 and 25),
  contact_email text not null check (char_length(contact_email) between 5 and 120),
  description text check (char_length(description) <= 1000),
  logo_path text check (char_length(logo_path) <= 200),
  ship_countries text[] not null default array['FR'] check (ship_countries <@ array['FR', 'ES', 'IT', 'BE', 'LU', 'PT', 'DE', 'NL'] and cardinality(ship_countries) >= 1),
  status public.shop_status not null default 'en_attente',
  review_note text check (char_length(review_note) <= 500),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shops enable row level security;

create trigger shops_set_updated_at
  before update on public.shops
  for each row execute function public.set_updated_at();

-- Le Capitaine (administrateur) : vérification utilisée par les règles de sécurité
create function public.is_capitaine()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'capitaine'
  );
$$;

revoke execute on function public.is_capitaine() from public, anon;
grant execute on function public.is_capitaine() to authenticated;

-- Lecture : le propriétaire voit son ponton, le Capitaine voit tous les pontons
create policy "shops_select_owner_or_capitaine" on public.shops
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_capitaine()));

-- Création : uniquement pour soi-même
create policy "shops_insert_own" on public.shops
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

-- Modification par le propriétaire : seulement tant que le ponton n'est pas validé (en attente ou refusé)
create policy "shops_update_own_pending" on public.shops
  for update to authenticated
  using (owner_id = (select auth.uid()) and status in ('en_attente', 'refuse'))
  with check (owner_id = (select auth.uid()));

-- Droits par colonne : le magasin ne peut jamais toucher au statut ni à l'avis du Capitaine
grant select on public.shops to authenticated;
grant insert (owner_id, name, legal_name, siret, address_line, postal_code, city, phone, contact_email, description, logo_path, ship_countries)
  on public.shops to authenticated;
grant update (name, legal_name, siret, address_line, postal_code, city, phone, contact_email, description, logo_path, ship_countries)
  on public.shops to authenticated;

-- Quand un magasin corrige une demande refusée, elle repart en attente
create function public.shops_resubmit_on_owner_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'refuse' and new.owner_id = (select auth.uid()) then
    new.status = 'en_attente';
  end if;
  return new;
end;
$$;

create trigger shops_resubmit
  before update on public.shops
  for each row execute function public.shops_resubmit_on_owner_edit();

-- Décision du Capitaine : valider, refuser ou suspendre un ponton (et changer le rôle du propriétaire)
create function public.review_shop(target_shop uuid, decision public.shop_status, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  shop_owner uuid;
begin
  if not public.is_capitaine() then
    raise exception 'Réservé au Capitaine' using errcode = '42501';
  end if;
  if decision = 'en_attente' then
    raise exception 'Décision invalide' using errcode = '22023';
  end if;

  update public.shops
     set status = decision,
         review_note = left(nullif(trim(note), ''), 500),
         reviewed_at = now()
   where id = target_shop
  returning owner_id into shop_owner;

  if shop_owner is null then
    raise exception 'Ponton introuvable' using errcode = 'P0002';
  end if;

  -- Validé : le compte devient « magasin ». Sinon, il redevient « bateau » (jamais pour un Capitaine).
  update public.profiles
     set role = case when decision = 'valide' then 'magasin'::public.user_role else 'bateau'::public.user_role end
   where id = shop_owner and role <> 'capitaine';
end;
$$;

revoke execute on function public.review_shop(uuid, public.shop_status, text) from public, anon;
grant execute on function public.review_shop(uuid, public.shop_status, text) to authenticated;

-- Logos des magasins : visibles par tous, chaque magasin ne dépose que dans son propre dossier
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy "logos_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "logos_update_own_folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "logos_delete_own_folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'logos' and (storage.foldername(name))[1] = (select auth.uid())::text);;
