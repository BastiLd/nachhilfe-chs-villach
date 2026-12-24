"use client"

// ===== KI START: Gleitende Schritt-Anzeige (ganze Datei) =====
// Die Punkte oben in der Begrüßung. Die dunkle Markierung gleitet zum gewählten Schritt und dehnt sich dabei
// wie Gummi: Die vordere Kante ist schnell, die hintere federt hinterher (Vorlage „Gleitendes Rechteck“ aus
// den Web-Effekten, hier mit den Federn von Motion statt CSS). Unterwegs wird sie kurz flacher (Squash).
// Erledigte Schritte sind dunkler als die kommenden. Jeder Punkt ist ein echter Knopf (2,5 rem = 40 px, auf sehr
// schmalen Handys 2 rem breit, sonst hätte „Überspringen“ daneben keinen Platz).
// Die Markierung ist deckend: Der Punkt darunter scheint nicht durch.
// Gerechnet wird in Knopf-Breiten und gezeichnet in rem (--punkt), wie die Knöpfe selbst: So sitzt die Markierung auch
// bei größerer Standardschrift im Browser genau auf dem Punkt.
// „Weniger Bewegung“: Die Markierung springt ohne Gleiten.

import { useEffect } from "react"
import { animate, motion, useMotionValue, useTransform } from "motion/react"

import { cn } from "@/lib/utils"

/** Länge der Markierung als Anteil eines Knopfs (26 von 40 px) */
const LANG = 0.65

/** Linke Kante der Markierung über Punkt i, in Knopf-Breiten */
const linkeKante = (i: number) => i + (1 - LANG) / 2

/** Liegt die Markierung schon (fast) genau dort? */
const da = (wert: number, ziel: number) => Math.abs(wert - ziel) < 0.001

export function SchrittPunkte({
  titel,
  aktiv,
  onWahl,
  reduce,
}: {
  titel: readonly string[]
  aktiv: number
  onWahl: (i: number) => void
  reduce: boolean
}) {
  const links = useMotionValue(linkeKante(aktiv))
  const rechts = useMotionValue(linkeKante(aktiv) + LANG)
  const left = useTransform(links, (v) => `calc(${v} * var(--punkt))`)
  const breite = useTransform(() => `calc(${rechts.get() - links.get()} * var(--punkt))`)
  const hoehe = useMotionValue(1)

  useEffect(() => {
    const ziel = linkeKante(aktiv)
    // Jeder Lauf beginnt dort, wo die Markierung gerade IST, nicht wo sie zuletzt hinsollte: Ein neuer Wechsel
    // mitten im Gleiten übernimmt nahtlos, und ein abgebrochener Lauf (Seite kurz versteckt, doppelter Effekt im
    // Entwicklungsmodus) endet trotzdem am Ziel. Liegt sie schon dort (erstes Zeichnen), passiert nichts.
    if (da(links.get(), ziel) && da(rechts.get(), ziel + LANG)) {
      hoehe.jump(1)
      return
    }
    if (reduce) {
      links.jump(ziel)
      rechts.jump(ziel + LANG)
      hoehe.jump(1)
      return
    }
    const vor = ziel > links.get()
    const schnell = { type: "spring", stiffness: 560, damping: 40 } as const
    const traege = { type: "spring", stiffness: 190, damping: 19 } as const
    const a = animate(links, ziel, vor ? traege : schnell)
    const b = animate(rechts, ziel + LANG, vor ? schnell : traege)
    const c = animate(hoehe, [hoehe.get(), 0.7, 1], { duration: 0.42, ease: "easeInOut" })
    return () => {
      a.stop()
      b.stop()
      c.stop()
    }
  }, [aktiv, reduce, links, rechts, hoehe])

  return (
    <nav aria-label="Schritte der Begrüßung" className="relative [--punkt:2.5rem] max-[379px]:[--punkt:2rem]">
      <ol className="flex items-center">
        {titel.map((t, i) => (
          <li key={t}>
            <button
              type="button"
              aria-current={aktiv === i ? "step" : undefined}
              aria-label={`Schritt ${i + 1} von ${titel.length}: ${t}`}
              onClick={() => onWahl(i)}
              className="group flex h-10 w-(--punkt) items-center justify-center rounded-[10px] outline-none hover:bg-tinte/5 focus-visible:ring-3 focus-visible:ring-marke/60"
            >
              <span
                aria-hidden="true"
                className={cn("block size-2.5 rounded-full transition-colors duration-300 group-hover:bg-tinte/55", i < aktiv ? "bg-tinte/45" : "bg-tinte/25")}
              />
            </button>
          </li>
        ))}
      </ol>
      {/* Die Markierung liegt über den Punkten (außerhalb der Liste: in einer Liste stehen nur Einträge) */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -mt-[0.3125rem] h-2.5 rounded-[0.3125rem] bg-tinte"
        style={{ left, width: breite, scaleY: hoehe }}
      />
    </nav>
  )
}
// ===== KI ENDE: Gleitende Schritt-Anzeige (ganze Datei) =====
