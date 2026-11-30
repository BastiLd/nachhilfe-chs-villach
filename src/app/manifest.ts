import type { MetadataRoute } from "next"

import { appConfig } from "@/lib/config"

// Für den statischen Export (GitHub Pages): Die Datei entsteht beim Bauen
export const dynamic = "force-static"

/**
 * Web-App-Manifest: Damit lässt sich die Seite wie eine App installieren (Android, Computer) und öffnet sich
 * ohne Adresszeile. Am iPhone reicht „Zum Home-Bildschirm“; das Symbol dafür ist app/apple-icon.png.
 * Die Adressen beginnen mit der Unteradresse der Seite (auf GitHub Pages z. B. /nachhilfe-chs-villach).
 */
export default function manifest(): MetadataRoute.Manifest {
  const basis = process.env.NEXT_PUBLIC_BASIS ?? ""
  return {
    name: `${appConfig.appName} ${appConfig.schoolName}`,
    short_name: appConfig.appName,
    description: "Schüler helfen Schülern: Nachhilfe an der CHS Villach, ein Projekt der Schülervertretung.",
    lang: "de-AT",
    start_url: `${basis}/`,
    scope: `${basis}/`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#F3F4F6",
    theme_color: "#007987",
    icons: [
      { src: `${basis}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${basis}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${basis}/icons/icon-maskierbar-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
