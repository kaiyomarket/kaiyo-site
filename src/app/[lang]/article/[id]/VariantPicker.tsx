"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/listings";

type Variant = { id: string; label: string; price_cents: number; stock: number };
type Ui = { choose: string; inStock: string; onlyLeft: string; soldOut: string; notify: string; notifyLogin: string; notified: string; cancelNotify: string; cartSoon: string };

// Choix du modèle : prix et stock du modèle choisi ; « Me prévenir » s'il est épuisé.
export default function VariantPicker({
  lang,
  listingId,
  variants,
  initialId,
  alerted,
  loggedIn,
  ui,
  toggleAlert,
}: {
  lang: string;
  listingId: string;
  variants: Variant[];
  initialId?: string;
  alerted: string[];
  loggedIn: boolean;
  ui: Ui;
  toggleAlert: (formData: FormData) => Promise<void>;
}) {
  const start = variants.find((v) => v.id === initialId) ?? variants.find((v) => v.stock > 0) ?? variants[0];
  const [selected, setSelected] = useState(start.id);
  const v = variants.find((x) => x.id === selected) ?? start;
  const hasAlert = alerted.includes(v.id);

  return (
    <div>
      <p className="text-3xl font-extrabold text-sand">{formatPrice(v.price_cents, lang)}</p>

      {variants.length > 1 && (
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">{ui.choose}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setSelected(x.id)}
                aria-pressed={x.id === selected}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  x.id === selected ? "border-sand bg-sand/15" : "border-white/15 hover:bg-white/10"
                } ${x.stock === 0 ? "text-foam/50 line-through decoration-red-400/70" : ""}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <p className={`mt-4 text-sm font-semibold ${v.stock === 0 ? "text-red-300" : "text-emerald-300"}`}>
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
    </div>
  );
}
