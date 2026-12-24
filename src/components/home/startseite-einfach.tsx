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
import { ArrowRight, BookOpen, CircleQuestionMark, FileSignature, GraduationCap, Hourglass, MessagesSquare, Search, Sparkles, UserRoundCog } from "lucide-react"

import { Hinweis } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { FachTags, Panel, StatusBadge } from "@/components/ds"
import { AdSlot } from "@/components/home/ad-slot"
import { SubjectChains } from "@/components/home/subject-chains"
import { NeuigkeitenStart } from "@/components/neuigkeiten/start-karte"
import { PersonAvatar } from "@/components/person-avatar"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { TeamsKnopf } from "@/components/teams-knopf"
import { Button } from "@/components/ui/button"
import { klasseFuer, nameFuer, profilVon, tutorenListe } from "@/lib/abfragen"
import { datumLang, schuljahrVon } from "@/lib/dates"
import type { Bewerbung, Daten } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { alleHochgeladen, darfTutorWerden, letzteAnmeldung } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

/** Die sechs Fächer an den Ketten (Sprachen und Mathematik); alle anderen findet man über den Link darunter */
const KETTEN_FAECHER = ["Mathematik", "Deutsch", "Englisch", "Italienisch", "Spanisch", "Slowenisch"]

const schritte = [
  { icon: Search, farbe: "bg-himmel text-[#1f5d99]", titel: "Tutor finden", text: "Schau in der Übersicht, wer in deinem Fach hilft und wann die Person Zeit hat." },
  { icon: MessagesSquare, farbe: "bg-lila text-marke-tief", titel: "In Teams schreiben", text: "Ein Knopf öffnet Teams mit der richtigen Person. Ihr macht euch den Termin selbst aus." },
  { icon: BookOpen, farbe: "bg-butter text-[#7a5a00]", titel: "Gemeinsam lernen", text: "In der Schule oder online, so wie es für euch beide passt. Kostet nichts." },
]

