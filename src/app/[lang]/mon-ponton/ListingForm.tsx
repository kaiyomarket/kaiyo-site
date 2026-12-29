import { buttonClass, inputClass } from "@/components/AuthCard";
import type { Locale } from "@/i18n";
import { centsToInput } from "@/lib/listings";
import { createClient } from "@/lib/supabase/server";
import type { getDictionary } from "../dictionaries";
import { saveListing } from "./actions";
import VariantGrid from "./VariantGrid";

type Dict = Awaited<ReturnType<typeof getDictionary>>;
export type ListingData = {
  id: string;
  category: string;
  title: string;
  brand: string | null;
  description: string;
  sale_terms: string | null;
  option1_name: string;
  option2_name: string | null;
  listing_variants: { id: string; option1: string; option2: string | null; price_cents: number; stock: number; weight_g: number; position: number }[];
};

// Formulaire d'annonce (création et modification). Les catégories viennent de la base, avec leurs sous-catégories.
export default async function ListingForm({ lang, dict, listing }: { lang: Locale; dict: Dict; listing?: ListingData }) {
  const f = dict.ponton.form;
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("slug, parent, position, name").order("position");
  const all = categories ?? [];
  const tops = all.filter((c) => !c.parent);
  const nameOf = (c: { name: Record<string, string> }) => c.name[lang] ?? c.name.fr;

  const initialVariants = [...(listing?.listing_variants ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((v) => ({ id: v.id, option1: v.option1, option2: v.option2, price: centsToInput(v.price_cents), stock: String(v.stock), weight: String(v.weight_g) }));

  return (
    <form action={saveListing} className="mt-6 space-y-5 rounded-2xl border border-white/10 bg-deep/70 p-5 sm:p-6">
      <input type="hidden" name="lang" value={lang} />
      {listing && <input type="hidden" name="listing_id" value={listing.id} />}

      <label className="block text-sm font-semibold">
        {f.category} *
        <select name="category" required defaultValue={listing?.category ?? ""} className={inputClass}>
          <option value="" disabled>
            {f.chooseCategory}
          </option>
          {tops.map((top) => {
            const children = all.filter((c) => c.parent === top.slug);
            return children.length ? (
              <optgroup key={top.slug} label={nameOf(top)}>
                {children.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {nameOf(c)}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={top.slug} value={top.slug}>
                {nameOf(top)}
              </option>
            );
          })}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label className="block text-sm font-semibold">
          {f.title} *
          <input name="title" required minLength={3} maxLength={120} defaultValue={listing?.title} placeholder={f.titlePlaceholder} className={inputClass} />
        </label>
        <label className="block text-sm font-semibold">
          {f.brand}
          <input name="brand" maxLength={60} defaultValue={listing?.brand ?? ""} className={inputClass} />
        </label>
      </div>

      <label className="block text-sm font-semibold">
        {f.description}
        <textarea name="description" rows={5} maxLength={5000} defaultValue={listing?.description} placeholder={f.descriptionPlaceholder} className={inputClass} />
      </label>

      <div>
        <p className="mb-2 text-sm font-semibold">{f.options} *</p>
        <VariantGrid
          initialNames={{ option1: listing?.option1_name ?? f.menu1Default, option2: listing?.option2_name ?? null }}
          initial={initialVariants}
          ui={f}
        />
      </div>

      <label className="block text-sm font-semibold">
        {f.saleTerms}
        <textarea name="sale_terms" rows={2} maxLength={1000} defaultValue={listing?.sale_terms ?? ""} placeholder={f.saleTermsPlaceholder} className={inputClass} />
      </label>

      <button type="submit" className={buttonClass}>
        {listing ? f.save : f.create}
      </button>
    </form>
  );
}
