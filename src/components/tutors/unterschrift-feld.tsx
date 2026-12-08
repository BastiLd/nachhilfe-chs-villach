"use client"

// Unterschriftsfeld: mit Finger, Stift oder Maus unterschreiben. Die Striche werden als SVG-Pfad festgehalten
// (im Raster BREITE × HOEHE, unabhängig von der Größe am Bildschirm). So landet die Unterschrift gestochen scharf
// und klein im PDF. Wer nicht zeichnen kann oder will (z. B. nur mit der Tastatur), setzt stattdessen den eigenen
// Namen ein (Knopf darunter, regelt der Dialog).

import { useRef, useState } from "react"
import { Eraser } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const BREITE = 600
export const HOEHE = 200

type Punkt = [number, number]

/** Striche als Pfad: gerade Stücke zwischen den Punkten, ein einzelner Punkt wird ein kurzer Tupfer */
export function strichePfad(striche: Punkt[][]) {
  const r = (n: number) => Math.round(n * 10) / 10
  return striche
    .map((s) => (s.length === 1 ? `M${r(s[0][0])} ${r(s[0][1])}h0.1` : `M${s.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}`))
    .join("")
}

export function UnterschriftFeld({ onChange, beschriftung, className }: { onChange: (pfad: string | null) => void; beschriftung: string; className?: string }) {
  const [striche, setStricheState] = useState<Punkt[][]>([])
  // Derselbe Stand zum Lesen in den Zeiger-Ereignissen (ohne auf das nächste Zeichnen zu warten)
  const aktuell = useRef<Punkt[][]>([])
  const zeichnet = useRef(false)

  function setStriche(neu: Punkt[][]) {
    aktuell.current = neu
    setStricheState(neu)
  }
  const flaeche = useRef<SVGSVGElement>(null)

  function punkt(e: React.PointerEvent): Punkt {
    const r = flaeche.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * BREITE, ((e.clientY - r.top) / r.height) * HOEHE]
  }

  function setze(neu: Punkt[][]) {
    setStriche(neu)
    onChange(neu.length ? strichePfad(neu) : null)
  }

  return (
    <div className={cn("grid grid-cols-1 gap-2", className)}>
      <div className="relative">
        <svg
          ref={flaeche}
          viewBox={`0 0 ${BREITE} ${HOEHE}`}
          role="img"
          aria-label={striche.length ? `${beschriftung}: unterschrieben` : `${beschriftung}: noch leer`}
          // Beim Zeichnen soll die Seite nicht scrollen
          style={{ touchAction: "none" }}
          className="block aspect-[3/1] w-full cursor-crosshair rounded-tile bg-white ring-1 ring-linie"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            zeichnet.current = true
            setStriche([...aktuell.current, [punkt(e)]])
          }}
          onPointerMove={(e) => {
            if (!zeichnet.current) return
            const p = punkt(e)
            const alt = aktuell.current
            const letzter = alt.at(-1)
            const ende = letzter?.at(-1)
            // Sehr kleine Bewegungen auslassen: Das hält den Pfad kurz
            if (!letzter || !ende || Math.hypot(p[0] - ende[0], p[1] - ende[1]) < 2) return
            setStriche([...alt.slice(0, -1), [...letzter, p]])
          }}
          onPointerUp={() => {
            if (!zeichnet.current) return
            zeichnet.current = false
            // Erst am Ende eines Strichs melden: So entsteht nicht bei jeder Bewegung ein neuer Pfad
            onChange(aktuell.current.length ? strichePfad(aktuell.current) : null)
          }}
          onPointerCancel={() => {
            zeichnet.current = false
          }}
        >
          <line x1="40" y1="160" x2={BREITE - 40} y2="160" stroke="#c7ced6" strokeWidth="2" strokeDasharray="8 8" />
          {striche.length ? (
            <path d={strichePfad(striche)} fill="none" stroke="#1c3f8f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <text x={BREITE / 2} y="110" textAnchor="middle" fontSize="26" fill="#8a94a0" className="pointer-events-none select-none">
              Hier unterschreiben
            </text>
          )}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Mit dem Finger, einem Stift oder der Maus.</p>
        <Button type="button" variant="ghost" size="sm" disabled={!striche.length} onClick={() => setze([])}>
          <Eraser />
          Neu unterschreiben
        </Button>
      </div>
    </div>
  )
}
