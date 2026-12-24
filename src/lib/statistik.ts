// ===== KI START: Anonyme Nutzungs-Statistik (ganze Datei) =====
// Gezählt wird nur, WAS genutzt wird, nie WER: je Tag ein Zähler für „Seite /tutoren am Handy im Schüler-Bereich“
// oder „Klick auf In Teams schreiben“. Es gibt keine Personen-Kennung, keine Sitzung, keine Uhrzeit, keinen Verlauf.
// Aus den Zählern lässt sich deshalb nicht ablesen, wer etwas getan hat oder in welcher Reihenfolge.
//
// Gezählt wird nur bei Personen, die der anonymen Statistik zugestimmt haben (Einwilligung beim ersten Start,
// änderbar unter „Profil & Privatsphäre“). Suchtexte, Namen und Eingaben werden nie erfasst: Bei Links zählt nur
// die Adresse ohne Anhang, bei Knöpfen nur ein fester Name aus dem Code (`data-statistik="…"`).
//
// Im Prototyp liegen die Zähler im Browser dieses Geräts. In der echten App zählt der Server genauso (nur Summen).

import type { ISODatum } from "@/lib/dates"
import type { TabBereich } from "@/lib/modell"
import { alleTabs } from "@/lib/nav"

export type EreignisArt = "seite" | "klick"
export type Geraet = "handy" | "computer"
export type Zaehlung = { tag: ISODatum; art: EreignisArt; name: string; bereich: string; geraet: Geraet; n: number }

const SCHLUESSEL = "nachhilfe-statistik-v1"
const TAGE_MAX = 120

type Speicher = Record<string, number>
const hoerer = new Set<() => void>()
let stand: Speicher | null = null
let liste: Zaehlung[] | null = null

function lade(): Speicher {
  if (stand) return stand
  try {
    const roh = JSON.parse(window.localStorage.getItem(SCHLUESSEL) ?? "{}")
    stand = roh && typeof roh === "object" && !Array.isArray(roh) ? (roh as Speicher) : {}
  } catch {
    stand = {}
  }
  return stand
}

