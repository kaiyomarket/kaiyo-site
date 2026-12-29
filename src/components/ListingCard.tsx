import Image from "next/image";
import Link from "next/link";
import type { CardData } from "@/lib/catalog";
import { formatPrice } from "@/lib/listings";
import { publicStorageUrl } from "@/lib/storage";

type Ui = { from: string; soldOut: string };

// Carte d'un article dans les listes (catalogue, page d'un ponton).
export default function ListingCard({ lang, card, ui }: { lang: string; card: CardData; ui: Ui }) {
  return (
    <Link href={`/${lang}/article/${card.id}`} className="group overflow-hidden rounded-2xl border border-white/10 bg-deep/70 transition hover:border-lagoon/60">
      <div className="relative aspect-square bg-abyss/60">
        {card.photo && (
          <Image src={publicStorageUrl("photos", card.photo)} alt="" fill sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw" className="object-cover transition group-hover:scale-105" />
        )}
        {card.soldOut && <span className="absolute left-2 top-2 rounded-full bg-red-500/90 px-2.5 py-0.5 text-xs font-bold text-white">{ui.soldOut}</span>}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug">{card.title}</h3>
        <p className="mt-1 text-sm text-foam/70">
          ⚓ {card.shopName} · {card.city}
        </p>
        <p className="mt-2 font-bold text-sand">
          {card.manyPrices && <span className="text-xs font-normal text-foam/70">{ui.from} </span>}
          {formatPrice(card.minPrice, lang)}
        </p>
      </div>
    </Link>
  );
}
