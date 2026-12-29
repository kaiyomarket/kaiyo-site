-- Étape 3 « Mon Ponton » : catégories, annonces, variantes (prix + stock), photos.

-- ───────── Catégories (2 niveaux), lisibles par tout le monde ─────────
create table public.categories (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  parent text references public.categories (slug) on delete restrict,
  position smallint not null default 0,
  name jsonb not null check (name ?& array['fr', 'es', 'it', 'en'])
);
alter table public.categories enable row level security;
create policy "categories lisibles par tous" on public.categories for select to anon, authenticated using (true);
grant select on public.categories to anon, authenticated;

insert into public.categories (slug, parent, position, name) values
  ('leurres', null, 1, '{"fr":"Leurres","es":"Señuelos","it":"Esche artificiali","en":"Lures"}'),
  ('cannes', null, 2, '{"fr":"Cannes","es":"Cañas","it":"Canne","en":"Rods"}'),
  ('moulinets', null, 3, '{"fr":"Moulinets","es":"Carretes","it":"Mulinelli","en":"Reels"}'),
  ('fils', null, 4, '{"fr":"Fils et tresses","es":"Hilos y trenzados","it":"Fili e trecciati","en":"Lines and braids"}'),
  ('petit-materiel', null, 5, '{"fr":"Hameçons et petit matériel","es":"Anzuelos y accesorios","it":"Ami e minuteria","en":"Hooks and terminal tackle"}'),
  ('vetements', null, 6, '{"fr":"Vêtements","es":"Ropa","it":"Abbigliamento","en":"Clothing"}'),
  ('bagagerie', null, 7, '{"fr":"Bagagerie","es":"Bolsas y fundas","it":"Borse e custodie","en":"Bags and cases"}'),
  ('electronique', null, 8, '{"fr":"Électronique","es":"Electrónica","it":"Elettronica","en":"Electronics"}'),
  ('autre', null, 9, '{"fr":"Autre","es":"Otros","it":"Altro","en":"Other"}'),

  ('turluttes', 'leurres', 1, '{"fr":"Turluttes (eging)","es":"Jibioneras (eging)","it":"Totanare (eging)","en":"Squid jigs (eging)"}'),
  ('jigs-metal', 'leurres', 2, '{"fr":"Jigs métalliques","es":"Jigs metálicos","it":"Jig metallici","en":"Metal jigs"}'),
  ('poissons-nageurs', 'leurres', 3, '{"fr":"Poissons nageurs","es":"Minnows","it":"Minnow","en":"Hard baits"}'),
  ('leurres-souples', 'leurres', 4, '{"fr":"Leurres souples","es":"Vinilos","it":"Esche siliconiche","en":"Soft baits"}'),
  ('leurres-surface', 'leurres', 5, '{"fr":"Leurres de surface","es":"Señuelos de superficie","it":"Esche di superficie","en":"Topwater lures"}'),
  ('cuillers', 'leurres', 6, '{"fr":"Cuillers","es":"Cucharillas","it":"Cucchiaini","en":"Spoons and spinners"}'),
  ('tetes-plombees', 'leurres', 7, '{"fr":"Têtes plombées","es":"Cabezas plomadas","it":"Teste piombate","en":"Jig heads"}'),
  ('leurres-autres', 'leurres', 8, '{"fr":"Autres leurres","es":"Otros señuelos","it":"Altre esche","en":"Other lures"}'),

  ('cannes-eging', 'cannes', 1, '{"fr":"Cannes eging","es":"Cañas eging","it":"Canne eging","en":"Eging rods"}'),
  ('cannes-spinning', 'cannes', 2, '{"fr":"Cannes spinning","es":"Cañas spinning","it":"Canne spinning","en":"Spinning rods"}'),
  ('cannes-casting', 'cannes', 3, '{"fr":"Cannes casting","es":"Cañas casting","it":"Canne casting","en":"Casting rods"}'),
  ('cannes-surfcasting', 'cannes', 4, '{"fr":"Cannes surfcasting","es":"Cañas surfcasting","it":"Canne surfcasting","en":"Surfcasting rods"}'),
  ('cannes-bateau', 'cannes', 5, '{"fr":"Cannes bateau et verticale","es":"Cañas de barco y vertical","it":"Canne da barca e verticale","en":"Boat and jigging rods"}'),
  ('cannes-autres', 'cannes', 6, '{"fr":"Autres cannes","es":"Otras cañas","it":"Altre canne","en":"Other rods"}'),

  ('moulinets-spinning', 'moulinets', 1, '{"fr":"Moulinets spinning","es":"Carretes spinning","it":"Mulinelli spinning","en":"Spinning reels"}'),
  ('moulinets-casting', 'moulinets', 2, '{"fr":"Moulinets casting","es":"Carretes casting","it":"Mulinelli casting","en":"Baitcasting reels"}'),
  ('moulinets-surfcasting', 'moulinets', 3, '{"fr":"Moulinets surfcasting","es":"Carretes surfcasting","it":"Mulinelli surfcasting","en":"Surfcasting reels"}'),
  ('moulinets-autres', 'moulinets', 4, '{"fr":"Autres moulinets","es":"Otros carretes","it":"Altri mulinelli","en":"Other reels"}'),

  ('tresses', 'fils', 1, '{"fr":"Tresses","es":"Trenzados","it":"Trecciati","en":"Braided lines"}'),
  ('nylon', 'fils', 2, '{"fr":"Nylon","es":"Nailon","it":"Nylon","en":"Monofilament"}'),
  ('fluorocarbone', 'fils', 3, '{"fr":"Fluorocarbone","es":"Fluorocarbono","it":"Fluorocarbon","en":"Fluorocarbon"}'),

  ('hamecons', 'petit-materiel', 1, '{"fr":"Hameçons","es":"Anzuelos","it":"Ami","en":"Hooks"}'),
  ('agrafes-emerillons', 'petit-materiel', 2, '{"fr":"Agrafes et émerillons","es":"Imperdibles y emerillones","it":"Moschettoni e girelle","en":"Snaps and swivels"}'),
  ('plombs', 'petit-materiel', 3, '{"fr":"Plombs","es":"Plomos","it":"Piombi","en":"Sinkers"}'),
  ('epuisettes-gaffes', 'petit-materiel', 4, '{"fr":"Épuisettes et gaffes","es":"Salabres y garfios","it":"Guadini e raffi","en":"Nets and gaffs"}'),
  ('pinces-outils', 'petit-materiel', 5, '{"fr":"Pinces et outils","es":"Alicates y herramientas","it":"Pinze e attrezzi","en":"Pliers and tools"}'),
  ('boites-rangement', 'petit-materiel', 6, '{"fr":"Boîtes de rangement","es":"Cajas","it":"Scatole","en":"Tackle boxes"}'),

  ('vestes', 'vetements', 1, '{"fr":"Vestes et cirés","es":"Chaquetas","it":"Giacche","en":"Jackets"}'),
  ('waders-bottes', 'vetements', 2, '{"fr":"Waders et bottes","es":"Vadeadores y botas","it":"Waders e stivali","en":"Waders and boots"}'),
  ('gilets', 'vetements', 3, '{"fr":"Gilets de flottaison","es":"Chalecos salvavidas","it":"Giubbotti salvagente","en":"Life vests"}'),
  ('accessoires-textiles', 'vetements', 4, '{"fr":"Casquettes, gants, lunettes","es":"Gorras, guantes, gafas","it":"Cappellini, guanti, occhiali","en":"Caps, gloves, sunglasses"}'),

  ('sacs', 'bagagerie', 1, '{"fr":"Sacs","es":"Bolsas","it":"Borse","en":"Bags"}'),
  ('housses-cannes', 'bagagerie', 2, '{"fr":"Fourreaux à cannes","es":"Fundas de cañas","it":"Foderi per canne","en":"Rod cases"}'),
  ('glacieres', 'bagagerie', 3, '{"fr":"Glacières","es":"Neveras","it":"Frigo portatili","en":"Coolers"}'),

  ('sondeurs', 'electronique', 1, '{"fr":"Sondeurs","es":"Sondas","it":"Ecoscandagli","en":"Fish finders"}'),
  ('lampes', 'electronique', 2, '{"fr":"Lampes","es":"Linternas","it":"Lampade","en":"Lights"}'),
  ('electronique-autres', 'electronique', 3, '{"fr":"Autre électronique","es":"Otra electrónica","it":"Altra elettronica","en":"Other electronics"}');

