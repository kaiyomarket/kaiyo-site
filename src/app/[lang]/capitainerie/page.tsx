import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { inputClass, Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { SHOP_STATUSES, type ShopStatus } from "@/lib/shops";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../dictionaries";
import { reviewShop } from "./actions";

// Page réservée au Capitaine : calculée à chaque visite.
export const instant = false;

const decisionButton = "rounded-full px-4 py-2 text-sm font-bold transition";

export default async function CapitaineriePage({ params, searchParams }: PageProps<"/[lang]/capitainerie">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.capitainerie;
  const query = await searchParams;

  // Accès : connecté ET Capitaine. Sinon, retour à Mon Bateau.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
  if (profile?.role !== "capitaine") redirect(`/${lang}/mon-bateau`);

  const tab: ShopStatus = SHOP_STATUSES.includes(query.onglet as ShopStatus) ? (query.onglet as ShopStatus) : "en_attente";

  // Le Capitaine voit tous les pontons (règle de sécurité dédiée).
  const { data: shops } = await supabase
    .from("shops")
    .select("id, name, legal_name, siret, address_line, postal_code, city, phone, contact_email, description, logo_path, ship_countries, status, review_note, created_at")
    .order("created_at", { ascending: true });

  const counts = Object.fromEntries(SHOP_STATUSES.map((s) => [s, (shops ?? []).filter((x) => x.status === s).length]));
  const list = (shops ?? []).filter((s) => s.status === tab);
  const countries = dict.countries as Record<string, string>;
  const dateFmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/capitainerie" labels={{ ...dict.nav, language: dict.language }} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-foam/70">🧭 {t.kicker}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-3 text-foam/85">{t.intro}</p>

        {query.ok === "1" && <Notice tone="info">✅ {t.done}</Notice>}
        {query.erreur === "note" && <Notice tone="error">{t.noteRequired}</Notice>}
        {query.erreur === "generic" && <Notice tone="error">{dict.cale.errors.generic}</Notice>}

        <nav className="mt-6 flex flex-wrap gap-2" aria-label={t.kicker}>
          {SHOP_STATUSES.map((s) => (
            <Link
              key={s}
              href={`/${lang}/capitainerie?onglet=${s}`}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${s === tab ? "bg-sand text-deep" : "border border-white/20 hover:bg-white/10"}`}
            >
              {t.tabs[s]} ({counts[s]})
            </Link>
          ))}
        </nav>

        <div className="mt-6 space-y-5">
          {list.length === 0 && <p className="rounded-2xl border border-white/10 bg-deep/60 px-5 py-8 text-center text-foam/70">{t.none}</p>}

          {list.map((shop) => (
            <article key={shop.id} className="rounded-2xl border border-white/10 bg-deep/70 p-5 sm:p-6">
              <div className="flex items-start gap-4">
                {shop.logo_path ? (
                  <Image src={publicStorageUrl("logos", shop.logo_path)} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-abyss/60 text-2xl">⚓</div>
                )}
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{shop.name}</h2>
                  <p className="text-foam/80">{shop.legal_name}</p>
                  <p className="text-sm text-foam/60">
                    {t.submittedOn} {dateFmt.format(new Date(shop.created_at))}
                  </p>
                </div>
              </div>

              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-foam/60">{t.siret}</dt>
                  <dd className="font-semibold">
                    {shop.siret}{" "}
                    <a
                      href={`https://annuaire-entreprises.data.gouv.fr/etablissement/${shop.siret}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-normal text-lagoon hover:underline"
                    >
                      ↗ {t.checkSiret}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-foam/60">{t.contact}</dt>
                  <dd className="break-all font-semibold">
                    {shop.contact_email} · {shop.phone}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-foam/60">{dict.cale.fields.address}</dt>
                  <dd className="font-semibold">
                    {shop.address_line}, {shop.postal_code} {shop.city}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-foam/60">{t.ships}</dt>
                  <dd className="font-semibold">{shop.ship_countries.map((c: string) => countries[c] ?? c).join(", ")}</dd>
                </div>
                {shop.description && (
                  <div className="sm:col-span-2">
                    <dt className="text-foam/60">{dict.cale.fields.description}</dt>
                    <dd className="whitespace-pre-line">{shop.description}</dd>
                  </div>
                )}
                {shop.review_note && (
                  <div className="sm:col-span-2">
                    <dt className="text-foam/60">{t.note}</dt>
                    <dd className="italic">« {shop.review_note} »</dd>
                  </div>
                )}
              </dl>

              <form action={reviewShop} className="mt-5 space-y-3 border-t border-white/10 pt-4">
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="shop_id" value={shop.id} />
                <input type="hidden" name="tab" value={tab} />
                <textarea name="note" rows={2} maxLength={500} placeholder={t.notePlaceholder} className={inputClass} />
                <div className="flex flex-wrap gap-2">
                  {(tab === "en_attente" || tab === "refuse" || tab === "suspendu") && (
                    <button name="decision" value="valide" className={`${decisionButton} bg-emerald-400 text-abyss hover:bg-emerald-300`}>
                      {tab === "en_attente" ? t.approve : t.reactivate}
                    </button>
                  )}
                  {tab === "en_attente" && (
                    <button name="decision" value="refuse" className={`${decisionButton} bg-red-400 text-abyss hover:bg-red-300`}>
                      {t.refuse}
                    </button>
                  )}
                  {tab === "valide" && (
                    <button name="decision" value="suspendu" className={`${decisionButton} bg-red-400 text-abyss hover:bg-red-300`}>
                      {t.suspend}
                    </button>
                  )}
                </div>
              </form>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
