// Welche Funktionen an der Schule gerade eingeschaltet sind.
//
// Der Plattform-Admin blendet Menüpunkte je Schule ein und aus (Plattform → Menüs & Tabs). Ein ausgeblendeter
// Menüpunkt heißt: Die Funktion ist für diese Schule aus. Dann sollen auch Knöpfe und Abschnitte auf anderen Seiten
// nicht mehr dorthin führen (z. B. „Session buchen“ auf einer Tutor-Karte). Hier steht das an einer Stelle.
//
// Standard an der CHS: Buchen, Kalender, Chat, Förderkurse, Look und Zertifikat sind aus. Termine und Nachrichten
// laufen privat über Microsoft Teams.

import { SCHULE_ID, type Daten } from "@/lib/modell"
import { tabAn } from "@/lib/nav"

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
