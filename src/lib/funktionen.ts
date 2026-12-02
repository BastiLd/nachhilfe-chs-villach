// Welche Funktionen an der Schule gerade eingeschaltet sind.
//
// Der Plattform-Admin blendet Menüpunkte je Schule ein und aus (Plattform → Menüs & Tabs). Ein ausgeblendeter
// Menüpunkt heißt: Die Funktion ist für diese Schule aus. Dann sollen auch Knöpfe und Abschnitte auf anderen Seiten
// nicht mehr dorthin führen (z. B. „Session buchen“ auf einer Tutor-Karte). Hier steht das an einer Stelle.
//
// Standard an der CHS: Buchen, Kalender, Chat, Förderkurse, Look und Zertifikat sind aus. Termine und Nachrichten
// laufen privat über Microsoft Teams.

import { SCHULE_ID, type Benachrichtigung, type Daten, type TabBereich } from "@/lib/modell"
import { alleTabs, bereichFuer, tabAn } from "@/lib/nav"

export type Funktionen = {
  /** Termine in der App anfragen und verwalten */
  buchung: boolean
  kalender: boolean
  /** Chat in der App */
  chat: boolean
  kurse: boolean
  look: boolean
  zertifikat: boolean
}

export function funktionen(d: Daten): Funktionen {
  const an = (href: string) => tabAn(d.plattform, SCHULE_ID, "schueler", href)
  const modul = d.einstellungen.module
  return {
    buchung: an("/buchungen"),
    kalender: an("/kalender"),
    chat: an("/nachrichten") && modul.chat,
    kurse: an("/kurse") && modul.foerderkurse,
    look: an("/look"),
    zertifikat: an("/zertifikat") && modul.zertifikat,
  }
}

/**
 * Werbung und Lizenzen sind standardmäßig ganz aus (klein starten, Entscheidung vom 2.12.2026). Erst wenn der
 * Plattform-Admin „Werbung & Lizenzen“ in seinem eigenen Menü einblendet (Plattform → Menüs & Tabs), gibt es
 * Anzeigen, die Werbe-Einstellungen der Schule und das Kapitel „Werbung“ in der Datenschutz-Info.
 */
export function werbungAn(d: Daten) {
  return tabAn(d.plattform, SCHULE_ID, "plattform", "/plattform/werbung")
}

/** Hat der Plattform-Admin einen der versteckten Punkte zu weiteren Schulen und Geld eingeblendet? Standard: nein. */
export function schulenAn(d: Daten) {
  return ["/plattform/schuladmins", "/plattform/werbung", "/plattform/finanzen"].some((href) => tabAn(d.plattform, SCHULE_ID, "plattform", href))
}

/** Alle Menüpunkte, die zu den Förderkursen gehören: Ein Schalter (Plattform → Menüs & Tabs) blendet sie gemeinsam ein */
export const kursTabs: [TabBereich, string][] = [
  ["schueler", "/kurse"],
  ["lehrperson", "/lehrer/kurse"],
  ["lehrperson", "/lehrer/kurs-erstellen"],
  ["schuladmin", "/admin/foerderkurse"],
]

/** Hat der Plattform-Admin die Förderkurse für diese Schule eingeblendet (für mindestens eine Rolle)? Standard: nein. */
export function kurseFreigeschaltet(d: Daten, schuleId: string = SCHULE_ID) {
  return kursTabs.some(([bereich, href]) => tabAn(d.plattform, schuleId, bereich, href))
}

/** Förderkurse sind wirklich in Betrieb: eingeblendet UND von der Schule nicht als Modul abgeschaltet */
export function kurseAn(d: Daten) {
  return kurseFreigeschaltet(d) && d.einstellungen.module.foerderkurse
}

const bereichZuTab: Record<string, TabBereich> = { student: "schueler", sv: "sv", lehrperson: "lehrperson", schuladmin: "schuladmin", plattform: "plattform" }

/**
 * Führt diese Benachrichtigung zu einer Seite, die es gerade gibt? Hinweise zu ausgeblendeten Funktionen
 * (Förderkurse, Buchen in der App, Chat …) erscheinen nicht in der Glocke, sonst führten sie ins Leere.
 */
export function fuehrtZuSichtbarerSeite(d: Daten, b: Pick<Benachrichtigung, "href">) {
  const pfad = b.href.split(/[?#]/)[0]
  const bereich = bereichFuer(pfad)
  if (bereich === "gemeinsam") return true
  const tabBereich = bereichZuTab[bereich]
  const def = alleTabs[tabBereich].find((t) => t.href === pfad)
  if (!def) return true
  if (!tabAn(d.plattform, SCHULE_ID, tabBereich, pfad)) return false
  const modul = d.einstellungen.module
  if (!modul.foerderkurse && kursTabs.some(([, href]) => href === pfad)) return false
  return true
}

/** Die Glocke einer Person: neueste zuerst, ohne Hinweise zu ausgeblendeten Funktionen */
export function glocke(d: Daten, personId: string) {
  return d.benachrichtigungen
    .filter((b) => b.an === personId && fuehrtZuSichtbarerSeite(d, b))
    .reverse()
    .sort((a, b) => b.zeit.localeCompare(a.zeit))
}