-- ───────── Annonces ─────────
create type public.listing_status as enum ('brouillon', 'en_ligne', 'retiree');

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  category text not null references public.categories (slug),
  title text not null check (char_length(title) between 3 and 120),
  brand text check (char_length(brand) <= 60),
  description text not null default '' check (char_length(description) <= 5000),
  sale_terms text check (char_length(sale_terms) <= 1000),
  status public.listing_status not null default 'brouillon',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_shop_idx on public.listings (shop_id);
create index listings_category_idx on public.listings (category) where status = 'en_ligne';
create trigger listings_updated_at before update on public.listings for each row execute function public.set_updated_at();

-- Variantes : chaque taille / grammage / couleur a son prix, son stock et son poids (pour l'envoi).
create table public.listing_variants (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  price_cents integer not null check (price_cents between 1 and 10000000),
  stock integer not null default 0 check (stock between 0 and 100000),
  weight_g integer not null check (weight_g between 1 and 70000),
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listing_variants_listing_idx on public.listing_variants (listing_id);
create trigger listing_variants_updated_at before update on public.listing_variants for each row execute function public.set_updated_at();

-- Photos : 6 maximum par annonce.
create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index listing_photos_listing_idx on public.listing_photos (listing_id);

-- ───────── Fonctions internes (schéma privé) ─────────
-- Le ponton VALIDÉ de l'utilisateur connecté (null sinon).
create function private.my_valid_shop() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.shops where owner_id = (select auth.uid()) and status = 'valide'
$$;

-- L'annonce appartient-elle au ponton validé de l'utilisateur ?
create function private.owns_listing(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listings l join public.shops s on s.id = l.shop_id
    where l.id = target and s.owner_id = (select auth.uid()) and s.status = 'valide'
  )
$$;

-- L'annonce est-elle visible du public (en ligne ET ponton validé) ?
create function private.listing_is_public(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listings l join public.shops s on s.id = l.shop_id
    where l.id = target and l.status = 'en_ligne' and s.status = 'valide'
  )
$$;

-- Le propriétaire (même suspendu) peut voir ses annonces.
create function private.is_listing_owner(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listings l join public.shops s on s.id = l.shop_id
    where l.id = target and s.owner_id = (select auth.uid())
  )
$$;

revoke all on function private.my_valid_shop(), private.owns_listing(uuid), private.listing_is_public(uuid), private.is_listing_owner(uuid) from public;
grant execute on function private.my_valid_shop(), private.owns_listing(uuid), private.is_listing_owner(uuid) to authenticated;
grant execute on function private.listing_is_public(uuid) to anon, authenticated;
grant usage on schema private to anon;

-- ───────── Règles de cohérence ─────────
-- Une annonce se range dans une sous-catégorie (ou une catégorie sans sous-catégorie, comme « Autre »).
create function private.check_listing() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.categories where parent = new.category) then
    raise exception 'Choisissez une sous-catégorie' using errcode = '23514';
  end if;
  -- Mise en ligne : au moins 1 photo et 1 variante.
  if new.status = 'en_ligne' and (tg_op = 'INSERT' or old.status is distinct from 'en_ligne') then
    if not exists (select 1 from public.listing_photos where listing_id = new.id) then
      raise exception 'Ajoutez au moins une photo' using errcode = '23514', hint = 'photo';
    end if;
    if not exists (select 1 from public.listing_variants where listing_id = new.id) then
      raise exception 'Ajoutez au moins une variante' using errcode = '23514', hint = 'variant';
    end if;
  end if;
  return new;
end $$;
create trigger listings_check before insert or update on public.listings for each row execute function private.check_listing();

create function private.check_photo_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.listing_photos where listing_id = new.listing_id) >= 6 then
    raise exception '6 photos maximum' using errcode = '23514', hint = 'photos';
  end if;
  return new;
