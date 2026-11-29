// Fachfarben und Beispiel-Werbepartner (alle Betriebe sind ausgedacht).

export { personId } from "@/lib/beispiel"
import type { FachFarbe } from "@/lib/modell"

export type { FachFarbe } from "@/lib/modell"

// ---------------------------------------------------------------------------
// Fächer mit Farbe (6 Farben für die Anhänger an den Ketten)
// ---------------------------------------------------------------------------

export const fachInfo: Record<string, { farbe: FachFarbe; kurz: string }> = {
  Mathematik: { farbe: "himmel", kurz: "Mathe" },
  Deutsch: { farbe: "rosa", kurz: "Deutsch" },
  Englisch: { farbe: "minze", kurz: "Englisch" },
  Italienisch: { farbe: "pfirsich", kurz: "Italienisch" },
  Spanisch: { farbe: "butter", kurz: "Spanisch" },
  Slowenisch: { farbe: "lila", kurz: "Slowenisch" },
  Rechnungswesen: { farbe: "minze", kurz: "Rechnungswesen" },
  Betriebswirtschaft: { farbe: "lila", kurz: "BW" },
  Wirtschaftsinformatik: { farbe: "himmel", kurz: "WINF" },
  Volkswirtschaft: { farbe: "butter", kurz: "VW" },
  Recht: { farbe: "pfirsich", kurz: "Recht" },
  Naturwissenschaften: { farbe: "minze", kurz: "Nawi" },
}

export const fachFarbKlasse: Record<FachFarbe, string> = {
  himmel: "bg-himmel",
  rosa: "bg-rosa",
  minze: "bg-minze",
  pfirsich: "bg-pfirsich",
  butter: "bg-butter",
  lila: "bg-lila",
}

export function fachFarbe(fach: string): FachFarbe {
  return fachInfo[fach]?.farbe ?? "lila"
}

/** Ausgedachte Werbepartner: nur kontextbezogen, ohne Tracking */
export const werbepartner = [
  { id: "w1", name: "Papeterie am Hauptplatz", kategorie: "Schulbedarf", text: "Hefte, Stifte, Taschenrechner: 10 % mit Schülerausweis." },
  { id: "w2", name: "Bücherstube an der Drau", kategorie: "Bücher", text: "Maturalektüre und Lernhilfen, auf Wunsch bis morgen bestellt." },
  { id: "w3", name: "Kletterhalle Seebach", kategorie: "Sport & Freizeit", text: "Schülertarif am Mittwochnachmittag." },
  { id: "w4", name: "Café Kipferl", kategorie: "Essen & Trinken", text: "Lernplatz mit WLAN, Kakao zum halben Preis bis 16 Uhr." },
  { id: "w5", name: "Musikschule Oberland", kategorie: "Kultur & Musik", text: "Schnupperstunde Gitarre oder Klavier, gratis." },
]

export const werbeKategorienAlle = ["Schulbedarf", "Bücher", "Sport & Freizeit", "Essen & Trinken", "Kultur & Musik"]
