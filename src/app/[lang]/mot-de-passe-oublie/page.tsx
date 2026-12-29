import Link from "next/link";
import { notFound } from "next/navigation";
import AuthCard, { buttonClass, inputClass, Notice } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { requestPasswordReset } from "../connexion/actions";
import { getDictionary } from "../dictionaries";

// Le contenu dépend de l'adresse (message envoyé, erreur) : calculé à chaque visite.
export const instant = false;

export default async function MotDePasseOubliePage({ params, searchParams }: PageProps<"/[lang]/mot-de-passe-oublie">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const query = await searchParams;

  const errors = { ...dict.auth.errors, ...dict.auth.pwErrors } as Record<string, string>;
  const errorCode = typeof query.erreur === "string" ? query.erreur : undefined;
  const sent = query.ok === "email";

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/mot-de-passe-oublie" labels={{ ...dict.nav, language: dict.language }} />
      <AuthCard title={dict.auth.forgot.title} subtitle={dict.auth.forgot.subtitle}>
        {errorCode && <Notice tone="error">{errors[errorCode] ?? errors.generic}</Notice>}
        {sent ? (
          <Notice tone="info">📬 {dict.auth.forgot.sent}</Notice>
        ) : (
          <form action={requestPasswordReset} className="mt-6 space-y-4">
            <input type="hidden" name="lang" value={lang} />
            <label className="block text-sm font-semibold">
              {dict.auth.email}
              <input name="email" type="email" required autoComplete="email" className={inputClass} />
            </label>
            <button type="submit" className={buttonClass}>
              {dict.auth.forgot.button}
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-sm">
          <Link href={`/${lang}/connexion`} className="font-semibold text-lagoon hover:underline">
            {dict.auth.forgot.back}
          </Link>
        </p>
      </AuthCard>
    </div>
  );
}
