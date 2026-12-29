"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { SHIP_COUNTRIES, type ShipCountry } from "@/lib/shops";
import { isValidSiret, normalizeSiret } from "@/lib/siret";
import { createClient } from "@/lib/supabase/server";

const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const LOGO_MAX_BYTES = 2 * 1024 * 1024;

const text = (formData: FormData, key: string, max: number) =>
  String(formData.get(key) ?? "").trim().slice(0, max);

// Inscription ou correction d'un ponton (tant qu'il n'est pas validé).
export async function saveShop(formData: FormData) {
  const rawLang = String(formData.get("lang") ?? "fr");
  const lang = hasLocale(rawLang) ? rawLang : "fr";
  const back = `/${lang}/la-cale`;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);

  const fields = {
    name: text(formData, "name", 80),
    legal_name: text(formData, "legal_name", 120),
    siret: normalizeSiret(text(formData, "siret", 20)),
    address_line: text(formData, "address_line", 160),
    postal_code: text(formData, "postal_code", 5),
    city: text(formData, "city", 80),
    phone: text(formData, "phone", 25),
    contact_email: text(formData, "contact_email", 120),
    description: text(formData, "description", 1000) || null,
    ship_countries: formData
      .getAll("ship_countries")
      .map(String)
      .filter((c): c is ShipCountry => (SHIP_COUNTRIES as readonly string[]).includes(c)),
  };

  // Vérifications avant d'envoyer à la base (la base revérifie de son côté).
  const required = [fields.name, fields.legal_name, fields.siret, fields.address_line, fields.postal_code, fields.city, fields.phone, fields.contact_email];
  if (required.some((v) => v.length < 2)) redirect(`${back}?erreur=missing`);
  if (!isValidSiret(fields.siret)) redirect(`${back}?erreur=siret`);
  if (!/^[0-9]{5}$/.test(fields.postal_code)) redirect(`${back}?erreur=postalCode`);
  if (fields.ship_countries.length === 0) redirect(`${back}?erreur=countries`);

  // Logo facultatif : déposé dans le dossier du magasin (règle de sécurité du stockage).
  let logo_path: string | undefined;
  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    const ext = LOGO_TYPES[logo.type];
    if (!ext || logo.size > LOGO_MAX_BYTES) redirect(`${back}?erreur=logo`);
    logo_path = `${auth.user.id}/logo-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("logos")
      .upload(logo_path, logo, { contentType: logo.type, upsert: false });
    if (uploadError) redirect(`${back}?erreur=logo`);
  }

  const { data: existing } = await supabase.from("shops").select("id").eq("owner_id", auth.user.id).maybeSingle();

  const payload = { ...fields, ...(logo_path ? { logo_path } : {}) };
  const { error } = existing
    ? await supabase.from("shops").update(payload).eq("id", existing.id)
    : await supabase.from("shops").insert({ ...payload, owner_id: auth.user.id });

  if (error) {
    // 23505 = valeur déjà utilisée (ici, le SIRET d'un autre ponton)
    redirect(`${back}?erreur=${error.code === "23505" ? "siretTaken" : "generic"}`);
  }

  redirect(`${back}?ok=envoye`);
}
