// Hilfe-Bot, Teil 3: das kleine Modell (ein „Mini-Sprachmodell“, das im Browser lernt).
//
// Zwei Verfahren arbeiten zusammen:
//
//  1. Ein kleines neuronales Netz mit einer Schicht (Softmax-Regression). Es bekommt die Frage als Merkmale (Wortstämme,
//     Wortpaare, Buchstaben-Dreier, Fragewort) und sagt für jedes Thema, wie wahrscheinlich es gemeint ist.
//     Es lernt beim ersten Öffnen des Bots selbst, aus den Beispielsätzen im Ordner wissen/. Die werden vorher
//     „prozedural“ vervielfacht: mit Tippfehlern (vertauschte, fehlende, doppelte Buchstaben), weggelassenen Wörtern,
//     einem „hallo“ davor oder „danke“ dahinter. So versteht es auch Fragen, die so nie in den Beispielen stehen.
//     Das Lernen läuft in kleinen Häppchen, damit die Seite dabei nicht hängt (meist unter einer Sekunde).
//
//  2. Eine klassische Volltextsuche (BM25) über dieselben Beispiele. Sie ist sofort da, auch bevor das Netz fertig ist,
//     und fängt ab, wenn eine Frage fast wörtlich einem Beispiel entspricht.
//
// Alles bleibt im Browser: kein Server, keine fremde KI, nichts wird gespeichert.

import { FESTE_WOERTER } from "@/lib/bot/erkennen"
import { anrede } from "@/lib/bot/helfer"
import type { Absicht } from "@/lib/bot/typen"
import { ABSICHTEN } from "@/lib/bot/wissen"
import { MEHR } from "@/lib/bot/wissen/saetze"
import { abstand, baueWortschatz, dreier, FRAGEWOERTER, FUELLWOERTER, istDeutsch, korrigiere, normalisiere, rohWoerter, stamm, verbWoerter, wendungsWoerter, WOERTER, zerlege, type Wortschatz } from "@/lib/bot/sprache"

// ---------------------------------------------------------------------------
// Wortschatz (für die Tippfehler-Korrektur)
// ---------------------------------------------------------------------------

/**
 * Die Sätze, aus denen der Bot ein Thema lernt: die Beispiele, die weiteren Sätze aus wissen/saetze.ts und die
 * Musterfrage (in der Du- und in der Sie-Form). Bei versteckten Themen ist die Musterfrage nur eine Überschrift
 * und zählt nicht.
 */
function saetze(a: Absicht): string[] {
  const mehr = (MEHR[a.id] ?? "").split("\n").map((z) => z.trim()).filter(Boolean)
  if (a.versteckt) return [...a.beispiele, ...mehr]
  const du = anrede(a.frage, false)
  const sie = anrede(a.frage, true)
  return du === sie ? [du, ...a.beispiele, ...mehr] : [du, sie, ...a.beispiele, ...mehr]
}

let wortschatz: Wortschatz | null = null

/** Alle Wörter aus den Beispielen und Stichwörtern (normalisiert), dazu die Namen der Fächer */
export function wortschatzVon(): Wortschatz {
  if (wortschatz) return wortschatz
  const zahl = new Map<string, number>()
  const plus = (w: string) => {
    if (w.length >= 3) zahl.set(w, (zahl.get(w) ?? 0) + 1)
  }
  for (const a of ABSICHTEN) {
    for (const b of saetze(a)) for (const w of normalisiere(b).split(" ")) plus(w)
  }
  for (const w of FESTE_WOERTER) plus(w)
  wortschatz = baueWortschatz(zahl)
  // Stichwörter sind oft nur Wortanfänge („auswert“): Sie gelten als bekannt, aber nie als Ziel einer Korrektur
  for (const a of ABSICHTEN) for (const s of a.stichwoerter ?? []) for (const w of s.split(" ")) wortschatz.woerter.add(w)
  return wortschatz
}

/**
 * Wörter nachtragen, die erst zur Laufzeit bekannt sind (Fächer der Schule, Vornamen der Tutorinnen und Tutoren):
 * Sie gelten dann nicht als Tippfehler, und Tippfehler darin werden auf sie korrigiert.
 */