end $$;
create trigger listing_photos_limit before insert on public.listing_photos for each row execute function private.check_photo_limit();

create function private.check_variant_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.listing_variants where listing_id = new.listing_id) >= 50 then
    raise exception '50 variantes maximum' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger listing_variants_limit before insert on public.listing_variants for each row execute function private.check_variant_limit();

-- ───────── Sécurité (RLS) ─────────
alter table public.listings enable row level security;
alter table public.listing_variants enable row level security;
alter table public.listing_photos enable row level security;

create policy "annonces visibles du public" on public.listings for select to anon
  using (private.listing_is_public(id));
create policy "annonces visibles" on public.listings for select to authenticated
  using (private.listing_is_public(id) or private.is_listing_owner(id) or (select private.is_capitaine()));
create policy "annonces créées par leur ponton" on public.listings for insert to authenticated
  with check (shop_id = (select private.my_valid_shop()));
create policy "annonces modifiées par leur ponton" on public.listings for update to authenticated
  using (shop_id = (select private.my_valid_shop())) with check (shop_id = (select private.my_valid_shop()));
create policy "annonces supprimées par leur ponton" on public.listings for delete to authenticated
  using (shop_id = (select private.my_valid_shop()));

create policy "variantes visibles du public" on public.listing_variants for select to anon
  using (private.listing_is_public(listing_id));
