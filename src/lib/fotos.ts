"use client"

// Profilfotos: Standardmäßig zeigt die App das Foto einer Person. Nur solange jemand noch kein Foto hat
// (oder die Schule Fotos ausgeschaltet hat), erscheint die gezeichnete Figur.
// Beispielfotos liegen unter public/fotos/ und sind in `fotos-beispiel.ts` eingetragen; hochgeladene Fotos
// stehen als data:-Adresse am Personen-Datensatz (Feld `foto`, gespeichert im Browser).
//
// Hochgeladen wird immer ein quadratisches JPEG mit 256 × 256 Pixeln (meist 15 bis 40 KB). So passen viele
// Fotos in den Speicher des Browsers, und es reicht scharf für die größte Kachel (Profil, Tutor-Karte).

import { elternOkOffen, personVon } from "@/lib/abfragen"
import type { Daten } from "@/lib/modell"
import { aendere, gespeichert, schreibe, SPEICHER_NAME, useDaten, type Gespeichert } from "@/lib/prototype-store"

/** Kantenlänge gespeicherter Fotos in Pixeln (quadratisch) */
export const FOTO_KANTE = 256
/** Höchstens so viele Bytes soll ein gespeichertes Foto haben (JPEG); sonst wird es stärker komprimiert */
export const FOTO_ZIEL_BYTES = 40_000

/** Pfad eines Beispielfotos mit der Basis-Adresse (GitHub Pages); data:-Adressen bleiben, wie sie sind */
export function fotoUrl(foto: string) {
  return foto.startsWith("/") ? `${process.env.NEXT_PUBLIC_BASIS ?? ""}${foto}` : foto
}

/**
 * Foto einer Person zum Anzeigen, oder null (dann die Figur zeigen): null, wenn die Schule Fotos
 * ausgeschaltet hat, die Person keins hat, ihr Konto gesperrt ist (ein gesperrtes Konto ist für andere nicht
 * mehr da, siehe kontoGesperrt) oder sie unter 14 ist und das Okay der Eltern noch fehlt (ein Foto sehen alle
 * an der Schule; bis dahin gilt die Figur, wie bei allem anderen, das man veröffentlicht).
 * Reine Rechnung für Stellen, die ein Foto festhalten müssen (z. B. die Rückfrage der Verwaltung); sonst `useFoto`.
 */
export function anzeigeFoto(d: Daten, personId: string): string | null {
  if (!d.einstellungen.datenschutz.fotosErlaubt) return null
  const p = personVon(d, personId)
  if (!p?.foto || p.status === "deaktiviert" || elternOkOffen(d, personId)) return null
  // Wer beim Start (oder später im Profil) „Profilbild zeigen“ ausgeschaltet hat, erscheint mit der Figur
  // (gilt nicht für Tutorinnen und Tutoren: Für sie ist ein echtes Foto Pflicht)
  if (d.kenntnisnahme[personId]?.einwilligung?.foto === false && !d.profile.some((x) => x.personId === personId)) return null
  return fotoUrl(p.foto)
}

/** Foto einer Person zum Anzeigen, oder null (dann die Figur zeigen); Regeln siehe `anzeigeFoto` */
export function useFoto(personId: string): string | null {
  return anzeigeFoto(useDaten(), personId)
}

/**
 * Für die eigene Foto-Verwaltung: das gespeicherte Foto auch dann, wenn die Schule Fotos gerade ausgeschaltet
 * hat (die Person soll ein verborgenes Foto trotzdem sehen und löschen können).
 */
export function useEigenesFoto(personId: string) {
  const d = useDaten()
  const roh = personVon(d, personId)?.foto
  return { foto: roh ? fotoUrl(roh) : null, erlaubt: d.einstellungen.datenschutz.fotosErlaubt }
}

/** Ungefähre Größe einer data:-Adresse in Bytes (Base64 braucht für 3 Bytes 4 Zeichen) */
export function bytesVon(dataUrl: string) {
  const komma = dataUrl.indexOf(",")
  const daten = komma < 0 ? dataUrl : dataUrl.slice(komma + 1)
  const fuellung = daten.endsWith("==") ? 2 : daten.endsWith("=") ? 1 : 0
  return Math.max(0, Math.floor((daten.length * 3) / 4) - fuellung)
}

// ---------------------------------------------------------------------------
// Aktionen (nur aus Klick-Handlern aufrufen, nie beim Zeichnen)
// ---------------------------------------------------------------------------

/** "voll": Das Foto passt nicht in den Speicher dieses Browsers (dann bleibt alles, wie es war) */
export type FotoErgebnis = "ok" | "voll"

/**
 * Liegt der aktuelle Stand wirklich so im Browser? `schreibe()` fängt einen vollen oder gesperrten Speicher
 * still ab (der Prototyp läuft dann in diesem Tab weiter). Bei einem Foto soll das nicht unbemerkt passieren:
 * Nach dem Neuladen wäre es sonst plötzlich weg.
 */
function liegtImBrowser() {
  try {
    return window.localStorage.getItem(SPEICHER_NAME) === JSON.stringify(gespeichert())
  } catch {
    return false
  }
}

/** Neues Foto speichern (data:-Adresse, JPEG 256 × 256). Passt es nicht in den Speicher, bleibt alles beim Alten. */
export function fotoSpeichern(personId: string, foto: string): FotoErgebnis {
  // Der Stand direkt vor der Änderung (frisch aus dem Browser, siehe schreibe): Dorthin geht es zurück, falls es nicht passt
  const merk: { vorher?: Gespeichert } = {}
  schreibe((g) => {
    merk.vorher = g
    return aendere(g, "personen", personId, { foto })
  })
  if (liegtImBrowser()) return "ok"
  const vorher = merk.vorher
  if (vorher) schreibe(() => vorher)
  return "voll"
}

/**
 * Foto entfernen: Danach zeigt die App wieder die Figur. Im Speicher steht dann `foto: null` (siehe aendere):
 * So bleibt es auch nach dem Neuladen weg, auch wenn es ein Beispielfoto war.
 */
export function fotoEntfernen(personId: string) {
  schreibe((g) => aendere(g, "personen", personId, { foto: undefined }))
}
