-- Cette fonction interne (activation automatique du RLS) ne doit pas être appelable depuis le site
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
