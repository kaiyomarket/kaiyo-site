import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, locales, type Locale } from "./i18n";

// Choisit la langue du visiteur à partir de son navigateur (en-tête Accept-Language).
function getLocale(request: NextRequest): Locale {
  const header = request.headers.get("accept-language") ?? "";
  const preferred = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of preferred) {
    if (hasLocale(lang)) return lang;
  }
  return defaultLocale;
}

// Rafraîchit la session Supabase (cookies) à chaque visite, pour rester connecté.
async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  await supabase.auth.getClaims();
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Les routes techniques de connexion (/auth/...) n'ont pas de langue.
  const isAuthRoute = pathname.startsWith("/auth/");
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`,
  );

  if (!isAuthRoute && !pathnameHasLocale) {
    // Pas de langue dans l'adresse : on redirige vers /fr, /es, /it ou /en.
    request.nextUrl.pathname = `/${getLocale(request)}${pathname}`;
    return NextResponse.redirect(request.nextUrl);
  }

  return refreshSession(request);
}

export const config = {
  // On ignore les fichiers internes de Next.js et les fichiers statiques (images, icônes…).
  matcher: ["/((?!_next|.*\\..*).*)"],
};
