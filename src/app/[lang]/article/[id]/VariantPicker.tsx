"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/listings";

export type Variant = { id: string; option1: string; option2: string | null; price_cents: number; stock: number };
export type BuyUi = { inStock: string; onlyLeft: string; soldOut: string; notify: string; notifyLogin: string; notified: string; cancelNotify: string; cartSoon: string };

// Prix, stock et action (panier, ou « Me prévenir » si épuisé) du modèle choisi.
export default function VariantPicker({
  lang,
  listingId,
  variant: v,
  alerted,
  loggedIn,
  ui,
  toggleAlert,
}: {
  lang: string;
  listingId: string;
  variant: Variant;
  alerted: string[];
  loggedIn: boolean;
  ui: BuyUi;
  toggleAlert: (formData: FormData) => Promise<void>;
}) {
  const hasAlert = alerted.includes(v.id);
  return (
    <div>
      <p className={`text-sm font-semibold ${v.stock === 0 ? "text-red-300" : "text-emerald-300"}`}>
        {v.stock === 0 ? `⛔ ${ui.soldOut}` : v.stock <= 3 ? `⚡ ${ui.onlyLeft} ${v.stock}` : `✓ ${ui.inStock}`}
      </p>

      {v.stock === 0 ? (
        loggedIn ? (
          <form action={toggleAlert} className="mt-4">
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="listing_id" value={listingId} />
            <input type="hidden" name="variant_id" value={v.id} />
            {hasAlert ? (
              <>
                <p className="rounded-xl bg-emerald-400/10 px-4 py-3 text-sm">{ui.notified}</p>
                <button name="mode" value="annule" className="mt-2 text-sm text-foam/70 underline hover:text-foam">
                  {ui.cancelNotify}
                </button>
              </>
            ) : (
              <button name="mode" value="ajout" className="w-full rounded-full border-2 border-sand py-3 font-bold text-sand transition hover:bg-sand hover:text-deep">
                {ui.notify}
              </button>
            )}
          </form>
        ) : (
          <Link href={`/${lang}/connexion`} className="mt-4 block rounded-full border-2 border-sand py-3 text-center font-bold text-sand transition hover:bg-sand hover:text-deep">
            {ui.notifyLogin}
          </Link>
        )
      ) : (
        <button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-full bg-sand/40 py-3 font-bold text-deep">
          {ui.cartSoon}
        </button>
      )}
      <span className="sr-only">{formatPrice(v.price_cents, lang)}</span>
    </div>
  );
}
