// Datenmodell des Prototyps: EIN gemeinsamer Bestand, aus dem alle Screens lesen und in den sie schreiben.
// So bleibt alles stimmig: Wer einen Termin bucht, sieht ihn in den Buchungen, im Kalender, auf der
// Startseite und (als Tutor) bei den Anfragen. Ab Etappe 2 kommen dieselben Datensätze aus der Datenbank.

import type { AvatarConfig } from "@/lib/avatar"
import type { ISODatum, Uhrzeit } from "@/lib/dates"
import type { AussehenExperte } from "@/lib/design-vorlagen"
import type { Rechnung } from "@/lib/finanzen-daten"
import type { EigeneSeite } from "@/lib/seite"

/** Zeitstempel in Ortszeit der Schule, z. B. "2026-11-27T14:32" */
export type Zeit = string

export type Wochentag = "Mo" | "Di" | "Mi" | "Do" | "Fr"
export type Ort = "online" | "vor-ort"
/** „sv“ = Mitglied der Schülervertretung: gibt Tutor-Anmeldungen frei (steht über Lehrpersonen, unter dem Plattform-Admin) */
export type Rolle = "schueler" | "tutor" | "sv" | "lehrperson" | "schuladmin" | "plattform"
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
  /**
   * Schul-Adresse. Sie wird für „In Teams schreiben“ gebraucht. In der echten App kommt sie aus der Anmeldung
   * mit dem Schulkonto (Microsoft), im Prototyp steht bei den erfundenen Personen eine erfundene Adresse.
   */
  email?: string
  rollen: Rolle[]
  /** „pausiert“: vom Plattform-Admin vorübergehend gesperrt, immer mit Begründung (`pause`) */
  status: "aktiv" | "eingeladen" | "pausiert" | "deaktiviert"
  /** Wer das Konto pausiert hat und warum (Pflicht bei „pausiert“) */
  pause?: { von: string; grund: string; am: Zeit }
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
  /**
   * Von der SV, der Verwaltung oder dem Plattform-Admin pausiert, immer mit Begründung. Solange das hier steht,
   * kann die Person die Pause nicht selbst beenden.
   */
  sperre?: { von: string; grund: string; am: Zeit }
  /** Welche Lehrperson je Fach bestätigt hat (aus dem unterschriebenen Blatt) */
  lehrpersonen?: Record<string, string>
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

/**
 * Ein Bestätigungsblatt: Die Lehrperson unterschreibt darauf, dass die Schülerin oder der Schüler das Fach gut genug
 * kann. Hat jemand in mehreren Fächern dieselbe Lehrperson, stehen diese Fächer zusammen auf einem Blatt.
 */
export type Bestaetigungsblatt = {
  id: string
  lehrperson: string
  faecher: string[]
  /**
   * Das unterschriebene Blatt als Foto oder PDF (data:-Adresse). Fehlt es, ist noch nichts hochgeladen. Unterschreibt
   * die Lehrperson in der App, entsteht hier das unterschriebene PDF von selbst (siehe `unterschrift`).
   */
  upload?: { name: string; art: "bild" | "pdf"; daten: string; am: Zeit }
  /** Die Lehrperson hat in ihrem Konto unterschrieben: wer, wann und welche Fächer sie angekreuzt hat */
  unterschrift?: { von: string; am: Zeit; faecher: string[] }
  /** Die Lehrperson hat in ihrem Konto nicht unterschrieben, mit kurzem Grund (die Schülerin oder der Schüler sieht ihn) */
  abgelehnt?: { von: string; am: Zeit; grund: string }
}

/**
 * Tutor-Anmeldung in Stufen:
 *  „blatt“       Angaben gespeichert, Blätter erstellt. Jetzt ausdrucken, unterschreiben lassen, hochladen.
 *  „offen“       Alle Blätter hochgeladen und gesendet: Die SV (oder wer dafür eingestellt ist) entscheidet.
 *  „rueckfrage“  Die SV hat nachgefragt.
 *  „freigegeben“ / „abgelehnt“
 */
