// QR-Codes: Muster berechnen, Designs, als SVG zeichnen, Lesbarkeit prüfen.
//
// Das Muster kommt aus der Bibliothek qrcode-generator (läuft im Browser). Gezeichnet wird hier selbst, als SVG:
// verschiedene Formen der Punkte (Quadrat, rund, flüssig, Linien …), eigene Formen für die drei „Augen“ in den Ecken,
// Farbverlauf, Rahmen mit Text und ein Zeichen in der Mitte (dann mit der höchsten Fehlerkorrektur, damit der Code trotz
// verdeckter Mitte lesbar bleibt).
//
// Die Designs (über 200) entstehen aus Farbpaletten mal Formen. Ein paar sind von Hand gemacht und stehen oben
// („Top 5“). Alle Paletten sind so gewählt, dass die Punkte deutlich dunkler sind als der Grund: Helle Punkte auf
// dunklem Grund lesen viele Handys (und der Probe-Scan) nicht, die gibt es darum nur über „Anpassen“, mit Warnung.

import qrcode from "qrcode-generator"

import { kontrast } from "@/lib/design-vorlagen"
import type { QrAnpassung } from "@/lib/modell"

// ---------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------

export const modulFormen = ["quadrat", "abgerundet", "rund", "punkt", "raute", "fluessig", "vertikal", "horizontal"] as const
export type ModulForm = (typeof modulFormen)[number]
export const augenFormen = ["quadrat", "abgerundet", "rund", "blatt", "punkt"] as const
export type AugenForm = (typeof augenFormen)[number]
export const logos = ["keins", "chs", "signet", "herz"] as const
export type Logo = (typeof logos)[number]
export const rahmenArten = ["keiner", "unten", "rund", "etikett"] as const
export type Rahmen = (typeof rahmenArten)[number]
export const kategorien = ["CHS", "Klar", "Pastell", "Verlauf", "Saison"] as const
export type Kategorie = (typeof kategorien)[number]

export type QrDesign = {
  id: string
  name: string
  kategorie: Kategorie
  vorne: string
  /** Zweite Farbe: Dann laufen die Punkte als Verlauf von `vorne` nach `vorne2` */
  vorne2?: string
  hinten: string
  /** Farbe der drei Augen: eine für alle oder je Auge (oben links, oben rechts, unten links) */
  auge: string | [string, string, string]
  form: ModulForm
  augenForm: AugenForm
  logo: Logo
  rahmen: Rahmen
  rahmenText: string
  /** Für die Reihenfolge im Marktplatz (höher = weiter vorne) */
  beliebt: number
}

export const formName: Record<ModulForm, string> = {
  quadrat: "Quadrate",
  abgerundet: "Abgerundet",
  rund: "Rund",
  punkt: "Punkte",
  raute: "Rauten",
  fluessig: "Flüssig",
  vertikal: "Senkrechte Linien",
  horizontal: "Waagrechte Linien",
}
export const augenName: Record<AugenForm, string> = { quadrat: "Eckig", abgerundet: "Abgerundet", rund: "Rund", blatt: "Blatt", punkt: "Punkt" }
export const logoName: Record<Logo, string> = { keins: "Kein Zeichen", chs: "CHS-Logo", signet: "Nachhilfe-Zeichen", herz: "Herz" }
export const rahmenName: Record<Rahmen, string> = { keiner: "Kein Rahmen", unten: "Rahmen mit Text unten", rund: "Runder Rahmen mit Text", etikett: "Etikett oben" }

// ---------------------------------------------------------------------------
// Muster
// ---------------------------------------------------------------------------

export type Muster = { n: number; dunkel: (r: number, c: number) => boolean }

const musterCache = new Map<string, Muster>()

/** Das Punkt-Muster für einen Text. Mit Zeichen in der Mitte immer Fehlerkorrektur H (30 %), sonst Q. */
export function muster(text: string, mitLogo: boolean): Muster {
  const schluessel = `${mitLogo ? "H" : "Q"}|${text}`
  const da = musterCache.get(schluessel)
  if (da) return da
  const q = qrcode(0, mitLogo ? "H" : "Q")
  q.addData(unescape(encodeURIComponent(text || " ")), "Byte")
  q.make()
  const n = q.getModuleCount()
  const feld: boolean[] = []
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) feld.push(q.isDark(r, c))
  const m = { n, dunkel: (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && feld[r * n + c] }
  if (musterCache.size > 20) musterCache.clear()
  musterCache.set(schluessel, m)
  return m
}

