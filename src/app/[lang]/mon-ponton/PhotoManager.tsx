"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { PHOTO_MAX } from "@/lib/listings";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

type Photo = { id: string; path: string; position: number; variant_id: string | null };
type VariantOption = { id: string; label: string };
type Ui = { add: string; uploading: string; remove: string; main: string; makeMain: string; full: string; error: string; model: string; anyModel: string };

// Allège une image dans le navigateur : 1600 px maximum, format WebP (ou JPEG si le navigateur ne sait pas faire le WebP).
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const toBlob = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.85));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("compression");
  return jpeg;
}

// Photos d'une annonce : envoyées directement au stockage (dossier de l'utilisateur), 6 maximum.
export default function PhotoManager({
  listingId,
  userId,
  photos,
  variants,
  ui,
}: {
  listingId: string;
  userId: string;
  photos: Photo[];
  variants: VariantOption[];
  ui: Ui;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // Après un changement de photos : on recharge la page sans les anciens messages (ex. « Ajoutez au moins une photo »).
  const refresh = () => router.replace(`${pathname}#photos`, { scroll: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sorted = [...photos].sort((a, b) => a.position - b.position);
  const room = PHOTO_MAX - sorted.length;

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(false);
    const supabase = createClient();
    let next = sorted.length ? Math.max(...sorted.map((p) => p.position)) + 1 : 0;
    for (const file of Array.from(files).slice(0, room)) {
      try {
        const blob = await compress(file);
        const ext = blob.type === "image/webp" ? "webp" : "jpg";
        const path = `${userId}/${listingId}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("photos").upload(path, blob, { contentType: blob.type });
        if (up.error) throw up.error;
        const row = await supabase.from("listing_photos").insert({ listing_id: listingId, path, position: next++ });
        if (row.error) {
          await supabase.storage.from("photos").remove([path]);
          throw row.error;
        }
      } catch {
        setError(true);
      }
    }
    setBusy(false);
    refresh();
  }

  async function remove(photo: Photo) {
    setBusy(true);
    const supabase = createClient();
    const { error: e } = await supabase.from("listing_photos").delete().eq("id", photo.id);
    if (!e) await supabase.storage.from("photos").remove([photo.path]);
    else setError(true);
    setBusy(false);
    refresh();
  }

  async function makeMain(photo: Photo) {
    setBusy(true);
    const supabase = createClient();
    const first = Math.min(...sorted.map((p) => p.position));
    const { error: e } = await supabase.from("listing_photos").update({ position: first - 1 }).eq("id", photo.id);
    if (e) setError(true);
    setBusy(false);
    refresh();
  }

  // Relie une photo à un modèle (ou à aucun : photo générale).
  async function link(photo: Photo, variantId: string) {
    setBusy(true);
    const supabase = createClient();
    const { error: e } = await supabase.from("listing_photos").update({ variant_id: variantId || null }).eq("id", photo.id);
    if (e) setError(true);
    setBusy(false);
    refresh();
  }

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {sorted.map((p, i) => (
          <li key={p.id} className="overflow-hidden rounded-xl border border-white/10 bg-abyss/40">
            <div className="relative aspect-square">
              <Image src={publicStorageUrl("photos", p.path)} alt="" fill sizes="(min-width: 640px) 200px, 45vw" className="object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-deep">{ui.main}</span>}
            </div>
            {variants.length > 1 && (
              <label className="block px-2 pt-2 text-xs text-foam/70">
                {ui.model}
                <select
                  value={p.variant_id ?? ""}
                  disabled={busy}
                  onChange={(e) => link(p, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss/60 px-2 py-1 text-xs text-foam"
                >
                  <option value="">{ui.anyModel}</option>
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex justify-between gap-2 p-2 text-xs">
              {i > 0 ? (
                <button type="button" disabled={busy} onClick={() => makeMain(p)} className="text-lagoon hover:underline disabled:opacity-40">
                  {ui.makeMain}
                </button>
              ) : (
                <span />
              )}
              <button type="button" disabled={busy} onClick={() => remove(p)} className="text-red-300 hover:underline disabled:opacity-40">
                {ui.remove}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{ui.error}</p>}

      <div className="mt-4">
        {room > 0 ? (
          <label className={`inline-block cursor-pointer rounded-full bg-sand px-5 py-2.5 text-sm font-bold text-deep hover:bg-white ${busy ? "pointer-events-none opacity-60" : ""}`}>
            {busy ? ui.uploading : `${ui.add} (${sorted.length}/${PHOTO_MAX})`}
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={(e) => add(e.target.files)} />
          </label>
        ) : (
          <p className="text-sm text-foam/70">{ui.full}</p>
        )}
      </div>
    </div>
  );
}