export function lerneWoerter(woerter: Iterable<string>) {
  const ws = wortschatzVon()
  let neu = false
  for (const w of woerter) {
    if (w.length < 3 || ws.woerter.has(w)) continue
    ws.woerter.add(w)
    ws.haeufig.set(w, 1)
    if (w.length >= 4) ws.nachAnfang.set(w[0], [...(ws.nachAnfang.get(w[0]) ?? []), w])
    neu = true
  }
  if (neu) {
    ws.gemerkt.clear()
    vorschatz = null
  }
}

let vorschatz: Wortschatz | null = null

/**
 * Wortschatz für die erste Korrektur, noch bevor Wendungen und Wörterliste greifen: die Wörter, wie sie in den
 * Beispielen geschrieben stehen („guten“, „melde“, „lehrer“, „passt“). So wird aus „gutrn morgen“ erst „guten morgen“
 * und daraus „hallo“, und aus „wie mellde ich mich ab“ wird „abmelden“.
 * Ziel einer Korrektur sind nur Wörter, denen man trauen kann (deutsches Wort, Eintrag der Wörterliste, Verbform):
 * In den Beispielen stehen absichtlich auch Tippfehler, die gelten nur als bekannt.
 */
function vorschatzVon(): Wortschatz {
  if (vorschatz) return vorschatz
  const ws = wortschatzVon()
  const zahl = new Map(ws.haeufig)
  const bekannt = new Set<string>()
  for (const a of ABSICHTEN) {
    for (const b of saetze(a)) {
      for (const w of rohWoerter(b)) {
        if (w.length < 4) continue
        if (istDeutsch(w) || WOERTER[w] !== undefined || FUELLWOERTER.has(w)) zahl.set(w, (zahl.get(w) ?? 0) + 1)
        else bekannt.add(w)
      }
    }
  }
  for (const w of [...verbWoerter(), ...FRAGEWOERTER]) if (w.length >= 4 && !zahl.has(w)) zahl.set(w, 1)
  vorschatz = baueWortschatz(zahl)
  for (const w of [...bekannt, ...ws.woerter, ...Object.keys(WOERTER), ...FUELLWOERTER, ...wendungsWoerter()]) vorschatz.woerter.add(w)
  return vorschatz
}

/**
 * Kennt der Bot dieses Wort (aus Beispielen, Wörterliste oder als gewöhnliches deutsches Wort)?
 * `genau`: nur genau so geschrieben, nicht bloß mit einem bekannten Wortstamm („sterbn“ zählt dann nicht).
 */
export function kenntWort(wort: string, genau = false) {
  return vorschatzVon().woerter.has(wort) || istDeutsch(wort, genau)
}

/** Längere Wörter der Mundart- und Synonymliste, nach Anfangsbuchstaben */
let schluessel: Map<string, string[]> | null = null
function schluesselVon() {
  if (!schluessel) {
    schluessel = new Map()
    for (const w of Object.keys(WOERTER)) if (w.length >= 5) schluessel.set(w[0], [...(schluessel.get(w[0]) ?? []), w])
  }
  return schluessel
}

const VERSTAERKT = /^(?:ur|mega|sau|ultra|super|extrem|voll|total|ober|mords|hyper|giga)([a-z]{4,})$/

/** Ein doppelt getippter Buchstabe in einem zusammengesetzten Wort („reinscchreiben“): ohne ihn noch einmal zerlegen */
function ohneDoppelten(wort: string, ws: Wortschatz): string[] | null {
  if (wort.length < 9 || istDeutsch(wort)) return null
  for (let i = 0; i + 1 < wort.length; i++) {
    if (wort[i] !== wort[i + 1]) continue
    const teile = zerlege(wort.slice(0, i) + wort.slice(i + 1), ws)
    if (teile) return teile
  }
  return null
}

