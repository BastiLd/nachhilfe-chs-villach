"use client"

// ===== KI START: Zahl zählt hoch (ganze Datei) =====
// Eine Kennzahl zählt von 0 hoch, sobald sie ins Bild kommt, und läuft bei einer Änderung weich zum neuen Wert.
// Im HTML steht von Anfang an die richtige Zahl (für Vorlese-Programme und ohne JavaScript). Die Kachel selbst
// blendet erst beim Hinscrollen ein (components/erscheinen.tsx), darum sieht man keinen Sprung auf 0.
// „Weniger Bewegung“: Die Zahl steht einfach da.

import { useEffect, useRef, useState } from "react"
import { animate, useInView } from "motion/react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"

export function Hochzaehlen({ ziel }: { ziel: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const zuSehen = useInView(ref, { once: true })
  const ruhig = useWenigerBewegung()
  // React schreibt den Text nur einmal: Danach gehört er dieser Animation (sonst blitzte bei einer Änderung kurz der Endwert auf)
  const [erstes] = useState(ziel)
  const stand = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el || !zuSehen) return
    const von = stand.current
    stand.current = ziel
    if (ruhig || von === ziel) {
      el.textContent = String(ziel)
      return
    }
    const lauf = animate(von, ziel, {
      duration: Math.min(0.9, 0.4 + Math.abs(ziel - von) * 0.03),
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (wert) => {
        el.textContent = String(Math.round(wert))
      },
    })
    return () => lauf.stop()
  }, [ziel, zuSehen, ruhig])

  return <span ref={ref}>{erstes}</span>
}
// ===== KI ENDE: Zahl zählt hoch (ganze Datei) =====
