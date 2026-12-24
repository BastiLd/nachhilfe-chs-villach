"use client"

// ===== KI START: Zahl zählt hoch (ganze Datei) =====
// Eine Kennzahl zählt hoch, sobald ihre Karte auftritt (bewegung/welle.ts), und läuft bei einer Änderung weich zum
// neuen Wert. Im HTML steht von Anfang an die richtige Zahl (für Vorlese-Programme und ohne JavaScript). War die Seite
// schon zu sehen, bevor JavaScript da war, bleibt die Zahl einfach stehen: kein Sprung auf 0.
// „Weniger Bewegung“: Die Zahl steht einfach da.

import { useEffect, useRef, useState } from "react"
import { animate } from "motion/react"

import { beimAuftritt } from "@/components/bewegung/welle"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"

const ganzeZahl = (wert: number) => String(Math.round(wert))

type Props = {
  ziel: number
  /** Wie die Zahl geschrieben wird (auch die Zwischenwerte) */
  format?: (wert: number) => string
  /** Unterwegs auf diese Schritte runden (Beträge in Cent: 100), damit keine krummen Kommastellen aufblitzen */
  schritt?: number
}

export function Hochzaehlen({ ziel, format = ganzeZahl, schritt = 1 }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const ruhig = useWenigerBewegung()
  // React schreibt den Text nur einmal: Danach gehört er dieser Animation (sonst blitzte bei einer Änderung kurz der Endwert auf)
  const [erstes] = useState(() => format(ziel))
  /** Wert, der gerade dasteht; null: noch nicht aufgetreten */
  const stand = useRef<number | null>(null)
  const schreibweise = useRef(format)
  useEffect(() => {
    schreibweise.current = format
  }, [format])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const schreibe = (wert: number) => {
      stand.current = wert
      el.textContent = schreibweise.current(wert)
    }
    let lauf: ReturnType<typeof animate> | undefined
    const laufe = (von: number, ms: number) => {
      if (ruhig || von === ziel) return schreibe(ziel)
      schreibe(von)
      lauf = animate(von, ziel, {
        delay: ms / 1000,
        duration: Math.min(1.3, 0.6 + Math.log10(1 + Math.abs(ziel - von)) * 0.28),
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (wert) => schreibe(Math.round(wert / schritt) * schritt),
        onComplete: () => schreibe(ziel),
      })
    }
    let ende: (() => void) | undefined
    if (stand.current !== null) laufe(stand.current, 0)
    else ende = beimAuftritt(el, (ms) => laufe(ms === null ? ziel : 0, (ms ?? 0) + 120))
    return () => {
      ende?.()
      lauf?.stop()
    }
  }, [ziel, ruhig, schritt])

  return <span ref={ref}>{erstes}</span>
}
// ===== KI ENDE: Zahl zählt hoch (ganze Datei) =====
