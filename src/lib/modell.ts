// Datenmodell des Prototyps: EIN gemeinsamer Bestand, aus dem alle Screens lesen und in den sie schreiben.
// So bleibt alles stimmig: Wer einen Termin bucht, sieht ihn in den Buchungen, im Kalender, auf der
// Startseite und (als Tutor) bei den Anfragen. Ab Etappe 2 kommen dieselben Datensätze aus der Datenbank.

import type { AvatarConfig } from "@/lib/avatar"
import type { ISODatum, Uhrzeit } from "@/lib/dates"
import type { AussehenExperte } from "@/lib/design-vorlagen"
import type { Rechnung } from "@/lib/finanzen-daten"

/** Zeitstempel in Ortszeit der Schule, z. B. "2026-11-27T14:32" */
export type Zeit = string

export type Wochentag = "Mo" | "Di" | "Mi" | "Do" | "Fr"
export type Ort = "online" | "vor-ort"
export type Rolle = "schueler" | "tutor" | "lehrperson" | "schuladmin" | "plattform"
export type FachFarbe = "himmel" | "rosa" | "minze" | "pfirsich" | "butter" | "lila"

// ---------------------------------------------------------------------------
// Personen
// ---------------------------------------------------------------------------

export type Person = {
  id: string
  vorname: string
  nachname: string
  titel?: string
  klasse?: string
  /** Nur bei Lehrpersonen und Admins (Schul-Adresse); Schüler melden sich über das Schulkonto an */
  email?: string
  rollen: Rolle[]
  status: "aktiv" | "eingeladen" | "deaktiviert"
  /** Unter 14: Zustimmung der Erziehungsberechtigten nötig */
  unter14?: boolean
  elternOk?: boolean
  /**
   * Profilfoto: Pfad eines Beispielbilds (z. B. "/fotos/lena-moser.jpg") oder ein hochgeladenes Bild als
   * data:-Adresse. Fehlt es (oder erlaubt die Schule keine Fotos), zeigt die App die gezeichnete Figur.
   */
  foto?: string
}

export type FreieZeit = { tag: Wochentag; von: Uhrzeit; bis: Uhrzeit }

export type TutorProfil = {
  personId: string
  faecher: string[]
  sprachen: string[]
  beschreibung: string
  freieZeiten: FreieZeit[]
  online: boolean
  vorOrt: boolean
  /** Pausiert: nicht in der Suche, bestehende Termine bleiben */
  pausiert: boolean
  tutorSeit: ISODatum
}

// ---------------------------------------------------------------------------
// Termine: Anfrage, Buchung und Session sind EIN Datensatz
// ---------------------------------------------------------------------------

export type TerminStatus =
  | "angefragt" // Schüler hat angefragt, Tutor hat noch nicht geantwortet
  | "gegenvorschlag" // Tutor schlägt eine andere Zeit vor
  | "bestaetigt"
  | "abgelehnt"
  | "storniert"
  | "abgeschlossen" // beide haben „hat stattgefunden“ gemeldet (oder die Verwaltung hat so entschieden)
  | "ausgefallen" // hat nicht stattgefunden

export type Rueckmeldung = "offen" | "ja" | "nein"

/** Absagegründe als feste Auswahl, damit niemand Gesundheitsangaben eintippen muss */
export type AbsageGrund = "verhindert" | "schule" | "nicht-mehr-noetig" | "sonstiges"

export const absageGruende: Record<AbsageGrund, string> = {
  verhindert: "Ich bin verhindert",
  schule: "Schule (Test, Schularbeit, Ausflug)",
  "nicht-mehr-noetig": "Hilfe wird nicht mehr gebraucht",
  sonstiges: "Sonstiges",
}