const inAuge = (r: number, c: number, n: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7)

// ---------------------------------------------------------------------------
// Design + eigene Anpassung
// ---------------------------------------------------------------------------

const vonListe = <T extends string>(liste: readonly T[], w: unknown): T | undefined => (liste as readonly unknown[]).includes(w) ? (w as T) : undefined
const farbe = (w: unknown) => (typeof w === "string" && /^#[0-9a-f]{6}$/i.test(w) ? w : undefined)

/** Das Design mit den eigenen Anpassungen darüber (nur gültige Werte zählen) */
export function anwenden(d: QrDesign, a: QrAnpassung | undefined): QrDesign {
  if (!a) return d
  const verlauf = a.verlauf === "" ? undefined : (farbe(a.verlauf) ?? d.vorne2)
  return {
    ...d,
    vorne: farbe(a.vorne) ?? d.vorne,
    vorne2: verlauf,
    hinten: a.hinten === "transparent" ? "transparent" : (farbe(a.hinten) ?? d.hinten),
    auge: farbe(a.auge) ?? d.auge,
    form: vonListe(modulFormen, a.form) ?? d.form,
    augenForm: vonListe(augenFormen, a.augenForm) ?? d.augenForm,
    logo: vonListe(logos, a.logo) ?? d.logo,
    rahmen: vonListe(rahmenArten, a.rahmen) ?? d.rahmen,
    rahmenText: typeof a.rahmenText === "string" ? a.rahmenText.slice(0, 28) : d.rahmenText,
  }
}

// ---------------------------------------------------------------------------
// Zeichnen (SVG)
// ---------------------------------------------------------------------------

const RAND = 3
const zahl = (v: number) => (Math.round(v * 1000) / 1000).toString()
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

function augeFarbe(a: QrDesign["auge"], i: number) {
  return Array.isArray(a) ? a[i] : a
}

/** Ein Auge (7 × 7 außen, 3 × 3 innen) an Position x, y */
function auge(x: number, y: number, form: AugenForm, f: string, ecke: number) {
  const p: string[] = []
  const ring = (() => {
    switch (form) {
      case "rund":
        return `<path fill-rule="evenodd" d="M${x + 3.5} ${y}a3.5 3.5 0 1 1 0 7a3.5 3.5 0 1 1 0-7zM${x + 3.5} ${y + 1}a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z"/>`
      case "abgerundet":
        return `<path fill-rule="evenodd" d="${rundRechteck(x, y, 7, 7, [2, 2, 2, 2])}${rundRechteck(x + 1, y + 1, 5, 5, [1.2, 1.2, 1.2, 1.2])}"/>`
      case "blatt": {
        // Blatt: die äußere Ecke und die gegenüberliegende stark gerundet (dreht mit der Ecke)
        const r = ecke === 0 ? [3, 0.4, 3, 0.4] : ecke === 1 ? [0.4, 3, 0.4, 3] : [0.4, 3, 0.4, 3]
        const ri = r.map((v) => Math.max(0.2, v - 1))
        return `<path fill-rule="evenodd" d="${rundRechteck(x, y, 7, 7, r)}${rundRechteck(x + 1, y + 1, 5, 5, ri)}"/>`
      }
      default:
        return `<path fill-rule="evenodd" d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z"/>`
    }
  })()
  p.push(ring)
  switch (form) {
    case "rund":
    case "punkt":
      p.push(`<circle cx="${x + 3.5}" cy="${y + 3.5}" r="${form === "punkt" ? 1.35 : 1.5}"/>`)
      break
    case "abgerundet":
      p.push(`<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9"/>`)
      break
    case "blatt": {
      const r = ecke === 0 ? [1.4, 0.2, 1.4, 0.2] : [0.2, 1.4, 0.2, 1.4]
      p.push(`<path d="${rundRechteck(x + 2, y + 2, 3, 3, r)}"/>`)
      break
    }
    default:
      p.push(`<rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`)
  }
  return `<g fill="${f}">${p.join("")}</g>`
}

/** Pfad eines Rechtecks mit eigener Rundung je Ecke: [oben links, oben rechts, unten rechts, unten links] */
function rundRechteck(x: number, y: number, b: number, h: number, r: number[]) {
  const [a, bb, c, d] = r.map((v) => Math.min(v, b / 2, h / 2))
  return (
    `M${zahl(x + a)} ${zahl(y)}H${zahl(x + b - bb)}` +
    (bb ? `A${zahl(bb)} ${zahl(bb)} 0 0 1 ${zahl(x + b)} ${zahl(y + bb)}` : "") +
    `V${zahl(y + h - c)}` +
    (c ? `A${zahl(c)} ${zahl(c)} 0 0 1 ${zahl(x + b - c)} ${zahl(y + h)}` : "") +
    `H${zahl(x + d)}` +
    (d ? `A${zahl(d)} ${zahl(d)} 0 0 1 ${zahl(x)} ${zahl(y + h - d)}` : "") +
    `V${zahl(y + a)}` +
    (a ? `A${zahl(a)} ${zahl(a)} 0 0 1 ${zahl(x + a)} ${zahl(y)}` : "") +
    "Z"
  )
}

/** Die Punkte (ohne Augen) als SVG-Pfad bzw. Formen */
function punkte(m: Muster, form: ModulForm, frei: (r: number, c: number) => boolean, ox: number, oy: number) {
  const { n, dunkel } = m
  const an = (r: number, c: number) => dunkel(r, c) && !inAuge(r, c, n) && !frei(r, c)
  const teile: string[] = []
  if (form === "vertikal" || form === "horizontal") {
    const senk = form === "vertikal"
    for (let a = 0; a < n; a++) {
      let start = -1
      for (let b = 0; b <= n; b++) {
        const r = senk ? b : a
        const c = senk ? a : b
        const ist = b < n && an(r, c)
        if (ist && start < 0) start = b
        if (!ist && start >= 0) {
          const laenge = b - start
          if (senk) teiler(teile, ox + a + 0.12, oy + start + 0.04, 0.76, laenge - 0.08)
          else teiler(teile, ox + start + 0.04, oy + a + 0.12, laenge - 0.08, 0.76)
          start = -1
        }
      }
    }
    return `<path d="${teile.join("")}"/>`
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!an(r, c)) continue
      const x = ox + c
      const y = oy + r
      switch (form) {
        case "rund":
          teile.push(`M${zahl(x + 0.5)} ${zahl(y + 0.04)}a0.46 0.46 0 1 1 0 0.92a0.46 0.46 0 1 1 0-0.92z`)
          break
        case "punkt":
          // 84 % Durchmesser: Kleinere Punkte las der Probe-Scan nicht mehr sicher
          teile.push(`M${zahl(x + 0.5)} ${zahl(y + 0.08)}a0.42 0.42 0 1 1 0 0.84a0.42 0.42 0 1 1 0-0.84z`)
          break
        case "abgerundet":
          teile.push(rundRechteck(x + 0.05, y + 0.05, 0.9, 0.9, [0.28, 0.28, 0.28, 0.28]))
          break
        case "raute":
          // Etwas über das Feld hinaus (Rauten berühren sich an den Spitzen): Mit genau einem Feld füllten sie nur die
          // Hälfte der Fläche, und der Probe-Scan las den Code nicht
          teile.push(`M${zahl(x + 0.5)} ${zahl(y - 0.16)}L${zahl(x + 1.16)} ${zahl(y + 0.5)}L${zahl(x + 0.5)} ${zahl(y + 1.16)}L${zahl(x - 0.16)} ${zahl(y + 0.5)}Z`)
          break
        case "fluessig": {
          // Ecken nur runden, wo beide Nachbarn an dieser Ecke fehlen: Zusammenhängende Punkte fließen ineinander
          const o = an(r - 1, c)
          const u = an(r + 1, c)
          const l = an(r, c - 1)
          const re = an(r, c + 1)
          const k = 0.5
          teile.push(rundRechteck(x, y, 1.002, 1.002, [!o && !l ? k : 0, !o && !re ? k : 0, !u && !re ? k : 0, !u && !l ? k : 0]))
          break
        }
        default:
          teile.push(`M${x} ${y}h1.02v1.02h-1.02z`)
      }
    }
  }
  return `<path d="${teile.join("")}"/>`
}

