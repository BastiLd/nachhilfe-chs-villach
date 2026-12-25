import {
  Award,
  BellRing,
  BookOpen,
  BookUser,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CalendarX,
  ChartNoAxesCombined,
  CirclePlus,
  CircleQuestionMark,
  ClipboardCheck,
  FileLock2,
  FilePenLine,
  GraduationCap,
  House,
  IdCard,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Newspaper,
  Palette,
  PanelLeft,
  QrCode,
  ScrollText,
  Search,
  School,
  Send,
  Settings,
  ShieldUser,
  UserRoundCog,
  Users,
  UsersRound,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import type { PlattformEinstellungen, TabBereich } from "@/lib/modell"

/** Rollen, zwischen denen der Plattform-Admin mit „Ansicht als …“ wechseln kann */
export type Ansicht = "schueler" | "tutor" | "sv" | "lehrperson" | "schuladmin" | "plattform"

export const ansichten: Record<Ansicht, { label: string; home: string; beschreibung: string }> = {
  schueler: { label: "Schüler", home: "/", beschreibung: "Tutoren finden und in Teams anschreiben" },
  tutor: { label: "Schüler & Tutor", home: "/", beschreibung: "zusätzlich das eigene Tutor-Profil" },
  sv: { label: "SV-Mitglied", home: "/sv", beschreibung: "Tutor-Anmeldungen freigeben" },
  lehrperson: { label: "Lehrperson", home: "/lehrer", beschreibung: "nur das Nötigste: Übersicht und Unterschriften" },
  schuladmin: { label: "Schuladmin", home: "/admin", beschreibung: "Verwaltung der CHS Villach" },
  plattform: { label: "Plattform-Admin", home: "/plattform", beschreibung: "alles einstellen und verwalten" },
}

/** Zu welchem Menü-Bereich eine Ansicht gehört (Schüler und Tutoren teilen sich eines) */
export const tabBereichVon: Record<Ansicht, TabBereich> = {
  schueler: "schueler",
  tutor: "schueler",
  sv: "sv",
  lehrperson: "lehrperson",
  schuladmin: "schuladmin",
  plattform: "plattform",
}

export const tabBereichName: Record<TabBereich, string> = {
  schueler: "Schüler und Tutoren",
  sv: "Schülervertretung",
  lehrperson: "Lehrpersonen",
  schuladmin: "Schuladmins",
  plattform: "Plattform-Admin (du)",
}

/** Rote Zähler kommen nicht von hier, sondern aus dem Bestand (`zaehler()` in abfragen.ts) */
export type NavItem = { title: string; href: string; icon: LucideIcon }

export type NavGroup = { label?: string; items: NavItem[] }

/**
 * Ein möglicher Menüpunkt. Welche davon wirklich zu sehen sind, stellt der Plattform-Admin je Schule und
 * Bereich ein (Plattform → Menüs & Tabs). `standard` ist der Zustand, solange er nichts geändert hat.
 */
export type TabDef = NavItem & {
  gruppe?: string
  standard: boolean
  /** Lässt sich nicht ausblenden (Startseite, Hilfe, die Menü-Verwaltung selbst) */
  fest?: boolean
  /** Erscheint nur unter dieser Bedingung, auch wenn der Tab eingeschaltet ist */
  wenn?: "tutor" | "keinTutor" | "teamChat" | "freigabe" | "datenanfragen" | "regelnSeite"
  /** Anderer Titel für Tutorinnen und Tutoren */
  titelTutor?: string
  /** Anderes Symbol für Tutorinnen und Tutoren */
  iconTutor?: LucideIcon
  /** Kurze Erklärung in der Menü-Verwaltung */
  info: string
}

const profil = (gruppe: string): TabDef => ({
  title: "Profil & Privatsphäre",
  href: "/profil",
  icon: UserRoundCog,
  gruppe,
  standard: true,
  info: "Eigene Angaben, Privatsphäre-Schalter, eigene Daten ansehen und löschen lassen.",
})
const hilfe = (gruppe: string): TabDef => ({
  title: "Hilfe",
  href: "/hilfe",
  icon: CircleQuestionMark,
  gruppe,
  standard: true,
  fest: true,
  info: "Kontakt zu dir (Teams), der Hilfe-Bot und häufige Fragen. Bleibt immer sichtbar.",
})
const neuigkeiten = (gruppe: string): TabDef => ({
  title: "Neuigkeiten",
  href: "/neuigkeiten",
  icon: Newspaper,
  gruppe,
  standard: true,
  info: "Was du an alle schickst: Neuerungen und wichtige Infos. Neue erscheinen auch bei der Glocke.",
})
const regelnSeite = (gruppe: string): TabDef => ({
  title: "So läuft’s",
  href: "/regeln",
  icon: ScrollText,
  gruppe,
  standard: true,
  wenn: "regelnSeite",
  info: "Die Regeln der Nachhilfe. Erscheint erst, wenn du die Seite unter Plattform → Regeln-Seite einschaltest.",
})
const teamChat = (gruppe: string): TabDef => ({
  title: "Team-Chat",
  href: "/team-chat",
  icon: MessagesSquare,
  gruppe,
  standard: true,
  wenn: "teamChat",
  info: "Erscheint nur bei Mitgliedern, und nur wenn du den Team-Chat einschaltest (Plattform → Nachrichten).",
})

/** Alle möglichen Menüpunkte je Bereich, in der Reihenfolge, in der sie im Menü stehen */
export const alleTabs: Record<TabBereich, TabDef[]> = {
  schueler: [
    { title: "Startseite", href: "/", icon: House, standard: true, fest: true, info: "Einstieg: So geht's, Fächer, der Weg zu den Tutoren." },
    { title: "Tutoren", href: "/tutoren", icon: Search, gruppe: "Nachhilfe", standard: true, info: "Übersicht: Wer gibt Nachhilfe, in welchem Fach, wann. Kontakt über Teams." },
    {
      title: "Tutor werden",
      titelTutor: "Mein Tutor-Bereich",
      iconTutor: IdCard,
      href: "/tutor-werden",
      icon: GraduationCap,
      gruppe: "Nachhilfe",
      standard: true,
      info: "Anmeldung als Tutorin oder Tutor: Fächer, Blatt für die Lehrperson, Hochladen, Senden.",
    },
    { title: "Meine Tutoren", href: "/meine-tutoren", icon: Users, gruppe: "Buchen über die App", standard: false, info: "Tutoren, bei denen man schon gebucht hat. Nur sinnvoll mit „Meine Buchungen“." },
    { title: "Meine Buchungen", href: "/buchungen", icon: CalendarCheck, gruppe: "Buchen über die App", standard: false, info: "Termine direkt in der App anfragen und verwalten. Aus: Termine werden privat über Teams ausgemacht." },
    { title: "Meine Schüler", href: "/meine-schueler", icon: BookUser, gruppe: "Buchen über die App", standard: false, wenn: "tutor", info: "Für Tutoren: wen sie in der App betreuen." },
    { title: "Meine Sessions", href: "/sessions", icon: CalendarClock, gruppe: "Buchen über die App", standard: false, wenn: "tutor", info: "Für Tutoren: Anfragen und Termine in der App." },
    { title: "Zertifikat", href: "/zertifikat", icon: Award, gruppe: "Buchen über die App", standard: false, wenn: "tutor", info: "Für Tutoren: gezählte Stunden. Braucht Termine in der App." },
    { title: "Kalender", href: "/kalender", icon: CalendarDays, gruppe: "Buchen über die App", standard: false, info: "Alle eigenen Termine und Kurse in einer Woche." },
    { title: "Kursangebote", href: "/kurse", icon: BookOpen, gruppe: "Weitere Funktionen", standard: false, info: "Förderkurse von Lehrpersonen mit Anmeldung." },
    { title: "Nachrichten", href: "/nachrichten", icon: MessageCircle, gruppe: "Weitere Funktionen", standard: false, info: "Chat in der App. Aus: Geschrieben wird privat über Teams." },
    { title: "Dein Look", href: "/look", icon: Palette, gruppe: "Weitere Funktionen", standard: false, info: "Eigene Figur gestalten." },
    teamChat("Allgemein"),
    neuigkeiten("Allgemein"),
    regelnSeite("Allgemein"),
    profil("Allgemein"),
    hilfe("Allgemein"),
  ],
  sv: [
    { title: "Freigaben", href: "/sv", icon: ClipboardCheck, standard: true, fest: true, info: "Tutor-Anmeldungen ansehen, freigeben, ablehnen, pausieren." },
    { title: "Tutoren verwalten", href: "/sv/tutoren", icon: UsersRound, gruppe: "Schülervertretung", standard: true, info: "Übersicht aller Tutorinnen und Tutoren, pausieren und fortsetzen." },
    { title: "Datenanfragen", href: "/sv/datenanfragen", icon: FileLock2, gruppe: "Schülervertretung", standard: true, wenn: "datenanfragen", info: "Nur wenn du der SV das erlaubst (Regeln → Verwaltung der Schule)." },
    teamChat("Allgemein"),
    neuigkeiten("Allgemein"),
    regelnSeite("Allgemein"),
    profil("Allgemein"),
    hilfe("Allgemein"),
  ],
  lehrperson: [
    { title: "Startseite", href: "/lehrer", icon: House, standard: true, fest: true, info: "Kurz erklärt, worum es geht, und wer die Lehrperson auf einem Blatt genannt hat." },
    { title: "Tutoren", href: "/lehrer/tutoren", icon: Search, gruppe: "Nachhilfe", standard: true, info: "Übersicht aller Tutorinnen und Tutoren." },
    { title: "Meine Förderkurse", href: "/lehrer/kurse", icon: BookOpen, gruppe: "Förderkurse", standard: false, info: "Eigene Förderkurse betreuen." },
    { title: "Förderkurs erstellen", href: "/lehrer/kurs-erstellen", icon: CirclePlus, gruppe: "Förderkurse", standard: false, info: "Neuen Förderkurs anlegen." },
    { title: "Nachrichten", href: "/lehrer/nachrichten", icon: MessageCircle, gruppe: "Allgemein", standard: false, info: "Chat in der App." },
    teamChat("Allgemein"),
    neuigkeiten("Allgemein"),
    regelnSeite("Allgemein"),
    profil("Allgemein"),
    hilfe("Allgemein"),
  ],
  schuladmin: [
    { title: "Startseite", href: "/admin", icon: House, standard: true, fest: true, info: "Überblick über die Schule." },
    { title: "Freigaben", href: "/admin/bewerbungen", icon: ClipboardCheck, gruppe: "Verwaltung", standard: true, wenn: "freigabe", info: "Tutor-Anmeldungen freigeben. Nur wenn Schuladmins freigeben dürfen (Regeln & Benachrichtigungen)." },
    { title: "Nutzer", href: "/admin/nutzer", icon: Users, gruppe: "Verwaltung", standard: true, info: "Konten der Schule." },
    { title: "Datenanfragen", href: "/admin/datenanfragen", icon: FileLock2, gruppe: "Verwaltung", standard: true, info: "Auskunft, Berichtigung, Löschung (DSGVO)." },
    { title: "Einstellungen", href: "/admin/einstellungen", icon: Settings, gruppe: "Verwaltung", standard: true, info: "Fächer, Klassen, Erscheinungsbild, Datenschutz." },
    { title: "Sessions", href: "/admin/sessions", icon: CalendarRange, gruppe: "Buchen über die App", standard: false, info: "Alle Termine. Braucht Buchungen in der App." },
    { title: "Nicht erschienen", href: "/admin/nicht-erschienen", icon: UserX, gruppe: "Buchen über die App", standard: false, info: "Klärungsfälle. Braucht Buchungen in der App." },
    { title: "Absagen", href: "/admin/stornierungen", icon: CalendarX, gruppe: "Buchen über die App", standard: false, info: "Abgesagte Termine. Braucht Buchungen in der App." },
    { title: "Förderkurse", href: "/admin/foerderkurse", icon: BookOpen, gruppe: "Weitere Funktionen", standard: false, info: "Förderkurse der Schule." },
    { title: "Finanzen", href: "/admin/finanzen", icon: Wallet, gruppe: "Weitere Funktionen", standard: false, info: "Lizenz und Rechnungen der Schule." },
    { title: "Nachrichten", href: "/admin/nachrichten", icon: MessageCircle, gruppe: "Weitere Funktionen", standard: false, info: "Chat in der App und gemeldete Nachrichten." },
    teamChat("Allgemein"),
    neuigkeiten("Allgemein"),
    regelnSeite("Allgemein"),
    profil("Allgemein"),
    hilfe("Allgemein"),
  ],
  plattform: [
    { title: "Übersicht", href: "/plattform", icon: LayoutDashboard, standard: true, fest: true, info: "Alle Schulen und was gerade offen ist." },
    { title: "Freigaben", href: "/plattform/freigaben", icon: ClipboardCheck, gruppe: "Verwalten", standard: true, info: "Tutor-Anmeldungen in allen Stufen." },
    { title: "Personen & Rollen", href: "/plattform/personen", icon: UsersRound, gruppe: "Verwalten", standard: true, info: "Schüler, Tutoren, SV, Lehrpersonen, Schuladmins: Rollen geben, nehmen, pausieren." },
    { title: "Klassenlisten", href: "/plattform/klassen", icon: School, gruppe: "Verwalten", standard: true, info: "Wer in welche Klasse geht, mit Klassenvorstand. Eine oder alle Klassen ausdrucken." },
    { title: "Datenanfragen", href: "/plattform/datenanfragen", icon: FileLock2, gruppe: "Verwalten", standard: true, info: "Auskunft, Berichtigung, Löschung (DSGVO), falls die Schule keinen Schuladmin dafür hat." },
    { title: "Neuigkeiten senden", href: "/plattform/neuigkeiten", icon: Send, gruppe: "Verwalten", standard: true, info: "Neuerungen und wichtige Infos an alle oder an einzelne Rollen schicken, mit Bildern." },
    { title: "Nachrichten", href: "/plattform/nachrichten", icon: MessagesSquare, gruppe: "Verwalten", standard: true, info: "Dein Team-Chat: Mitglieder wählen, ein- und ausschalten, schreiben." },
    { title: "Statistik", href: "/plattform/statistik", icon: ChartNoAxesCombined, gruppe: "Verwalten", standard: true, info: "Anonyme Zahlen: Was wird genutzt, welche Fächer sind gefragt, wie läuft die Tutor-Anmeldung." },
    { title: "Menüs & Tabs", href: "/plattform/tabs", icon: PanelLeft, gruppe: "Einstellen", standard: true, fest: true, info: "Diese Seite. Bleibt immer sichtbar." },
    { title: "Regeln & Benachrichtigungen", href: "/plattform/regeln", icon: BellRing, gruppe: "Einstellen", standard: true, info: "Wer freigibt, wer wann Bescheid bekommt, Beispieldaten, Kontakt." },
    { title: "Regeln-Seite", href: "/plattform/regeln-seite", icon: FilePenLine, gruppe: "Einstellen", standard: true, info: "Die Seite „So läuft’s bei uns“ schreiben und gestalten, ein- und ausblenden." },
    /* KI: Auch der Plattform-Admin stellt die Schule ein (Fächer, Regeln, Erscheinungsbild samt Dekoration), ohne erst die Rolle zu wechseln */
    { title: "Schule & Erscheinungsbild", href: "/plattform/einstellungen", icon: Palette, gruppe: "Einstellen", standard: true, info: "Fächer, Klassen, Regeln, Datenschutz und das Erscheinungsbild der Schule mit Designs und Dekoration." },
    { title: "QR-Code & Teilen", href: "/plattform/qr", icon: QrCode, gruppe: "Einstellen", standard: true, info: "QR-Code gestalten und Texte zum Weiterschicken." },
    // Versteckt, bis der Plattform-Admin sie hier selbst einblendet (Entscheidung vom 2.12.2026: klein starten)
    { title: "Schuladmins", href: "/plattform/schuladmins", icon: ShieldUser, gruppe: "Versteckt: weitere Schulen und Geld", standard: false, info: "Schuladmins je Schule einladen. Standard: aus." },
    { title: "Werbung & Lizenzen", href: "/plattform/werbung", icon: Megaphone, gruppe: "Versteckt: weitere Schulen und Geld", standard: false, info: "Lizenzstufen der Schulen. Dieser Schalter schaltet auch die Anzeigen auf der Startseite frei: Solange er aus ist, gibt es nirgends Werbung. Vorher braucht es das Okay der Direktion (§ 46 Abs. 3 SchUG)." },
    { title: "Finanzen", href: "/plattform/finanzen", icon: Wallet, gruppe: "Versteckt: weitere Schulen und Geld", standard: false, info: "Einnahmen, Ausgaben, Rechnungen. Standard: aus." },
    neuigkeiten("Allgemein"),
    regelnSeite("Allgemein"),
    profil("Allgemein"),
    hilfe("Allgemein"),
  ],
}

/** Unter welcher Schule das Menü eines Bereichs gespeichert ist: das eigene Menü des Plattform-Admins unter „*“ */
export const tabSchule = (bereich: TabBereich, schuleId: string) => (bereich === "plattform" ? "*" : schuleId)

/** Ist dieser Menüpunkt für diese Schule eingeschaltet? (Bedingungen wie „nur Tutoren“ kommen erst im Menü dazu.) */
export function tabAn(p: PlattformEinstellungen, schuleId: string, bereich: TabBereich, href: string) {
  const def = alleTabs[bereich].find((t) => t.href === href)
  if (!def) return false
  if (def.fest) return true
  return p.tabs[tabSchule(bereich, schuleId)]?.[bereich]?.[href] ?? def.standard
}

export type MenueLage = {
  tutor: boolean
  /** Team-Chat eingeschaltet und diese Person ist Mitglied */
  teamChat: boolean
  /** Diese Rolle darf Tutor-Anmeldungen freigeben */
  freigabe: boolean
  /** Die Schülervertretung darf Datenanfragen beantworten */
  datenanfragen?: boolean
  /** Der Plattform-Admin hat die Regeln-Seite eingeschaltet */
  regelnSeite?: boolean
  /** Adressen, die wegen eines ausgeschalteten Moduls der Schule wegfallen */
  aus?: Set<string>
}

/** Das Menü eines Bereichs, so wie es der Plattform-Admin eingestellt hat */
export function menueFuer(p: PlattformEinstellungen, schuleId: string, bereich: TabBereich, lage: MenueLage): NavGroup[] {
  const gruppen: NavGroup[] = []
  for (const t of alleTabs[bereich]) {
    if (!tabAn(p, schuleId, bereich, t.href) || lage.aus?.has(t.href)) continue
    if (t.wenn === "tutor" && !lage.tutor) continue
    if (t.wenn === "keinTutor" && lage.tutor) continue
    if (t.wenn === "teamChat" && !lage.teamChat) continue
    if (t.wenn === "freigabe" && !lage.freigabe) continue
    if (t.wenn === "datenanfragen" && !lage.datenanfragen) continue
    if (t.wenn === "regelnSeite" && !lage.regelnSeite) continue
    const eintrag: NavItem = { title: lage.tutor && t.titelTutor ? t.titelTutor : t.title, href: t.href, icon: lage.tutor && t.iconTutor ? t.iconTutor : t.icon }
    const letzte = gruppen.at(-1)
    if (letzte && letzte.label === t.gruppe) letzte.items.push(eintrag)
    else gruppen.push({ label: t.gruppe, items: [eintrag] })
  }
  return gruppen
}

/** Seiten, die zu einem abschaltbaren Modul gehören (Verwaltung → Einstellungen → Module) */
export const modulSeiten = {
  foerderkurse: ["/kurse", "/lehrer/kurse", "/lehrer/kurs-erstellen", "/admin/foerderkurse", "/admin/foerderkurs-erstellen"],
  chat: ["/nachrichten", "/lehrer/nachrichten", "/admin/nachrichten"],
  zertifikat: ["/zertifikat"],
} as const

export const footerLinks = [
  { title: "Datenschutz", href: "/datenschutz" },
  { title: "Cookies", href: "/cookies" },
  { title: "Impressum", href: "/impressum" },
]

export type Bereich = "student" | "sv" | "lehrperson" | "schuladmin" | "plattform"

/** Seiten, die allen Rollen gehören: Dort bleibt man in dem Bereich, aus dem man kommt */
const gemeinsam = ["/datenschutz", "/cookies", "/impressum", "/lizenzen", "/regeln", "/hilfe", "/profil", "/team-chat", "/app-installieren", "/neuigkeiten"]

/** Welche Rolle gehört zu einer Adresse? Schüler und Tutor teilen sich denselben Bereich. */
export function bereichFuer(pathname: string): Bereich | "gemeinsam" {
  const unter = (basis: string) => pathname === basis || pathname.startsWith(`${basis}/`)
  if (unter("/plattform")) return "plattform"
  if (unter("/admin")) return "schuladmin"
  if (unter("/lehrer")) return "lehrperson"
  if (unter("/sv")) return "sv"
  if (gemeinsam.some(unter)) return "gemeinsam"
  return "student"
}

/**
 * Welcher Menüeintrag ist gerade aktiv? Der längste passende (z. B. /plattform/nachrichten statt /plattform),
 * damit nie zwei Einträge gleichzeitig markiert sind. Die Startseite gilt nur, wenn man genau dort ist.
 */
export function aktiverEintrag(hrefs: string[], pathname: string, home: string): string | undefined {
  return hrefs.filter((href) => pathname === href || (href !== home && href !== "/" && pathname.startsWith(`${href}/`))).sort((a, b) => b.length - a.length)[0]
}

/** Seiten nur für Tutoren */
export const tutorSeiten = ["/meine-schueler", "/sessions", "/zertifikat"]
