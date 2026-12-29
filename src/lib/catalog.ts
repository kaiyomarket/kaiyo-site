import type { SupabaseClient } from "@supabase/supabase-js";

// Ce qu'il faut pour afficher une carte d'article dans les listes.
export type CardData = {
  id: string;
  title: string;
  photo: string | null;
  minPrice: number;
  manyPrices: boolean;
  soldOut: boolean;
  shopName: string;
  city: string;
};

type Row = {
  id: string;
  title: string;
  shop_id: string;
  listing_variants: { price_cents: number; stock: number }[];
  listing_photos: { path: string; position: number }[];
};

export const CARD_SELECT = "id, title, shop_id, listing_variants(price_cents, stock), listing_photos(path, position)";

// Transforme les annonces en cartes, avec le nom et la ville du magasin (vitrine publique).
export async function toCards(supabase: SupabaseClient, rows: Row[]): Promise<CardData[]> {
  const shopIds = [...new Set(rows.map((r) => r.shop_id))];
  const { data: shops } = shopIds.length
    ? await supabase.from("shops_public").select("id, name, city").in("id", shopIds)
    : { data: [] as { id: string; name: string; city: string }[] };
  const byId = new Map((shops ?? []).map((s) => [s.id, s]));
  return rows
    .filter((r) => r.listing_variants.length > 0 && byId.has(r.shop_id))
    .map((r) => {
      const prices = r.listing_variants.map((v) => v.price_cents);
      const photo = [...r.listing_photos].sort((a, b) => a.position - b.position)[0];
      const shop = byId.get(r.shop_id)!;
      return {
        id: r.id,
        title: r.title,
        photo: photo?.path ?? null,
        minPrice: Math.min(...prices),
        manyPrices: new Set(prices).size > 1,
        soldOut: r.listing_variants.every((v) => v.stock === 0),
        shopName: shop.name,
        city: shop.city,
      };
    });
}

// Nettoie une recherche pour la passer sans risque au filtre de la base.
export const cleanQuery = (raw: unknown) =>
  typeof raw === "string" ? raw.replace(/[^\p{L}\p{N}\s.'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "";
