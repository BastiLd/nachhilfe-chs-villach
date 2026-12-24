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
    <DialogHeader className={cn("gap-0", className)}>
      <div
        className="-mx-(--fenster-rand) -mt-(--fenster-rand) flex h-28 items-stretch gap-3 overflow-hidden rounded-t-card pr-14 pl-(--fenster-rand) shadow-[inset_0_-3px_0_rgb(34_48_63/0.07)] sm:h-32 sm:gap-4"
        style={{ backgroundColor: hintergrundFarbe[hintergrund] }}
      >
        <span aria-hidden="true" className="relative w-24 shrink-0 sm:w-28">
          <KartenBild tutorId={personId} />
        </span>
        <DialogTitle className="self-center pr-0 text-balance">{titel}</DialogTitle>
      </div>
      {text ? <DialogDescription className="pt-4">{text}</DialogDescription> : null}
    </DialogHeader>
  )
}