function teiler(teile: string[], x: number, y: number, b: number, h: number) {
  const r = Math.min(b, h) / 2
  teile.push(rundRechteck(x, y, b, h, [r, r, r, r]))
}

/** Zeichen in der Mitte (in einem Feld der Größe `g`, Mitte bei cx, cy) */
function logoSvg(logo: Logo, cx: number, cy: number, g: number, hinten: string, akzent: string) {
  const grund = hinten === "transparent" ? "#ffffff" : hinten
  const feld = `<rect x="${zahl(cx - g / 2)}" y="${zahl(cy - g / 2)}" width="${zahl(g)}" height="${zahl(g)}" rx="${zahl(g * 0.22)}" fill="${grund}"/>`
  const s = g * 0.78
  switch (logo) {
    case "chs": {
      // Das Logo der CHS: vier Quadrate als ein Block, gemeinsam gedreht (Rot oben, Orange links, Türkis rechts,
      // Dunkelblau unten), darunter der Schriftzug „CHS“ in Grau. Nachgezeichnet nach dem Logo auf chs-villach.at.
      const q = s * 0.2
      const luecke = s * 0.028
      const mx = cx
      const my = cy - s * 0.15
      const v = (q + luecke) / 2
      const feldchen = (dx: number, dy: number, f: string) => `<rect x="${zahl(mx + dx * v - q / 2)}" y="${zahl(my + dy * v - q / 2)}" width="${zahl(q)}" height="${zahl(q)}" rx="${zahl(q * 0.05)}" fill="${f}"/>`
      const zeichen = `<g transform="rotate(52 ${zahl(mx)} ${zahl(my)})">${feldchen(-1, -1, "#e74131")}${feldchen(1, -1, "#008c9d")}${feldchen(1, 1, "#32435d")}${feldchen(-1, 1, "#f59d15")}</g>`
      // Schriftzug aus Linien (eckig mit runden Ecken, wie im Logo), damit er ohne Schriftdatei überall gleich aussieht
      const h = s * 0.19
      const w = s * 0.17
      const ab = s * 0.055
      const r = w * 0.22
      const x0 = cx - (3 * w + 2 * ab) / 2
      const y0 = cy + s * 0.25
      const p = (x: number, y: number) => `${zahl(x)} ${zahl(y)}`
      const c = `M${p(x0 + w, y0)} H${zahl(x0 + r)} Q${p(x0, y0)} ${p(x0, y0 + r)} V${zahl(y0 + h - r)} Q${p(x0, y0 + h)} ${p(x0 + r, y0 + h)} H${zahl(x0 + w)}`
      const xh = x0 + w + ab
      const hh = `M${p(xh, y0)} V${zahl(y0 + h)} M${p(xh + w, y0)} V${zahl(y0 + h)} M${p(xh, y0 + h / 2)} H${zahl(xh + w)}`
      const xs = xh + w + ab
      const ss = `M${p(xs + w, y0)} H${zahl(xs + r)} Q${p(xs, y0)} ${p(xs, y0 + r)} V${zahl(y0 + h / 2 - r)} Q${p(xs, y0 + h / 2)} ${p(xs + r, y0 + h / 2)} H${zahl(xs + w - r)} Q${p(xs + w, y0 + h / 2)} ${p(xs + w, y0 + h / 2 + r)} V${zahl(y0 + h - r)} Q${p(xs + w, y0 + h)} ${p(xs + w - r, y0 + h)} H${zahl(xs)}`
      const schrift = `<path d="${c} ${hh} ${ss}" fill="none" stroke="#4d4d4d" stroke-width="${zahl(s * 0.04)}" stroke-linecap="square" stroke-linejoin="round"/>`
      return feld + zeichen + schrift
    }
    case "signet": {
      // Zwei Sprechblasen wie im Zeichen der App (components/app-logo.tsx, Raster 100 × 100): eine fragt, eine antwortet
      return (
        feld +
        `<g transform="translate(${zahl(cx - s / 2)} ${zahl(cy - s / 2)}) scale(${zahl(s / 100)})">` +
        `<rect width="100" height="100" rx="24" fill="${akzent}"/>` +
        `<path d="M20 20h44a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64h-6A10 10 0 0 1 10 54V30a10 10 0 0 1 10-10Z" fill="#fff"/>` +
        `<path d="M46 40h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-4v11L64 80H46a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10Z" fill="#f59b15"/>` +
        `<path d="M19.5 34a7.5 7.5 0 1 1 11 6.6c-2.4 1.3-3.5 2.6-3.5 5.4" fill="none" stroke="${akzent}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<circle cx="27" cy="54.5" r="3.5" fill="${akzent}"/>` +
        `<path d="M64 49v13" fill="none" stroke="#22303f" stroke-width="6.4" stroke-linecap="round"/><circle cx="64" cy="71.5" r="3.7" fill="#22303f"/>` +
        `</g>`
      )
    }
    case "herz":
      return (
        feld +
        `<path transform="translate(${zahl(cx - s / 2)} ${zahl(cy - s / 2)}) scale(${zahl(s / 24)})" fill="#e74131" d="M12 21s-7.5-4.6-9.6-9.3C.8 8.1 3 4 7 4c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 4 0 6.2 4.1 4.6 7.7C19.5 16.4 12 21 12 21z"/>`
      )
    default:
      return ""
  }
}

