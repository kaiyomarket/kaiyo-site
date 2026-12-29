"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { SHOP_STATUSES, type ShopStatus } from "@/lib/shops";
import { createClient } from "@/lib/supabase/server";

// Décision du Capitaine sur un ponton. La base vérifie elle-même que c'est bien le Capitaine (review_shop).
export async function reviewShop(formData: FormData) {
  const rawLang = String(formData.get("lang") ?? "fr");
  const lang = hasLocale(rawLang) ? rawLang : "fr";
  const shopId = String(formData.get("shop_id") ?? "");
  const decision = String(formData.get("decision") ?? "") as ShopStatus;
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const tab = String(formData.get("tab") ?? "en_attente");
  const back = `/${lang}/capitainerie?onglet=${SHOP_STATUSES.includes(tab as ShopStatus) ? tab : "en_attente"}`;

  if (!SHOP_STATUSES.includes(decision) || decision === "en_attente") redirect(`${back}&erreur=generic`);
  if ((decision === "refuse" || decision === "suspendu") && note.length === 0) redirect(`${back}&erreur=note`);

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_shop", { target_shop: shopId, decision, note: note || null });
  if (error) redirect(`${back}&erreur=generic`);

  redirect(`${back}&ok=1`);
}
