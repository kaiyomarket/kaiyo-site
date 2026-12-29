"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { VARIANT_MAX } from "@/lib/listings";

export type GridVariant = { id: string; option1: string; option2: string | null; price: string; stock: string; weight: string };
type Cell = { id: string; enabled: boolean; price: string; stock: string; weight: string };
// Tailles proposées d'office selon la catégorie choisie dans le formulaire.
const PRESETS: Record<string, string[]> = {
  turluttes: ["1.8", "2.0", "2.2", "2.5", "3.0", "3.5", "4.0", "4.5"],
};

type Ui = {
  suggested: string;
  options: string;
  optionsHint: string;
  menuName: string;
  menu1Default: string;
  menu2Default: string;
  values: string;
  valuesPlaceholder: string;
  add: string;
  addMenu2: string;
  removeMenu2: string;
  combos: string;
  combosHint: string;
  fillAll: string;
  apply: string;
  tooMany: string;
  noCombos: string;
  available: string;
  price: string;
  stock: string;
  weight: string;
};

const field =
  "rounded-lg border border-white/15 bg-abyss/60 px-2 py-1.5 text-sm text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none";
const keyOf = (a: string, b: string | null) => `${a}\u0000${b ?? ""}`;
const uniq = (list: string[]) => [...new Set(list)];

// Saisie des valeurs d'un menu : « Entrée » ou virgule pour ajouter, ✕ pour retirer. On peut coller « BK, BWO, XBG ».
function ValuesInput({ values, onChange, ui }: { values: string[]; onChange: (v: string[]) => void; ui: Ui }) {
  const [draft, setDraft] = useState("");
  const commit = (raw: string) => {
    const parts = raw.split(/[,;\n]/).map((s) => s.trim().slice(0, 40)).filter(Boolean);
    if (parts.length) onChange(uniq([...values, ...parts]));
    setDraft("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-lagoon/20 px-3 py-1 text-sm">
            {v}
            <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`✕ ${v}`} className="text-foam/70 hover:text-red-300">
              ✕
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => (/[,;\n]/.test(e.target.value) ? commit(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(draft);
            }
          }}
          onBlur={() => commit(draft)}
          placeholder={ui.valuesPlaceholder}
          className={`${field} min-w-0 flex-1`}
        />
        <button type="button" onClick={() => commit(draft)} className="rounded-full border border-white/20 px-3 text-sm hover:bg-white/10">
          {ui.add}
        </button>
      </div>
    </div>
  );
}

