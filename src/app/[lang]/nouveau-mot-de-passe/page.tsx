import { notFound, redirect } from "next/navigation";
import AuthCard, { buttonClass, inputClass, Notice, strongPasswordProps } from "@/components/AuthCard";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { setNewPassword } from "../connexion/actions";
import { getDictionary } from "../dictionaries";

// Page ouverte depuis le lien « mot de passe oublié » : elle dépend de la session, calculée à chaque visite.
export const instant = false;

export default async function NouveauMotDePassePage({ params, searchParams }: PageProps<"/[lang]/nouveau-mot-de-passe">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const query = await searchParams;

  // Sans session (lien expiré ou déjà utilisé), on renvoie vers la demande d'un nouveau lien.
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/${lang}/mot-de-passe-oublie?erreur=expired`);

  const errors = { ...dict.auth.errors, ...dict.auth.pwErrors } as Record<string, string>;
  const errorCode = typeof query.erreur === "string" ? query.erreur : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/nouveau-mot-de-passe" labels={{ ...dict.nav, language: dict.language }} />
      <AuthCard title={dict.auth.newPassword.title} subtitle={dict.auth.newPassword.subtitle}>
        {errorCode && <Notice tone="error">{errors[errorCode] ?? errors.generic}</Notice>}
        <form action={setNewPassword} className="mt-6 space-y-4">
          <input type="hidden" name="lang" value={lang} />
          <label className="block text-sm font-semibold">
            {dict.auth.change.new}
            <input name="password" type="password" title={dict.auth.passwordHint} className={inputClass} {...strongPasswordProps} />
            <span className="mt-1 block text-xs font-normal text-foam/60">{dict.auth.passwordHint}</span>
          </label>
          <label className="block text-sm font-semibold">
            {dict.auth.change.confirm}
            <input name="confirm" type="password" className={inputClass} {...strongPasswordProps} />
          </label>
          <button type="submit" className={buttonClass}>
            {dict.auth.newPassword.button}
          </button>
        </form>
      </AuthCard>
    </div>
  );
}