export type Bewerbung = {
  id: string
  personId: string
  faecher: string[]
  sprachen: string[]
  beschreibung: string
  freieZeiten: FreieZeit[]
  /** Je Fach der Name der Lehrperson, die unterschreiben soll */
  lehrpersonen: Record<string, string>
  blaetter: Bestaetigungsblatt[]
  /** Wann die Angaben gespeichert und die Blätter erstellt wurden */
  angelegtAm: Zeit
  /** Wann die unterschriebenen Blätter gesendet wurden (erst ab Stufe „offen“) */
  eingereichtAm?: Zeit
  status: "blatt" | "offen" | "rueckfrage" | "freigegeben" | "abgelehnt"
  /** Rückfragen der SV und Antworten */
  verlauf: { von: string; text: string; zeit: Zeit }[]
  begruendung?: string
  entschiedenAm?: Zeit
  entschiedenVon?: string
}

/** Angefangene Tutor-Anmeldung: wird bei jeder Eingabe gespeichert, damit nach dem Schließen nichts verloren ist */
export type TutorEntwurf = {
  schritt: number
  faecher: string[]
  lehrpersonen: Record<string, string>
  sprachen: string[]
  beschreibung: string
  freieZeiten: FreieZeit[]
  einverstanden: boolean
  geaendertAm: Zeit
}

// ---------------------------------------------------------------------------
// Team-Chat (Plattform-Admin, SV und wen der Plattform-Admin sonst dazunimmt)
// ---------------------------------------------------------------------------

export type TeamNachricht = { id: string; von: string; zeit: Zeit; text: string }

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
  | "team"
  | "neuigkeit"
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

/** Wer eine Neuigkeit bekommt. Leere Liste = alle. Der Plattform-Admin sieht immer alle. */
export type NeuigkeitGruppe = "schueler" | "sv" | "lehrperson" | "schuladmin"

/**
 * Neuigkeit des Plattform-Admins an alle (oder an einzelne Rollen): Neuerungen, wichtige Infos zur App.
 * Wer sie bekommt, sieht einen Hinweis bei der Glocke; alle Neuigkeiten stehen unter „Neuigkeiten“.
 */
