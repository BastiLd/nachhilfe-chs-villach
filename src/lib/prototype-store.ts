"use client"

// Speicher des Prototyps (im Browser, localStorage). Es gibt keinen Server.
//
// Aufbau: Bestand = Beispieldaten für heute + alles, was im Browser geändert oder neu angelegt wurde.
// Im localStorage liegen nur die Änderungen (klein und prüfbar), nie die Beispieldaten selbst.
// Dadurch sehen die Beispiele an jedem Tag aktuell aus, und „Alles auf diesem Gerät löschen“
// bringt den Prototyp sauber in den Anfangszustand zurück.
//
// Ab Etappe 2 kommt derselbe Bestand aus der Datenbank; die Aktionen in `aktionen.ts` werden dann
// zu Server-Aktionen, die Screens bleiben gleich.

import { useSyncExternalStore } from "react"

import { useHeute } from "@/components/heute-provider"
import { avatarAusGespeichert, avatarFor, type AvatarConfig } from "@/lib/avatar"
import { beispielDaten, einstellungenStandard, leereDaten, plattformStandard } from "@/lib/beispiel"
import { seiteMitStandard } from "@/lib/seite"
import { plusTage, schultag, tageZwischen, type ISODatum } from "@/lib/dates"
import { OEFFENTLICH, schluesselGueltig } from "@/lib/schloss"
import { ALTES_ORANGE, SPEICHER_NAME } from "@/lib/start-skript"
import { deutsch } from "@/lib/suche"
import {
  privatsphaereStandard,
  SCHULE_ID,
  type Daten,
  type Kenntnisnahme,
  type LizenzStufe,
  type Nachricht,
  type PlattformEinstellungen,
  type Privatsphaere,
  type Sammlungen,
  type SchulEinstellungen,
  type Termin,
  type TutorEntwurf,
  type Unterhaltung,
} from "@/lib/modell"

export type { LizenzStufe } from "@/lib/modell"

export const lizenzStufen: Record<LizenzStufe, { name: string; werbung: string; preis: string; mitWerbung: boolean }> = {
  "werbung-wenig": { name: "Mit Werbung · wenig", werbung: "1 Anzeige auf der Startseite", preis: "0 €", mitWerbung: true },
  "werbung-normal": { name: "Mit Werbung · normal", werbung: "2 Anzeigen auf der Startseite", preis: "0 €", mitWerbung: true },
  einmalig: { name: "Werbefrei, einmalig", werbung: "keine", preis: "300 € einmalig", mitWerbung: false },
  jaehrlich: { name: "Werbefrei, jährlich", werbung: "keine", preis: "75 € pro Schuljahr", mitWerbung: false },
  freigestellt: { name: "Freigestellt", werbung: "keine", preis: "0 €, freigeschaltet", mitWerbung: false },
}

type Name = keyof Sammlungen

/** Was im Browser liegt: nur Änderungen gegenüber den Beispieldaten */
export type Gespeichert = {
  version: 3
  nurSchueler: boolean
  /** Welcher Bereich (Rolle) zuletzt offen war: Damit gehören Profil und Hilfe auch nach dem Neuladen zur richtigen Testperson */
  zuletztBereich?: "student" | "sv" | "lehrperson" | "schuladmin" | "plattform"
  begruesst: boolean
  /** Die kurze Führung durch die App (nach der Begrüßung) wurde gesehen oder übersprungen */
  tourGesehen?: boolean
  /** Testpersonen, bei denen man in der Begrüßung „Wer bist du?“ selbst Name (und Klasse) eingetragen hat */
  angegeben?: string[]
  /** Einstellungen des Plattform-Admins: nur was vom Standard abweicht (siehe `plattformStandard`) */
  plattform: Partial<PlattformEinstellungen>
  /** Angefangene Tutor-Anmeldungen je Person: bei jeder Eingabe gespeichert */
  entwuerfe: Record<string, TutorEntwurf>
  avatare: Record<string, AvatarConfig>
  /** Die Figur, wie sie vor dem ersten Outfit aussah: Daraus holt „Ohne Outfit“ die eigene Kleidung zurück */
  eigeneKleidung: Record<string, AvatarConfig>
  einstellungen: Partial<SchulEinstellungen>
  privatsphaere: Record<string, Partial<Privatsphaere>>
  kenntnisnahme: Record<string, Kenntnisnahme>
  aenderungen: { [K in Name]?: Record<string, Partial<Sammlungen[K]>> }
  neu: { [K in Name]?: Sammlungen[K][] }
  geloescht: { [K in Name]?: string[] }
  /**
   * Seit Ende November 2026 sind Profilfotos Standard (vorher waren sie aus). Ältere Stände ohne diese Markierung
   * haben „Fotos aus“ oft nur mitgespeichert, weil es damals der Standard war (die Datenschutz-Einstellungen
   * werden als Ganzes gespeichert). Beim Laden fällt dieser alte Wert darum weg, siehe `pruefe`.
   */
  fotosStandardNeu?: true
  /** Öffentliche Vorschau: Anmeldung des Plattform-Admins auf diesem Gerät (Schlüssel aus dem Passwort, siehe lib/schloss.ts) */
  schluessel?: string
}

