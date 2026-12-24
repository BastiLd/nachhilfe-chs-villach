import { usePathname } from "next/navigation"

/** Adresse ohne Schrägstrich am Ende; die Startseite bleibt „/“ */
export function ohneSchraegstrich(pfad: string) {
  return pfad.length > 1 ? pfad.replace(/\/+$/, "") || "/" : pfad
}

/**
 * Die Adresse der Seite, in jeder Fassung gleich geschrieben. Bitte diesen Hook nehmen, nicht `usePathname` direkt:
 * Auf GitHub Pages enden alle Adressen mit einem Schrägstrich („/sv/“, siehe trailingSlash in next.config.ts), sonst
 * nicht („/sv“). Vergleiche wie `pfad === "/sv"` gingen dort daneben: Im Menü war die eigene Seite nicht markiert,
 * und der Datenschutz-Dialog lag über der Datenschutz-Seite.
 */
export function usePfad() {
  return ohneSchraegstrich(usePathname())
}