/** Schon normalisierte Wörter korrigieren und lange zusammengesetzte Wörter zerlegen */
function korrigiereWoerter(woerter: string[], ws: Wortschatz) {
  const aus: string[] = []
  for (const w of woerter) {
    if (FUELLWOERTER.has(w) || ws.woerter.has(w)) aus.push(w)
    else {
      // „urgemein“, „megaschwer“, „saugut“: Die Verstärkung fällt weg, wenn der Rest ein Wort ist
      const ohne = !istDeutsch(w) ? w.match(VERSTAERKT)?.[1] : undefined
      if (ohne) {
        // … auch mit Tippfehler im Rest („urgemwin“)
        const rest = ws.woerter.has(ohne) || istDeutsch(ohne) ? ohne : korrigiere(ohne, ws)
        if (rest !== ohne || ws.woerter.has(ohne) || istDeutsch(ohne)) {
          aus.push(rest)
          continue
        }
      }
      // Ein Buchstabe daneben („nochhilfe“) ist eher ein Tippfehler als ein zusammengesetztes Wort („noch“ + „hilfe“)
      const nah = korrigiere(w, ws)
      const teile = nah !== w && abstand(w, nah, 1) <= 1 ? null : (zerlege(w, ws) ?? ohneDoppelten(w, ws))
      if (teile) aus.push(...teile)
      else if (nah !== w) aus.push(nah)
      else {
        // Ein Buchstabe daneben in einem Wort der Mundart- und Synonymliste („ausdruken“): wie dieses übersetzen („drucken“)
        const schluessel = w.length >= 5 && !istDeutsch(w) ? schluesselVon().get(w[0])?.find((s) => Math.abs(s.length - w.length) <= 1 && abstand(w, s, 1) <= 1) : undefined
        if (schluessel) aus.push(...WOERTER[schluessel].split(" ").filter(Boolean))
        else aus.push(w)
      }
    }
  }
  return aus
}

/** Normalisierte Frage, Tippfehler korrigiert (unbekannte Wörter auf das nächste bekannte Wort), Zusammensetzungen zerlegt */
export function verstehe(roh: string) {
  const ws = wortschatzVon()
  const vs = vorschatzVon()
  const normal = normalisiere(roh)
  // Tippfehler zuerst in den Wörtern, wie sie geschrieben stehen: Sonst greifen Wendungen und Wörterliste nicht
  const vor = normalisiere(roh, (w) => {
    if (vs.woerter.has(w) || istDeutsch(w)) return w
    if (w.length < 4) return null
    const besser = korrigiere(w, vs)
    return besser !== w ? besser : null
  })
  const korrigiert = korrigiereWoerter(vor.split(" ").filter(Boolean), ws).join(" ")
  return { normal, korrigiert, geaendert: korrigiert !== normal }
}

// ---------------------------------------------------------------------------
// Merkmale
// ---------------------------------------------------------------------------

/**
 * Kleine Wörter, die sonst als Füllwörter wegfallen, aber sagen, um wen es geht: „ich bin gut in Mathe“ (will helfen)
 * und „wer ist gut in Mathe“ (sucht Hilfe) unterscheiden sich nur darin.
 */
const WER: Record<string, string> = {}
for (const [gruppe, woerter] of [
  ["ich", "ich mir mich mein meine meinen meinem meiner"],
  ["du", "du dir dich dein deine deinen deinem"],
  ["wer", "wer wem wen jemand jemanden jemandem irgendwer"],
  ["man", "man wir uns"],
] as const) {
  for (const w of woerter.split(" ")) WER[w] = gruppe
}

/** Name einer Klasse („3a“, „2bk“, „4ahk“): Welche es ist, spielt für das Thema keine Rolle */
const KLASSENNAME = /^[1-5][a-d][a-z]{0,3}$/

/**
 * Wie selten ein Wortstamm in den Themen ist (0,5 bis 1,3): „tutor“ und „nachhilfe“ stehen fast überall und sagen
 * wenig über das Thema, „drucker“ steht nur bei einem. Seltene Wörter zählen deshalb mehr.
 */
let seltenheit: Map<string, number> | null = null
function seltenheitVon(): Map<string, number> {
  if (seltenheit) return seltenheit
  const themen = new Map<string, number>()
  for (const a of ABSICHTEN) {
    const eigene = new Set<string>()
    for (const b of saetze(a)) for (const w of normalisiere(b).split(" ")) if (w && !FUELLWOERTER.has(w)) eigene.add(stamm(w))
    for (const s of eigene) themen.set(s, (themen.get(s) ?? 0) + 1)
  }
  const basis = Math.log(1 + ABSICHTEN.length / 3)
  seltenheit = new Map([...themen].map(([s, n]) => [s, Math.min(1.3, Math.max(0.5, Math.log(1 + ABSICHTEN.length / n) / basis))]))
  return seltenheit
}