// Name des Eintrags im localStorage und das frühere Orange stehen in lib/start-skript.ts (ohne "use client"),
// weil auch das Skript im <head> sie braucht. Von hier aus bleiben sie wie bisher erreichbar.
export { ALTES_ORANGE, SPEICHER_NAME }
/** So viele Tage bleiben die Minuten im Session-Raum gespeichert */
export const RAUMZEIT_TAGE = 14
const ALTE_NAMEN = ["nachhilfe-prototyp-v2", "nachhilfe-prototyp-v1", "nachhilfe-prototyp"]

const LEER: Gespeichert = {
  version: 3,
  nurSchueler: false,
  begruesst: false,
  plattform: {},
  entwuerfe: {},
  avatare: {},
  eigeneKleidung: {},
  einstellungen: {},
  privatsphaere: {},
  kenntnisnahme: {},
  aenderungen: {},
  neu: {},
  geloescht: {},
  fotosStandardNeu: true,
}

let zustand: Gespeichert = LEER
let geladen = false
const hoerer = new Set<() => void>()

const istObjekt = (w: unknown): w is Record<string, unknown> => typeof w === "object" && w !== null && !Array.isArray(w)

/** Älterer Stand: ein mitgespeichertes „Fotos aus“ stammt vom früheren Standard und fällt weg (siehe fotosStandardNeu) */
function ohneAltenFotoStandard(e: Gespeichert["einstellungen"]): Gespeichert["einstellungen"] {
  const ds = e.datenschutz as unknown
  if (!istObjekt(ds) || ds.fotosErlaubt !== false) return e
  const rest = { ...ds }
  delete rest.fotosErlaubt
  return { ...e, datenschutz: rest as SchulEinstellungen["datenschutz"] }
}

/** Gelesene Daten prüfen: alles Unbekannte oder Kaputte fällt weg, statt die App abstürzen zu lassen */
function pruefe(roh: unknown): Gespeichert {
  if (!istObjekt(roh) || roh.version !== 3) return LEER
  const objekt = (w: unknown) => (istObjekt(w) ? w : {})
  const einstellungen = objekt(roh.einstellungen) as Gespeichert["einstellungen"]
  const sammlungen = (w: unknown, alsListe: boolean) => {
    const aus: Record<string, unknown> = {}
    for (const [name, wert] of Object.entries(objekt(w))) {
      if (alsListe ? Array.isArray(wert) : istObjekt(wert)) aus[name] = wert
    }
    return aus
  }
  return {
    version: 3,
    nurSchueler: roh.nurSchueler === true,
    zuletztBereich:
      roh.zuletztBereich === "sv" || roh.zuletztBereich === "lehrperson" || roh.zuletztBereich === "schuladmin" || roh.zuletztBereich === "plattform" ? roh.zuletztBereich : undefined,
    begruesst: roh.begruesst === true,
    tourGesehen: roh.tourGesehen === true ? true : undefined,
    angegeben: Array.isArray(roh.angegeben) && roh.angegeben.length && roh.angegeben.every((x) => typeof x === "string") ? (roh.angegeben as string[]) : undefined,
    plattform: objekt(roh.plattform) as Gespeichert["plattform"],
    entwuerfe: objekt(roh.entwuerfe) as Gespeichert["entwuerfe"],
    avatare: objekt(roh.avatare) as Gespeichert["avatare"],
    eigeneKleidung: objekt(roh.eigeneKleidung) as Gespeichert["eigeneKleidung"],
    // Die Markierung kommt gleich mit: Beim nächsten Speichern liegt der bereinigte Stand im Browser
    einstellungen: roh.fotosStandardNeu === true ? einstellungen : ohneAltenFotoStandard(einstellungen),
    privatsphaere: objekt(roh.privatsphaere) as Gespeichert["privatsphaere"],
    kenntnisnahme: objekt(roh.kenntnisnahme) as Gespeichert["kenntnisnahme"],
    aenderungen: sammlungen(roh.aenderungen, false) as Gespeichert["aenderungen"],
    neu: sammlungen(roh.neu, true) as Gespeichert["neu"],
    geloescht: sammlungen(roh.geloescht, true) as Gespeichert["geloescht"],
    fotosStandardNeu: true,
    schluessel: typeof roh.schluessel === "string" ? roh.schluessel : undefined,
  }
}