export type Termin = {
  id: string
  schuelerId: string
  tutorId: string
  fach: string
  datum: ISODatum
  von: Uhrzeit
  bis: Uhrzeit
  ort: Ort
  raum?: string
  status: TerminStatus
  /** Worum es geht (freiwillig, vom Schüler bei der Anfrage) */
  thema?: string
  angefragtAm: Zeit
  gegenvorschlag?: { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit }
  absage?: { von: "schueler" | "tutor"; grund: AbsageGrund; am: Zeit; kurzfristig: boolean }
  rueckmeldungSchueler: Rueckmeldung
  rueckmeldungTutor: Rueckmeldung
  /** Nur bei Online-Terminen: Minuten im Session-Raum. Sichtbar nur im Klärungsfall. */
  raumMinuten?: { schueler: number; tutor: number }
}

/** Widersprechen sich die Rückmeldungen, entscheidet die Verwaltung */
export type Klaerungsfall = {
  id: string
  terminId: string
  status: "offen" | "geklaert"
  entscheidung?: "stattgefunden" | "ausgefallen"
  rueckfrageAm?: Zeit
  entschiedenAm?: Zeit
}

// ---------------------------------------------------------------------------
// Nachrichten
// ---------------------------------------------------------------------------

export type Unterhaltung = {
  id: string
  teilnehmer: [string, string]
  /** Zeitpunkt, bis zu dem jede Person gelesen hat */
  gelesenBis: Record<string, Zeit>
  /** Wer die andere Person blockiert hat */
  blockiertVon?: string
  /** Wer die Unterhaltung begonnen hat: Solange noch nichts geschrieben wurde, steht sie nur bei dieser Person in der Liste */
  begonnenVon?: string
}

export type Nachricht = {
  id: string
  unterhaltungId: string
  von: string
  zeit: Zeit
  text: string
  /**
   * Terminvorschlag im Chat. `tutorId` sagt, wer von beiden die Nachhilfe gibt. Fehlt die Angabe
   * (ältere Einträge), gilt: die Person mit Tutor-Profil für das Fach, sonst wer vorgeschlagen hat.
   */
  vorschlag?: { fach: string; datum: ISODatum; von: Uhrzeit; bis: Uhrzeit; ort: Ort; status: "offen" | "angenommen" | "abgelehnt"; tutorId?: string }
  /** Dateiname (im Prototyp ohne Inhalt) */
  datei?: string
}

export type Meldung = {
  id: string
  nachrichtId: string
  unterhaltungId: string
  von: string
  grund: string
  am: Zeit
  status: "offen" | "erledigt"
}

// ---------------------------------------------------------------------------
// Förderkurse
// ---------------------------------------------------------------------------

export type KursTermin = { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit; abgesagt?: boolean }

export type Kurs = {
  id: string
  lehrpersonId: string
  titel: string
  fach: string
  beschreibung: string
  raum: string
  plaetze: number
  /** Leer = alle Klassen */
  klassen: string[]
  rhythmus: "einmalig" | "mehrere" | "woechentlich"
  termine: KursTermin[]
  status: "aktiv" | "abgesagt"
}

export type KursAnmeldung = { id: string; kursId: string; schuelerId: string; status: "angemeldet" | "warteliste"; am: Zeit }

// ---------------------------------------------------------------------------
// Tutor werden
// ---------------------------------------------------------------------------

export type Bewerbung = {
  id: string
  personId: string
  faecher: string[]
  sprachen: string[]
  beschreibung: string
  freieZeiten: FreieZeit[]
  eingereichtAm: Zeit
  status: "offen" | "rueckfrage" | "freigegeben" | "abgelehnt"
  /** Rückfragen der Verwaltung und Antworten */
  verlauf: { von: string; text: string; zeit: Zeit }[]
  begruendung?: string
  entschiedenAm?: Zeit
}

// ---------------------------------------------------------------------------
// Benachrichtigungen
// ---------------------------------------------------------------------------

export type BenachrichtigungArt =
  | "anfrage"
  | "bestaetigt"
  | "abgelehnt"
  | "storniert"
  | "gegenvorschlag"
  | "abgeschlossen"
  | "nachricht"
  | "kurs"
  | "bewerbung"
  | "klaerung"
  | "daten"
  | "system"

export type Benachrichtigung = {
  id: string
  an: string
  art: BenachrichtigungArt
  text: string
  href: string
  zeit: Zeit
  gelesen: boolean
}