export type SvgOptionen = { groesse?: number; titel?: string }

/** Der fertige QR-Code als SVG-Text */
export function qrSvg(text: string, d: QrDesign, opt: SvgOptionen = {}): string {
  const mitLogo = d.logo !== "keins"
  const m = muster(text, mitLogo)
  const { n } = m
  const logoG = mitLogo ? Math.max(5, Math.round(n * 0.22) | 1) : 0
  const mitte = (n - 1) / 2
  const frei = (r: number, c: number) => mitLogo && Math.abs(r - mitte) <= logoG / 2 && Math.abs(c - mitte) <= logoG / 2

  const rahmen = d.rahmen !== "keiner"
  const rahmenFarbe = augeFarbe(d.auge, 0)
  const pad = rahmen ? 1.6 : 0
  const textHoehe = d.rahmen === "unten" || d.rahmen === "etikett" ? 5.4 : d.rahmen === "rund" ? 4.6 : 0
  const innenB = n + RAND * 2
  const gesamtB = innenB + pad * 2
  const gesamtH = innenB + pad * 2 + textHoehe
  const ox = pad + RAND
  const oy = pad + RAND + (d.rahmen === "etikett" ? textHoehe : 0)

  const teile: string[] = []
  const defs: string[] = []
  let fuellung = d.vorne
  if (d.vorne2) {
    defs.push(`<linearGradient id="v" gradientUnits="userSpaceOnUse" x1="${ox}" y1="${oy}" x2="${ox + n}" y2="${oy + n}"><stop offset="0" stop-color="${d.vorne}"/><stop offset="1" stop-color="${d.vorne2}"/></linearGradient>`)
    fuellung = "url(#v)"
  }

  // Grund und Rahmen
  if (rahmen) {
    const radius = d.rahmen === "rund" ? 4 : 2.2
    teile.push(`<rect x="0" y="0" width="${zahl(gesamtB)}" height="${zahl(gesamtH)}" rx="${radius}" fill="${rahmenFarbe}"/>`)
    teile.push(`<rect x="${pad}" y="${zahl(pad + (d.rahmen === "etikett" ? textHoehe : 0))}" width="${zahl(innenB)}" height="${zahl(innenB)}" rx="${zahl(radius * 0.6)}" fill="${d.hinten === "transparent" ? "#ffffff" : d.hinten}"/>`)
    const ty = d.rahmen === "etikett" ? textHoehe / 2 + 0.6 : innenB + pad + textHoehe / 2 + 0.6
    teile.push(
      `<text x="${zahl(gesamtB / 2)}" y="${zahl(ty)}" text-anchor="middle" dominant-baseline="middle" font-family="'Open Sans', Arial, Helvetica, sans-serif" font-weight="800" font-size="${zahl(Math.min(3.1, (gesamtB * 1.55) / Math.max(8, d.rahmenText.length)))}" fill="#ffffff" letter-spacing="0.06">${esc(d.rahmenText)}</text>`
    )
  } else if (d.hinten !== "transparent") {
    teile.push(`<rect width="${zahl(gesamtB)}" height="${zahl(gesamtH)}" fill="${d.hinten}"/>`)
  }

  teile.push(`<g fill="${fuellung}">${punkte(m, d.form, frei, ox, oy)}</g>`)
  teile.push(auge(ox, oy, d.augenForm, augeFarbe(d.auge, 0), 0))
  teile.push(auge(ox + n - 7, oy, d.augenForm, augeFarbe(d.auge, 1), 1))
  teile.push(auge(ox, oy + n - 7, d.augenForm, augeFarbe(d.auge, 2), 2))
  if (mitLogo) teile.push(logoSvg(d.logo, ox + mitte + 0.5, oy + mitte + 0.5, logoG, d.hinten, d.vorne))

  const groesse = opt.groesse
  const breite = groesse ? ` width="${groesse}" height="${Math.round((groesse * gesamtH) / gesamtB)}"` : ""
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${zahl(gesamtB)} ${zahl(gesamtH)}"${breite} shape-rendering="geometricPrecision">` +
    (opt.titel ? `<title>${esc(opt.titel)}</title>` : "") +
    (defs.length ? `<defs>${defs.join("")}</defs>` : "") +
    teile.join("") +
    `</svg>`
  )
}

