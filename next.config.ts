import type { NextConfig } from "next";

// Für GitHub Pages: `PAGES_BASIS=/nachhilfe-chs-villach npm run build` baut eine statische Seite in `out/`.
// Ohne die Variable bleibt alles wie gewohnt (Entwickeln mit `npm run dev`).
const pagesBasis = process.env.PAGES_BASIS;

const nextConfig: NextConfig = {
  /* config options here */
  // Statischer Export kann kein Partial Prerendering: dann aus
  cacheComponents: pagesBasis === undefined,
  partialPrefetching: pagesBasis === undefined,
  ...(pagesBasis !== undefined
    ? { output: "export" as const, basePath: pagesBasis || undefined, trailingSlash: true, images: { unoptimized: true } }
    : {}),
  env: { NEXT_PUBLIC_BASIS: pagesBasis ?? "" },
  // Next.js-Symbol beim Entwickeln nach rechts unten, damit es die Seitenleiste nicht verdeckt
  devIndicators: { position: "bottom-right" },
  turbopack: {
    // Beim statischen Export gibt es kein „use cache“: dann den Tag einfach beim Bauen lesen
    ...(pagesBasis !== undefined ? { resolveAlias: { "@/lib/heute-server": "./src/lib/heute-statisch.ts" } } : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
