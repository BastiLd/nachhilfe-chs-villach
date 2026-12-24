import { appConfig } from "@/lib/config"

// Zwei Arten von Datum in der App:
//  - Date: ein echter Zeitpunkt (nur dort, wo die Uhr gebraucht wird)
//  - ISODatum "2026-11-30": ein Kalendertag in der Zeitzone der Schule. Damit rechnen alle Listen,
//    der Kalender und die Beispieldaten. Rechnen mit ISODatum braucht keine Uhr und ist auf Server
//    und Browser gleich.

const { timeZone, locale } = appConfig

const DAY_MS = 24 * 60 * 60 * 1000

export type ISODatum = string
export type Uhrzeit = string

// ---------------------------------------------------------------------------
// Echte Zeitpunkte (Date)
// ---------------------------------------------------------------------------

/** Wochentag (0 = Sonntag) und Stunde in der Zeitzone der Schule */
export function schoolClock(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date)
  const weekdayName = parts.find((p) => p.type === "weekday")?.value ?? "Mon"
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12)
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayName)
  return { weekday, hour }
}

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(date)
}

export function greeting(hour: number) {
  if (hour >= 5 && hour < 11) return "Guten Morgen"
  if (hour >= 11 && hour < 18) return "Hallo"
  return "Guten Abend"
}

