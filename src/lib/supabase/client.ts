import { createBrowserClient } from "@supabase/ssr";

// Client Supabase côté navigateur (même session que le serveur, via les cookies).
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