// Der Text, der zuletzt aus dem Browser gelesen oder dorthin geschrieben wurde. Daran ist zu erkennen,
// ob inzwischen ein anderer Tab geschrieben hat.
let letzterText: string | null = null

/** Aktuellen Stand aus dem Browser übernehmen, falls er sich seit dem letzten Lesen oder Schreiben geändert hat */
function gleicheAb() {
  try {
    const roh = window.localStorage.getItem(SPEICHER_NAME)
    if (roh === letzterText) return false
    letzterText = roh
    zustand = roh ? pruefe(JSON.parse(roh)) : LEER
  } catch {
    zustand = LEER
  }
  return true
}

function lade() {
  if (geladen || typeof window === "undefined") return
  geladen = true
  try {
    // Reste älterer Prototyp-Versionen aufräumen
    for (const alt of ALTE_NAMEN) window.localStorage.removeItem(alt)
  } catch {
    // Speicher gesperrt: Dann läuft der Prototyp nur in diesem Tab
  }
  gleicheAb()
  // Ein einziger Zuhörer für Änderungen aus anderen Tabs (auch wenn dort alles gelöscht wurde)
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== SPEICHER_NAME) return
    if (gleicheAb()) hoerer.forEach((h) => h())
  })
}

function abonnieren(h: () => void) {
  lade()
  hoerer.add(h)
  return () => {
    hoerer.delete(h)
  }
}

/** Zustand ändern und im Browser ablegen (nur aus Aktionen aufrufen, nie beim Zeichnen) */
export function schreibe(aendern: (g: Gespeichert) => Gespeichert) {
  lade()
  // Ein anderer Tab kann inzwischen geschrieben haben (das Ereignis dazu kommt in einem Tab im Hintergrund
  // oft verspätet). Darum vor jeder Änderung den Stand aus dem Browser nachziehen: So überschreibt kein Tab
  // die Änderungen eines anderen.
  gleicheAb()
  zustand = aendern(zustand)
  try {
    const text = JSON.stringify(zustand)
    window.localStorage.setItem(SPEICHER_NAME, text)
    letzterText = text
  } catch {
    // Speicher voll oder gesperrt: Der Prototyp läuft in diesem Tab trotzdem weiter
  }
  hoerer.forEach((h) => h())
}

/** Alles löschen, was der Prototyp auf diesem Gerät abgelegt hat */
export function allesLoeschen() {
  lade()
  zustand = LEER
  try {
    window.localStorage.removeItem(SPEICHER_NAME)
    window.localStorage.removeItem("theme")
    window.localStorage.removeItem("nachhilfe-statistik-v1")
    letzterText = null
  } catch {
    // nichts zu tun
  }
  hoerer.forEach((h) => h())
}

export function gespeichert() {
  lade()
  return zustand
}

// ---------------------------------------------------------------------------
// Änderungen an Sammlungen
// ---------------------------------------------------------------------------

export function aendere<K extends Name>(g: Gespeichert, name: K, id: string, teil: Partial<Sammlungen[K]>): Gespeichert {
  const neue = (g.neu[name] ?? []) as Sammlungen[K][]
  if (neue.some((e) => e.id === id)) {
    return { ...g, neu: { ...g.neu, [name]: neue.map((e) => (e.id === id ? { ...e, ...teil } : e)) } }
  }
  // Ein Feld leeren heißt hier „undefined“. Das ginge beim Speichern verloren (JSON lässt es weg), und nach dem
  // Neuladen stünde wieder der Wert aus den Beispieldaten da. Darum wird „leer“ als null abgelegt (siehe baueDaten).
  const geleert = Object.fromEntries(Object.entries(teil).map(([feld, wert]) => [feld, wert === undefined ? null : wert])) as Partial<Sammlungen[K]>
  const bisher = (g.aenderungen[name] ?? {}) as Record<string, Partial<Sammlungen[K]>>
  return { ...g, aenderungen: { ...g.aenderungen, [name]: { ...bisher, [id]: { ...bisher[id], ...geleert } } } }
}

