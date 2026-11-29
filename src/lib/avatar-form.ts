// Formen der Avatar-Figur (Zeichenfläche 120 breit, Figur steht mittig bei x = 60).
// Alles hier ist reine Berechnung ohne React: Kopf-Umriss, Haar, Rumpf, Arme, Beine, Schuhe.
//
// Grundsätze, damit nichts Spitzes oder Loses entsteht:
//  - Haar und Hüte folgen immer dem Umriss des gewählten Kopfes (`umriss` mit Abstand), nie einer festen Ellipse.
//  - Jeder Haaransatz ist eine durchgehend weiche Linie: an jeder Nahtstelle laufen die Kurven in derselben
//    Richtung weiter (keine Ecken). Locken und Afro bestehen nur aus Kreisen.
//  - Arme und Beine sind Schläuche mit runden Enden (`glied`), immer mit gleich vielen Punkten.
//  - Der Schuh hat eine Öffnung; das Bein endet darin.

import type { AvatarConfig } from "@/lib/avatar"

export type Pt = [number, number]

const f = (v: number) => String(Math.round(v * 100) / 100)
/** Zahl auf zwei Stellen. Wichtig für alles aus Sinus/Kosinus: Server und Browser rechnen die letzte Stelle nicht immer gleich. */
const r2 = (v: number) => Math.round(v * 100) / 100

