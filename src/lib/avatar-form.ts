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
  return smoothClosed([...links, ...kappe(1, rb, 1, ende === "flach"), ...rechts.reverse(), ...kappe(0, ra, -1, anfang === "flach")])
}

/** Leicht gebogene Linie quer über ein Glied an der Stelle t (Saum, Naht) */
export function querLinie(a: Pt, c: Pt, b: Pt, t: number, r: number) {
  const q = quad(a, c, b, t)
  const l: Pt = [q.x - q.ty * r, q.y + q.tx * r]
  const re: Pt = [q.x + q.ty * r, q.y - q.tx * r]
  return `M${f(l[0])} ${f(l[1])} Q${f(q.x + q.tx * r * 0.22)} ${f(q.y + q.ty * r * 0.22)} ${f(re[0])} ${f(re[1])}`
}

/** Hängender Arm: Schulter, Stützpunkt, Handgelenk und Handmitte */
export function armPunkte(Bk: Koerper, seite: -1 | 1) {
  const x = (d: number) => 60 + seite * d
  return {
    schulter: [x(Bk.s - 2), 86.8] as Pt,
    mitte: [x(Bk.s + 5.4), 96.5] as Pt,
    gelenk: [x(Bk.s + 6.3), 108.6] as Pt,
    hand: [x(Bk.s + 6.9), 113.4] as Pt,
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
    hand: [x(Bk.s + 18.8), 71.4] as Pt,
  }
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