export type Neuigkeit = {
  id: string
  titel: string
  text: string
  /** Bis zu drei Bilder (verkleinert, als data:-Adresse) mit einer kurzen Beschreibung für Screenreader */
  bilder: { daten: string; alt: string }[]
  von: string
  am: Zeit
  an: NeuigkeitGruppe[]
  /** Wichtige Neuigkeiten stehen zusätzlich hervorgehoben auf der Startseite */
  wichtig: boolean
  geaendertAm?: Zeit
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
  /** Klassenvorstand je Klasse (Klasse → Lehrperson), eingetragen unter Plattform → Klassenlisten */
  klassenvorstaende: Record<string, string>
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
// Plattform-Einstellungen (nur der Plattform-Admin)
// ---------------------------------------------------------------------------

/** Bereiche mit eigenem Menü. Schüler und Tutoren teilen sich „schueler“. */
export type TabBereich = "schueler" | "sv" | "lehrperson" | "schuladmin" | "plattform"

/** Wer eine Benachrichtigung zu Tutor-Anmeldungen bekommt */
export type MeldeEmpfaenger = "plattform" | "sv" | "schuladmin"

/** Eigene Gestaltung eines QR-Codes (alles freiwillig; was fehlt, kommt aus dem gewählten Design) */
export type QrAnpassung = {
  vorne?: string
  hinten?: string
  auge?: string
  verlauf?: string
  form?: string
  augenForm?: string
  logo?: string
  rahmen?: string
  rahmenText?: string
}

export type PlattformEinstellungen = {
  /** Ab welcher Schulstufe man Nachhilfe geben darf (3 = ab der 3. Klasse) */
  tutorAbStufe: number
  /** Wer Tutor-Anmeldungen freigeben, ablehnen und pausieren darf. Der Plattform-Admin darf es immer. */
  freigabeDurch: { sv: boolean; schuladmin: boolean }
  /**
   * Wer das Blatt einer Tutor-Anmeldung unterschreibt: die Lehrperson, die das Fach unterrichtet (Standard), oder der
   * Klassenvorstand für alle Fächer. `inApp`: Die Lehrperson bekommt das Blatt in ihr Konto und kann dort unterschreiben.
   */
  unterschrift: { durch: "fach" | "klassenvorstand"; inApp: boolean }
  /** Wer wann Bescheid bekommt: sobald die Blätter erstellt sind, und sobald sie unterschrieben gesendet wurden */
  melden: { blatt: MeldeEmpfaenger[]; eingereicht: MeldeEmpfaenger[] }
  /**
   * Menü je Schule und Bereich: nur Abweichungen vom Standard (Adresse → sichtbar ja/nein).
   * Das Menü des Plattform-Admins selbst steht unter der Schule „*“.
   */
  tabs: Record<string, Partial<Record<TabBereich, Record<string, boolean>>>>
  /** Beispieldaten der eigenen Schule (erfundene Personen, Tutoren, Termine) und die erfundenen anderen Schulen */
  beispieldaten: boolean
  beispielSchulen: boolean
  /** An wen man sich bei Problemen wendet (steht ganz oben auf der Hilfe-Seite) */
  kontakt: { name: string; klasse: string; email: string }
  /** Endung der Schul-Adressen: In der echten App dürfen sich nur Konten mit dieser Endung anmelden */
  schulDomain: string
  /** Team-Chat für SV, Verwaltung und wen der Plattform-Admin sonst dazunimmt (Standard: aus) */
  teamChat: { an: boolean; name: string; mitglieder: string[]; ganzeSv: boolean; alleSchuladmins: boolean }
  /** Hilfe-Bot: auf der Hilfe-Seite (`an`) und, wenn gewünscht, zusätzlich als Griff am Rand jeder Seite (`knopf`, Standard: aus) */
  bot: { an: boolean; knopf: boolean }
  /** QR-Code: Link, gewähltes Design, eigene Anpassung und gemerkte Designs */
  qr: { link: string; design: string; anpassung: QrAnpassung; favoriten: string[] }
  /**
   * Verwaltung der Schule: Hat die Schule (noch) keine Schuladmins, übernehmen der Plattform-Admin und, wenn
   * gewünscht, die Schülervertretung deren Aufgaben. Datenanfragen darf der Plattform-Admin immer beantworten.
   */
  verwaltung: { schuladmin: boolean; datenanfragenSv: boolean }
  /** Der Plattform-Admin sieht selbst nie Werbung, außer er schaltet sie hier zum Ansehen ein */
  eigeneWerbung: boolean
  /** Die Regeln-Seite „So läuft's bei uns“: Inhalt, Aussehen und ob sie im Menü steht (Standard: aus). Siehe lib/seite.ts. */
  regelnSeite: EigeneSeite
  /** Statistik-Seite: ausgeblendete Standard-Kacheln und selbst angelegte Auswertungen */
  statistik: { aus: string[]; eigene: { id: string; titel: string; art: "seite" | "klick"; filter?: string; gruppe: "tag" | "name" | "bereich" | "geraet"; form: "linie" | "balken" | "zahl"; tage: 7 | 30 | 90 }[] }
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
export const DATENSCHUTZ_VERSION = "2026-12"

/**
 * Einwilligung beim ersten Start (wie ein Cookie-Banner, nur ehrlich): Name und Klasse zeigen ist nötig, damit die
 * App funktioniert. Profilbild und anonyme Statistik sind freiwillig und jederzeit unter „Profil & Privatsphäre“ änderbar.
 */
export type Einwilligung = { foto: boolean; statistik: boolean }

/** `ab14` stammt aus der früheren Altersfrage: Alte Stände im Browser tragen es noch, gelesen wird es nicht mehr */
export type Kenntnisnahme = { version: string; am: Zeit; ab14?: boolean; einwilligung?: Einwilligung }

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
  teamNachrichten: TeamNachricht
  neuigkeiten: Neuigkeit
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
  /** Was nur der Plattform-Admin einstellt: Menüs, Freigabe-Regeln, Benachrichtigungen, Team-Chat, QR-Code … */
  plattform: PlattformEinstellungen
  /** Angefangene Tutor-Anmeldungen je Person */
  entwuerfe: Record<string, TutorEntwurf>
  /** Sieht sich die Testperson gerade als Schülerin ohne Tutor-Bereich an? */
  nurSchueler: boolean
  /** Hat die Begrüßung schon einmal gesehen */
  begruesst: boolean
}

/** Die Testpersonen, als die man den Prototyp ansehen kann. Echt ist nur der Plattform-Admin (Bastian Klaus). */
export const TESTPERSONEN = {
  schueler: "lena-moser",
  sv: "marlene-hauser",
  lehrperson: "petra-url",
  schuladmin: "andrea-kofler",
  plattform: "bastian-klaus",
} as const

export const SCHULE_ID = "chs-villach"
