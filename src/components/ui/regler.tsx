"use client"

// Schieberegler mit kantigem 3D-Griff: überall in der App derselbe (Kosten-Rechner, Rundung der Ecken, Verzögerung im
// Seiten-Editor). Der Zoom beim Zuschneiden eines Fotos hat seine eigene, kleinere Fassung (avatar/foto-zuschnitt.tsx).

import { cn } from "@/lib/utils"

/**
 * Schieberegler: 40 px hohe Tippfläche, sichtbar eine 10 px Spur, die bis zum Griff gefüllt ist.
 * Der Griff ist bewusst nicht rund (wie die Knöpfe) und hat unten eine Kante wie ein 3D-Knopf.
 */
export function Regler({
  id,
  wert,
  min,
  max,
  schritt = 1,
  onChange,
  textWert,
  farbe = "var(--ds-primaer)",
  className,
}: {
  id?: string
  wert: number
  min: number
  max: number
  schritt?: number
  onChange: (n: number) => void
  /** Was Screenreader beim Verschieben ansagen, z. B. „3 Jahre“ */
  textWert: string
  farbe?: string
  className?: string
}) {
  const anteil = ((wert - min) / (max - min || 1)) * 100
  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={schritt}
      value={wert}
      aria-valuetext={textWert}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ "--anteil": `${anteil}%`, "--regler": farbe } as React.CSSProperties}
      className={cn(
        // Unter der Maus wird die Spur dicker: Auch sie zeigt, dass man hier ziehen kann
        "h-10 w-full cursor-pointer appearance-none rounded-[10px] bg-transparent bg-no-repeat transition-[background-size] duration-300 ease-feder outline-none hover:[background-size:100%_14px] focus-visible:ring-3 focus-visible:ring-ring/50",
        "[background-image:linear-gradient(to_right,var(--regler)_var(--anteil),var(--ds-vertieft)_var(--anteil))] [background-position:center] [background-size:100%_10px]",
        "[&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[9px] [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-(--regler) [&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-[0_3px_0_rgb(34_48_63/0.28)] [&::-webkit-slider-thumb]:transition-[translate,scale,box-shadow] [&::-webkit-slider-thumb]:duration-450 [&::-webkit-slider-thumb]:ease-feder-wackel motion-safe:hover:[&::-webkit-slider-thumb]:scale-108 active:[&::-webkit-slider-thumb]:translate-y-px motion-safe:active:[&::-webkit-slider-thumb]:scale-x-118 motion-safe:active:[&::-webkit-slider-thumb]:scale-y-92 active:[&::-webkit-slider-thumb]:shadow-[0_1px_0_rgb(34_48_63/0.28)]",
        "[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-[9px] [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-(--regler) [&::-moz-range-thumb]:bg-card [&::-moz-range-thumb]:shadow-[0_3px_0_rgb(34_48_63/0.28)] [&::-moz-range-thumb]:transition-[scale] [&::-moz-range-thumb]:duration-450 [&::-moz-range-thumb]:ease-feder-wackel motion-safe:hover:[&::-moz-range-thumb]:scale-108 motion-safe:active:[&::-moz-range-thumb]:scale-x-118 motion-safe:active:[&::-moz-range-thumb]:scale-y-92 [&::-moz-range-track]:bg-transparent",
        className
      )}
    />
  )
}
