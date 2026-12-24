"use client"

import { useEffect, useRef } from "react"
import { animate } from "motion/react"

import { wenigerBewegung } from "@/components/bewegung/feder"
import { cn } from "@/lib/utils"

/**
 * Kasten, dessen Höhe mit einer Feder mitgeht, wenn sich sein Inhalt ändert (Tabelle statt Diagramm, eine Zeile mehr …).
 * Was darunter steht, rutscht dadurch weich nach, statt zu springen. In Ruhe ist die Höhe wieder „auto“ und nichts ist
 * abgeschnitten. `className` gilt für den Inhalt.
 */
export function WeicheHoehe({ children, className }: { children: React.ReactNode; className?: string }) {
  const aussen = useRef<HTMLDivElement>(null)
  const innen = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const kasten = aussen.current
    const inhalt = innen.current
    if (!kasten || !inhalt) return
    let vorher = inhalt.offsetHeight
    let lauf: ReturnType<typeof animate> | undefined
    const ruhe = () => {
      kasten.style.height = ""
      kasten.style.overflow = ""
    }
    // Der Beobachter meldet sich nach dem Umbruch, aber vor dem Zeichnen: Der Sprung ist nie zu sehen
    const beobachter = new ResizeObserver(() => {
      const neu = inhalt.offsetHeight
      const von = lauf ? kasten.offsetHeight : vorher
      vorher = neu
      // Höhe 0: Der Kasten ist gerade verborgen (andere Seite, zugeklappt)
      if (Math.abs(neu - von) < 2 || !neu || !von || wenigerBewegung()) return
      lauf?.stop()
      kasten.style.height = `${von}px`
      kasten.style.overflow = "clip"
      lauf = animate(von, neu, {
        type: "spring",
        stiffness: 260,
        damping: 27,
        onUpdate: (h) => {
          kasten.style.height = `${h}px`
        },
        onComplete: () => {
          lauf = undefined
          ruhe()
        },
      })
    })
    beobachter.observe(inhalt)
    return () => {
      beobachter.disconnect()
      lauf?.stop()
      ruhe()
    }
  }, [])

  return (
    <div ref={aussen} data-weiche-hoehe="">
      <div ref={innen} className={cn("grid grid-cols-1", className)}>
        {children}
      </div>
    </div>
  )
}
