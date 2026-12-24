import type { LucideIcon } from "lucide-react"

import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { Erscheinen } from "@/components/erscheinen"
import { cn } from "@/lib/utils"

type Props = {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon: LucideIcon
  /** Pastellfarbe des Symbols */
  farbe?: "lila" | "minze" | "pfirsich" | "himmel" | "butter" | "rosa"
  /** Zusätzlicher Inhalt neben der Zahl, z. B. eine Mini-Kurve */
  children?: React.ReactNode
  /** Hebt die Kachel hervor (z. B. wenn etwas zu tun ist) */
  emphasis?: boolean
  className?: string
}

const farben = {
  lila: "bg-lila text-marke-tief",
  minze: "bg-minze text-[#11704a]",
  pfirsich: "bg-pfirsich text-cta-tief",
  himmel: "bg-himmel text-[#1f5d99]",
  butter: "bg-butter text-[#7a5a00]",
  rosa: "bg-rosa text-[#a3304f]",
} as const

/** Kennzahl-Kachel (Radius 16 px, weicher Schatten). `nr`: Platz in der Reihe, damit die Kacheln leicht gestaffelt erscheinen. Eine Zahl zählt beim Erscheinen hoch. */
export function StatTile({ label, value, hint, icon: Icon, farbe = "lila", children, emphasis, className, nr = 0 }: Props & { nr?: number }) {
  return (
    <Erscheinen
      nr={nr}
      className={cn(
        // content-start: Nebeneinander stehen die Zahlen so immer auf derselben Höhe, auch wenn ein Hinweis zwei Zeilen hat
        "grid grid-cols-1 content-start gap-3 rounded-tile bg-card p-4 sm:p-5 shadow-[0_5px_0_var(--ds-linie),0_14px_28px_rgb(34_48_63/0.06)] ring-1 ring-linie transition-[translate] motion-safe:hover:-translate-y-0.5",
        emphasis && "ring-2 ring-achtung/70",
        className
      )}
    >
      {/* In schmalen Kacheln (zwei nebeneinander am Handy, vier neben dem Menü) bricht das Etikett um, statt das Symbol hinauszuschieben */}
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 pt-0.5 text-label text-muted-foreground break-words uppercase hyphens-auto">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground",
            emphasis ? "bg-butter text-[#7a5a00]" : farben[farbe]
          )}
        >
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
      </div>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <p className="min-w-0 font-heading text-[2.5rem] leading-none font-extrabold tracking-tight tabular-nums">{typeof value === "number" ? <Hochzaehlen ziel={value} /> : value}</p>
        {children}
      </div>
      {hint ? <div className="text-small text-muted-foreground">{hint}</div> : null}
    </Erscheinen>
  )
}
