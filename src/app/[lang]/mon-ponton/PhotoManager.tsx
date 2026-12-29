"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { PHOTO_MAX } from "@/lib/listings";
import { publicStorageUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

type Photo = { id: string; path: string; position: number; option_value: string | null };
type Ui = {
  generalTitle: string;
  generalHint: string;
  valueTitle: string;
  addOne: string;
  replace: string;
  valuesFirst: string;
  add: string;
  uploading: string;
  remove: string;
  main: string;
  makeMain: string;
  full: string;
  error: string;
};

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

// Photos d'une annonce, envoyées directement au stockage (dossier de l'utilisateur) :
// 6 photos générales + 1 photo par valeur visuelle (le coloris, ou le modèle s'il n'y a qu'un menu).
export default function PhotoManager({
  listingId,
  userId,
  photos,
  visualName,
  visualValues,
  ui,
}: {
  listingId: string;
  userId: string;
  photos: Photo[];
  visualName: string;
  visualValues: string[];
  ui: Ui;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // Après un changement : on recharge la page sans les anciens messages (ex. « Ajoutez au moins une photo »).
  const refresh = () => router.replace(`${pathname}#photos`, { scroll: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const general = photos.filter((p) => !p.option_value).sort((a, b) => a.position - b.position);
  const byValue = new Map(photos.filter((p) => p.option_value).map((p) => [p.option_value!, p]));
  const room = PHOTO_MAX - general.length;

  async function upload(file: File, optionValue: string | null, position: number) {
    const supabase = createClient();
    const blob = await compress(file);
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const path = `${userId}/${listingId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("photos").upload(path, blob, { contentType: blob.type });
    if (up.error) throw up.error;
    const row = await supabase.from("listing_photos").insert({ listing_id: listingId, path, position, option_value: optionValue });
    if (row.error) {
      await supabase.storage.from("photos").remove([path]);
      throw row.error;
    }
  }

  async function addGeneral(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(false);
    let next = general.length ? Math.max(...general.map((p) => p.position)) + 1 : 0;
    for (const file of Array.from(files).slice(0, room)) {
      try {
        await upload(file, null, next++);
      } catch {
        setError(true);
      }
    }
    setBusy(false);
    refresh();
  }

  async function setValuePhoto(value: string, files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      const old = byValue.get(value);
      if (old) await removeRow(old);
      await upload(file, value, 0);
    } catch {
      setError(true);
    }
    setBusy(false);
    refresh();
  }

  async function removeRow(photo: Photo) {
    const supabase = createClient();
    const { error: e } = await supabase.from("listing_photos").delete().eq("id", photo.id);
    if (e) throw e;
    await supabase.storage.from("photos").remove([photo.path]);
  }

  async function remove(photo: Photo) {
    setBusy(true);
    try {
      await removeRow(photo);
    } catch {
      setError(true);
    }
    setBusy(false);
    refresh();
  }

  async function makeMain(photo: Photo) {
    setBusy(true);
    const supabase = createClient();
    const first = Math.min(...general.map((p) => p.position));
    const { error: e } = await supabase.from("listing_photos").update({ position: first - 1 }).eq("id", photo.id);
    if (e) setError(true);
    setBusy(false);
    refresh();
  }

  const fileButton = "inline-block cursor-pointer rounded-full bg-sand px-4 py-2 text-sm font-bold text-deep hover:bg-white";

  return (
    <div className="space-y-6">
      {/* Photos générales */}
      <div>
        <h3 className="font-semibold">{ui.generalTitle}</h3>
        <p className="mb-3 text-xs text-foam/70">{ui.generalHint}</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {general.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-white/10 bg-abyss/40">
              <div className="relative aspect-square">
                <Image src={publicStorageUrl("photos", p.path)} alt="" fill sizes="(min-width: 640px) 200px, 45vw" className="object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-deep">{ui.main}</span>}
              </div>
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
        <div className="mt-3">
          {room > 0 ? (
            <label className={`${fileButton} ${busy ? "pointer-events-none opacity-60" : ""}`}>
              {busy ? ui.uploading : `${ui.add} (${general.length}/${PHOTO_MAX})`}
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={(e) => addGeneral(e.target.files)} />
            </label>
          ) : (
            <p className="text-sm text-foam/70">{ui.full}</p>
          )}
        </div>
      </div>

      {/* Une photo par coloris / modèle */}
      <div>
        <h3 className="font-semibold">
          {ui.valueTitle} {visualName.toLowerCase()}
        </h3>
        {visualValues.length === 0 ? (
          <p className="mt-1 text-xs text-foam/70">{ui.valuesFirst}</p>
        ) : (
          <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {visualValues.map((value) => {
              const photo = byValue.get(value);
              return (
                <li key={value} className="overflow-hidden rounded-xl border border-white/10 bg-abyss/40 text-xs">
                  <div className="relative aspect-square bg-abyss/60">
                    {photo ? (
                      <Image src={publicStorageUrl("photos", photo.path)} alt={value} fill sizes="120px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-2xl text-foam/30">📷</span>
                    )}
                  </div>
                  <p className="truncate px-2 pt-1.5 font-bold">{value}</p>
                  <div className="flex items-center justify-between gap-1 px-2 pb-2 pt-1">
                    <label className={`cursor-pointer text-lagoon hover:underline ${busy ? "pointer-events-none opacity-50" : ""}`}>
                      {photo ? ui.replace : ui.addOne}
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => setValuePhoto(value, e.target.files)} />
                    </label>
                    {photo && (
                      <button type="button" disabled={busy} onClick={() => remove(photo)} className="text-red-300 hover:underline disabled:opacity-40" aria-label={`${ui.remove} ${value}`}>
                        ✕
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-500/15 px-4 py-3 text-sm text-red-200">{ui.error}</p>}
    </div>
  );
}
