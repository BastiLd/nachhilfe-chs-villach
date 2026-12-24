import { pastell, type Pastell } from "@/components/ds"
import { stufeVon } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

/** Klassen nach Schulstufe („1AHK“ und „1BHW“ zur 1.); was nicht mit einer Zahl beginnt, kommt ans Ende */
export function nachStufe(klassen: readonly string[]) {
  const gruppen = new Map<number | null, string[]>()
  for (const k of klassen) gruppen.set(stufeVon(k), [...(gruppen.get(stufeVon(k)) ?? []), k])
  return [...gruppen].map(([stufe, liste]) => ({ stufe, klassen: liste })).sort((a, b) => (a.stufe ?? 99) - (b.stufe ?? 99))
}

const toene: Pastell[] = ["himmel", "minze", "butter", "pfirsich", "lila", "rosa"]

const kachel = "knete mt-px flex h-10 w-11 shrink-0 items-center justify-center rounded-[12px] font-heading text-base font-extrabold tabular-nums"

/**
 * Viele Klassen auf einen Blick: je Schulstufe eine Reihe, davor eine farbige Kachel mit der Stufe. Mit `onStufe` ist die
 * Kachel ein Knopf für alle Klassen der Stufe auf einmal; `stufeName` sagt, was der nächste Druck tut.
 */
export function StufenReihen({
  klassen,
  children,
  onStufe,
  stufeName,
}: {
  klassen: readonly string[]
  children: (klassen: string[], stufe: number | null) => React.ReactNode
  onStufe?: (klassen: string[]) => void
  stufeName?: (klassen: string[], stufe: number | null) => string
}) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {nachStufe(klassen).map(({ stufe, klassen: liste }) => {
        const ton = pastell[toene[((stufe ?? 6) + 5) % toene.length]]
        const text = stufe === null ? "…" : `${stufe}.`
        const name = stufeName?.(liste, stufe)
        return (
          <div key={stufe ?? "andere"} className="flex items-start gap-3">
            {onStufe ? (
              <button
                type="button"
                aria-label={name}
                onClick={() => onStufe(liste)}
                className={cn(kachel, ton, "outline-none transition-[scale,rotate] duration-300 ease-feder focus-visible:ring-3 focus-visible:ring-ring/60 motion-safe:hover:scale-108 motion-safe:hover:-rotate-3 motion-safe:active:scale-95")}
              >
                {text}
              </button>
            ) : (
              <span aria-hidden="true" className={cn(kachel, ton)}>
                {text}
              </span>
            )}
            <div className="min-w-0 flex-1">{children(liste, stufe)}</div>
          </div>
        )
      })}
    </div>
  )
}
