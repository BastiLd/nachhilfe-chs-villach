"use client"

// Die einfache Startseite (Standard an der CHS): nur das Wichtigste.
//
//   1. Fächer als Schlüsselanhänger: ein Klick zeigt, wer in dem Fach hilft.
//   2. „So geht's“ in drei Schritten: Tutor finden, in Teams schreiben, gemeinsam lernen.
//   3. Die eigene Lage: Tutor werden, Stand der Anmeldung oder das eigene Tutor-Profil.
//   4. Wer neu dabei ist, und an wen man sich bei Problemen wendet.
//
// Termine und Nachrichten laufen privat über Microsoft Teams. Schaltet der Plattform-Admin das Buchen in der App
// für die Schule ein, erscheint stattdessen die ausführliche Startseite mit Terminen (startseite.tsx).

import Link from "next/link"
import { ArrowRight, CircleQuestionMark, FileSignature, GraduationCap, Hourglass, Search, Sparkles, UserRoundCog } from "lucide-react"

import { Hinweis } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { FachTags, Panel, StatusBadge, WeiterLink } from "@/components/ds"
import { AdSlot } from "@/components/home/ad-slot"
import { FaecherBand } from "@/components/home/faecher-band"
import { SoGehts } from "@/components/home/szenen"
import { NeuigkeitenStart } from "@/components/neuigkeiten/start-karte"
import { KontaktKarte, LageKarte } from "@/components/lage-karte"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { TeamsKnopf } from "@/components/teams-knopf"
import { KartenBild } from "@/components/tutors/karten-bild"
import { Button } from "@/components/ui/button"
import { klasseFuer, nameFuer, profilVon, tutorenListe } from "@/lib/abfragen"
import { datumLang, schuljahrVon } from "@/lib/dates"
import type { Bewerbung, Daten } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { alleHochgeladen, darfTutorWerden, letzteAnmeldung } from "@/lib/tutor-anmeldung"

