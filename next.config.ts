import { execSync } from "node:child_process";
import { createHash, pbkdf2Sync } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { NextConfig } from "next";

// Für GitHub Pages: `PAGES_BASIS=/nachhilfe-chs-villach npm run build` baut eine statische Seite in `out/`.
// Ohne die Variable bleibt alles wie gewohnt (Entwickeln mit `npm run dev`).
const pagesBasis = process.env.PAGES_BASIS;

// Öffentliche Vorschau (GitHub Pages): ohne Beispieldaten, Schuladmin und Plattform-Admin nur mit Passwort.
// Zum Ausprobieren auf dem eigenen Rechner: OEFFENTLICH=1 und OBERADMIN_PASSWORT setzen (siehe README).
// Die echte App (npm run build:echt): ohne Prototyp-Teile, siehe src/lib/fassung.ts. Auch sie hat keine Beispieldaten.
const echt = process.env.ECHT === "1"
const oeffentlich = pagesBasis !== undefined || process.env.OEFFENTLICH === "1" || echt;

/**
 * Aus dem Passwort wird hier nur ein Prüfwert (Ablauf in src/lib/schloss.ts). Das Passwort selbst kommt nie in die
 * Seite. Ohne Passwort bleibt der Prüfwert leer: Dann kommt niemand hinein.
 */
function schlossWert(): string {
  // Ein Zeilenende am Schluss stammt vom Eintippen oder Einfügen, nicht vom Passwort
  const passwort = process.env.OBERADMIN_PASSWORT?.replace(/[\r\n]+$/, "");
  if (!passwort) return "";
  const n = 600_000;
  const salz = "nachhilfe-chs-villach/ober-admin/1";
  const schluessel = pbkdf2Sync(passwort.normalize("NFC"), salz, n, 32, "sha256");
  return JSON.stringify({ n, salz, pruef: createHash("sha256").update(schluessel).digest("hex") });
}

/**
 * Fassung der App: der Git-Stand, aus dem gebaut wird. Steht in der Seite (NEXT_PUBLIC_FASSUNG) und als
 * public/version.json daneben. Zieht man am Handy oben herunter, vergleicht die App beides (shell/neu-laden.tsx):
 * Ist die Datei neuer als die geladene Seite, gibt es eine neue Version. Kein Zeitstempel, weil Next diese Datei
 * beim Bauen in mehreren Vorgängen liest und alle denselben Wert brauchen.
 */
function appFassung(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 12);
  try {
    return execSync("git rev-parse --short=12 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}
const fassung = appFassung();
const fassungDatei = join(process.cwd(), "public", "version.json");
const fassungInhalt = JSON.stringify({ fassung }) + "\n";
try {
  let alt = "";
  try {
    alt = readFileSync(fassungDatei, "utf8");
  } catch {}
  if (alt !== fassungInhalt) writeFileSync(fassungDatei, fassungInhalt);
} catch {}

const nextConfig: NextConfig = {
  /* config options here */
  // Eigener Ordner, damit Vorschau und echte App beim Entwickeln nebeneinander laufen können
  ...(echt ? { distDir: ".next-echt" } : {}),
  // Die echte App zeigt vor der Anmeldung statt der Seite die Anmeldeseite (shell/echt-tor.tsx). Die automatische
  // Prüfung auf sofortige Seitenwechsel meldet das beim Entwickeln als Fehler. In dieser Fassung prüft sie deshalb nur
  // Seiten, die es mit `export const instant` ausdrücklich verlangen (siehe Next.js-Anleitung „instant“).
  ...(echt ? { experimental: { instantInsights: { validationLevel: "manual-warning" as const } } } : {}),
  // Statischer Export kann kein Partial Prerendering: dann aus
  cacheComponents: pagesBasis === undefined,
  partialPrefetching: pagesBasis === undefined,
  ...(pagesBasis !== undefined
    ? { output: "export" as const, basePath: pagesBasis || undefined, trailingSlash: true, images: { unoptimized: true } }
    : {}),
  env: {
    NEXT_PUBLIC_BASIS: pagesBasis ?? "",
    NEXT_PUBLIC_OEFFENTLICH: oeffentlich ? "1" : "",
    NEXT_PUBLIC_ECHT: echt ? "1" : "",
    NEXT_PUBLIC_SCHLOSS: oeffentlich ? schlossWert() : "",
    NEXT_PUBLIC_FASSUNG: fassung,
  },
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