export const svgAdresse = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

// ---------------------------------------------------------------------------
// Lesbarkeit
// ---------------------------------------------------------------------------

export type Lesbarkeit = { stufe: "gut" | "achtung" | "schlecht"; text: string }

/** Wie gut lässt sich der Code lesen? (Kontrast Punkte/Grund; helle Punkte auf dunklem Grund mögen nicht alle Handys) */
export function lesbarkeit(d: QrDesign): Lesbarkeit {
  const grund = d.hinten === "transparent" ? "#ffffff" : d.hinten
  const farben = [d.vorne, ...(d.vorne2 ? [d.vorne2] : []), ...(Array.isArray(d.auge) ? d.auge : [d.auge])]
  const schwaechste = Math.min(...farben.map((f) => kontrast(f, grund)))
  const hellAufDunkel = kontrast(d.vorne, "#000000") > kontrast(grund, "#000000")
  if (schwaechste < 2.2) return { stufe: "schlecht", text: "Zu wenig Unterschied zwischen Punkten und Grund. Viele Handys lesen das nicht." }
  if (hellAufDunkel) return { stufe: "achtung", text: "Helle Punkte auf dunklem Grund: Neuere Handys schaffen das, ältere oft nicht." }
  if (schwaechste < 4) return { stufe: "achtung", text: "Etwas wenig Kontrast. Zum Drucken lieber dunklere Punkte wählen." }
  if (d.hinten === "transparent") return { stufe: "achtung", text: "Ohne Grund: nur auf hellem Untergrund verwenden." }
  return { stufe: "gut", text: "Gut lesbar." }
}

