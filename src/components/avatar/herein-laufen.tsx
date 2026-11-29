"use client"

// ===== KI START: Figur läuft herein (ganze Datei) =====
// Die eigene Figur läuft von der Seite herein, bremst mit dem letzten Schritt ab, dreht sich zum Betrachter,
// setzt sich kurz ab und winkt. Gebraucht in der Begrüßung (Schritt 3, „Dein Look“) und auf der Bühne des Look-Editors.
//
// Die Füße rutschen nicht: Die Figur macht Seitschritte (der Fuß in Laufrichtung tritt vor, der andere setzt nach),
// und ein Fuß am Boden bleibt genau an seiner Stelle, während der Körper weiterzieht (`gangPose` mit `Laufplan`
// in avatar-form.ts). Dafür muss die Strecke in Einheiten der Figur bekannt sein: Beim Start wird gemessen,
// wie breit der Rahmen und wie groß die Figur gerade ist.
//  - Ein Schritt ist höchstens SCHRITT_MAX lang (länger sähe der Seitschritt wie ein Spagat aus).
//  - Die Dauer bleibt nahe an `dauer`, weil der Ablauf drumherum darauf abgestimmt ist (z. B. der Fotorahmen
//    in der Begrüßung). Reicht die Zeit nicht für die ganze Strecke, startet die Figur näher und wird im ersten
//    Schritt eingeblendet.
//  - EINE Zeitlinie für Weg, Takt, Kraft und Drehung; die Zahl der Schritte ist ganz: Am Ziel stehen beide Füße
//    in der Ruhelage, die Haltung ist die Ruhehaltung.
//  - 3D: Beim Gehen ist die Figur leicht in die Laufrichtung gedreht und dreht sich mit dem letzten Schritt
//    wieder zum Betrachter.
// „Weniger Bewegung“: nur Einblenden, die Figur steht gleich da und winkt nicht.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { animate, motion, useMotionValue } from "motion/react"

import { AvatarFigure, type GangSteuerung } from "@/components/avatar/avatar-figure"
import type { AvatarConfig } from "@/lib/avatar"
import { laufStrecke, type Laufplan } from "@/lib/avatar-form"

type Props = {
  config: AvatarConfig
  /** „Weniger Bewegung“ am Gerät */
  reduce: boolean
  /** Start außerhalb, als Anteil der eigenen Breite (z. B. "-90%"; negativ = von links) */
  von?: string
  /** Sekunden bis zum Losgehen */
  verzug?: number
  /** Ungefähre Sekunden für den Weg (ganze Schritte; der Weg wird kürzer, wenn die Zeit nicht reicht) */
  dauer?: number
  /** Beschriftung der Figur für Screenreader */
  title?: string
  /** Klassen für den laufenden Rahmen (Lage und Größe) */
  className?: string
  /** Klassen für die Figur selbst */
  figurKlasse?: string
  /** Hülle um die Figur (z. B. zum Hüpfen bei Änderungen); bekommt die fertige Figur */
  huelle?: (figur: React.ReactNode) => React.ReactNode
  /** Wird aufgerufen, sobald die Figur steht */
  onAngekommen?: () => void
}

/** Längster Seitschritt in Einheiten der Figur (die Figur ist 168 hoch, die Füße stehen 21 auseinander) */
const SCHRITT_MAX = 15
/** Sekunden je Schritt bei vollem Tempo: kurze Beine machen schnelle, kleine Schritte */
const SCHRITT_ZEIT = 0.27
/**
 * So weit dreht sich die Figur beim Gehen in die Laufrichtung (Grad, um die senkrechte Achse). Mehr nicht: Dreht sich
 * die flache Figur, rückt ein Fuß weit neben der Achse ein wenig mit (bei 12° höchstens etwa 1,5 px).
 */
const WENDE = 12
/** Langsamerer Takt am Anfang und am Ende (0 = gleichmäßig) */
const ZOEGERN = 0.2

