"use client"

// Startseite für Lehrpersonen: nur das Nötigste.
//  1. Worum es geht, in drei Sätzen.
//  2. Wer die Lehrperson auf einem Bestätigungsblatt genannt hat (so fällt auf, wenn ein Blatt hochgeladen wurde,
//     das sie nie unterschrieben hat).
//  3. Die Bitte, den Klassen Bescheid zu geben, und der Kontakt über Teams.
// Lehrpersonen werden mit „Sie“ angesprochen.

import Link from "next/link"
import { FileSignature, GraduationCap, Megaphone, Search, ShieldCheck, Users } from "lucide-react"

import { Leer } from "@/components/bausteine"
import { NeuigkeitenStart } from "@/components/neuigkeiten/start-karte"
import { FachTags, Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { TeamsKnopf } from "@/components/teams-knopf"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BlattMiniatur } from "@/components/tutors/blatt-vorschau"
import { Button } from "@/components/ui/button"
import { personVon, tutorenListe, vollerName } from "@/lib/abfragen"
import { relativeZeit } from "@/lib/dates"
import type { Bewerbung } from "@/lib/modell"
import { blaetterFuerLehrperson } from "@/lib/tutor-anmeldung"

const punkte = [
  { icon: GraduationCap, farbe: "bg-rosa text-[#a3304f]", titel: "Schüler helfen Schülern", text: "Schülerinnen und Schüler ab der 3. Klasse geben Jüngeren Nachhilfe in Fächern, die sie selbst gut können." },
  { icon: FileSignature, farbe: "bg-butter text-[#7a5a00]", titel: "Sie bestätigen mit Ihrer Unterschrift", text: "Wer Nachhilfe geben möchte, kommt mit einem ausgedruckten Blatt zu Ihnen. Sie kreuzen das Fach an und unterschreiben, wenn die Leistungen dafür reichen." },
  { icon: ShieldCheck, farbe: "bg-minze text-gut-text", titel: "Die Schülervertretung gibt frei", text: "Das unterschriebene Blatt wird hochgeladen, die Schülervertretung prüft es. Termine machen sich die Schülerinnen und Schüler selbst über Teams aus." },
]

const stand: Record<Bewerbung["status"], { status: "offen" | "bestaetigt" | "rueckfrage" | "abgelehnt"; text: string }> = {
  blatt: { status: "offen", text: "Blatt erstellt" },
  offen: { status: "offen", text: "Wird von der SV geprüft" },
  rueckfrage: { status: "rueckfrage", text: "Rückfrage der SV" },
  freigegeben: { status: "bestaetigt", text: "Freigegeben" },
  abgelehnt: { status: "abgelehnt", text: "Abgelehnt" },
}

