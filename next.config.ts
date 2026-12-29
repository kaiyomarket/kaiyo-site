import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Logos des magasins jusqu'à 2 Mo envoyés par formulaire (marge pour les autres champs)
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  // Images hébergées dans le stockage Supabase (logos, plus tard photos des produits)
  images: {
    remotePatterns: [new URL("https://bfiamaowdocjftantbyq.supabase.co/storage/v1/object/public/**")],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
