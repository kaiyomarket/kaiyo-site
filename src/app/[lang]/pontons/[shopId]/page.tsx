import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { CARD_SELECT, toCards } from "@/lib/catalog";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../../dictionaries";

export const instant = false;

// Page publique d'un ponton (magasin validé) et de ses articles en ligne.
export default async function PontonPage({ params }: PageProps<"/[lang]/pontons/[shopId]">) {
  const { lang, shopId } = await params;
  if (!hasLocale(lang) || !/^[0-9a-f-]{36}$/i.test(shopId)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.pontons;
  const countries = dict.countries as Record<string, string>;

  const supabase = await createClient();
  const { data: shop } = await supabase.from("shops_public").select("id, name, city, description, logo_path, ship_countries").eq("id", shopId).maybeSingle();
  if (!shop) notFound();

  const { data: rows } = await supabase.from("listings").select(CARD_SELECT).eq("shop_id", shop.id).eq("status", "en_ligne").order("created_at", { ascending: false });
  const cards = await toCards(supabase, rows ?? []);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path={`/pontons/${shop.id}`} labels={{ ...dict.nav, language: dict.language }} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <Link href={`/${lang}/pontons`} className="text-sm text-lagoon hover:underline">
          {t.allPontoons}
        </Link>

        <section className="mt-4 flex flex-col gap-5 rounded-3xl border border-white/10 bg-deep/70 p-6 sm:flex-row sm:items-center">
          {shop.logo_path ? (
            <Image src={publicStorageUrl("logos", shop.logo_path)} alt="" width={96} height={96} className="h-24 w-24 rounded-2xl bg-white object-contain" />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-abyss/60 text-4xl">⚓</span>
          )}
          <div>
            <h1 className="text-3xl font-extrabold">{shop.name}</h1>
            <p className="text-foam/80">📍 {shop.city}</p>
            <p className="mt-1 text-sm text-foam/70">
              📦 {t.shipsTo} : {shop.ship_countries.map((c: string) => countries[c] ?? c).join(", ")}
            </p>
            {shop.description && <p className="mt-3 whitespace-pre-line text-foam/85">{shop.description}</p>}
          </div>
        </section>

        <h2 className="mt-8 text-xl font-bold">{t.shopListings}</h2>
        {cards.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-white/10 bg-deep/60 px-5 py-10 text-center text-foam/70">{t.none}</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {cards.map((card) => (
              <ListingCard key={card.id} lang={lang} card={card} ui={t} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