// ---------------------------------------------------------------------------
// Schule, Lizenz, Einstellungen
// ---------------------------------------------------------------------------

export type LizenzStufe = "werbung-wenig" | "werbung-normal" | "einmalig" | "jaehrlich" | "freigestellt"

export type Schule = {
  id: string
  name: string
  ort: string
  farbe: FachFarbe
  /** Schulart: an Schulen mit Kindern unter 14 gibt es nie Werbung */
  unter14: boolean
  seit: ISODatum
  lizenz: LizenzStufe
  bezahltBis?: ISODatum
  notiz: string
  /** Zahlen ohne Namen (der Plattform-Admin sieht keine einzelnen Personen anderer Schulen) */
  zahlen: { nutzer: number; tutoren: number; sessionsMonat: number }
  admins: { id: string; name: string; email: string; seit: ISODatum; status: "aktiv" | "eingeladen" }[]
}

export type SchulEinstellungen = {
  faecher: string[]
  klassen: string[]
  regeln: {
    absageFristStunden: 12 | 24 | 48
    kurseSichtbarTage: 3 | 7 | 14
    nachZweiMal: "hinweis" | "gespraech"
    maxOffeneAnfragen: 3 | 5 | 10
  }
  module: { foerderkurse: boolean; online: boolean; zertifikat: boolean; chat: boolean }
  /** Erscheinungsbild der Schule; `experte` = die zusätzlichen Einstellungen im Experten-Menü (alles freiwillig) */
  aussehen: { hauptfarbe: string; akzentfarbe: string; radius: number; experte?: AussehenExperte }
  werbeKategorien: string[]
  /** Löschfristen und Regeln, die die Schule festlegt */
  datenschutz: {
    nachrichtenTage: 30 | 90 | 180
    onlineStatusErlaubt: boolean
    fotosErlaubt: boolean
    kontakt: string
  }
}

// ---------------------------------------------------------------------------
// Datenschutz je Person
// ---------------------------------------------------------------------------

export type WerDarfSchreiben = "termin" | "schule" | "niemand"

export type Privatsphaere = {
  /** „Lena M.“ statt „Lena Moser“ für andere Schüler */
  nachnameKurz: boolean
  klasseZeigen: boolean
  onlineStatus: boolean
  lesebestaetigung: boolean
  werDarfSchreiben: WerDarfSchreiben
  /** Tutor: gegebene Stunden auf der Karte zeigen */
  stundenZeigen: boolean
  /** Session-Raum: Kamera und Mikrofon beim Betreten */
  kameraAn: boolean
  mikroAn: boolean
  /** E-Mail-Benachrichtigungen (im Prototyp ohne Versand) */
  mailTermine: boolean
  mailNachrichten: boolean
  mailKurse: boolean
}

export const privatsphaereStandard: Privatsphaere = {
  nachnameKurz: true,
  klasseZeigen: true,
  onlineStatus: false,
  lesebestaetigung: false,
  werDarfSchreiben: "termin",
  stundenZeigen: false,
  kameraAn: false,
  mikroAn: false,
  mailTermine: false,
  mailNachrichten: false,
  mailKurse: false,
}

/** Version des Datenschutz-Textes: ändert sie sich, wird die Kenntnisnahme neu erfragt */
export const DATENSCHUTZ_VERSION = "2026-11"

export type Kenntnisnahme = { version: string; am: Zeit; ab14: boolean }

/**
 * Was jemand zu den eigenen Daten verlangen kann: Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16),
 * Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und Widerspruch (Art. 21).
 * „eltern“ ist keine Anfrage der Person, sondern die offene Zustimmung der Erziehungsberechtigten.
 */
export type DatenAnfrageArt = "auskunft" | "berichtigung" | "loeschung" | "einschraenkung" | "widerspruch" | "eltern"

/** Lesbare Namen der Anfrage-Arten: Überall, wo eine Art angezeigt oder ins Protokoll geschrieben wird */
export const datenAnfrageArten: Record<DatenAnfrageArt, string> = {
  auskunft: "Auskunft",
  berichtigung: "Berichtigung",
  loeschung: "Löschung",
  einschraenkung: "Einschränkung",
  widerspruch: "Widerspruch",
  eltern: "Zustimmung der Eltern",
}

