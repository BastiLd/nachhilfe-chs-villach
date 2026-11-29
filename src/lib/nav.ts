import {
  Award,
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CalendarX,
  CircleQuestionMark,
  CirclePlus,
  FileCheck,
  GraduationCap,
  HandHeart,
  House,
  Megaphone,
  MessageCircle,
  Palette,
  Search,
  Settings,
  ShieldCheck,
  UserRoundCog,
  UserX,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"

/** Rollen, zwischen denen der Plattform-Admin mit „Ansicht als …“ wechseln kann */
export type Ansicht = "schueler" | "tutor" | "lehrperson" | "schuladmin" | "plattform"

export const ansichten: Record<Ansicht, { label: string; home: string; beschreibung: string }> = {
  schueler: { label: "Schüler", home: "/", beschreibung: "Tutoren finden, buchen, Kurse" },
  tutor: { label: "Schüler & Tutor", home: "/", beschreibung: "zusätzlich Anfragen und eigene Schüler" },
  lehrperson: { label: "Lehrperson", home: "/lehrer", beschreibung: "Förderkurse anlegen und betreuen" },
  schuladmin: { label: "Schuladmin", home: "/admin", beschreibung: "Verwaltung der CHS Villach" },
  plattform: { label: "Plattform-Admin", home: "/plattform", beschreibung: "alle Schulen, Werbung, Lizenzen" },
}

/** Rote Zähler kommen nicht von hier, sondern aus dem Bestand (`zaehler()` in abfragen.ts) */
export type NavItem = { title: string; href: string; icon: LucideIcon }

export type NavGroup = { label?: string; items: NavItem[] }

const allgemein = (nachrichten: string): NavGroup => ({
  label: "Allgemein",
  items: [
    { title: "Nachrichten", href: nachrichten, icon: MessageCircle },
    { title: "Profil & Privatsphäre", href: "/profil", icon: UserRoundCog },
    { title: "Hilfe", href: "/hilfe", icon: CircleQuestionMark },
  ],
})

/** `mitZertifikat`: auch ohne Tutor-Rolle, wenn es aus früherer Nachhilfe Stunden gibt */
export function studentNav(mitTutor: boolean, mitZertifikat = false): NavGroup[] {
  return [
    { items: [{ title: "Startseite", href: "/", icon: House }] },
    {
      label: "Schüler",
      items: [
        { title: "Finde Tutoren", href: "/tutoren", icon: Search },
        { title: "Meine Tutoren", href: "/meine-tutoren", icon: Users },
        { title: "Meine Buchungen", href: "/buchungen", icon: CalendarCheck },
      ],
    },
    mitTutor
      ? {
          label: "Tutoren",
          items: [
            { title: "Meine Schüler", href: "/meine-schueler", icon: GraduationCap },
            { title: "Meine Sessions", href: "/sessions", icon: CalendarClock },
            { title: "Zertifikat", href: "/zertifikat", icon: Award },
          ],
        }
      : {
          label: "Tutoren",
          items: [
            { title: "Tutor werden", href: "/tutor-werden", icon: HandHeart },
            ...(mitZertifikat ? [{ title: "Zertifikat", href: "/zertifikat", icon: Award }] : []),
          ],
        },
    { label: "Förderkurse", items: [{ title: "Kursangebote", href: "/kurse", icon: BookOpen }] },
    {
      label: "Allgemein",
      items: [
        { title: "Kalender", href: "/kalender", icon: CalendarDays },
        { title: "Nachrichten", href: "/nachrichten", icon: MessageCircle },
        { title: "Dein Look", href: "/look", icon: Palette },
        { title: "Profil & Privatsphäre", href: "/profil", icon: UserRoundCog },
        { title: "Hilfe", href: "/hilfe", icon: CircleQuestionMark },
      ],
    },
  ]
}

export const lehrerNav: NavGroup[] = [
  {
    label: "Förderkurse",
    items: [
      { title: "Meine Förderkurse", href: "/lehrer", icon: BookOpen },
      { title: "Förderkurs erstellen", href: "/lehrer/kurs-erstellen", icon: CirclePlus },
    ],
  },
  allgemein("/lehrer/nachrichten"),
]

export const adminNav: NavGroup[] = [
  { items: [{ title: "Startseite", href: "/admin", icon: House }] },
  {
    label: "Verwaltung",
    items: [
      { title: "Bewerbungen", href: "/admin/bewerbungen", icon: FileCheck },
      { title: "Nutzer", href: "/admin/nutzer", icon: Users },
      { title: "Sessions", href: "/admin/sessions", icon: CalendarRange },
      { title: "Förderkurse", href: "/admin/foerderkurse", icon: BookOpen },
      { title: "Nicht erschienen", href: "/admin/nicht-erschienen", icon: UserX },
      { title: "Absagen", href: "/admin/stornierungen", icon: CalendarX },
      { title: "Datenanfragen", href: "/admin/datenanfragen", icon: ShieldCheck },
      { title: "Finanzen", href: "/admin/finanzen", icon: Wallet },
      { title: "Einstellungen", href: "/admin/einstellungen", icon: Settings },
    ],
  },
  allgemein("/admin/nachrichten"),
]

export const plattformNav: NavGroup[] = [
  {
    label: "Plattform",
    items: [
      { title: "Schulen", href: "/plattform", icon: Building2 },
      { title: "Werbung & Lizenzen", href: "/plattform/werbung", icon: Megaphone },
      { title: "Finanzen", href: "/plattform/finanzen", icon: Wallet },
      { title: "Schuladmins", href: "/plattform/schuladmins", icon: ShieldCheck },
    ],
  },
  {
    label: "Allgemein",
    items: [
      { title: "Profil & Privatsphäre", href: "/profil", icon: UserRoundCog },
      { title: "Hilfe", href: "/hilfe", icon: CircleQuestionMark },
    ],
  },
]

/** Seiten, die zu einem abschaltbaren Modul gehören (Verwaltung → Einstellungen → Module) */
export const modulSeiten = {
  foerderkurse: ["/kurse", "/lehrer", "/lehrer/kurs-erstellen", "/admin/foerderkurse", "/admin/foerderkurs-erstellen"],
  chat: ["/nachrichten", "/lehrer/nachrichten", "/admin/nachrichten"],
  zertifikat: ["/zertifikat"],
} as const

export const footerLinks = [
  { title: "Datenschutz", href: "/datenschutz" },
  { title: "Cookies", href: "/cookies" },
  { title: "Impressum", href: "/impressum" },
]

export type Bereich = "student" | "lehrperson" | "schuladmin" | "plattform"

/** Seiten, die allen Rollen gehören: Dort bleibt man in dem Bereich, aus dem man kommt */
const gemeinsam = ["/datenschutz", "/cookies", "/impressum", "/hilfe", "/profil"]

/** Welche Rolle gehört zu einer Adresse? Schüler und Tutor teilen sich denselben Bereich. */
export function bereichFuer(pathname: string): Bereich | "gemeinsam" {
  const unter = (basis: string) => pathname === basis || pathname.startsWith(`${basis}/`)
  if (unter("/plattform")) return "plattform"
  if (unter("/admin")) return "schuladmin"
  if (unter("/lehrer")) return "lehrperson"
  if (gemeinsam.some(unter)) return "gemeinsam"
  return "student"
}

/** Seiten nur für Tutoren */
export const tutorSeiten = ["/meine-schueler", "/sessions", "/zertifikat"]
