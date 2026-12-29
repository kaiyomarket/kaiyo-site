import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { CARD_SELECT, cleanQuery, toCards } from "@/lib/catalog";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../dictionaries";

export const instant = false;

const PAGE_SIZE = 24;
const chip = "whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition";

export default async function PontonsPage({ params, searchParams }: PageProps<"/[lang]/pontons">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.pontons;
  const query = await searchParams;
  const q = cleanQuery(query.q);
  const page = Math.max(1, Math.min(100, Number(query.page) || 1));

  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("slug, parent, position, name").order("position");
  const all = categories ?? [];
  const nameOf = (c: { name: Record<string, string> }) => c.name[lang] ?? c.name.fr;
  const current = all.find((c) => c.slug === query.cat);
  const top = current ? (current.parent ? all.find((c) => c.slug === current.parent) : current) : undefined;
  const subs = top ? all.filter((c) => c.parent === top.slug) : [];
  // Une catégorie principale inclut toutes ses sous-catégories.
  const catFilter = current ? (current.parent ? [current.slug] : [current.slug, ...subs.map((s) => s.slug)]) : null;

  let listingsQuery = supabase
    .from("listings")
    .select(CARD_SELECT, { count: "exact" })
    .eq("status", "en_ligne")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (catFilter) listingsQuery = listingsQuery.in("category", catFilter);
  if (q) listingsQuery = listingsQuery.or(`title.ilike.%${q}%,brand.ilike.%${q}%`);
  const { data: rows, count } = await listingsQuery;
  const cards = await toCards(supabase, rows ?? []);
  const total = count ?? 0;

  const { data: shops } = await supabase.from("shops_public").select("id, name, city, logo_path").order("name");

  const link = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { cat: current?.slug, q: q || undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return `/${lang}/pontons${s ? `?${s}` : ""}`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/pontons" labels={{ ...dict.nav, language: dict.language }} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-foam/70">🌊 {t.kicker}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-3 text-foam/85">{t.intro}</p>

        <form action={`/${lang}/pontons`} className="mt-6 flex gap-2">
          {current && <input type="hidden" name="cat" value={current.slug} />}
          <input
            name="q"
            type="search"
            defaultValue={q}
            maxLength={60}
            placeholder={t.searchPlaceholder}
            aria-label={t.search}
            className="min-w-0 flex-1 rounded-full border border-white/15 bg-abyss/60 px-5 py-3 text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none"
          />
          <button className="rounded-full bg-sand px-6 py-3 font-bold text-deep transition hover:bg-white">🔍 {t.search}</button>
        </form>

        {/* Catégories principales, puis sous-catégories de la catégorie choisie */}
        <nav className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-2" aria-label={t.kicker}>
          <Link href={link({ cat: undefined, page: undefined })} className={`${chip} ${!current ? "bg-sand text-deep" : "border border-white/20 hover:bg-white/10"}`}>
            {t.all}
          </Link>
          {all
            .filter((c) => !c.parent)
            .map((c) => (
              <Link key={c.slug} href={link({ cat: c.slug, page: undefined })} className={`${chip} ${top?.slug === c.slug ? "bg-sand text-deep" : "border border-white/20 hover:bg-white/10"}`}>
                {nameOf(c)}
              </Link>
            ))}
        </nav>
        {subs.length > 0 && (
          <nav className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-2">
            {subs.map((c) => (
              <Link key={c.slug} href={link({ cat: c.slug, page: undefined })} className={`${chip} py-1.5 text-xs ${current?.slug === c.slug ? "bg-lagoon text-abyss" : "border border-white/15 text-foam/85 hover:bg-white/10"}`}>
                {nameOf(c)}
              </Link>
            ))}
          </nav>
        )}

        <p className="mt-4 text-sm text-foam/70">
          {total} {total > 1 ? t.resultsMany : t.resultsOne}
        </p>

        {cards.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-white/10 bg-deep/60 px-5 py-10 text-center text-foam/70">{t.none}</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {cards.map((card) => (
              <ListingCard key={card.id} lang={lang} card={card} ui={t} />
            ))}
          </div>
        )}

        {total > PAGE_SIZE && (
          <div className="mt-6 flex justify-between">
            {page > 1 ? <Link href={link({ page: String(page - 1) })} className="text-lagoon hover:underline">{t.prev}</Link> : <span />}
            {page * PAGE_SIZE < total && <Link href={link({ page: String(page + 1) })} className="text-lagoon hover:underline">{t.next}</Link>}
          </div>
        )}

        {/* Les magasins */}
        {(shops ?? []).length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-bold">⚓ {t.shopsTitle}</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(shops ?? []).map((s) => (
                <Link key={s.id} href={`/${lang}/pontons/${s.id}`} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-deep/70 p-3 transition hover:border-lagoon/60">
                  {s.logo_path ? (
                    <Image src={publicStorageUrl("logos", s.logo_path)} alt="" width={48} height={48} className="h-12 w-12 rounded-xl bg-white object-contain" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-abyss/60 text-xl">⚓</span>
                  )}
                  <span>
                    <span className="block font-semibold">{s.name}</span>
                    <span className="block text-sm text-foam/70">{s.city}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
