import { notFound, redirect } from "next/navigation";
import { buttonClass, inputClass, Notice, strongPasswordProps } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { changePassword, signOut } from "../connexion/actions";
import { getDictionary } from "../dictionaries";

// Page personnelle (dépend de la session) : elle est calculée à chaque visite.
export const instant = false;

export default async function MonBateauPage({ params, searchParams }: PageProps<"/[lang]/mon-bateau">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const query = await searchParams;
  const pwErrors = { ...dict.auth.errors, ...dict.auth.pwErrors } as Record<string, string>;
  const errorCode = typeof query.erreur === "string" ? query.erreur : undefined;

  // Page réservée aux personnes connectées.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);

  // Le profil n'est lisible que par son propriétaire (règle de sécurité RLS).
  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, role, created_at")
    .eq("id", auth.user.id)
    .single();

  const roles = dict.account.roles as Record<string, string>;
  const since = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/mon-bateau" labels={{ ...dict.nav, language: dict.language }} />

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-6 sm:pt-12">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-foam/70">⚓ {dict.account.title}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
          {dict.account.welcome}
          {profile?.display_name ? `, ${profile.display_name}` : ""} !
        </h1>

        {query.ok === "motdepasse" && <Notice tone="info">✅ {dict.auth.change.done}</Notice>}
        {query.faible === "1" && <Notice tone="error">{dict.auth.change.weak}</Notice>}

        <dl className="mt-8 divide-y divide-white/10 rounded-2xl border border-white/10 bg-deep/70">
          <div className="flex justify-between gap-4 px-5 py-4">
            <dt className="text-foam/70">{dict.account.email}</dt>
            <dd className="font-semibold break-all text-right">{auth.user.email}</dd>
          </div>
          <div className="flex justify-between gap-4 px-5 py-4">
            <dt className="text-foam/70">{dict.account.role}</dt>
            <dd className="font-semibold">{profile ? roles[profile.role] : "—"}</dd>
          </div>
          <div className="flex justify-between gap-4 px-5 py-4">
            <dt className="text-foam/70">{dict.account.since}</dt>
            <dd className="font-semibold">{since}</dd>
          </div>
        </dl>

        <p className="mt-6 rounded-2xl bg-lagoon/10 px-5 py-4 text-foam/85">🧭 {dict.account.soon}</p>

        <section id="mot-de-passe" className="mt-8 scroll-mt-6 rounded-2xl border border-white/10 bg-deep/70 p-6">
          <h2 className="text-xl font-bold">🔐 {dict.auth.change.title}</h2>
          {errorCode && <Notice tone="error">{pwErrors[errorCode] ?? pwErrors.generic}</Notice>}
          <form action={changePassword} className="mt-4 space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <label className="block text-sm font-semibold">
              {dict.auth.change.current}
              <input name="current" type="password" required autoComplete="current-password" className={inputClass} />
            </label>
            <label className="block text-sm font-semibold">
              {dict.auth.change.new}
              <input name="password" type="password" title={dict.auth.passwordHint} className={inputClass} {...strongPasswordProps} />
              <span className="mt-1 block text-xs font-normal text-foam/60">{dict.auth.passwordHint}</span>
            </label>
            <label className="block text-sm font-semibold">
              {dict.auth.change.confirm}
              <input name="confirm" type="password" className={inputClass} {...strongPasswordProps} />
            </label>
            <button type="submit" className={buttonClass}>
              {dict.auth.change.button}
            </button>
          </form>
        </section>

        <form action={signOut} className="mt-8">
          <input type="hidden" name="lang" value={lang} />
          <button type="submit" className="rounded-full border border-white/25 px-6 py-3 font-semibold transition hover:bg-white/10">
            {dict.account.logout}
          </button>
        </form>
      </main>
    </div>
  );
}