/** Die Merkmale einer Frage als Namen mit Gewicht (noch nicht auf Länge 1 gebracht) */
function merkmalListe(korrigiert: string): [string, number][] {
  const alle = korrigiert.split(" ").filter(Boolean)
  const inhalt = alle.filter((w) => !FUELLWOERTER.has(w)).map((w) => (KLASSENNAME.test(w) ? "klassenname" : stamm(w)))
  const selten = seltenheitVon()
  const aus: [string, number][] = []
  for (const s of inhalt) {
    const gewicht = selten.get(s) ?? 1
    aus.push([`w:${s}`, gewicht])
    for (const d of dreier(s)) aus.push([`c:${d}`, 0.22 * gewicht])
  }
  const wer = new Set(alle.flatMap((w) => (WER[w] ? [WER[w]] : [])))
  for (const g of wer) aus.push([`s:${g}`, 0.35])
  // Nachbarn in ihrer Reihenfolge („tutor werden“), und alle übrigen Paare ohne Reihenfolge („tutor … wechseln“)
  for (let i = 0; i + 1 < inhalt.length; i++) aus.push([`b:${inhalt[i]}_${inhalt[i + 1]}`, 0.55])
  if (inhalt.length <= 7) {
    for (let i = 0; i < inhalt.length; i++) {
      for (let j = i + 2; j < inhalt.length; j++) {
        const [x, y] = inhalt[i] < inhalt[j] ? [inhalt[i], inhalt[j]] : [inhalt[j], inhalt[i]]
        if (x !== y) aus.push([`p:${x}_${y}`, 0.3])
      }
    }
  }
  for (const f of alle) if (FRAGEWOERTER.has(f)) aus.push([`q:${f}`, 0.45])
  // Sehr kurze Fragen („hallo“, „danke“) brauchen das ganze Wort als Merkmal, auch wenn es ein Füllwort ist
  if (inhalt.length === 0) for (const w of alle) aus.push([`w:${w}`, 1])
  aus.push([`n:${Math.min(inhalt.length, 6)}`, 0.2])
  return aus
}

// ---------------------------------------------------------------------------
// Genau gleiche Fragen
// ---------------------------------------------------------------------------

/** Eine Frage auf ihren Kern gebracht: Wortstämme ohne Füllwörter, dazu Fragewort und um wen es geht */
function kern(korrigiert: string) {
  const aus: string[] = []
  for (const w of korrigiert.split(" ")) {
    if (!w) continue
    if (WER[w]) aus.push(`<${WER[w]}>`)
    else if (FRAGEWOERTER.has(w)) aus.push(w)
    else if (!FUELLWOERTER.has(w)) aus.push(KLASSENNAME.test(w) ? "klassenname" : stamm(w))
  }
  return aus.join(" ")
}

let nachKern: { ganz: Map<string, string[]>; kern: Map<string, string[]> } | null = null

/**
 * Themen, bei denen diese Frage wörtlich als Beispiel steht: zuerst Wort für Wort gleich, sonst bis auf Füllwörter
 * und Endungen. Das ist der sicherste Treffer überhaupt: Wer „hilfe“ schreibt, meint das Thema, bei dem „hilfe“
 * steht, auch wenn das Wort in vielen anderen Sätzen vorkommt.
 */
export function genauGleich(korrigiert: string): string[] {
  if (!nachKern) {
    nachKern = { ganz: new Map(), kern: new Map() }
    const merke = (liste: Map<string, string[]>, text: string, id: string) => {
      if (!text) return
      const ids = liste.get(text)
      if (!ids) liste.set(text, [id])
      else if (!ids.includes(id)) ids.push(id)
    }
    for (const a of ABSICHTEN) {
      for (const b of saetze(a)) {
        const normal = normalisiere(b)
        merke(nachKern.ganz, normal, a.id)
        merke(nachKern.kern, kern(normal), a.id)
      }
    }
  }
  return nachKern.ganz.get(korrigiert) ?? nachKern.kern.get(kern(korrigiert)) ?? []
}

export type Merkmale = { nr: Int32Array; wert: Float32Array }