const heuteLokal = (): ISODatum => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` as ISODatum
}

/** Ein Ereignis zählen. Nur aus Effekten und Klick-Handlern aufrufen (liest die Uhr). */
export function erfasse(art: EreignisArt, name: string, bereich: string) {
  if (typeof window === "undefined") return
  const s = { ...lade() }
  const geraet: Geraet = window.matchMedia("(max-width: 767px)").matches ? "handy" : "computer"
  const k = [heuteLokal(), art, name.slice(0, 60).replaceAll("|", " "), bereich, geraet].join("|")
  s[k] = (s[k] ?? 0) + 1
  // Ältere Tage fallen weg: Die Statistik reicht höchstens vier Monate zurück
  const grenze = new Date(Date.now() - TAGE_MAX * 864e5).toISOString().slice(0, 10)
  for (const key of Object.keys(s)) if (key.slice(0, 10) < grenze) delete s[key]
  stand = s
  liste = null
  try {
    window.localStorage.setItem(SCHLUESSEL, JSON.stringify(s))
  } catch {
    // Speicher voll oder gesperrt: Dann wird eben nicht gezählt
  }
  hoerer.forEach((h) => h())
}

/** Alle Zähler dieses Geräts als Liste (gleiche Liste, solange sich nichts ändert) */
export function eigeneZaehlungen(): Zaehlung[] {
  if (typeof window === "undefined") return LEER
  if (liste) return liste
  liste = Object.entries(lade()).flatMap(([k, n]) => {
    const [tag, art, name, bereich, geraet] = k.split("|")
    return tag && (art === "seite" || art === "klick") && name ? [{ tag: tag as ISODatum, art, name, bereich: bereich ?? "", geraet: geraet === "handy" ? "handy" : "computer", n } satisfies Zaehlung] : []
  })
  return liste
}
const LEER: Zaehlung[] = []

export function abonniere(h: () => void) {
  hoerer.add(h)
  return () => void hoerer.delete(h)
}

export function statistikLeeren() {
  stand = {}
  liste = null
  try {
    window.localStorage.removeItem(SCHLUESSEL)
  } catch {}
  hoerer.forEach((h) => h())
}

// ---------------------------------------------------------------------------
// Beispielzahlen (nur solange die Beispieldaten eingeschaltet sind)
// ---------------------------------------------------------------------------

/** Zufall mit festem Startwert: dieselben Beispielzahlen bei jedem Aufruf */
function zufall(start: number) {
  let a = start >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const seiten: [string, string, number][] = [
  ["/", "student", 30],
  ["/tutoren", "student", 22],
  ["/tutor-werden", "student", 8],
  ["/hilfe", "student", 5],
  ["/profil", "student", 4],
  ["/app-installieren", "student", 2],
  ["/sv", "sv", 3],
  ["/lehrer", "lehrperson", 3],
  ["/admin", "schuladmin", 1.5],
  ["/plattform", "plattform", 2],
]
const klicks: [string, string, number][] = [
  ["teams", "student", 6],
  ["fach:Mathematik", "student", 7],
  ["fach:Englisch", "student", 4.5],
  ["fach:Deutsch", "student", 3],
  ["fach:Rechnungswesen", "student", 3.5],
  ["fach:Italienisch", "student", 2],
  ["fach:Spanisch", "student", 1.2],
  ["hilfe-bot", "student", 2.5],
  ["blatt-pdf", "student", 0.8],
  ["anmeldung-senden", "student", 0.5],
  ["app-installieren", "student", 0.7],
]

const cache = new Map<string, Zaehlung[]>()

/** Erfundene Zählungen für die letzten 90 Tage: langsam wachsend, am Wochenende ruhig, vor Schularbeiten mehr */
export function beispielZaehlungen(heute: ISODatum): Zaehlung[] {
  const schon = cache.get(heute)
  if (schon) return schon
  const r = zufall(20261130)
  const aus: Zaehlung[] = []
  const ende = new Date(`${heute}T12:00:00`)
  for (let i = 89; i >= 0; i--) {
    const d = new Date(ende.getTime() - i * 864e5)
    const tag = d.toISOString().slice(0, 10) as ISODatum
    const wt = d.getDay()
    const woche = wt === 0 || wt === 6 ? 0.18 : wt === 1 || wt === 2 ? 1.15 : 1
    const wachstum = 0.35 + ((89 - i) / 89) * 0.9
    const welle = 1 + 0.35 * Math.sin((89 - i) / 6.5)
    const faktor = woche * wachstum * welle
    for (const [art, reihe] of [["seite", seiten], ["klick", klicks]] as const) {
      for (const [name, bereich, grund] of reihe) {
        const gesamt = Math.round(grund * faktor * (0.7 + r() * 0.6))
        if (gesamt <= 0) continue
        const handy = Math.round(gesamt * (bereich === "student" ? 0.72 : 0.3))
        if (handy) aus.push({ tag, art, name, bereich, geraet: "handy", n: handy })
        if (gesamt - handy) aus.push({ tag, art, name, bereich, geraet: "computer", n: gesamt - handy })
      }
    }
  }
  cache.set(heute, aus)
  return aus
}

// ---------------------------------------------------------------------------
// Auswerten
// ---------------------------------------------------------------------------

export type Gruppe = "tag" | "name" | "bereich" | "geraet"
export type KachelForm = "linie" | "balken" | "zahl"

/** Eine Auswertung: welche Ereignisse, wie gruppiert, wie gezeichnet */
export type Auswertung = {
  id: string
  titel: string
  text?: string
  art: EreignisArt
  /** Nur Ereignisse, deren Name so beginnt (z. B. „fach:“) oder genau so heißt (mit „=“ davor) */
  filter?: string
  gruppe: Gruppe
  form: KachelForm
  tage: 7 | 30 | 90
}

export function passt(z: Zaehlung, a: Pick<Auswertung, "art" | "filter">) {
  if (z.art !== a.art) return false
  if (!a.filter) return true
  return a.filter.startsWith("=") ? z.name === a.filter.slice(1) : z.name.startsWith(a.filter)
}

export function tageListe(heute: ISODatum, tage: number): ISODatum[] {
  const ende = new Date(`${heute}T12:00:00`)
  return Array.from({ length: tage }, (_, i) => new Date(ende.getTime() - (tage - 1 - i) * 864e5).toISOString().slice(0, 10) as ISODatum)
}

/** Summe je Tag (lückenlos, auch Tage mit 0) */
export function jeTag(daten: Zaehlung[], a: Pick<Auswertung, "art" | "filter" | "tage">, heute: ISODatum) {
  const tage = tageListe(heute, a.tage)
  const summe = new Map<string, number>(tage.map((t) => [t, 0]))
  for (const z of daten) if (summe.has(z.tag) && passt(z, a)) summe.set(z.tag, (summe.get(z.tag) ?? 0) + z.n)
  return tage.map((tag) => ({ tag, n: summe.get(tag) ?? 0 }))
}

/** Summe je Gruppe, größte zuerst */
export function jeGruppe(daten: Zaehlung[], a: Pick<Auswertung, "art" | "filter" | "tage" | "gruppe">, heute: ISODatum) {
  const ab = tageListe(heute, a.tage)[0]
  const summe = new Map<string, number>()
  for (const z of daten) {
    if (z.tag < ab || z.tag > heute || !passt(z, a)) continue
    const k = a.gruppe === "bereich" ? z.bereich : a.gruppe === "geraet" ? z.geraet : z.name
    summe.set(k, (summe.get(k) ?? 0) + z.n)
  }
  return [...summe.entries()].map(([name, n]) => ({ name, n })).sort((x, y) => y.n - x.n)
}

/** Summe im Zeitraum und im gleich langen Zeitraum davor (für „+12 % gegenüber vorher“) */
export function summeMitVergleich(daten: Zaehlung[], a: Pick<Auswertung, "art" | "filter" | "tage">, heute: ISODatum) {
  const jetzt = tageListe(heute, a.tage)
  const alle = tageListe(heute, a.tage * 2)
  const ab = jetzt[0]
  const davorAb = alle[0]
  let n = 0
  let davor = 0
  for (const z of daten) {
    if (!passt(z, a) || z.tag > heute) continue
    if (z.tag >= ab) n += z.n
    else if (z.tag >= davorAb) davor += z.n
  }
  return { n, davor }
}

const bereichName: Record<string, string> = { student: "Schüler und Tutoren", sv: "Schülervertretung", lehrperson: "Lehrpersonen", schuladmin: "Schuladmins", plattform: "Plattform-Admin" }
const klickName: Record<string, string> = {
  teams: "In Teams schreiben",
  "hilfe-bot": "Hilfe-Bot benutzt",
  "blatt-pdf": "Blatt als PDF geholt",
  "anmeldung-senden": "Tutor-Anmeldung gesendet",
  "app-installieren": "App-Anleitung geöffnet",
  "tutor-finden": "Tutor finden (Hauptknopf)",
}

// Seiten heißen in der Statistik wie im Menü („/tutoren“ → „Tutoren“). Gibt es einen Namen in mehreren Bereichen
// (z. B. „Startseite“), steht bei allen außer dem Schüler-Bereich dabei, wo.
const bereichKurz: Record<TabBereich, string> = { schueler: "", sv: "SV", lehrperson: "Lehrpersonen", schuladmin: "Verwaltung", plattform: "Plattform" }
const seitenName = new Map<string, string>([
  ["/app-installieren", "Als App installieren"],
  ["/session-raum", "Session-Raum"],
  ["/willkommen", "Begrüßung"],
  ["/datenschutz", "Datenschutz"],
  ["/cookies", "Cookies"],
  ["/impressum", "Impressum"],
])
{
  const eintraege = Object.entries(alleTabs).flatMap(([bereich, tabs]) => tabs.map((t) => ({ ...t, bereich: bereich as TabBereich })))
  const adressen = new Map<string, Set<string>>()
  for (const t of eintraege) adressen.set(t.title, (adressen.get(t.title) ?? new Set()).add(t.href))
  for (const t of eintraege) {
    if (seitenName.has(t.href)) continue
    const mehrfach = (adressen.get(t.title)?.size ?? 0) > 1 && bereichKurz[t.bereich]
    seitenName.set(t.href, mehrfach ? `${t.title} (${bereichKurz[t.bereich]})` : t.title)
  }
}

/** Lesbarer Name für eine Gruppe (Adresse, Knopf, Bereich, Gerät) */
export function anzeigeName(gruppe: Gruppe, name: string) {
  if (gruppe === "bereich") return bereichName[name] ?? name
  if (gruppe === "geraet") return name === "handy" ? "Handy" : "Computer"
  if (name.startsWith("fach:")) return name.slice(5)
  return seitenName.get(name) ?? klickName[name] ?? name
}

/** Die Auswertungen, die es von Anfang an gibt (ausblendbar, nicht löschbar) */
export const standardAuswertungen: Auswertung[] = [
  { id: "aufrufe", titel: "Seitenaufrufe", text: "Wie oft Seiten der App geöffnet wurden.", art: "seite", gruppe: "tag", form: "zahl", tage: 30 },
  { id: "teams", titel: "„In Teams schreiben“", text: "So oft wurde ein Tutor über Teams angeschrieben: das eigentliche Ziel der App.", art: "klick", filter: "=teams", gruppe: "tag", form: "zahl", tage: 30 },
  { id: "bot", titel: "Hilfe-Bot benutzt", text: "So viele Gespräche mit dem Bot haben begonnen. Was gefragt wird, zählt niemand mit.", art: "klick", filter: "=hilfe-bot", gruppe: "tag", form: "zahl", tage: 30 },
  { id: "aufrufe-verlauf", titel: "Seitenaufrufe je Tag", text: "Steigt es? Wann ist am meisten los?", art: "seite", gruppe: "tag", form: "linie", tage: 30 },
  { id: "teams-verlauf", titel: "Kontakte über Teams je Tag", art: "klick", filter: "=teams", gruppe: "tag", form: "linie", tage: 30 },
  { id: "seiten", titel: "Meistbesuchte Seiten", text: "Was wird wirklich gebraucht, was kann weg?", art: "seite", gruppe: "name", form: "balken", tage: 30 },
  { id: "faecher", titel: "Gefragteste Fächer", text: "Welche Fächer angetippt werden. Wo fehlen noch Tutoren?", art: "klick", filter: "fach:", gruppe: "name", form: "balken", tage: 30 },
  { id: "geraete", titel: "Handy oder Computer", art: "seite", gruppe: "geraet", form: "balken", tage: 30 },
  { id: "rollen", titel: "Aufrufe je Rolle", art: "seite", gruppe: "bereich", form: "balken", tage: 30 },
  { id: "knoepfe", titel: "Meistgenutzte Knöpfe", art: "klick", gruppe: "name", form: "balken", tage: 30 },
]
// ===== KI ENDE: Anonyme Nutzungs-Statistik (ganze Datei) =====