/** Beispiel-Eintrag mit seinen Änderungen: null in einer Änderung bedeutet „dieses Feld gibt es nicht mehr“ */
function mitAenderung<T extends object>(eintrag: T, aenderung: Partial<T>): T {
  const aus = { ...eintrag, ...aenderung } as Record<string, unknown>
  for (const feld of Object.keys(aenderung)) if (aus[feld] === null) delete aus[feld]
  return aus as T
}

export function fuegeHinzu<K extends Name>(g: Gespeichert, name: K, eintrag: Sammlungen[K]): Gespeichert {
  return { ...g, neu: { ...g.neu, [name]: [...((g.neu[name] ?? []) as Sammlungen[K][]), eintrag] } }
}

export function entferne<K extends Name>(g: Gespeichert, name: K, id: string): Gespeichert {
  const neue = (g.neu[name] ?? []) as Sammlungen[K][]
  if (neue.some((e) => e.id === id)) return { ...g, neu: { ...g.neu, [name]: neue.filter((e) => e.id !== id) } }
  return { ...g, geloescht: { ...g.geloescht, [name]: [...(g.geloescht[name] ?? []), id] } }
}

// ---------------------------------------------------------------------------
// Bestand zusammensetzen
// ---------------------------------------------------------------------------

let letzter: { g: Gespeichert; heute: ISODatum; daten: Daten } | null = null

/**
 * Löschfrist für Nachrichten (Einstellung der Schule, Standard 30 Tage): Eine Nachricht bleibt, solange sie
 * jünger ist als die Frist oder die beiden noch einen gemeinsamen Termin innerhalb der Frist haben (auch einen
 * kommenden). Ältere fallen beim Zusammensetzen weg, egal ob Beispiel oder im Browser geschrieben.
 */
const klassenFolge = new Intl.Collator("de", { numeric: true, sensitivity: "base" })

function nachrichtenMitFrist(nachrichten: Nachricht[], unterhaltungen: Unterhaltung[], termine: Termin[], heute: ISODatum, g: Gespeichert) {
  const tage = g.einstellungen.datenschutz?.nachrichtenTage ?? einstellungenStandard.datenschutz.nachrichtenTage
  const grenze = plusTage(heute, -tage)
  const paare = new Map(unterhaltungen.map((u) => [u.id, u.teilnehmer]))
  const nochAktiv = new Set<string>()
  for (const [id, [a, b]] of paare) {
    if (termine.some((t) => t.datum >= grenze && ((t.schuelerId === a && t.tutorId === b) || (t.schuelerId === b && t.tutorId === a)))) nochAktiv.add(id)
  }
  return nachrichten.filter((n) => n.zeit.slice(0, 10) >= grenze || nochAktiv.has(n.unterhaltungId))
}

/** Einstellungen des Plattform-Admins: Standard, darüber das Gespeicherte (auch in den Unter-Bereichen) */
export function plattformMitStandard(p: Partial<PlattformEinstellungen>): PlattformEinstellungen {
  const s = plattformStandard
  return {
    ...s,
    ...p,
    freigabeDurch: { ...s.freigabeDurch, ...p.freigabeDurch },
    unterschrift: { ...s.unterschrift, ...p.unterschrift },
    melden: { ...s.melden, ...p.melden },
    tabs: p.tabs ?? s.tabs,
    kontakt: { ...s.kontakt, ...p.kontakt },
    teamChat: { ...s.teamChat, ...p.teamChat },
    bot: { ...s.bot, ...p.bot },
    qr: { ...s.qr, ...p.qr, anpassung: { ...s.qr.anpassung, ...p.qr?.anpassung } },
    verwaltung: { ...s.verwaltung, ...p.verwaltung },
    statistik: { ...s.statistik, ...p.statistik },
    regelnSeite: seiteMitStandard(p.regelnSeite),
  }
}