/** Geschlossene, weiche Kurve durch alle Punkte (Catmull-Rom → Bézier) */
export function smoothClosed(pts: Pt[]) {
  const n = pts.length
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`
  }
  return `${d} Z`
}

// ---------------------------------------------------------------------------
// Kopf
// ---------------------------------------------------------------------------

/** Kopf als abgerundetes Rechteck: Mitte, Breite, Höhe, Eckradius oben/unten, Verjüngung zum Kinn */
export type Kopf = { cy: number; w: number; h: number; rt: number; rb: number; schmal: number }

/** Alle Köpfe enden an derselben Kinnlinie, damit Hals und Körper immer gleich sitzen */
export const KINN = 75

const kopf = (w: number, h: number, rt: number, rb: number, schmal: number): Kopf => ({ cy: KINN - h / 2, w, h, rt, rb, schmal })

export const kopfMasse: Record<AvatarConfig["kopf"], Kopf> = {
  rund: kopf(62, 58, 29, 27, 1.5),
  eckig: kopf(60, 55, 19, 21, 1),
  oval: kopf(54, 62, 26.5, 24, 2.5),
  breit: kopf(68, 53, 24, 25, 2),
}

export function kopfRand(K: Kopf) {
  return { L: 60 - K.w / 2, R: 60 + K.w / 2, T: K.cy - K.h / 2, B: K.cy + K.h / 2 }
}

/**
 * Umriss des Kopfes, nach außen versetzt um dS (Seiten), dT (oben), dB (unten).
 * Immer derselbe Aufbau (M L C C C L C C C Z), damit Kopfformen weich ineinander übergehen können.
 */
export function umriss(K: Kopf, dS = 0, dT = dS, dB = dS) {
  const { L: l0, R: r0, T: t0, B: b0 } = kopfRand(K)
  const L = l0 - dS
  const R = r0 + dS
  const T = t0 - dT
  const B = b0 + dB
  const s = K.schmal
  const halb = (R - L) / 2
  const rt = Math.max(2, Math.min(K.rt + Math.min(dS, dT), halb))
  const rb = Math.max(2, Math.min(K.rb + Math.min(dS, dB), halb - s))
  const k = 0.5523
  const seite = Math.max(B - rb - (T + rt), 0)
  return [
    `M${f(L + rt)} ${f(T)}`,
    `L${f(R - rt)} ${f(T)}`,
    `C${f(R - rt + rt * k)} ${f(T)} ${f(R)} ${f(T + rt - rt * k)} ${f(R)} ${f(T + rt)}`,
    `C${f(R)} ${f(T + rt + seite * 0.5)} ${f(R - s)} ${f(B - rb - seite * 0.3)} ${f(R - s)} ${f(B - rb)}`,
    `C${f(R - s)} ${f(B - rb + rb * k)} ${f(R - s - rb + rb * k)} ${f(B)} ${f(R - s - rb)} ${f(B)}`,
    `L${f(L + s + rb)} ${f(B)}`,
    `C${f(L + s + rb - rb * k)} ${f(B)} ${f(L + s)} ${f(B - rb + rb * k)} ${f(L + s)} ${f(B - rb)}`,
    `C${f(L + s)} ${f(B - rb - seite * 0.3)} ${f(L)} ${f(T + rt + seite * 0.5)} ${f(L)} ${f(T + rt)}`,
    `C${f(L)} ${f(T + rt - rt * k)} ${f(L + rt - rt * k)} ${f(T)} ${f(L + rt)} ${f(T)}`,
    "Z",
  ].join(" ")
}

/** Wie `umriss`, aber die Seiten laufen gerade nach unten bis `ende` (langes Haar, Bob) */
export function haube(K: Kopf, dS: number, dT: number, ende: number, rUnten: number) {
  const { L: l0, R: r0, T: t0 } = kopfRand(K)
  const L = l0 - dS
  const R = r0 + dS
  const T = t0 - dT
  const rt = Math.min(K.rt + Math.min(dS, dT), (R - L) / 2)
  const k = 0.5523
  const ru = rUnten
  return [
    `M${f(L + rt)} ${f(T)}`,
    `L${f(R - rt)} ${f(T)}`,
    `C${f(R - rt + rt * k)} ${f(T)} ${f(R)} ${f(T + rt - rt * k)} ${f(R)} ${f(T + rt)}`,
    `L${f(R)} ${f(ende - ru)}`,
    `C${f(R)} ${f(ende - ru + ru * k)} ${f(R - ru + ru * k)} ${f(ende)} ${f(R - ru)} ${f(ende)}`,
    `L${f(L + ru)} ${f(ende)}`,
    `C${f(L + ru - ru * k)} ${f(ende)} ${f(L)} ${f(ende - ru + ru * k)} ${f(L)} ${f(ende - ru)}`,
    `L${f(L)} ${f(T + rt)}`,
    `C${f(L)} ${f(T + rt - rt * k)} ${f(L + rt - rt * k)} ${f(T)} ${f(L + rt)} ${f(T)}`,
    "Z",
  ].join(" ")
}

/**
 * Pfad aus Kopf-Koordinaten in Zeichen-Koordinaten umrechnen.
 * u = −1 … 1 von der linken zur rechten Kopfkante, v = 0 … 1 vom Scheitel zum Kinn.
 * Erlaubt sind die Befehle M, L, C, Q, Z (nur Großbuchstaben).
 */
export function norm(K: Kopf, d: string) {
  const T = K.cy - K.h / 2
  let istX = true
  return d.replace(/-?\d*\.?\d+|[MLCQZ]/g, (t) => {
    if (/[MLCQZ]/.test(t)) {
      istX = true
      return t
    }
    const wert = Number(t)
    const aus = istX ? 60 + (wert * K.w) / 2 : T + wert * K.h
    istX = !istX
    return f(aus)
  })
}

/** Punkt in Kopf-Koordinaten */
export function kopfPunkt(K: Kopf, u: number, v: number): Pt {
  return [60 + (u * K.w) / 2, K.cy - K.h / 2 + v * K.h]
}

/**
 * Punkt auf dem (um d versetzten) Kopf-Umriss in einer Richtung.
 * winkel in Grad: 0 = oben, 90 = rechts, −90 = links, 180 = unten.
 */
export function randPunkt(K: Kopf, d: number, winkel: number): Pt {
  const a = K.w / 2 + d
  const b = K.h / 2 + d
  const rad = (winkel * Math.PI) / 180
  const dx = Math.sin(rad)
  const dy = -Math.cos(rad)
  const r = Math.min((dy < 0 ? K.rt : K.rb) + d, a, b)
  // Schnitt mit dem Rechteck
  const tx = dx !== 0 ? a / Math.abs(dx) : Infinity
  const ty = dy !== 0 ? b / Math.abs(dy) : Infinity
  let t = Math.min(tx, ty)
  let x = dx * t
  let y = dy * t
  // In der Eckzone: Schnitt mit dem Eckkreis
  const ex = a - r
  const ey = b - r
  if (Math.abs(x) > ex && Math.abs(y) > ey) {
    const mx = Math.sign(x) * ex
    const my = Math.sign(y) * ey
    const B2 = -2 * (dx * mx + dy * my)
    const C2 = mx * mx + my * my - r * r
    t = (-B2 + Math.sqrt(Math.max(B2 * B2 - 4 * C2, 0))) / 2
    x = dx * t
    y = dy * t
  }
  return [r2(60 + x), r2(K.cy + y)]
}

/** Wo Augen, Brauen, Nase und Mund sitzen */
export function gesichtMasse(K: Kopf) {
  const augeY = K.cy + 4.2
  const augeX = K.w * 0.203
  return { augeY, augeX, ohrY: augeY + 1.6 }
}

// ---------------------------------------------------------------------------
// Haar
// ---------------------------------------------------------------------------

export type Kreis = [cx: number, cy: number, r: number]

export type HaarForm = {
  /** Haar vor dem Kopf: Umriss, der mit dem Bereich über dem Haaransatz beschnitten wird */
  vorne?: { d: string; bereich: string }
  /** Formen hinter Kopf und Körper */
  hinten: string[]
  kreiseVorne: Kreis[]
  kreiseHinten: Kreis[]
  /** Helle Glanzstriche */
  glanz: string[]
  /** Feine dunkle Linien (Scheitel) */
  linien: string[]
  /** Dutt */
  knoten?: Kreis
  /** Haargummi am Pferdeschwanz (kleines Oval an der Wurzel) */
  gummi?: { cx: number; cy: number; rx: number; ry: number; winkel: number }
  /** Ganz kurzes Haar liegt halb durchsichtig auf der Haut */
  stoppel?: boolean
  /** Das Haar verdeckt die Ohren */
  ohneOhren?: boolean
  /** Wie hoch das Haar über dem Kopf aufträgt (für Kopfhörer) */
  hoehe: number
}

// Kotelette rechts: kommt von außen, läuft am Kopfrand nach unten, rundet sich und steigt innen wieder hoch.
// v0 = Höhe, auf der die Linie außen beginnt; vb = tiefster Punkt; endet bei (0.845, vb − 0.115).
const kotR = (v0: number, vb: number) =>
  `L1.7 ${v0} L1.14 ${v0} C1.13 ${v0 + 0.09} 1.05 ${vb + 0.005} 0.96 ${vb} C0.88 ${vb - 0.005} 0.86 ${vb - 0.06} 0.845 ${vb - 0.115}`
// Kotelette links: beginnt bei (−0.845, vb − 0.115) und läuft nach außen
const kotL = (v0: number, vb: number) =>
  `C-0.86 ${vb - 0.06} -0.88 ${vb - 0.005} -0.96 ${vb} C-1.05 ${vb + 0.005} -1.13 ${v0 + 0.09} -1.14 ${v0} L-1.7 ${v0} Z`

/** Gleichmäßiger Bogen über die Stirn (Dutt, Afro, ganz kurz); va = höchste Stelle */
const bogen = (va: number, vb: number, v0: number) =>
  [
    "M-1.7 -0.8 L1.7 -0.8",
    kotR(v0, vb),
    `C0.82 ${va + 0.1} 0.64 ${va + 0.022} 0.42 ${va + 0.006}`,
    `C0.28 ${va - 0.004} -0.28 ${va - 0.004} -0.42 ${va + 0.006}`,
    `C-0.64 ${va + 0.022} -0.82 ${va + 0.1} -0.845 ${vb - 0.115}`,
    kotL(v0, vb),
  ].join(" ")

// Haaransatz je Frisur in Kopf-Koordinaten. Der Bereich ist alles ÜBER der Linie.
const ANSATZ: Partial<Record<AvatarConfig["frisur"], string>> = {
  // Weiche Welle, links etwas höher (leicht zur Seite gekämmt)
  kurz: [
    "M-1.7 -0.8 L1.7 -0.8",
    kotR(0.34, 0.5),
    "C0.83 0.33 0.8 0.272 0.7 0.264",
    "C0.5 0.248 0.12 0.325 -0.2 0.262",
    "C-0.4 0.222 -0.6 0.224 -0.72 0.262",
    "C-0.8 0.288 -0.83 0.33 -0.845 0.385",
    kotL(0.34, 0.5),
  ].join(" "),
  // Scheitel links, lange Strähne nach rechts
  scheitel: [
    "M-1.7 -0.8 L1.7 -0.8",
    kotR(0.36, 0.53),
    "C0.835 0.375 0.82 0.35 0.76 0.342",
    "C0.52 0.31 0.02 0.3 -0.32 0.175",
    "C-0.4 0.145 -0.47 0.15 -0.52 0.185",
    "C-0.6 0.241 -0.76 0.25 -0.82 0.31",
    "C-0.85 0.34 -0.84 0.36 -0.845 0.385",
    kotL(0.34, 0.5),
  ].join(" "),
  // Mittelscheitel, die Strähnen laufen vor den Ohren bis zum Kiefer
  lang: [
    "M-1.7 -0.8 L1.7 -0.8 L1.7 0.82 L1.2 0.82",
    "C1.19 0.9 1.1 0.965 1 0.955",
    "C0.9 0.945 0.86 0.88 0.855 0.8",
    "C0.85 0.66 0.9 0.52 0.83 0.4",
    "C0.78 0.31 0.62 0.22 0.36 0.19",
    "C0.24 0.176 0.12 0.168 0 0.168",
    "C-0.12 0.168 -0.24 0.176 -0.36 0.19",
    "C-0.62 0.22 -0.78 0.31 -0.83 0.4",
    "C-0.9 0.52 -0.85 0.66 -0.855 0.8",
    "C-0.86 0.88 -0.9 0.945 -1 0.955",
    "C-1.1 0.965 -1.19 0.9 -1.2 0.82",
    "L-1.7 0.82 Z",
  ].join(" "),
  // Gerader Pony, Seiten bis unters Kinn
  bob: [
    "M-1.7 -0.8 L1.7 -0.8 L1.7 0.8 L1.2 0.8",
    "C1.19 0.88 1.1 0.945 1 0.935",
    "C0.9 0.925 0.855 0.86 0.85 0.78",
    "C0.845 0.68 0.87 0.54 0.84 0.44",
    "C0.825 0.38 0.8 0.342 0.73 0.336",
    "C0.5 0.326 0.24 0.35 0 0.35",
    "C-0.24 0.35 -0.5 0.326 -0.73 0.336",
    "C-0.8 0.342 -0.825 0.38 -0.84 0.44",
    "C-0.87 0.54 -0.845 0.68 -0.85 0.78",
    "C-0.855 0.86 -0.9 0.925 -1 0.935",
    "C-1.1 0.945 -1.19 0.88 -1.2 0.8",
    "L-1.7 0.8 Z",
  ].join(" "),
  afro: bogen(0.225, 0.52, 0.36),
  dutt: bogen(0.185, 0.48, 0.32),
  // Pony nach links gekämmt
  zopf: [
    "M-1.7 -0.8 L1.7 -0.8",
    kotR(0.32, 0.48),
    "C0.83 0.31 0.8 0.262 0.72 0.25",
    "C0.5 0.22 0.3 0.205 0.12 0.215",
    "C-0.1 0.228 -0.4 0.31 -0.62 0.29",
    "C-0.74 0.28 -0.82 0.31 -0.845 0.365",
    kotL(0.32, 0.48),
  ].join(" "),
  stoppeln: bogen(0.2, 0.455, 0.3),
}

export function haarForm(frisur: AvatarConfig["frisur"], K: Kopf): HaarForm {
  const { L, R, T, B } = kopfRand(K)
  const hw = K.w / 2
  const form: HaarForm = { hinten: [], kreiseVorne: [], kreiseHinten: [], glanz: [], linien: [], hoehe: 0 }
  const bereich = ANSATZ[frisur]
  const glanzBogen = norm(K, "M-0.66 0.15 Q-0.36 0.035 0.06 0.045")

  switch (frisur) {
    case "kurz":
      form.vorne = { d: umriss(K, 2.4, 4.6, 0), bereich: norm(K, bereich!) }
      form.glanz = [glanzBogen]
      form.hoehe = 4.6
      break
    case "scheitel":
      form.vorne = { d: umriss(K, 2.6, 5.4, 0), bereich: norm(K, bereich!) }
      form.glanz = [norm(K, "M-0.16 0.1 Q0.26 0.02 0.62 0.13")]
      form.linien = [norm(K, "M-0.42 0.165 Q-0.5 0.05 -0.4 -0.07")]
      form.hoehe = 5.4
      break
    case "lang": {
      form.vorne = { d: haube(K, 3, 4.8, B + 16, 7), bereich: norm(K, bereich!) }
      // Fällt hinter den Schultern herunter und wird unten schmaler
      form.hinten = [
        smoothClosed([
          [60, T - 4.8],
          [60 + hw * 0.72, T - 1.6],
          [R + 4.8, K.cy - 9],
          [R + 5.4, K.cy + 14],
          [60 + 27.5, 90],
          [60 + 19, 101],
          [60, 104.5],
          [60 - 19, 101],
          [60 - 27.5, 90],
          [L - 5.4, K.cy + 14],
          [L - 4.8, K.cy - 9],
          [60 - hw * 0.72, T - 1.6],
        ]),
      ]
      form.glanz = [glanzBogen]
      form.linien = [norm(K, "M0 0.168 Q0.03 0.06 0.02 -0.06")]
      form.ohneOhren = true
      form.hoehe = 4.8
      break
    }
    case "bob": {
      form.vorne = { d: haube(K, 3.4, 4.8, B + 12, 8), bereich: norm(K, bereich!) }
      form.hinten = [haube(K, 4.8, 4.8, B + 5.2, 11)]
      form.glanz = [glanzBogen]
      form.ohneOhren = true
      form.hoehe = 4.8
      break
    }
    case "locken": {
      // Kranz aus Kreisen über den Kopf, dazu eine Reihe über der Stirn
      const winkel = [-116, -96, -76, -57, -38, -19, 0, 19, 38, 57, 76, 96, 116]
      form.kreiseVorne = winkel.map((w, i) => {
        const [x, y] = randPunkt(K, 1.4, w)
        return [x, y, i % 2 ? 8.3 : 7.5] as Kreis
      })
      for (const [u, r] of [
        [-0.66, 6.8],
        [-0.24, 7.4],
        [0.2, 7.2],
        [0.62, 6.9],
      ]) {
        const [x, y] = kopfPunkt(K, u, 0.165)
        form.kreiseVorne.push([x, y, r])
      }
      form.vorne = { d: umriss(K, 1.5, 3, 0), bereich: norm(K, "M-1.7 -0.8 L1.7 -0.8 L1.7 0.2 L-1.7 0.2 Z") }
      // hinter den Ohren bis zum Kiefer, nach unten kleiner
      form.kreiseHinten = (
        [
          [-138, 5],
          [-124, 6.4],
          [-108, 7.6],
          [108, 7.6],
          [124, 6.4],
          [138, 5],
        ] as const
      ).map(([w, r]) => {
        const [x, y] = randPunkt(K, 1.8, w)
        return [x, y, r] as Kreis
      })
      form.glanz = form.kreiseVorne
        .filter((_, i) => i % 2 === 1 && i < 13)
        .map(([x, y, r]) => `M${f(x - r * 0.5)} ${f(y - r * 0.12)} A${f(r * 0.55)} ${f(r * 0.55)} 0 0 1 ${f(x + r * 0.02)} ${f(y - r * 0.56)}`)
      form.hoehe = 9
      break
    }
    case "afro": {
      // Große runde Wolke hinter dem Kopf, Rand aus Kreisen
      const mitte: Pt = [60, K.cy - 5]
      const radius = Math.max(K.w, K.h) / 2 + 7
      form.kreiseHinten = [[mitte[0], mitte[1], radius]]
      for (let i = 0; i < 13; i++) {
        const a = ((-126 + i * 21) * Math.PI) / 180
        form.kreiseHinten.push([mitte[0] + Math.sin(a) * radius * 0.86, mitte[1] - Math.cos(a) * radius * 0.86, 8.6 + (i % 2) * 0.9])
      }
      form.vorne = { d: umriss(K, 2.2, 4.2, 0), bereich: norm(K, bereich!) }
      form.glanz = [-70, -38, 8].map((w) => {
        const a = (w * Math.PI) / 180
        const x = mitte[0] + Math.sin(a) * radius * 0.86
        const y = mitte[1] - Math.cos(a) * radius * 0.86
        return `M${f(x - 4.6)} ${f(y - 0.6)} A5 5 0 0 1 ${f(x + 0.4)} ${f(y - 4.8)}`
      })
      form.hoehe = 9
      break
    }
    case "dutt":
      form.vorne = { d: umriss(K, 1.8, 2.8, 0), bereich: norm(K, bereich!) }
      form.knoten = [60, T - 6, 9.6]
      form.glanz = [norm(K, "M-0.6 0.13 Q-0.3 0.05 0.04 0.055")]
      form.hoehe = 2.8
      break
    case "zopf": {
      form.vorne = { d: umriss(K, 2.2, 3.8, 0), bereich: norm(K, bereich!) }
      // Zopf hängt rechts hinter dem Kopf: schmal am Haargummi, in der Mitte voll, unten rund
      form.hinten = [
        smoothClosed([
          [R - 10, T + 9],
          [R + 0.6, T + 8],
          [R + 7.4, T + 12.6],
          [R + 12, K.cy - 4],
          [R + 13.6, K.cy + 9],
          [R + 12.6, K.cy + 20],
          [R + 9, K.cy + 27.6],
          [R + 4.4, K.cy + 29.6],
          [R + 0.8, K.cy + 26],
          [R + 0.2, K.cy + 17],
          [R - 0.6, K.cy + 4],
          [R - 8, K.cy - 8],
        ]),
      ]
      form.gummi = { cx: R + 3.4, cy: T + 12.6, rx: 4.6, ry: 2.5, winkel: 40 }
      form.glanz = [glanzBogen]
      form.hoehe = 3.8
      break
    }
    case "stoppeln":
      // Genau der Kopfumriss: Die halb durchsichtige Fläche darf nicht über den Kopf hinausragen (sonst heller Rand)
      form.vorne = { d: umriss(K, 0, 0, 0), bereich: norm(K, bereich!) }
      form.stoppel = true
      form.hoehe = 1
      break
    case "glatze":
      break
  }
  // Kreise gerundet ausgeben (siehe r2)
  const rund = ([x, y, r]: Kreis): Kreis => [r2(x), r2(y), r2(r)]
  form.kreiseVorne = form.kreiseVorne.map(rund)
  form.kreiseHinten = form.kreiseHinten.map(rund)
  if (form.knoten) form.knoten = rund(form.knoten)
  return form
}

/** Bereich unter einer Mütze (alles, was unter dem Mützenrand liegt): damit schaut kein Haar oben heraus */
export function unterRand(K: Kopf, v: number) {
  return norm(K, `M-2.4 ${v} L2.4 ${v} L2.4 3 L-2.4 3 Z`)
}

// ---------------------------------------------------------------------------
// Körper
// ---------------------------------------------------------------------------

/** s = halbe Schulterbreite, p = halbe Hüftbreite, bein = Beinradius oben, huefte = Abstand der Beine von der Mitte */
export type Koerper = { s: number; p: number; bein: number; huefte: number }

export const koerperMasse: Record<AvatarConfig["koerper"], Koerper> = {
  schmal: { s: 16, p: 14.6, bein: 6.4, huefte: 6.9 },
  mittel: { s: 18.2, p: 16.8, bein: 7.1, huefte: 7.9 },
  breit: { s: 21.2, p: 20.6, bein: 8.1, huefte: 9.4 },
}

export const SAUM = 119.6 // unterer Rand des Oberteils
export const BODEN = 152.2 // hier stehen die Sohlen

/** Oberkörper als weiche Form */
export function rumpfPfad(Bk: Koerper) {
  const { s, p } = Bk
  const rechts: Pt[] = [
    [66.6, 79.4],
    [60 + s - 2.6, 81.4],
    [60 + s + 0.4, 86.4],
    [60 + s - 0.6, 97],
    [60 + p + 0.3, 109.5],
    [60 + p - 1, 116.4],
    [60 + p - 5.5, SAUM - 0.3],
  ]
  const links = rechts.map(([x, y]) => [120 - x, y] as Pt).reverse()
  return smoothClosed([...rechts, [60, SAUM], ...links])
}

/** Punkt und Richtung auf einer quadratischen Kurve */
function quad(a: Pt, c: Pt, b: Pt, t: number) {
  const u = 1 - t
  const x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0]
  const y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]
  const dx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0])
  const dy = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1])
  const len = Math.hypot(dx, dy) || 1
  return { x, y, tx: dx / len, ty: dy / len }
}

/** Teilstück einer quadratischen Kurve von t0 bis t1 (wieder als Anfang, Mitte, Ende) */
export function teilKurve(a: Pt, c: Pt, b: Pt, t0: number, t1: number): [Pt, Pt, Pt] {
  const p = (s: number, t: number): Pt => [
    (1 - s) * (1 - t) * a[0] + ((1 - s) * t + s * (1 - t)) * c[0] + s * t * b[0],
    (1 - s) * (1 - t) * a[1] + ((1 - s) * t + s * (1 - t)) * c[1] + s * t * b[1],
  ]
  return [p(t0, t0), p(t0, t1), p(t1, t1)]
}

/**
 * Arm oder Bein als geschlossene Form: Mittellinie (Anfang a, Stützpunkt c, Ende b) mit Radius am Anfang und am Ende.
 * Enden rund oder fast gerade („flach“, z. B. Hosensaum, Ärmel, Bündchen).
 * Immer gleich viele Punkte, damit die Form weich wechseln kann.
 */
export function glied(a: Pt, c: Pt, b: Pt, ra: number, rb: number, ende: "rund" | "flach" = "rund", anfang: "rund" | "flach" = "rund") {
  const g = gliedPunkte(a, c, b, ra, rb)
  return smoothClosed([...g.links, ...g.kappe(1, rb, 1, ende === "flach"), ...g.rechts.reverse(), ...g.kappe(0, ra, -1, anfang === "flach")])
}

/**
 * Kurzes Stück mit geraden Enden (Bündchen): gerade Seiten, Enden leicht gewölbt wie das flache Ende von `glied`
 * (so deckt es ein Ärmelende ganz ab), runde Ecken mit Radius `rund`. Als Linien und Bögen statt einer weichen Kurve
 * durch Punkte: Bei einem kurzen, breiten Stück würde die Kurve an den Ecken wellig. Immer derselbe Aufbau
 * (M L Q Q Q L Q Q Q Z), damit es weich wechseln kann.
 */
export function band(a: Pt, c: Pt, b: Pt, ra: number, rb: number, rund = 0.9) {
  const q0 = quad(a, c, b, 0)
  const q1 = quad(a, c, b, 1)
  // Die Enden liegen wie das flache Ende von `glied` ein Stück über der Mittellinie hinaus und sind kaum gewölbt
  const m0: Pt = [q0.x - q0.tx * 0.12 * ra, q0.y - q0.ty * 0.12 * ra]
  const m1: Pt = [q1.x + q1.tx * 0.17 * rb, q1.y + q1.ty * 0.17 * rb]
  const kante = (m: Pt, q: ReturnType<typeof quad>, r: number, s: 1 | -1): Pt => [m[0] - q.ty * r * s, m[1] + q.tx * r * s]
  const [A0, B0, B1, A1] = [kante(m0, q0, ra, 1), kante(m1, q1, rb, 1), kante(m1, q1, rb, -1), kante(m0, q0, ra, -1)]
  const wE: Pt = [m1[0] + q1.tx * 0.12 * rb, m1[1] + q1.ty * 0.12 * rb]
  const wA: Pt = [m0[0] - q0.tx * 0.1 * ra, m0[1] - q0.ty * 0.1 * ra]
  // Punkt im Abstand l von p in Richtung q (die Ecken laufen ohne Knick in Seite und Ende über)
  const hin = (p: Pt, q: Pt, l: number): Pt => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    return [p[0] + ((q[0] - p[0]) * l) / d, p[1] + ((q[1] - p[1]) * l) / d]
  }
  const P = (p: Pt) => `${f(p[0])} ${f(p[1])}`
  const s0 = hin(A0, B0, rund)
  return [
    `M${P(s0)}`,
    `L${P(hin(B0, A0, rund))}`,
    `Q${P(B0)} ${P(hin(B0, wE, rund))}`,
    `Q${P(wE)} ${P(hin(B1, wE, rund))}`,
    `Q${P(B1)} ${P(hin(B1, A1, rund))}`,
    `L${P(hin(A1, B1, rund))}`,
    `Q${P(A1)} ${P(hin(A1, wA, rund))}`,
    `Q${P(wA)} ${P(hin(A0, wA, rund))}`,
    `Q${P(A0)} ${P(s0)}`,
    "Z",
  ].join(" ")
}

/** Kanten eines Glieds (links und rechts der Mittellinie, je 7 Punkte) und seine Enden */
function gliedPunkte(a: Pt, c: Pt, b: Pt, ra: number, rb: number) {
  const N = 6
  const links: Pt[] = []
  const rechts: Pt[] = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const q = quad(a, c, b, t)
    const r = ra + (rb - ra) * t
    links.push([q.x - q.ty * r, q.y + q.tx * r])
    rechts.push([q.x + q.ty * r, q.y - q.tx * r])
  }
  const kappe = (t: number, r: number, vor: 1 | -1, flach: boolean): Pt[] => {
    const q = quad(a, c, b, t)
    // drei Punkte auf dem Halbkreis am Ende (flach: fast auf einer Linie, nur die Ecken weich)
    return [45, 90, 135].map((grad) => {
      const w = (grad * Math.PI) / 180
      const quer = Math.cos(w) * (flach ? 1.16 : 1) * vor
      const laengs = (flach ? 0.1 + 0.07 * Math.sin(w) : Math.sin(w)) * vor
      return [q.x - q.ty * quer * r + q.tx * laengs * r, q.y + q.tx * quer * r + q.ty * laengs * r] as Pt
    })
  }
  return { links, rechts, kappe }
}

/** Leicht gebogene Linie quer über ein Glied an der Stelle t (Saum, Naht) */
export function querLinie(a: Pt, c: Pt, b: Pt, t: number, r: number) {
  const q = quad(a, c, b, t)
  const l: Pt = [q.x - q.ty * r, q.y + q.tx * r]
  const re: Pt = [q.x + q.ty * r, q.y - q.tx * r]
  return `M${f(l[0])} ${f(l[1])} Q${f(q.x + q.tx * r * 0.22)} ${f(q.y + q.ty * r * 0.22)} ${f(re[0])} ${f(re[1])}`
}

/**
 * Hängender Arm: Schulter, Stützpunkt und Handgelenk.
 * `schwung` −1 … 1 beim Gehen: Die Figur schaut nach vorne, also schwingt der Arm zum Betrachter hin (1) oder weg (−1).
 * Von vorne gesehen wird der Arm dabei kürzer (die Hand steigt), vorne wandert die Hand zur Körpermitte und wird
 * etwas größer (näher), hinten wandert sie nach außen und wird kleiner.
 */
export function armPunkte(Bk: Koerper, seite: -1 | 1, schwung = 0) {
  const x = (d: number) => 60 + seite * d
  const vor = Math.max(0, schwung)
  const zurueck = Math.max(0, -schwung)
  return {
    schulter: [x(Bk.s - 2), 86.8] as Pt,
    mitte: [x(Bk.s + 5.4 - 1.5 * vor + 0.7 * zurueck), 96.5 - 1.9 * vor * vor - 0.8 * zurueck * zurueck] as Pt,
    gelenk: [x(Bk.s + 6.3 - 3.6 * vor + 1.9 * zurueck), 108.6 - 5.4 * vor * vor - 2.4 * zurueck * zurueck] as Pt,
    /** Größe von Arm und Hand (Tiefe) */
    mass: 1 + 0.08 * schwung,
  }
}

/** Winkender Arm (rechts im Bild): Oberarm bis zum Ellbogen, Unterarm nach oben */
export function winkPunkte(Bk: Koerper) {
  const x = (d: number) => 60 + d
  return {
    schulter: [x(Bk.s - 2), 86.8] as Pt,
    oberMitte: [x(Bk.s + 4.6), 92.6] as Pt,
    ellbogen: [x(Bk.s + 10.4), 93.2] as Pt,
    unterMitte: [x(Bk.s + 16.4), 88] as Pt,
    gelenk: [x(Bk.s + 18), 78] as Pt,
  }
}

// ===== KI START: Hand heben zum Winken =====
const minus = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]]
const richtungGrad = (v: Pt) => (Math.atan2(v[1], v[0]) * 180) / Math.PI
const kurzerWinkel = (w: number) => ((((w + 180) % 360) + 360) % 360) - 180
function drehePunkt(p: Pt, um: Pt, grad: number): Pt {
  const w = (grad * Math.PI) / 180
  const [dx, dy] = minus(p, um)
  return [um[0] + dx * Math.cos(w) - dy * Math.sin(w), um[1] + dx * Math.sin(w) + dy * Math.cos(w)]
}
const sanft = (v: number) => {
  const x = Math.min(Math.max(v, 0), 1)
  return x * x * (3 - 2 * x)
}
/** 2×2-Matrix [a c; b d] und Verschiebung so, dass `um` fest bleibt, als SVG-transform */
function matrixUm([a, b, c, d]: [number, number, number, number], um: Pt) {
  const e = um[0] - (a * um[0] + c * um[1])
  const g = um[1] - (b * um[0] + d * um[1])
  return `matrix(${f4(a)} ${f4(b)} ${f4(c)} ${f4(d)} ${f(e)} ${f(g)})`
}
/** Streckung um `laengs` in Richtung u (Einheitsvektor) und um `quer` quer dazu, als [a b c d] */
function streckung(u: Pt, laengs: number, quer = 1): [number, number, number, number] {
  const q = laengs - quer
  return [quer + q * u[0] * u[0], q * u[0] * u[1], q * u[0] * u[1], quer + q * u[1] * u[1]]
}
/** Produkt zweier 2×2-Matrizen [a b c d] (erst n, dann m) */
function mal([a, b, c, d]: [number, number, number, number], [e, g, h, k]: [number, number, number, number]): [number, number, number, number] {
  return [a * e + c * g, b * e + d * g, a * h + c * k, b * h + d * k]
}
const drehung = (grad: number): [number, number, number, number] => {
  const w = (grad * Math.PI) / 180
  return [Math.cos(w), Math.sin(w), -Math.sin(w), Math.cos(w)]
}

/**
 * Wie der Winkarm gedreht und verkürzt werden muss, damit er genau wie der hängende Arm liegt:
 * Oberarm entlang des hängenden Oberarms, Hand an derselben Stelle. Der Unterarm des Winkarms ist länger als der
 * hängende; er zeigt darum am Anfang schräg zum Betrachter und wird verkürzt gezeichnet.
 */
function winkStart(Bk: Koerper) {
  const W = winkPunkte(Bk)
  const R = armPunkte(Bk, 1)
  const knick = teilKurve(R.schulter, R.mitte, R.gelenk, 0, 0.5)[2]
  const schulter = kurzerWinkel(richtungGrad(minus(knick, W.schulter)) - richtungGrad(minus(W.ellbogen, W.schulter)))
  const ellbogen = drehePunkt(W.ellbogen, W.schulter, schulter)
  const unterarm = minus(W.gelenk, W.ellbogen)
  const ziel = minus(R.gelenk, ellbogen)
  return {
    schulter,
    ellbogen: kurzerWinkel(richtungGrad(ziel) - (richtungGrad(unterarm) + schulter)),
    laenge: Math.hypot(ziel[0], ziel[1]) / Math.hypot(unterarm[0], unterarm[1]),
  }
}

/** Gerade zwischen Stützstellen (xs fallend) */
function stuetz(x: number, xs: number[], ys: number[]) {
  if (x >= xs[0]) return ys[0]
  for (let i = 1; i < xs.length; i++) {
    if (x >= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (xs[i - 1] - x)) / (xs[i - 1] - xs[i])
  }
  return ys[ys.length - 1]
}

/**
 * Hand heben zum Winken (nach dem Hereinlaufen). h = 0: Der Arm hängt wie in Ruhe, die Faust an derselben Stelle;
 * h = 1: Winkhaltung (über 1, wenn die Feder nachschwingt). Der Oberarm hebt sich zügig, der Unterarm klappt etwas
 * später hoch und zeigt dabei zum Betrachter: Er ist am kürzesten, wenn er im Bild waagrecht liegt (echtes 3D statt
 * eines ausgestreckten Arms); das Handgelenk knickt dabei schon nach oben. Gleich am Anfang öffnet sich die Faust:
 * Die offene Hand blendet über der Faust ein, danach verschwindet die Faust.
 * Der Winkarm ist anders gebaut als der hängende (Ellbogen, Unterarm). Damit beim Wechsel nichts springt, liegt am
 * Anfang der hängende Arm genau wie vorher obenauf und blendet aus, während der Winkarm darunter einblendet.
 * Ergebnis: SVG-transforms für die Gruppe um die Schulter, den Unterarm (dreht um den Ellbogen, verkürzt) und die
 * Hand (hebt die Verkürzung wieder auf, die Hand bleibt gleich groß), dazu die Deckkraft von Winkarm, hängendem Arm,
 * Faust und offener Hand.
 */
export function winkHub(Bk: Koerper, h: number) {
  if (h >= 1 && h < 1.0005) return { schulter: undefined, unterarm: undefined, hand: undefined, arm: 1, haengend: 0, faust: 0, offen: 1 }
  const P = winkPunkte(Bk)
  const s = winkStart(Bk)
  const k = Math.min(Math.max(h, 0), 1)
  const hSchulter = h >= 1 ? h : 1 - Math.pow(1 - k, 1.5)
  const hEllbogen = h >= 1 ? h : Math.pow(k, 1.1)
  const l = Math.hypot(...minus(P.gelenk, P.ellbogen))
  const u: Pt = [(P.gelenk[0] - P.ellbogen[0]) / l, (P.gelenk[1] - P.ellbogen[1]) / l]
  // Richtung des Unterarms im Bild (Grad): hängend ≈ 80, waagrecht 0, Winkhaltung ≈ −63
  const oben = richtungGrad(u)
  const winkel = oben + s.schulter * (1 - hSchulter) + s.ellbogen * (1 - hEllbogen)
  const unten = oben + s.schulter + s.ellbogen
  const laenge = stuetz(winkel, [unten, 35, 0, -30, oben + 12, oben], [s.laenge, 0.47, 0.42, 0.6, 0.92, 1])
  // Am Anfang schlanker (wie der hängende Unterarm), das Handgelenk knickt nach oben, solange der Unterarm flach liegt
  const quer = stuetz(winkel, [unten, 35, 0], [0.84, 0.93, 1])
  const knick = stuetz(winkel, [unten, 40, 0, -35, oben], [0, -20, -34, -14, 0])
  const S = streckung(u, laenge, quer)
  return {
    schulter: `rotate(${f(s.schulter * (1 - hSchulter))} ${f(P.schulter[0])} ${f(P.schulter[1])})`,
    unterarm: matrixUm(mal(drehung(s.ellbogen * (1 - hEllbogen)), S), P.ellbogen),
    hand: laenge < 0.9995 || quer < 0.9995 || knick ? matrixUm(mal(streckung(u, 1 / laenge, 1 / quer), drehung(knick)), P.gelenk) : undefined,
    arm: sanft(k / 0.08),
    haengend: 1 - sanft((k - 0.03) / 0.17),
    faust: 1 - sanft((k - 0.15) / 0.17),
    offen: sanft(k / 0.18),
  }
}
// ===== KI ENDE: Hand heben zum Winken =====

// ---------------------------------------------------------------------------
// Hände
// Eigene Koordinaten jeder Hand: Handgelenk bei (0, 0), +y zu den Fingerspitzen, +x zur Außenseite
// (Handrücken bzw. kleiner Finger), der Daumen liegt bei −x. Immer gleich viele Punkte, damit die Hand
// beim Wechsel des Körperbaus und beim Gehen mit dem Arm mitwandert.
// ---------------------------------------------------------------------------

/** Lage einer Hand im Bild: Handgelenk, Richtung des Unterarms (u), Außenseite (n), Größe */
export type HandLage = { gelenk: Pt; u: Pt; n: Pt; mass: number }

/** Hand am Ende eines Unterarms von `von` nach `gelenk`; `aussen` = Bildseite des Handrückens (−1 links, 1 rechts) */
export function handLage(von: Pt, gelenk: Pt, aussen: -1 | 1, mass = 1): HandLage {
  const l = Math.hypot(gelenk[0] - von[0], gelenk[1] - von[1]) || 1
  const u: Pt = [(gelenk[0] - von[0]) / l, (gelenk[1] - von[1]) / l]
  const n: Pt = u[1] * aussen >= 0 ? [u[1], -u[0]] : [-u[1], u[0]]
  return { gelenk, u, n, mass }
}

/** Punkt aus Hand-Koordinaten ins Bild */
export function inHand(L: HandLage, [x, y]: Pt): Pt {
  return [r2(L.gelenk[0] + (x * L.n[0] + y * L.u[0]) * L.mass), r2(L.gelenk[1] + (x * L.n[1] + y * L.u[1]) * L.mass)]
}

/** Fläche mit Vorzeichen in SVG-Koordinaten; negativ = dieselbe Drehrichtung wie `glied` */
function flaeche(pts: Pt[]) {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    s += x1 * y2 - x2 * y1
  }
  return s / 2
}

/** Weiche Form in der Lage der Hand, immer in derselben Drehrichtung wie die Glieder (überlappt sauber mit dem Arm) */
function handUmriss(L: HandLage, lokal: Pt[]) {
  const pts = lokal.map((p) => inHand(L, p))
  return smoothClosed(flaeche(pts) > 0 ? pts.reverse() : pts)
}

/** Weiche Linie durch drei Punkte (Falte), in der Lage der Hand */
function handLinie(L: HandLage, a: Pt, c: Pt, b: Pt) {
  const [p, q, r] = [inHand(L, a), inHand(L, c), inHand(L, b)]
  return `M${f(p[0])} ${f(p[1])} Q${f(q[0])} ${f(q[1])} ${f(r[0])} ${f(r[1])}`
}

/**
 * Ruhende Hand von vorne: Fäustling im Knete-Stil. Schmales Handgelenk, dann klar breiter als der Unterarm (so liest
 * sie sich auch klein als Hand), unten rund eingerollte Finger. Der Daumen liegt innen als eigener runder Lappen,
 * seine Spitze reicht bis knapp unter eine weiche Kerbe zu den Fingern. Oben (y < 0) steckt die Hand im Ärmel
 * oder im Unterarm.
 */
const FAUST: Pt[] = [
  // Handrücken (außen): aus dem schmalen Handgelenk breit bis zu den Knöcheln
  [3.55, -2.4],
  [3.7, 0.4],
  [4.6, 3.0],
  [5.25, 6.0],
  // eingerollte Finger unten, breit und rund
  [5.05, 8.9],
  [4.0, 11.0],
  [2.0, 12.15],
  [-0.2, 12.1],
  [-1.95, 11.3],
  [-2.95, 10.25],
  // weiche, runde Kerbe, wo die Daumenspitze an den Fingern liegt (drei Punkte: keine Ecke)
  [-3.3, 9.55],
  [-3.72, 9.08],
  [-4.2, 9.38],
  // Daumen: runder Lappen nach innen, die runde Spitze zeigt nach unten
  [-4.85, 9.85],
  [-5.55, 9.05],
  [-5.95, 7.2],
  [-5.7, 4.9],
  [-4.85, 2.6],
  [-3.8, 0.4],
  [-3.35, -2.4],
  [0.15, -3.1],
]

/** Handgelenk am nackten Unterarm: so breit wie dessen Ende (`HANDGELENK`), damit die Kanten ohne Stufe in die Hand laufen */
export const HANDGELENK = 3.8

const FAUST_NACKT: Pt[] = FAUST.map((p, i, alle) => {
  const n = alle.length
  const breit: Record<number, Pt> = {
    0: [3.6, -2.6],
    1: [HANDGELENK, 0.3],
    [n - 3]: [-HANDGELENK - 0.05, 0.3],
    [n - 2]: [-3.6, -2.6],
    [n - 1]: [0.1, -3.2],
  }
  return breit[i] ?? p
})

/** Ruhende Hand: Umriss und eine kurze, weiche Falte, die von der Kerbe ein Stück am Daumen hochläuft */
export function faust(L: HandLage, nackt = false) {
  return {
    hand: handUmriss(L, nackt ? FAUST_NACKT : FAUST),
    daumen: handLinie(L, [-3.72, 8.8], [-3.45, 7.65], [-3.75, 6.4]),
  }
}

type Finger = { b: Pt; winkel: number; laenge: number; r: number; rSpitze?: number }

// Offene Hand, Handfläche zum Betrachter: vom kleinen Finger (außen) zum Zeigefinger, freundlich gespreizt
const FINGER: Finger[] = [
  { b: [3.8, 7.05], winkel: 21, laenge: 3.5, r: 1.14 },
  { b: [1.4, 7.9], winkel: 7.5, laenge: 4.6, r: 1.28 },
  { b: [-1.15, 8.15], winkel: -6, laenge: 5.0, r: 1.32 },
  { b: [-3.7, 7.6], winkel: -19.5, laenge: 4.3, r: 1.26 },
]
const DAUMEN: Finger = { b: [-3.15, 2.2], winkel: -62, laenge: 4.5, r: 1.78, rSpitze: 1.62 }

const achse = (w: number): Pt => [Math.sin((w * Math.PI) / 180), Math.cos((w * Math.PI) / 180)]
const seiteVon = (w: number): Pt => [Math.cos((w * Math.PI) / 180), -Math.sin((w * Math.PI) / 180)]
const plus = (a: Pt, b: Pt, k = 1): Pt => [a[0] + b[0] * k, a[1] + b[1] * k]

/** Kante eines Fingers (+1 = Außenseite, −1 = Innenseite) als Punkt und Richtung */
function kante(F: Finger, s: 1 | -1): [Pt, Pt] {
  return [plus(F.b, seiteVon(F.winkel), s * F.r), achse(F.winkel)]
}

/** Schnittpunkt zweier Geraden (Punkt + Richtung); bei fast parallelen Kanten die Mitte der Startpunkte */
function schnitt([p, u]: [Pt, Pt], [q, v]: [Pt, Pt]): Pt {
  const det = u[0] * -v[1] - u[1] * -v[0]
  if (Math.abs(det) < 1e-3) return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const t = ((q[0] - p[0]) * -v[1] - (q[1] - p[1]) * -v[0]) / det
  return plus(p, u, t)
}

/** Fingerkuppe als Halbkreis (5 Punkte) von der Außen- zur Innenkante */
function kuppe(F: Finger): Pt[] {
  const u = achse(F.winkel)
  const n = seiteVon(F.winkel)
  const r = F.rSpitze ?? F.r
  const t = plus(F.b, u, F.laenge)
  return [0, 45, 90, 135, 180].map((g) => {
    const w = (g * Math.PI) / 180
    return [t[0] + r * (Math.cos(w) * n[0] + Math.sin(w) * u[0]), t[1] + r * (Math.cos(w) * n[1] + Math.sin(w) * u[1])] as Pt
  })
}

/**
 * Tal zwischen zwei Fingerkanten a und b (Punkt + Richtung zur Kuppe hin): ein kleiner Kreisbogen (Radius r), der beide
 * Kanten berührt, statt einer Spitze an ihrem Schnittpunkt. Fünf Punkte: je ein Punkt weiter oben auf der Kante
 * (`vorA`, `vorB`, damit die Kurve ruhig in den Bogen läuft; die Abstände zwischen den Punkten dürfen nicht zu
 * ungleich sein, sonst schießt die Kurve über), die beiden Berührpunkte und dazwischen der tiefste Punkt.
 */
function tal(a: [Pt, Pt], b: [Pt, Pt], r: number, vorA: number, vorB = vorA): Pt[] {
  const s = schnitt(a, b)
  const m: Pt = [a[1][0] + b[1][0], a[1][1] + b[1][1]]
  const lm = Math.hypot(m[0], m[1]) || 1
  const w: Pt = [m[0] / lm, m[1] / lm]
  const halb = Math.max(Math.acos(Math.min(1, a[1][0] * b[1][0] + a[1][1] * b[1][1])) / 2, 0.02)
  const mitte = plus(s, w, r / Math.sin(halb))
  const beruehrt = r / Math.tan(halb)
  return [plus(s, a[1], beruehrt + vorA), plus(s, a[1], beruehrt), plus(mitte, w, -r), plus(s, b[1], beruehrt), plus(s, b[1], beruehrt + vorB)]
}

/** Offene Hand als EIN Umriss: runde Täler zwischen den Fingern und zum Daumen (keine Spitzen) */
const OFFENE_HAND: Pt[] = (() => {
  const pts: Pt[] = [
    [3.85, -2.2],
    [4.45, 1.6],
    [5.0, 4.9],
  ]
  FINGER.forEach((F, i) => {
    const u = achse(F.winkel)
    const n = seiteVon(F.winkel)
    if (i === 0) pts.push(plus(plus(F.b, n, F.r), u, F.laenge * 0.45))
    pts.push(...kuppe(F))
    if (i < FINGER.length - 1) pts.push(...tal(kante(F, -1), kante(FINGER[i + 1], 1), 0.24, 0.8))
    else pts.push(plus(plus(F.b, n, -F.r), u, F.laenge * 0.45))
  })
  // Tal zwischen Zeigefinger und Daumen (runder Bogen; zum kurzen Daumen hin nur ein kurzer Anlauf), dann Daumen und Handballen
  pts.push(...tal(kante(FINGER[FINGER.length - 1], -1), kante(DAUMEN, 1), 0.55, 1.1, 0.5))
  pts.push(...kuppe(DAUMEN))
  pts.push(plus(plus(DAUMEN.b, seiteVon(DAUMEN.winkel), -DAUMEN.r), achse(DAUMEN.winkel), DAUMEN.laenge * 0.45))
  pts.push([-4.3, 0.4], [-3.85, -2.2], [0, -2.9])
  return pts.map(([x, y]) => [r2(x), r2(y)] as Pt)
})()

/** Wie bei der ruhenden Hand: am nackten Unterarm ein breiteres Handgelenk */
const OFFENE_HAND_NACKT: Pt[] = OFFENE_HAND.map((p, i, alle) => {
  const n = alle.length
  const breit: Record<number, Pt> = { 0: [3.6, -2.4], 1: [4.4, 1.0], [n - 3]: [-4.35, 0.6], [n - 2]: [-3.6, -2.4], [n - 1]: [0, -3.0] }
  return breit[i] ?? p
})

/**
 * Winkende Hand: nur der Umriss. (Eine Linie am Daumenballen wirkte in groß wie eine Narbe; die Form allein liest
 * sich schon klar als offene Hand.)
 */
export function offeneHand(L: HandLage, nackt = false) {
  return { hand: handUmriss(L, nackt ? OFFENE_HAND_NACKT : OFFENE_HAND) }
}

/**
 * Nackter Unterarm und Hand als EIN Umriss: Die Kanten des Unterarms laufen ohne Knick in die Hand über.
 * (Zwei übereinandergelegte Formen hätten am Handgelenk eine kleine Kerbe.) Der Teil der Hand im Unterarm fällt weg.
 */
function armUndHand(a: Pt, c: Pt, b: Pt, ra: number, rb: number, L: HandLage, lokal: Pt[]) {
  const g = gliedPunkte(a, c, b, ra, rb)
  const hand = lokal.filter(([, y]) => y >= 0).map((p) => inHand(L, p))
  // Die Hand beginnt auf der Seite, auf der die linke Kante des Unterarms endet
  const ende = g.links[g.links.length - 1]
  const abstand = (p: Pt) => Math.hypot(p[0] - ende[0], p[1] - ende[1])
  if (abstand(hand[hand.length - 1]) < abstand(hand[0])) hand.reverse()
  // Die Kantenpunkte genau am Handgelenk entfallen: Sie lägen zu nah am ersten Punkt der Hand,
  // und die Kurve bekäme dort einen kleinen Knick. So läuft die Kante gleichmäßig in die Hand.
  const links = g.links.slice(0, -1)
  const rechts = g.rechts.slice(0, -1).reverse()
  return smoothClosed([...links, ...hand, ...rechts, ...g.kappe(0, ra, -1, false)])
}

/** Hängender nackter Arm mit ruhender Hand */
export function armMitFaust(a: Pt, c: Pt, b: Pt, ra: number, rb: number, L: HandLage) {
  return armUndHand(a, c, b, ra, rb, L, FAUST_NACKT)
}

/** Nackter Unterarm mit winkender Hand */
export function armMitOffenerHand(a: Pt, c: Pt, b: Pt, ra: number, rb: number, L: HandLage) {
  return armUndHand(a, c, b, ra, rb, L, OFFENE_HAND_NACKT)
}

// ---------------------------------------------------------------------------
// Gehen
// Die Figur schaut nach vorne. Ein Schritt ist darum vor allem ein Heben: Knie und Fuß kommen zum
// Betrachter (der Fuß steigt, das Bein wird kürzer und etwas breiter), der Standfuß bleibt am Boden.
// Dazu Gewicht über das Standbein, Wippen (am tiefsten beim Aufsetzen), Arme gegengleich, Kopf und Haar
// schwingen leicht nach. Alles ist eine reine Rechnung aus dem Takt, damit man jede Haltung auch still
// zeichnen kann (Prüfbilder) und der Browser sie ohne React in jedem Bild setzt.
//
// Gehen mit Weg (`Laufplan`, z. B. beim Hereinlaufen): Die Figur macht Seitschritte. Der Fuß in
// Laufrichtung tritt zuerst, der andere setzt nach; so kreuzen sich die Beine nie. Ein Fuß am Boden
// bleibt GENAU an seiner Stelle, während der Körper weiterzieht: Seine Lage in der Figur gleicht den Weg
// aus, den der Körper seit dem Aufsetzen gemacht hat (kein Rutschen). Der erste und der letzte Schritt
// sind halb so lang (anlaufen und abbremsen), danach stehen beide Füße wieder in der Ruhelage.
// ---------------------------------------------------------------------------

/** Stärken bei voller Kraft (Einheiten der Zeichenfläche bzw. Grad) */
export const GANG = {
  /** Sekunden für einen Doppelschritt, wenn die Figur auf der Stelle geht */
  takt: 0.66,
  hub: 7.2,
  wippen: 1.8,
  schwanken: 1.25,
  neigen: 2.3,
  lehnen: 1.6,
  blick: 2.4,
  schub: 1.8,
  /** Anteil je Schritt, in dem beide Füße am Boden sind */
  doppel: 0.05,
}

export type BeinPhase = {
  /** Fuß über dem Boden */
  hub: number
  /** Fußspitze in Grad (+ = nach unten) */
  spitze: number
  /** Fuß seitlich zur Ruhelage (in Laufrichtung) */
  seitlich: number
  /** 0 … 1, wie nah Knie und Fuß zum Betrachter kommen */
  naehe: number
}

export type GangPose = {
  /** Oberkörper: Verschiebung, Neigung (Grad, um die Hüftmitte) und Stauchung beim Aufsetzen */
  rumpf: { x: number; y: number; dreh: number; stauch: number }
  /** Kopf zusätzlich zum Oberkörper (Neigung um den Hals) */
  kopf: { y: number; dreh: number }
  /** Haar hinten schwingt nach (Grad) */
  haar: number
  /** Gesicht schaut in die Laufrichtung */
  blick: number
  beine: { l: BeinPhase; r: BeinPhase }
  /** Armschwung −1 … 1 (1 = zum Betrachter) */
  arme: { l: number; r: number }
}

const STEHT: BeinPhase = { hub: 0, spitze: 0, seitlich: 0, naehe: 0 }
export const RUHE: GangPose = {
  rumpf: { x: 0, y: 0, dreh: 0, stauch: 0 },
  kopf: { y: 0, dreh: 0 },
  haar: 0,
  blick: 0,
  beine: { l: STEHT, r: STEHT },
  arme: { l: 0, r: 0 },
}

const bruch = (v: number) => v - Math.floor(v)
const TAU = Math.PI * 2

/** Ein Bein; p = eigener Takt (0 = beide Füße am Boden, kurz danach hebt dieses Bein ab); schub = Weg des Fußes in der Figur */
function beinPhase(p: number, kraft: number, schub: number): BeinPhase {
  const d = GANG.doppel
  if (p < d || p > 0.5 - d) {
    // Standbein: Der Fuß bleibt am Boden und wandert gegen die Laufrichtung (er stößt den Körper weiter)
    const s = bruch(p - (0.5 - d)) / (0.5 + 2 * d)
    return { hub: 0, spitze: 0, seitlich: schub * (1 - 2 * s), naehe: 0 }
  }
  const t = (p - d) / (0.5 - 2 * d)
  // Fuß steigt zügig und setzt etwas sanfter auf
  const bogen = Math.sin(Math.PI * Math.pow(t, 0.82))
  return { hub: GANG.hub * kraft * bogen, spitze: 7 * kraft * Math.sin(TAU * t), seitlich: -schub * Math.cos(Math.PI * t), naehe: kraft * bogen }
}

/** Gehen mit Weg: so viele Schritte, so lang (Einheiten der Zeichenfläche). Der Körper kommt (schritte − 1) · schritt weit. */
export type Laufplan = { schritte: number; schritt: number }

/**
 * Weg des Körpers nach `takt` Doppelschritten (0 … (schritte − 1) · schritt): im ersten Schritt aus dem Stand
 * anlaufen, dann gleichmäßig, im letzten Schritt bis zum Stillstand abbremsen (ohne Knick im Tempo).
 */
export function laufStrecke(takt: number, { schritte: n, schritt: s }: Laufplan) {
  const ende = n / 2
  const t = Math.min(Math.max(takt, 0), ende)
  if (t <= 0.5) return 2 * s * t * t
  if (t >= ende - 0.5) return (n - 1) * s - 2 * s * (ende - t) * (ende - t)
  return 2 * s * t - 0.5 * s
}

/** Unterwegs steht der vordere Fuß etwas weiter vorn, der hintere etwas weiter hinten (Anteil der Schrittlänge):
 *  So schließen die Füße beim Nachsetzen nicht ganz (die Beine kreuzen sich nicht) und öffnen sich nicht zu weit. */
const SPREIZ = 0.25

/**
 * Wo ein Fuß am Boden steht bzw. gerade hinschwingt (Weg in Laufrichtung ab seiner Ruhelage beim Losgehen).
 * fuss 0 tritt zuerst (Schritte 0, 2, 4 …), fuss 1 setzt nach (1, 3, 5 …). Schritt k landet bei (k + 1) · schritt
 * (vorderer Fuß etwas davor, hinterer etwas dahinter), die letzten beiden Schritte bei (schritte − 1) · schritt:
 * Dort steht der Körper am Ende, beide Füße in Ruhelage.
 */
export function fussStrecke(takt: number, fuss: 0 | 1, { schritte: n, schritt: s }: Laufplan) {
  const d = GANG.doppel
  const b = (fuss === 0 ? SPREIZ : -SPREIZ) * s
  const ziel = (k: number) => (k < 0 ? 0 : k >= n - 2 ? (n - 1) * s : (k + 1) * s + b)
  let stand = 0
  for (let k = fuss; k < n; k += 2) {
    const ab = k / 2 + d
    const auf = k / 2 + 0.5 - d
    if (takt <= ab) return stand
    if (takt < auf) {
      // In der Luft: sanft los und sanft auf (am Boden steht der Fuß still)
      const u = (takt - ab) / (auf - ab)
      return stand + (ziel(k) - stand) * (1 - Math.cos(Math.PI * u)) / 2
    }
    stand = ziel(k)
  }
  return stand
}

/**
 * Haltung beim Gehen.
 * takt: Doppelschritte (läuft beliebig weiter; 0 und 0,5 = beide Füße am Boden, dazwischen schwingt ein Bein)
 * kraft: 0 = steht still, 1 = volles Gehen (beim Anlaufen und Abbremsen dazwischen)
 * richtung: Laufrichtung im Bild (−1 nach links, 1 nach rechts, 0 auf der Stelle)
 * plan: Gehen mit Weg (siehe oben). Dann tritt der Fuß in Laufrichtung zuerst, und die Füße am Boden stehen fest.
 */
export function gangPose(takt: number, kraft = 1, richtung = 0, plan?: Laufplan): GangPose {
  if (kraft <= 0) return RUHE
  const mitWeg = !!plan && richtung !== 0
  // v = 1: das linke Bein schwingt im ersten Halbtakt (auf der Stelle); mit Weg nach rechts das rechte
  const v = mitWeg && richtung > 0 ? -1 : 1
  const p = bruch(takt)
  const s = v * Math.sin(TAU * p)
  const tief = 1 - Math.abs(s) // 1 beim Aufsetzen, 0 in der Mitte eines Schritts
  const nach = (verzug: number) => v * Math.sin(TAU * (p - verzug))
  const schub = mitWeg ? 0 : GANG.schub * kraft * richtung
  const vorn = beinPhase(p, kraft, schub)
  const hinten = beinPhase(bruch(p + 0.5), kraft, schub)
  if (mitWeg) {
    // Lage des Fußes in der Figur = wo er am Boden steht − wie weit der Körper schon ist
    const koerper = laufStrecke(takt, plan)
    vorn.seitlich = richtung * (fussStrecke(takt, 0, plan) - koerper)
    hinten.seitlich = richtung * (fussStrecke(takt, 1, plan) - koerper)
  }
  const arm = kraft * Math.cos(TAU * p)
  return {
    rumpf: {
      x: GANG.schwanken * kraft * s,
      y: GANG.wippen * kraft * tief,
      dreh: GANG.neigen * kraft * s + GANG.lehnen * kraft * richtung,
      stauch: 0.018 * kraft * tief * tief * tief,
    },
    kopf: { y: 0.45 * kraft * (1 - Math.abs(nach(0.05))), dreh: 0.4 * GANG.neigen * kraft * nach(0.07) },
    haar: -0.9 * GANG.neigen * kraft * nach(0.13),
    blick: GANG.blick * kraft * richtung,
    beine: v > 0 ? { l: vorn, r: hinten } : { l: hinten, r: vorn },
    arme: { l: v * arm, r: -v * arm },
  }
}

/** Drehpunkt des Oberkörpers (Hüftmitte) und des Kopfes (Hals) */
const HUEFTE: Pt = [60, 112]
const HALS: Pt = [60, 76]
/** Zahl mit vier Stellen (für Maßstäbe nahe 1) */
const f4 = (v: number) => String(Math.round(v * 10000) / 10000)

/** Oberkörper beim Gehen als SVG-transform (undefined = Ruhe) */
export function rumpfTransform(P: GangPose) {
  const { x, y, dreh, stauch } = P.rumpf
  if (!x && !y && !dreh && !stauch) return undefined
  const [hx, hy] = HUEFTE
  const st = stauch ? ` translate(${hx} ${hy}) scale(${f4(1 + stauch * 0.5)} ${f4(1 - stauch)}) translate(${-hx} ${-hy})` : ""
  return `translate(${f(x)} ${f(y)}) rotate(${f(dreh)} ${hx} ${hy})${st}`
}

/** Kopf beim Gehen (zusätzlich zum Oberkörper) */
export function kopfTransform(P: GangPose) {
  const { y, dreh } = P.kopf
  if (!y && !dreh) return undefined
  return `translate(0 ${f(y)}) rotate(${f(dreh)} ${HALS[0]} ${HALS[1]})`
}

/** Haar hinter dem Körper: folgt Oberkörper und Kopf und schwingt um den Scheitel (T) nach */
export function haarTransform(P: GangPose, T: number) {
  const teile = [rumpfTransform(P), kopfTransform(P), P.haar ? `rotate(${f(P.haar)} 60 ${f(T)})` : undefined].filter(Boolean)
  return teile.length ? teile.join(" ") : undefined
}

export function blickTransform(P: GangPose) {
  return P.blick ? `translate(${f(P.blick)} 0)` : undefined
}

/** Wo ein Punkt des Oberkörpers beim Gehen landet (gleiche Rechnung wie `rumpfTransform`) */
function rumpfPunkt(P: GangPose, [px, py]: Pt): Pt {
  const { x, y, dreh, stauch } = P.rumpf
  const dx = (px - HUEFTE[0]) * (1 + stauch * 0.5)
  const dy = (py - HUEFTE[1]) * (1 - stauch)
  const w = (dreh * Math.PI) / 180
  return [HUEFTE[0] + dx * Math.cos(w) - dy * Math.sin(w) + x, HUEFTE[1] + dx * Math.sin(w) + dy * Math.cos(w) + y]
}

/**
 * Bein beim Gehen in Bild-Koordinaten (die Beine hängen nicht im Oberkörper, damit der Standfuß am Boden bleibt):
 * Hüfte folgt dem Oberkörper, der Fuß hebt sich. Je kürzer das Bein dadurch wird, desto mehr beugt sich das Knie
 * nach außen; das gehobene Bein ist etwas breiter (näher am Betrachter).
 */
export function beinLage(Bk: Koerper, seite: -1 | 1, P: GangPose, hubMass = 1) {
  const ruhe = beinPunkte(Bk, seite)
  const b0 = seite < 0 ? P.beine.l : P.beine.r
  // hubMass < 1: kleinere Schritte (im Rock, damit der Schuh nicht unter dem Saum verschwindet)
  const b = hubMass === 1 ? b0 : { ...b0, hub: b0.hub * hubMass, naehe: b0.naehe * hubMass }
  if (P === RUHE) return { ...ruhe, breite: 1, schuh: undefined as string | undefined }
  const huefte = rumpfPunkt(P, ruhe.huefte)
  const fuss: Pt = [ruhe.fuss[0] + b.seitlich - seite * 0.9 * b.naehe, ruhe.fuss[1] - b.hub]
  const l0 = Math.hypot(ruhe.fuss[0] - ruhe.huefte[0], ruhe.fuss[1] - ruhe.huefte[1])
  const l = Math.hypot(fuss[0] - huefte[0], fuss[1] - huefte[1])
  const beuge = seite * 8 * Math.max(0, (l0 - l) / l0)
  const knie: Pt = [
    ruhe.knie[0] + (huefte[0] + fuss[0] - ruhe.huefte[0] - ruhe.fuss[0]) / 2 + beuge,
    ruhe.knie[1] + (huefte[1] + fuss[1] - ruhe.huefte[1] - ruhe.fuss[1]) / 2,
  ]
  const [ax, ay] = ruhe.fuss
  const dx = fuss[0] - ax
  const dy = fuss[1] - ay
  const dreh = seite * b.spitze
  const mass = 1 + 0.05 * b.naehe
  const schuh =
    dx || dy || dreh
      ? `translate(${f(dx)} ${f(dy)}) rotate(${f(dreh)} ${f(ax)} ${f(ay)}) translate(${f(ax)} ${f(ay)}) scale(${f4(mass)}) translate(${f(-ax)} ${f(-ay)})`
      : undefined
  return {
    huefte: [r2(huefte[0]), r2(huefte[1])] as Pt,
    knie: [r2(knie[0]), r2(knie[1])] as Pt,
    fuss: [r2(fuss[0]), r2(fuss[1])] as Pt,
    breite: 1 + 0.07 * b.naehe,
    schuh,
  }
}

/** Bodenschatten: wandert mit dem Gewicht, wird kleiner, wenn ein Fuß in der Luft ist */
export function schattenTransform(P: GangPose) {
  const n = Math.max(P.beine.l.naehe, P.beine.r.naehe)
  const x = P.rumpf.x * 0.5
  if (!x && !n) return undefined
  return `translate(${f(60 + x)} 0) scale(${f4(1 - 0.05 * n)} 1) translate(-60 0)`
}

export function beinPunkte(Bk: Koerper, seite: -1 | 1) {
  const x = (d: number) => 60 + seite * d
  return {
    huefte: [x(Bk.huefte), 112.5] as Pt,
    knie: [x(Bk.huefte + 1.3), 127] as Pt,
    fuss: [x(Bk.huefte + 2.4), 141] as Pt,
  }
}

// ---------------------------------------------------------------------------
// Schuhe (ax = Mitte des Knöchels; seite −1 = linker Fuß im Bild, die Spitze zeigt nach außen)
// ---------------------------------------------------------------------------

export type SchuhForm = {
  /** Dunkle Öffnung hinter dem Bein */
  oeffnung: { cx: number; cy: number; rx: number; ry: number }
  /** Obermaterial (liegt vor dem Bein) */
  schaft: string
  sohle: string
  /** Rand der Öffnung vorne */
  kragen: string
  /** Helle Zierlinien (Schnürsenkel) */
  linien: string[]
  /** Dunkle Nähte */
  naehte: string[]
  /** Dunkle Zierflächen (Stulpe, Riegel) */
  flaechen: string[]
}

export function schuhForm(art: AvatarConfig["schuhe"], ax: number, seite: -1 | 1): SchuhForm {
  const X = (d: number) => f(ax + seite * d)
  const B = BODEN
  const y = (d: number) => f(B - d)
  if (art === "stiefel") {
    return {
      oeffnung: { cx: ax, cy: B - 23.2, rx: 6.4, ry: 1.9 },
      schaft: `M${X(-7.4)} ${y(3.2)} C${X(-7.9)} ${y(9)} ${X(-7.2)} ${y(16)} ${X(-7)} ${y(22.4)} C${X(-7)} ${y(23.6)} ${X(-6.1)} ${y(24.2)} ${X(-4.9)} ${y(24.2)} L${X(5)} ${y(24.2)} C${X(6.2)} ${y(24.2)} ${X(7)} ${y(23.6)} ${X(7)} ${y(22.4)} C${X(7)} ${y(18)} ${X(7.4)} ${y(13.6)} ${X(9.8)} ${y(11.6)} C${X(13.6)} ${y(10.6)} ${X(17.6)} ${y(8.6)} ${X(18)} ${y(5.2)} C${X(18.1)} ${y(4.2)} ${X(17.9)} ${y(3.6)} ${X(17.5)} ${y(3.2)} Z`,
      sohle: `M${X(-8.3)} ${y(2.9)} C${X(-8.3)} ${y(3.8)} ${X(-7.7)} ${y(4.4)} ${X(-6.9)} ${y(4.4)} L${X(17.2)} ${y(4.4)} C${X(18.6)} ${y(4.4)} ${X(19.3)} ${y(3.4)} ${X(19.3)} ${y(2.1)} C${X(19.3)} ${y(0.8)} ${X(18.5)} ${y(0)} ${X(17.2)} ${y(0)} L${X(-6.9)} ${y(0)} C${X(-7.8)} ${y(0)} ${X(-8.3)} ${y(0.6)} ${X(-8.3)} ${y(1.4)} Z`,
      kragen: `M${X(-7)} ${y(22.6)} C${X(-4)} ${y(21.2)} ${X(4)} ${y(21.2)} ${X(7)} ${y(22.6)}`,
      linien: [],
      naehte: [`M${X(9.6)} ${y(4.6)} C${X(9.4)} ${y(7.2)} ${X(11)} ${y(9)} ${X(13.4)} ${y(9.3)}`],
      flaechen: [
        `M${X(-7.1)} ${y(20.2)} C${X(-4)} ${y(19)} ${X(4)} ${y(19)} ${X(7.1)} ${y(20.2)} L${X(7)} ${y(22.4)} C${X(7)} ${y(23.6)} ${X(6.2)} ${y(24.2)} ${X(5)} ${y(24.2)} L${X(-4.9)} ${y(24.2)} C${X(-6.1)} ${y(24.2)} ${X(-7)} ${y(23.6)} ${X(-7)} ${y(22.4)} Z`,
      ],
    }
  }
  if (art === "slipper") {
    return {
      oeffnung: { cx: ax - seite * 0.1, cy: B - 9.8, rx: 6.5, ry: 2 },
      schaft: `M${X(-7.2)} ${y(2.6)} C${X(-8)} ${y(5.4)} ${X(-7.6)} ${y(8.2)} ${X(-6.6)} ${y(9.9)} C${X(-4.4)} ${y(7.9)} ${X(3.8)} ${y(7.9)} ${X(6.5)} ${y(10)} C${X(9.6)} ${y(9.8)} ${X(14)} ${y(8.6)} ${X(16.4)} ${y(6.2)} C${X(17.6)} ${y(5)} ${X(17.6)} ${y(3.4)} ${X(16.9)} ${y(2.6)} Z`,
      sohle: `M${X(-8.1)} ${y(1.9)} C${X(-8.1)} ${y(2.7)} ${X(-7.5)} ${y(3.1)} ${X(-6.8)} ${y(3.1)} L${X(16.6)} ${y(3.1)} C${X(17.9)} ${y(3.1)} ${X(18.6)} ${y(2.4)} ${X(18.6)} ${y(1.5)} C${X(18.6)} ${y(0.6)} ${X(17.8)} ${y(0)} ${X(16.6)} ${y(0)} L${X(-6.8)} ${y(0)} C${X(-7.6)} ${y(0)} ${X(-8.1)} ${y(0.4)} ${X(-8.1)} ${y(1.1)} Z`,
      kragen: `M${X(-6.6)} ${y(9.9)} C${X(-4.4)} ${y(7.9)} ${X(3.8)} ${y(7.9)} ${X(6.5)} ${y(10)}`,
      linien: [],
      naehte: [],
      flaechen: [`M${X(5.4)} ${y(8.9)} C${X(7)} ${y(9.8)} ${X(9.6)} ${y(9.7)} ${X(11.4)} ${y(9.1)} L${X(12.8)} ${y(5.6)} C${X(10.4)} ${y(6.4)} ${X(7.8)} ${y(6.3)} ${X(6.2)} ${y(5.5)} Z`],
    }
  }
  // Sneaker: hohe, runde Kappe, dicke Sohle
  return {
    oeffnung: { cx: ax + seite * 0.1, cy: B - 13.5, rx: 6.5, ry: 2.1 },
    schaft: `M${X(-7.3)} ${y(3.2)} C${X(-8.3)} ${y(7)} ${X(-7.9)} ${y(10.8)} ${X(-6.7)} ${y(13.7)} C${X(-4.4)} ${y(11.3)} ${X(3.8)} ${y(11.3)} ${X(6.5)} ${y(13.8)} C${X(8.8)} ${y(13.2)} ${X(10.6)} ${y(11.6)} ${X(12.4)} ${y(10.2)} C${X(16)} ${y(9.4)} ${X(18.6)} ${y(6.6)} ${X(17.8)} ${y(3.2)} Z`,
    sohle: `M${X(-8.3)} ${y(2.9)} C${X(-8.3)} ${y(3.7)} ${X(-7.7)} ${y(4.2)} ${X(-7)} ${y(4.2)} L${X(17)} ${y(4.2)} C${X(18.6)} ${y(4.2)} ${X(19.4)} ${y(3.3)} ${X(19.4)} ${y(2.1)} C${X(19.4)} ${y(0.8)} ${X(18.5)} ${y(0)} ${X(17)} ${y(0)} L${X(-6.8)} ${y(0)} C${X(-7.8)} ${y(0)} ${X(-8.3)} ${y(0.6)} ${X(-8.3)} ${y(1.4)} Z`,
    kragen: `M${X(-6.7)} ${y(13.7)} C${X(-4.4)} ${y(11.3)} ${X(3.8)} ${y(11.3)} ${X(6.5)} ${y(13.8)}`,
    linien: [
      // Schnürsenkel
      `M${X(6.6)} ${y(9.4)} L${X(8.9)} ${y(12.2)}`,
      `M${X(9.2)} ${y(7.9)} L${X(11.5)} ${y(10.6)}`,
    ],
    // Kappe vorne
    naehte: [`M${X(11.2)} ${y(4.5)} C${X(10.8)} ${y(6.4)} ${X(12.2)} ${y(8.2)} ${X(14.3)} ${y(8.6)}`],
    flaechen: [],
  }
}
