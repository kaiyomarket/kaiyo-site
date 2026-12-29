import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { type ListingStatus, statusBadge } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../../../dictionaries";
import { deleteListing, setListingStatus } from "../../actions";
import ListingForm, { type ListingData } from "../../ListingForm";
import PhotoManager from "../../PhotoManager";

export const instant = false;

const pill = "rounded-full px-5 py-2.5 text-sm font-bold transition";

export default async function AnnoncePage({ params, searchParams }: PageProps<"/[lang]/mon-ponton/annonce/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.ponton;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);
  const { data: shop } = await supabase.from("shops").select("id, status").eq("owner_id", auth.user.id).maybeSingle();
  if (shop?.status !== "valide") redirect(`/${lang}/mon-ponton`);

  const { data: listing } = await supabase
    .from("listings")
    .select("id, category, title, brand, description, sale_terms, status, option1_name, option2_name, listing_variants(id, label, option1, option2, price_cents, stock, weight_g, position), listing_photos(id, path, position, option_value)")
    .eq("id", id)
    .eq("shop_id", shop.id)
    .maybeSingle();
  if (!listing) notFound();

  const status = listing.status as ListingStatus;
  const ok = typeof query.ok === "string" ? (t.ok as Record<string, string>)[query.ok] : undefined;
  const err = typeof query.erreur === "string" ? (t.errors as Record<string, string>)[query.erreur] ?? t.errors.generic : undefined;
  const statusText = { en_ligne: t.publish.online, brouillon: t.publish.draft, retiree: t.publish.withdrawn }[status];

  const statusForm = (target: ListingStatus, label: string, style: string) => (
    <form action={setListingStatus}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="listing_id" value={listing.id} />
      <button name="status" value={target} className={`${pill} ${style}`}>
        {label}
      </button>
    </form>
  );

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path={`/mon-ponton/annonce/${id}`} labels={{ ...dict.nav, language: dict.language }} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <Link href={`/${lang}/mon-ponton`} className="text-sm text-lagoon hover:underline">
          {t.form.back}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t.form.titleEdit}</h1>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${statusBadge[status]}`}>{t.status[status]}</span>
        </div>

        {ok && <Notice tone="info">✅ {ok}</Notice>}
        {err && <Notice tone="error">{err}</Notice>}

        {/* Visibilité */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-deep/70 p-5 sm:p-6">
          <h2 className="text-lg font-bold">👁️ {t.publish.title}</h2>
          <p className="mt-1 text-sm text-foam/80">{statusText}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {status !== "en_ligne" && statusForm("en_ligne", `🚀 ${t.publish.publish}`, "bg-emerald-400 text-abyss hover:bg-emerald-300")}
            {status === "en_ligne" && statusForm("brouillon", t.publish.unpublish, "border border-white/20 hover:bg-white/10")}
            {status === "en_ligne" && statusForm("retiree", t.publish.withdraw, "border border-red-400/50 text-red-200 hover:bg-red-500/20")}
          </div>
        </section>

        {/* Photos */}
        <section id="photos" className="mt-6 scroll-mt-6 rounded-2xl border border-white/10 bg-deep/70 p-5 sm:p-6">
          <h2 className="text-lg font-bold">📷 {t.photos.title}</h2>
          <p className="mb-4 mt-1 text-xs text-foam/70">{t.photos.hint}</p>
          <PhotoManager
            listingId={listing.id}
            userId={auth.user.id}
            photos={listing.listing_photos}
            visualName={listing.option2_name ?? listing.option1_name}
            visualValues={[
              ...new Set(
                [...listing.listing_variants]
                  .sort((a, b) => a.position - b.position)
                  .map((v) => (listing.option2_name ? v.option2 : v.option1))
                  .filter((v): v is string => Boolean(v)),
              ),
            ]}
            ui={t.photos}
          />
        </section>

        <ListingForm lang={lang} dict={dict} listing={listing as ListingData} />

        {/* Suppression (à déplier, pour éviter les clics par erreur) */}
        <details className="mt-8 rounded-2xl border border-red-400/30 bg-red-500/5 p-5">
          <summary className="cursor-pointer font-semibold text-red-200">🗑️ {t.publish.delete}</summary>
          <p className="mt-3 text-sm text-foam/80">{t.publish.deleteWarning}</p>
          <form action={deleteListing} className="mt-3">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="listing_id" value={listing.id} />
            <button className={`${pill} bg-red-400 text-abyss hover:bg-red-300`}>{t.publish.deleteConfirm}</button>
          </form>
        </details>
      </main>
    </div>
  );
}
