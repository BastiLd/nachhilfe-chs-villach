"use client"

// Die Regeln-Seite „So läuft's bei uns“ für alle Rollen. Inhalt und Aussehen legt der Plattform-Admin fest
// (Plattform → Regeln-Seite). Solange die Seite ausgeblendet ist, sieht sie nur er (als Vorschau mit Hinweis).

import Link from "next/link"
import { EyeOff, FilePenLine, ScrollText } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { Gucker } from "@/components/schild-figur"
import { SeitenAnsicht } from "@/components/seite/ansicht"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { avatarFor } from "@/lib/avatar"
import { useBereit } from "@/lib/prototype-store"

/** Wer über das Blatt schaut, nur Schmuck */
const zuschauer = [
  { id: "sophie-gruber", tief: "translate-y-[0.15em]" },
  { id: "jakob-wieser", tief: "" },
  { id: "marie-ogris", tief: "translate-y-[0.3em]" },
].map((z) => ({ ...z, config: avatarFor(z.id) }))

export function RegelnScreen() {
  const { daten: d, ansicht } = useAnsicht()
  const bereit = useBereit()
  const seite = d.plattform.regelnSeite
  const admin = ansicht === "plattform"
  if (!bereit) return null
  if (!seite.an && !admin) {
    return (
      <Leer ebene="h1" icon={ScrollText} titel="Diese Seite gibt es gerade nicht" text="Die Regeln der Nachhilfe sind noch nicht veröffentlicht. Fragen beantwortet die Hilfe.">
        <Button asChild>
          <Link href="/hilfe">Zur Hilfe</Link>
        </Button>
      </Leer>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Nachhilfe"
        title={seite.titel}
        description={seite.einleitung || undefined}
        actions={
          admin ? (
            <Button asChild variant="outline">
              <Link href="/plattform/regeln-seite">
                <FilePenLine />
                Bearbeiten
              </Link>
            </Button>
          ) : undefined
        }
      />
      {!seite.an ? (
        <Hinweis art="achtung" titel="Nur du siehst diese Seite">
          <p className="flex items-center gap-1.5">
            <EyeOff className="size-4 shrink-0" aria-hidden="true" />
            Sie ist noch ausgeblendet. Einschalten kannst du sie unter „Bearbeiten“.
          </p>
        </Hinweis>
      ) : null}
      {seite.modus === "standard" ? (
        // Drei Figuren schauen über das Blatt, wie auf der Startseite. Sie haben dort einen eigenen Streifen, nie den Text darunter.
        <div className="relative pt-11 md:pt-14">
          <div aria-hidden="true" className="absolute top-11 right-5 z-10 flex -translate-y-full gap-[0.5em] text-[0.78rem] md:top-14 md:right-8 md:gap-[0.7em] md:text-[0.9rem]">
            {zuschauer.map((z, i) => (
              <Gucker key={z.id} config={z.config} nr={i} tief={z.tief} />
            ))}
          </div>
          <SeitenAnsicht seite={seite} />
        </div>
      ) : (
        <SeitenAnsicht seite={seite} />
      )}
    </div>
  )
}