/** Die erfundenen anderen Schulen (alles außer der eigenen), die es nur als Beispiel gibt */
const beispielSchulIds = new Set(["bg-lindenweg", "htl-drauufer", "ms-seebach", "hlw-kreuzberg"])
const istBeispielSchule = (id: string) => beispielSchulIds.has(id)

/** Früher gespeichertes Orange gilt als Standard (ALTES_ORANGE, siehe lib/start-skript.ts) */
function mitNeuemOrange<T extends { akzentfarbe: string }>(a: T): T {
  return a.akzentfarbe.toUpperCase() === ALTES_ORANGE ? { ...a, akzentfarbe: einstellungenStandard.aussehen.akzentfarbe } : a
}

export function baueDaten(g: Gespeichert, heute: ISODatum): Daten {
  if (letzter && letzter.g === g && letzter.heute === heute) return letzter.daten
  const plattform = plattformMitStandard(g.plattform)
  // Der Plattform-Admin kann die erfundenen Beispiele ausschalten: Dann bleiben nur die Testpersonen und die eigene Schule
  // (die Beispiel-Rechnungen nur, solange es die Beispiel-Schulen noch gibt, zu denen sie gehören)
  const grund = plattform.beispieldaten ? beispielDaten(heute) : leereDaten(heute, plattform.beispielSchulen)
  const sammlung = <K extends Name>(name: K): Sammlungen[K][] => {
    const weg = new Set(g.geloescht[name] ?? [])
    const aend = (g.aenderungen[name] ?? {}) as Record<string, Partial<Sammlungen[K]>>
    const basis = (grund[name] as Sammlungen[K][]).filter((e) => !weg.has(e.id)).map((e) => (aend[e.id] ? mitAenderung(e, aend[e.id]) : e))
    return [...basis, ...((g.neu[name] ?? []) as Sammlungen[K][])]
  }
  const personen = sammlung("personen")
  // Löschfrist: Die Minuten im Session-Raum gibt es nur 14 Tage lang (so steht es in der Datenschutz-Info).
  // Ältere werden hier beim Zusammensetzen weggelassen, egal ob sie aus den Beispieldaten oder aus dem Browser kommen.
  const termine = sammlung("termine").map((t) => {
    if (!t.raumMinuten || tageZwischen(t.datum, heute) <= RAUMZEIT_TAGE) return t
    const ohne = { ...t }
    delete ohne.raumMinuten
    return ohne
  })
  const privatsphaere: Record<string, Privatsphaere> = {}
  for (const p of personen) privatsphaere[p.id] = { ...privatsphaereStandard, ...g.privatsphaere[p.id] }
  // Zahlen der eigenen Schule aus dem Bestand (nichts fest Eingetipptes)
  const monatAb = schultag(heute, -20)
  const schulen = sammlung("schulen")
    .filter((s) => s.id === SCHULE_ID || plattform.beispielSchulen || !istBeispielSchule(s.id))
    .map((s) =>
    s.id === SCHULE_ID
      ? {
          ...s,
          zahlen: {
            nutzer: personen.filter((p) => p.status !== "deaktiviert").length,
            tutoren: personen.filter((p) => p.status === "aktiv" && p.rollen.includes("tutor")).length,
            sessionsMonat: termine.filter((t) => t.datum >= monatAb && t.datum <= heute && (t.status === "abgeschlossen" || t.status === "bestaetigt")).length,
          },
        }
      : s
  )
  const daten: Daten = {
    heute,
    personen,
    profile: sammlung("profile"),
    termine,
    faelle: sammlung("faelle"),
    unterhaltungen: sammlung("unterhaltungen"),
    nachrichten: nachrichtenMitFrist(sammlung("nachrichten"), sammlung("unterhaltungen"), termine, heute, g),
    meldungen: sammlung("meldungen"),
    kurse: sammlung("kurse"),
    anmeldungen: sammlung("anmeldungen"),
    bewerbungen: sammlung("bewerbungen"),
    teamNachrichten: sammlung("teamNachrichten"),
    neuigkeiten: sammlung("neuigkeiten"),
    benachrichtigungen: sammlung("benachrichtigungen"),
    schulen,
    datenAnfragen: sammlung("datenAnfragen"),
    protokoll: sammlung("protokoll"),
    rechnungen: sammlung("rechnungen"),
    einstellungen: {
      ...einstellungenStandard,
      ...g.einstellungen,
      faecher: [...(g.einstellungen.faecher ?? einstellungenStandard.faecher)].sort(deutsch.compare),
      klassen: [...(g.einstellungen.klassen ?? einstellungenStandard.klassen)].sort(klassenFolge.compare),
      klassenvorstaende: g.einstellungen.klassenvorstaende ?? einstellungenStandard.klassenvorstaende,
      regeln: { ...einstellungenStandard.regeln, ...g.einstellungen.regeln },
      module: { ...einstellungenStandard.module, ...g.einstellungen.module },
      aussehen: mitNeuemOrange({ ...einstellungenStandard.aussehen, ...g.einstellungen.aussehen }),
      datenschutz: { ...einstellungenStandard.datenschutz, ...g.einstellungen.datenschutz },
    },
    privatsphaere,
    kenntnisnahme: g.kenntnisnahme,
    avatare: g.avatare,
    plattform,
    entwuerfe: g.entwuerfe,
    nurSchueler: g.nurSchueler,
    begruesst: g.begruesst,
  }
  letzter = { g, heute, daten }
  return daten
}

