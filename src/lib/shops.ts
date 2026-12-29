// Pays de livraison proposés aux magasins (la base de données accepte la même liste).
export const SHIP_COUNTRIES = ["FR", "ES", "IT", "BE", "LU", "PT", "DE", "NL"] as const;
export type ShipCountry = (typeof SHIP_COUNTRIES)[number];

export const SHOP_STATUSES = ["en_attente", "valide", "refuse", "suspendu"] as const;
export type ShopStatus = (typeof SHOP_STATUSES)[number];
