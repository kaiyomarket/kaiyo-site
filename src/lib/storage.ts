// Adresse publique d'un fichier du stockage Supabase (ex. logo d'un magasin).
export function publicStorageUrl(bucket: string, path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
