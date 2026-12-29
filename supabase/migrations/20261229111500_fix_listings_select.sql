-- Les règles de lecture des annonces regardent le ponton directement (et non l'annonce elle-même),
-- sinon une annonce tout juste créée n'est pas encore « visible » par son auteur.
create function private.my_shop() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.shops where owner_id = (select auth.uid())
$$;
create function private.shop_is_valid(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shops where id = target and status = 'valide')
$$;
revoke all on function private.my_shop(), private.shop_is_valid(uuid) from public;
grant execute on function private.my_shop() to authenticated;
grant execute on function private.shop_is_valid(uuid) to anon, authenticated;

drop policy "annonces visibles du public" on public.listings;
drop policy "annonces visibles" on public.listings;
create policy "annonces visibles du public" on public.listings for select to anon
  using (status = 'en_ligne' and private.shop_is_valid(shop_id));
create policy "annonces visibles" on public.listings for select to authenticated
  using ((status = 'en_ligne' and private.shop_is_valid(shop_id)) or shop_id = (select private.my_shop()) or (select private.is_capitaine()));
