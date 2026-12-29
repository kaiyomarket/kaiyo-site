"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { formatPrice } from "@/lib/listings";
import Gallery from "./Gallery";
import VariantPicker, { type BuyUi, type Variant } from "./VariantPicker";

type Photo = { url: string; value: string | null };

// Fiche produit : menus (ex. Taille puis Coloris), photo du coloris choisi, prix, stock et action.
// La « valeur visuelle » est le 2e menu s'il existe (le coloris), sinon le 1er.
export default function ProductView({
  lang,
  listingId,
  option1Name,
  option2Name,
  variants,
  photos,
  alt,
  initialId,
  alerted,
  loggedIn,
  ui,
  toggleAlert,
  top,
  bottom,
}: {
  lang: string;
  listingId: string;
  option1Name: string;
  option2Name: string | null;
  variants: Variant[];
  photos: Photo[];
  alt: string;
  initialId?: string;
  alerted: string[];
  loggedIn: boolean;
  ui: BuyUi & { choose: string };
  toggleAlert: (formData: FormData) => Promise<void>;
  top: ReactNode;
  bottom: ReactNode;
}) {
  const two = Boolean(option2Name);
  const visualOf = (v: Variant) => (two ? v.option2 : v.option1) ?? "";
  const general = photos.filter((p) => !p.value);
  const photoOfValue = new Map(photos.filter((p) => p.value).map((p) => [p.value!, p.url]));
  const values1 = [...new Set(variants.map((v) => v.option1))];

  const start = variants.find((v) => v.id === initialId) ?? variants.find((v) => v.stock > 0) ?? variants[0];
  const [sel1, setSel1] = useState(start.option1);
  const [sel2, setSel2] = useState(start.option2);
  // Index dans la galerie : 0 = photo du coloris choisi (s'il en a une), puis les photos générales.
  const [index, setIndex] = useState(initialId ? 0 : -1);

  const current = variants.find((v) => v.option1 === sel1 && (v.option2 ?? null) === (two ? sel2 : null)) ?? start;
  const valuePhoto = photoOfValue.get(visualOf(current));
  const gallery = valuePhoto ? [valuePhoto, ...general.map((p) => p.url)] : general.map((p) => p.url);
  // Au départ (sans modèle demandé) on montre la photo principale générale ; ensuite, la photo du coloris choisi.
  const shown = index === -1 ? (valuePhoto && general.length ? 1 : 0) : index;

  // Coloris proposés pour la taille choisie.
  const options2 = two ? variants.filter((v) => v.option1 === sel1) : [];

  const choose1 = (a: string) => {
    setSel1(a);
    if (two && !variants.some((v) => v.option1 === a && v.option2 === sel2)) {
      const next = variants.find((v) => v.option1 === a && v.stock > 0) ?? variants.find((v) => v.option1 === a);
      setSel2(next?.option2 ?? null);
    }
    if (!two) setIndex(0);
  };
  const choose2 = (b: string | null) => {
    setSel2(b);
    setIndex(0);
  };

  const pill = (active: boolean, out: boolean) =>
    `rounded-xl border px-3 py-2 text-sm font-semibold transition ${active ? "border-sand bg-sand/15" : "border-white/15 hover:bg-white/10"} ${
      out ? "text-foam/50 line-through decoration-red-400/70" : ""
    }`;

  return (
    <div className="mt-5 grid gap-8 md:grid-cols-2">
      <Gallery urls={gallery} index={shown} onPick={setIndex} alt={alt} />
      <div>
        {top}
        <p className="mt-6 text-3xl font-extrabold text-sand">{formatPrice(current.price_cents, lang)}</p>

        {/* Menu 1 (ex. Taille) */}
        {(values1.length > 1 || two) && (
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">
              {option1Name} : <span className="text-foam/80">{sel1}</span>
            </legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {values1.map((a) => {
                const out = variants.filter((v) => v.option1 === a).every((v) => v.stock === 0);
                const thumb = !two ? photoOfValue.get(a) : undefined;
                return (
                  <button key={a} type="button" onClick={() => choose1(a)} aria-pressed={a === sel1} className={`${pill(a === sel1, out)} ${thumb ? "flex items-center gap-2 py-1 pl-1" : ""}`}>
                    {thumb && <Image src={thumb} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />}
                    {a}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Menu 2 (ex. Coloris), avec la photo de chaque coloris */}
        {two && (
          <fieldset className="mt-5">
            <legend className="text-sm font-semibold">
              {option2Name} : <span className="text-foam/80">{sel2}</span>
            </legend>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
              {options2.map((v) => {
                const thumb = photoOfValue.get(v.option2 ?? "");
                const active = v.option2 === sel2;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => choose2(v.option2)}
                    aria-pressed={active}
                    title={v.option2 ?? ""}
                    className={`overflow-hidden rounded-xl border-2 text-xs font-bold transition ${active ? "border-sand" : "border-white/10 hover:border-white/40"} ${
                      v.stock === 0 ? "opacity-50" : ""
                    }`}
                  >
                    <span className="relative block aspect-square bg-abyss/60">
                      {thumb ? <Image src={thumb} alt="" fill sizes="80px" className="object-cover" /> : <span className="flex h-full items-center justify-center text-foam/30">●</span>}
                    </span>
                    <span className={`block truncate px-1 py-1 ${v.stock === 0 ? "line-through decoration-red-400/70" : ""}`}>{v.option2}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-5">
          <VariantPicker lang={lang} listingId={listingId} variant={current} alerted={alerted} loggedIn={loggedIn} ui={ui} toggleAlert={toggleAlert} />
        </div>
        {bottom}
      </div>
    </div>
  );
}
