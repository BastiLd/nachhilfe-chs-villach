"use client"

import { KartenBild } from "@/components/tutors/karten-bild"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { hintergrundFarbe } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/**
 * Kopf eines Fensters, in dem es um eine Person geht (Termin anfragen, neue Zeit vorschlagen …): ein Band in ihrer
 * Pastellfarbe, darin winkt sie, daneben steht der Titel. Reicht bis an die Kanten des Fensters.
 */
export function FensterKopf({ personId, titel, text, className }: { personId: string; titel: React.ReactNode; text?: React.ReactNode; className?: string }) {
  const { hintergrund } = useAvatar(personId)
  return (
    <DialogHeader className={cn("shrink-0 gap-0", className)}>
      <div
        className="relative -mx-(--fenster-rand) -mt-(--fenster-rand) flex h-28 shrink-0 items-stretch gap-3 overflow-hidden rounded-t-card pr-12 pl-(--fenster-rand) after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-tinte/7 sm:h-32 sm:gap-4 sm:pr-14"
        style={{ backgroundColor: hintergrundFarbe[hintergrund] }}
      >
        <span aria-hidden="true" className="relative w-24 shrink-0 max-[359px]:w-20 sm:w-28">
          <KartenBild tutorId={personId} />
        </span>
        <DialogTitle className="min-w-0 self-center pr-0 text-balance hyphens-auto max-sm:text-[1.25rem] max-sm:leading-6.5 max-[359px]:text-[1.0625rem] max-[359px]:leading-5.5">{titel}</DialogTitle>
      </div>
      {text ? <DialogDescription className="pt-4">{text}</DialogDescription> : null}
    </DialogHeader>
  )
}
