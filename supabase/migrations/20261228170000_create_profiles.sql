-- Rôles des utilisateurs de Kaiyo
create type public.user_role as enum ('bateau', 'magasin', 'capitaine');

-- Un profil par compte (créé automatiquement à l'inscription)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  locale text not null default 'fr' check (locale in ('fr', 'es', 'it', 'en')),
  role public.user_role not null default 'bateau',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Chacun ne voit que son propre profil
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Chacun ne modifie que son propre profil
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Droits : lecture, et modification limitée au nom et à la langue (jamais au rôle)
grant select on public.profiles to authenticated;
grant update (display_name, locale) on public.profiles to authenticated;

-- Mise à jour automatique de updated_at
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Création du profil à l'inscription
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted_locale text := new.raw_user_meta_data ->> 'locale';
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    left(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 60),
    case when wanted_locale in ('fr', 'es', 'it', 'en') then wanted_locale else 'fr' end
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
