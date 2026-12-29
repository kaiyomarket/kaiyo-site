"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";

// Traduit les codes d'erreur de Supabase en codes courts affichés par les pages.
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
    case "same_password":
      return "same";
    case "reauthentication_needed":
    case "session_not_found":
      return "reauth";
    default:
      // Mot de passe actuel refusé (le code exact dépend de la version de Supabase).
      if (code && code.includes("current_password")) return "currentWrong";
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

// Adresse du site, pour les liens envoyés par e-mail (Supabase n'accepte que les adresses autorisées).
async function siteOrigin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

export async function signIn(formData: FormData) {
  const lang = readLang(formData);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/${lang}/connexion?erreur=${errorKey(error.code)}`);

  // Ancien mot de passe qui ne respecte plus la règle : on invite à le changer.
  if (data.weakPassword) redirect(`/${lang}/mon-bateau?faible=1#mot-de-passe`);
  redirect(`/${lang}/mon-bateau`);
}

export async function signUp(formData: FormData) {
  const lang = readLang(formData);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const displayName = String(formData.get("display_name") ?? "").trim().slice(0, 60);

  if (!isStrongPassword(password)) redirect(`/${lang}/connexion?mode=inscription&erreur=weakPassword`);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, locale: lang },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/${lang}/mon-bateau`,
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

// Mot de passe oublié : envoie un lien par e-mail. On affiche toujours le même message,
// qu'un compte existe ou non, pour ne pas révéler qui est inscrit.
export async function requestPasswordReset(formData: FormData) {
  const lang = readLang(formData);
  const email = String(formData.get("email") ?? "").trim();

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/${lang}/nouveau-mot-de-passe`,
  });
  if (error && errorKey(error.code) === "tooMany") {
    redirect(`/${lang}/mot-de-passe-oublie?erreur=tooMany`);
  }

  redirect(`/${lang}/mot-de-passe-oublie?ok=email`);
}

// Après le lien reçu par e-mail : la personne est connectée, elle choisit un nouveau mot de passe.
export async function setNewPassword(formData: FormData) {
  const lang = readLang(formData);
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const back = `/${lang}/nouveau-mot-de-passe`;

  if (password !== confirm) redirect(`${back}?erreur=mismatch`);
  if (!isStrongPassword(password)) redirect(`${back}?erreur=weakPassword`);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect(`${back}?erreur=${errorKey(error.code)}`);

  redirect(`/${lang}/mon-bateau?ok=motdepasse`);
}

// Depuis « Mon Bateau » : changement en connaissant l'ancien mot de passe (exigé par nos réglages Supabase).
export async function changePassword(formData: FormData) {
  const lang = readLang(formData);
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const back = `/${lang}/mon-bateau`;

  if (password !== confirm) redirect(`${back}?erreur=mismatch#mot-de-passe`);
  if (!isStrongPassword(password)) redirect(`${back}?erreur=weakPassword#mot-de-passe`);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password, current_password: current });
  if (error) redirect(`${back}?erreur=${errorKey(error.code)}#mot-de-passe`);

  redirect(`${back}?ok=motdepasse`);
}