create policy "variantes visibles" on public.listing_variants for select to authenticated
  using (private.listing_is_public(listing_id) or private.is_listing_owner(listing_id) or (select private.is_capitaine()));
create policy "variantes gérées par leur ponton" on public.listing_variants for all to authenticated
  using (private.owns_listing(listing_id)) with check (private.owns_listing(listing_id));

create policy "photos visibles du public" on public.listing_photos for select to anon
  using (private.listing_is_public(listing_id));
create policy "photos visibles" on public.listing_photos for select to authenticated
  using (private.listing_is_public(listing_id) or private.is_listing_owner(listing_id) or (select private.is_capitaine()));
create policy "photos gérées par leur ponton" on public.listing_photos for all to authenticated
  using (private.owns_listing(listing_id)) with check (private.owns_listing(listing_id));

grant select on public.listings, public.listing_variants, public.listing_photos to anon, authenticated;
grant insert (shop_id, category, title, brand, description, sale_terms, status) on public.listings to authenticated;
grant update (category, title, brand, description, sale_terms, status) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant insert (listing_id, label, price_cents, stock, weight_g, position) on public.listing_variants to authenticated;
grant update (label, price_cents, stock, weight_g, position) on public.listing_variants to authenticated;
grant delete on public.listing_variants to authenticated;
grant insert (listing_id, path, position) on public.listing_photos to authenticated;
grant update (position) on public.listing_photos to authenticated;
grant delete on public.listing_photos to authenticated;

-- ───────── Stockage des photos ─────────
-- Rangées par dossier : <id utilisateur>/<id annonce>/<fichier>. Images compressées par le navigateur avant l'envoi.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 3145728, array['image/webp', 'image/jpeg', 'image/png']);

create policy "photos : dépôt dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text
              and private.owns_listing(((storage.foldername(name))[2])::uuid));
create policy "photos : suppression dans son dossier" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

revoke all on function private.check_listing(), private.check_photo_limit(), private.check_variant_limit() from public, anon, authenticated;
