import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../../../dictionaries";
import ListingForm from "../../ListingForm";

export const instant = false;

export default async function NouvelleAnnoncePage({ params, searchParams }: PageProps<"/[lang]/mon-ponton/annonce/nouvelle">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.ponton;
  const query = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);
  const { data: shop } = await supabase.from("shops").select("status").eq("owner_id", auth.user.id).maybeSingle();
  if (shop?.status !== "valide") redirect(`/${lang}/mon-ponton`);

  const err = typeof query.erreur === "string" ? (t.errors as Record<string, string>)[query.erreur] ?? t.errors.generic : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/mon-ponton/annonce/nouvelle" labels={{ ...dict.nav, language: dict.language }} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-6 sm:pt-10">
        <Link href={`/${lang}/mon-ponton`} className="text-sm text-lagoon hover:underline">
          {t.form.back}
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{t.form.titleNew}</h1>
        {err && <Notice tone="error">{err}</Notice>}
        <ListingForm lang={lang} dict={dict} />
      </main>
    </div>
  );
}
