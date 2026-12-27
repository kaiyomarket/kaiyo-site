import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale, localeNames, locales } from "@/i18n";
import PortIcon from "@/components/PortIcon";
import { getDictionary } from "./dictionaries";

const CONTACT_EMAIL = "kaiyomarket66@gmail.com";
const INSTAGRAM_URL = "https://www.instagram.com/kaiyomarket";
const TIKTOK_URL = "https://www.tiktok.com/@kaiyomarket";

function Waves() {
  // Deux couches de vagues qui défilent : le rappel de la mer sur chaque page.
  const path =
    "M0 40 C 150 80 350 0 500 40 C 650 80 850 0 1000 40 C 1150 80 1350 0 1500 40 C 1650 80 1850 0 2000 40 V 120 H 0 Z";
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden" aria-hidden>
      <svg className="wave-slow absolute bottom-0 h-24 w-[200%] opacity-40" viewBox="0 0 2000 120" preserveAspectRatio="none">
        <path d={path} fill="#12619c" />
      </svg>
      <svg className="wave absolute bottom-0 h-16 w-[200%]" viewBox="0 0 2000 120" preserveAspectRatio="none">
        <path d={path} fill="#061d33" />
      </svg>
    </div>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      {/* Entrée du port */}
      <header className="relative overflow-hidden bg-gradient-to-b from-deep via-sea to-lagoon pb-32">
        <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link href={`/${lang}`} className="flex items-center gap-3">
            <Image src="/kaiyo-logo.png" alt="Kaiyo" width={44} height={44} className="rounded-full ring-2 ring-white/30" priority />
            <span className="text-xl font-extrabold tracking-[0.2em]">KAIYO</span>
          </Link>
          <ul className="flex gap-1 text-sm" aria-label={dict.language}>
            {locales.map((l) => (
              <li key={l}>
                <Link
                  href={`/${l}`}
                  hrefLang={l}
                  title={localeNames[l]}
                  className={`rounded-full px-2.5 py-1 font-semibold uppercase transition ${
                    l === lang ? "bg-white text-deep" : "text-white/80 hover:bg-white/15"
                  }`}
                >
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mx-auto max-w-3xl px-5 pt-12 text-center sm:pt-20">
          <span className="inline-block rounded-full bg-sand px-4 py-1 text-sm font-bold text-deep">
            {dict.badge}
          </span>
          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.25em] text-foam/80">
            {dict.hero.kicker}
          </p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-6xl">
            {dict.hero.title}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-foam/90 sm:text-xl">
            {dict.hero.subtitle}
          </p>
        </div>
        <Waves />
      </header>

      <main className="flex-1">
        {/* Les zones du port */}
        <section className="mx-auto max-w-5xl px-5 py-16">
          <h2 className="text-center text-2xl font-bold sm:text-3xl">{dict.zonesTitle}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {dict.zones.map((zone) => (
              <article key={zone.title} className="rounded-2xl border border-white/10 bg-deep/60 p-6 shadow-lg shadow-black/20">
                <div className="inline-flex rounded-xl bg-lagoon/15 p-3 text-lagoon">
                  <PortIcon name={zone.icon} />
                </div>
                <h3 className="mt-4 text-xl font-bold text-lagoon">{zone.title}</h3>
                <p className="mt-2 text-foam/85">{zone.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Appel aux magasins et fabricants */}
        <section className="mx-auto max-w-5xl px-5 pb-16">
          <div className="rounded-3xl bg-sand px-6 py-10 text-center text-deep sm:px-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{dict.pro.title}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-lg">{dict.pro.text}</p>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Kaiyo`}
              className="mt-6 inline-block rounded-full bg-deep px-7 py-3 font-bold text-white transition hover:bg-sea"
            >
              {dict.pro.button}
            </a>
          </div>
        </section>

        {/* Réseaux sociaux */}
        <section className="px-5 pb-16 text-center">
          <p className="font-semibold text-foam/80">{dict.follow}</p>
          <div className="mt-4 flex justify-center gap-3">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-5 py-2 font-semibold hover:bg-white/10">
              Instagram
            </a>
            <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-5 py-2 font-semibold hover:bg-white/10">
              TikTok
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 px-5 py-6 text-center text-sm text-foam/60">
        {dict.footer}
      </footer>
    </>
  );
}