export function LehrerStartScreen() {
  const { ich, daten: d, tab } = useAnsicht()
  const genannt = blaetterFuerLehrperson(d, ich)
  const kontakt = d.plattform.kontakt
  const tutoren = tutorenListe(d).length

  return (
    <div className="grid grid-cols-1 gap-gross">
      <NeuigkeitenStart />
      <section aria-labelledby="lehrer-punkte" className="@container grid grid-cols-1 gap-4">
        <h2 id="lehrer-punkte" className="font-heading text-h2">
          So funktioniert die Nachhilfe an der CHS
        </h2>
        <ul className="grid grid-cols-1 gap-klein @2xl:grid-cols-3">
          {punkte.map((p, i) => (
            <li key={p.titel} className="flex gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 @2xl:flex-col @2xl:gap-3">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-tile dark:text-foreground ${p.farbe}`}>
                <p.icon className="size-6" aria-hidden="true" />
              </span>
              <div className="grid grid-cols-1 gap-1">
                <h3 className="font-heading text-h3">
                  {i + 1}. {p.titel}
                </h3>
                <p className="text-small text-muted-foreground">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Panel
        title="Diese Schülerinnen und Schüler haben Sie genannt"
        description="Sie stehen auf deren Bestätigungsblatt als Lehrperson. Ist ein Blatt hochgeladen, das Sie nicht unterschrieben haben, geben Sie bitte kurz Bescheid."
      >
        {genannt.length ? (
          <ul className="grid grid-cols-1 divide-y divide-linie/70">
            {genannt.map(({ bewerbung: b, blatt }) => {
              const p = personVon(d, b.personId)
              const s = stand[b.status]
              return (
                <li key={blatt.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5 first:pt-0 last:pb-0">
                  <PersonAvatar id={b.personId} size="lg" />
                  {/* Mindestbreite: Am Handy rutschen Status und Blatt darunter, statt Name und Fächer zusammenzudrücken */}
                  <div className="grid min-w-0 flex-[1_1_13rem] grid-cols-1 gap-1.5">
                    <p className="font-bold">
                      {vollerName(p)}
                      {p?.klasse ? <span className="font-normal text-muted-foreground"> · Klasse {p.klasse}</span> : null}
                    </p>
                    <FachTags faecher={blatt.faecher} />
                    <p className="text-xs text-muted-foreground">
                      {blatt.upload ? `Unterschriebenes Blatt hochgeladen ${relativeZeit(blatt.upload.am, d.heute)}` : `Blatt erstellt ${relativeZeit(b.angelegtAm, d.heute)}, noch nicht hochgeladen`}
                    </p>
                  </div>
                  <StatusBadge status={s.status} label={s.text} />
                  {blatt.upload ? <BlattMiniatur upload={blatt.upload} titel={`Blatt von ${vollerName(p)}`} className="size-16" /> : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <Leer icon={FileSignature} titel="Noch niemand" text="Sobald Sie jemand auf einem Bestätigungsblatt nennt, steht die Person hier." />
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-klein lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-card bg-marke-hell/70 p-5 ring-1 ring-marke/25 md:p-6">
          <span className="flex size-11 items-center justify-center rounded-[12px] bg-card text-marke shadow-weich">
            <Megaphone className="size-5" aria-hidden="true" />
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <h2 className="font-heading text-h3 md:text-[1.25rem]">Bitte sagen Sie es Ihren Klassen</h2>
            <p className="text-small">
              Je mehr davon wissen, desto besser klappt es: Wer Hilfe braucht, findet in der Übersicht jemanden. Wer ab der 3. Klasse ein Fach gut kann, kann sich als Tutorin oder Tutor
              anmelden. Ein Satz in der Stunde genügt.
            </p>
          </div>
          {tab("/lehrer/tutoren") ? (
            // Darf umbrechen: Auf schmalen Handys (360 px) ragte der Knopf sonst seitlich hinaus
            <Button asChild className="h-auto min-h-10 max-w-full self-start py-2 whitespace-normal">
              <Link href="/lehrer/tutoren">
                <Search />
                {tutoren ? `${tutoren} Tutorinnen und Tutoren ansehen` : "Tutoren-Übersicht ansehen"}
              </Link>
            </Button>
          ) : null}
        </section>

        <section className="flex flex-col gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6">
          <span className="flex size-11 items-center justify-center rounded-[12px] bg-himmel text-[#1f5d99] dark:text-foreground">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <h2 className="font-heading text-h3 md:text-[1.25rem]">Fragen oder ein Problem?</h2>
            <p className="text-small text-muted-foreground">
              Die Nachhilfe ist ein Projekt der Schülervertretung. Ansprechperson ist {kontakt.name} ({kontakt.klasse}), am einfachsten über Teams.
            </p>
          </div>
          <TeamsKnopf email={kontakt.email} name={kontakt.name} text={`Hallo ${kontakt.name.split(" ")[0]}, ich habe eine Frage zur Nachhilfe-Seite.`} label={`${kontakt.name} in Teams schreiben`} className="self-start" />
        </section>
      </div>
    </div>
  )
}
