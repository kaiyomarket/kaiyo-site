"use client";

import Image from "next/image";

// Galerie : grande photo + vignettes. Contrôlée par la fiche produit (photo affichée = choix du client).
export default function Gallery({ urls, index, onPick, alt }: { urls: string[]; index: number; onPick: (i: number) => void; alt: string }) {
  if (urls.length === 0) return <div className="aspect-square rounded-3xl bg-abyss/60" />;
  const i = Math.min(index, urls.length - 1);
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-abyss/60">
        <Image src={urls[i]} alt={alt} fill priority sizes="(min-width: 768px) 480px, 100vw" className="object-cover" />
      </div>
      {urls.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {urls.map((u, j) => (
            <button
              key={u}
              type="button"
              onClick={() => onPick(j)}
              aria-label={`${j + 1}/${urls.length}`}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${j === i ? "border-sand" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <Image src={u} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
