// Hilfe-Bot, Teil 3: das kleine Modell (ein „Mini-Sprachmodell“, das im Browser lernt).
//
// Zwei Verfahren arbeiten zusammen:
//
//  1. Ein kleines neuronales Netz mit einer Schicht (Softmax-Regression). Es bekommt die Frage als Merkmale (Wortstämme,
//     Wortpaare, Buchstaben-Dreier, Fragewort) und sagt für jedes Thema, wie wahrscheinlich es gemeint ist.
//     Es lernt beim ersten Öffnen des Bots selbst, aus den Beispielsätzen in wissen.ts. Die werden vorher „prozedural“
//     vervielfacht: mit Tippfehlern (vertauschte, fehlende, doppelte Buchstaben), weggelassenen Wörtern, einem „hallo“
//     davor oder „danke“ dahinter. So versteht es auch Fragen, die so nie in den Beispielen stehen. Das Lernen läuft in
//     kleinen Häppchen, damit die Seite dabei nicht hängt (meist unter einer Sekunde).
//
//  2. Eine klassische Volltextsuche (BM25) über dieselben Beispiele. Sie ist sofort da, auch bevor das Netz fertig ist,
//     und fängt ab, wenn eine Frage fast wörtlich einem Beispiel entspricht.
//
// Alles bleibt im Browser: kein Server, keine fremde KI, nichts wird gespeichert.

import { ABSICHTEN } from "@/lib/bot/wissen"
import { abstand, dreier, FRAGEWOERTER, FUELLWOERTER, hash, korrigiere, normalisiere, phonetik, stamm } from "@/lib/bot/sprache"

// ---------------------------------------------------------------------------
// Wortschatz (für die Tippfehler-Korrektur)
// ---------------------------------------------------------------------------

export type Wortschatz = { woerter: Set<string>; nachPhonetik: Map<string, string[]> }

let wortschatz: Wortschatz | null = null

/** Alle Wörter aus den Beispielen und Stichwörtern (normalisiert), dazu ihr Klang */
export function wortschatzVon(): Wortschatz {
  if (wortschatz) return wortschatz
  const woerter = new Set<string>()
  for (const a of ABSICHTEN) {
    for (const b of a.beispiele) for (const w of normalisiere(b).split(" ")) if (w.length >= 3) woerter.add(w)
    for (const s of a.stichwoerter ?? []) for (const w of s.split(" ")) if (w.length >= 3) woerter.add(w)
  }
  const nachPhonetik = new Map<string, string[]>()
  for (const w of woerter) {
    if (w.length < 5) continue
    const p = phonetik(w)
    nachPhonetik.set(p, [...(nachPhonetik.get(p) ?? []), w])
  }
  wortschatz = { woerter, nachPhonetik }
  return wortschatz
}

/** Normalisierte Frage, Tippfehler korrigiert (unbekannte Wörter auf das nächste bekannte Wort) */
export function verstehe(roh: string, zusatzWoerter: string[] = []) {
  const ws = wortschatzVon()
  const bekannt = zusatzWoerter.length ? new Set([...ws.woerter, ...zusatzWoerter]) : ws.woerter
  const normal = normalisiere(roh)
  const woerter = normal.split(" ").filter(Boolean)
  const korrigiert = woerter.map((w) => (FUELLWOERTER.has(w) ? w : korrigiere(w, bekannt, ws.nachPhonetik)))
  return { normal, korrigiert: korrigiert.join(" "), geaendert: korrigiert.some((w, i) => w !== woerter[i]) }
}

// ---------------------------------------------------------------------------
// Merkmale
// ---------------------------------------------------------------------------

const DIM = 1 << 13

/** Merkmale einer (korrigierten) Frage: Index → Gewicht, auf Länge 1 gebracht */
export function merkmale(korrigiert: string): Map<number, number> {
  const alle = korrigiert.split(" ").filter(Boolean)
  const frage = alle.filter((w) => FRAGEWOERTER.has(w))
  const inhalt = alle.filter((w) => !FUELLWOERTER.has(w)).map(stamm)
  const m = new Map<number, number>()
  const plus = (schluessel: string, wert: number) => {
    const i = hash(schluessel, DIM)
    m.set(i, (m.get(i) ?? 0) + wert)
  }
  for (const s of inhalt) {
    plus(`w:${s}`, 1)
    for (const d of dreier(s)) plus(`c:${d}`, 0.25)
  }
  for (let i = 0; i + 1 < inhalt.length; i++) plus(`b:${inhalt[i]}_${inhalt[i + 1]}`, 0.6)
  for (const f of frage) plus(`q:${f}`, 0.4)
  // Sehr kurze Fragen („hallo“, „danke“) brauchen das ganze Wort als Merkmal, auch wenn es ein Füllwort ist
  if (inhalt.length === 0) for (const w of alle) plus(`w:${w}`, 1)
  plus("bias:laenge:" + Math.min(inhalt.length, 6), 0.2)
  let laenge = 0
  for (const v of m.values()) laenge += v * v
  laenge = Math.sqrt(laenge) || 1
  for (const [k, v] of m) m.set(k, v / laenge)
  return m
}

