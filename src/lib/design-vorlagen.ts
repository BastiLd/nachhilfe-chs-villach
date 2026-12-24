// Erscheinungsbild der Schule: Farbrechnung (Kontrast, OKLCH), Vorlagen (z. B. Halloween), Experten-Einstellungen,
// das CSS für die ganze App und Export/Import als Datei.
// Alles reine Funktionen ohne React: Die App (shell/erscheinungsbild.tsx), die Vorschau in den Einstellungen und die
// Lesbarkeits-Prüfung rechnen damit genau gleich. Keine Laufzeit-Importe, damit sich die Rechnung auch ohne App prüfen lässt.

import type { SchulEinstellungen } from "@/lib/modell"

export type Aussehen = SchulEinstellungen["aussehen"]
/** Was als „Standard“ gilt (einstellungenStandard.aussehen aus beispiel.ts wird hereingereicht) */
export type AussehenBasis = Pick<Aussehen, "hauptfarbe" | "akzentfarbe" | "radius">

// ---------------------------------------------------------------------------
// Experten-Einstellungen
// ---------------------------------------------------------------------------

/** Farben, die sich im Experten-Menü einzeln ändern lassen */
export const farbRollen = ["tinte", "gedaempft", "papier", "karte", "vertieft", "linie", "seitenleiste", "seitenleisteAkzent"] as const
export type FarbRolle = (typeof farbRollen)[number]
export type Farben = Partial<Record<FarbRolle, string>>

export const titelSchriften = ["opensans", "bricolage", "jakarta", "serif", "rund", "mono"] as const
export type TitelSchrift = (typeof titelSchriften)[number]
export const schattenArten = ["weich", "flach", "kraeftig"] as const
export type SchattenArt = (typeof schattenArten)[number]
export const knopfArten = ["3d", "flach"] as const
export type KnopfArt = (typeof knopfArten)[number]
export const dekoArten = ["keine", "zweige", "halloween", "winter", "fruehling", "sommer", "herbst"] as const
export type DekoArt = (typeof dekoArten)[number]
export const vorlagenIds = ["standard", "zweige", "klassik", "halloween", "winter", "fruehling", "sommer", "herbst", "kontrast", "neon", "ozean", "wald", "bonbon", "zeitung", "terminal", "abendrot", "lavendel", "kaffee"] as const
export type VorlageId = (typeof vorlagenIds)[number]

/** Zusätzliche Einstellungen aus dem Experten-Menü. Alles freiwillig: Was fehlt, bleibt beim Standard. */
export type AussehenExperte = {
  /** Zuletzt angewendete Vorlage (nur zur Anzeige) */
  vorlage?: VorlageId
  /** Eigene Farben im hellen Modus */
  hell?: Farben
  /** Eigene Farben im dunklen Modus (z. B. aus einer Vorlage). Fehlt eine, wird sie aus „hell“ abgeleitet. */
  dunkel?: Farben
  titelSchrift?: TitelSchrift
  schatten?: SchattenArt
  knoepfe?: KnopfArt
  deko?: DekoArt
}

// ---------------------------------------------------------------------------
// Farbrechnung: Hex, Kontrast nach WCAG, OKLCH (gleich wie color-mix(in oklch, …) im Browser)
// ---------------------------------------------------------------------------

type Rgb = [number, number, number]
type Oklch = { l: number; c: number; h: number }

const HEX = /^#[0-9a-f]{6}$/i

export function istFarbe(wert: unknown): wert is string {
  return typeof wert === "string" && HEX.test(wert)
}

