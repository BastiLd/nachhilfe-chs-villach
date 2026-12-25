// Hilfe-Bot: die Bausteine, aus denen Wissen und Antworten bestehen.

import type { Daten, Wochentag } from "@/lib/modell"
import type { Ansicht } from "@/lib/nav"

/** Was der Bot über die Person und die App weiß, während er antwortet */
export type BotKontext = {
  d: Daten
  ansicht: Ansicht
  ich: string
  /** Ist dieser Menüpunkt für die aktuelle Rolle eingeschaltet? */
  tab: (href: string) => boolean
  istTutor: boolean
  /** Adressen, die diese Person in ihrem Menü hat. Fehlt die Angabe, gelten alle Links. */
  seiten?: ReadonlySet<string>
  /** Echte App mit Anmeldung über das Schulkonto (sonst: Prototyp, alles bleibt im Browser) */
  echt?: boolean
  /** Öffentliche Vorschau ohne Beispieldaten */
  oeffentlich?: boolean
}

/** Was der Bot aus der Frage herausliest (zusätzlich zum Thema) */
export type Erkannt = {
  /** Fach, z. B. „Mathematik“ (auch aus „mathe“, „bwl“, „rewe“) */
  fach?: string
  /** Schulstufe, z. B. 2 aus „2. klasse“, „zweite“, „2bkmd“ */
  stufe?: number
  /** Wochentag, auch aus „heute“ und „morgen“ */
  tag?: Wochentag
  /** Sprache, in der jemand erklärt haben möchte („auf Englisch“) */
  sprache?: string
  /** Vorname einer Tutorin oder eines Tutors aus der Übersicht (Kennung der Person) */
  tutor?: string
  /** „online“ oder „in der Schule“ */
  ort?: "online" | "vor-ort"
  /** Der Name der Kontaktperson steht in der Frage („wer ist bastian“) */
  kontakt?: boolean
}

export type BotLink = { href: string; text: string }

/** Eine Tutorin oder ein Tutor als kleine Karte in der Antwort (nur, was auch die Übersicht zeigt) */
export type BotPerson = {
  id: string
  name: string
  vorname: string
  klasse?: string
  faecher: string[]
  /** „Mo 14:00–16:00“ */
  zeiten: string[]
  /** Schul-Adresse für „In Teams schreiben“ (nur für Schülerinnen und Schüler, die Nachhilfe suchen) */
  email?: string
  /** Vorgeschlagener Anfang der Nachricht in Teams */
  teamsText?: string
  /** Ist Buchen in der App eingeschaltet: Adresse, die gleich den Buchungsdialog öffnet */
  buchen?: string
}

/** Der Weg der eigenen Tutor-Anmeldung als Leiste: Schritte und wo man gerade steht */
export type BotStand = {
  schritte: string[]
  /** Nummer des aktuellen Schritts (0 = erster); gleich der Anzahl heißt: alles geschafft */
  aktuell: number
  /** Der aktuelle Schritt hängt (Rückfrage, abgelehnt) */
  haengt?: boolean
}

/** Etwas, das der Bot auf Knopfdruck gleich selbst macht */
export type BotAktion =
  | { art: "darstellung"; wert: "light" | "dark" | "system"; text: string }
  /** Eine Stelle der Seite zeigen (hingleiten, aufleuchten): CSS-Auswahl, die erste sichtbare gewinnt */
  | { art: "zeigen"; ziel: string[]; text: string }

/** Laune des Bot-Gesichts zu einer Antwort */
export type Stimmung = "froh" | "herz" | "zwinker" | "ratlos" | "ernst" | "stolz"

export type BotAntwort = {
  /**
   * Absätze; **so** wird fett. Wo die Person angesprochen wird, stehen beide Formen: {du-Form|Sie-Form}.
   * Lehrpersonen bekommen die zweite, alle anderen die erste (setzt `anrede` in helfer.ts um).
   */
  text: string[]
  /** Nummerierte Schritte nach dem Text */
  schritte?: string[]
  /** Aufzählung nach dem Text */
  punkte?: string[]
  /** Absätze nach Schritten und Aufzählung */
  danach?: string[]
  personen?: BotPerson[]
  stand?: BotStand
  links?: BotLink[]
  /** Knopf „In Teams schreiben“ */
  teams?: { email: string; name: string; text: string }
  aktionen?: BotAktion[]
  /** Weitere Fragen als antippbare Vorschläge */
  vorschlaege?: string[]
  /** Kennung des Themas (für Rückfragen wie „und wie lange dauert das?“) */
  thema?: string
  /** Wie sicher sich der Bot war (0 bis 1) */
  sicherheit?: number
  /** Ernste Antwort (Notfall): wird hervorgehoben */
  ernst?: boolean
  stimmung?: Stimmung
  /** Der Bot hat geraten: Die Antwort beginnt mit „Ich glaube, du meinst …“ */
  geraten?: string
}

/** Gruppen, nach denen die Themen im Bot geordnet sind */
export type Gruppe = "Nachhilfe finden" | "Tutor werden" | "Als Tutor" | "Die App" | "Profil & Daten" | "Hilfe" | "Freigaben" | "Lehrpersonen" | "Verwaltung" | "Plattform" | "Plaudern" | "Anderes"

export type Absicht = {
  id: string
  gruppe: Gruppe
  /** Die Frage, wie der Bot sie selbst vorschlägt („Wie werde ich Tutor?“), mit {du|Sie}-Formen wie in Antworten */
  frage: string
  /** So fragen Leute danach. Je mehr verschiedene, desto besser versteht der Bot. */
  beispiele: string[]
  /** Wörter, die sehr stark für dieses Thema sprechen (normalisiert, Stämme reichen) */
  stichwoerter?: string[]
  /** Für welche Rollen das Thema gedacht ist (passt es zur Rolle, zählt es etwas mehr) */
  fuer?: Ansicht[]
  /** Nur für diese Rollen überhaupt beantworten (sonst „das stellt … ein“) */
  nurFuer?: Ansicht[]
  /** Geplauder („hallo“, „danke“): wird nie als Frage vorgeschlagen */
  plaudern?: boolean
  /** Nie als Frage vorschlagen, zum Beispiel weil sie ohne einen Namen aus der Frage keinen Sinn ergibt */
  versteckt?: boolean
  antwort: (k: BotKontext, e: Erkannt) => BotAntwort
}