/** Artikel der DSGVO zu jeder Art (die Zustimmung der Eltern steht in Art. 8) */
export const datenAnfrageArtikel: Record<DatenAnfrageArt, string> = {
  auskunft: "Art. 15",
  berichtigung: "Art. 16",
  loeschung: "Art. 17",
  einschraenkung: "Art. 18",
  widerspruch: "Art. 21",
  eltern: "Art. 8",
}

/**
 * Wie die Verwaltung geprüft hat, dass eine Anfrage wirklich von der Person kommt (bei der Zustimmung
 * der Eltern: dass das unterschriebene Formular vorliegt). Ein eigenes Feld, damit das nicht in der
 * Notiz stehen muss, die die Person liest.
 */
export type IdentitaetsPruefung = "schulkonto" | "persoenlich" | "formular"

export const identitaetsPruefungen: Record<IdentitaetsPruefung, string> = {
  schulkonto: "über das Schulkonto angemeldet",
  persoenlich: "persönlich im Sekretariat",
  formular: "unterschriebenes Formular liegt im Sekretariat vor",
}

/** Was die Person selbst über die Prüfung liest: nur DASS geprüft wurde, nicht auf welchem Weg */
export function pruefungFuerPerson(art: DatenAnfrageArt) {
  return art === "eltern" ? "Die Verwaltung hat das Formular deiner Eltern geprüft." : "Die Verwaltung hat geprüft, dass die Anfrage wirklich von dir kommt."
}

export type DatenAnfrage = {
  id: string
  personId: string
  art: DatenAnfrageArt
  am: Zeit
  status: "offen" | "erledigt" | "abgelehnt"
  /** Antwort der Verwaltung, die die Person liest (bei einer Ablehnung die Begründung) */
  notiz?: string
  /** Wie die Identität geprüft wurde. Die Verwaltung sieht es genau, die Person nur als neutrale Zeile. */
  pruefung?: IdentitaetsPruefung
  erledigtAm?: Zeit
}

/** Nachvollziehbar, wer in der Verwaltung was getan hat (nicht änderbar) */
export type ProtokollEintrag = {
  id: string
  wer: string
  was: string
  zeit: Zeit
  /** Wen der Eintrag betrifft: Diese Personen bekommen ihn bei einer Auskunft mitgeteilt */
  betrifft?: string[]
}

// ---------------------------------------------------------------------------
// Der ganze Bestand
// ---------------------------------------------------------------------------

export type Sammlungen = {
  personen: Person
  profile: TutorProfil & { id: string }
  termine: Termin
  faelle: Klaerungsfall
  unterhaltungen: Unterhaltung
  nachrichten: Nachricht
  meldungen: Meldung
  kurse: Kurs
  anmeldungen: KursAnmeldung
  bewerbungen: Bewerbung
  benachrichtigungen: Benachrichtigung
  schulen: Schule
  datenAnfragen: DatenAnfrage
  protokoll: ProtokollEintrag
  /** Rechnungen und Buchungen (Finanzen): Typ und Beispiele in `finanzen-daten.ts` */
  rechnungen: Rechnung
}

export type Daten = { [K in keyof Sammlungen]: Sammlungen[K][] } & {
  heute: ISODatum
  einstellungen: SchulEinstellungen
  privatsphaere: Record<string, Privatsphaere>
  kenntnisnahme: Record<string, Kenntnisnahme>
  avatare: Record<string, AvatarConfig>
  /** Sieht sich die Testperson gerade als Schülerin ohne Tutor-Bereich an? */
  nurSchueler: boolean
  /** Hat die Begrüßung schon einmal gesehen */
  begruesst: boolean
}

/** Die vier Testpersonen, als die man den Prototyp ansehen kann */
export const TESTPERSONEN = {
  schueler: "lena-moser",
  lehrperson: "petra-url",
  schuladmin: "andrea-kofler",
  plattform: "basti-klaus",
} as const

export const SCHULE_ID = "chs-villach"