const glatt = (v: number) => {
  const x = Math.min(Math.max(v, 0), 1)
  return x * x * (3 - 2 * x)
}

/** Schritte für eine Strecke (Einheiten der Figur) in ungefähr `dauer` Sekunden; `weg` ist die Strecke, die wirklich gegangen wird */
export function laufPlan(strecke: number, dauer: number) {
  const hoechstens = Math.max(3, Math.round(dauer / SCHRITT_ZEIT))
  const schritte = Math.min(hoechstens, Math.max(3, Math.ceil(strecke / SCHRITT_MAX) + 1))
  const schritt = Math.min(SCHRITT_MAX, strecke / (schritte - 1))
  const plan: Laufplan = { schritte, schritt }
  return { plan, sekunden: schritte * Math.min(Math.max(dauer / schritte, 0.22), 0.34), weg: (schritte - 1) * schritt }
}

/**
 * Stand zur Zeit t (0 … 1), auch für Prüfbilder (scripts/figuren-bild.cjs):
 * Takt, zurückgelegter Weg (Einheiten), Kraft des Gangs, Drehung (0 … 1) und Sichtbarkeit beim Einblenden.
 */
export function laufStand(t: number, plan: Laufplan) {
  const ende = plan.schritte / 2
  const u = Math.min(Math.max(t, 0), 1)
  const takt = ende * (u - (ZOEGERN * Math.sin(2 * Math.PI * u)) / (2 * Math.PI))
  return {
    takt,
    weg: laufStrecke(takt, plan),
    // Erster Schritt kleiner, der letzte setzt nur noch sanft auf
    kraft: glatt(takt / 0.4) * Math.pow(glatt((ende - takt) / 0.7), 0.6),
    wende: glatt(takt / 0.6) * glatt((ende - takt) / 0.9),
    sicht: glatt(takt / 0.35),
  }
}

/** "-90%" → [-90, "%"] */
function zerlege(wert: string): [number, string] {
  const m = /^(-?\d*\.?\d+)(.*)$/.exec(wert.trim())
  return m ? [Number(m[1]), m[2] || "px"] : [0, "px"]
}

