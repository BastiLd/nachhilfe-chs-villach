"use client"

// Kleine Diagramme: eine Rangliste aus waagrechten Balken (eine Farbe, größter zuerst) und eine Platz-Anzeige
// aus Kästchen (belegt und frei). Die Zahlen stehen immer als Text daneben, die Balken zeigen nur das Verhältnis.

import { motion } from "motion/react"

import { cn } from "@/lib/utils"

export type BalkenEintrag = {
  key: string
  name: string
  zusatz?: React.ReactNode
  /** Wert für die Länge (z. B. Cent) */
  wert: number
  /** Was als Zahl dasteht, z. B. „120 €“ */
  text: string
  /** Kleiner Zusatz unter der Zahl, z. B. „20 € im Monat“ */
  unterText?: string
}

/**
 * Rangliste: je Zeile Name, darunter der Balken, rechts die Zahl. Balken 10 px hoch, an der Nulllinie eckig,
 * am Ende 4 px rund; sie wachsen beim ersten Zeichnen mit einer Feder (bei „weniger Bewegung“ sofort da).
 */
export function BalkenListe({ eintraege, farbe, beschriftung, className }: { eintraege: BalkenEintrag[]; farbe: string; beschriftung: string; className?: string }) {
  const max = Math.max(...eintraege.map((e) => e.wert), 1)
  return (
    <ul className={cn("grid grid-cols-1 gap-3.5", className)} aria-label={beschriftung}>
      {eintraege.map((e, i) => (
        <li key={e.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-1.5">
          <div className="grid min-w-0 grid-cols-1">
            <span className="font-bold [overflow-wrap:anywhere]">{e.name}</span>
            {e.zusatz ? <span className="text-xs text-muted-foreground">{e.zusatz}</span> : null}
          </div>
          <div className="row-span-2 grid grid-cols-1 justify-items-end self-center text-right">
            <span className="font-heading text-h3 whitespace-nowrap tabular-nums">{e.text}</span>
            {e.unterText ? <span className="text-xs whitespace-nowrap text-muted-foreground">{e.unterText}</span> : null}
          </div>
          <div className="h-2.5" aria-hidden="true">
            {e.wert > 0 ? (
              <motion.div
                className="h-full rounded-r-[4px]"
                style={{ width: `${Math.max(1.5, (e.wert / max) * 100)}%`, background: farbe, originX: 0 }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ type: "spring", stiffness: 180, damping: 24, delay: 0.05 * i }}
              />
            ) : (
              <div className="h-full w-1.5 rounded-r-[4px] bg-linie" />
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Plätze als Kästchen: belegt in der Farbe, frei in einer helleren Stufe derselben Farbe (wie eine Füllstandsanzeige) */
export function Plaetze({ belegt, gesamt, farbe, hell, className }: { belegt: number; gesamt: number; farbe: string; hell: string; className?: string }) {
  return (
    <div role="img" aria-label={`${Math.min(belegt, gesamt)} von ${gesamt} Plätzen belegt`} className={cn("flex gap-0.5", className)}>
      {Array.from({ length: gesamt }, (_, i) => (
        <motion.span
          key={i}
          className="h-3 min-w-0 flex-1 rounded-[4px]"
          // Belegte Plätze mit kleiner Kante unten: wirken wie eingesteckte Kärtchen
          style={{ background: i < belegt ? farbe : hell, boxShadow: i < belegt ? "inset 0 -2px 0 rgb(0 0 0 / 0.16)" : undefined, originX: 0 }}
          initial={{ scaleX: 0.2, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.04 * i }}
        />
      ))}
    </div>
  )
}
