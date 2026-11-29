"use client"

// „Meine Tutoren“: alle, bei denen ich schon einen festen Termin hatte oder habe. Von hier aus bucht man am schnellsten nach.

import Link from "next/link"
import { Search, Users } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { TutorFlipCard } from "@/components/tutors/tutor-flip-card"
import { Button } from "@/components/ui/button"
import { meineTutoren, termineAls } from "@/lib/abfragen"
import { datumKurz } from "@/lib/dates"
import type { Daten } from "@/lib/modell"

/** „Nächster Termin: Mo, 30. Nov.“ oder „Zuletzt: Mathematik am Di, 24. Nov.“ */
function terminHinweis(d: Daten, ich: string, tutorId: string) {
  const mit = termineAls(d, ich, "schueler").filter((t) => t.tutorId === tutorId)
  const naechster = mit.find((t) => t.status === "bestaetigt" && t.datum >= d.heute)
  if (naechster) return `Nächster Termin: ${datumKurz(naechster.datum)}, ${naechster.von}`
  const letzter = mit.filter((t) => t.status === "abgeschlossen").at(-1)
  return letzter ? `Zuletzt: ${letzter.fach} am ${datumKurz(letzter.datum)}` : undefined
}

export function MeineTutorenListe() {
  const { ich, daten: d } = useAnsicht()
  const liste = meineTutoren(d, ich)

  if (!liste.length) {
    return (
      <Leer icon={Users} titel="Noch keine Tutoren" text="Sobald ein Termin zugesagt ist, findest du die Person hier wieder und buchst mit einem Klick den nächsten.">
        <Button asChild>
          <Link href="/tutoren">
            <Search />
            Tutorinnen und Tutoren finden
          </Link>
        </Button>
      </Leer>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-klein">
      {elternOkOffen(d, ich) ? (
        <Hinweis art="achtung" titel="Du kannst dich schon umsehen">
          <p>Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
        </Hinweis>
      ) : null}
      {/* Überschrift für Screenreader: Die Karten tragen H3, dazwischen darf keine Ebene fehlen */}
      <h2 className="sr-only">Deine Tutorinnen und Tutoren</h2>
      <ul className="grid grid-cols-1 gap-klein sm:grid-cols-[repeat(auto-fill,minmax(264px,1fr))]">
        {liste.map((t) => (
          <li key={t.person.id}>
            <TutorFlipCard tutor={t} hinweis={terminHinweis(d, ich, t.person.id)} />
          </li>
        ))}
      </ul>
      <p className="text-small text-muted-foreground">
        Du suchst jemanden für ein anderes Fach?{" "}
        <Link href="/tutoren" className="font-bold text-marke underline underline-offset-2 dark:text-marke-tief">
          Alle Tutorinnen und Tutoren ansehen
        </Link>
      </p>
    </div>
  )
}
