import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClass, inputClass, Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { SHIP_COUNTRIES, type ShopStatus } from "@/lib/shops";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../dictionaries";
import { saveShop } from "./actions";

// Page personnelle (dépend de la session) : calculée à chaque visite.
export const instant = false;

const statusStyle: Record<ShopStatus, string> = {
  en_attente: "border-sand/40 bg-sand/10",
  valide: "border-emerald-400/40 bg-emerald-400/10",
  refuse: "border-red-400/40 bg-red-500/10",
  suspendu: "border-red-400/40 bg-red-500/10",
};

export default async function LaCalePage({ params, searchParams }: PageProps<"/[lang]/la-cale">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.cale;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);

  const { data: shop } = await supabase
    .from("shops")
    .select("name, legal_name, siret, address_line, postal_code, city, phone, contact_email, description, logo_path, ship_countries, status, review_note")
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const status = shop?.status as ShopStatus | undefined;
  const canEdit = !shop || status === "en_attente" || status === "refuse";
  const errors = t.errors as Record<string, string>;
  const errorCode = typeof query.erreur === "string" ? query.erreur : undefined;
  const countries = dict.countries as Record<string, string>;
  const statusText = status ? (t.status as Record<ShopStatus, { title: string; text: string }>)[status] : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/la-cale" labels={{ ...dict.nav, language: dict.language }} />

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-foam/70">⚓ {t.kicker}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-3 text-foam/85">{t.intro}</p>

        {query.ok === "envoye" && shop?.status === "en_attente" && <Notice tone="info">✅ {t.sent}</Notice>}
        {errorCode && <Notice tone="error">{errors[errorCode] ?? errors.generic}</Notice>}

        {shop && statusText && (
          <section className={`mt-6 rounded-2xl border p-5 ${statusStyle[status!]}`}>
            <div className="flex items-center gap-4">
              {shop.logo_path && (
                <Image src={publicStorageUrl("logos", shop.logo_path)} alt="" width={56} height={56} className="h-14 w-14 rounded-xl bg-white object-contain" />
              )}
              <div>
                <p className="text-lg font-bold">{shop.name}</p>
                <p className="font-semibold">{statusText.title}</p>
              </div>
            </div>
            <p className="mt-3 text-foam/85">{statusText.text}</p>
            {status === "valide" && (
              <Link href={`/${lang}/mon-ponton`} className="mt-4 inline-block rounded-full bg-sand px-5 py-2.5 font-bold text-deep transition hover:bg-white">
                {t.goPonton}
              </Link>
            )}
            {shop.review_note && (status === "refuse" || status === "suspendu") && (
              <p className="mt-2 rounded-xl bg-abyss/50 px-4 py-3 italic">« {shop.review_note} »</p>
            )}
          </section>
        )}

        {canEdit && (
          <form action={saveShop} className="mt-8 space-y-5 rounded-2xl border border-white/10 bg-deep/70 p-6 sm:p-8">
            <input type="hidden" name="lang" value={lang} />
            <p className="rounded-xl bg-lagoon/10 px-4 py-3 text-sm text-foam/85">🇫🇷 {t.onlyFrance}</p>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                {t.fields.name} *
                <input name="name" required minLength={2} maxLength={80} defaultValue={shop?.name ?? ""} className={inputClass} />
              </label>
              <label className="block text-sm font-semibold">
                {t.fields.legalName} *
                <input name="legal_name" required minLength={2} maxLength={120} defaultValue={shop?.legal_name ?? ""} className={inputClass} />
              </label>
            </div>

            <label className="block text-sm font-semibold">
              {t.fields.siret} *
              <input name="siret" required inputMode="numeric" pattern="[0-9 ]{14,17}" maxLength={17} defaultValue={shop?.siret ?? ""} className={inputClass} />
            </label>

            <label className="block text-sm font-semibold">
              {t.fields.address} *
              <input name="address_line" required minLength={3} maxLength={160} autoComplete="street-address" defaultValue={shop?.address_line ?? ""} className={inputClass} />
            </label>

            <div className="grid gap-5 sm:grid-cols-[10rem_1fr]">
              <label className="block text-sm font-semibold">
                {t.fields.postalCode} *
                <input name="postal_code" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" defaultValue={shop?.postal_code ?? ""} className={inputClass} />
              </label>
              <label className="block text-sm font-semibold">
                {t.fields.city} *
                <input name="city" required minLength={2} maxLength={80} autoComplete="address-level2" defaultValue={shop?.city ?? ""} className={inputClass} />
              </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold">
                {t.fields.phone} *
                <input name="phone" type="tel" required minLength={6} maxLength={25} autoComplete="tel" defaultValue={shop?.phone ?? ""} className={inputClass} />
              </label>
              <label className="block text-sm font-semibold">
                {t.fields.contactEmail} *
                <input name="contact_email" type="email" required maxLength={120} defaultValue={shop?.contact_email ?? auth.user.email ?? ""} className={inputClass} />
              </label>
            </div>

            <label className="block text-sm font-semibold">
              {t.fields.description}
              <textarea name="description" rows={4} maxLength={1000} defaultValue={shop?.description ?? ""} className={inputClass} />
            </label>

            <fieldset>
              <legend className="text-sm font-semibold">{t.fields.shipCountries} *</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SHIP_COUNTRIES.map((code) => (
                  <label key={code} className="flex items-center gap-2 rounded-xl border border-white/10 bg-abyss/40 px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      name="ship_countries"
                      value={code}
                      defaultChecked={shop ? shop.ship_countries.includes(code) : code === "FR"}
                      className="h-4 w-4 accent-lagoon"
                    />
                    {countries[code]}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block text-sm font-semibold">
              {t.fields.logo}
              <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-sand file:px-4 file:py-2 file:font-bold file:text-deep" />
            </label>

            <button type="submit" className={buttonClass}>
              {shop ? t.resubmit : t.submit}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
