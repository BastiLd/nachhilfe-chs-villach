"use client"

// Startseite für Lehrpersonen: nur das Nötigste.
//  1. Worum es geht, in drei Sätzen.
//  2. Wer die Lehrperson auf einem Bestätigungsblatt genannt hat. Offene Blätter stehen oben: Sie kann sie gleich hier
//     unterschreiben (wenn der Plattform-Admin das erlaubt) oder mit Grund ablehnen. Ein auf Papier unterschriebenes und
//     hochgeladenes Blatt gilt ohne weiteren Schritt als bestätigt (die SV sieht es sich an). So fällt trotzdem auf,
//     wenn ein Blatt hochgeladen wurde, das sie nie unterschrieben hat.
//  3. Die Bitte, den Klassen Bescheid zu geben, und der Kontakt über Teams.
// Lehrpersonen werden mit „Sie“ angesprochen.

import { useState } from "react"
import Link from "next/link"
import { FileSignature, Megaphone, PenLine, Search } from "lucide-react"

import { Leer } from "@/components/bausteine"
import { SoGehtsLehrer } from "@/components/home/szenen-lehrer"
import { KontaktKarte, LageKarte } from "@/components/lage-karte"
import { NeuigkeitenStart } from "@/components/neuigkeiten/start-karte"
import { FachTags, Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BlattUnterschreiben } from "@/components/tutors/blatt-unterschreiben"
import { BlattMiniatur } from "@/components/tutors/blatt-vorschau"
import { Button } from "@/components/ui/button"
import { personVon, tutorenListe, vollerName } from "@/lib/abfragen"
import { relativeZeit } from "@/lib/dates"
import type { Bestaetigungsblatt, Bewerbung, Daten } from "@/lib/modell"
import { blaetterFuerLehrperson, blattStand, darfInAppUnterschreiben } from "@/lib/tutor-anmeldung"

const stand: Record<Bewerbung["status"], { status: "offen" | "bestaetigt" | "rueckfrage" | "abgelehnt"; text: string }> = {
  blatt: { status: "offen", text: "Blatt erstellt" },
  offen: { status: "offen", text: "Wird von der SV geprüft" },
  rueckfrage: { status: "rueckfrage", text: "Rückfrage der SV" },
  freigegeben: { status: "bestaetigt", text: "Freigegeben" },
  abgelehnt: { status: "abgelehnt", text: "Abgelehnt" },
}

const blattMarke: Record<ReturnType<typeof blattStand>, { status: "offen" | "bestaetigt" | "abgelehnt"; text: string }> = {
  offen: { status: "offen", text: "Wartet auf Unterschrift" },
  app: { status: "bestaetigt", text: "Unterschrieben" },
  papier: { status: "bestaetigt", text: "Unterschrieben" },
  abgelehnt: { status: "abgelehnt", text: "Nicht unterschrieben" },
}

/** Wartet dieses Blatt noch auf die Unterschrift dieser Lehrperson? */
function wartet(d: Daten, g: { bewerbung: Bewerbung; blatt: Bestaetigungsblatt }, ich: string) {
  return darfInAppUnterschreiben(d, g.bewerbung, g.blatt, ich) && !g.blatt.abgelehnt
}

/** Kurzer Stand des Blatts in einer Zeile */
function blattText(d: Daten, b: Bewerbung, blatt: Bestaetigungsblatt) {
  const st = blattStand(blatt)
  if (st === "app" && blatt.unterschrift) return `Von Ihnen in der App unterschrieben ${relativeZeit(blatt.unterschrift.am, d.heute)}`
  if (st === "papier" && blatt.upload) return `Auf Papier unterschrieben und hochgeladen ${relativeZeit(blatt.upload.am, d.heute)}`
  if (st === "abgelehnt" && blatt.abgelehnt) return `Nicht unterschrieben: ${blatt.abgelehnt.grund}`
  return `Blatt erstellt ${relativeZeit(b.angelegtAm, d.heute)}, noch nicht unterschrieben`
}

