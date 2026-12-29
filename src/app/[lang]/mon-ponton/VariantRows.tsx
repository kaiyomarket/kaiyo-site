"use client";

import { useState } from "react";
import { VARIANT_MAX } from "@/lib/listings";

export type VariantDraft = { key: string; id: string; label: string; price: string; stock: string; weight: string };
type Ui = {
  variantLabel: string;
  variantPlaceholder: string;
  price: string;
  stock: string;
  weight: string;
  addVariant: string;
  removeVariant: string;
};

const cell =
  "mt-1 w-full rounded-xl border border-white/15 bg-abyss/60 px-3 py-2 text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none";
const emptyRow = (): VariantDraft => ({ key: crypto.randomUUID(), id: "", label: "", price: "", stock: "1", weight: "" });

// Lignes de variantes : chaque ligne envoie ses champs dans l'ordre (variant_label, variant_price…).
export default function VariantRows({ initial, ui }: { initial: VariantDraft[]; ui: Ui }) {
  const [rows, setRows] = useState<VariantDraft[]>(initial.length ? initial : [emptyRow()]);

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <fieldset key={row.key} className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-abyss/30 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
          <input type="hidden" name="variant_id" value={row.id} />
          <label className="col-span-2 text-xs font-semibold text-foam/80 sm:col-span-1">
            {ui.variantLabel}
            <input name="variant_label" defaultValue={row.label} required maxLength={80} placeholder={ui.variantPlaceholder} className={cell} />
          </label>
          <label className="text-xs font-semibold text-foam/80">
            {ui.price}
            <input name="variant_price" defaultValue={row.price} required inputMode="decimal" pattern="[0-9]{1,6}([.,][0-9]{1,2})?" placeholder="9,90" className={cell} />
          </label>
          <label className="text-xs font-semibold text-foam/80">
            {ui.stock}
            <input name="variant_stock" defaultValue={row.stock} required type="number" min={0} max={100000} step={1} className={cell} />
          </label>
          <label className="text-xs font-semibold text-foam/80">
            {ui.weight}
            <input name="variant_weight" defaultValue={row.weight} required type="number" min={1} max={70000} step={1} placeholder="25" className={cell} />
          </label>
          <button
            type="button"
            onClick={() => setRows((r) => r.filter((_, j) => j !== i))}
            disabled={rows.length === 1}
            aria-label={ui.removeVariant}
            title={ui.removeVariant}
            className="h-10 self-end rounded-full border border-white/15 px-3 text-sm hover:bg-red-500/20 disabled:opacity-30"
          >
            ✕
          </button>
        </fieldset>
      ))}
      {rows.length < VARIANT_MAX && (
        <button type="button" onClick={() => setRows((r) => [...r, emptyRow()])} className="rounded-full border border-sand/60 px-4 py-2 text-sm font-semibold text-sand hover:bg-sand hover:text-deep">
          {ui.addVariant}
        </button>
      )}
    </div>
  );
}
