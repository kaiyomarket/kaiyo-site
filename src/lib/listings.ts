// Outils communs des annonces (Mon Ponton).
export const LISTING_STATUSES = ["brouillon", "en_ligne", "retiree"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const PHOTO_MAX = 6;
export const VARIANT_MAX = 150;

// « 9,90 » / « 9.90 » / « 9 » → 990 centimes. null si le format est faux.
export function parsePriceCents(raw: string): number | null {
  const v = raw.trim().replace(/\s/g, "");
  if (!/^[0-9]{1,6}([.,][0-9]{1,2})?$/.test(v)) return null;
  const [euros, cents = ""] = v.replace(",", ".").split(".");
  const total = Number(euros) * 100 + Number(cents.padEnd(2, "0"));
  return total > 0 ? total : null;
}

// 990 → « 9,90 » (pour pré-remplir un champ).
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

export const formatPrice = (cents: number, lang: string) =>
  new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(cents / 100);

// Couleur de l'étiquette de statut.
export const statusBadge: Record<ListingStatus, string> = {
  brouillon: "bg-white/10 text-foam",
  en_ligne: "bg-emerald-400/20 text-emerald-200",
  retiree: "bg-red-500/20 text-red-200",
};

// Nom affiché d'un modèle : « 3.0 – BK », ou « 3.0 » s'il n'y a qu'un menu.
export const variantLabel = (option1: string, option2: string | null) => (option2 ? `${option1} – ${option2}` : option1);
