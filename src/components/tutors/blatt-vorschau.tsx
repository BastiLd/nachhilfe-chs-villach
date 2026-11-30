"use client"

// Ein hochgeladenes, unterschriebenes Blatt ansehen: als Bild oder (bei einem PDF) im eingebetteten Betrachter.
// Wird bei „Tutor werden“ (eigenes Blatt) und in der Freigabe (SV, Verwaltung, Plattform-Admin) verwendet.

import { useEffect, useState } from "react"
import { Download, FileText } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { Bestaetigungsblatt } from "@/lib/modell"
import { cn } from "@/lib/utils"

type Upload = NonNullable<Bestaetigungsblatt["upload"]>

/** data:-Adresse als Datei-Adresse des Browsers (ein PDF lässt sich so einbetten und herunterladen) */
function useDateiAdresse(upload: Upload | undefined, aktiv: boolean) {
  const [adresse, setAdresse] = useState<string | null>(null)
  useEffect(() => {
    if (!upload || !aktiv) return
    let weg = false
    let erzeugt: string | null = null
    fetch(upload.daten)
      .then((r) => r.blob())
      .then((blob) => {
        if (weg) return
        erzeugt = URL.createObjectURL(blob)
        setAdresse(erzeugt)
      })
      .catch(() => setAdresse(null))
    return () => {
      weg = true
      if (erzeugt) URL.revokeObjectURL(erzeugt)
      setAdresse(null)
    }
  }, [upload, aktiv])
  return adresse
}

/** Kleines Vorschaubild (oder PDF-Symbol) als Knopf: öffnet das Blatt groß */
export function BlattMiniatur({ upload, titel, className }: { upload: Upload; titel: string; className?: string }) {
  const [offen, setOffen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOffen(true)}
        aria-label={`${titel} ansehen`}
        className={cn(
          "group relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-tile bg-vertieft ring-1 ring-linie outline-none transition-shadow hover:ring-2 hover:ring-marke focus-visible:ring-3 focus-visible:ring-ring/50",
          className
        )}
      >
        {upload.art === "bild" ? (
          // Hochgeladenes Bild liegt als data:-Adresse vor: next/image kann damit nichts anfangen
          // eslint-disable-next-line @next/next/no-img-element
          <img src={upload.daten} alt="" className="size-full object-cover object-top" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-xs font-bold text-muted-foreground">
            <FileText className="size-7" aria-hidden="true" />
            PDF
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-tinte/70 py-0.5 text-center text-[0.65rem] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Ansehen</span>
      </button>
      <BlattDialog upload={upload} titel={titel} open={offen} onOpenChange={setOffen} />
    </>
  )
}

export function BlattDialog({ upload, titel, open, onOpenChange }: { upload: Upload; titel: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const adresse = useDateiAdresse(upload, open)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{titel}</DialogTitle>
          <DialogDescription>
            Hochgeladen als {upload.art === "bild" ? "Foto" : "PDF"} · {upload.name}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-auto rounded-tile bg-vertieft ring-1 ring-linie">
          {upload.art === "bild" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={upload.daten} alt={`${titel}: unterschriebenes Blatt`} className="mx-auto block h-auto max-w-full" />
          ) : adresse ? (
            <iframe src={adresse} title={titel} className="h-[65dvh] w-full" />
          ) : (
            <p className="p-8 text-center text-small text-muted-foreground">PDF wird geladen …</p>
          )}
        </div>
        {adresse ? (
          <Button asChild variant="outline" className="self-start">
            <a href={adresse} download={upload.name}>
              <Download />
              Herunterladen
            </a>
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