export function LehrerStartScreen() {
  const { ich, daten: d, tab } = useAnsicht()
  // Was noch auf die Unterschrift wartet, steht oben (sonst bleibt die Reihenfolge: das Neueste zuerst)
  const genannt = blaetterFuerLehrperson(d, ich).sort((x, y) => Number(wartet(d, y, ich)) - Number(wartet(d, x, ich)))
  const offen = genannt.filter((g) => wartet(d, g, ich)).length
  const [unterschreiben, setUnterschreiben] = useState<{ bewerbungId: string; blattId: string } | null>(null)
  const gewaehlt = unterschreiben ? genannt.find((g) => g.bewerbung.id === unterschreiben.bewerbungId && g.blatt.id === unterschreiben.blattId) : undefined
  const kontakt = d.plattform.kontakt
  const tutoren = tutorenListe(d).length

  return (
    <div className="grid grid-cols-1 gap-gross">
      <NeuigkeitenStart />
      <SoGehtsLehrer ich={ich} />

      <Panel
        title="Diese Schülerinnen und Schüler haben Sie genannt"
        description={
          offen
            ? `${offen === 1 ? "Ein Blatt wartet" : `${offen} Blätter warten`} auf Ihre Unterschrift. Ist ein Blatt hochgeladen, das Sie nicht unterschrieben haben, geben Sie bitte kurz Bescheid.`
            : "Sie stehen auf deren Bestätigungsblatt als Lehrperson. Ist ein Blatt hochgeladen, das Sie nicht unterschrieben haben, geben Sie bitte kurz Bescheid."
        }
      >
        {genannt.length ? (
          <ul className="grid grid-cols-1 divide-y divide-linie/70">
            {genannt.map(({ bewerbung: b, blatt }) => {
              const p = personVon(d, b.personId)
              // Solange die Anmeldung bei den Blättern steht, zählt der Stand dieses Blatts, danach der Stand der Anmeldung
              const s = b.status === "blatt" ? blattMarke[blattStand(blatt)] : stand[b.status]
              const kann = darfInAppUnterschreiben(d, b, blatt, ich)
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
                    <p className="text-xs text-muted-foreground">{blattText(d, b, blatt)}</p>
                  </div>
                  <StatusBadge status={s.status} label={s.text} />
                  {blatt.upload ? <BlattMiniatur upload={blatt.upload} titel={`Blatt von ${vollerName(p)}`} className="size-16" /> : null}
                  {kann ? (
                    <Button variant={blatt.abgelehnt ? "outline" : "cta"} className="h-auto min-h-10 max-w-full py-2 whitespace-normal" onClick={() => setUnterschreiben({ bewerbungId: b.id, blattId: blatt.id })}>
                      <PenLine />
                      {blatt.abgelehnt ? "Doch unterschreiben" : "Ansehen und unterschreiben"}
                      <span className="sr-only">: {vollerName(p)}</span>
                    </Button>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <Leer icon={FileSignature} titel="Noch niemand" text="Sobald Sie jemand auf einem Bestätigungsblatt nennt, steht die Person hier." />
        )}
      </Panel>
      {gewaehlt ? (
        <BlattUnterschreiben
          key={`${gewaehlt.bewerbung.id}-${gewaehlt.blatt.id}`}
          d={d}
          b={gewaehlt.bewerbung}
          blatt={gewaehlt.blatt}
          ich={ich}
          open={!!unterschreiben}
          onOpenChange={(o) => {
            if (!o) setUnterschreiben(null)
          }}
        />
      ) : null}

      <LageKarte
        personId={ich}
        icon={Megaphone}
        farbe="butter"
        gesicht="lachend"
        flaeche="bg-marke-hell"
        titel="Bitte sagen Sie es Ihren Klassen"
        knopf={
          tab("/lehrer/tutoren") ? (
            // Darf umbrechen: Auf schmalen Handys (360 px) ragte der Knopf sonst seitlich hinaus
            <Button asChild className="h-auto min-h-10 max-w-full py-2 whitespace-normal">
              <Link href="/lehrer/tutoren">
                <Search />
                {tutoren ? `${tutoren} Tutorinnen und Tutoren ansehen` : "Tutoren-Übersicht ansehen"}
              </Link>
            </Button>
          ) : null
        }
      >
        Je mehr davon wissen, desto besser klappt es: Wer Hilfe braucht, findet in der Übersicht jemanden. Wer ab der 3. Klasse ein Fach gut kann, kann sich selbst anmelden. Ein Satz in der Stunde
        genügt.
      </LageKarte>

      <KontaktKarte d={d} titel="Fragen oder ein Problem?" vorlage={`Hallo ${kontakt.name.split(" ")[0]}, ich habe eine Frage zur Nachhilfe-Seite.`}>
        Die Nachhilfe ist ein Projekt der Schülervertretung. Ansprechperson ist {kontakt.name} ({kontakt.klasse}), am einfachsten über Teams.
      </KontaktKarte>
    </div>
  )
}