export function HereinLaufen({
  config,
  reduce,
  von = "-90%",
  verzug = 0,
  dauer = 1.6,
  title,
  className,
  figurKlasse = "h-full w-auto",
  huelle,
  onAngekommen,
}: Props) {
  const [gelaufen, setGelaufen] = useState(false)
  const angekommen = gelaufen || reduce
  const [startWert, einheit] = zerlege(von)
  const richtung = startWert < 0 ? 1 : startWert > 0 ? -1 : 0

  const rahmen = useRef<HTMLDivElement>(null)
  const plan = useRef<Laufplan | null>(null)
  // Werte für jedes Bild, ohne dass React neu zeichnet: Lage des Rahmens, Takt, Kraft, Drehung, Sichtbarkeit
  const x = useMotionValue(`${startWert}${einheit}`)
  const takt = useMotionValue(0)
  const kraft = useMotionValue(0)
  const wende = useMotionValue(0)
  const sicht = useMotionValue(1)
  const gang = useMemo<GangSteuerung>(() => ({ takt, kraft, richtung, plan }), [takt, kraft, richtung])

  // Vor dem ersten Zeichnen messen und an den Start stellen (sonst stünde die Figur ein Bild lang falsch)
  useLayoutEffect(() => {
    if (reduce) {
      x.set("0px")
      takt.set(0)
      kraft.set(0)
      wende.set(0)
      sicht.set(0)
      const ein = animate(sicht, 1, { duration: 0.3 })
      return () => ein.stop()
    }
    // Strecke in Einheiten der Figur (Zeichenfläche 136 × 168)
    const el = rahmen.current
    const box = el?.querySelector("svg")?.getBoundingClientRect()
    const proEinheit = box && box.height > 0 && box.width > 0 ? Math.min(box.width / 136, box.height / 168) : 2
    const px = einheit === "%" ? (Math.abs(startWert) / 100) * (el?.offsetWidth ?? 0) : Math.abs(startWert)
    const lauf = laufPlan(px / proEinheit, dauer)
    plan.current = lauf.plan
    const gekuerzt = lauf.weg < px / proEinheit - 1
    // Gedreht erscheint die Figur um cos(Winkel) schmaler, also auch der Weg eines Fußes in ihr. Damit ein Fuß am
    // Boden auch am Bildschirm still steht, zieht der Rahmen genauso verkürzt weiter (Weg vorab aufsummiert).
    const N = 240
    const bildWeg = [0]
    for (let i = 1, vorher = laufStand(0, lauf.plan); i <= N; i++) {
      const s = laufStand(i / N, lauf.plan)
      const w = ((WENDE * (s.wende + vorher.wende)) / 2) * (Math.PI / 180)
      bildWeg.push(bildWeg[i - 1] + (s.weg - vorher.weg) * Math.cos(w))
      vorher = s
    }
    const gesamt = bildWeg[N]
    const setze = (t: number) => {
      const s = laufStand(t, lauf.plan)
      const k = Math.min(Math.max(t, 0), 1) * N
      const i = Math.min(Math.floor(k), N - 1)
      const gegangen = bildWeg[i] + (bildWeg[i + 1] - bildWeg[i]) * (k - i)
      x.set(`${Math.round(-richtung * (gesamt - gegangen) * proEinheit * 100) / 100}px`)
      takt.set(s.takt)
      kraft.set(s.kraft)
      wende.set(richtung * WENDE * s.wende)
      sicht.set(gekuerzt ? s.sicht : 1)
    }
    setze(0)
    const zeitlinie = animate(0, 1, { duration: lauf.sekunden, delay: verzug, ease: "linear", onUpdate: setze })
    let aktiv = true
    zeitlinie.then(() => {
      if (aktiv) setGelaufen(true)
    })
    // Sicherheitsnetz: In einem Tab im Hintergrund laufen keine Bilder; dann steht die Figur trotzdem am Ziel
    const netz = window.setTimeout(() => {
      setze(1)
      setGelaufen(true)
    }, (verzug + lauf.sekunden) * 1000 + 900)
    return () => {
      aktiv = false
      zeitlinie.stop()
      window.clearTimeout(netz)
    }
  }, [reduce, dauer, verzug, startWert, einheit, richtung, x, takt, kraft, wende, sicht])

  useEffect(() => {
    if (angekommen) onAngekommen?.()
  }, [angekommen, onAngekommen])

  const figur = (
    <AvatarFigure
      config={config}
      crop="figur"
      gehen={!angekommen}
      gang={gang}
      lebendig={angekommen}
      winken={angekommen}
      title={title}
      className={figurKlasse}
    />
  )

  return (
    <motion.div
      ref={rahmen}
      className={className}
      // Drehpunkt auf Höhe der Füße: Beim Absetzen staucht sich die Figur, die Füße bleiben am Boden
      style={{ x, opacity: sicht, originY: 0.95 }}
      initial={false}
      animate={gelaufen && !reduce ? { scaleY: [1, 0.968, 1.012, 1], scaleX: [1, 1.022, 0.994, 1] } : { scaleX: 1, scaleY: 1 }}
      transition={{ duration: 0.55, times: [0, 0.26, 0.62, 1], ease: "easeOut" }}
    >
      {/* Drehung in 3D um die Mitte der Figur selbst (nicht um die Mitte der Bühne): Die Perspektive bleibt bei der Figur */}
      <motion.div className="h-full" style={{ rotateY: wende, transformPerspective: 900, originY: 0.95 }}>
        {huelle ? huelle(figur) : figur}
      </motion.div>
    </motion.div>
  )
}
// ===== KI ENDE: Figur läuft herein (ganze Datei) =====
