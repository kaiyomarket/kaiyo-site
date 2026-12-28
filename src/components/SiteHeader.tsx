import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { localeNames, locales, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";

type Props = {
  lang: Locale;
  // Chemin de la page après la langue (ex. "/connexion"), pour garder la même page en changeant de langue.
  path?: string;
  labels: { account: string; login: string; language: string };
};

// En-tête commun à toutes les pages : logo, accès à « Mon Bateau » et choix de la langue.
const accountClass = "rounded-full bg-sand px-4 py-2 text-sm font-bold text-deep transition hover:bg-white";

// Bouton « Mon Bateau » ou « Monter à bord » : il dépend de la session, il s'affiche donc à part.
async function AccountLink({ lang, labels }: Pick<Props, "lang" | "labels">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);
  return (
    <Link href={isLoggedIn ? `/${lang}/mon-bateau` : `/${lang}/connexion`} className={accountClass}>
      ⚓ {isLoggedIn ? labels.account : labels.login}
    </Link>
  );
}

export default function SiteHeader({ lang, path = "", labels }: Props) {
  return (
    <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5">
      <Link href={`/${lang}`} className="flex items-center gap-3">
        <Image src="/kaiyo-logo.png" alt="Kaiyo" width={44} height={44} className="rounded-full ring-2 ring-white/30" priority />
        <span className="hidden text-xl font-extrabold tracking-[0.2em] sm:inline">KAIYO</span>
      </Link>

      <div className="flex items-center gap-2 sm:gap-4">
        <ul className="flex gap-0.5 text-sm" aria-label={labels.language}>
          {locales.map((l) => (
            <li key={l}>
              <Link
                href={`/${l}${path}`}
                hrefLang={l}
                title={localeNames[l]}
                className={`rounded-full px-2 py-1 font-semibold uppercase transition ${
                  l === lang ? "bg-white text-deep" : "text-white/80 hover:bg-white/15"
                }`}
              >
                {l}
              </Link>
            </li>
          ))}
        </ul>
        <Suspense
          fallback={
            <Link href={`/${lang}/connexion`} className={accountClass}>
              ⚓ {labels.login}
            </Link>
          }
        >
          <AccountLink lang={lang} labels={labels} />
        </Suspense>
      </div>
    </nav>
  );
}