// ---------------------------------------------------------------------------
// Beispiele vervielfachen (prozedural, mit festem Zufall: jedes Mal dasselbe Ergebnis)
// ---------------------------------------------------------------------------

function zufall(samen: number) {
  let s = samen >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VOKALE = "aeiou"

/** Ein Wort mit einem Tippfehler */
function vertippt(wort: string, r: () => number) {
  if (wort.length < 4) return wort
  const i = 1 + Math.floor(r() * (wort.length - 2))
  const art = Math.floor(r() * 4)
  if (art === 0) return wort.slice(0, i) + wort[i + 1] + wort[i] + wort.slice(i + 2) // vertauscht
  if (art === 1) return wort.slice(0, i) + wort.slice(i + 1) // fehlt
  if (art === 2) return wort.slice(0, i) + wort[i] + wort.slice(i) // doppelt
  const v = VOKALE.includes(wort[i]) ? VOKALE[Math.floor(r() * 5)] : wort[i]
  return wort.slice(0, i) + v + wort.slice(i + 1) // anderer Vokal
}

const DAVOR = ["hallo", "hey", "kurze frage", "sorry", "bitte", "ich hab eine frage", "frage"]
const DANACH = ["danke", "bitte", "lg", "pls", "?"]

/** Aus einem Beispiel mehrere Varianten machen */
function varianten(beispiel: string, r: () => number, anzahl: number, gruss: boolean): string[] {
  const aus = [beispiel]
  const woerter = beispiel.split(" ")
  for (let n = 0; n < anzahl; n++) {
    let w = [...woerter]
    const art = r()
    if (art < 0.45) {
      // Ein bis zwei Tippfehler
      const wie = 1 + Math.floor(r() * 2)
      for (let k = 0; k < wie; k++) {
        const i = Math.floor(r() * w.length)
        w[i] = vertippt(w[i], r)
      }
    } else if (art < 0.65 && w.length > 3) {
      // Ein Wort weglassen
      w.splice(Math.floor(r() * w.length), 1)
    } else if (art < 0.85 && !gruss) {
      // Begrüßung davor oder Dank dahinter (so schreiben viele)
      w = r() < 0.6 ? [...DAVOR[Math.floor(r() * DAVOR.length)].split(" "), ...w] : [...w, DANACH[Math.floor(r() * DANACH.length)]]
    } else if (w.length > 2) {
      // Zwei Nachbarwörter tauschen
      const i = Math.floor(r() * (w.length - 1))
      ;[w[i], w[i + 1]] = [w[i + 1], w[i]]
    }
    aus.push(w.join(" "))
  }
  return aus
}

// ---------------------------------------------------------------------------
// Das Netz
// ---------------------------------------------------------------------------

export type Netz = { klassen: string[]; gewichte: Float32Array; bias: Float32Array }

let netz: Netz | null = null
let lernen: Promise<Netz> | null = null

export const netzFertig = () => netz

/** Wahrscheinlichkeit je Thema (Softmax) */
export function vorhersage(n: Netz, m: Map<number, number>): Float32Array {
  const k = n.klassen.length
  const z = new Float32Array(k)
  for (let c = 0; c < k; c++) {
    let s = n.bias[c]
    const basis = c * DIM
    for (const [i, v] of m) s += n.gewichte[basis + i] * v
    z[c] = s
  }
  let max = -Infinity
  for (const v of z) if (v > max) max = v
  let summe = 0
  for (let c = 0; c < k; c++) {
    z[c] = Math.exp(z[c] - max)
    summe += z[c]
  }
  for (let c = 0; c < k; c++) z[c] /= summe
  return z
}

/** So lange rechnet das Netz höchstens am Stück (ms): kürzer als ein Bild, damit Animationen daneben auch am Handy flüssig bleiben */
const AM_STUECK = 7

/**
 * Netz lernen (nur einmal je Seitenaufruf; weitere Aufrufe bekommen dasselbe Ergebnis). Läuft in Häppchen und gibt
 * zwischendurch an den Browser ab. `fortschritt` bekommt Werte von 0 bis 1, in Schritten von einem Prozent.
 */
export function lerne(fortschritt?: (anteil: number) => void): Promise<Netz> {
  if (netz) return Promise.resolve(netz)
  if (lernen) return lernen
  lernen = (async () => {
    let seit = performance.now()
    const durchatmen = async () => {
      if (performance.now() - seit < AM_STUECK) return
      await new Promise((ok) => setTimeout(ok, 0))
      seit = performance.now()
    }
    const r = zufall(20261130)
    const klassen = ABSICHTEN.map((a) => a.id)
    const daten: { m: Map<number, number>; c: number }[] = []
    for (const [c, a] of ABSICHTEN.entries()) {
      const gruss = a.id === "hallo" || a.id === "tschuess" || a.id === "danke" || a.id === "ok"
      for (const b of a.beispiele) {
        for (const v of varianten(normalisiere(b), r, 4, gruss)) daten.push({ m: merkmale(verstehe(v).korrigiert), c })
        await durchatmen()
      }
    }
    const k = klassen.length
    const gewichte = new Float32Array(k * DIM)
    const bias = new Float32Array(k)
    const n: Netz = { klassen, gewichte, bias }
    const RUNDEN = 7
    const reihe = daten.map((_, i) => i)
    let schritt = 0
    let prozent = 0
    const gesamt = RUNDEN * daten.length
    for (let runde = 0; runde < RUNDEN; runde++) {
      // Mischen (Fisher-Yates)
      for (let i = reihe.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1))
        ;[reihe[i], reihe[j]] = [reihe[j], reihe[i]]
      }
      const rate = 0.9 / (1 + runde * 0.35)
      for (let s = 0; s < reihe.length; s++) {
        const { m, c } = daten[reihe[s]]
        const p = vorhersage(n, m)
        for (let kk = 0; kk < k; kk++) {
          const fehler = p[kk] - (kk === c ? 1 : 0)
          if (Math.abs(fehler) < 1e-4) continue
          const basis = kk * DIM
          for (const [i, v] of m) gewichte[basis + i] -= rate * fehler * v
          bias[kk] -= rate * fehler * 0.1
        }
        schritt++
        const jetzt = Math.floor((schritt / gesamt) * 100)
        if (jetzt > prozent) {
          prozent = jetzt
          fortschritt?.(jetzt / 100)
        }
        await durchatmen()
      }
    }
    fortschritt?.(1)
    netz = n
    return n
  })()
  return lernen
}