// ---------------------------------------------------------------------------
// Lesen in Bausteinen
// ---------------------------------------------------------------------------

function useGespeichert() {
  // Auf dem Server und beim ersten Zeichnen im Browser: ohne Änderungen (sonst passt das HTML nicht zusammen)
  return useSyncExternalStore(
    abonnieren,
    () => zustand,
    () => LEER
  )
}

/** Der ganze Bestand für heute. Abfragen dazu stehen in `abfragen.ts`. */
export function useDaten(): Daten {
  const g = useGespeichert()
  const heute = useHeute()
  return baueDaten(g, heute)
}

const nie = () => () => {}

/** Erst `true`, wenn der Browser übernommen hat (für Dinge, die es auf dem Server nicht gibt) */
export function useBereit() {
  return useSyncExternalStore(
    nie,
    () => true,
    () => false
  )
}

type BereichName = NonNullable<Gespeichert["zuletztBereich"]>

/**
 * Zuletzt offener Bereich (für gemeinsame Seiten wie Profil und Hilfe). In der öffentlichen Vorschau zählen
 * Schuladmin und Plattform-Admin nur mit gültiger Anmeldung, sonst ist man wieder die Test-Schülerin.
 */
export function useZuletztBereich(): BereichName {
  const g = useGespeichert()
  const bereich = g.zuletztBereich ?? "student"
  if ((bereich === "plattform" || bereich === "schuladmin") && !angemeldetIn(g)) return "student"
  return bereich
}

// ---------------------------------------------------------------------------
// Anmeldung in der öffentlichen Vorschau (nur Plattform-Admin, Ablauf in lib/schloss.ts)
//
// Angemeldet: Schuladmin steht unter „Ansicht als …“ zur Wahl. Plattform-Admin ist man nur, solange man über den
// geheimen Weg hineingekommen ist (zuletztBereich „plattform“). Wer eine andere Rolle wählt, kommt nur wieder über
// den geheimen Weg zurück. Beim Entwickeln (ohne OEFFENTLICH) ist alles offen wie bisher.
// ---------------------------------------------------------------------------

const angemeldetIn = (g: Gespeichert) => !OEFFENTLICH || schluesselGueltig(g.schluessel)

/** Ist auf diesem Gerät der Plattform-Admin angemeldet? (Ohne öffentliche Vorschau immer ja.) */
export function useAngemeldet() {
  return angemeldetIn(useGespeichert())
}

/** Darf man gerade in den Plattform-Bereich? (Öffentlich: nur nach dem geheimen Weg mit Passwort) */
export function useOberAdmin() {
  const g = useGespeichert()
  return angemeldetIn(g) && (!OEFFENTLICH || g.zuletztBereich === "plattform")
}

/** Richtiges Passwort: angemeldet, und ab jetzt als Plattform-Admin unterwegs */
export function anmelden(schluessel: string) {
  schreibe((g) => ({ ...g, schluessel, zuletztBereich: "plattform" }))
}

/** Abmelden: Schuladmin und Plattform-Admin sind wieder zu, man ist wieder die Test-Schülerin */
export function abmelden() {
  schreibe((g) => ({ ...g, schluessel: undefined, zuletztBereich: g.zuletztBereich === "plattform" || g.zuletztBereich === "schuladmin" ? undefined : g.zuletztBereich }))
}

