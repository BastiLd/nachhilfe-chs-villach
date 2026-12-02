"use client"

// ===== KI START: Ruhiges Erscheinen von Karten und Listen (ganze Datei) =====
// Karten blenden einmal sanft ein und gleiten dabei ein kleines Stück hoch, sobald sie ins Bild kommen. Bewusst
// zurückhaltend: kurz, ohne Feder, und eine Reihe staffelt höchstens sechs Karten (danach kommen alle gleichzeitig).
// „Weniger Bewegung“: Es bleibt nur das Einblenden. Das Gleiten nimmt MotionConfig (reducedMotion="user") weg, siehe
// motion-provider.tsx; `useWenigerBewegung` macht auch das Einblenden kürzer.
// Beim Drucken ist alles sofort sichtbar (globals.css, [data-erscheinen]), auch was nie ins Bild gescrollt wurde.

import { motion } from "motion/react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"

const ELEMENTE = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  li: motion.li,
} as const

type Props = {
  /** Welches Element (Standard: div) */
  as?: keyof typeof ELEMENTE
  /** Platz in einer Reihe: staffelt das Erscheinen leicht (0, 1, 2 …) */
  nr?: number
  id?: string
  className?: string
  style?: React.CSSProperties
  role?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  children?: React.ReactNode
}

const AUSGANG = { opacity: 0, y: 12 }
const ZIEL = { opacity: 1, y: 0 }

export function Erscheinen({ as = "div", nr = 0, children, ...rest }: Props) {
  const ruhig = useWenigerBewegung()
  const Element = ELEMENTE[as]
  return (
    <Element
      data-erscheinen=""
      initial={AUSGANG}
      whileInView={ZIEL}
      // Schon etwas bevor die Karte ganz unten ins Bild kommt, damit beim Scrollen nichts leer wirkt
      viewport={{ once: true, margin: "0px 0px -32px 0px" }}
      transition={{ duration: ruhig ? 0.2 : 0.4, ease: [0.22, 1, 0.36, 1], delay: ruhig ? 0 : Math.min(nr, 6) * 0.05 }}
      {...rest}
    >
      {children}
    </Element>
  )
}
// ===== KI ENDE: Ruhiges Erscheinen von Karten und Listen (ganze Datei) =====
