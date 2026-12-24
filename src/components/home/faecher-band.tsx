"use client"

// ===== KI START: Fächer-Band der Startseite (ganze Datei) =====
// Der Einstieg auf beiden Fassungen der Startseite: „Wobei brauchst du Hilfe?“ mit den Fächern als Schlüsselanhänger.
// Über die Kante der Karte schauen fünf Figuren herein. Am Computer sitzen sie rechts neben dem Seitentitel, am Handy
// haben sie einen eigenen Streifen über der Karte. Fährt man über eine, reckt sie sich; drückt man darauf, duckt sie sich.
// Unten führt ein Link mit den Gesichtern der Tutorinnen und Tutoren in die ganze Übersicht.

import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { SubjectChains } from "@/components/home/subject-chains"
import { PersonAvatar } from "@/components/person-avatar"
import { Gucker } from "@/components/schild-figur"
import type { TutorEintrag } from "@/lib/abfragen"
import { avatarFor } from "@/lib/avatar"
import type { Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

/** Die sechs Fächer an den Ketten (Sprachen und Mathematik); alle anderen findet man über den Link darunter */
const KETTEN_FAECHER = ["Mathematik", "Deutsch", "Englisch", "Italienisch", "Spanisch", "Slowenisch"]

/** Wer hereinschaut: fünf Figuren aus dem Figuren-Baukasten, nur Schmuck. `tief` ist die Höhe hinter der Kante. */
const zuschauer = [
  { id: "marie-ogris", tief: "" },
  { id: "noah-steiner", tief: "-translate-y-[0.45em]" },
  { id: "emma-sternig", tief: "translate-y-[0.2em]" },
  { id: "felix-hribernig", tief: "-translate-y-[0.35em]" },
  { id: "valentina-kropfitsch", tief: "translate-y-[0.1em]" },
].map((z) => ({ ...z, config: avatarFor(z.id) }))

type Props = {
  d: Daten
  ich: string
  /** Wer in der Übersicht steht (Gezählt wird, was der Klick auf ein Fach auch zeigt) */
  tutoren: TutorEintrag[]
  /** Satz unter der Frage: für die Maus und für den Finger */
  tipp: { maus: string; finger: string }
  /** Hauptknopf rechts oben in der Karte (nur am Computer: Am Handy steht er in der unteren Leiste) */
  knopf?: React.ReactNode
  /** Ohne die Figuren, wenn über der Karte schon ein Hinweis steht */
  ruhig?: boolean
}

export function FaecherBand({ d, ich, tutoren, tipp, knopf, ruhig }: Props) {
  const ketten = KETTEN_FAECHER.filter((f) => d.einstellungen.faecher.includes(f)).map((fach) => ({ fach, tutoren: tutoren.filter((t) => t.profil.faecher.includes(fach)).length }))
  const gesichter = tutoren.filter((t) => t.person.id !== ich).slice(0, 4)
  return (
    <div className="@container">
      {/* Neben den Titel passen die Figuren erst ab 58rem (vier, etwas breiter fünf), darunter haben sie einen eigenen Streifen */}
      <div className={cn(!ruhig && "pt-[2.25rem] sm:pt-[2.75rem] @[58rem]:pt-0")}>
        <div className="relative">
          {ruhig ? null : (
            // Vor der Karte: Die Finger liegen über ihrer Kante
            <div aria-hidden="true" className="absolute inset-x-3 bottom-full z-10 flex justify-between text-[0.72rem] sm:inset-x-auto sm:right-8 sm:justify-end sm:gap-[0.6em] sm:text-[0.8rem] @[66rem]:text-[0.95rem]">
              {zuschauer.map((z, i) => (
                <Gucker key={z.id} config={z.config} nr={i} tief={z.tief} className={cn(i > 3 && "max-[359px]:hidden", i === 0 && "@[58rem]:@max-[62.5rem]:hidden")} />
              ))}
            </div>
          )}
          <section aria-labelledby="faecher-titel" data-tour="faecher" className="relative overflow-hidden rounded-band bg-card px-4 pt-5 pb-5 shadow-weich ring-1 ring-linie/70 md:px-8 md:pt-7 md:pb-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <PersonAvatar id={ich} size="lg" lebendig />
                <div className="relative rounded-tile bg-vertieft px-4 py-2.5 before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:bg-vertieft">
                  <h2 id="faecher-titel" className="font-heading text-h3 md:text-h2">
                    Wobei brauchst du Hilfe?
                  </h2>
                  <p className="text-small text-muted-foreground">
                    <span className="hidden md:inline">{tipp.maus}</span>
                    <span className="md:hidden">{tipp.finger}</span>
                  </p>
                </div>
              </div>
              {knopf}
            </div>
            {ketten.length ? <SubjectChains subjects={ketten} /> : null}
            <p className="mt-1 flex justify-center">
              <Link
                href="/tutoren"
                className="group inline-flex min-h-11 items-center gap-3 rounded-[12px] px-3 py-1.5 text-small font-bold text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief"
              >
                {gesichter.length > 1 ? (
                  <span aria-hidden="true" className="flex shrink-0 -space-x-2">
                    {gesichter.map((t) => (
                      <PersonAvatar key={t.person.id} id={t.person.id} size="sm" className="rounded-[12px] border-2 border-card transition-[margin] duration-500 ease-feder motion-safe:group-hover:mr-1.5" />
                    ))}
                  </span>
                ) : null}
                {/* Der Pfeil hängt am letzten Wort: Bricht der Satz am Handy um, steht er sonst weit rechts allein */}
                <span className="text-balance">
                  Alle {d.einstellungen.faecher.length} Fächer
                  {tutoren.length > 1 ? ` und ${tutoren.length} Tutorinnen und Tutoren` : ""}{" "}
                  <span className="whitespace-nowrap">
                    ansehen
                    <ArrowRight className="ml-1.5 inline size-4 align-[-0.2em]" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
// ===== KI ENDE: Fächer-Band der Startseite =====