const tagFormat = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
const uhrFormat = new Intl.DateTimeFormat("de-AT", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

/** Kalendertag eines Zeitpunkts in der Zeitzone der Schule, z. B. "2026-11-28" */
export function isoTag(date: Date): ISODatum {
  const parts = tagFormat.formatToParts(date)
  const wert = (art: string) => parts.find((p) => p.type === art)?.value ?? "01"
  return `${wert("year")}-${wert("month")}-${wert("day")}`
}

/** Uhrzeit eines Zeitpunkts in der Zeitzone der Schule, z. B. "14:05" */
export function uhrzeitVon(date: Date): Uhrzeit {
  return uhrFormat.format(date)
}

/** Zeitstempel für jetzt, z. B. "2026-11-28T14:05" (nur in Aktionen aufrufen, nie beim Zeichnen) */
export function jetztZeit() {
  const jetzt = new Date()
  return `${isoTag(jetzt)}T${uhrzeitVon(jetzt)}`
}

// ---------------------------------------------------------------------------
// Rechnen mit Kalendertagen (ISODatum), ohne Uhr
// ---------------------------------------------------------------------------

/** Mittag UTC dieses Tages: damit lässt sich sicher rechnen und formatieren */
function mittag(iso: ISODatum) {
  const [j, m, t] = iso.split("-").map(Number)
  return new Date(Date.UTC(j, m - 1, t, 12))
}

function ausMittag(date: Date): ISODatum {
  return date.toISOString().slice(0, 10)
}

/** 1 = Montag … 7 = Sonntag */
export function wochentagNr(iso: ISODatum) {
  return mittag(iso).getUTCDay() || 7
}

export function plusTage(iso: ISODatum, n: number): ISODatum {
  return ausMittag(new Date(mittag(iso).getTime() + n * DAY_MS))
}

// Schulfreie Tage in Kärnten: gesetzliche Feiertage, Landesfeiertage und Ferien laut Schulzeitgesetz.
// Schulautonome Tage (legt jede Schule selbst fest) sind nicht enthalten.

const osterCache = new Map<number, ISODatum>()

/** Ostersonntag eines Jahres (Formel von Meeus, Jones und Butcher) */
function ostersonntag(jahr: number): ISODatum {
  const gemerkt = osterCache.get(jahr)
  if (gemerkt) return gemerkt
  const a = jahr % 19
  const b = Math.floor(jahr / 100)
  const c = jahr % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const monat = Math.floor((h + l - 7 * m + 114) / 31)
  const tag = ((h + l - 7 * m + 114) % 31) + 1
  const ostern = `${jahr}-${String(monat).padStart(2, "0")}-${String(tag).padStart(2, "0")}`
  osterCache.set(jahr, ostern)
  return ostern
}

const festeFreieTage: Record<string, string> = {
  "01-01": "Weihnachtsferien",
  "03-19": "Josefitag",
  "05-01": "Staatsfeiertag",
  "10-10": "Tag der Volksabstimmung",
  "10-26": "Nationalfeiertag",
  "11-01": "Allerheiligen",
  "11-02": "Allerseelen",
  "12-08": "Mariä Empfängnis",
}

/**
 * Warum an diesem Tag keine Schule ist (z. B. „Weihnachtsferien“), sonst undefined.
 * Wochenenden zählen hier nicht dazu, siehe `istSchultag`.
 */
export function schulfrei(iso: ISODatum): string | undefined {
  const jahr = Number(iso.slice(0, 4))
  const monatTag = iso.slice(5)
  if (monatTag >= "12-24" || monatTag <= "01-06") return "Weihnachtsferien"
  if (monatTag >= "10-27" && monatTag <= "10-31") return "Herbstferien"
  if (festeFreieTage[monatTag]) return festeFreieTage[monatTag]

  // Semesterferien: die Woche ab dem zweiten Montag im Februar
  const ersterFeb = `${jahr}-02-01`
  const zweiterMontag = plusTage(ersterFeb, ((8 - wochentagNr(ersterFeb)) % 7) + 7)
  if (iso >= zweiterMontag && iso <= plusTage(zweiterMontag, 5)) return "Semesterferien"

  // Rund um Ostern
  const ostern = ostersonntag(jahr)
  const seitOstern = tageZwischen(ostern, iso)
  if (seitOstern >= -8 && seitOstern <= 1) return "Osterferien"
  if (seitOstern === 39) return "Christi Himmelfahrt"
  if (seitOstern >= 48 && seitOstern <= 50) return "Pfingstferien"
  if (seitOstern === 60) return "Fronleichnam"

  // Sommerferien: ab dem Samstag zwischen 5. und 11. Juli, neun Wochen lang
  const fuenfterJuli = `${jahr}-07-05`
  const ferienStart = plusTage(fuenfterJuli, (6 - wochentagNr(fuenfterJuli) + 7) % 7)
  if (iso >= ferienStart && iso <= plusTage(ferienStart, 9 * 7 + 1)) return "Sommerferien"
  return undefined
}

/** Montag bis Freitag, außer an Feiertagen und in den Ferien */
export function istSchultag(iso: ISODatum) {
  return wochentagNr(iso) <= 5 && !schulfrei(iso)
}

/** Der heutige Schultag: heute, am Wochenende und in den Ferien der nächste Schultag */
export function schulBasis(heute: ISODatum): ISODatum {
  let tag = heute
  while (!istSchultag(tag)) tag = plusTage(tag, 1)
  return tag
}

/** n Schultage vor (n > 0) oder zurück (n < 0), ausgehend vom heutigen Schultag */
export function schultag(heute: ISODatum, n: number): ISODatum {
  let tag = schulBasis(heute)
  const schritt = n < 0 ? -1 : 1
  let rest = Math.abs(n)
  while (rest > 0) {
    tag = plusTage(tag, schritt)
    if (istSchultag(tag)) rest--
  }
  return tag
}

/** Montag der Woche, in der dieser Tag liegt */
export function montagVon(iso: ISODatum): ISODatum {
  return plusTage(iso, 1 - wochentagNr(iso))
}

/** Die fünf Schultage der Woche */
export function schulwoche(montag: ISODatum): ISODatum[] {
  return [0, 1, 2, 3, 4].map((i) => plusTage(montag, i))
}

/** Kalenderwoche nach ISO 8601 */
export function kalenderwoche(iso: ISODatum) {
  const d = mittag(iso)
  const tag = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - tag)
  const jahresAnfang = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - jahresAnfang) / DAY_MS + 1) / 7)
}

export function tageZwischen(von: ISODatum, bis: ISODatum) {
  return Math.round((mittag(bis).getTime() - mittag(von).getTime()) / DAY_MS)
}

/** Alle Tage eines Monats als Raster ab Montag (mit leeren Feldern davor) */
export function monatsRaster(iso: ISODatum): (ISODatum | null)[] {
  const erster = `${iso.slice(0, 8)}01`
  const leer = wochentagNr(erster) - 1
  const tage: (ISODatum | null)[] = Array.from({ length: leer }, () => null)
  let tag = erster
  while (tag.slice(0, 7) === erster.slice(0, 7)) {
    tage.push(tag)
    tag = plusTage(tag, 1)
  }
  return tage
}

export function plusMonate(iso: ISODatum, n: number): ISODatum {
  const [j, m] = iso.split("-").map(Number)
  const d = new Date(Date.UTC(j, m - 1 + n, 1, 12))
  return ausMittag(d)
}

// ---------------------------------------------------------------------------
// Anzeigen
// ---------------------------------------------------------------------------

