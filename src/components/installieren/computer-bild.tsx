"use client"

// ===== KI START: Bilder für den Computer (ganze Datei) =====
// Ein gezeichnetes Browserfenster, darin ein echtes Bild der Startseite (public/anleitung/computer-seite.webp, aufgenommen
// mit scripts/willkommen-film.mjs). Drei Lagen: das Symbol in der Adresszeile, die Frage des Browsers und am Ende die App
// in ihrem eigenen Fenster mit dem Symbol in der Taskleiste.
// Alle Maße stehen in em, und 1em ist ein Dreißigstel der Bildbreite (Container-Abfrage): So stimmt es in jeder Größe.

import { motion } from "motion/react"
import { ArrowLeft, ArrowRight, EllipsisVertical, Folder, Lock, Minus, MonitorDown, Music, Plus, RotateCw, Square, Star, X } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { cn } from "@/lib/utils"

export type ComputerLage = "symbol" | "frage" | "fertig"

const beschreibung: Record<ComputerLage, string> = {
  symbol: "Zeichnung: Browserfenster mit der Nachhilfe-Seite. Rechts in der Adresszeile ist das Installieren-Symbol markiert.",
  frage: "Zeichnung: Der Browser fragt „App installieren?“. Der Knopf „Installieren“ ist markiert.",
  fertig: "Zeichnung: Die App in ihrem eigenen Fenster. Unten in der Taskleiste ist ihr Symbol markiert.",
}

export function ComputerBild({ lage, ruhig, className }: { lage: ComputerLage; ruhig: boolean; className?: string }) {
  return (
    <div role="img" aria-label={beschreibung[lage]} className={cn("@container", className)}>
      <div aria-hidden="true" className="relative isolate aspect-[16/10] overflow-hidden rounded-[16px] bg-himmel leading-none [--ds-kaestchen:rgb(255_255_255/0.75)] dark:[--ds-kaestchen:rgb(255_255_255/0.08)]">
        <span className="kariert absolute inset-0 -z-10" />
        <div className="absolute inset-0" style={{ fontSize: "calc(100cqw / 30)" }}>
          {lage === "fertig" ? <Fertig ruhig={ruhig} /> : <Browser frage={lage === "frage"} ruhig={ruhig} />}
        </div>
      </div>
    </div>
  )
}

