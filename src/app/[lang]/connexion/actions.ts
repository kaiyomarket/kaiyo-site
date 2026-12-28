"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";

// Traduit les codes d'erreur de Supabase en codes courts affichés par la page.
function errorKey(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "invalid";
    case "email_not_confirmed":
      return "notConfirmed";
    case "weak_password":
      return "weakPassword";
    case "user_already_exists":
    case "email_exists":
      return "exists";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "tooMany";
    default:
      return "generic";
  }
}

// Règle des mots de passe (la même est imposée par Supabase) : 10 caractères, majuscule, minuscule, chiffre.
const PASSWORD_MIN_LENGTH = 10;
function isStrongPassword(password: string) {
  return (
    password.length >= PASSWORD_MIN_LENGTH &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

function readLang(formData: FormData) {
  const lang = String(formData.get("lang") ?? "fr");
  return hasLocale(lang) ? lang : "fr";
}

export async function signIn(formData: FormData) {
  const lang = readLang(formData);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/${lang}/connexion?erreur=${errorKey(error.code)}`);

  redirect(`/${lang}/mon-bateau`);
}

export async function signUp(formData: FormData) {
  const lang = readLang(formData);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 60);

  if (!isStrongPassword(password)) redirect(`/${lang}/connexion?mode=inscription&erreur=weakPassword`);

  // Adresse du site, pour le lien de confirmation envoyé par e-mail.
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, locale: lang },
      emailRedirectTo: `${origin}/auth/callback?next=/${lang}/mon-bateau`,
    },
  });

  if (error) redirect(`/${lang}/connexion?mode=inscription&erreur=${errorKey(error.code)}`);
  // Supabase ne signale pas un e-mail déjà inscrit : le compte renvoyé n'a alors aucune identité.
  if (data.user && data.user.identities?.length === 0) {
    redirect(`/${lang}/connexion?erreur=exists`);
  }

  redirect(`/${lang}/connexion?mode=inscription&ok=email`);
}

export async function signOut(formData: FormData) {
  const lang = readLang(formData);
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${lang}`);
}
