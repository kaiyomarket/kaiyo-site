import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "../dictionaries";
import { signIn, signUp } from "./actions";

const inputClass =
  "mt-1 w-full rounded-xl border border-white/15 bg-abyss/60 px-4 py-3 text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none";

// Page personnelle (dépend de la session) : elle est calculée à chaque visite.
export const instant = false;

export default async function ConnexionPage({ params, searchParams }: PageProps<"/[lang]/connexion">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const query = await searchParams;

  // Déjà connecté : direction « Mon Bateau ».
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect(`/${lang}/mon-bateau`);

  const isSignup = query.mode === "inscription";
  const errorCode = typeof query.erreur === "string" ? query.erreur : undefined;
  const errors = dict.auth.errors as Record<string, string>;
  const errorMessage = errorCode ? errors[errorCode] ?? errors.generic : undefined;
  const emailSent = query.ok === "email";

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-deep via-sea/60 to-abyss">
      <SiteHeader lang={lang} path="/connexion" labels={{ ...dict.nav, language: dict.language }} />

      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:pt-12">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-deep/70 p-7 shadow-2xl shadow-black/30 sm:p-9">
          <h1 className="text-3xl font-extrabold">{isSignup ? dict.auth.signupTitle : dict.auth.loginTitle}</h1>
          <p className="mt-2 text-foam/80">{isSignup ? dict.auth.signupSubtitle : dict.auth.loginSubtitle}</p>

          {errorMessage && (
            <p role="alert" className="mt-5 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">
              {errorMessage}
            </p>
          )}

          {emailSent ? (
            <p className="mt-6 rounded-xl bg-lagoon/15 px-4 py-4 text-foam">📬 {dict.auth.checkEmail}</p>
          ) : (
            <form action={isSignup ? signUp : signIn} className="mt-6 space-y-4">
              <input type="hidden" name="lang" value={lang} />
              {isSignup && (
                <label className="block text-sm font-semibold">
                  {dict.auth.name}
                  <input name="display_name" type="text" maxLength={60} autoComplete="given-name" className={inputClass} />
                </label>
              )}
              <label className="block text-sm font-semibold">
                {dict.auth.email}
                <input name="email" type="email" required autoComplete="email" className={inputClass} />
              </label>
              <label className="block text-sm font-semibold">
                {dict.auth.password}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={isSignup ? 10 : undefined}
                  pattern={isSignup ? "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{10,}" : undefined}
                  title={isSignup ? dict.auth.passwordHint : undefined}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  className={inputClass}
                />
                {isSignup && <span className="mt-1 block text-xs font-normal text-foam/60">{dict.auth.passwordHint}</span>}
              </label>
              {!isSignup && (
                <p className="-mt-2 text-right text-sm">
                  <Link href={`/${lang}/mot-de-passe-oublie`} className="text-lagoon hover:underline">
                    {dict.auth.forgotLink}
                  </Link>
                </p>
              )}
              <button type="submit" className="w-full rounded-full bg-sand py-3 font-bold text-deep transition hover:bg-white">
                {isSignup ? dict.auth.signupButton : dict.auth.loginButton}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm">
            <Link
              href={isSignup ? `/${lang}/connexion` : `/${lang}/connexion?mode=inscription`}
              className="font-semibold text-lagoon hover:underline"
            >
              {isSignup ? dict.auth.toLogin : dict.auth.toSignup}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
