"use client"

// Gemeinsame Teile der Schritte in der Begrüßung: Überschrift (bekommt nach einem Wechsel den Fokus), das Raster
// „Text links, Bild rechts“ und `Neigbar` (Karten, die sich zum Zeiger neigen). Eigene Datei, damit die Schritte
// in mehreren Dateien liegen können.
// Farbige Wörter in einer Überschrift bekommen die Klasse `markiert`: Darunter zieht sich ein Markierstrich
// (globals.css).

import { useEffect, useRef } from "react"
import { motion, useMotionTemplate, useSpring, useTransform } from "motion/react"

import { cn } from "@/lib/utils"

export const titelId = (i: number) => `willkommen-titel-${i + 1}`

// Größe wächst mit der Breite, bleibt aber auf niedrigen Bildschirmen (Handy quer) kleiner
export const titelKlasse = "font-heading text-[length:min(max(2.25rem,5.4vw),8.5dvh,3.5rem)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance"

/** Überschrift eines Schritts. Bekommt nach einem Wechsel den Fokus, damit Screenreader dort weiterlesen. */
export function Titel({ schritt, fokus, className, children }: { schritt: number; fokus: boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (fokus) ref.current?.focus({ preventScroll: true })
  }, [fokus])
  return (
    <h1 ref={ref} id={titelId(schritt)} tabIndex={-1} className={cn(titelKlasse, "outline-none", className)}>
      {children}
    </h1>
  )
}

/**
 * Schritte ab dem zweiten: am Handy und Tablet untereinander (Tablet: mittige Spalte), ab lg Text und Bild nebeneinander.
 * Am quer gehaltenen Handy (niedrig und breit) auch nebeneinander und so breit wie Kopf und Fuß.
 */
export const spalten =
  "mx-auto flex w-full max-w-xl flex-1 flex-col px-6 lg:max-w-5xl lg:flex-row lg:items-center lg:px-10 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:flex-row [@media(orientation:landscape)_and_(max-height:31rem)]:items-center [@media(orientation:landscape)_and_(max-height:31rem)]:gap-8"

const NEIG_FEDER = { stiffness: 220, damping: 18, mass: 0.6 }

/**
 * Lässt eine Karte in 3D zum Zeiger kippen: Unter der Maus neigt sie sich zu ihr hin, ein Finger drückt sie an
 * seiner Stelle leicht ein. Dazu wandert ein feiner Lichtschein über die Fläche. Reine Spielerei für Bilder und
 * Beispiel-Karten der Begrüßung (nichts für Formulare). Bei „Weniger Bewegung“ passiert nichts.
 * Die Klassen der Karte (Farbe, Rundung, Schatten) gehören auf dieses Element: Der Schein übernimmt die Rundung.
 */
export function Neigbar({ reduce, staerke = 8, className, children }: { reduce: boolean; staerke?: number; className?: string; children: React.ReactNode }) {
  const rotateX = useSpring(0, NEIG_FEDER)
  const rotateY = useSpring(0, NEIG_FEDER)
  const scale = useSpring(1, NEIG_FEDER)
  const licht = useSpring(0, { stiffness: 160, damping: 24 })
  const lichtX = useTransform(rotateY, [-staerke, staerke], [8, 92])
  const lichtY = useTransform(rotateX, [staerke, -staerke], [8, 92])
  const schein = useMotionTemplate`radial-gradient(circle at ${lichtX}% ${lichtY}%, rgb(110 160 255 / 0.13), transparent 62%)`

  function zeigt(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 2 * staerke)
    rotateX.set(((e.clientY - r.top) / r.height - 0.5) * -2 * staerke)
    licht.set(1)
  }
  function ruhe() {
    rotateX.set(0)
    rotateY.set(0)
    scale.set(1)
    licht.set(0)
  }
  return (
    <motion.div
      className={cn("relative", className)}
      style={{ rotateX, rotateY, scale, transformPerspective: 900 }}
      onPointerMove={zeigt}
      onPointerDown={(e) => {
        zeigt(e)
        if (!reduce) scale.set(0.97)
      }}
      // Die Maus bleibt nach dem Loslassen auf der Karte (sie neigt sich weiter), ein Finger ist dann weg
      onPointerUp={(e) => (e.pointerType === "mouse" ? scale.set(1) : ruhe())}
      onPointerLeave={ruhe}
      onPointerCancel={ruhe}
    >
      {children}
      <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: schein, opacity: licht }} />
    </motion.div>
  )
}
