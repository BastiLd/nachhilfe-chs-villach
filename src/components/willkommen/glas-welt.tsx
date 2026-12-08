"use client"

// ===== KI START: Glas-Ebene der Begrüßung (ganze Datei) =====
// Die durchsichtige Zeichenfläche der Begrüßung: liegt fest über dem ganzen Fenster und zeigt alles, was aus Glas
// ist (schwebende Seifenblasen in allen Schritten, Glas über den Blasen mit den Figuren, die Glaskugel mit dem
// Logo, den Vorspann, Tropfen beim Zerplatzen). Gerechnet wird in willkommen/glas-maschine.ts, hier steht nur die
// Verbindung zu React: starten, den Stand weitergeben (Schritt, Farbe, Vorspann), aufräumen.
//
// Lage: Im ersten Schritt liegt die Ebene ÜBER dem Inhalt (das Glas muss über den Blasen mit den Figuren sein),
// in allen anderen DAHINTER, damit keine Blase über Text oder Eingabefeldern schwebt. Für eine Feier kommt sie
// kurz nach vorne. Sie nimmt nie Klicks an (`pointer-events-none`).
// Ohne WebGL bleibt die Fläche leer und `onGlas` meldet nie `true`: Dann zeigt die Begrüßung gemalte Glanzpunkte.

import { useEffect, useRef, useState } from "react"
import type { MotionValue } from "motion/react"

import { starteGlas, type GlasSteuerung } from "@/components/willkommen/glas-maschine"
import { cn } from "@/lib/utils"

/** "#EEF2F5" als drei Zahlen von 0 bis 1 */
function alsZahlen(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function GlasWelt({
  reduce,
  zeiger,
  schritt,
  richtung,
  farbe,
  vorspann,
  ruhe,
  onGlas,
}: {
  reduce: boolean
  zeiger: { x: MotionValue<number>; y: MotionValue<number> }
  schritt: number
  richtung: number
  /** Farbe der Bühne als "#RRGGBB" */
  farbe: string
  /** Der Vorspann läuft: zwei Blasen werden eine */
  vorspann: boolean
  /** Vor und während des Vorspanns schwebt noch nichts */
  ruhe: boolean
  onGlas: (an: boolean) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const steuerung = useRef<GlasSteuerung | null>(null)
  const [vorne, setVorne] = useState(false)
  // Die Motion-Werte selbst bleiben gleich, auch wenn `zeiger` bei jedem Zeichnen ein neues Objekt ist
  const { x, y } = zeiger

  // Starten mit einem neutralen Stand: Der Effekt darunter läuft gleich danach und gibt den echten weiter
  useEffect(() => {
    const flaeche = ref.current
    const wurzel = flaeche?.parentElement
    if (!flaeche || !wurzel) return
    const maschine = starteGlas(flaeche, wurzel, { blick: () => [x.get(), y.get()], onGlas, onVorne: setVorne }, { schritt: 0, richtung: 1, vorspann: false, ruhe: true, reduce: false, ton: [0.93, 0.95, 0.96] })
    steuerung.current = maschine
    return () => {
      maschine?.ende()
      steuerung.current = null
    }
  }, [x, y, onGlas])

  useEffect(() => {
    steuerung.current?.setze({ schritt, richtung, vorspann, ruhe, reduce, ton: alsZahlen(farbe) })
  }, [schritt, richtung, vorspann, ruhe, reduce, farbe])

  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none fixed inset-0 size-full", schritt === 0 || vorne ? "z-5" : "z-0")} />
}
// ===== KI ENDE: Glas-Ebene der Begrüßung (ganze Datei) =====
