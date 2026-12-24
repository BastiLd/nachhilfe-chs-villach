"use client"

// ===== KI START: Figur mit Schild (ganze Datei) =====
// Das Bild zu leeren Seiten: Eine Figur schaut über ein Schild und hält es mit beiden Händen fest. Auf dem Schild steht
// das Symbol der Seite. Dahinter liegt ein Fleck im Pastellton, darum schweben Rauten in den Farben der CHS (wie im Logo).
// Alle Maße stehen in em: Die Schriftgröße des Elements macht das ganze Bild größer oder kleiner.
// Reiner Schmuck für Screenreader, der Text steht immer daneben. Die Bewegungen stehen in globals.css (Schild-Figur).

import type { LucideIcon } from "lucide-react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import type { Pastell } from "@/components/ds"
import { hautfarben, mix, shade, type AvatarConfig } from "@/lib/avatar"
import { cn } from "@/lib/utils"

const toene: Record<Pastell, { fleck: string; symbol: string }> = {
  minze: { fleck: "bg-minze", symbol: "text-auf-minze" },
  pfirsich: { fleck: "bg-pfirsich", symbol: "text-auf-pfirsich" },
  lila: { fleck: "bg-lila", symbol: "text-auf-lila" },
  himmel: { fleck: "bg-himmel", symbol: "text-auf-himmel" },
  butter: { fleck: "bg-butter", symbol: "text-auf-butter" },
  rosa: { fleck: "bg-rosa", symbol: "text-auf-rosa" },
}

const pastellReihe: Pastell[] = ["himmel", "butter", "minze", "lila", "pfirsich", "rosa"]

/** Fester Pastellton zu einem Text: So hat jede leere Seite ihre eigene Farbe, und Server und Browser wählen dieselbe */
export function pastellZu(text: string): Pastell {
  let summe = 0
  for (const zeichen of text) summe = (summe * 31 + zeichen.charCodeAt(0)) % 9973
  return pastellReihe[summe % pastellReihe.length]
}

const rauten = [
  { farbe: "bg-(--chs-tuerkis)", ort: "left-[0.7em] top-[1.9em] size-[0.72em]", nr: 0 },
  { farbe: "bg-(--chs-orange)", ort: "right-[0.9em] top-[0.9em] size-[0.86em]", nr: 1 },
  { farbe: "bg-(--chs-rot)", ort: "right-[0.2em] top-[3.2em] size-[0.52em]", nr: 2 },
]

/** Vier Finger, die von hinten über den Rand des Schilds greifen */
function Hand({ haut, className }: { haut: string; className: string }) {
  const rand = mix(shade(haut, -0.2), "#A23A5C", 0.2)
  return (
    <svg viewBox="0 0 27 15" className={cn("absolute h-[0.86em] w-[1.55em]", className)}>
      {[0.6, 7, 13.4, 19.8].map((x, i) => (
        <rect key={x} x={x} y={i === 0 || i === 3 ? 1.6 : 0.6} width="6.6" height={i === 0 || i === 3 ? 12 : 13.6} rx="3.3" fill={i % 2 ? haut : mix(haut, "#FFF6EC", 0.28)} stroke={rand} strokeWidth="0.7" />
      ))}
    </svg>
  )
}

export function SchildFigur({
  config,
  icon: Icon,
  farbe,
  gesicht,
  className,
}: {
  config: AvatarConfig
  icon: LucideIcon
  farbe: Pastell
  /** Anderer Ausdruck als der eigene, passend zur Lage */
  gesicht?: AvatarConfig["gesicht"]
  /** Größe über die Schriftgröße, z. B. `text-[0.8rem]` */
  className?: string
}) {
  const ton = toene[farbe]
  const haut = hautfarben[config.haut] ?? hautfarben[1]
  return (
    <span aria-hidden="true" data-schild-figur="" className={cn("relative block h-[8.9em] w-[11.5em] shrink-0 text-base", className)}>
      <span className={cn("absolute top-[0.7em] left-1/2 h-[6.9em] w-[8.4em] -translate-x-1/2 rounded-[52%_48%_46%_54%/56%_54%_46%_44%]", ton.fleck)} />
      {rauten.map((r) => (
        <span key={r.farbe} data-raute="" className={cn("absolute rotate-45 rounded-[0.16em]", r.ort, r.farbe)} style={{ "--nr": r.nr } as React.CSSProperties} />
      ))}
      {/* Unten abgeschnitten: Die hängenden Arme sollen nicht unter dem Schild hervorschauen */}
      <span data-guckt="" className="absolute top-0 left-1/2 block size-[6.7em] -translate-x-1/2 [clip-path:inset(-3em_-3em_0)]">
        <AvatarFigure config={gesicht ? { ...config, gesicht } : config} crop="buste" lebendig className="size-full" />
      </span>
      <span data-schild="" className="absolute inset-x-[1.7em] bottom-[0.25em] flex h-[3.2em] items-center justify-center rounded-[0.85em] border-2 border-tinte/85 bg-card shadow-[0.22em_0.22em_0_var(--ds-tinte)] dark:border-linie dark:bg-vertieft dark:shadow-[0.22em_0.22em_0_rgb(0_0_0/0.5)]">
        <Hand haut={haut} className="-top-[0.5em] left-[0.95em]" />
        <Hand haut={haut} className="-top-[0.5em] right-[0.95em] -scale-x-100" />
        <Icon className={cn("size-[1.7em]", ton.symbol)} />
      </span>
    </span>
  )
}
// ===== KI ENDE: Figur mit Schild =====