// ---------------------------------------------------------------------------
// Die Designs
// ---------------------------------------------------------------------------

type Palette = { id: string; name: string; kategorie: Kategorie; vorne: string; vorne2?: string; hinten: string; auge: QrDesign["auge"]; text?: string }

const CHS = { orange: "#f59d15", rot: "#e74131", tuerkis: "#008c9d", blau: "#32435d", tinte: "#22303f", tuerkisTief: "#007987", rotTief: "#c4302b" }

const paletten: Palette[] = [
  { id: "chs", name: "CHS", kategorie: "CHS", vorne: CHS.blau, hinten: "#ffffff", auge: CHS.tuerkisTief },
  { id: "chs-tuerkis", name: "CHS Türkis", kategorie: "CHS", vorne: CHS.tuerkisTief, hinten: "#ffffff", auge: CHS.blau },
  { id: "chs-orange", name: "CHS Orange", kategorie: "CHS", vorne: CHS.tinte, hinten: "#ffffff", auge: "#d97f00" },
  { id: "chs-rot", name: "CHS Rot", kategorie: "CHS", vorne: CHS.tinte, hinten: "#ffffff", auge: CHS.rotTief },
  { id: "chs-vier", name: "CHS Vier Farben", kategorie: "CHS", vorne: CHS.blau, hinten: "#ffffff", auge: [CHS.tuerkisTief, CHS.rotTief, "#d97f00"] },
  { id: "chs-verlauf", name: "CHS Verlauf", kategorie: "CHS", vorne: CHS.tuerkisTief, vorne2: CHS.blau, hinten: "#ffffff", auge: CHS.blau },
  { id: "wirtschaft", name: ":wirtschaft", kategorie: "CHS", vorne: "#00727f", hinten: "#ffffff", auge: "#00727f" },
  { id: "medien", name: ":medien", kategorie: "CHS", vorne: "#b8281b", hinten: "#ffffff", auge: "#b8281b" },
  { id: "mode", name: ":mode", kategorie: "CHS", vorne: "#0000cc", hinten: "#ffffff", auge: "#0000cc" },
  { id: "kunst", name: ":kunst", kategorie: "CHS", vorne: "#3a2a12", hinten: "#ffffff", auge: "#d97f00" },
  { id: "schwarz", name: "Schwarz", kategorie: "Klar", vorne: "#111111", hinten: "#ffffff", auge: "#111111" },
  { id: "tinte", name: "Tinte", kategorie: "Klar", vorne: "#22303f", hinten: "#ffffff", auge: "#22303f" },
  { id: "marine", name: "Marine", kategorie: "Klar", vorne: "#1e3a8a", hinten: "#ffffff", auge: "#1e3a8a" },
  { id: "wald", name: "Wald", kategorie: "Klar", vorne: "#14532d", hinten: "#ffffff", auge: "#14532d" },
  { id: "bordeaux", name: "Bordeaux", kategorie: "Klar", vorne: "#7f1d1d", hinten: "#ffffff", auge: "#7f1d1d" },
  { id: "lila", name: "Lila", kategorie: "Klar", vorne: "#4c1d95", hinten: "#ffffff", auge: "#4c1d95" },
  { id: "pfirsich", name: "Marille", kategorie: "Pastell", vorne: "#5a3a00", hinten: "#fce3bd", auge: "#8a4b00" },
  { id: "minze", name: "Minze", kategorie: "Pastell", vorne: "#0b4a30", hinten: "#c7eedd", auge: "#0b6b45" },
  { id: "himmel", name: "Himmel", kategorie: "Pastell", vorne: "#0c3a5c", hinten: "#d5ecf7", auge: "#1d5a8a" },
  { id: "flieder", name: "Flieder", kategorie: "Pastell", vorne: "#2e1f6b", hinten: "#dcdcf8", auge: "#4a35a6" },
  { id: "rosa", name: "Rosa", kategorie: "Pastell", vorne: "#6b1a2e", hinten: "#fad6d2", auge: "#9b2242" },
  { id: "butter", name: "Butter", kategorie: "Pastell", vorne: "#4a3a00", hinten: "#fff0b8", auge: "#7a5a00" },
  { id: "sonnenuntergang", name: "Sonnenuntergang", kategorie: "Verlauf", vorne: "#b8281b", vorne2: "#7a3d00", hinten: "#ffffff", auge: "#8c1d12" },
  { id: "ozean", name: "Ozean", kategorie: "Verlauf", vorne: "#00727f", vorne2: "#1e3a8a", hinten: "#ffffff", auge: "#1e3a8a" },
  { id: "beere", name: "Beere", kategorie: "Verlauf", vorne: "#9d174d", vorne2: "#4c1d95", hinten: "#ffffff", auge: "#4c1d95" },
  { id: "dschungel", name: "Dschungel", kategorie: "Verlauf", vorne: "#166534", vorne2: "#0f5f66", hinten: "#ffffff", auge: "#14532d" },
  { id: "nacht", name: "Mitternacht", kategorie: "Verlauf", vorne: "#22303f", vorne2: "#4c1d95", hinten: "#ffffff", auge: "#22303f" },
  { id: "halloween", name: "Halloween", kategorie: "Saison", vorne: "#2b1640", hinten: "#fff3e6", auge: "#c2560a" },
  { id: "winter", name: "Winter", kategorie: "Saison", vorne: "#0f2742", hinten: "#eef6fd", auge: "#1f5fb0" },
  { id: "fruehling", name: "Frühling", kategorie: "Saison", vorne: "#1b4d32", hinten: "#f6f8f1", auge: "#b8285a" },
  { id: "sommer", name: "Sommer", kategorie: "Saison", vorne: "#0b4f59", hinten: "#fdf7e9", auge: "#b85d00" },
  { id: "herbst", name: "Herbst", kategorie: "Saison", vorne: "#5a2412", hinten: "#faf5ee", auge: "#a3432a" },
  { id: "weihnachten", name: "Weihnachten", kategorie: "Saison", vorne: "#14532d", hinten: "#ffffff", auge: "#b91c1c" },
]