// ---------------------------------------------------------------------------
// Volltextsuche (BM25) über die Beispiele
// ---------------------------------------------------------------------------

type Index = { dokumente: { id: string; staemme: string[] }[]; df: Map<string, number>; mittel: number }
let index: Index | null = null

function indexVon(): Index {
  if (index) return index
  const dokumente = ABSICHTEN.flatMap((a) =>
    [...a.beispiele, ...(a.stichwoerter?.length ? [a.stichwoerter.join(" ")] : [])].map((b) => ({
      id: a.id,
      staemme: normalisiere(b)
        .split(" ")
        .filter((w) => w && !FUELLWOERTER.has(w))
        .map(stamm),
    }))
  )
  const df = new Map<string, number>()
  for (const d of dokumente) for (const s of new Set(d.staemme)) df.set(s, (df.get(s) ?? 0) + 1)
  const mittel = dokumente.reduce((s, d) => s + d.staemme.length, 0) / dokumente.length
  index = { dokumente, df, mittel }
  return index
}

/** Bester BM25-Wert je Thema (nicht normiert). Wörter, die nur um einen Buchstaben abweichen, zählen halb. */
export function suche(korrigiert: string): Map<string, number> {
  const ix = indexVon()
  const anfrage = korrigiert
    .split(" ")
    .filter((w) => w && !FUELLWOERTER.has(w))
    .map(stamm)
  const aus = new Map<string, number>()
  if (!anfrage.length) return aus
  const N = ix.dokumente.length
  const k1 = 1.2
  const b = 0.6
  for (const d of ix.dokumente) {
    let s = 0
    for (const q of anfrage) {
      let tf = 0
      for (const t of d.staemme) {
        if (t === q) tf += 1
        else if (q.length >= 5 && t.length >= 5 && (t.startsWith(q) || q.startsWith(t) || abstand(q, t, 1) <= 1)) tf += 0.5
      }
      if (!tf) continue
      const n = ix.df.get(q) ?? 1
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
      s += (idf * tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.staemme.length) / ix.mittel))
    }
    if (s > (aus.get(d.id) ?? 0)) aus.set(d.id, s)
  }
  return aus
}
