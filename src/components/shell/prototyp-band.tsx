"use client"

import Link from "next/link"
import { FlaskConical } from "lucide-react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { ECHT } from "@/lib/fassung"

/**
 * Schmales Band unter der Kopfzeile: Auf jeder Seite steht, dass dies ein Prototyp mit erfundenen
 * Personen ist und als wen man die App gerade sieht (Testperson, kein echtes Konto).
 */
export function PrototypBand() {
  const { persona } = useAnsicht()
  // Die echte App hat keine Testpersonen und ist kein Prototyp mehr
  if (ECHT) return null
  return (
    // Eigener Bereich für Vorlese-Programme (sonst stünde der Hinweis außerhalb aller Bereiche der Seite)
    <aside aria-label="Hinweis zum Prototyp" className="nicht-drucken border-b border-linie/80 bg-butter/50 px-4 py-1.5 text-xs text-foreground md:px-rand dark:bg-butter/40">
      <p className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-2 gap-y-0.5">
        <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="font-bold">Design-Prototyp</span>
        <span className="text-foreground/80">
          Alle Personen sind erfunden, nichts verlässt dein Gerät. Du siehst die App als Testperson <b>{persona.name}</b> ({persona.rolleLabel}).
        </span>
        <Link
          href="/datenschutz"
          className="relative rounded-[4px] font-bold underline underline-offset-2 outline-none transition-colors before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] hover:text-marke-tief hover:decoration-2 focus-visible:ring-2 focus-visible:ring-ring"
        >
          Mehr dazu
        </Link>
      </p>
    </aside>
  )
}
