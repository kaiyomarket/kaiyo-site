import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClass, Notice } from "@/components/AuthCard";
import { NewPasswordFields, PasswordInput } from "@/components/PasswordFields";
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

  // Ponton éventuel de cet utilisateur (lisible seulement par lui et le Capitaine).
  const { data: shop } = await supabase.from("shops").select("name, status").eq("owner_id", auth.user.id).maybeSingle();

  // Mes alertes « Me prévenir » (avec le nom de l'article et du modèle).
  const { data: alertRows } = await supabase
    .from("stock_alerts")
    .select("id, variant_id, back_in_stock_at, listing_variants(label, listing_id, listings(title))")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });
  type AlertRow = { id: string; variant_id: string; back_in_stock_at: string | null; listing_variants: { label: string; listing_id: string; listings: { title: string } | null } | null };
  const alerts = ((alertRows ?? []) as unknown as AlertRow[]).filter((a) => a.listing_variants?.listings);
  const shopStatus = shop ? (dict.cale.status as Record<string, { title: string }>)[shop.status]?.title : undefined;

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

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link href={`/${lang}/pontons`} className="rounded-full border border-lagoon/60 px-6 py-3 text-center font-bold text-lagoon transition hover:bg-lagoon hover:text-abyss">
            {dict.pontoonCta.visit}
          </Link>
          {profile?.role === "capitaine" && (
            <Link href={`/${lang}/capitainerie`} className="rounded-full bg-sand px-6 py-3 text-center font-bold text-deep transition hover:bg-white">
              {dict.pontoonCta.capitainerie}
            </Link>
          )}
          {(shop?.status === "valide" || shop?.status === "suspendu") && (
            <Link href={`/${lang}/mon-ponton`} className="rounded-full bg-sand px-6 py-3 text-center font-bold text-deep transition hover:bg-white">
              🏪 {dict.pontoonCta.manage}
            </Link>
          )}
          {shop ? (
            <Link href={`/${lang}/la-cale`} className="rounded-2xl border border-white/15 bg-deep/70 px-5 py-3 transition hover:bg-white/10">
              <span className="block font-bold">⚓ {dict.pontoonCta.mine} : {shop.name}</span>
              <span className="block text-sm text-foam/75">{shopStatus}</span>
            </Link>
          ) : (
            profile?.role !== "capitaine" && (
              <Link href={`/${lang}/la-cale`} className="rounded-full border border-sand/60 px-6 py-3 text-center font-bold text-sand transition hover:bg-sand hover:text-deep">
                🏪 {dict.pontoonCta.open}
              </Link>
            )
          )}
        </div>

        {alerts.length > 0 && (
          <section className="mt-6 rounded-2xl border border-white/10 bg-deep/70 p-5">
            <h2 className="text-lg font-bold">{dict.alerts.title}</h2>
            <ul className="mt-3 divide-y divide-white/10">
              {alerts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{a.listing_variants!.listings!.title}</span>
                    <span className="text-foam/70">{a.listing_variants!.label}</span>
                  </span>
                  <span className={a.back_in_stock_at ? "font-bold text-emerald-300" : "text-foam/70"}>
                    {a.back_in_stock_at ? `🎉 ${dict.alerts.back}` : `⏳ ${dict.alerts.waiting}`}
                  </span>
                  <Link href={`/${lang}/article/${a.listing_variants!.listing_id}?v=${a.variant_id}`} className="text-lagoon hover:underline">
                    {dict.alerts.see}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-6 rounded-2xl bg-lagoon/10 px-5 py-4 text-foam/85">🧭 {dict.account.soon}</p>

        {/* Repliée par défaut ; ouverte d'office après une erreur ou si le mot de passe est jugé faible. */}
        <details
          id="mot-de-passe"
          open={Boolean(errorCode) || query.faible === "1"}
          className="group mt-8 scroll-mt-6 rounded-2xl border border-white/10 bg-deep/70"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 [&::-webkit-details-marker]:hidden">
            <h2 className="text-lg font-bold">🔐 {dict.auth.change.title}</h2>
            <span aria-hidden className="text-2xl leading-none text-foam/80 transition group-open:rotate-90">▸</span>
          </summary>
          <div className="px-6 pb-6">
          {errorCode && <Notice tone="error">{pwErrors[errorCode] ?? pwErrors.generic}</Notice>}
          <form action={changePassword} className="mt-4 space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <label className="block text-sm font-semibold">
              {dict.auth.change.current}
              <PasswordInput ui={dict.auth.pwUi} name="current" required autoComplete="current-password" />
            </label>
            <NewPasswordFields
              ui={dict.auth.pwUi}
              newLabel={dict.auth.change.new}
              confirmLabel={dict.auth.change.confirm}
              hint={dict.auth.passwordHint}
            />
            <button type="submit" className={buttonClass}>
              {dict.auth.change.button}
            </button>
          </form>
          </div>
        </details>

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
