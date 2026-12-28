import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Lien de confirmation reçu par e-mail : on ouvre la session puis on envoie vers « Mon Bateau ».
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/fr/mon-bateau";
  // Sécurité : on n'accepte qu'une adresse interne au site.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/fr/mon-bateau";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }

  const lang = safeNext.split("/")[1] || "fr";
  return NextResponse.redirect(`${origin}/${lang}/connexion?erreur=lien`);
}
