"use client"

// ===== KI START: Neuigkeit als Karte (ganze Datei) =====
// Eine Neuigkeit des Plattform-Admins: Titel, wer sie wann geschickt hat, Text und bis zu drei Bilder.
//  - Absätze und Zeilenumbrüche bleiben so, wie sie geschrieben wurden. Adressen (https://…) werden anklickbar.
//  - Bilder: eines steht groß da, zwei oder drei nebeneinander. Ein Klick öffnet das Bild in voller Größe.
//  - „Wichtig“ bekommt ein Band in der Akzentfarbe, „Neu“ eine Marke, solange man sie noch nicht gelesen hat.
//  - Ist die Karte breit genug (Computer), steht das Bild rechts neben dem Text. Ohne Bild hält dort die Figur, die sie
//    geschickt hat, ein Schild mit Megafon oder Zeitung.
// Dieselbe Karte zeigt die Vorschau beim Schreiben (Plattform → Neuigkeiten senden).

import { useState } from "react"
import { Megaphone, Newspaper } from "lucide-react"

import { MitPunkten } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { SchildFigur } from "@/components/schild-figur"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { neuigkeitAnText, personVon, vollerName } from "@/lib/abfragen"
import { relativeZeit } from "@/lib/dates"
import type { Neuigkeit } from "@/lib/modell"
import { useAvatar, useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const ADRESSE = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/g

/** Text mit Absätzen; Adressen werden zu Links (öffnen in einem neuen Tab) */
export function TextMitLinks({ text, className }: { text: string; className?: string }) {
  const absaetze = text.split(/\n{2,}/).filter((a) => a.trim())
  return (
    <div className={cn("grid grid-cols-1 gap-3", className)}>
      {absaetze.map((absatz, i) => (
        <p key={i} className="whitespace-pre-line text-pretty [overflow-wrap:anywhere]">
          {absatz.split(ADRESSE).map((teil, k) =>
            k % 2 ? (
              <a key={k} href={teil} target="_blank" rel="noopener noreferrer" className="font-bold text-marke underline underline-offset-2 dark:text-marke-tief">
                {teil.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              teil
            )
          )}
        </p>
      ))}
    </div>
  )
}

function Bilder({ bilder, titel }: { bilder: Neuigkeit["bilder"]; titel: string }) {
  const [gross, setGross] = useState<number | null>(null)
  if (!bilder.length) return null
  const bild = gross === null ? null : bilder[gross]
  return (
    <>
      <ul className={cn("grid gap-2", bilder.length === 1 ? "grid-cols-1" : bilder.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
        {bilder.map((b, i) => (
          <li key={i} className={cn(bilder.length === 3 && i === 0 && "max-sm:col-span-2")}>
            <button
              type="button"
              onClick={() => setGross(i)}
              aria-label={`Bild ${i + 1} von ${bilder.length} groß ansehen${b.alt ? `: ${b.alt}` : ""}`}
              className="group block w-full overflow-hidden rounded-tile bg-vertieft ring-1 ring-linie/70 outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.daten}
                alt={b.alt}
                loading="lazy"
                className={cn("w-full transition-transform duration-200 motion-safe:group-hover:scale-[1.02]", bilder.length === 1 ? "max-h-[26rem] object-contain" : "aspect-[4/3] object-cover")}
              />
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={bild !== null} onOpenChange={(o) => (o ? null : setGross(null))}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{titel}</DialogTitle>
            <DialogDescription>{bild?.alt || `Bild ${(gross ?? 0) + 1} von ${bilder.length}`}</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-auto rounded-tile bg-vertieft ring-1 ring-linie">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bild ? <img src={bild.daten} alt={bild.alt} className="mx-auto block h-auto max-w-full" /> : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function NeuigkeitKarte({
  n,
  neu = false,
  zeitText,
  mitEmpfaenger = false,
  children,
  className,
}: {
  n: Neuigkeit
  /** Noch nicht gelesen: Marke „Neu“ */
  neu?: boolean
  /** Statt „vor 2 Tagen“ (für die Vorschau beim Schreiben) */
  zeitText?: string
  /** Zeigt dazu, an wen sie ging (nur für den Plattform-Admin) */
  mitEmpfaenger?: boolean
  /** Knöpfe unter der Karte (Bearbeiten, Löschen) */
  children?: React.ReactNode
  className?: string
}) {
  const d = useDaten()
  const von = personVon(d, n.von)
  const figur = useAvatar(n.von)
  return (
    <article
      id={n.id}
      aria-labelledby={`${n.id}-titel`}
      className={cn("@container relative scroll-mt-24 overflow-hidden rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6", n.wichtig && "ring-2 ring-cta/70", className)}
    >
      {n.wichtig ? <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-cta" /> : null}
      <div className={cn("grid grid-cols-1 gap-4 @3xl:items-start @3xl:gap-x-8", n.bilder.length ? "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]" : "@3xl:grid-cols-[minmax(0,1fr)_12rem]")}>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <header className="grid grid-cols-1 gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {n.wichtig ? (
                <span className="inline-flex h-6 items-center gap-1 rounded-[8px] bg-cta px-2.5 text-xs font-bold text-(--ds-auf-akzent)">
                  <Megaphone className="size-3.5" aria-hidden="true" />
                  Wichtig
                </span>
              ) : null}
              {neu ? <span className="inline-flex h-6 items-center rounded-[8px] bg-marke px-2.5 text-xs font-bold text-primary-foreground">Neu</span> : null}
            </div>
            <h2 id={`${n.id}-titel`} className="font-heading text-h2 text-pretty [overflow-wrap:anywhere]">
              {n.titel}
            </h2>
            <p className="flex items-center gap-x-2 text-small text-muted-foreground">
              <PersonAvatar id={n.von} size="sm" />
              <MitPunkten className="min-w-0 flex-1">
                <b className="text-foreground">{von ? vollerName(von) : "Schülervertretung"}</b>
                {von ? <span>Schülervertretung</span> : null}
                <span>
                  {zeitText ?? relativeZeit(n.am, d.heute)}
                  {n.geaendertAm && !zeitText ? " (bearbeitet)" : null}
                </span>
                {mitEmpfaenger ? <span>An: {neuigkeitAnText(n)}</span> : null}
              </MitPunkten>
            </p>
          </header>
          <TextMitLinks text={n.text} className="max-w-prose" />
        </div>
        {n.bilder.length ? (
          <Bilder bilder={n.bilder} titel={n.titel} />
        ) : (
          <SchildFigur config={figur} icon={n.wichtig ? Megaphone : Newspaper} farbe={n.wichtig ? "pfirsich" : "himmel"} className="hidden self-center justify-self-center text-[0.95rem] @3xl:block" />
        )}
      </div>
      {children ? <footer className="mt-4 flex flex-wrap gap-2 border-t border-linie/70 pt-3">{children}</footer> : null}
    </article>
  )
}
// ===== KI ENDE: Neuigkeit als Karte (ganze Datei) =====
