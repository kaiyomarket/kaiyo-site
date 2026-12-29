-- Zone privée : fonctions internes, jamais exposées par l'API du site
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.is_capitaine()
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

revoke execute on function private.is_capitaine() from public, anon;
grant execute on function private.is_capitaine() to authenticated;

-- La règle de lecture des pontons utilise maintenant la version privée
drop policy "shops_select_owner_or_capitaine" on public.shops;
create policy "shops_select_owner_or_capitaine" on public.shops
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_capitaine()));

-- La décision du Capitaine aussi
create or replace function public.review_shop(target_shop uuid, decision public.shop_status, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  shop_owner uuid;
begin
  if not private.is_capitaine() then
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

  update public.profiles
     set role = case when decision = 'valide' then 'magasin'::public.user_role else 'bateau'::public.user_role end
   where id = shop_owner and role <> 'capitaine';
end;
$$;

drop function public.is_capitaine();;