/** Hat man bei dieser Testperson in der Begrüßung selbst Name (und Klasse) eingetragen? */
export function useSelbstAngegeben(personId: string) {
  return useGespeichert().angegeben?.includes(personId) === true
}

/** Wurde die kurze Führung durch die App schon gesehen (oder übersprungen)? */
export function useTourGesehen() {
  return useGespeichert().tourGesehen === true
}

export function setTourGesehen(gesehen: boolean) {
  schreibe((g) => ({ ...g, tourGesehen: gesehen ? true : undefined }))
}

export function merkeBereich(bereich: BereichName) {
  if ((gespeichert().zuletztBereich ?? "student") === bereich) return
  // Schüler ist der Standard: Dann steht dazu nichts im Speicher
  schreibe((g) => ({ ...g, zuletztBereich: bereich === "student" ? undefined : bereich }))
}

/**
 * Bereich merken, weil eine Seite dieses Bereichs offen ist. SV-Mitglieder und der Plattform-Admin bleiben auf
 * Schüler-Seiten sie selbst. Liest den Stand erst jetzt: So macht eine Rolle, die gerade per „Ansicht als …“
 * gewählt wurde, nicht die alte Adresse rückgängig, solange die neue Seite noch lädt.
 */
export function merkeBereichVonAdresse(bereich: BereichName) {
  const bisher = gespeichert().zuletztBereich
  if (bereich === "student" && (bisher === "sv" || bisher === "plattform")) return
  merkeBereich(bereich)
}

export function useNurSchueler() {
  const wert = useGespeichert().nurSchueler
  return [wert, (v: boolean) => schreibe((g) => ({ ...g, nurSchueler: v }))] as const
}

/** Avatar einer Person: gespeicherte Version (geprüft) oder der Beispiel-Avatar */
export function useAvatar(personId: string) {
  const gespeicherte = useGespeichert().avatare[personId]
  const basis = avatarFor(personId)
  return gespeicherte ? avatarAusGespeichert(gespeicherte, basis) : basis
}

export function saveAvatar(personId: string, config: AvatarConfig) {
  schreibe((g) => ({ ...g, avatare: { ...g.avatare, [personId]: config } }))
}

/** Gestaltete Figur wieder entfernen: Es gilt wieder die Figur vom Anfang, und im Speicher steht nichts mehr dazu */
export function removeAvatar(personId: string) {
  schreibe((g) => {
    if (!(personId in g.avatare) && !(personId in g.eigeneKleidung)) return g
    const avatare = { ...g.avatare }
    const eigeneKleidung = { ...g.eigeneKleidung }
    delete avatare[personId]
    delete eigeneKleidung[personId]
    return { ...g, avatare, eigeneKleidung }
  })
}

/** Die Figur vor dem ersten Outfit (geprüft wie eine gespeicherte Figur), sonst null */
export function useEigeneKleidung(personId: string): AvatarConfig | null {
  const gemerkt = useGespeichert().eigeneKleidung[personId]
  return gemerkt ? avatarAusGespeichert(gemerkt, avatarFor(personId)) : null
}

/** Merken, wie die Figur vor dem Anziehen eines Outfits aussah (null = vergessen) */
export function saveEigeneKleidung(personId: string, config: AvatarConfig | null) {
  schreibe((g) => {
    const eigeneKleidung = { ...g.eigeneKleidung }
    if (config) eigeneKleidung[personId] = config
    else delete eigeneKleidung[personId]
    return { ...g, eigeneKleidung }
  })
}

export function useLizenz(schuleId: string) {
  const d = useDaten()
  const wert = d.schulen.find((s) => s.id === schuleId)?.lizenz ?? "werbung-wenig"
  return [wert, (v: LizenzStufe) => schreibe((g) => aendere(g, "schulen", schuleId, { lizenz: v }))] as const
}

/**
 * Liegt der aktuelle Stand wirklich im Browser? Ist der Speicher voll (z. B. nach mehreren hochgeladenen Fotos),
 * läuft der Prototyp in diesem Tab weiter, aber nach dem Neuladen wäre das Letzte weg. Screens können dann warnen.
 */
export function speicherOk() {
  try {
    return window.localStorage.getItem(SPEICHER_NAME) === letzterText && letzterText === JSON.stringify(zustand)
  } catch {
    return false
  }
}
