// Große Momente in der App: Konfetti oder ein Papierflieger aus dem Knopf, der gerade gedrückt wurde. Sparsam verwenden,
// nur wenn wirklich etwas geschafft ist (Anmeldung gesendet, Kursplatz bekommen, eine Stunde zählt fürs Zertifikat).
// Nur aus Klick-Handlern aufrufen. „Weniger Bewegung“: Es passiert nichts (siehe willkommen/konfetti.ts).

import { zuletztGedrueckt } from "@/components/bewegung/knopf-physik"
import { konfetti, papierflieger } from "@/components/willkommen/konfetti"

/** Konfetti: Es hat geklappt */
export function jubeln(anzahl = 26) {
  const knopf = zuletztGedrueckt()
  if (knopf) konfetti(knopf, anzahl)
}

/** Papierflieger: Etwas ist abgeschickt */
export function abheben() {
  const knopf = zuletztGedrueckt()
  if (knopf) papierflieger(knopf)
}