const formate = new Map<string, Intl.DateTimeFormat>()

function format(iso: ISODatum, options: Intl.DateTimeFormatOptions) {
  const name = JSON.stringify(options)
  let f = formate.get(name)
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options })
    formate.set(name, f)
  }
  return f.format(mittag(iso))
}

/** „Fr, 27. Nov.“ */
export function datumKurz(iso: ISODatum) {
  return `${format(iso, { weekday: "short" }).replace(".", "")}, ${format(iso, { day: "numeric", month: "short" })}`
}

/** „Freitag, 27. November 2026“ */
export function datumLang(iso: ISODatum) {
  return format(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
}

/** „27. November 2026“ */
export function datumOhneTag(iso: ISODatum) {
  return format(iso, { day: "numeric", month: "long", year: "numeric" })
}

/** „27.11.2026“ */
export function datumZahlen(iso: ISODatum) {
  return format(iso, { day: "2-digit", month: "2-digit", year: "numeric" })
}

/** „November 2026“ */
export function monatName(iso: ISODatum) {
  return format(iso, { month: "long", year: "numeric" })
}

/** Teile für den Datums-Block: Wochentag, Tag, Monat */
export function datumTeile(iso: ISODatum) {
  return {
    wochentag: format(iso, { weekday: "short" }).replace(".", ""),
    tag: format(iso, { day: "numeric" }).replace(".", ""),
    monat: format(iso, { month: "short" }).replace(".", ""),
  }
}

export function wochentagLang(iso: ISODatum) {
  return format(iso, { weekday: "long" })
}

/** „Heute“, „Morgen“, „Gestern“ oder der Wochentag (innerhalb einer Woche), sonst das Datum */
export function relativerTag(iso: ISODatum, heute: ISODatum) {
  const d = tageZwischen(heute, iso)
  if (d === 0) return "Heute"
  if (d === 1) return "Morgen"
  if (d === -1) return "Gestern"
  if (d > 1 && d < 7) return wochentagLang(iso)
  return datumKurz(iso)
}

/** Zeitstempel "2026-11-27T14:32" lesbar machen: „heute, 14:32“, „gestern“, „vor 3 Tagen“, sonst Datum */
export function relativeZeit(zeit: string, heute: ISODatum) {
  const tag = zeit.slice(0, 10)
  const uhr = zeit.slice(11, 16)
  const d = tageZwischen(tag, heute)
  if (d <= 0) return uhr ? `heute, ${uhr}` : "heute"
  if (d === 1) return "gestern"
  if (d < 7) return `vor ${d} Tagen`
  return datumKurz(tag)
}

/** Kurze Uhrzeit oder Tag für Chat-Listen: „14:32“, „gestern“, „Mo“, „12. Nov.“ */
export function chatZeit(zeit: string, heute: ISODatum) {
  const tag = zeit.slice(0, 10)
  const d = tageZwischen(tag, heute)
  if (d <= 0) return zeit.slice(11, 16)
  if (d === 1) return "gestern"
  if (d < 7) return format(tag, { weekday: "short" }).replace(".", "")
  return format(tag, { day: "numeric", month: "short" })
}

/** Zeitspanne „14:00–15:00“ */
export function zeitspanne(von: Uhrzeit, bis: Uhrzeit) {
  return `${von}–${bis}`
}

export function minutenZwischen(von: Uhrzeit, bis: Uhrzeit) {
  const zahl = (z: Uhrzeit) => {
    const [h, m] = z.split(":").map(Number)
    return h * 60 + m
  }
  return zahl(bis) - zahl(von)
}

/** 870 → „14 h 30 min“ (geschützte Leerzeichen, damit am Zeilenende nie „1“ allein steht) */
export function dauerText(minuten: number) {
  const h = Math.floor(minuten / 60)
  const m = minuten % 60
  if (!h) return `${m}\u00a0min`
  return m ? `${h}\u00a0h\u00a0${m}\u00a0min` : `${h}\u00a0h`
}

/** 870 → „14,5“ (Stunden mit einer Nachkommastelle) */
export function stundenText(minuten: number) {
  return (Math.round((minuten / 60) * 10) / 10).toLocaleString(locale)
}

/** Schuljahr, in dem ein Tag liegt: ab September „2026/27“ */
export function schuljahrVon(iso: ISODatum) {
  const [j, m] = iso.split("-").map(Number)
  const start = m >= 9 ? j : j - 1
  return `${start}/${String((start + 1) % 100).padStart(2, "0")}`
}