export function StartseiteEinfach() {
  const { ich, daten: d, istTutor, tab } = useAnsicht()
  const heute = d.heute
  const gesperrt = elternOkOffen(d, ich)
  const kontakt = d.plattform.kontakt

  // Gezählt wird, wen die Übersicht für das Fach zeigt: ohne Tutor-Bereich also ohne die eigene Karte
  const sichtbar = tutorenListe(d).filter((t) => istTutor || t.person.id !== ich)
  const ketten = KETTEN_FAECHER.filter((f) => d.einstellungen.faecher.includes(f)).map((fach) => ({ fach, tutoren: sichtbar.filter((t) => t.profil.faecher.includes(fach)).length }))
  const neu = [...sichtbar].filter((t) => t.person.id !== ich).sort((a, b) => b.profil.tutorSeit.localeCompare(a.profil.tutorSeit)).slice(0, 4)

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow={`:nachhilfe · Schuljahr ${schuljahrVon(heute)}`}
        // Die Begrüßung mit Namen steht schon in der Kopfzeile, deshalb hier nur Titel und Datum
        title="Schüler helfen Schülern"
        description={`Heute ist ${datumLang(heute)}`}
        actions={
          <Button asChild variant="cta" size="xl" className="hidden lg:inline-flex" data-tour="start-knopf">
            <Link href="/tutoren">
              <Search className="size-5" />
              Tutor finden
            </Link>
          </Button>
        }
      />

      {gesperrt ? (
        <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
          <p>
            Du kannst dich schon umsehen. Tutor werden geht, sobald deine Eltern im Sekretariat zugestimmt haben. Wie es weitergeht, steht bei <Link href="/profil">Profil &amp; Privatsphäre</Link>.
          </p>
        </Hinweis>
      ) : null}

      {/* Fächer-Band mit Ketten */}
      <section aria-labelledby="faecher-titel" data-tour="faecher" className="relative overflow-hidden rounded-band bg-card px-4 pt-5 pb-5 shadow-weich ring-1 ring-linie/70 md:px-8 md:pt-7 md:pb-7">
        <div className="mb-5 flex items-center gap-4">
          <PersonAvatar id={ich} size="lg" lebendig />
          <div className="relative rounded-tile bg-vertieft px-4 py-2.5 before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:bg-vertieft">
            <h2 id="faecher-titel" className="font-heading text-h3 md:text-h2">
              Wobei brauchst du Hilfe?
            </h2>
            <p className="text-small text-muted-foreground">
              <span className="hidden md:inline">Klick ein Fach an und sieh, wer dir dabei hilft.</span>
              <span className="md:hidden">Tipp ein Fach an und sieh, wer dir dabei hilft.</span>
            </p>
          </div>
        </div>
        {ketten.length ? <SubjectChains subjects={ketten} /> : null}
        <p className="mt-1 text-center">
          <Link
            href="/tutoren"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] px-3 text-small font-bold text-marke underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-marke-tief"
          >
            {/* Der Pfeil hängt am letzten Wort: Bricht der Satz am Handy um, steht er sonst weit rechts allein */}
            <span className="text-balance">
              Alle {d.einstellungen.faecher.length} Fächer und {sichtbar.length} Tutorinnen und Tutoren{" "}
              <span className="whitespace-nowrap">
                ansehen
                <ArrowRight className="ml-1.5 inline size-4 align-[-0.2em]" aria-hidden="true" />
              </span>
            </span>
          </Link>
        </p>
      </section>

      <NeuigkeitenStart />

      {/* So geht's */}
      <section aria-labelledby="so-gehts" className="@container grid grid-cols-1 gap-4">
        <h2 id="so-gehts" className="font-heading text-h2">
          So geht&apos;s
        </h2>
        <ol className="grid grid-cols-1 gap-klein @2xl:grid-cols-3">
          {schritte.map((s, i) => (
            <li key={s.titel} data-neigung="" className="relative flex gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 @2xl:flex-col @2xl:gap-3">
              <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-tile dark:text-foreground", s.farbe)}>
                <s.icon className="size-6" aria-hidden="true" />
              </span>
              <div className="grid grid-cols-1 gap-1">
                <h3 className="font-heading text-h3">
                  <span className="text-marke dark:text-marke-tief">{i + 1}.</span> {s.titel}
                </h3>
                <p className="text-small text-muted-foreground">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {tab("/tutor-werden") ? <TutorKarte d={d} ich={ich} istTutor={istTutor} /> : null}

      {neu.length ? (
        <Panel
          title="Neu dabei"
          description="Diese Tutorinnen und Tutoren sind zuletzt dazugekommen."
          action={
            <Button asChild variant="ghost" className="-my-2 -mr-4">
              <Link href="/tutoren">
                Alle ansehen
                <ArrowRight />
              </Link>
            </Button>
          }
        >
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
            {neu.map((t) => (
              <li key={t.person.id} className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-3.5">
                <div className="flex items-center gap-3">
                  <PersonAvatar id={t.person.id} size="lg" />
                  <div className="min-w-0">
                    <p className="leading-snug font-bold text-pretty">{nameFuer(d, t.person.id, ich)}</p>
                    <p className="text-small text-muted-foreground">{klasseFuer(d, t.person.id, ich) ? `Klasse ${klasseFuer(d, t.person.id, ich)}` : "Tutor"}</p>
                  </div>
                </div>
                <FachTags faecher={t.profil.faecher} />
                <TeamsKnopf
                  email={t.person.email}
                  name={nameFuer(d, t.person.id, ich)}
                  text={`Hallo ${t.person.vorname}, ich habe dich auf der Nachhilfe-Seite gefunden. Hast du Zeit für Nachhilfe?`}
                  variant="outline"
                  size="sm"
                  className="justify-self-start"
                />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <section className="flex flex-col gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-rosa text-[#a3304f] dark:text-foreground">
            <CircleQuestionMark className="size-5" aria-hidden="true" />
          </span>
          <div className="grid grid-cols-1 gap-0.5">
            <h2 className="font-heading text-h3">Etwas klappt nicht?</h2>
            <p className="text-small text-muted-foreground">
              Schreib {kontakt.name} ({kontakt.klasse}) in Teams. Häufige Fragen beantwortet auch der Bot unter „Hilfe“.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <TeamsKnopf email={kontakt.email} name={kontakt.name} text={`Hallo ${kontakt.name.split(" ")[0]}, ich habe ein Problem mit der Nachhilfe-Seite:`} variant="outline" label={`${kontakt.name.split(" ")[0]} schreiben`} />
          <Button asChild variant="ghost">
            <Link href="/hilfe">
              Zur Hilfe
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>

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
  const huelle = "flex flex-col gap-4 rounded-card p-5 ring-1 @xl:flex-row @xl:items-center @xl:justify-between md:p-6"

  if (istTutor) {
    const profil = profilVon(d, ich)
    return (
      <div className="@container" data-tour="tutor-karte">
        <section className={cn(huelle, "bg-marke-hell/70 ring-marke/25")}>
          <Kopf icon={GraduationCap} titel="Du gibst Nachhilfe">
            {profil?.sperre ? (
              <span className="font-bold text-achtung-text">Dein Profil ist gerade pausiert. Den Grund findest du in deinem Tutor-Bereich.</span>
            ) : profil?.pausiert ? (
              "Du machst gerade Pause und stehst nicht in der Übersicht."
            ) : (
              "Wer Hilfe braucht, findet dich in der Übersicht und schreibt dir in Teams."
            )}
            {profil?.faecher.length ? <FachTags faecher={profil.faecher} className="mt-2" /> : null}
          </Kopf>
          <Button asChild variant="outline" className="shrink-0">
            <Link href="/tutor-werden">
              <UserRoundCog />
              Mein Tutor-Bereich
            </Link>
          </Button>
        </section>
      </div>
    )
  }

  if (letzte && letzte.status !== "freigegeben") {
    const s = stufenText[letzte.status]
    const fertigZumSenden = letzte.status === "blatt" && alleHochgeladen(letzte)
    return (
      <div className="@container" data-tour="tutor-karte">
        <section className={cn(huelle, letzte.status === "abgelehnt" ? "bg-card ring-linie/70" : "bg-butter/60 ring-achtung/40")}>
          <Kopf icon={letzte.status === "blatt" ? FileSignature : Hourglass} titel={fertigZumSenden ? "Alles hochgeladen: Jetzt noch senden!" : s.titel}>
            {fertigZumSenden ? "Deine Blätter sind da. Mit „Senden“ geht die Anmeldung an die Schülervertretung." : s.text}
            <span className="mt-2 block">
              <StatusBadge status={letzte.status === "abgelehnt" ? "abgelehnt" : letzte.status === "rueckfrage" ? "rueckfrage" : "offen"} label={letzte.status === "blatt" ? `${letzte.blaetter.filter((b) => b.upload).length} von ${letzte.blaetter.length} hochgeladen` : undefined} />
            </span>
          </Kopf>
          <Button asChild className="shrink-0">
            <Link href="/tutor-werden">
              {fertigZumSenden ? "Zum Senden" : s.knopf}
              <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
    )
  }

  if (!erlaubt.ok) {
    return (
      <div className="@container" data-tour="tutor-karte">
        <section className={cn(huelle, "bg-card ring-linie/70")}>
          <Kopf icon={Sparkles} titel={`Ab der ${erlaubt.ab}. Klasse kannst du selbst Tutor werden`}>
            Bis dahin findest du in der Übersicht jemanden, der dir weiterhilft.
          </Kopf>
        </section>
      </div>
    )
  }

  return (
    <div className="@container" data-tour="tutor-karte">
      <section className={cn(huelle, "bg-marke-hell/70 ring-marke/25")}>
        <Kopf icon={GraduationCap} titel={entwurf ? "Du hast eine Anmeldung angefangen" : "Du bist gut in einem Fach?"}>
          {entwurf
            ? "Deine Angaben sind gespeichert. Mach einfach dort weiter, wo du aufgehört hast."
            : "Werde Tutorin oder Tutor: Fächer wählen, Blatt von der Lehrperson unterschreiben lassen, hochladen. Die Schülervertretung gibt dich frei."}
        </Kopf>
        <Button asChild className="shrink-0">
          <Link href="/tutor-werden">
            <GraduationCap />
            {entwurf ? "Weitermachen" : "Tutor werden"}
          </Link>
        </Button>
      </section>
    </div>
  )
}

function Kopf({ icon: Icon, titel, children }: { icon: typeof GraduationCap; titel: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-card text-marke shadow-weich dark:text-marke-tief">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="grid grid-cols-1 gap-0.5">
        <h2 className="font-heading text-h3 md:text-[1.25rem] md:leading-7">{titel}</h2>
        <div className="max-w-2xl text-small text-muted-foreground">{children}</div>
      </div>
    </div>
  )
}