/** Merkmale als Nummern (nur die, die das Netz beim Lernen gesehen hat) mit Gewicht, auf Länge 1 gebracht */
function alsVektor(liste: [string, number][], nummern: Map<string, number>, anlegen: boolean): Merkmale {
  const summe = new Map<number, number>()
  for (const [name, wert] of liste) {
    let nr = nummern.get(name)
    if (nr === undefined) {
      if (!anlegen) continue
      nr = nummern.size
      nummern.set(name, nr)
    }
    summe.set(nr, (summe.get(nr) ?? 0) + wert)
  }
  const nr = new Int32Array(summe.size)
  const wert = new Float32Array(summe.size)
  let laenge = 0
  let i = 0
  for (const [k, v] of summe) {
    nr[i] = k
    wert[i++] = v
    laenge += v * v
  }
  laenge = Math.sqrt(laenge) || 1
  for (let j = 0; j < wert.length; j++) wert[j] /= laenge
  return { nr, wert }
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

// Schon normalisiert (so kämen sie aus `normalisiere`)
const DAVOR = ["hallo", "hallo", "kurze frage", "entschuldigung", "bitte", "ich habe eine frage", "frage", "ich wollte fragen", "weisst du"]
const DANACH = ["danke", "bitte", "danke im voraus", "schnell"]

/** Aus einem (normalisierten) Beispiel mehrere Varianten machen */
function varianten(beispiel: string, r: () => number, anzahl: number, gruss: boolean): string[] {
  const aus = [beispiel]
  const woerter = beispiel.split(" ")
  for (let n = 0; n < anzahl; n++) {
    let w = [...woerter]
    const art = r()
    if (art < 0.4) {
      // Ein bis zwei Tippfehler
      const wie = 1 + Math.floor(r() * 2)
      for (let k = 0; k < wie; k++) {
        const i = Math.floor(r() * w.length)
        w[i] = vertippt(w[i], r)
      }
    } else if (art < 0.65 && w.length > 2) {
      // Ein Wort weglassen
      w.splice(Math.floor(r() * w.length), 1)
    } else if (art < 0.85 && !gruss) {
      // Begrüßung davor oder Dank dahinter (so schreiben viele)
      w = r() < 0.6 ? [...DAVOR[Math.floor(r() * DAVOR.length)].split(" "), ...w] : [...w, ...DANACH[Math.floor(r() * DANACH.length)].split(" ")]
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

export type Netz = {
  klassen: string[]
  /** Merkmal-Name → Nummer (nur was beim Lernen vorkam; Unbekanntes zählt beim Antworten nicht) */
  nummern: Map<string, number>
  /** Gewichte, nach Merkmal geordnet: gewichte[merkmal * klassen + klasse] */
  gewichte: Float32Array
  bias: Float32Array
}

let netz: Netz | null = null
let lernen: Promise<Netz> | null = null

export const netzFertig = () => netz

/** Merkmale einer (korrigierten) Frage für dieses Netz */
export function merkmale(n: Netz, korrigiert: string): Merkmale {
  return alsVektor(merkmalListe(korrigiert), n.nummern, false)
}

/** Wahrscheinlichkeit je Thema (Softmax). `aus` wird überschrieben und zurückgegeben. */
export function vorhersage(n: Netz, m: Merkmale, aus = new Float32Array(n.klassen.length)): Float32Array {
  const k = n.klassen.length
  const g = n.gewichte
  aus.set(n.bias)
  for (let j = 0; j < m.nr.length; j++) {
    const basis = m.nr[j] * k
    const v = m.wert[j]
    for (let c = 0; c < k; c++) aus[c] += g[basis + c] * v
  }
  let max = -Infinity
  for (let c = 0; c < k; c++) if (aus[c] > max) max = aus[c]
  let summe = 0
  for (let c = 0; c < k; c++) {
    aus[c] = Math.exp(aus[c] - max)
    summe += aus[c]
  }
  for (let c = 0; c < k; c++) aus[c] /= summe
  return aus
}

/** So lange rechnet das Netz höchstens am Stück (ms): kürzer als ein Bild, damit Animationen daneben auch am Handy flüssig bleiben */
const AM_STUECK = 7
/** Durchgänge durch alle Beispiele */
const RUNDEN = 5
/** Varianten je Beispiel (zusätzlich zum Beispiel selbst) */
const VARIANTEN = 1

/**
 * Netz lernen (nur einmal je Seitenaufruf; weitere Aufrufe bekommen dasselbe Ergebnis). Läuft in Häppchen und gibt
 * zwischendurch an den Browser ab. `fortschritt` bekommt Werte von 0 bis 1, in Schritten von einem Prozent.
 */
/**
 * Dem Browser kurz Platz machen (Eingaben, Zeichnen), dann gleich weiter. Ein Zeitgeber müsste hier jedes Mal mindestens
 * 4 ms warten, eine Nachricht an sich selbst kommt sofort an die Reihe: So lernt das Netz in derselben Zeit fast
 * doppelt so viel, und die Seite bleibt trotzdem bedienbar.
 */
function platzMachen(): Promise<void> {
  if (typeof MessageChannel === "undefined") return new Promise((ok) => setTimeout(ok, 0))
  return new Promise((ok) => {
    const kanal = new MessageChannel()
    kanal.port1.onmessage = () => {
      kanal.port1.close()
      ok()
    }
    kanal.port2.postMessage(0)
  })
}

export function lerne(fortschritt?: (anteil: number) => void): Promise<Netz> {
  if (netz) return Promise.resolve(netz)
  if (lernen) return lernen
  lernen = (async () => {
    let seit = performance.now()
    const durchatmen = async () => {
      if (performance.now() - seit < AM_STUECK) return
      await platzMachen()
      seit = performance.now()
    }
    const ws = wortschatzVon()
    const r = zufall(20261130)
    const klassen = ABSICHTEN.map((a) => a.id)
    const nummern = new Map<string, number>()
    const daten: { m: Merkmale; c: number }[] = []
    // Das Vorbereiten zählt als erstes Fünftel des Fortschritts
    for (const [c, a] of ABSICHTEN.entries()) {
      const gruss = a.plaudern === true
      for (const b of saetze(a)) {
        const normal = normalisiere(b)
        for (const [nr, v] of varianten(normal, r, VARIANTEN, gruss).entries()) {
          // Das Beispiel selbst bleibt, wie es ist; in den Varianten stecken Tippfehler, die der Bot korrigieren soll
          const text = nr === 0 ? v : korrigiereWoerter(v.split(" ").filter(Boolean), ws).join(" ")
          daten.push({ m: alsVektor(merkmalListe(text), nummern, true), c })
        }
      }
      if (c % 4 === 0) {
        fortschritt?.((0.2 * c) / ABSICHTEN.length)
        await durchatmen()
      }
    }
    const k = klassen.length
    const gewichte = new Float32Array(nummern.size * k)
    const bias = new Float32Array(k)
    const n: Netz = { klassen, nummern, gewichte, bias }
    const p = new Float32Array(k)
    const aktiv = new Int32Array(k)
    const fehler = new Float32Array(k)
    const reihe = daten.map((_, i) => i)
    let schritt = 0
    let prozent = 20
    const gesamt = RUNDEN * daten.length
    for (let runde = 0; runde < RUNDEN; runde++) {
      // Mischen (Fisher-Yates)
      for (let i = reihe.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1))
        ;[reihe[i], reihe[j]] = [reihe[j], reihe[i]]
      }
      const rate = 0.9 / (1 + runde * 0.4)
      for (let s = 0; s < reihe.length; s++) {
        const { m, c } = daten[reihe[s]]
        vorhersage(n, m, p)
        // Nur Themen anfassen, bei denen das Netz merklich danebenliegt (das sind nach der ersten Runde wenige)
        let anzahl = 0
        for (let kk = 0; kk < k; kk++) {
          const f = p[kk] - (kk === c ? 1 : 0)
          if (f > 5e-4 || f < -5e-4) {
            aktiv[anzahl] = kk
            fehler[anzahl++] = f * rate
          }
        }
        for (let j = 0; j < m.nr.length; j++) {
          const basis = m.nr[j] * k
          const v = m.wert[j]
          for (let a = 0; a < anzahl; a++) gewichte[basis + aktiv[a]] -= fehler[a] * v
        }
        for (let a = 0; a < anzahl; a++) bias[aktiv[a]] -= fehler[a] * 0.1
        schritt++
        if ((schritt & 15) === 0) {
          const jetzt = 20 + Math.floor((schritt / gesamt) * 80)
          if (jetzt > prozent) {
            prozent = jetzt
            fortschritt?.(jetzt / 100)
          }
          await durchatmen()
        }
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

type Dokument = { id: string; laenge: number }
type Index = {
  dokumente: Dokument[]
  /** Stamm → Dokumente, in denen er steht, mit Häufigkeit */
  nachStamm: Map<string, { dok: number; tf: number }[]>
  mittel: number
  /** Schon gesuchte ähnliche Stämme je Wort der Frage */
  aehnlich: Map<string, [string, number][]>
}
let index: Index | null = null

function indexVon(): Index {
  if (index) return index
  const dokumente: Dokument[] = []
  const nachStamm = new Map<string, { dok: number; tf: number }[]>()
  let summe = 0
  for (const a of ABSICHTEN) {
    for (const b of [...saetze(a), ...(a.stichwoerter?.length ? [a.stichwoerter.join(" ")] : [])]) {
      const staemme = normalisiere(b)
        .split(" ")
        .filter((w) => w && !FUELLWOERTER.has(w))
        .map(stamm)
      const dok = dokumente.length
      dokumente.push({ id: a.id, laenge: staemme.length })
      summe += staemme.length
      const zahl = new Map<string, number>()
      for (const s of staemme) zahl.set(s, (zahl.get(s) ?? 0) + 1)
      for (const [s, tf] of zahl) {
        const liste = nachStamm.get(s)
        if (liste) liste.push({ dok, tf })
        else nachStamm.set(s, [{ dok, tf }])
      }
    }
  }
  index = { dokumente, nachStamm, mittel: summe / dokumente.length, aehnlich: new Map() }
  return index
}

/** Stämme des Index, die zu einem Wort der Frage passen: genau (1) oder fast (0,5: gleicher Anfang oder ein Buchstabe anders) */
function passendeStaemme(ix: Index, q: string, anfang: boolean): [string, number][] {
  const schluessel = anfang ? `${q}*` : q
  let aus = ix.aehnlich.get(schluessel)
  if (aus) return aus
  aus = []
  for (const s of ix.nachStamm.keys()) {
    if (s === q) aus.push([s, 1])
    // Beim Tippen ist das letzte Wort oft noch nicht fertig: Dann zählt jeder Stamm, der so beginnt
    else if (anfang && q.length >= 2 && s.startsWith(q)) aus.push([s, 0.8])
    else if (q.length >= 5 && s.length >= 5 && (s.startsWith(q) || q.startsWith(s) || abstand(q, s, 1) <= 1)) aus.push([s, 0.5])
  }
  ix.aehnlich.set(schluessel, aus)
  return aus
}

/** Wie viele Inhaltswörter der (korrigierten) Frage der Bot aus seinen Beispielen kennt: { bekannt, gesamt } */
export function abdeckung(korrigiert: string) {
  const ix = indexVon()
  const staemme = korrigiert
    .split(" ")
    .filter((w) => w && !FUELLWOERTER.has(w))
    .map(stamm)
  let bekannt = 0
  for (const s of staemme) if (ix.nachStamm.has(s)) bekannt++
  return { bekannt, gesamt: staemme.length }
}

/**
 * Bester BM25-Wert je Thema (nicht normiert). Wörter, die nur um einen Buchstaben abweichen, zählen halb.
 * `tippt`: Das letzte Wort ist vielleicht noch nicht fertig geschrieben (für Vorschläge beim Tippen).
 */
export function suche(korrigiert: string, tippt = false): Map<string, number> {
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
  // Je Dokument und Wort der Frage die beste Trefferhäufigkeit
  const punkte = new Float32Array(N)
  for (const [nr, q] of anfrage.entries()) {
    const tf = new Map<number, number>()
    for (const [s, gewicht] of passendeStaemme(ix, q, tippt && nr === anfrage.length - 1)) {
      for (const { dok, tf: t } of ix.nachStamm.get(s)!) tf.set(dok, (tf.get(dok) ?? 0) + t * gewicht)
    }
    // Seltenheit nach dem genauen Wort; kennt der Index es nicht, nach den ähnlichen
    const n = ix.nachStamm.get(q)?.length ?? Math.max(1, tf.size)
    const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
    for (const [dok, t] of tf) punkte[dok] += (idf * t * (k1 + 1)) / (t + k1 * (1 - b + (b * ix.dokumente[dok].laenge) / ix.mittel))
  }
  for (let dok = 0; dok < N; dok++) {
    const s = punkte[dok]
    if (s > 0 && s > (aus.get(ix.dokumente[dok].id) ?? 0)) aus.set(ix.dokumente[dok].id, s)
  }
  return aus
}
