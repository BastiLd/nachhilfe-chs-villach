"use client"

import { useState } from "react"

import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { cn } from "@/lib/utils"

type Slice = { key: string; label: string; wert: number }

// Diagrammfarben in fester Reihenfolge (geprüft auf Farbfehlsichtigkeit, siehe globals.css)
const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

const SIZE = 168
const STROKE = 22
const R = (SIZE - STROKE) / 2
const C = 2 * Math.PI * R
const GAP = 2.5

/** Ring mit Anteilen und Legende. Die Legende zeigt alle Zahlen, damit nichts nur über Farbe läuft. */
export function StatusRing({ data, unit }: { data: Slice[]; unit: string }) {
  const [active, setActive] = useState<string | null>(null)
  const total = data.reduce((sum, d) => sum + d.wert, 0)
  const activeSlice = data.find((d) => d.key === active)
  const percent = (v: number) => `${total ? Math.round((v / total) * 100) : 0} %`

  // Jedes Stück beginnt dort, wo die Stücke davor zusammen aufhören
  const arcs = data.map((d, i) => ({
    ...d,
    color: colors[i % colors.length],
    length: total ? (d.wert / total) * C : 0,
    offset: total ? (data.slice(0, i).reduce((sum, prev) => sum + prev.wert, 0) / total) * C : 0,
  }))

  return (
    // Maßgeblich ist die Breite der Karte: Erst wenn Ring und Legende nebeneinander Platz haben, stehen sie
    // nebeneinander (neben der Seitenleiste eines Tablets bräche sonst „47 %“ in zwei Zeilen um)
    <div className="@container w-full">
      <div className="flex flex-col items-center gap-6 @md:flex-row">
        <div className="relative shrink-0" onPointerLeave={() => setActive(null)}>
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            role="img"
            aria-label={`${unit} nach Status: ${data.map((d) => `${d.label} ${d.wert}`).join(", ")}`}
            className="-rotate-90 overflow-visible"
          >
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="var(--muted)" strokeWidth={STROKE} />
            {arcs
              .filter((a) => a.wert > 0)
              .map((a, i) => (
                <circle
                  key={a.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={R}
                  fill="none"
                  stroke={a.color}
                  strokeWidth={active === a.key ? STROKE + 5 : STROKE}
                  strokeDasharray={`${Math.max(a.length - GAP, 0.1)} ${C}`}
                  strokeDashoffset={-a.offset}
                  // Die Stücke wachsen beim Auftritt nacheinander aus ihrem Anfang; das gezeigte wird mit einer Feder dicker
                  className={cn("ring-stueck transition-[opacity,stroke-width] duration-450 ease-feder", active && active !== a.key ? "opacity-30" : "opacity-100")}
                  style={{ "--nr": i } as React.CSSProperties}
                  onPointerEnter={() => setActive(a.key)}
                  onPointerDown={() => setActive(a.key)}
                />
              ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
            <span className="font-heading text-[2rem] leading-none font-extrabold tracking-tight tabular-nums">
              <Hochzaehlen ziel={activeSlice ? activeSlice.wert : total} />
            </span>
            <span className="max-w-24 text-xs text-muted-foreground">{activeSlice ? `${activeSlice.label} · ${percent(activeSlice.wert)}` : unit}</span>
          </div>
        </div>

        <ul className="grid w-full grid-cols-1 gap-1 text-small" onPointerLeave={() => setActive(null)}>
          {arcs.map((a) => (
            <li
              key={a.key}
              onPointerEnter={() => setActive(a.key)}
              className={cn("flex items-center gap-3 rounded-[8px] px-2 py-1.5 transition-colors", active === a.key && "bg-vertieft")}
            >
              <span aria-hidden="true" className="size-3 shrink-0 rounded-[4px]" style={{ background: a.color }} />
              <span className="flex-1">{a.label}</span>
              <span className="font-bold tabular-nums">{a.wert}</span>
              <span className="w-12 text-right whitespace-nowrap text-muted-foreground tabular-nums">{percent(a.wert)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
