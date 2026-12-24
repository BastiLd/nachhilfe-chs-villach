import { Children } from "react"
import type { LucideIcon } from "lucide-react"

import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { SymbolKachel, type Pastell } from "@/components/ds"
import { cn } from "@/lib/utils"

type Props = {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: LucideIcon
  /** Pastellfarbe des Symbols */
  farbe?: Pastell
  /** Zusätzlicher Inhalt neben der Zahl, z. B. eine Mini-Kurve */
  children?: React.ReactNode
  /** Hebt die Kachel hervor (z. B. wenn etwas zu tun ist) */
  emphasis?: boolean
  className?: string
}

/**
 * Kennzahlen nebeneinander: am Handy zu zweit (bei drei steht die erste über die ganze Breite), am Computer alle in
 * einer Reihe. Gemessen wird der Kasten, nicht das Fenster: Am Tablet steht das Menü daneben.
 */
export function StatReihe({ children, className }: { children: React.ReactNode; className?: string }) {
  const dreier = Children.toArray(children).length === 3
  return (
    <section aria-label="Kennzahlen" className={cn("@container", className)}>
      <div className={cn("grid grid-cols-2 gap-3 @lg:gap-klein", dreier ? "@max-2xl:[&>:first-child]:col-span-2 @2xl:grid-cols-3" : "@4xl:grid-cols-4")}>{children}</div>
    </section>
  )
}

/** Kennzahl-Kachel (Kante unten wie alle Karten). Eine Zahl zählt beim Erscheinen hoch, die Kachel neigt sich zur Maus. */
export function StatTile({ label, value, hint, icon: Icon, farbe = "lila", children, emphasis, className }: Props) {
  return (
    <div
      data-neigung=""
      className={cn(
        // content-start: Nebeneinander stehen die Zahlen so immer auf derselben Höhe, auch wenn ein Hinweis zwei Zeilen hat
        "grid grid-cols-1 content-start gap-3 rounded-tile bg-card p-4 sm:p-5 shadow-weich ring-1 ring-linie",
        emphasis && "ring-2 ring-achtung/70",
        className
      )}
    >
      {/* In schmalen Kacheln (zwei nebeneinander am Handy, vier neben dem Menü) bricht das Etikett um, statt das Symbol hinauszuschieben */}
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 pt-0.5 text-label text-muted-foreground break-words uppercase hyphens-auto">{label}</p>
        <SymbolKachel icon={Icon} ton={emphasis ? "cta" : farbe} mass="klein" />
      </div>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <p className="min-w-0 font-heading text-[2rem] leading-none sm:text-[2.5rem] font-extrabold tracking-tight tabular-nums">{typeof value === "number" ? <Hochzaehlen ziel={value} /> : value}</p>
        {children}
      </div>
      {hint ? <div className="text-small text-muted-foreground">{hint}</div> : null}
    </div>
  )
}
