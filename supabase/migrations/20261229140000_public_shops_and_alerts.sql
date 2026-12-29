-- Étape 4 « Les Pontons » : vitrine publique des magasins + alertes « Me prévenir ».

-- Vitrine : seulement les pontons validés, et seulement les informations publiques
-- (jamais le SIRET, le téléphone, l'e-mail ni l'adresse exacte).
create view public.shops_public with (security_invoker = off) as
  select id, name, city, postal_code, description, logo_path, ship_countries, created_at
  from public.shops
  where status = 'valide';
revoke all on public.shops_public from public, anon, authenticated;
grant select on public.shops_public to anon, authenticated;

-- Alertes : un client demande à être prévenu du retour en stock d'une variante.
create table public.stock_alerts (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.listing_variants (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  back_in_stock_at timestamptz,
  unique (variant_id, user_id)
);
create index stock_alerts_variant_idx on public.stock_alerts (variant_id) where back_in_stock_at is null;
alter table public.stock_alerts enable row level security;

-- Le magasin peut-il voir les alertes de cette variante (c'est la sienne) ?
create function private.owns_variant(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listing_variants v
    join public.listings l on l.id = v.listing_id
    join public.shops s on s.id = l.shop_id
    where v.id = target and s.owner_id = (select auth.uid())
  )
$$;
-- Une alerte n'a de sens que sur une variante visible et épuisée.
create function private.variant_alertable(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listing_variants v
    join public.listings l on l.id = v.listing_id
    join public.shops s on s.id = l.shop_id
    where v.id = target and v.stock = 0 and l.status = 'en_ligne' and s.status = 'valide'
  )
$$;
revoke all on function private.owns_variant(uuid), private.variant_alertable(uuid) from public;
grant execute on function private.owns_variant(uuid), private.variant_alertable(uuid) to authenticated;

create policy "alertes : les miennes" on public.stock_alerts for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_variant(variant_id));
create policy "alertes : en créer pour moi" on public.stock_alerts for insert to authenticated
  with check (user_id = (select auth.uid()) and private.variant_alertable(variant_id));
create policy "alertes : supprimer les miennes" on public.stock_alerts for delete to authenticated
  using (user_id = (select auth.uid()));
grant select on public.stock_alerts to authenticated;
grant insert (variant_id, user_id) on public.stock_alerts to authenticated;
grant delete on public.stock_alerts to authenticated;

-- Retour en stock (0 → plus de 0) : les alertes en attente passent à « de retour ».
-- (L'e-mail de prévenance viendra quand le vrai service d'e-mails sera branché.)
create function private.mark_back_in_stock() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.stock = 0 and new.stock > 0 then
    update public.stock_alerts set back_in_stock_at = now()
    where variant_id = new.id and back_in_stock_at is null;
  end if;
  return new;
end $$;
revoke all on function private.mark_back_in_stock() from public, anon, authenticated;
create trigger listing_variants_back_in_stock after update of stock on public.listing_variants
  for each row execute function private.mark_back_in_stock();

-- Une fois revenue en rupture, une alerte « de retour » peut être relancée par le client : il la supprime et la recrée.
