"use client";

import { type ComponentProps, type ReactNode, useState } from "react";
import Gallery from "./Gallery";
import VariantPicker from "./VariantPicker";

type Photo = { url: string; variantId: string | null };
type PickerProps = Omit<ComponentProps<typeof VariantPicker>, "selected" | "onSelect">;

// Fiche produit : la photo et le modèle choisis restent liés.
// Cliquer une photo d'un modèle choisit ce modèle ; choisir un modèle affiche sa photo.
export default function ProductView({
  photos,
  alt,
  initialId,
  top,
  bottom,
  picker,
}: {
  photos: Photo[];
  alt: string;
  initialId?: string;
  top: ReactNode;
  bottom: ReactNode;
  picker: PickerProps;
}) {
  const { variants } = picker;
  // Au départ : le modèle demandé, sinon celui de la photo principale (s'il est en stock), sinon le premier en stock.
  const mainVariant = variants.find((v) => v.id === photos[0]?.variantId && v.stock > 0);
  const start = variants.find((v) => v.id === initialId) ?? mainVariant ?? variants.find((v) => v.stock > 0) ?? variants[0];
  const photoOf = (variantId: string) => photos.findIndex((p) => p.variantId === variantId);
  const [selected, setSelected] = useState(start.id);
  const [index, setIndex] = useState(() => Math.max(0, photoOf(start.id)));

  const pickPhoto = (i: number) => {
    setIndex(i);
    const v = photos[i]?.variantId;
    if (v && variants.some((x) => x.id === v)) setSelected(v);
  };
  const pickVariant = (id: string) => {
    setSelected(id);
    const i = photoOf(id);
    if (i >= 0) setIndex(i);
  };

  return (
    <div className="mt-5 grid gap-8 md:grid-cols-2">
      <Gallery urls={photos.map((p) => p.url)} index={index} onPick={pickPhoto} alt={alt} />
      <div>
        {top}
        <div className="mt-6">
          <VariantPicker {...picker} selected={selected} onSelect={pickVariant} />
        </div>
        {bottom}
      </div>
    </div>
  );
}