export function StartseiteEinfach() {
  const { ich, daten: d, istTutor, tab } = useAnsicht()
  const heute = d.heute
  const gesperrt = elternOkOffen(d, ich)

  // Gezählt wird, wen die Übersicht für das Fach zeigt: ohne Tutor-Bereich also ohne die eigene Karte
  const sichtbar = tutorenListe(d).filter((t) => istTutor || t.person.id !== ich)
  const neu = [...sichtbar].filter((t) => t.person.id !== ich).sort((a, b) => b.profil.tutorSeit.localeCompare(a.profil.tutorSeit)).slice(0, 4)

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow={`:nachhilfe · Schuljahr ${schuljahrVon(heute)}`}
        // Die Begrüßung mit Namen steht schon in der Kopfzeile, deshalb hier nur Titel und Datum
        title="Schüler helfen Schülern"
        description={`Heute ist ${datumLang(heute)}`}
      />

      {gesperrt ? (
        <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
          <p>
            Du kannst dich schon umsehen. Tutor werden geht, sobald deine Eltern im Sekretariat zugestimmt haben. Wie es weitergeht, steht bei <Link href="/profil">Profil &amp; Privatsphäre</Link>.
          </p>
        </Hinweis>
      ) : null}

      <FaecherBand
        d={d}
        ich={ich}
        tutoren={sichtbar}
        ruhig={gesperrt}
        tipp={{ maus: "Klick ein Fach an und sieh, wer dir dabei hilft.", finger: "Tipp ein Fach an und sieh, wer dir dabei hilft." }}
        knopf={
          <Button asChild variant="cta" size="xl" className="hidden lg:inline-flex">
            <Link href="/tutoren">
              <Search className="size-5" />
              Tutor finden
            </Link>
          </Button>
        }
      />

      <NeuigkeitenStart />

      <SoGehts ich={ich} />

      {tab("/tutor-werden") ? <TutorKarte d={d} ich={ich} istTutor={istTutor} /> : null}

      {neu.length ? (
        <Panel title="Neu dabei" description="Diese Tutorinnen und Tutoren sind zuletzt dazugekommen." action={<WeiterLink href="/tutoren">Alle ansehen</WeiterLink>}>
          <NeuDabei d={d} ich={ich} liste={neu} />
        </Panel>
      ) : null}

      <KontaktKarte d={d} titel="Etwas klappt nicht?" vorlage={`Hallo ${d.plattform.kontakt.name.split(" ")[0]}, ich habe ein Problem mit der Nachhilfe-Seite:`}>
        Schreib {d.plattform.kontakt.name} ({d.plattform.kontakt.klasse}) in Teams. Häufige Fragen beantwortet auch der Bot unter „Hilfe“.
      </KontaktKarte>

      <AdSlot />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Die eigene Lage rund ums Tutor-Sein
// ---------------------------------------------------------------------------

const stufenText: Record<Bewerbung["status"], { titel: string; text: string; knopf: string }> = {
  blatt: { titel: "Deine Blätter warten auf die Unterschrift", text: "Ausdrucken, unterschreiben lassen, hochladen, senden. Du kannst jederzeit weitermachen.", knopf: "Weitermachen" },
  offen: { titel: "Deine Anmeldung wird geprüft", text: "Die Schülervertretung sieht sie sich an. Du bekommst bei der Glocke Bescheid.", knopf: "Ansehen" },
  rueckfrage: { titel: "Es gibt eine Rückfrage zu deiner Anmeldung", text: "Antworte kurz, dann geht es weiter.", knopf: "Antworten" },
  freigegeben: { titel: "Du gibst Nachhilfe", text: "", knopf: "" },
  abgelehnt: { titel: "Deine Anmeldung wurde nicht angenommen", text: "Lies die Begründung. Du kannst dich jederzeit neu anmelden.", knopf: "Begründung lesen" },
}

function TutorKarte({ d, ich, istTutor }: { d: Daten; ich: string; istTutor: boolean }) {
  // Entwurf und Anmeldung liegen im Browser: Bis er übernommen hat, steht die neutrale Fassung da
  const bereit = useBereit()
  const letzte = bereit ? letzteAnmeldung(d, ich) : undefined
  const entwurf = bereit ? d.entwuerfe[ich] : undefined
  const erlaubt = darfTutorWerden(d, ich)

  if (istTutor) {
    const profil = profilVon(d, ich)
    return (
      <LageKarte
        tour="tutor-karte"
        personId={ich}
        icon={GraduationCap}
        farbe="butter"
        flaeche="bg-marke-hell"
        titel="Du gibst Nachhilfe"
        knopf={
          <Button asChild variant="outline">
            <Link href="/tutor-werden">
              <UserRoundCog />
              Mein Tutor-Bereich
            </Link>
          </Button>
        }
      >
        {profil?.sperre ? (
          <span className="font-bold text-achtung-text">Dein Profil ist gerade pausiert. Den Grund findest du in deinem Tutor-Bereich.</span>
        ) : profil?.pausiert ? (
          "Du machst gerade Pause und stehst nicht in der Übersicht."
        ) : (
          "Wer Hilfe braucht, findet dich in der Übersicht und schreibt dir in Teams."
        )}
        {/* Auf der farbigen Karte stehen die Schilder auf Weiß: Himmelblau auf Türkis wäre kaum zu sehen */}
        {profil?.faecher.length ? <FachTags faecher={profil.faecher} className="mt-2 [&>li>span]:bg-card/85" /> : null}
      </LageKarte>
    )
  }

  if (letzte && letzte.status !== "freigegeben") {
    const s = stufenText[letzte.status]
    const fertigZumSenden = letzte.status === "blatt" && alleHochgeladen(letzte)
    return (
      <LageKarte
        tour="tutor-karte"
        personId={ich}
        icon={letzte.status === "blatt" ? FileSignature : letzte.status === "rueckfrage" ? CircleQuestionMark : Hourglass}
        farbe={letzte.status === "abgelehnt" ? "rosa" : "pfirsich"}
        gesicht={letzte.status === "offen" ? "neugierig" : letzte.status === "rueckfrage" ? "staunend" : undefined}
        flaeche={letzte.status === "abgelehnt" ? "bg-card" : "bg-butter"}
        titel={fertigZumSenden ? "Alles hochgeladen: Jetzt noch senden!" : s.titel}
        knopf={
          <Button asChild>
            <Link href="/tutor-werden">
              {fertigZumSenden ? "Zum Senden" : s.knopf}
              <ArrowRight />
            </Link>
          </Button>
        }
      >
        {fertigZumSenden ? "Deine Blätter sind da. Mit „Senden“ geht die Anmeldung an die Schülervertretung." : s.text}
        <span className="mt-2 block">
          <StatusBadge status={letzte.status === "abgelehnt" ? "abgelehnt" : letzte.status === "rueckfrage" ? "rueckfrage" : "offen"} label={letzte.status === "blatt" ? `${letzte.blaetter.filter((b) => b.upload).length} von ${letzte.blaetter.length} hochgeladen` : undefined} />
        </span>
      </LageKarte>
    )
  }

  if (!erlaubt.ok) {
    return (
      <LageKarte tour="tutor-karte" personId={ich} icon={Sparkles} farbe="lila" flaeche="bg-card" titel={`Ab der ${erlaubt.ab}. Klasse kannst du selbst Tutor werden`}>
        Bis dahin findest du in der Übersicht jemanden, der dir weiterhilft.
      </LageKarte>
    )
  }

  return (
    <LageKarte
      tour="tutor-karte"
      personId={ich}
      icon={GraduationCap}
      farbe="butter"
      gesicht="lachend"
      flaeche="bg-marke-hell"
      titel={entwurf ? "Du hast eine Anmeldung angefangen" : "Du bist gut in einem Fach?"}
      knopf={
        <Button asChild>
          <Link href="/tutor-werden">
            <GraduationCap />
            {entwurf ? "Weitermachen" : "Tutor werden"}
          </Link>
        </Button>
      }
    >
      {entwurf
        ? "Deine Angaben sind gespeichert. Mach einfach dort weiter, wo du aufgehört hast."
        : "Werde Tutorin oder Tutor: Fächer wählen, Blatt von der Lehrperson unterschreiben lassen, hochladen. Die Schülervertretung gibt dich frei."}
    </LageKarte>
  )
}

// ---------------------------------------------------------------------------
// Neu dabei
// ---------------------------------------------------------------------------

/** Die neuesten Tutorinnen und Tutoren: am Handy eine Liste, am Computer vier Porträts nebeneinander */
function NeuDabei({ d, ich, liste }: { d: Daten; ich: string; liste: ReturnType<typeof tutorenListe> }) {
  return (
    <div className="@container">
      <ul className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-4 @4xl:gap-4">
        {liste.map((t) => {
          const name = nameFuer(d, t.person.id, ich)
          const klasse = klasseFuer(d, t.person.id, ich)
          return (
            <li key={t.person.id} className="flex items-center gap-3.5 overflow-hidden rounded-tile bg-vertieft/70 p-3 @lg:flex-col @lg:items-stretch @lg:gap-0 @lg:p-0">
              <span className="relative block size-[4.5rem] shrink-0 overflow-hidden rounded-[16px] @lg:h-32 @lg:w-full @lg:rounded-none">
                <KartenBild tutorId={t.person.id} />
              </span>
              <div className="grid min-w-0 flex-1 grid-cols-1 content-start gap-1.5 @lg:gap-2 @lg:p-3.5">
                <div>
                  <p className="leading-snug font-bold text-pretty">{name}</p>
                  <p className="text-small text-muted-foreground">{klasse ? `Klasse ${klasse}` : "Tutor"}</p>
                </div>
                <FachTags faecher={t.profil.faecher} className="@max-lg:gap-1" />
              </div>
              <TeamsKnopf
                email={t.person.email}
                name={name}
                text={`Hallo ${t.person.vorname}, ich habe dich auf der Nachhilfe-Seite gefunden. Hast du Zeit für Nachhilfe?`}
                variant="outline"
                labelKlasse="@max-lg:sr-only"
                className="@max-lg:size-11 @max-lg:px-0 @lg:mx-3.5 @lg:mb-4"
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