// Modèles de l'annonce : 1 ou 2 menus (ex. Taille × Coloris) → tableau de toutes les combinaisons.
export default function VariantGrid({
  initialNames,
  initial,
  ui,
}: {
  initialNames: { option1: string; option2: string | null };
  initial: GridVariant[];
  ui: Ui;
}) {
  const [name1, setName1] = useState(initialNames.option1 || ui.menu1Default);
  const [values1, setValues1] = useState<string[]>(uniq(initial.map((v) => v.option1)));
  const [hasMenu2, setHasMenu2] = useState(initialNames.option2 !== null || initial.some((v) => v.option2));
  const [name2, setName2] = useState(initialNames.option2 ?? ui.menu2Default);
  const [values2, setValues2] = useState<string[]>(uniq(initial.flatMap((v) => (v.option2 ? [v.option2] : []))));
  const [cells, setCells] = useState<Record<string, Cell>>(() =>
    Object.fromEntries(initial.map((v) => [keyOf(v.option1, v.option2), { id: v.id, enabled: true, price: v.price, stock: v.stock, weight: v.weight }])),
  );
  const [bulk, setBulk] = useState({ price: "", stock: "", weight: "" });

  // Suit la catégorie choisie dans le même formulaire, pour proposer les bonnes tailles.
  const box = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState("");
  useEffect(() => {
    const select = box.current?.closest("form")?.querySelector<HTMLSelectElement>('select[name="category"]');
    if (!select) return;
    const sync = () => setCategory(select.value);
    sync();
    select.addEventListener("change", sync);
    return () => select.removeEventListener("change", sync);
  }, []);
  const presets = PRESETS[category] ?? [];

  const combos = useMemo<[string, string | null][]>(
    () => values1.flatMap((a): [string, string | null][] => (hasMenu2 && values2.length ? values2.map((b): [string, string | null] => [a, b]) : [[a, null]])),
    [values1, values2, hasMenu2],
  );
  const cellOf = (a: string, b: string | null): Cell => cells[keyOf(a, b)] ?? { id: "", enabled: true, price: "", stock: "", weight: "" };
  const update = (a: string, b: string | null, patch: Partial<Cell>) => setCells((c) => ({ ...c, [keyOf(a, b)]: { ...cellOf(a, b), ...patch } }));
  const enabledCount = combos.filter(([a, b]) => cellOf(a, b).enabled).length;

  const applyBulk = () =>
    setCells((c) => {
      const next = { ...c };
      for (const [a, b] of combos) {
        const cur = next[keyOf(a, b)] ?? { id: "", enabled: true, price: "", stock: "", weight: "" };
        if (!cur.enabled) continue;
        next[keyOf(a, b)] = {
          ...cur,
          price: bulk.price || cur.price,
          stock: bulk.stock || cur.stock,
          weight: bulk.weight || cur.weight,
        };
      }
      return next;
    });

  return (
    <div ref={box} className="space-y-4">
      <p className="text-xs text-foam/70">{ui.optionsHint}</p>

      {/* Menu 1 */}
      <div className="rounded-xl border border-white/10 bg-abyss/30 p-3">
        <label className="block text-xs font-semibold text-foam/80">
          {ui.menuName} 1
          <input name="option1_name" value={name1} onChange={(e) => setName1(e.target.value.slice(0, 30))} required className={`${field} mt-1 block w-full max-w-xs`} />
        </label>
        <p className="mt-3 text-xs font-semibold text-foam/80">{ui.values}</p>
        <div className="mt-1">
          <ValuesInput values={values1} onChange={setValues1} ui={ui} />
        </div>
        {presets.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-foam/70">{ui.suggested}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {presets.map((v) => {
                const on = values1.includes(v);
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setValues1(on ? values1.filter((x) => x !== v) : [...values1, v].sort((a, b) => Number(a) - Number(b)))}
                    className={`rounded-full border px-3 py-1 text-sm font-semibold ${on ? "border-sand bg-sand text-deep" : "border-white/20 hover:bg-white/10"}`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Menu 2 (facultatif) */}
      {hasMenu2 ? (
        <div className="rounded-xl border border-white/10 bg-abyss/30 p-3">
          <div className="flex items-end justify-between gap-2">
            <label className="block text-xs font-semibold text-foam/80">
              {ui.menuName} 2
              <input name="option2_name" value={name2} onChange={(e) => setName2(e.target.value.slice(0, 30))} required className={`${field} mt-1 block w-full max-w-xs`} />
            </label>
            <button
              type="button"
              onClick={() => {
                setHasMenu2(false);
                setValues2([]);
              }}
              className="text-xs text-red-300 hover:underline"
            >
              {ui.removeMenu2}
            </button>
          </div>
          <p className="mt-3 text-xs font-semibold text-foam/80">{ui.values}</p>
          <div className="mt-1">
            <ValuesInput values={values2} onChange={setValues2} ui={ui} />
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setHasMenu2(true)} className="rounded-full border border-sand/60 px-4 py-2 text-sm font-semibold text-sand hover:bg-sand hover:text-deep">
          {ui.addMenu2}
        </button>
      )}

      {/* Combinaisons */}
      {combos.length === 0 ? (
        <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-200">{ui.noCombos}</p>
      ) : (
        <div>
          <p className="text-sm font-semibold">
            {ui.combos} ({enabledCount})
          </p>
          <p className="text-xs text-foam/70">{ui.combosHint}</p>
          {enabledCount > VARIANT_MAX && <p className="mt-2 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{ui.tooMany}</p>}

          <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-sand/30 bg-sand/5 p-3">
            <span className="w-full text-xs font-semibold text-sand">{ui.fillAll}</span>
            <input value={bulk.price} onChange={(e) => setBulk({ ...bulk, price: e.target.value })} inputMode="decimal" placeholder={ui.price} aria-label={ui.price} className={`${field} w-28`} />
            <input value={bulk.stock} onChange={(e) => setBulk({ ...bulk, stock: e.target.value })} type="number" min={0} placeholder={ui.stock} aria-label={ui.stock} className={`${field} w-24`} />
            <input value={bulk.weight} onChange={(e) => setBulk({ ...bulk, weight: e.target.value })} type="number" min={1} placeholder={ui.weight} aria-label={ui.weight} className={`${field} w-40`} />
            <button type="button" onClick={applyBulk} className="rounded-full bg-sand px-4 py-1.5 text-sm font-bold text-deep hover:bg-white">
              {ui.apply}
            </button>
          </div>

          <div className="mt-3 max-h-[28rem] overflow-auto rounded-xl border border-white/10">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-deep text-xs text-foam/70">
                <tr>
                  <th className="px-2 py-2 text-left">{ui.available}</th>
                  <th className="px-2 py-2 text-left">{hasMenu2 && values2.length ? `${name1} · ${name2}` : name1}</th>
                  <th className="px-2 py-2 text-left">{ui.price}</th>
                  <th className="px-2 py-2 text-left">{ui.stock}</th>
                  <th className="px-2 py-2 text-left">{ui.weight}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {combos.map(([a, b]) => {
                  const c = cellOf(a, b);
                  return (
                    <tr key={keyOf(a, b)} className={c.enabled ? "" : "opacity-40"}>
                      <td className="px-2 py-1.5">
                        <input type="checkbox" checked={c.enabled} onChange={(e) => update(a, b, { enabled: e.target.checked })} aria-label={`${a} ${b ?? ""}`} className="h-4 w-4 accent-sand" />
                      </td>
                      <td className="whitespace-nowrap px-2 py-1.5 font-semibold">
                        {a}
                        {b && <span className="text-foam/70"> · {b}</span>}
                        {c.enabled && (
                          <>
                            <input type="hidden" name="variant_id" value={c.id} />
                            <input type="hidden" name="variant_opt1" value={a} />
                            <input type="hidden" name="variant_opt2" value={b ?? ""} />
                          </>
                        )}
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          name={c.enabled ? "variant_price" : undefined}
                          value={c.price}
                          onChange={(e) => update(a, b, { price: e.target.value })}
                          disabled={!c.enabled}
                          required={c.enabled}
                          inputMode="decimal"
                          pattern="[0-9]{1,6}([.,][0-9]{1,2})?"
                          placeholder="9,90"
                          className={`${field} w-24`}
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          name={c.enabled ? "variant_stock" : undefined}
                          value={c.stock}
                          onChange={(e) => update(a, b, { stock: e.target.value })}
                          disabled={!c.enabled}
                          required={c.enabled}
                          type="number"
                          min={0}
                          max={100000}
                          className={`${field} w-20`}
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          name={c.enabled ? "variant_weight" : undefined}
                          value={c.weight}
                          onChange={(e) => update(a, b, { weight: e.target.value })}
                          disabled={!c.enabled}
                          required={c.enabled}
                          type="number"
                          min={1}
                          max={70000}
                          placeholder="g"
                          className={`${field} w-20`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