/** „#abc“, „abc“, „#AABBCC“ oder „aabbcc“ → „#AABBCC“; sonst null */
export function normHex(roh: string): string | null {
  const t = roh.trim().replace(/^#/, "")
  if (/^[0-9a-f]{3}$/i.test(t)) return `#${t.replace(/./g, (z) => z + z)}`.toUpperCase()
  if (/^[0-9a-f]{6}$/i.test(t)) return `#${t}`.toUpperCase()
  return null
}

const gross = (hex: string) => hex.toUpperCase()

function zuRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function zuHex(rgb: Rgb): string {
  const k = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")
  return `#${k(rgb[0])}${k(rgb[1])}${k(rgb[2])}`.toUpperCase()
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055)

/** Relative Helligkeit nach WCAG (0 = schwarz, 1 = weiß) */
export function luminanz(hex: string) {
  const [r, g, b] = zuRgb(hex).map(linear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Kontrastverhältnis nach WCAG, 1 bis 21. Schrift braucht mindestens 4,5 : 1. */
export function kontrast(a: string, b: string) {
  const la = luminanz(a)
  const lb = luminanz(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Halb durchsichtige Farbe über einem Grund, wie der Browser sie mischt (z. B. Weiß mit 55 % Deckkraft) */
export function ueber(vorne: string, deckkraft: number, hinten: string) {
  const v = zuRgb(vorne)
  const h = zuRgb(hinten)
  return zuHex([0, 1, 2].map((i) => v[i] * deckkraft + h[i] * (1 - deckkraft)) as Rgb)
}

function zuOklch(hex: string): Oklch {
  const [r, g, b] = zuRgb(hex).map(linear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const h = (Math.atan2(B, A) * 180) / Math.PI
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h }
}

function oklchRoh({ l, c, h }: Oklch): Rgb {
  const A = c * Math.cos((h * Math.PI) / 180)
  const B = c * Math.sin((h * Math.PI) / 180)
  const l3 = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m3 = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s3 = (l - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    gamma(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3),
    gamma(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3),
    gamma(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3),
  ]
}

const imBild = (rgb: Rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005)

/** OKLCH → Hex. Ist die Farbe so nicht darstellbar, wird nur die Buntheit kleiner (Ton und Helligkeit bleiben). */
function ausOklch(o: Oklch): string {
  const l = Math.min(1, Math.max(0, o.l))
  const roh = oklchRoh({ ...o, l })
  if (imBild(roh)) return zuHex(roh)
  let unten = 0
  let oben = o.c
  for (let i = 0; i < 18; i++) {
    const mitte = (unten + oben) / 2
    if (imBild(oklchRoh({ l, c: mitte, h: o.h }))) unten = mitte
    else oben = mitte
  }
  return zuHex(oklchRoh({ l, c: unten, h: o.h }))
}

/** Wie color-mix(in oklch, a anteil, b): Helligkeit und Buntheit gemischt, Farbton auf dem kürzeren Weg */
export function mische(a: string, b: string, anteilA: number) {
  const x = zuOklch(a)
  const y = zuOklch(b)
  const p = anteilA
  // Weiß, Schwarz und Grau haben keinen Farbton: Dann gilt der Ton der anderen Farbe
  const h1 = x.c < 0.0005 ? y.h : x.h
  const h2 = y.c < 0.0005 ? x.h : y.h
  let d = h2 - h1
  if (d > 180) d -= 360
  else if (d < -180) d += 360
  return ausOklch({ l: x.l * p + y.l * (1 - p), c: x.c * p + y.c * (1 - p), h: (h1 + d * (1 - p) + 360) % 360 })
}

/**
 * Wie mische, aber der Farbton bleibt der von a: Helligkeit und Buntheit kommen anteilig vom Grund.
 * Für dunkle Tönungen einer Farbe (Grün auf einem weinroten Grund bleibt grün, statt über Orange zu Braun zu wandern).
 */
function mischeMitTon(a: string, b: string, anteilA: number) {
  const x = zuOklch(a)
  const y = zuOklch(b)
  const p = anteilA
  return ausOklch({ l: x.l * p + y.l * (1 - p), c: x.c * p + y.c * (1 - p), h: x.c < 0.0005 ? y.h : x.h })
}

/** Helligkeit (OKLCH, 0 bis 1) und Buntheit einer Farbe, z. B. für Prüfungen „ist das ein dunkler Ton?“ */
export function farbDaten(hex: string) {
  const o = zuOklch(hex)
  return { hell: o.l, bunt: o.c, ton: o.h }
}

/**
 * Der nächste Ton derselben Farbe, der die Prüfung besteht: nur die Helligkeit wandert (heller oder dunkler),
 * so wenig wie möglich. Geht es gar nicht, kommt das Äußerste (fast Schwarz oder Weiß) zurück.
 */
export function naechsteFarbe(farbe: string, besteht: (f: string) => boolean, richtung: "heller" | "dunkler") {
  if (besteht(farbe)) return gross(farbe)
  const o = zuOklch(farbe)
  const ziel = richtung === "dunkler" ? 0 : 1
  const aeusserst = ausOklch({ ...o, l: ziel })
  if (!besteht(aeusserst)) return aeusserst
  let nah = o.l
  let fern = ziel
  for (let i = 0; i < 26; i++) {
    const mitte = (nah + fern) / 2
    if (besteht(ausOklch({ ...o, l: mitte }))) fern = mitte
    else nah = mitte
  }
  return ausOklch({ ...o, l: fern })
}

/** Farbe so weit heller oder dunkler, dass sie gegen alle Gründe mindestens `minimum` erreicht */
export function lesbarGegen(farbe: string, gruende: string[], minimum: number, richtung?: "heller" | "dunkler") {
  const besteht = (f: string) => gruende.every((g) => kontrast(f, g) >= minimum)
  const mittel = gruende.reduce((s, g) => s + luminanz(g), 0) / Math.max(1, gruende.length)
  return naechsteFarbe(farbe, besteht, richtung ?? (luminanz(farbe) <= mittel ? "dunkler" : "heller"))
}

/**
 * Kontrast schön geschrieben: 4,52 → „4,5 : 1“ (abgerundet, damit 4,49 nie als 4,5 erscheint).
 * Mit geschützten Leerzeichen, damit „4,5 : 1“ nie über zwei Zeilen bricht.
 */
export function kontrastText(v: number) {
  return `${(Math.floor(v * 10) / 10).toFixed(1).replace(".", ",")} : 1`
}

// ---------------------------------------------------------------------------
// Alle Farben einer Fassung (hell oder dunkel)
// ---------------------------------------------------------------------------

/** Schrift auf Knöpfen in der Hauptfarbe (weiß) und auf dem Akzent (Tinte), wie in globals.css */
export const SCHRIFT_AUF_HAUPT = "#FFFFFF"
export const SCHRIFT_AUF_AKZENT = "#22303F"
/** Dunkler Modus: dunkle Schrift auf hellen Knöpfen (--primary-foreground) */
const SCHRIFT_DUNKEL_KNOPF = "#0F1820"
/** Pastell „Lila“ (Hintergrund von Kacheln mit text-marke-tief) */
const LILA = "#DCDCF8"
/** Pastell „Pfirsich“ hell und dunkel (Kacheln mit Symbolen in text-cta-tief, im Dunkeln auch Chips mit Schrift) */
const PFIRSICH = "#FCE3BD"
const PFIRSICH_DUNKEL = "#5C3A12"
/** Schwächste Schrift in der Seitenleiste: Weiß mit 55 % (Gruppen-Überschriften) */
export const SEITENLEISTE_SCHRIFT = 0.55

export type Werte = {
  tinte: string
  gedaempft: string
  papier: string
  karte: string
  vertieft: string
  linie: string
  seitenleiste: string
  seitenleisteRand: string
  /** Markierung des offenen Menüpunkts (Standard: Akzentfarbe) */
  seitenleisteAkzent: string
  /** Fokus-Ring in der Seitenleiste */
  seitenleisteRing: string
  primaer: string
  primaerHell: string
  primaerTief: string
  akzent: string
  akzentHell: string
  akzentTief: string
  /** Untere Leiste am Handy, ihre Rille um den Hauptknopf und die Schrift „Session buchen“ darauf */
  leiste: string
  leisteRille: string
  leisteAkzent: string
  /** Symbol auf dem runden Hauptknopf der Handy-Leiste (liegt auf der Akzentfarbe) */
  leisteSymbol: string
}

// Muss zu globals.css passen (:root und .dark)
export const STANDARD_HELL: Werte = {
  tinte: "#22303F",
  gedaempft: "#56616E",
  papier: "#F3F4F6",
  karte: "#FFFFFF",
  vertieft: "#E9ECEF",
  linie: "#DCE0E5",
  seitenleiste: "#2B3C54",
  seitenleisteRand: "#2B3C54",
  seitenleisteAkzent: "#F59D15",
  seitenleisteRing: "#5CC4D0",
  primaer: "#007987",
  primaerHell: "#D5EDEF",
  primaerTief: "#005B66",
  akzent: "#F59D15",
  akzentHell: "#FDEBCB",
  akzentTief: "#935600",
  leiste: "#2B3C54",
  leisteRille: "#2B3C54",
  leisteAkzent: "#FFD08A",
  leisteSymbol: "#22303F",
}

export const STANDARD_DUNKEL: Werte = {
  tinte: "#EEF2F6",
  gedaempft: "#A3AEBB",
  papier: "#162130",
  karte: "#1F2D40",
  vertieft: "#283A52",
  linie: "#364A64",
  seitenleiste: "#101A27",
  seitenleisteRand: "#283A52",
  seitenleisteAkzent: "#FFB347",
  seitenleisteRing: "#5CC4D0",
  primaer: "#1FB6C6",
  primaerHell: "#0E4650",
  primaerTief: "#A9E6EC",
  akzent: "#F59D15",
  akzentHell: "#4F3508",
  akzentTief: "#FFD79A",
  leiste: "#32435D",
  leisteRille: "#32435D",
  leisteAkzent: "#FFD08A",
  leisteSymbol: "#0F1820",
}

const gleich = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase()

/**
 * Dunkle Fassung einer eigenen hellen Farbe: gleicher Farbton, Helligkeit wie der dunkle Standard derselben Rolle.
 * Fast farblose Töne (Weiß, Grau, Creme) behalten den dunklen Standard, damit es nicht trüb wird.
 */
function dunkelAus(rolle: FarbRolle, hell: string): string {
  const o = zuOklch(hell)
  const standard = STANDARD_DUNKEL[rolle]
  const ziel = zuOklch(standard).l
  const bunt = o.c >= 0.012
  switch (rolle) {
    case "papier":
    case "karte":
    case "vertieft":
    case "linie":
      return bunt ? ausOklch({ l: ziel, c: Math.min(0.05, Math.max(0.016, o.c * 1.3)), h: o.h }) : standard
    case "tinte":
      return bunt ? ausOklch({ l: ziel, c: Math.min(0.035, o.c * 0.35), h: o.h }) : standard
    case "gedaempft":
      return bunt ? ausOklch({ l: ziel, c: Math.min(0.05, o.c * 0.7), h: o.h }) : standard
    case "seitenleiste":
      return ausOklch({ l: Math.min(o.l * 0.72, ziel + 0.02), c: o.c * 0.85, h: o.h })
    case "seitenleisteAkzent":
      // Liegt in beiden Modi auf der dunklen Seitenleiste
      return gross(hell)
  }
}

/** Eigene Farben aus den Experten-Einstellungen (nur gültige) */
function eigene(farben: Farben | undefined, rolle: FarbRolle) {
  const w = farben?.[rolle]
  return istFarbe(w) ? gross(w) : undefined
}

/**
 * Alle Farben für hell und dunkel: Standard, darüber die eigenen Werte. Was die App selbst ableitet (Abstufungen der
 * Hauptfarbe, dunkle Fassungen), wird so gerechnet, dass Schrift darauf lesbar bleibt.
 */
export function effektiveWerte(a: Aussehen, basis: AussehenBasis): { hell: Werte; dunkel: Werte } {
  const hell: Werte = { ...STANDARD_HELL }
  const dunkel: Werte = { ...STANDARD_DUNKEL }
  const x = a.experte
  /**
   * Eigene helle Farbe, die wirklich vom Standard abweicht. Wer „Eigene Farbe“ nur einschaltet und die Farbe lässt,
   * ändert damit nichts: Dann bleiben auch die dunkle Fassung und alles davon Abgeleitete beim Standard.
   */
  const hellAnders = (rolle: FarbRolle) => {
    const h = eigene(x?.hell, rolle)
    return h && !gleich(h, STANDARD_HELL[rolle]) ? h : undefined
  }

  // 1. Schrift und Flächen
  for (const rolle of farbRollen) {
    const h = eigene(x?.hell, rolle)
    const d = eigene(x?.dunkel, rolle)
    const anders = hellAnders(rolle)
    if (h) hell[rolle] = h
    if (d) dunkel[rolle] = d
    else if (anders) dunkel[rolle] = dunkelAus(rolle, anders)
  }
  // Abgeleitete dunkle Schrift muss auf den dunklen Flächen lesbar bleiben
  const dunkleFlaechen = [dunkel.papier, dunkel.karte, dunkel.vertieft]
  if (!eigene(x?.dunkel, "tinte") && hellAnders("tinte")) dunkel.tinte = lesbarGegen(dunkel.tinte, dunkleFlaechen, 7, "heller")
  if (!eigene(x?.dunkel, "gedaempft") && hellAnders("gedaempft")) dunkel.gedaempft = lesbarGegen(dunkel.gedaempft, dunkleFlaechen, 4.6, "heller")

  // 2. Hauptfarbe: Abstufungen wie bisher (color-mix), im Dunkeln heller, bis Schrift darauf und daneben lesbar ist
  const haupt = istFarbe(a.hauptfarbe) ? gross(a.hauptfarbe) : basis.hauptfarbe
  if (!gleich(haupt, basis.hauptfarbe)) {
    hell.primaer = haupt
    hell.primaerHell = mische(haupt, "#FFFFFF", 0.16)
    hell.primaerTief = lesbarGegen(mische(haupt, "#000000", 0.78), [hell.karte, hell.primaerHell, LILA], 4.5, "dunkler")
    dunkel.primaer = lesbarGegen(mische(haupt, "#FFFFFF", 0.72), [SCHRIFT_DUNKEL_KNOPF, dunkel.papier, dunkel.karte], 4.5, "heller")
    // Dunkle Tönung im Farbton der Hauptfarbe: Ein grüner Chip bleibt grün, auch auf einem eigenen (z. B. weinroten) Grund
    dunkel.primaerHell = mischeMitTon(haupt, dunkel.papier, 0.34)
    dunkel.primaerTief = lesbarGegen(mische(haupt, "#FFFFFF", 0.35), [dunkel.karte, dunkel.primaerHell], 4.5, "heller")
    hell.seitenleisteRing = dunkel.primaer
    dunkel.seitenleisteRing = dunkel.primaer
  }

  // 3. Akzent („Session buchen“), Schrift darauf ist dunkel
  const akzent = istFarbe(a.akzentfarbe) ? gross(a.akzentfarbe) : basis.akzentfarbe
  const akzentAnders = !gleich(akzent, basis.akzentfarbe)
  if (akzentAnders) {
    hell.akzent = akzent
    hell.akzentHell = mische(akzent, "#FFFFFF", 0.18)
    // Symbole auf Pfirsich-Kacheln mindestens so gut sichtbar wie im Standard (3,5 : 1), als Schrift auf Karten („Wichtig“) 4,5 : 1
    hell.akzentTief = lesbarGegen(lesbarGegen(mische(akzent, "#000000", 0.75), [PFIRSICH], 3.5, "dunkler"), [hell.karte], 4.5, "dunkler")
    dunkel.akzent = lesbarGegen(mische(akzent, "#FFFFFF", 0.85), [SCHRIFT_DUNKEL_KNOPF], 4.5, "heller")
    dunkel.akzentHell = mischeMitTon(akzent, dunkel.papier, 0.3)
    // Im Dunkeln steht die Abstufung auch als Schrift auf Pfirsich-Chips und Karten
    dunkel.akzentTief = lesbarGegen(mische(akzent, "#FFFFFF", 0.4), [PFIRSICH_DUNKEL, dunkel.karte], 4.5, "heller")
    // Symbol auf dem runden Hauptknopf am Handy: weiß wie im Standard, solange es sich mindestens 3 : 1 abhebt,
    // sonst dunkel wie die Schrift auf „Session buchen“
    hell.leisteSymbol = kontrast("#FFFFFF", hell.akzent) >= 3 ? "#FFFFFF" : SCHRIFT_AUF_AKZENT
    dunkel.leisteSymbol = kontrast("#FFFFFF", dunkel.akzent) >= 3 ? "#FFFFFF" : SCHRIFT_DUNKEL_KNOPF
  }

  // 4. Seitenleiste: Rand, Markierung, untere Leiste am Handy (nur neu gerechnet, wenn die Seitenleiste wirklich anders ist)
  if (hellAnders("seitenleiste")) {
    hell.seitenleisteRand = hell.seitenleiste
    hell.leiste = hell.seitenleiste
    // Die Fassung um den Hauptknopf hat dieselbe Farbe wie die Leiste (kein dunkler Ring)
    hell.leisteRille = hell.leiste
  }
  if (!gleich(dunkel.seitenleiste, STANDARD_DUNKEL.seitenleiste)) {
    dunkel.seitenleisteRand = mische(dunkel.seitenleiste, "#FFFFFF", 0.86)
    const s = zuOklch(dunkel.seitenleiste)
    // Im Dunkeln hebt sich die Leiste etwas vom Seitengrund ab (wie der Standard). Ein farbloser Ton (Schwarz, Grau)
    // bleibt farblos: Er hat keinen Farbton, mit etwas Buntheit würde er rötlich.
    const bunt = s.c < 0.004 ? 0 : Math.max(s.c, 0.02)
    dunkel.leiste = naechsteFarbe(ausOklch({ l: Math.max(s.l + 0.12, 0.3), c: bunt, h: s.h }), (f) => kontrast(ueber("#FFFFFF", 0.7, f), f) >= 4.5, "dunkler")
    dunkel.leisteRille = dunkel.leiste
  }
  // Markierung: Eine eigene, die genau der Akzentfarbe entspricht, ist keine Abweichung (dann folgt das Dunkle dem dunklen Akzent)
  const markierung = eigene(x?.hell, "seitenleisteAkzent")
  hell.seitenleisteAkzent = markierung ?? hell.akzent
  dunkel.seitenleisteAkzent = eigene(x?.dunkel, "seitenleisteAkzent") ?? (markierung && !gleich(markierung, hell.akzent) ? markierung : dunkel.akzent)
  if (akzentAnders || !gleich(hell.leiste, STANDARD_HELL.leiste)) hell.leisteAkzent = lesbarGegen(mische(akzent, "#FFFFFF", 0.55), [hell.leiste], 4.5, "heller")
  if (akzentAnders || !gleich(dunkel.leiste, STANDARD_DUNKEL.leiste)) dunkel.leisteAkzent = lesbarGegen(mische(akzent, "#FFFFFF", 0.55), [dunkel.leiste], 4.5, "heller")
  return { hell, dunkel }
}

// ---------------------------------------------------------------------------
// Schrift, Schatten, Knöpfe
// ---------------------------------------------------------------------------

/** Nur Schriften, die schon bei der App liegen oder am Gerät sind: Es wird nie eine Schrift von einem fremden Server geladen */
export const titelSchriftInfo: Record<TitelSchrift, { name: string; text: string; stapel: string }> = {
  opensans: { name: "Open Sans", text: "Standard, wie die Seite der Schule", stapel: "var(--font-opensans)" },
  bricolage: { name: "Bricolage", text: "Verspielt, mit Charakter", stapel: "var(--font-bricolage)" },
  jakarta: { name: "Jakarta", text: "Rund und ruhig", stapel: "var(--font-jakarta)" },
  serif: { name: "Serif", text: "Georgia, wie ein Buch", stapel: 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif' },
  rund: { name: "Rund", text: "Systemschrift, weich", stapel: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Varela Round", var(--font-jakarta)' },
  mono: { name: "Mono", text: "Wie Schreibmaschine", stapel: 'ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace' },
}

type SchattenSatz = { weich: string; gehoben: string; klein: string; schwebend: string }

/** Unter einer Karte schaut eine Kante in der Linienfarbe heraus, darunter liegt der weiche Schatten. Mit „var“, damit die Kante eigenen Farben folgt. */
const schattenWerte: Record<SchattenArt, { hell: SchattenSatz; dunkel: SchattenSatz }> = {
  // Muss zu globals.css passen (:root und .dark)
  weich: {
    hell: {
      weich: "0 4px 0 1px var(--ds-linie), 0 14px 28px rgb(34 48 63 / 0.07)",
      gehoben: "0 7px 0 1px color-mix(in oklab, var(--ds-primaer) 42%, var(--ds-linie)), 0 24px 40px rgb(34 48 63 / 0.15)",
      klein: "0 2px 0 rgb(34 48 63 / 0.1), 0 4px 10px rgb(34 48 63 / 0.08)",
      schwebend: "0 20px 40px rgb(34 48 63 / 0.16)",
    },
    dunkel: {
      weich: "0 4px 0 1px var(--ds-linie), 0 14px 28px rgb(0 0 0 / 0.28)",
      gehoben: "0 7px 0 1px color-mix(in oklab, var(--ds-primaer) 45%, var(--ds-linie)), 0 24px 40px rgb(0 0 0 / 0.42)",
      klein: "0 2px 0 rgb(0 0 0 / 0.35), 0 4px 10px rgb(0 0 0 / 0.25)",
      schwebend: "0 20px 40px rgb(0 0 0 / 0.45)",
    },
  },
  flach: {
    hell: { weich: "0 0 #0000", gehoben: "0 6px 16px rgb(34 48 63 / 0.1)", klein: "0 0 #0000", schwebend: "0 6px 16px rgb(34 48 63 / 0.1)" },
    dunkel: { weich: "0 0 #0000", gehoben: "0 6px 16px rgb(0 0 0 / 0.4)", klein: "0 0 #0000", schwebend: "0 6px 16px rgb(0 0 0 / 0.4)" },
  },
  kraeftig: {
    hell: {
      weich: "0 6px 0 1px color-mix(in oklab, var(--ds-tinte) 24%, var(--ds-linie)), 0 20px 36px rgb(34 48 63 / 0.14)",
      gehoben: "0 10px 0 1px color-mix(in oklab, var(--ds-primaer) 62%, var(--ds-linie)), 0 30px 52px rgb(34 48 63 / 0.24)",
      klein: "0 3px 0 rgb(34 48 63 / 0.18), 0 6px 14px rgb(34 48 63 / 0.12)",
      schwebend: "0 26px 52px rgb(34 48 63 / 0.24)",
    },
    dunkel: {
      weich: "0 6px 0 1px color-mix(in oklab, var(--ds-tinte) 22%, var(--ds-linie)), 0 20px 36px rgb(0 0 0 / 0.45)",
      gehoben: "0 10px 0 1px color-mix(in oklab, var(--ds-primaer) 62%, var(--ds-linie)), 0 30px 52px rgb(0 0 0 / 0.6)",
      klein: "0 3px 0 rgb(0 0 0 / 0.45), 0 6px 14px rgb(0 0 0 / 0.35)",
      schwebend: "0 26px 52px rgb(0 0 0 / 0.62)",
    },
  },
}

const knopfSchatten = {
  hell: "0 4px 0 rgb(34 48 63 / 0.22), inset 0 1.5px 0 rgb(255 255 255 / 0.35)",
  dunkel: "0 4px 0 rgb(0 0 0 / 0.45), inset 0 1.5px 0 rgb(255 255 255 / 0.2)",
}

/** Schatten für Vorschau und App. Ein leerer Schatten ist „0 0 #0000“, nie „none“: Sonst fielen auch die Fokus-Ringe weg. */
export function schattenFuer(art: SchattenArt | undefined, knoepfe: KnopfArt | undefined, modus: "hell" | "dunkel") {
  return { ...schattenWerte[art ?? "weich"][modus], knopf: knoepfe === "flach" ? "0 0 #0000" : knopfSchatten[modus] }
}

// ---------------------------------------------------------------------------
// Aufräumen, Vergleichen
// ---------------------------------------------------------------------------

const vonListe = <T extends string>(liste: readonly T[], wert: unknown): T | undefined => (liste as readonly unknown[]).includes(wert) ? (wert as T) : undefined

function farbenAufraeumen(roh: unknown): Farben | undefined {
  if (!roh || typeof roh !== "object") return undefined
  const aus: Farben = {}
  for (const rolle of farbRollen) {
    const w = (roh as Record<string, unknown>)[rolle]
    if (istFarbe(w)) aus[rolle] = gross(w)
  }
  return Object.keys(aus).length ? aus : undefined
}

/**
 * Einheitliche Form: Großbuchstaben, ungültige Werte weg, Standardwerte weg, leere Teile weg.
 * Sind alle Experten-Werte Standard, fehlt „experte“ ganz (so wie in den Beispieldaten).
 */
export function aufraeumen(a: Aussehen, basis: AussehenBasis): Aussehen {
  const hauptfarbe = istFarbe(a.hauptfarbe) ? gross(a.hauptfarbe) : basis.hauptfarbe
  const akzentfarbe = istFarbe(a.akzentfarbe) ? gross(a.akzentfarbe) : basis.akzentfarbe
  const radius = Number.isFinite(a.radius) ? Math.min(20, Math.max(4, Math.round(a.radius))) : basis.radius
  const x = a.experte
  const experte: AussehenExperte = {}
  if (x) {
    const hell = farbenAufraeumen(x.hell)
    const dunkel = farbenAufraeumen(x.dunkel)
    const titelSchrift = vonListe(titelSchriften, x.titelSchrift)
    const schatten = vonListe(schattenArten, x.schatten)
    const knoepfe = vonListe(knopfArten, x.knoepfe)
    const deko = vonListe(dekoArten, x.deko)
    if (hell) experte.hell = hell
    if (dunkel) experte.dunkel = dunkel
    if (titelSchrift && titelSchrift !== "bricolage") experte.titelSchrift = titelSchrift
    if (schatten && schatten !== "weich") experte.schatten = schatten
    if (knoepfe && knoepfe !== "3d") experte.knoepfe = knoepfe
    if (deko && deko !== "keine") experte.deko = deko
    const vorlage = vonListe(vorlagenIds, x.vorlage)
    if (vorlage && vorlage !== "standard" && Object.keys(experte).length) experte.vorlage = vorlage
  }
  // Feste Reihenfolge der Schlüssel, damit der Vergleich als Text zuverlässig ist
  const geordnet: AussehenExperte = {}
  for (const k of ["vorlage", "hell", "dunkel", "titelSchrift", "schatten", "knoepfe", "deko"] as const) {
    if (experte[k] !== undefined) (geordnet as Record<string, unknown>)[k] = experte[k]
  }
  return Object.keys(geordnet).length ? { hauptfarbe, akzentfarbe, radius, experte: geordnet } : { hauptfarbe, akzentfarbe, radius }
}

/** Sehen beide gleich aus? (die gemerkte Vorlage zählt nicht) */
export function gleichesAussehen(a: Aussehen, b: Aussehen, basis: AussehenBasis) {
  const ohneVorlage = (x: Aussehen) => {
    const r = aufraeumen(x, basis)
    if (!r.experte) return JSON.stringify(r)
    const { vorlage: _v, ...rest } = r.experte
    void _v
    return JSON.stringify({ ...r, experte: Object.keys(rest).length ? rest : undefined })
  }
  return ohneVorlage(a) === ohneVorlage(b)
}

export function istStandard(a: Aussehen, basis: AussehenBasis) {
  return gleichesAussehen(a, { ...basis }, basis)
}

/** Werden Experten-Einstellungen benutzt (eigene Flächen, Schrift, Vorlage …)? */
export function hatExperte(a: Aussehen, basis: AussehenBasis) {
  return !!aufraeumen(a, basis).experte
}

// ---------------------------------------------------------------------------
// CSS für die ganze App
// ---------------------------------------------------------------------------

const variable: Record<Exclude<keyof Werte, "seitenleisteAkzent">, string> = {
  tinte: "--ds-tinte",
  gedaempft: "--ds-gedaempft",
  papier: "--ds-papier",
  karte: "--ds-karte",
  vertieft: "--ds-vertieft",
  linie: "--ds-linie",
  seitenleiste: "--sidebar",
  seitenleisteRand: "--sidebar-border",
  seitenleisteRing: "--sidebar-ring",
  primaer: "--ds-primaer",
  primaerHell: "--ds-primaer-hell",
  primaerTief: "--ds-primaer-tief",
  akzent: "--ds-akzent",
  akzentHell: "--ds-akzent-hell",
  akzentTief: "--ds-akzent-tief",
  leiste: "--ds-leiste",
  leisteRille: "--ds-leiste-rille",
  leisteAkzent: "--ds-leiste-akzent",
  leisteSymbol: "--ds-leiste-symbol",
}

/** Alle Variablen einer Fassung, auch die unveränderten (für die Vorschau, die nicht von der App erben darf) */
export function vorschauVariablen(a: Aussehen, basis: AussehenBasis, modus: "hell" | "dunkel"): Record<string, string> {
  const s = aufraeumen(a, basis)
  const w = effektiveWerte(s, basis)[modus]
  const schatten = schattenFuer(s.experte?.schatten, s.experte?.knoepfe, modus)
  const v: Record<string, string> = {}
  for (const [k, name] of Object.entries(variable)) v[name] = w[k as keyof typeof variable]
  return {
    ...v,
    "--v-seitenleiste-akzent": w.seitenleisteAkzent,
    "--v-auf-haupt": modus === "hell" ? SCHRIFT_AUF_HAUPT : SCHRIFT_DUNKEL_KNOPF,
    "--ds-auf-akzent": modus === "hell" ? SCHRIFT_AUF_AKZENT : SCHRIFT_DUNKEL_KNOPF,
    "--ds-schatten-weich": schatten.weich,
    "--ds-schatten-gehoben": schatten.gehoben,
    "--ds-schatten-klein": schatten.klein,
    "--ds-schatten-schwebend": schatten.schwebend,
    "--ds-schatten-knopf": schatten.knopf,
    "--ds-schrift-titel": titelSchriftInfo[s.experte?.titelSchrift ?? "opensans"].stapel,
    "--ds-r-ctl": `${s.radius}px`,
    "--ds-r-tile": `${s.radius + 4}px`,
    "--ds-r-card": `${s.radius + 8}px`,
  }
}

/**
 * CSS, das das Erscheinungsbild über die Standardwerte aus globals.css legt. Nur was abweicht, wird überschrieben.
 * Hell steht unter :root:not(.dark), dunkel unter :root.dark: So gewinnt jede Fassung nur in ihrem Modus,
 * egal in welcher Reihenfolge der Browser die Regeln liest. null = alles Standard.
 */
export function aussehenCss(roh: Aussehen, basis: AussehenBasis): string | null {
  const a = aufraeumen(roh, basis)
  const x = a.experte
  const { hell, dunkel } = effektiveWerte(a, basis)
  const teile: string[] = []
  const regel = (wahl: string, zeilen: string[]) => {
    if (zeilen.length) teile.push(`${wahl}{${zeilen.join(";")}}`)
  }

  for (const [modus, w, standard, wahl] of [
    ["hell", hell, STANDARD_HELL, ":root:not(.dark)"],
    ["dunkel", dunkel, STANDARD_DUNKEL, ":root.dark"],
  ] as const) {
    const zeilen: string[] = []
    for (const [k, name] of Object.entries(variable)) {
      const wert = w[k as keyof typeof variable]
      if (!gleich(wert, standard[k as keyof typeof variable])) zeilen.push(`${name}:${wert}`)
    }
    if (x?.schatten) {
      const s = schattenFuer(x.schatten, x.knoepfe, modus)
      zeilen.push(`--ds-schatten-weich:${s.weich}`, `--ds-schatten-gehoben:${s.gehoben}`, `--ds-schatten-klein:${s.klein}`, `--ds-schatten-schwebend:${s.schwebend}`)
    }
    regel(wahl, zeilen)
    // Markierung in der Seitenleiste: Die Seitenleiste bekommt ihren eigenen Akzent (nur dort drinnen)
    if (!gleich(w.seitenleisteAkzent, w.akzent)) regel(`${wahl} [data-slot="sidebar"]`, [`--ds-akzent:${w.seitenleisteAkzent}`])
  }

  const immer: string[] = []
  if (a.radius !== basis.radius) immer.push(`--ds-rundung:${a.radius}px`)
  if (x?.titelSchrift) immer.push(`--ds-schrift-titel:${titelSchriftInfo[x.titelSchrift].stapel}`)
  if (x?.knoepfe === "flach") immer.push("--ds-schatten-knopf:0 0 #0000", "--ds-schatten-knopf-gedrueckt:0 0 #0000", "--ds-schatten-hauptknopf:0 0 #0000")
  regel(":root,:root.dark", immer)
  if (x?.knoepfe === "flach") {
    // Flache Knöpfe: keine Kante unten (auch nicht beim weißen Rahmen-Knopf) und beim Drücken nur ein Hauch Bewegung
    teile.push('[data-slot="button"][data-variant="outline"]{--tw-shadow:0 0 #0000}')
    teile.push('[data-slot="button"]:active:not([aria-haspopup]){translate:0 1px}')
  }
  return teile.length ? teile.join("") : null
}

// ---------------------------------------------------------------------------
// Lesbarkeit: Kontrast-Prüfungen mit Reparatur
// ---------------------------------------------------------------------------

export type Pruefung = {
  id: string
  titel: string
  modus: "hell" | "dunkel"
  verhaeltnis: number
  minimum: number
  ok: boolean
  /** Lässt sich mit einem Klick beheben (abgeleitete Werte repariert die App selbst) */
  behebbar: boolean
}

type PaarArt = "flaeche" | "haupt" | "haupt-text" | "akzent" | "seitenleiste" | "markierung"
type Paar = { id: string; titel: string; art: PaarArt; vorne?: FarbRolle; hinten?: FarbRolle; minimum: number }

const paare: Paar[] = [
  { id: "haupt", titel: "Schrift auf Knöpfen in der Hauptfarbe", art: "haupt", minimum: 4.5 },
  { id: "akzent", titel: "Schrift auf „Session buchen“ (Akzent)", art: "akzent", minimum: 4.5 },
  { id: "haupt-text", titel: "Hauptfarbe als Schrift (Links, Zeile über Titeln)", art: "haupt-text", minimum: 4.5 },
  { id: "tinte-papier", titel: "Schrift auf dem Hintergrund", art: "flaeche", vorne: "tinte", hinten: "papier", minimum: 4.5 },
  { id: "tinte-karte", titel: "Schrift auf Karten", art: "flaeche", vorne: "tinte", hinten: "karte", minimum: 4.5 },
  { id: "tinte-vertieft", titel: "Schrift auf vertieften Flächen", art: "flaeche", vorne: "tinte", hinten: "vertieft", minimum: 4.5 },
  { id: "gedaempft-papier", titel: "Gedämpfte Schrift auf dem Hintergrund", art: "flaeche", vorne: "gedaempft", hinten: "papier", minimum: 4.5 },
  { id: "gedaempft-karte", titel: "Gedämpfte Schrift auf Karten", art: "flaeche", vorne: "gedaempft", hinten: "karte", minimum: 4.5 },
  { id: "gedaempft-vertieft", titel: "Gedämpfte Schrift auf vertieften Flächen", art: "flaeche", vorne: "gedaempft", hinten: "vertieft", minimum: 4.5 },
  { id: "seitenleiste", titel: "Schrift in der Seitenleiste", art: "seitenleiste", minimum: 4.5 },
  { id: "markierung", titel: "Markierung in der Seitenleiste", art: "markierung", minimum: 3 },
]

function messen(p: Paar, w: Werte, modus: "hell" | "dunkel") {
  switch (p.art) {
    case "flaeche":
      return kontrast(w[p.vorne!], w[p.hinten!])
    case "haupt":
      return kontrast(modus === "hell" ? SCHRIFT_AUF_HAUPT : SCHRIFT_DUNKEL_KNOPF, w.primaer)
    case "akzent":
      return kontrast(modus === "hell" ? SCHRIFT_AUF_AKZENT : SCHRIFT_DUNKEL_KNOPF, w.akzent)
    case "haupt-text":
      // Im Dunkeln stehen Links in der hellen Abstufung (text-marke-tief), auf Karten und auf dem Grund
      return modus === "hell" ? Math.min(kontrast(w.primaer, w.papier), kontrast(w.primaer, w.karte)) : Math.min(kontrast(w.primaer, w.papier), kontrast(w.primaerTief, w.karte))
    case "seitenleiste":
      return kontrast(ueber("#FFFFFF", SEITENLEISTE_SCHRIFT, w.seitenleiste), w.seitenleiste)
    case "markierung":
      return kontrast(w.seitenleisteAkzent, w.seitenleiste)
  }
}

export function kontrastPruefungen(roh: Aussehen, basis: AussehenBasis): Pruefung[] {
  const a = aufraeumen(roh, basis)
  const werte = effektiveWerte(a, basis)
  const liste: Pruefung[] = []
  for (const modus of ["hell", "dunkel"] as const) {
    for (const p of paare) {
      const v = messen(p, werte[modus], modus)
      const ok = v >= p.minimum - 1e-9
      // „Beheben“ gibt es nur, wenn es wirklich eine Reparatur gibt (echt ausprobiert, nicht nur vermutet)
      liste.push({ id: `${p.id}:${modus}`, titel: p.titel, modus, verhaeltnis: v, minimum: p.minimum, ok, behebbar: !ok && vorschlagFuer(a, p, modus, werte[modus], basis) !== null })
    }
  }
  return liste
}

function setzeFarbe(a: Aussehen, modus: "hell" | "dunkel", rolle: FarbRolle, wert: string): Aussehen {
  const x = a.experte ?? {}
  // Ändert sich eine helle Farbe, wird ihre dunkle Fassung wieder abgeleitet (außer sie war ausdrücklich gesetzt)
  return { ...a, experte: { ...x, [modus]: { ...x[modus], [rolle]: gross(wert) } } }
}

type Vorschlag = { neu: Aussehen; aenderung: number }

/** Fließtext bekommt bei einer Reparatur mehr Luft als nötig (7 : 1): So bleibt er klar kräftiger als die gedämpfte Schrift */
const ZIEL_TINTE = 7

/**
 * Die beste Reparatur einer Prüfung, oder null, wenn es keine gibt. Von allen Möglichkeiten (Schrift oder Fläche,
 * heller oder dunkler) gewinnt die kleinste Änderung, die wirklich besteht. Eigene Farben werden lieber angepasst als
 * Standardfarben. Die dunklen Knopffarben rechnet die App selbst lesbar aus: Dafür gibt es keine Reparatur.
 */
function vorschlagFuer(a: Aussehen, p: Paar, modus: "hell" | "dunkel", w: Werte, basis: AussehenBasis): Aussehen | null {
  if (modus === "dunkel" && (p.art === "haupt" || p.art === "akzent" || p.art === "haupt-text")) return null
  const x = a.experte
  const eigen = (rolle: FarbRolle) => !!eigene(x?.[modus], rolle) || (modus === "dunkel" && !!eigene(x?.hell, rolle))
  const abstand = (alt: string, neu: string) => Math.abs(farbDaten(alt).hell - farbDaten(neu).hell)
  const vorschlaege: Vorschlag[] = []
  /** Eine Farbe in die angegebenen Richtungen probieren; nur was besteht, kommt in die Auswahl */
  const probiere = (alt: string, besteht: (f: string) => boolean, richtungen: ("heller" | "dunkler")[], setzen: (f: string) => Aussehen, aufschlag = 0) => {
    for (const r of richtungen) {
      const f = naechsteFarbe(alt, besteht, r)
      if (besteht(f)) vorschlaege.push({ neu: setzen(f), aenderung: abstand(alt, f) + aufschlag })
    }
  }
  const beide: ("heller" | "dunkler")[] = ["heller", "dunkler"]

  switch (p.art) {
    case "haupt":
      probiere(a.hauptfarbe, (f) => kontrast(SCHRIFT_AUF_HAUPT, f) >= p.minimum, ["dunkler"], (f) => ({ ...a, hauptfarbe: f }))
      break
    case "akzent":
      probiere(a.akzentfarbe, (f) => kontrast(SCHRIFT_AUF_AKZENT, f) >= p.minimum, ["heller"], (f) => ({ ...a, akzentfarbe: f }))
      break
    case "haupt-text": {
      // Die Hauptfarbe darf nur dunkler werden (weiße Schrift auf Knöpfen); sonst hilft ein hellerer Grund
      const lesbar = (f: string) => kontrast(w.primaer, f) >= p.minimum
      probiere(a.hauptfarbe, (f) => [SCHRIFT_AUF_HAUPT, w.papier, w.karte].every((g) => kontrast(f, g) >= p.minimum), ["dunkler"], (f) => ({ ...a, hauptfarbe: f }))
      for (const rolle of ["papier", "karte"] as const) {
        const anderer = rolle === "papier" ? w.karte : w.papier
        if (lesbar(anderer)) probiere(w[rolle], lesbar, ["heller"], (f) => setzeFarbe(a, modus, rolle, f), eigen(rolle) ? 0 : 0.5)
      }
      // Sind beide Gründe zu dunkel (z. B. dunkle Flächen im hellen Modus), werden beide zusammen heller
      const papier = naechsteFarbe(w.papier, lesbar, "heller")
      const karte = naechsteFarbe(w.karte, lesbar, "heller")
      if (!lesbar(w.papier) && !lesbar(w.karte) && lesbar(papier) && lesbar(karte)) {
        const aufschlag = eigen("papier") && eigen("karte") ? 0 : 0.5
        vorschlaege.push({ neu: setzeFarbe(setzeFarbe(a, modus, "papier", papier), modus, "karte", karte), aenderung: abstand(w.papier, papier) + abstand(w.karte, karte) + aufschlag })
      }
      break
    }
    case "flaeche": {
      const vorne = p.vorne!
      const hinten = p.hinten!
      const versuche = (ziel: number) => {
        probiere(w[vorne], (f) => kontrast(f, w[hinten]) >= ziel, beide, (f) => setzeFarbe(a, modus, vorne, f), eigen(vorne) ? 0 : 0.5)
        probiere(w[hinten], (f) => kontrast(w[vorne], f) >= ziel, beide, (f) => setzeFarbe(a, modus, hinten, f), eigen(hinten) ? 0.02 : 0.5)
      }
      versuche(vorne === "tinte" ? Math.max(p.minimum, ZIEL_TINTE) : p.minimum)
      // Ist 7 : 1 auf diesem Grund gar nicht erreichbar, reicht das Minimum
      if (!vorschlaege.length && vorne === "tinte") versuche(p.minimum)
      break
    }
    case "seitenleiste":
      probiere(w.seitenleiste, (f) => kontrast(ueber("#FFFFFF", SEITENLEISTE_SCHRIFT, f), f) >= p.minimum, ["dunkler"], (f) => setzeFarbe(a, modus, "seitenleiste", f))
      break
    case "markierung":
      probiere(w.seitenleisteAkzent, (f) => kontrast(f, w.seitenleiste) >= p.minimum, beide, (f) => setzeFarbe(a, modus, "seitenleisteAkzent", f))
      break
  }
  vorschlaege.sort((u, v) => u.aenderung - v.aenderung)
  return vorschlaege.length ? aufraeumen(vorschlaege[0].neu, basis) : null
}

/** Eine Prüfung reparieren (siehe vorschlagFuer). Gibt es keine Reparatur, bleibt alles, wie es ist. */
export function beheben(roh: Aussehen, pruefungId: string, basis: AussehenBasis): Aussehen {
  const a = aufraeumen(roh, basis)
  const [id, modusText] = pruefungId.split(":")
  const modus = modusText === "dunkel" ? "dunkel" : "hell"
  const p = paare.find((q) => q.id === id)
  if (!p) return a
  return vorschlagFuer(a, p, modus, effektiveWerte(a, basis)[modus], basis) ?? a
}

/** Alles reparieren, was sich reparieren lässt (mehrere Runden, weil eine Reparatur eine andere Prüfung berühren kann) */
export function allesBeheben(roh: Aussehen, basis: AussehenBasis): Aussehen {
  let a = aufraeumen(roh, basis)
  for (let runde = 0; runde < 4; runde++) {
    const offen = kontrastPruefungen(a, basis).filter((p) => p.behebbar)
    if (!offen.length) break
    for (const p of offen) a = beheben(a, p.id, basis)
  }
  // Steht die Schrift zwischen hellen und dunklen Flächen, schieben sich die Reparaturen gegenseitig hin und her. Dann
  // passen sich zum Schluss die betroffenen Flächen der Schrift an (jede für sich, für beide Schriftfarben zugleich).
  for (const modus of ["hell", "dunkel"] as const) {
    const flaechen = new Set(kontrastPruefungen(a, basis).flatMap((p) => (p.modus === modus && !p.ok ? (paare.find((q) => `${q.id}:${modus}` === p.id)?.hinten ?? []) : [])))
    for (const rolle of flaechen) {
      const w = effektiveWerte(a, basis)[modus]
      const lesbar = (f: string) => kontrast(w.tinte, f) >= 4.5 && kontrast(w.gedaempft, f) >= 4.5
      const kandidaten = (["heller", "dunkler"] as const).map((r) => naechsteFarbe(w[rolle], lesbar, r)).filter(lesbar)
      kandidaten.sort((f, g) => Math.abs(farbDaten(f).hell - farbDaten(w[rolle]).hell) - Math.abs(farbDaten(g).hell - farbDaten(w[rolle]).hell))
      if (kandidaten.length) a = aufraeumen(setzeFarbe(a, modus, rolle, kandidaten[0]), basis)
    }
  }
  return aufraeumen(a, basis)
}

// ---------------------------------------------------------------------------
// Vorlagen
// ---------------------------------------------------------------------------

export type Vorlage = {
  id: VorlageId
  name: string
  text: string
  hauptfarbe: string
  akzentfarbe: string
  /** Namen der beiden Farben für die Oberfläche (z. B. „Nachtlila“), damit dort nicht „Eigene Farbe“ steht */
  hauptName: string
  akzentName: string
  radius: number
  /** Flächen (ohne Schrift) */
  hell: Farben
  dunkel: Farben
  /** Schriftfarbe der Vorlage: nur, wenn die Schule das ausdrücklich will */
  schrift?: { hell: Farben; dunkel: Farben }
  /** Die Schriftfarbe gehört immer dazu (bei „Hoher Kontrast“ wäre die Vorlage ohne kräftige Schrift nur halb wirksam) */
  schriftPflicht?: boolean
  titelSchrift?: TitelSchrift
  schatten?: SchattenArt
  knoepfe?: KnopfArt
  deko?: DekoArt
}

// Alle Werte sind geprüft: Schrift darauf mindestens 4,5 : 1, in hell und dunkel, mit und ohne Schriftfarbe der Vorlage
export const vorlagen: Vorlage[] = [
  {
    id: "standard",
    name: "CHS Villach",
    text: "Türkis, Orange und Dunkelblau aus dem Logo der Schule",
    hauptfarbe: "#007987",
    akzentfarbe: "#F59D15",
    hauptName: "CHS-Türkis",
    akzentName: "CHS-Orange",
    radius: 10,
    hell: {},
    dunkel: {},
  },
  {
    // Die vier Farben der Schulzweige von chs-villach.at, so genau wie möglich: Mode-Blau #32435D für Schrift, Knöpfe
    // und Links, Kunst-Orange #F59D15 für die Hauptaktion, Wimpel in allen vier Farben oben. Wirtschaft-Türkis #008C9D
    // und Medien-Rot #E74131 sind mittelhelle Töne: Weiße Schrift darauf hat nur 4 : 1. Deshalb ist die Seitenleiste
    // ein dunkles Wirtschaft-Petrol (auch die gedämpfte Menüschrift hat dort 4,5 : 1, die orange Markierung 5 : 1),
    // und Rot steht nur im Schmuck. Geprüft mit kontrastPruefungen: alles grün, hell und dunkel.
    id: "zweige",
    name: "CHS-Zweige",
    text: "Mode-Blau, Wirtschaft-Türkis, Medien-Rot und Kunst-Orange der vier Schulzweige",
    hauptfarbe: "#32435D",
    akzentfarbe: "#F59D15",
    hauptName: "Mode-Blau",
    akzentName: "Kunst-Orange",
    radius: 10,
    hell: { papier: "#F7F8FA", karte: "#FFFFFF", vertieft: "#EBEFF3", linie: "#D8DEE5", seitenleiste: "#004149", seitenleisteAkzent: "#F59D15" },
    dunkel: { seitenleiste: "#06313A", seitenleisteAkzent: "#F59D15" },
    schrift: { hell: { tinte: "#32435D", gedaempft: "#566376" }, dunkel: { tinte: "#EEF2F6", gedaempft: "#A3AEBB" } },
    schriftPflicht: true,
    deko: "zweige",
  },
  {
    // Das ursprüngliche Aussehen der App (vor dem Umstieg auf die Farben der Schule), siehe Styleguide
    id: "klassik",
    name: "Klassik",
    text: "Veilchen und Marille, das erste Design der App",
    hauptfarbe: "#5B5BF7",
    akzentfarbe: "#FF7A45",
    hauptName: "Veilchen",
    akzentName: "Marille",
    radius: 12,
    hell: { papier: "#FAF7F2", karte: "#FFFFFF", vertieft: "#F2EEE7", linie: "#E9E3D9", seitenleiste: "#1B1F3B", seitenleisteAkzent: "#FF7A45" },
    dunkel: { papier: "#12142A", karte: "#1B1E3A", vertieft: "#23274A", linie: "#2E3258", seitenleiste: "#0D0F22" },
    schrift: { hell: { tinte: "#1B1F3B", gedaempft: "#62667D" }, dunkel: { tinte: "#F3F1FF", gedaempft: "#A4A7C2" } },
    titelSchrift: "bricolage",
  },
  {
    id: "halloween",
    name: "Halloween",
    text: "Kürbis, Nachtlila und Fledermäuse",
    hauptfarbe: "#6B2FB3",
    akzentfarbe: "#FF8A1F",
    hauptName: "Nachtlila",
    akzentName: "Kürbis",
    radius: 10,
    hell: { papier: "#F6F1F8", karte: "#FFFFFF", vertieft: "#EEE6F2", linie: "#E2D6E8", seitenleiste: "#1D1230", seitenleisteAkzent: "#FF8A1F" },
    dunkel: { papier: "#140D1D", karte: "#1E1529", vertieft: "#291D37", linie: "#372848", seitenleiste: "#0C0713" },
    schrift: { hell: { tinte: "#2B1640", gedaempft: "#665578" }, dunkel: { tinte: "#FFE7CF", gedaempft: "#CDB3A2" } },
    schatten: "kraeftig",
    deko: "halloween",
  },
  {
    id: "winter",
    name: "Winter",
    text: "Gletscherblau, Lichterkette und Schnee",
    hauptfarbe: "#1F5FB0",
    akzentfarbe: "#8FD6F0",
    hauptName: "Gletscherblau",
    akzentName: "Eisblau",
    radius: 14,
    hell: { papier: "#F3F7FB", karte: "#FFFFFF", vertieft: "#E8EFF6", linie: "#D9E3EE", seitenleiste: "#0F2340", seitenleisteAkzent: "#8FD6F0" },
    dunkel: { papier: "#0D1522", karte: "#142033", vertieft: "#1B2A41", linie: "#263853", seitenleiste: "#070E1A" },
    schrift: { hell: { tinte: "#0F2742", gedaempft: "#4F6278" }, dunkel: { tinte: "#EAF4FF", gedaempft: "#A3B7CD" } },
    deko: "winter",
  },
  {
    id: "fruehling",
    name: "Frühling",
    text: "Frisches Grün und Kirschblüten",
    hauptfarbe: "#2E7D4F",
    akzentfarbe: "#F7A1BE",
    hauptName: "Frühlingsgrün",
    akzentName: "Kirschblüte",
    radius: 14,
    hell: { papier: "#F6F8F1", karte: "#FFFFFF", vertieft: "#ECF1E4", linie: "#DCE5D1", seitenleiste: "#173326", seitenleisteAkzent: "#F7A1BE" },
    dunkel: { papier: "#0F1712", karte: "#16221B", vertieft: "#1D2C23", linie: "#29392F", seitenleiste: "#09110C" },
    schrift: { hell: { tinte: "#1B3124", gedaempft: "#56695C" }, dunkel: { tinte: "#EEF7EF", gedaempft: "#A9BCAD" } },
    titelSchrift: "rund",
    deko: "fruehling",
  },
  {
    id: "sommer",
    name: "Sommer",
    text: "Meer, Sand und Wimpelkette",
    hauptfarbe: "#0E6F7C",
    akzentfarbe: "#FFC23D",
    hauptName: "Meerpetrol",
    akzentName: "Sonnengelb",
    radius: 12,
    hell: { papier: "#FBF6EC", karte: "#FFFFFF", vertieft: "#F3EBDA", linie: "#E7DCC6", seitenleiste: "#0B3340", seitenleisteAkzent: "#FFC23D" },
    dunkel: { papier: "#0C1619", karte: "#122126", vertieft: "#182B31", linie: "#22393F", seitenleiste: "#061215" },
    schrift: { hell: { tinte: "#11303A", gedaempft: "#53676D" }, dunkel: { tinte: "#EAF7F8", gedaempft: "#A2BCC1" } },
    deko: "sommer",
  },
  {
    id: "herbst",
    name: "Herbst",
    text: "Rostrot, Gold und fallende Blätter",
    hauptfarbe: "#A3432A",
    akzentfarbe: "#F2A93B",
    hauptName: "Rostrot",
    akzentName: "Herbstgold",
    radius: 10,
    hell: { papier: "#FAF5EE", karte: "#FFFFFF", vertieft: "#F2E9DC", linie: "#E6D8C5", seitenleiste: "#2B1A12", seitenleisteAkzent: "#F2A93B" },
    dunkel: { papier: "#17110D", karte: "#211813", vertieft: "#2B2019", linie: "#3A2C22", seitenleiste: "#0F0906" },
    schrift: { hell: { tinte: "#2E1D14", gedaempft: "#6B5849" }, dunkel: { tinte: "#FBEFE4", gedaempft: "#C6B09F" } },
    titelSchrift: "serif",
    deko: "herbst",
  },
  {
    id: "kontrast",
    name: "Hoher Kontrast",
    text: "Kräftige Schrift, klare Linien, gut für alle Augen",
    hauptfarbe: "#1A1AB8",
    akzentfarbe: "#FFC400",
    hauptName: "Tiefblau",
    akzentName: "Signalgelb",
    radius: 8,
    hell: { papier: "#FFFFFF", karte: "#FFFFFF", vertieft: "#EFEFF4", linie: "#8A8EA6", seitenleiste: "#000000", seitenleisteAkzent: "#FFC400" },
    dunkel: { papier: "#000000", karte: "#0E0E14", vertieft: "#1A1A24", linie: "#6E7290", seitenleiste: "#000000" },
    schrift: { hell: { tinte: "#000000", gedaempft: "#3D4054" }, dunkel: { tinte: "#FFFFFF", gedaempft: "#D3D5E2" } },
    schriftPflicht: true,
    titelSchrift: "jakarta",
    schatten: "flach",
  },
  // --- Neun weitere Designs (Dezember 2026): jedes mit eigenem Charakter aus Farben, Rundung, Schrift, Schatten und Knöpfen ---
  {
    id: "neon",
    name: "Neon-Nacht",
    text: "Leuchtendes Violett und Neongrün, kantig, mit Schreibmaschinen-Schrift",
    hauptfarbe: "#6D28D9",
    akzentfarbe: "#A3E635",
    hauptName: "Neonviolett",
    akzentName: "Neongrün",
    radius: 6,
    hell: { papier: "#F6F3FF", karte: "#FFFFFF", vertieft: "#ECE6FB", linie: "#DAD0F3", seitenleiste: "#150B2E", seitenleisteAkzent: "#A3E635" },
    dunkel: { papier: "#0D0818", karte: "#160F26", vertieft: "#201636", linie: "#30224D", seitenleiste: "#07040F" },
    schrift: { hell: { tinte: "#1E1238", gedaempft: "#5E5478" }, dunkel: { tinte: "#F1EAFF", gedaempft: "#B2A6CC" } },
    titelSchrift: "mono",
    schatten: "kraeftig",
    knoepfe: "flach",
  },
  {
    id: "ozean",
    name: "Ozean",
    text: "Tiefes Blau und Koralle, weich und rund",
    hauptfarbe: "#0B5CAD",
    akzentfarbe: "#FF8F7A",
    hauptName: "Meerblau",
    akzentName: "Koralle",
    radius: 16,
    hell: { papier: "#F1F7FC", karte: "#FFFFFF", vertieft: "#E4EEF7", linie: "#CFDEED", seitenleiste: "#06284A", seitenleisteAkzent: "#FF9C8B" },
    dunkel: { papier: "#071624", karte: "#0D2033", vertieft: "#132B44", linie: "#1E3C5C", seitenleiste: "#040E18" },
    schrift: { hell: { tinte: "#0A2540", gedaempft: "#4F6480" }, dunkel: { tinte: "#E8F3FF", gedaempft: "#9DB4CC" } },
    titelSchrift: "rund",
  },
  {
    id: "wald",
    name: "Wald",
    text: "Tannengrün und Honig, mit einer Schrift wie im Buch",
    hauptfarbe: "#1F6B4A",
    akzentfarbe: "#E9B949",
    hauptName: "Tannengrün",
    akzentName: "Honig",
    radius: 8,
    hell: { papier: "#F4F7F1", karte: "#FFFFFF", vertieft: "#E8EEE2", linie: "#D5DFCC", seitenleiste: "#12301F", seitenleisteAkzent: "#E9B949" },
    dunkel: { papier: "#0C1610", karte: "#13211A", vertieft: "#1A2C22", linie: "#264031", seitenleiste: "#07100B" },
    schrift: { hell: { tinte: "#16291E", gedaempft: "#55685B" }, dunkel: { tinte: "#EAF4EC", gedaempft: "#A3B8A9" } },
    titelSchrift: "serif",
  },
  {
    id: "bonbon",
    name: "Bonbon",
    text: "Himbeere und Himmelblau, ganz rund und fröhlich",
    hauptfarbe: "#C2267E",
    akzentfarbe: "#5CC8F5",
    hauptName: "Himbeere",
    akzentName: "Himmelblau",
    radius: 22,
    hell: { papier: "#FFF4FA", karte: "#FFFFFF", vertieft: "#FBE6F1", linie: "#F3D0E3", seitenleiste: "#4A0F33", seitenleisteAkzent: "#7FD6F8" },
    dunkel: { papier: "#1C0A15", karte: "#28101F", vertieft: "#34162A", linie: "#4A2039", seitenleiste: "#10050C" },
    schrift: { hell: { tinte: "#3A0F28", gedaempft: "#7A5468" }, dunkel: { tinte: "#FFEAF5", gedaempft: "#D0A9BE" } },
    titelSchrift: "rund",
  },
  {
    id: "zeitung",
    name: "Zeitung",
    text: "Schwarz auf Papier mit Senfgelb, eckig und ohne Schatten",
    hauptfarbe: "#1F1F1F",
    akzentfarbe: "#F4C430",
    hauptName: "Druckerschwarz",
    akzentName: "Senfgelb",
    radius: 2,
    hell: { papier: "#F6F2E9", karte: "#FFFDF8", vertieft: "#ECE6D9", linie: "#CFC7B6", seitenleiste: "#1A1A1A", seitenleisteAkzent: "#F4C430" },
    dunkel: { papier: "#121212", karte: "#1B1B1B", vertieft: "#252525", linie: "#3A3A3A", seitenleiste: "#080808" },
    schrift: { hell: { tinte: "#111111", gedaempft: "#55524C" }, dunkel: { tinte: "#F4F0E6", gedaempft: "#B5B0A4" } },
    schriftPflicht: true,
    titelSchrift: "serif",
    schatten: "flach",
    knoepfe: "flach",
  },
  {
    id: "terminal",
    name: "Terminal",
    text: "Grün und Bernstein wie auf alten Computern, im Dunkeln fast schwarz",
    hauptfarbe: "#0B7A3E",
    akzentfarbe: "#FFB000",
    hauptName: "Bildschirmgrün",
    akzentName: "Bernstein",
    radius: 4,
    hell: { papier: "#F3F7F3", karte: "#FFFFFF", vertieft: "#E5EDE6", linie: "#CBD8CD", seitenleiste: "#0A140D", seitenleisteAkzent: "#4ADE80" },
    dunkel: { papier: "#050A06", karte: "#0B140D", vertieft: "#111D14", linie: "#1E3323", seitenleiste: "#020503" },
    schrift: { hell: { tinte: "#0C1F12", gedaempft: "#4E6354" }, dunkel: { tinte: "#C9F7D4", gedaempft: "#7FB08C" } },
    titelSchrift: "mono",
    schatten: "flach",
    knoepfe: "flach",
  },
  {
    id: "abendrot",
    name: "Abendrot",
    text: "Beere und Orange wie ein Sonnenuntergang",
    hauptfarbe: "#9D2C6B",
    akzentfarbe: "#FF9A3C",
    hauptName: "Beere",
    akzentName: "Abendorange",
    radius: 18,
    hell: { papier: "#FFF6EF", karte: "#FFFFFF", vertieft: "#FBE9DC", linie: "#F0D5C2", seitenleiste: "#3B1039", seitenleisteAkzent: "#FF9A3C" },
    dunkel: { papier: "#190B18", karte: "#241124", vertieft: "#301831", linie: "#452445", seitenleiste: "#0E060E" },
    schrift: { hell: { tinte: "#33122E", gedaempft: "#74566F" }, dunkel: { tinte: "#FFEEDD", gedaempft: "#CFAFB4" } },
    titelSchrift: "bricolage",
  },
  {
    id: "lavendel",
    name: "Lavendel",
    text: "Sanftes Lila und Minze, sehr rund",
    hauptfarbe: "#5B4FC4",
    akzentfarbe: "#5EDBB8",
    hauptName: "Lavendel",
    akzentName: "Minze",
    radius: 20,
    hell: { papier: "#F6F5FD", karte: "#FFFFFF", vertieft: "#ECEAF9", linie: "#DAD6F1", seitenleiste: "#2A2456", seitenleisteAkzent: "#5EDBB8" },
    dunkel: { papier: "#100E1F", karte: "#19162D", vertieft: "#221E3B", linie: "#322D54", seitenleiste: "#090814" },
    schrift: { hell: { tinte: "#221E45", gedaempft: "#615D80" }, dunkel: { tinte: "#EFEDFF", gedaempft: "#ABA7C9" } },
    titelSchrift: "jakarta",
  },
  {
    id: "kaffee",
    name: "Kaffee",
    text: "Espresso und Karamell, warm und ruhig",
    hauptfarbe: "#6B4226",
    akzentfarbe: "#E9A84C",
    hauptName: "Espresso",
    akzentName: "Karamell",
    radius: 12,
    hell: { papier: "#FAF5EE", karte: "#FFFFFF", vertieft: "#F0E7DA", linie: "#E0D2BF", seitenleiste: "#2E1C10", seitenleisteAkzent: "#E9A84C" },
    dunkel: { papier: "#150E09", karte: "#1F1610", vertieft: "#2A1E16", linie: "#3F2E22", seitenleiste: "#0B0705" },
    schrift: { hell: { tinte: "#2B1B10", gedaempft: "#6E5B4B" }, dunkel: { tinte: "#F7ECDD", gedaempft: "#C2AD97" } },
    titelSchrift: "serif",
  },
]

export function vorlageVon(id: VorlageId | undefined) {
  return vorlagen.find((v) => v.id === id)
}

/** Eine Vorlage als Erscheinungsbild. Die Schriftfarbe kommt nur mit, wenn die Schule das will (oder sie zur Vorlage gehört). */
export function vorlageAnwenden(v: Vorlage, mitSchrift: boolean, basis: AussehenBasis): Aussehen {
  if (v.id === "standard") return { ...basis }
  const schrift = mitSchrift || !!v.schriftPflicht
  return aufraeumen(
    {
      hauptfarbe: v.hauptfarbe,
      akzentfarbe: v.akzentfarbe,
      radius: v.radius,
      experte: {
        vorlage: v.id,
        hell: { ...v.hell, ...(schrift ? v.schrift?.hell : {}) },
        dunkel: { ...v.dunkel, ...(schrift ? v.schrift?.dunkel : {}) },
        titelSchrift: v.titelSchrift,
        schatten: v.schatten,
        knoepfe: v.knoepfe,
        deko: v.deko,
      },
    },
    basis
  )
}

/** Entspricht das Aussehen genau einer Vorlage? „schrift“ sagt, ob deren Schriftfarbe dabei ist. */
export function passendeVorlage(a: Aussehen, basis: AussehenBasis): { id: VorlageId; schrift: boolean } | null {
  for (const v of vorlagen) {
    // Erst mit Schriftfarbe prüfen: Gehört sie fest zur Vorlage, sind beide Fassungen gleich, und dann ist sie dabei
    if (v.schrift && gleichesAussehen(a, vorlageAnwenden(v, true, basis), basis)) return { id: v.id, schrift: true }
    if (gleichesAussehen(a, vorlageAnwenden(v, false, basis), basis)) return { id: v.id, schrift: false }
  }
  return null
}

/**
 * Gilt gerade die Schriftfarbe einer Vorlage? null = keine Vorlage mit Schriftfarbe aktiv (dann entscheidet der Wunsch
 * der Schule für die nächste Vorlage). Auch bei einer angepassten Vorlage zählt, ob ihre Schrift noch drin ist.
 */
export function vorlagenSchriftAktiv(a: Aussehen, basis: AussehenBasis): boolean | null {
  const passend = passendeVorlage(a, basis)
  const v = vorlageVon(passend?.id ?? a.experte?.vorlage)
  if (!v?.schrift) return null
  if (passend) return passend.schrift
  return gleich(a.experte?.hell?.tinte, v.schrift.hell.tinte)
}

/**
 * Schriftfarbe der Vorlage nachträglich dazu oder weg (der Rest bleibt, wie er ist). Weg kommt nur, was genau der
 * Schrift der Vorlage entspricht: Eine selbst gewählte Schriftfarbe aus „Farben im Detail“ bleibt.
 */
export function vorlagenSchrift(a: Aussehen, v: Vorlage, an: boolean, basis: AussehenBasis): Aussehen {
  const x = a.experte ?? {}
  const umstellen = (f: Farben | undefined, schrift: Farben | undefined): Farben => {
    const rest = { ...f }
    for (const rolle of ["tinte", "gedaempft"] as const) {
      const wert = schrift?.[rolle]
      if (an && wert) rest[rolle] = wert
      else if (!an && gleich(rest[rolle], wert)) delete rest[rolle]
    }
    return rest
  }
  return aufraeumen({ ...a, experte: { ...x, hell: umstellen(x.hell, v.schrift?.hell), dunkel: umstellen(x.dunkel, v.schrift?.dunkel) } }, basis)
}

/** Die Vorlage, aus der eine Farbe stammt (für Namen wie „Nachtlila“ statt „Eigene Farbe“) */
export function vorlagenFarbe(wert: string, art: "haupt" | "akzent"): { vorlage: Vorlage; name: string } | null {
  const v = vorlagen.find((q) => q.id !== "standard" && gleich(art === "haupt" ? q.hauptfarbe : q.akzentfarbe, wert))
  return v ? { vorlage: v, name: art === "haupt" ? v.hauptName : v.akzentName } : null
}

// ---------------------------------------------------------------------------
// Export und Import als Datei
// ---------------------------------------------------------------------------

export const DESIGN_FORMAT = "nachhilfe-design"

export function designAlsText(a: Aussehen, basis: AussehenBasis) {
  return JSON.stringify({ format: DESIGN_FORMAT, version: 1, aussehen: aufraeumen(a, basis) }, null, 2)
}

export type ImportErgebnis = { ok: true; aussehen: Aussehen; hinweise: string[] } | { ok: false; fehler: string[] }

const bekannteAussen = ["format", "version", "name", "aussehen"]
const bekannteAussehen = ["hauptfarbe", "akzentfarbe", "radius", "experte"]
const bekannteExperte = ["vorlage", "hell", "dunkel", "titelSchrift", "schatten", "knoepfe", "deko"]

/** Namen der Auswahlwerte, wie sie in der Oberfläche heißen (für Meldungen beim Import) */
export const dekoNamen: Record<DekoArt, string> = { keine: "Keine", zweige: "CHS-Zweige", halloween: "Halloween", winter: "Winter", fruehling: "Frühling", sommer: "Sommer", herbst: "Herbst" }
const schattenNamen: Record<SchattenArt, string> = { weich: "Weich", flach: "Flach", kraeftig: "Kräftig" }
const knopfNamen: Record<KnopfArt, string> = { "3d": "3D mit Kante", flach: "Flach" }

const hat = (o: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(o, k)

/** Ein Wert aus der Datei für eine Meldung: kurz und sicher, auch bei Objekten oder präparierten Werten */
function zeige(wert: unknown, laenge = 24): string {
  let t: string
  if (typeof wert === "string") t = wert
  else if (typeof wert === "number" || typeof wert === "boolean" || wert === null) t = String(wert)
  else {
    try {
      t = JSON.stringify(wert) ?? typeof wert
    } catch {
      t = typeof wert
    }
  }
  return t.length > laenge ? `${t.slice(0, laenge)} …` : t
}

/**
 * Liest ein exportiertes Design. Unbekannte Angaben werden übersprungen (mit Hinweis), ungültige Werte lehnen das
 * Ganze ab, damit nie ein halbes Design entsteht. Fehlende Grundwerte kommen vom Standard.
 * Wirft nie: Auch eine fremde oder präparierte Datei ergibt nur eine Meldung.
 */
export function designLesen(text: string, basis: AussehenBasis): ImportErgebnis {
  if (text.length > 20000) return { ok: false, fehler: ["Die Datei ist zu groß für ein Design (höchstens 20 000 Zeichen)."] }
  let roh: unknown
  try {
    roh = JSON.parse(text)
  } catch {
    return { ok: false, fehler: ["Das ist keine Design-Datei: Der Text lässt sich nicht lesen (kein gültiges JSON)."] }
  }
  if (!roh || typeof roh !== "object" || Array.isArray(roh)) return { ok: false, fehler: ["Das ist keine Design-Datei: Es fehlt der Inhalt."] }
  const aussen = roh as Record<string, unknown>
  const fehler: string[] = []
  const unbekannt: string[] = []
  const hinweise: string[] = []

  let quelle: Record<string, unknown> = aussen
  if (hat(aussen, "aussehen") || hat(aussen, "format")) {
    if (aussen.format !== undefined && aussen.format !== DESIGN_FORMAT) return { ok: false, fehler: [`Unbekanntes Format „${zeige(aussen.format, 40)}“. Erwartet wird „${DESIGN_FORMAT}“.`] }
    // Version 1 auch als Text („1“) annehmen, das passiert beim Bearbeiten von Hand leicht
    if (aussen.version !== undefined && aussen.version !== 1 && aussen.version !== "1") return { ok: false, fehler: [`Diese Datei hat die Version „${zeige(aussen.version, 12)}“. Der Prototyp kennt nur Version 1.`] }
    for (const k of Object.keys(aussen)) if (!bekannteAussen.includes(k)) unbekannt.push(k)
    if (!aussen.aussehen || typeof aussen.aussehen !== "object" || Array.isArray(aussen.aussehen)) return { ok: false, fehler: ["In der Datei fehlt der Teil „aussehen“."] }
    quelle = aussen.aussehen as Record<string, unknown>
  } else if (!bekannteAussehen.some((k) => hat(aussen, k))) {
    // Eine andere JSON-Datei (z. B. package.json) ist kein Design: nicht als „Standard“ einlesen
    return { ok: false, fehler: ["Das ist keine Design-Datei: Es fehlen Angaben wie „format“, „hauptfarbe“ oder „experte“."] }
  }
  for (const k of Object.keys(quelle)) if (!bekannteAussehen.includes(k)) unbekannt.push(k)

  const farbe = (wert: unknown, name: string, ersatz: string) => {
    if (wert === undefined) {
      hinweise.push(`${name} fehlte, der Standard wird verwendet.`)
      return ersatz
    }
    const n = typeof wert === "string" ? normHex(wert) : null
    if (!n) fehler.push(`${name}: „${zeige(wert)}“ ist keine Farbe im Format #RRGGBB.`)
    return n ?? ersatz
  }
  const hauptfarbe = farbe(quelle.hauptfarbe, "Hauptfarbe", basis.hauptfarbe)
  const akzentfarbe = farbe(quelle.akzentfarbe, "Akzentfarbe", basis.akzentfarbe)
  let radius = basis.radius
  if (quelle.radius === undefined) hinweise.push("Rundung fehlte, der Standard wird verwendet.")
  else if (typeof quelle.radius !== "number" || !Number.isFinite(quelle.radius) || quelle.radius < 4 || quelle.radius > 20) fehler.push(`Rundung: „${zeige(quelle.radius, 12)}“ muss eine Zahl von 4 bis 20 sein.`)
  else radius = Math.round(quelle.radius)

  let experte: AussehenExperte | undefined
  if (quelle.experte !== undefined) {
    if (!quelle.experte || typeof quelle.experte !== "object" || Array.isArray(quelle.experte)) fehler.push("Experten-Einstellungen: unerwarteter Inhalt.")
    else {
      const x = quelle.experte as Record<string, unknown>
      experte = {}
      for (const k of Object.keys(x)) if (!bekannteExperte.includes(k)) unbekannt.push(`experte.${k}`)
      for (const modus of ["hell", "dunkel"] as const) {
        const f = x[modus]
        if (f === undefined) continue
        if (!f || typeof f !== "object" || Array.isArray(f)) {
          fehler.push(`Farben (${modus}): unerwarteter Inhalt.`)
          continue
        }
        const aus: Farben = {}
        for (const [rolle, wert] of Object.entries(f as Record<string, unknown>)) {
          if (!(farbRollen as readonly string[]).includes(rolle)) {
            unbekannt.push(`${modus}.${rolle}`)
            continue
          }
          const n = typeof wert === "string" ? normHex(wert) : null
          if (!n) fehler.push(`${farbRollenName[rolle as FarbRolle]} (${modus}): „${zeige(wert)}“ ist keine Farbe im Format #RRGGBB.`)
          else aus[rolle as FarbRolle] = n
        }
        experte[modus] = aus
      }
      // Meldungen mit den Namen aus der Oberfläche; weicht die Schreibweise in der Datei ab, steht sie dahinter
      const auswahl = <T extends string>(schluessel: string, liste: readonly T[], name: string, namen: Record<T, string>) => {
        const w = x[schluessel]
        if (w === undefined) return undefined
        const gefunden = vonListe(liste, w)
        if (!gefunden) {
          const moeglich = liste.map((k) => (namen[k].toLowerCase() === k ? namen[k] : `${namen[k]} („${k}“)`)).join(", ")
          fehler.push(`${name}: „${zeige(w)}“ gibt es nicht. Möglich: ${moeglich}.`)
        }
        return gefunden
      }
      const schriftNamen = Object.fromEntries(titelSchriften.map((s) => [s, titelSchriftInfo[s].name])) as Record<TitelSchrift, string>
      experte.titelSchrift = auswahl("titelSchrift", titelSchriften, "Überschriften-Schrift", schriftNamen)
      experte.schatten = auswahl("schatten", schattenArten, "Schatten", schattenNamen)
      experte.knoepfe = auswahl("knoepfe", knopfArten, "Knöpfe", knopfNamen)
      experte.deko = auswahl("deko", dekoArten, "Dekoration", dekoNamen)
      // Eine unbekannte Vorlage ist nur ein Name: überspringen statt ablehnen
      if (x.vorlage !== undefined) {
        const v = vonListe(vorlagenIds, x.vorlage)
        if (v) experte.vorlage = v
        else unbekannt.push(`Vorlage „${zeige(x.vorlage)}“`)
      }
    }
  }

  if (fehler.length) return { ok: false, fehler }
  if (unbekannt.length) hinweise.push(`Übersprungen, weil der Prototyp sie nicht kennt: ${unbekannt.slice(0, 6).join(", ")}${unbekannt.length > 6 ? ` und ${unbekannt.length - 6} weitere` : ""}.`)
  return { ok: true, aussehen: aufraeumen({ hauptfarbe, akzentfarbe, radius, experte }, basis), hinweise }
}

/** Namen der Farbrollen für Oberfläche und Meldungen */
export const farbRollenName: Record<FarbRolle, string> = {
  tinte: "Schrift",
  gedaempft: "Gedämpfte Schrift",
  papier: "Hintergrund",
  karte: "Karten",
  vertieft: "Vertiefte Flächen",
  linie: "Linien",
  seitenleiste: "Seitenleiste",
  seitenleisteAkzent: "Markierung in der Seitenleiste",
}