type Formsatz = { id: string; form: ModulForm; augenForm: AugenForm; logo: Logo; rahmen: Rahmen; beliebt: number }

const formsaetze: Formsatz[] = [
  { id: "klar", form: "quadrat", augenForm: "quadrat", logo: "keins", rahmen: "keiner", beliebt: 5 },
  { id: "weich", form: "abgerundet", augenForm: "abgerundet", logo: "keins", rahmen: "keiner", beliebt: 7 },
  { id: "punkte", form: "punkt", augenForm: "rund", logo: "keins", rahmen: "keiner", beliebt: 6 },
  { id: "fluessig", form: "fluessig", augenForm: "abgerundet", logo: "chs", rahmen: "keiner", beliebt: 8 },
  { id: "blatt", form: "rund", augenForm: "blatt", logo: "signet", rahmen: "keiner", beliebt: 6 },
  { id: "rahmen", form: "abgerundet", augenForm: "abgerundet", logo: "keins", rahmen: "unten", beliebt: 7 },
  { id: "linien", form: "vertikal", augenForm: "abgerundet", logo: "keins", rahmen: "keiner", beliebt: 4 },
  { id: "rauten", form: "raute", augenForm: "abgerundet", logo: "keins", rahmen: "keiner", beliebt: 3 },
]

