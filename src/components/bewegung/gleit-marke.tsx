"use client"

// ===== KI START: Gleitende Markierung (ganze Datei) =====
// Die Markierung hinter dem Gewählten (Filter, Zeitraum, Menü, Chat-Liste). Wechselt die Auswahl, schießt die vordere
// Kante voraus und die hintere zieht wie ein Gummiband nach. Unterwegs wird die Markierung also lang und zieht sich am
// Ziel wieder zusammen. Mitten in der Bewegung weiterklicken geht: Die Federn übernehmen den Schwung.
//
// Verwendung: Der Rahmen (`relative`) bekommt als erstes Kind <GleitMarke className="…Aussehen" />, das gewählte Element
// (auch `relative`) ein <GleitZiel className="…Aussehen" />. Das Ziel legt fest, wohin die Markierung läuft, und zeigt sie
// selbst, solange JavaScript noch nicht da ist.

import { useEffect, useLayoutEffect, useRef } from "react"
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

const VORNE = { type: "spring", stiffness: 640, damping: 36 } as const
const HINTEN = { type: "spring", stiffness: 240, damping: 21 } as const
/** So weit darf der Schwung über den Rahmen hinausgehen (px); in Listen zum Scrollen gar nicht */
const RAND = 3

type Kasten = { links: number; rechts: number; oben: number; unten: number }

/** Lage des Ziels im Rahmen, ohne Verschiebungen durch laufende Animationen */
function messen(ziel: HTMLElement, rahmen: HTMLElement): Kasten {
  let x = 0
  let y = 0
  for (let e: HTMLElement | null = ziel; e && e !== rahmen; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { links: x, rechts: x + ziel.offsetWidth, oben: y, unten: y + ziel.offsetHeight }
}

/** Rahmen der Markierung (in Listen steckt sie in einem unsichtbaren <li className="contents">) */
function rahmenVon(marke: HTMLElement | null) {
  let e = marke?.parentElement ?? null
  while (e && getComputedStyle(e).display === "contents") e = e.parentElement
  return e
}

export function GleitMarke({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const ruhig = useWenigerBewegung()
  const links = useMotionValue(0)
  const rechts = useMotionValue(0)
  const oben = useMotionValue(0)
  const unten = useMotionValue(0)
  /** Größe des Rahmens: Der Schwung stößt an seinem Rand an */
  const platz = useRef({ breite: Infinity, hoehe: Infinity, rand: 0 })
  const x = useTransform(() => Math.max(-platz.current.rand, links.get()))
  const y = useTransform(() => Math.max(-platz.current.rand, oben.get()))
  const breite = useTransform(() => Math.max(0, Math.min(platz.current.breite + platz.current.rand, rechts.get()) - x.get()))
  const hoehe = useTransform(() => Math.max(0, Math.min(platz.current.hoehe + platz.current.rand, unten.get()) - y.get()))
  const stand = useRef<Kasten | null>(null)

  const richte = (sofort: boolean) => {
    const rahmen = rahmenVon(ref.current)
    if (!rahmen) return
    const ziel = rahmen.querySelector<HTMLElement>("[data-gleit]")
    if (!ziel || !ziel.offsetWidth) {
      stand.current = null
      rahmen.removeAttribute("data-gleitet")
      return
    }
    const neu = messen(ziel, rahmen)
    const alt = stand.current
    stand.current = neu
    if (alt && (Object.keys(neu) as (keyof Kasten)[]).every((k) => alt[k] === neu[k])) return
    const scrollt = getComputedStyle(rahmen).overflowX !== "visible"
    platz.current = scrollt ? { breite: rahmen.scrollWidth, hoehe: rahmen.scrollHeight, rand: 0 } : { breite: rahmen.clientWidth, hoehe: rahmen.clientHeight, rand: RAND }
    const laufe = (wert: MotionValue<number>, nach: number, vorne: boolean) => {
      if (!alt || sofort || ruhig) wert.jump(nach)
      else animate(wert, nach, vorne ? VORNE : HINTEN)
    }
    laufe(links, neu.links, !!alt && neu.links <= alt.links)
    laufe(rechts, neu.rechts, !!alt && neu.rechts >= alt.rechts)
    laufe(oben, neu.oben, !!alt && neu.oben <= alt.oben)
    laufe(unten, neu.unten, !!alt && neu.unten >= alt.unten)
    rahmen.setAttribute("data-gleitet", "")
  }

  // Nach jedem Zeichnen nachsehen, ob das Ziel woanders ist (Auswahl gewechselt, Zahl daneben breiter geworden)
  useLayoutEffect(() => richte(false))
  // Ändert sich der Platz (Fenster, eingeklapptes Menü), springt sie ohne Schwung mit
  useEffect(() => {
    const rahmen = rahmenVon(ref.current)
    if (!rahmen) return
    const beobachter = new ResizeObserver(() => richte(true))
    beobachter.observe(rahmen)
    return () => {
      beobachter.disconnect()
      stand.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur einmal beobachten, `richte` liest alles aus Refs
  }, [])

  return <motion.span ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute hidden in-data-gleitet:block", className)} style={{ left: x, top: y, width: breite, height: hoehe }} />
}

/** Platzhalter im gewählten Element: legt Ort und Größe der Markierung fest */
export function GleitZiel({ className }: { className?: string }) {
  return <span data-gleit="" aria-hidden="true" className={cn("absolute inset-0 in-data-gleitet:invisible", className)} />
}
// ===== KI ENDE: Gleitende Markierung (ganze Datei) =====
