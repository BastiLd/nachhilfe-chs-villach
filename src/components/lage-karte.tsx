"use client"

import Link from "next/link"
import { ArrowRight, CircleQuestionMark, type LucideIcon } from "lucide-react"

import type { Pastell } from "@/components/ds"
import { SchildFigur } from "@/components/schild-figur"
import { TeamsKnopf } from "@/components/teams-knopf"
import { Button } from "@/components/ui/button"
import { personId } from "@/lib/beispiel"
import type { Daten } from "@/lib/modell"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

type Props = {
  /** Wessen Figur das Schild hält (meistens die eigene) */
  personId: string
  icon: LucideIcon
  farbe: Pastell
  /** Anderer Ausdruck, passend zur Lage */
  gesicht?: React.ComponentProps<typeof SchildFigur>["gesicht"]
  /** Farbe der Karte, z. B. `bg-marke-hell` */
  flaeche?: string
  titel: string
  knopf?: React.ReactNode
  children: React.ReactNode
  /** Marke für die Führung (`data-tour`) */
  tour?: string
}

/** Karte mit einer Figur, die ein Schild hält: Das Symbol darauf zeigt, wie es gerade steht. Daneben Titel, Text und Knopf. */
export function LageKarte({ personId: id, icon, farbe, gesicht, flaeche = "bg-card", titel, knopf, children, tour }: Props) {
  const config = useAvatar(id)
  return (
    <section data-tour={tour} data-schild-buehne="" className={cn("@container rounded-card shadow-weich ring-1 ring-linie/70", flaeche)}>
      <div className="flex flex-col gap-4 p-5 @2xl:flex-row @2xl:items-center @2xl:gap-6 @2xl:py-4 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4 @2xl:gap-6">
          <SchildFigur config={config} icon={icon} farbe={farbe} gesicht={gesicht} className="-ml-1.5 self-start text-[0.56rem] @2xl:-my-2 @2xl:ml-0 @2xl:self-center @2xl:text-[0.78rem]" />
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
            <h2 className="font-heading text-h3 text-balance md:text-[1.25rem] md:leading-7">{titel}</h2>
            <div className="max-w-2xl text-small text-muted-foreground dark:text-foreground/80">{children}</div>
          </div>
        </div>
        {knopf ? <div className="flex shrink-0 flex-wrap items-center gap-2 @max-2xl:[&>*]:flex-1">{knopf}</div> : null}
      </div>
    </section>
  )
}

/** An wen man sich bei Problemen wendet: die Figur der Ansprechperson, ein Knopf nach Teams, dazu der Weg zur Hilfe */
export function KontaktKarte({ d, titel, vorlage, children }: { d: Daten; titel: string; /** Text, mit dem der Chat in Teams beginnt */ vorlage: string; children: React.ReactNode }) {
  const { kontakt } = d.plattform
  return (
    <LageKarte
      personId={personId(kontakt.name)}
      icon={CircleQuestionMark}
      farbe="rosa"
      titel={titel}
      knopf={
        <>
          <TeamsKnopf email={kontakt.email} name={kontakt.name} text={vorlage} variant="outline" label={`${kontakt.name.split(" ")[0]} schreiben`} className="@max-2xl:px-3" />
          <Button asChild variant="ghost" className="@max-2xl:px-3 @max-2xl:[&_svg]:hidden">
            <Link href="/hilfe">
              Zur Hilfe
              <ArrowRight />
            </Link>
          </Button>
        </>
      }
    >
      {children}
    </LageKarte>
  )
}
