"use client"

import { useState } from "react"

type Props = {
  /** Ein Punkt je Woche, älteste zuerst (z. B. aus `terminProWoche`) */
  punkte: { label: string; wert: number }[]
  /** Wofür die Zahlen stehen, z. B. „Termine“ */
  unit: string
}

const W = 132
const H = 44
const PAD = 6

/** Mini-Kurve für eine Kachel. Beim Darüberfahren oder Antippen zeigt sie den Wert der Woche. */
export function Sparkline({ punkte, unit }: Props) {
  const [active, setActive] = useState<number | null>(null)
  if (!punkte.length) return null
  const values = punkte.map((p) => p.wert)
  const last = values.length - 1
  const max = Math.max(...values)
  const min = Math.min(...values)
  const step = last > 0 ? (W - 2 * PAD) / last : 0
  const x = (i: number) => (last > 0 ? PAD + i * step : W / 2)
  const y = (v: number) => PAD + (H - 2 * PAD) * (1 - (v - min) / (max - min || 1))

  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  const area = `${line} L${x(last).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`
  const shown = active !== null && active <= last ? active : last

  return (
    <div className="relative shrink-0" onPointerLeave={() => setActive(null)}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${unit} pro Woche: ${punkte.map((p) => `${p.label} ${p.wert}`).join(", ")}`}
        className="overflow-visible"
      >
        <path d={area} fill="var(--primary)" fillOpacity={0.1} className="blendet-ein" style={{ "--nr": 9 } as React.CSSProperties} />
        <path d={line} pathLength={1} fill="none" stroke="var(--primary)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="zeichnet-sich" />
        {active !== null ? <line x1={x(shown)} x2={x(shown)} y1={0} y2={H} stroke="var(--border)" strokeWidth={1} /> : null}
        {/* Der Punkt springt am Ende der Linie auf und federt dann von Woche zu Woche */}
        <g className="transition-transform duration-500 ease-feder motion-reduce:transition-none" style={{ transform: `translate(${x(shown)}px, ${y(values[shown])}px)` }}>
          <circle r={4} fill="var(--primary)" stroke="var(--card)" strokeWidth={2} className="springt-auf" style={{ "--nr": 9 } as React.CSSProperties} />
        </g>
        {values.map((_, i) => (
          <rect key={i} x={x(i) - (step || W) / 2} y={0} width={step || W} height={H} fill="transparent" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
        ))}
      </svg>
      {active !== null ? (
        <div
          className="pointer-events-none absolute bottom-full mb-1 -translate-x-1/2 rounded-[8px] transition-[left] duration-500 ease-feder-weich motion-reduce:transition-none motion-safe:animate-in motion-safe:fade-in-0 bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-weich ring-1 ring-linie"
          style={{ left: Math.min(Math.max(x(shown), 40), W - 40) }}
        >
          <span className="text-muted-foreground">{punkte[shown].label}</span>{" "}
          <span className="font-bold">
            {values[shown]} {unit}
          </span>
        </div>
      ) : null}
    </div>
  )
}
