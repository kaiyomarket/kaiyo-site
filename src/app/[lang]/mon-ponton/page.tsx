import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { mainPhoto } from "@/lib/catalog";
import { formatPrice, type ListingStatus, statusBadge } from "@/lib/listings";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../dictionaries";
import { adjustStock } from "./actions";

// Page personnelle du magasin : calculée à chaque visite.
export const instant = false;

const smallBtn = "rounded-full border border-white/15 px-3 py-1 text-xs font-semibold transition hover:bg-white/10";

export default async function MonPontonPage({ params, searchParams }: PageProps<"/[lang]/mon-ponton">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.ponton;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);
  const { data: shop } = await supabase.from("shops").select("id, name, status, logo_path").eq("owner_id", auth.user.id).maybeSingle();
  if (!shop || (shop.status !== "valide" && shop.status !== "suspendu")) redirect(`/${lang}/la-cale`);
  const canEdit = shop.status === "valide";

  const { data: listings } = await supabase
    .from("listings")
    .select("id, title, status, updated_at, listing_variants(id, label, price_cents, stock, position), listing_photos(path, position, option_value)")
    .eq("shop_id", shop.id)
    .order("updated_at", { ascending: false });

  // Clients qui attendent le retour d'une variante épuisée (alertes « Me prévenir »).
  const variantIds = (listings ?? []).flatMap((l) => l.listing_variants.map((v) => v.id));
  const { data: waitingRows } = variantIds.length
    ? await supabase.from("stock_alerts").select("variant_id").in("variant_id", variantIds).is("back_in_stock_at", null)
    : { data: [] as { variant_id: string }[] };
  const waiting = new Map<string, number>();
  for (const w of waitingRows ?? []) waiting.set(w.variant_id, (waiting.get(w.variant_id) ?? 0) + 1);

  const ok = typeof query.ok === "string" ? (t.ok as Record<string, string>)[query.ok] : undefined;
  const err = typeof query.erreur === "string" ? (t.errors as Record<string, string>)[query.erreur] ?? t.errors.generic : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/mon-ponton" labels={{ ...dict.nav, language: dict.language }} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            {shop.logo_path && (
              <Image src={publicStorageUrl("logos", shop.logo_path)} alt="" width={56} height={56} className="h-14 w-14 rounded-xl bg-white object-contain" />
            )}
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-foam/70">⚓ {t.kicker} · {shop.name}</p>
              <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
            </div>
          </div>
          {canEdit && (
            <Link href={`/${lang}/mon-ponton/annonce/nouvelle`} className="rounded-full bg-sand px-5 py-3 font-bold text-deep transition hover:bg-white">
              {t.newListing}
            </Link>
          )}
        </div>
        <p className="mt-3 text-foam/85">{t.intro}</p>

        {!canEdit && <Notice tone="error">{t.suspended}</Notice>}
        {ok && <Notice tone="info">✅ {ok}</Notice>}
        {err && <Notice tone="error">{err}</Notice>}

        <div className="mt-6 space-y-4">
          {(listings ?? []).length === 0 && (
            <p className="rounded-2xl border border-white/10 bg-deep/60 px-5 py-10 text-center text-foam/70">{t.none}</p>
          )}

          {(listings ?? []).map((l) => {
            const photo = mainPhoto(l.listing_photos);
            const variants = [...l.listing_variants].sort((a, b) => a.position - b.position);
            const status = l.status as ListingStatus;
            return (
              <article key={l.id} className="rounded-2xl border border-white/10 bg-deep/70 p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-abyss/60">
                    {photo ? (
                      <Image src={publicStorageUrl("photos", photo.path)} alt="" fill sizes="80px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center px-1 text-center text-xs text-foam/60">{t.noPhoto}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold">{l.title}</h2>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge[status]}`}>{t.status[status]}</span>
                    </div>
                    {canEdit && (
                      <Link href={`/${lang}/mon-ponton/annonce/${l.id}`} className="text-sm text-lagoon hover:underline">
                        ✏️ {t.edit}
                      </Link>
                    )}
                  </div>
                </div>

                {(() => {
                  const row = (v: (typeof variants)[number]) => (
                    <li key={v.id} id={`v-${v.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 font-semibold">{v.label}</span>
                      <span className="text-foam/80">{formatPrice(v.price_cents, lang)}</span>
                      <span className={v.stock === 0 ? "font-bold text-red-300" : "font-semibold"}>
                        {v.stock === 0 ? `⛔ ${t.soldOut}` : `${t.stock} : ${v.stock}`}
                      </span>
                      {(waiting.get(v.id) ?? 0) > 0 && (
                        <span className="rounded-full bg-sand/15 px-2.5 py-0.5 text-xs font-bold text-sand">
                          🔔 {waiting.get(v.id)} {waiting.get(v.id) === 1 ? t.waitingOne : t.waitingMany}
                        </span>
                      )}
                      {canEdit && (
                        <span className="flex flex-wrap items-center gap-1.5">
                          {v.stock > 0 && (
                            <>
                              <form action={adjustStock}>
                                <input type="hidden" name="lang" value={lang} />
                                <input type="hidden" name="variant_id" value={v.id} />
                                <button name="mode" value="moins" className={smallBtn}>
                                  {t.minusOne}
                                </button>
                              </form>
                              <form action={adjustStock}>
                                <input type="hidden" name="lang" value={lang} />
                                <input type="hidden" name="variant_id" value={v.id} />
                                <button name="mode" value="epuise" className={`${smallBtn} hover:bg-red-500/20`}>
                                  {t.markSoldOut}
                                </button>
                              </form>
                            </>
                          )}
                          <form action={adjustStock} className="flex items-center gap-1">
                            <input type="hidden" name="lang" value={lang} />
                            <input type="hidden" name="variant_id" value={v.id} />
                            <input type="hidden" name="mode" value="ajout" />
                            <input
                              name="qty"
                              type="number"
                              min={1}
                              max={10000}
                              required
                              placeholder={t.restockPlaceholder}
                              aria-label={t.restock}
                              className="w-16 rounded-full border border-white/15 bg-abyss/60 px-2 py-1 text-xs"
                            />
                            <button className={`${smallBtn} border-emerald-400/40 text-emerald-200 hover:bg-emerald-400/20`}>+ {t.restock}</button>
                          </form>
                        </span>
                      )}
                    </li>
                  );
                  return (
                    <>
                      <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">{variants.slice(0, 8).map(row)}</ul>
                      {variants.length > 8 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-sm text-lagoon hover:underline">
                            {t.moreBefore} {variants.length - 8} {t.moreAfter}
                          </summary>
                          <ul className="mt-2 divide-y divide-white/10 rounded-xl border border-white/10">{variants.slice(8).map(row)}</ul>
                        </details>
                      )}
                    </>
                  );
                })()}
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