const TEXT_STANDARD = "SCAN MICH · NACHHILFE"

/** Von Hand gemachte Designs (stehen ganz oben) */
const handgemacht: QrDesign[] = [
  { id: "chs-klassik", name: "CHS Klassik", kategorie: "CHS", vorne: CHS.blau, hinten: "#ffffff", auge: CHS.tuerkisTief, form: "abgerundet", augenForm: "abgerundet", logo: "chs", rahmen: "keiner", rahmenText: TEXT_STANDARD, beliebt: 100 },
  { id: "chs-plakat", name: "CHS Plakat", kategorie: "CHS", vorne: CHS.tinte, hinten: "#ffffff", auge: [CHS.tuerkisTief, CHS.rotTief, "#d97f00"], form: "fluessig", augenForm: "abgerundet", logo: "chs", rahmen: "unten", rahmenText: "NACHHILFE · SCAN MICH", beliebt: 99 },
  { id: "chs-punkte-zeichen", name: "CHS Punkte", kategorie: "CHS", vorne: CHS.tuerkisTief, hinten: "#ffffff", auge: CHS.blau, form: "punkt", augenForm: "rund", logo: "signet", rahmen: "keiner", rahmenText: TEXT_STANDARD, beliebt: 98 },
  { id: "chs-verlauf-rund", name: "CHS Verlauf", kategorie: "CHS", vorne: CHS.tuerkisTief, vorne2: CHS.blau, hinten: "#ffffff", auge: CHS.blau, form: "rund", augenForm: "blatt", logo: "chs", rahmen: "keiner", rahmenText: TEXT_STANDARD, beliebt: 97 },
  { id: "sv-etikett", name: "SV Etikett", kategorie: "CHS", vorne: CHS.blau, hinten: "#ffffff", auge: CHS.rotTief, form: "abgerundet", augenForm: "abgerundet", logo: "keins", rahmen: "etikett", rahmenText: "DEINE SV HILFT", beliebt: 96 },
]

let alle: QrDesign[] | null = null

/** Alle Designs (von Hand gemachte zuerst, dann Paletten × Formen), höchstens 250 */
export function alleDesigns(): QrDesign[] {
  if (alle) return alle
  const erzeugt: QrDesign[] = []
  for (const p of paletten) {
    for (const f of formsaetze) {
      // Linien und Rauten sind auffälliger: nur in den Farben der Schule und den klaren Farben
      if ((f.form === "vertikal" || f.form === "raute") && p.kategorie !== "CHS" && p.kategorie !== "Klar") continue
      erzeugt.push({
        id: `${p.id}-${f.id}`,
        name: `${p.name} · ${formName[f.form]}${f.rahmen !== "keiner" ? " mit Rahmen" : ""}`,
        kategorie: p.kategorie,
        vorne: p.vorne,
        vorne2: p.vorne2,
        hinten: p.hinten,
        auge: p.auge,
        form: f.form,
        augenForm: f.augenForm,
        logo: f.logo,
        rahmen: f.rahmen,
        rahmenText: p.text ?? TEXT_STANDARD,
        beliebt: f.beliebt + (p.kategorie === "CHS" ? 4 : p.kategorie === "Klar" ? 2 : 0),
      })
    }
  }
  alle = [...handgemacht, ...erzeugt.sort((a, b) => b.beliebt - a.beliebt)].slice(0, 250)
  return alle
}

/** Die fünf empfohlenen Designs (stehen klein unter dem Code) */
export const TOP5 = ["chs-klassik", "chs-plakat", "chs-punkte-zeichen", "chs-verlauf-rund", "sv-etikett"]

export function designVon(id: string): QrDesign {
  const liste = alleDesigns()
  return liste.find((d) => d.id === id) ?? liste[0]
}
