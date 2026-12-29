import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../../dictionaries";
import { toggleAlert } from "./actions";
import ProductView from "./ProductView";

export const instant = false;

// Fiche produit publique (annonce en ligne d'un ponton validé — la base s'en assure).
export default async function ArticlePage({ params, searchParams }: PageProps<"/[lang]/article/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.pontons;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: listing } = await supabase
    .from("listings")
    .select("id, shop_id, category, title, brand, description, sale_terms, status, option1_name, option2_name, listing_variants(id, label, option1, option2, price_cents, stock, position), listing_photos(path, position, option_value)")
    .eq("id", id)
    .eq("status", "en_ligne")
    .maybeSingle();
  if (!listing || listing.listing_variants.length === 0) notFound();

  const [{ data: shop }, { data: category }, { data: claims }] = await Promise.all([
    supabase.from("shops_public").select("id, name, city, logo_path").eq("id", listing.shop_id).maybeSingle(),
    supabase.from("categories").select("slug, parent, name").eq("slug", listing.category).maybeSingle(),
    supabase.auth.getClaims(),
  ]);
  if (!shop) notFound();
  const userId = claims?.claims?.sub as string | undefined;

  const variants = [...listing.listing_variants].sort((a, b) => a.position - b.position);
  const photos = [...listing.listing_photos]
    .sort((a, b) => a.position - b.position)
    .map((p) => ({ url: publicStorageUrl("photos", p.path), value: p.option_value as string | null }));

  // Alertes déjà posées par ce client (et pas encore « de retour »).
  let alerted: string[] = [];
  if (userId) {
    const { data: alerts } = await supabase
      .from("stock_alerts")
      .select("variant_id")
      .eq("user_id", userId)
      .is("back_in_stock_at", null)
      .in("variant_id", variants.map((v) => v.id));
    alerted = (alerts ?? []).map((a) => a.variant_id);
  }

  const catName = category ? (category.name as Record<string, string>)[lang] ?? (category.name as Record<string, string>).fr : null;
  const alertMsg = { ok: t.alertDone, annulee: t.alertRemoved, erreur: dict.ponton.errors.generic }[String(query.alerte)] as string | undefined;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path={`/article/${listing.id}`} labels={{ ...dict.nav, language: dict.language }} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <nav className="text-sm text-foam/70">
          <Link href={`/${lang}/pontons`} className="text-lagoon hover:underline">
            {t.kicker}
          </Link>
          {category && catName && (
            <>
              {" › "}
              <Link href={`/${lang}/pontons?cat=${category.slug}`} className="text-lagoon hover:underline">
                {catName}
              </Link>
            </>
          )}
        </nav>

        {alertMsg && <Notice tone={query.alerte === "erreur" ? "error" : "info"}>{alertMsg}</Notice>}

        <ProductView
          photos={photos}
          alt={listing.title}
          initialId={typeof query.v === "string" ? query.v : undefined}
          lang={lang}
          listingId={listing.id}
          option1Name={listing.option1_name}
          option2Name={listing.option2_name}
          variants={variants}
          alerted={alerted}
          loggedIn={Boolean(userId)}
          ui={t}
          toggleAlert={toggleAlert}
          top={
            <>
              {listing.brand && <p className="text-sm font-semibold uppercase tracking-widest text-foam/70">{listing.brand}</p>}
              <h1 className="mt-1 text-3xl font-extrabold leading-tight">{listing.title}</h1>
              <Link href={`/${lang}/pontons/${shop.id}`} className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 py-1 pl-1 pr-4 text-sm hover:bg-white/10">
                {shop.logo_path ? (
                  <Image src={publicStorageUrl("logos", shop.logo_path)} alt="" width={28} height={28} className="h-7 w-7 rounded-full bg-white object-contain" />
                ) : (
                  <span>⚓</span>
                )}
                {t.soldBy} <strong>{shop.name}</strong> · {shop.city}
              </Link>
            </>
          }
          bottom={
            <>
              {listing.description && (
                <section className="mt-8">
                  <h2 className="font-bold">{t.description}</h2>
                  <p className="mt-2 whitespace-pre-line text-foam/85">{listing.description}</p>
                </section>
              )}
              {listing.sale_terms && (
                <section className="mt-6">
                  <h2 className="font-bold">{t.saleTerms}</h2>
                  <p className="mt-2 whitespace-pre-line text-sm text-foam/80">{listing.sale_terms}</p>
                </section>
              )}
              <p className="mt-6 text-sm text-foam/70">
                📦 {t.shippedBy} {shop.name} ({shop.city})
              </p>
            </>
          }
        />
      </main>
    </div>
  );
}
