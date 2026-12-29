"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { createClient } from "@/lib/supabase/server";

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// « Me prévenir » / « Annuler mon alerte » sur une variante épuisée.
export async function toggleAlert(formData: FormData) {
  const raw = String(formData.get("lang") ?? "fr");
  const lang = hasLocale(raw) ? raw : "fr";
  const listingId = String(formData.get("listing_id") ?? "");
  const variantId = String(formData.get("variant_id") ?? "");
  const mode = String(formData.get("mode") ?? "");
  if (!isUuid(listingId) || !isUuid(variantId)) redirect(`/${lang}/pontons`);
  const back = `/${lang}/article/${listingId}?v=${variantId}`;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);

  // On efface d'abord une éventuelle ancienne alerte (déjà « de retour ») pour pouvoir la relancer.
  await supabase.from("stock_alerts").delete().eq("variant_id", variantId).eq("user_id", auth.user.id);
  if (mode === "ajout") {
    const { error } = await supabase.from("stock_alerts").insert({ variant_id: variantId, user_id: auth.user.id });
    redirect(`${back}&alerte=${error ? "erreur" : "ok"}`);
  }
  redirect(`${back}&alerte=annulee`);
}
