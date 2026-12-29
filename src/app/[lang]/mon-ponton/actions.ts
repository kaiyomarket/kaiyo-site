"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { LISTING_STATUSES, parsePriceCents, type ListingStatus, VARIANT_MAX } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);
const langOf = (formData: FormData) => {
  const raw = String(formData.get("lang") ?? "fr");
  return hasLocale(raw) ? raw : "fr";
};
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const wholeNumber = (raw: string, min: number, max: number) => {
  if (!/^[0-9]{1,6}$/.test(raw.trim())) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
};

// Le ponton VALIDÉ de l'utilisateur connecté (sinon : retour à La Cale).
async function requireValidShop(lang: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/${lang}/connexion`);
  const { data: shop } = await supabase.from("shops").select("id, status").eq("owner_id", auth.user.id).maybeSingle();
  if (!shop || shop.status !== "valide") redirect(`/${lang}/la-cale`);
  return { supabase, shopId: shop.id as string };
}

type VariantInput = { id: string | null; label: string; price_cents: number; stock: number; weight_g: number; position: number };

// Lit les lignes de variantes du formulaire (champs répétés, dans l'ordre).
function readVariants(formData: FormData): VariantInput[] | string {
  const ids = formData.getAll("variant_id").map(String);
  const labels = formData.getAll("variant_label").map(String);
  const prices = formData.getAll("variant_price").map(String);
  const stocks = formData.getAll("variant_stock").map(String);
  const weights = formData.getAll("variant_weight").map(String);
  const rows: VariantInput[] = [];
  for (let i = 0; i < Math.min(labels.length, VARIANT_MAX); i++) {
    const label = labels[i].trim().slice(0, 80);
    if (!label && !prices[i]?.trim()) continue; // ligne vide : ignorée
    if (!label) return "missing";
    const price_cents = parsePriceCents(prices[i] ?? "");
    if (price_cents === null) return "price";
    const stock = wholeNumber(stocks[i] ?? "", 0, 100000);
    if (stock === null) return "stockValue";
    const weight_g = wholeNumber(weights[i] ?? "", 1, 70000);
    if (weight_g === null) return "weight";
    rows.push({ id: isUuid(ids[i] ?? "") ? ids[i] : null, label, price_cents, stock, weight_g, position: i });
  }
  return rows.length ? rows : "missing";
}

// Création ou modification d'une annonce et de ses variantes.
export async function saveListing(formData: FormData) {
  const lang = langOf(formData);
  const listingId = String(formData.get("listing_id") ?? "");
  const editing = isUuid(listingId);
  const back = editing ? `/${lang}/mon-ponton/annonce/${listingId}` : `/${lang}/mon-ponton/annonce/nouvelle`;
  const { supabase, shopId } = await requireValidShop(lang);

  const fields = {
    category: text(formData, "category", 40),
    title: text(formData, "title", 120),
    brand: text(formData, "brand", 60) || null,
    description: text(formData, "description", 5000),
    sale_terms: text(formData, "sale_terms", 1000) || null,
  };
  if (fields.title.length < 3 || !fields.category) redirect(`${back}?erreur=missing`);
  const variants = readVariants(formData);
  if (typeof variants === "string") redirect(`${back}?erreur=${variants}`);

  let id = listingId;
  if (editing) {
    const { error } = await supabase.from("listings").update(fields).eq("id", id).eq("shop_id", shopId);
    if (error) redirect(`${back}?erreur=generic`);
  } else {
    const { data, error } = await supabase.from("listings").insert({ ...fields, shop_id: shopId }).select("id").single();
    if (error || !data) redirect(`${back}?erreur=${error?.code === "23514" ? "missing" : "generic"}`);
    id = data.id;
  }

  // Variantes : on met à jour celles qui existent, on ajoute les nouvelles, on supprime celles retirées du formulaire.
  const { data: existing } = await supabase.from("listing_variants").select("id").eq("listing_id", id);
  const kept = new Set(variants.filter((v) => v.id).map((v) => v.id));
  const removed = (existing ?? []).map((v) => v.id).filter((vid) => !kept.has(vid));
  if (removed.length) await supabase.from("listing_variants").delete().in("id", removed);
  for (const v of variants) {
    const row = { label: v.label, price_cents: v.price_cents, stock: v.stock, weight_g: v.weight_g, position: v.position };
    const { error } = v.id
      ? await supabase.from("listing_variants").update(row).eq("id", v.id).eq("listing_id", id)
      : await supabase.from("listing_variants").insert({ ...row, listing_id: id });
    if (error) redirect(`/${lang}/mon-ponton/annonce/${id}?erreur=generic`);
  }

  redirect(`/${lang}/mon-ponton/annonce/${id}?ok=${editing ? "enregistre" : "cree"}${editing ? "" : "#photos"}`);
}

// En ligne / brouillon / retirée. La base refuse la mise en ligne sans photo ni variante.
export async function setListingStatus(formData: FormData) {
  const lang = langOf(formData);
  const id = String(formData.get("listing_id") ?? "");
  const status = String(formData.get("status") ?? "") as ListingStatus;
  const back = `/${lang}/mon-ponton/annonce/${id}`;
  if (!isUuid(id) || !LISTING_STATUSES.includes(status)) redirect(`/${lang}/mon-ponton`);
  const { supabase, shopId } = await requireValidShop(lang);

  const { error } = await supabase.from("listings").update({ status }).eq("id", id).eq("shop_id", shopId);
  if (error) {
    const reason = error.hint === "photo" || error.hint === "variant" ? error.hint : "generic";
    redirect(`${back}?erreur=${reason}`);
  }
  redirect(`${back}?ok=${status}`);
}

// Suppression définitive : photos du stockage, puis l'annonce (variantes et lignes photos suivent).
export async function deleteListing(formData: FormData) {
  const lang = langOf(formData);
  const id = String(formData.get("listing_id") ?? "");
  if (!isUuid(id)) redirect(`/${lang}/mon-ponton`);
  const { supabase, shopId } = await requireValidShop(lang);

  const { data: photos } = await supabase.from("listing_photos").select("path").eq("listing_id", id);
  if (photos?.length) await supabase.storage.from("photos").remove(photos.map((p) => p.path));
  const { error } = await supabase.from("listings").delete().eq("id", id).eq("shop_id", shopId);
  if (error) redirect(`/${lang}/mon-ponton/annonce/${id}?erreur=generic`);
  redirect(`/${lang}/mon-ponton?ok=supprimee`);
}

// Stock rapide depuis la liste : −1, épuisé (0), ou réapprovisionner (+quantité).
export async function adjustStock(formData: FormData) {
  const lang = langOf(formData);
  const variantId = String(formData.get("variant_id") ?? "");
  const mode = String(formData.get("mode") ?? "");
  const back = `/${lang}/mon-ponton`;
  if (!isUuid(variantId)) redirect(back);
  const { supabase } = await requireValidShop(lang);

  const { data: variant } = await supabase.from("listing_variants").select("stock").eq("id", variantId).single();
  if (!variant) redirect(`${back}?erreur=generic`);

  let stock = variant.stock as number;
  if (mode === "moins") stock = Math.max(0, stock - 1);
  else if (mode === "epuise") stock = 0;
  else if (mode === "ajout") {
    const qty = wholeNumber(String(formData.get("qty") ?? ""), 1, 10000);
    if (qty === null) redirect(`${back}?erreur=stockValue`);
    stock = Math.min(100000, stock + qty);
  } else redirect(back);

  const { error } = await supabase.from("listing_variants").update({ stock }).eq("id", variantId);
  redirect(error ? `${back}?erreur=generic` : `${back}?ok=stock#v-${variantId}`);
}