function Browser({ frage, ruhig }: { frage: boolean; ruhig: boolean }) {
  return (
    <div className="aufkleber absolute inset-x-[1.5em] top-[1.4em] -bottom-[1em] flex flex-col overflow-hidden rounded-[0.9em] bg-card">
      {/* Reiter */}
      <div className="flex h-[2em] shrink-0 items-end bg-vertieft pl-[0.9em]">
        <span className="flex h-[1.6em] w-[9em] items-center gap-[0.45em] rounded-t-[0.6em] bg-card px-[0.7em]">
          <AppLogo className="size-[1em]" />
          <span className="text-[0.8em] font-bold">Nachhilfe</span>
          <X className="ml-auto size-[0.75em] text-muted-foreground" />
        </span>
        <Plus className="mb-[0.4em] ml-[0.6em] size-[0.9em] text-muted-foreground" />
        <FensterKnoepfe className="mb-[0.5em]" />
      </div>
      {/* Adresszeile */}
      <div className="flex h-[2.3em] shrink-0 items-center gap-[0.6em] border-b border-linie px-[0.8em] text-muted-foreground">
        <ArrowLeft className="size-[1em]" />
        <ArrowRight className="size-[1em] opacity-50" />
        <RotateCw className="size-[0.9em]" />
        <span className="flex h-[1.55em] min-w-0 flex-1 items-center gap-[0.45em] rounded-full bg-vertieft px-[0.7em]">
          <Lock className="size-[0.75em] shrink-0" />
          <span className="truncate text-[0.78em]">nachhilfe-chs-villach</span>
          <span className={cn("relative ml-auto flex shrink-0", !frage && "text-foreground")}>
            <MonitorDown className="size-[1.15em]" />
            {frage ? null : <Zeiger ruhig={ruhig} className="size-[2.7em]" />}
          </span>
          <Star className="size-[0.95em] shrink-0" />
        </span>
        <EllipsisVertical className="size-[1em]" />
      </div>
      <Seite />
      {frage ? (
        <div className="absolute top-[4em] right-[2.2em] w-[14.5em] rounded-[0.8em] bg-card p-[1em] shadow-schwebend ring-1 ring-linie">
          <p className="text-[1em] font-bold">App installieren?</p>
          <div className="mt-[0.85em] flex items-center gap-[0.7em]">
            <AppLogo className="size-[2.3em]" />
            <span className="grid gap-[0.4em]">
              <span className="text-[0.9em] font-bold">Nachhilfe CHS Villach</span>
              <span className="text-[0.75em] text-muted-foreground">nachhilfe-chs-villach</span>
            </span>
          </div>
          <div className="mt-[1.1em] flex justify-end gap-[0.5em] text-[0.85em] font-bold">
            <span className="flex h-[2em] items-center rounded-[0.55em] px-[0.8em] ring-1 ring-linie ring-inset">Abbrechen</span>
            <span className="relative flex h-[2em] items-center rounded-[0.55em] bg-marke px-[0.9em] text-primary-foreground">
              Installieren
              <Zeiger ruhig={ruhig} className="h-[3em] w-[calc(100%+1em)] rounded-[1em]" />
            </span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Fertig({ ruhig }: { ruhig: boolean }) {
  return (
    <>
      <div className="aufkleber absolute inset-x-[3em] top-[1.3em] bottom-[4.7em] flex flex-col overflow-hidden rounded-[0.8em] bg-card">
        {/* Das eigene Fenster der App: ohne Reiter und ohne Adresszeile */}
        <div className="flex h-[1.9em] shrink-0 items-center gap-[0.5em] bg-[#32435d] pl-[0.8em] text-white">
          <AppLogo className="size-[1.05em]" />
          <span className="text-[0.8em] font-bold">Nachhilfe CHS Villach</span>
          <FensterKnoepfe className="text-white/85" />
        </div>
        <Seite />
      </div>
      {/* Taskleiste */}
      <div className="absolute inset-x-0 bottom-0 flex h-[3.6em] items-center justify-center gap-[0.9em] border-t border-white/80 bg-white/55 dark:border-white/15 dark:bg-white/10">
        <Platz className="bg-marke-hell text-marke-tief">
          <span className="grid grid-cols-2 gap-[0.12em]">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="size-[0.5em] rounded-[0.1em] bg-current" />
            ))}
          </span>
        </Platz>
        <Platz className="bg-butter text-auf-butter">
          <Folder className="size-[1.1em]" />
        </Platz>
        <span className="relative flex">
          <AppLogo className="size-[1.9em]" />
          <span className="absolute -bottom-[0.42em] left-1/2 h-[0.2em] w-[0.9em] -translate-x-1/2 rounded-full bg-marke" />
          <Zeiger ruhig={ruhig} className="size-[2.7em]" />
        </span>
        <Platz className="bg-rosa text-auf-rosa">
          <Music className="size-[1.1em]" />
        </Platz>
      </div>
    </>
  )
}

/** Ein anderes Programm in der Taskleiste */
function Platz({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("flex size-[1.9em] items-center justify-center rounded-[0.5em]", className)}>{children}</span>
}

/** Verkleinern, Vergrößern, Schließen: rechts oben an jedem Fenster */
function FensterKnoepfe({ className }: { className?: string }) {
  return (
    <span className={cn("ml-auto flex items-center gap-[0.75em] pr-[0.9em] text-muted-foreground", className)}>
      <Minus className="size-[0.85em]" />
      <Square className="size-[0.7em]" />
      <X className="size-[0.9em]" />
    </span>
  )
}

/** Echtes Bild der Startseite */
function Seite() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${process.env.NEXT_PUBLIC_BASIS ?? ""}/anleitung/computer-seite.webp`} alt="" loading="lazy" className="block min-h-0 w-full flex-1 object-cover object-top" />
  )
}

/** Pulsierender Ring über der Stelle zum Klicken, wie auf den Handy-Bildern */
export function Zeiger({ ruhig, className }: { ruhig: boolean; className?: string }) {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <motion.span
        aria-hidden="true"
        className={cn("shrink-0 rounded-full bg-cta/15 ring-[0.26em] ring-cta", className)}
        animate={ruhig ? undefined : { scale: [1, 1.15, 1], opacity: [1, 0.6, 1] }}
        transition={{ duration: 1.4, repeat: Infinity }}
      />
    </span>
  )
}
// ===== KI ENDE: Bilder für den Computer =====
