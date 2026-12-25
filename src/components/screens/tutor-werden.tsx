"use client"

// Tutor werden. Der Weg in vier Schritten, immer sichtbar als Leiste oben:
//
//   1. Angaben        Fächer, je Fach die Lehrperson, ein paar Sätze über sich, freie Zeiten.
//                     Jede Eingabe wird sofort gespeichert: App schließen und später weitermachen geht.
//   2. Blatt          „Speichern“ erstellt je Lehrperson ein PDF (gleiche Lehrperson in mehreren Fächern = ein Blatt).
//   3. Unterschrift   Ausdrucken, unterschreiben lassen, Foto oder Scan wieder hochladen, „Senden“.
//   4. Freigabe       Die Schülervertretung (oder wer dafür eingestellt ist) gibt frei, fragt nach oder lehnt ab.
//
// Mitmachen darf, wer mindestens in der 3. Klasse ist (stellt der Plattform-Admin ein).
// Datenschutz: Das öffentliche Tutor-Profil ist freiwillig. Die Zustimmung dazu ist ein eigenes, nicht
// vorangekreuztes Häkchen, und die Anmeldung lässt sich jederzeit zurückziehen.

import { useEffect, useId, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowRight,
  Award,
  Check,
  CircleCheck,
  Clock,
  Coffee,
  Download,
  Eraser,
  ExternalLink,
  FileSignature,
  FileText,
  GraduationCap,
  Hourglass,
  Languages,
  Lightbulb,
  MapPin,
  PenLine,
  PencilLine,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  Smartphone,
  Trash2,
  Undo2,
  Upload,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ChipAuswahl, Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { abheben, jubeln } from "@/components/bewegung/jubel"
import { gleiteZu, zeige as zeigeStelle } from "@/components/bewegung/sprung"
import { PageHeader } from "@/components/dashboard/page-header"
import { FachTag, FachTags, type KachelTon, Panel, StatusBadge, SymbolKachel } from "@/components/ds"
import { FachZeichen } from "@/components/fach-zeichen"
import { SchildFigur } from "@/components/schild-figur"
import { TeamsKnopf } from "@/components/teams-knopf"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BlattMiniatur } from "@/components/tutors/blatt-vorschau"
import { orteVon, ortText } from "@/components/tutors/tutor-daten"
import { TutorFlipCard } from "@/components/tutors/tutor-flip-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { elternOkOffen, gegebeneMinuten, personVon, profilVon, tutorenListe, vollerName } from "@/lib/abfragen"
import { anmeldungAendern, anmeldungSenden, anmeldungSpeichern, bewerbungNachricht, bewerbungZurueckziehen, blattHochladen, blattUploadEntfernen, entwurfLoeschen, entwurfSpeichern } from "@/lib/aktionen"
import { beispielBlattBild } from "@/lib/beispiel"
import { blattDateiname, blaetterPdf } from "@/lib/blatt-pdf"
import { blattEinlesen, UPLOAD_ARTEN, UploadFehler } from "@/lib/blatt-upload"
import { appConfig } from "@/lib/config"
import { wochentagLang } from "@/lib/data"
import { datumZahlen, relativeZeit, tageZwischen, zeitspanne, type Uhrzeit } from "@/lib/dates"
import type { Bestaetigungsblatt, Bewerbung, Daten, FreieZeit, TutorEntwurf, Wochentag } from "@/lib/modell"
import { speicherOk, useAvatar, useBereit } from "@/lib/prototype-store"
import { deutsch } from "@/lib/suche"
import { alleHochgeladen, blaetterAus, blattStand, darfTutorWerden, klassenvorstandVon, lehrerSchluessel, lehrpersonZuName, letzteAnmeldung } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

const sprachenListe = ["Bosnisch/Kroatisch/Serbisch", "Deutsch", "Englisch", "Italienisch", "Slowenisch", "Spanisch", "Türkisch"] as const
const wochentage: Wochentag[] = ["Mo", "Di", "Mi", "Do", "Fr"]
const MAX_FAECHER = 4
const MAX_ZEITEN = 6
const TEXT_MIN = 40
const TEXT_MAX = 400
const privatHinweis = "Bitte keine Gesundheits- oder Familienangaben."

// Uhrzeiten im Halbstundentakt, 07:30 bis 18:00
const uhrzeiten: Uhrzeit[] = Array.from({ length: 22 }, (_, i) => {
  const min = 7 * 60 + 30 + i * 30
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`
})

const punkte: { icon: LucideIcon; ton: KachelTon; titel: string; text: string }[] = [
  { icon: Lightbulb, ton: "rosa", titel: "Du hilfst anderen weiter", text: "Du erklärst Jüngeren den Stoff, den du selbst schon kannst. Dabei lernst du ihn noch einmal richtig gut." },
  { icon: Clock, ton: "himmel", titel: "Du bestimmst die Zeiten", text: "Du trägst ein, wann du Zeit hast. Wer Hilfe braucht, schreibt dir in Teams, und ihr macht euch den Termin selbst aus." },
  { icon: Award, ton: "butter", titel: "Deine Lehrperson steht hinter dir", text: "Sie bestätigt mit ihrer Unterschrift, dass du das Fach gut kannst. Danach gibt dich die Schülervertretung frei." },
]

type Stufe = 0 | 1 | 2 | 3

/** Seitenkopf: Wer schon Nachhilfe gibt, ist hier in seinem Tutor-Bereich (so heißt auch der Menüpunkt) */
export function TutorWerdenKopf() {
  const { istTutor } = useAnsicht()
  return istTutor ? (
    <PageHeader title="Mein Tutor-Bereich" description="So finden dich andere. Hier siehst du, was in der Übersicht über dich steht." />
  ) : (
    <PageHeader title="Tutor werden" description="Hilf anderen in deinen starken Fächern. Ab der 3. Klasse, mit dem Okay deiner Lehrperson." />
  )
}

export function TutorWerdenScreen() {
  const { ich, istTutor, daten: d } = useAnsicht()
  const bereit = useBereit()
  // Nach einer Ablehnung: erst lesen, dann auf Wunsch neu anmelden
  const [neuAnmelden, setNeuAnmelden] = useState(false)
  const letzte = letzteAnmeldung(d, ich)
  const gesperrt = elternOkOffen(d, ich)
  const erlaubt = darfTutorWerden(d, ich)

  // Der Entwurf und die Blätter liegen im Browser: Bis er übernommen hat, ein ruhiger Platzhalter
  if (!bereit) return <Skeleton className="h-96 rounded-card" aria-busy="true" aria-label="Wird geladen" />

  // „Du bist dabei!“ nur in den ersten Tagen nach der Freigabe, danach die ruhige Fassung
  const frisch = letzte?.status === "freigegeben" && !!letzte.entschiedenAm && tageZwischen(letzte.entschiedenAm.slice(0, 10), d.heute) <= 7
  if (istTutor) return <SchonTutor d={d} ich={ich} frisch={frisch} />

  if (!erlaubt.ok) return <NochNicht klasse={erlaubt.klasse} ab={erlaubt.ab} />

  const laeuft = !!letzte && (letzte.status === "blatt" || letzte.status === "offen" || letzte.status === "rueckfrage")
  const abgelehnt = letzte?.status === "abgelehnt" && !neuAnmelden
  const stufe: Stufe = !letzte || !laeuft ? 0 : letzte.status === "blatt" ? (alleHochgeladen(letzte) ? 2 : 1) : 3

  return (
    <div className="grid grid-cols-1 gap-gross">
      {!laeuft && !abgelehnt ? (
        <section aria-labelledby="tutor-werden-punkte" className="@container grid grid-cols-1 gap-4">
          <h2 id="tutor-werden-punkte" className="font-heading text-h2">
            Was du als Tutorin oder Tutor machst
          </h2>
          {/* Drei Karten erst, wenn neben der Seitenleiste wirklich Platz dafür ist. Schmal ist es eine Karte mit drei Zeilen: So ist man schneller beim Formular. */}
          <ul className="grid grid-cols-1 @max-2xl:divide-y @max-2xl:divide-linie/70 @max-2xl:rounded-card @max-2xl:bg-card @max-2xl:px-4 @max-2xl:shadow-weich @max-2xl:ring-1 @max-2xl:ring-linie/70 @2xl:grid-cols-3 @2xl:gap-klein">
            {punkte.map((p) => (
              <li key={p.titel} data-neigung="" className="flex gap-3.5 @max-2xl:py-4 @2xl:flex-col @2xl:gap-3 @2xl:rounded-card @2xl:bg-card @2xl:p-5 @2xl:shadow-weich @2xl:ring-1 @2xl:ring-linie/70">
                <SymbolKachel icon={p.icon} ton={p.ton} mass="gross" className="@max-2xl:size-11 @max-2xl:rounded-[13px] @max-2xl:[&>svg]:size-[21px]" />
                <div className="grid grid-cols-1 gap-0.5 @2xl:gap-1">
                  <h3 className="font-heading text-h3">{p.titel}</h3>
                  <p className="text-small text-muted-foreground">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {abgelehnt ? null : <Ablauf stufe={stufe} />}

      {laeuft && letzte.status === "blatt" ? (
        <BlaetterSchritt key={letzte.id} b={letzte} d={d} ich={ich} gesperrt={gesperrt} />
      ) : laeuft ? (
        <WartetAufFreigabe key={letzte.id} b={letzte} d={d} ich={ich} gesperrt={gesperrt} />
      ) : abgelehnt && letzte ? (
        <Abgelehnt b={letzte} d={d} onNeu={() => setNeuAnmelden(true)} />
      ) : (
        <AnmeldeFormular
          d={d}
          ich={ich}
          gesperrt={gesperrt}
          vorlage={letzte?.status === "abgelehnt" ? letzte : undefined}
          onFertig={() => setNeuAnmelden(false)}
          onAbbrechen={letzte?.status === "abgelehnt" ? () => setNeuAnmelden(false) : undefined}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Die vier Schritte als Leiste
// ---------------------------------------------------------------------------

const schritte = [
  { titel: "Angaben", text: "Fächer, Lehrperson, über dich", icon: PencilLine },
  { titel: "Blatt drucken", text: "ein PDF je Lehrperson", icon: Printer },
  { titel: "Unterschrift", text: "in der App oder als Foto, dann senden", icon: FileSignature },
  { titel: "Freigabe", text: "durch die Schülervertretung", icon: CircleCheck },
]

function Ablauf({ stufe }: { stufe: Stufe }) {
  return (
    // Vier nebeneinander erst, wenn der Inhalt breit genug ist (nicht das Fenster: am Tablet steht die Seitenleiste daneben)
    <div className="@container">
    <ol aria-label="So wirst du Tutorin oder Tutor" className="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
      {schritte.map((s, i) => {
        const fertig = i < stufe
        const dran = i === stufe
        return (
          <li
            key={s.titel}
            aria-current={dran ? "step" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-tile p-3 ring-1 transition-colors",
              dran ? "bg-marke-hell ring-marke/50" : fertig ? "bg-card ring-linie/70" : "bg-vertieft/60 ring-transparent"
            )}
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-[10px] font-heading text-h3",
                fertig ? "bg-gut-flaeche text-white" : dran ? "bg-marke text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-linie"
              )}
            >
              {fertig ? <Check className="size-5" aria-hidden="true" /> : i + 1}
            </span>
            <span className="grid min-w-0 grid-cols-1 leading-tight">
              <span className={cn("font-bold", dran ? "text-marke-tief" : fertig ? "" : "text-muted-foreground")}>
                {s.titel}
                <span className="sr-only">{fertig ? " (erledigt)" : dran ? " (jetzt dran)" : ""}</span>
              </span>
              {/* Lange Wörter („Schülervertretung“) dürfen am schmalen Handy getrennt werden */}
              <span className="text-xs hyphens-auto text-muted-foreground">{s.text}</span>
            </span>
          </li>
        )
      })}
    </ol>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Noch nicht in der 3. Klasse
// ---------------------------------------------------------------------------

function NochNicht({ klasse, ab }: { klasse?: string; ab: number }) {
  return (
    <Leer
      ebene="h2"
      icon={Hourglass}
      farbe="butter"
      titel={`Tutor werden kannst du ab der ${ab}. Klasse`}
      text={`${klasse ? `Du bist gerade in der ${klasse}. ` : ""}Sobald du in der ${ab}. Klasse bist, kannst du dich hier anmelden. Bis dahin findest du in der Übersicht Tutorinnen und Tutoren, die dir selbst weiterhelfen.`}
    >
      <Button asChild size="lg">
        <Link href="/tutoren">
          <Search />
          Tutoren ansehen
        </Link>
      </Button>
    </Leer>
  )
}

// ---------------------------------------------------------------------------
// Schon Tutorin oder Tutor
// ---------------------------------------------------------------------------

function SchonTutor({ d, ich, frisch }: { d: Daten; ich: string; frisch: boolean }) {
  const profil = profilVon(d, ich)
  const person = personVon(d, ich)
  const figur = useAvatar(ich)
  // In einer Pause steht man nicht in der Liste der Übersicht: Dann entsteht der Eintrag für die Karte hier
  const eintrag = tutorenListe(d).find((t) => t.person.id === ich) ?? (profil && person ? { person, profil, minuten: gegebeneMinuten(d, ich) } : undefined)
  const orte = profil ? orteVon(d, profil) : []
  const sperre = profil?.sperre
  const kontakt = d.plattform.kontakt
  return (
    <div className="grid grid-cols-1 gap-gross">
      {sperre ? (
        <Hinweis art="achtung" titel="Dein Tutor-Profil ist gerade pausiert">
          <p>
            Du stehst im Moment nicht in der Übersicht. Grund: <b>{sperre.grund}</b>
          </p>
          <p>
            Pausiert von {vollerName(personVon(d, sperre.von))}, {relativeZeit(sperre.am, d.heute)}. Wenn du dazu etwas sagen möchtest, schreib {kontakt.name} in Teams.
          </p>
          <div className="mt-1">
            <TeamsKnopf email={kontakt.email} name={kontakt.name} text="Hallo, ich habe eine Frage zur Pause meines Tutor-Profils." size="sm" variant="outline" />
          </div>
        </Hinweis>
      ) : null}
      {/* Links die Karte, wie sie in der Übersicht steht, rechts dieselben Angaben zum Nachlesen und Ändern */}
      <div className="@container">
        <div className="grid grid-cols-1 items-start gap-gross @2xl:grid-cols-[17.5rem_minmax(0,1fr)] @4xl:grid-cols-[19rem_minmax(0,1fr)]">
          {eintrag ? (
            // Am Handy so breit wie alle anderen Karten, damit Überschrift und Karte an derselben Kante beginnen
            <section aria-labelledby="tutor-karte-titel" className="grid w-full max-w-[24rem] grid-cols-1 gap-3">
              <h2 id="tutor-karte-titel" className="font-heading text-h3">
                So sehen dich andere
              </h2>
              <TutorFlipCard tutor={eintrag} />
              <p className="text-center text-small text-balance text-muted-foreground">
                <span className="hidden md:inline">Fahr über die Karte: Sie dreht sich um.</span>
                <span className="md:hidden">Tipp auf die Karte: Sie dreht sich um.</span>
              </p>
            </section>
          ) : null}
          <div className="grid grid-cols-1 gap-gross">
            <section aria-labelledby="tutor-lage" className={cn("@container rounded-card shadow-weich ring-1 ring-linie/70", profil?.pausiert ? "bg-butter" : "bg-marke-hell")}>
              <div className="flex items-center gap-4 p-5 @lg:gap-6 md:px-6">
                <SchildFigur
                  config={figur}
                  icon={frisch ? CircleCheck : profil?.pausiert ? Coffee : GraduationCap}
                  farbe={frisch ? "minze" : "butter"}
                  gesicht={frisch ? "lachend" : undefined}
                  className="-ml-1.5 self-start text-[0.56rem] @lg:-my-2 @lg:ml-0 @lg:self-center @lg:text-[0.8rem]"
                />
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                  {frisch ? <StatusBadge status="bestaetigt" label="Freigegeben" className="justify-self-start" /> : null}
                  <h2 id="tutor-lage" className="font-heading text-h3 text-balance md:text-h2">
                    {frisch ? "Du bist dabei!" : profil?.pausiert ? "Du machst gerade Pause" : "Du gibst Nachhilfe"}
                  </h2>
                  <p className="max-w-xl text-small text-muted-foreground dark:text-foreground/80">
                    {frisch
                      ? "Du stehst jetzt in der Tutoren-Übersicht. Wer Hilfe braucht, schreibt dir in Teams."
                      : profil?.pausiert
                        ? "Du stehst nicht in der Übersicht. In deinem Profil beendest du die Pause, wann du willst."
                        : "Wer Hilfe braucht, findet dich in der Tutoren-Übersicht und schreibt dir in Teams."}
                  </p>
                </div>
              </div>
            </section>

            {profil ? (
              <Panel title="Dein Tutor-Profil" description="Das steht auf deiner Karte. Du kannst es jederzeit ändern.">
                <dl className="grid grid-cols-1 gap-4">
                  <Angabe icon={GraduationCap} ton="lila" titel="Fächer">
                    <FachTags faecher={profil.faecher} />
                  </Angabe>
                  <Angabe icon={PencilLine} ton="himmel" titel="Über dich">
                    <span className="block max-w-prose">{profil.beschreibung}</span>
                  </Angabe>
                  <Angabe icon={Clock} ton="butter" titel="Freie Zeiten">
                    <ul className="flex flex-wrap gap-1.5">
                      {profil.freieZeiten.map((z) => (
                        <li key={`${z.tag}-${z.von}`} className="inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-vertieft px-2.5 text-xs font-bold">
                          {wochentagLang[z.tag]}
                          <span className="font-semibold text-muted-foreground tabular-nums">{zeitspanne(z.von, z.bis)}</span>
                        </li>
                      ))}
                    </ul>
                  </Angabe>
                  {orte.length ? (
                    <Angabe icon={MapPin} ton="minze" titel="Ort">
                      {orte.map((o) => ortText[o]).join(" oder ")}
                    </Angabe>
                  ) : null}
                  <Angabe icon={Languages} ton="pfirsich" titel="Sprachen">
                    {profil.sprachen.join(", ")}
                  </Angabe>
                </dl>
                <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-linie/70 pt-4 sm:flex sm:flex-wrap">
                  <Button asChild>
                    <Link href="/profil#tutor-profil">
                      <UserRoundCog />
                      Tutor-Profil bearbeiten
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/tutoren">
                      <Search />
                      Zur Übersicht
                    </Link>
                  </Button>
                </div>
              </Panel>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Eine Angabe aus dem Tutor-Profil: Symbol, was es ist, und der Inhalt */
function Angabe({ icon, ton, titel, children }: { icon: LucideIcon; ton: KachelTon; titel: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3.5">
      <SymbolKachel icon={icon} ton={ton} />
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
        <dt className="text-small font-bold">{titel}</dt>
        <dd className="text-small text-muted-foreground">{children}</dd>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Schritt 1: Angaben (wird laufend gespeichert)
// ---------------------------------------------------------------------------

type ZeitZeile = FreieZeit & { nr: number }

const auswahlKlasse =
  "h-10 w-full min-w-0 rounded-lg border-2 border-input bg-card px-2 text-base font-medium outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-body dark:[color-scheme:dark]"

function AnmeldeFormular({
  d,
  ich,
  gesperrt,
  vorlage,
  onFertig,
  onAbbrechen,
}: {
  d: Daten
  ich: string
  gesperrt: boolean
  /** Frühere, abgelehnte Anmeldung: Ihre Angaben stehen schon drin und lassen sich verbessern */
  vorlage?: Bewerbung
  onFertig: () => void
  onAbbrechen?: () => void
}) {
  const id = useId()
  // Nach deutschem Alphabet (Ä bei A …), damit auch neu angelegte Fächer wie „Ökologie“ dort stehen, wo man sie sucht
  const alleFaecher = useMemo(() => [...d.einstellungen.faecher].sort(deutsch.compare), [d.einstellungen.faecher])
  // Der gespeicherte Entwurf gewinnt (dort steht, was zuletzt getippt wurde), sonst die abgelehnte Anmeldung
  const start: Pick<TutorEntwurf, "faecher" | "lehrpersonen" | "sprachen" | "beschreibung" | "freieZeiten"> | undefined = d.entwuerfe[ich] ?? vorlage
  const hatEntwurf = !!d.entwuerfe[ich]
  const naechsteNr = useRef(start ? start.freieZeiten.length : 1)
  const [faecher, setFaecher] = useState<string[]>(() => (start?.faecher ?? []).filter((f) => alleFaecher.includes(f)))
  const [lehrpersonen, setLehrpersonen] = useState<Record<string, string>>(start?.lehrpersonen ?? {})
  const [sprachen, setSprachen] = useState<string[]>(start?.sprachen ?? ["Deutsch"])
  const [beschreibung, setBeschreibung] = useState(start?.beschreibung ?? "")
  const [zeiten, setZeiten] = useState<ZeitZeile[]>(() => (start ? start.freieZeiten.map((z, i) => ({ ...z, nr: i })) : [{ nr: 0, tag: "Mo", von: "14:00", bis: "15:00" }]))
  const [einverstanden, setEinverstanden] = useState(false)
  const [versucht, setVersucht] = useState(false)
  const [zuViele, setZuViele] = useState(false)
  const [gesichert, setGesichert] = useState<"nie" | "gleich" | "ja">(hatEntwurf ? "ja" : "nie")
  const [verwerfen, setVerwerfen] = useState(false)

  // Laufend speichern: kurz nach jeder Änderung landet der Stand im Browser. Beim allerersten Zeichnen nicht
  // (da hat sich noch nichts geändert), und auch nicht mehr, sobald abgeschickt ist.
  const erstesMal = useRef(true)
  const fertig = useRef(false)
  useEffect(() => {
    if (erstesMal.current) {
      erstesMal.current = false
      return
    }
    if (fertig.current) return
    setGesichert("gleich")
    const warten = window.setTimeout(() => {
      if (fertig.current) return
      entwurfSpeichern(ich, { schritt: 0, faecher, lehrpersonen, sprachen, beschreibung, freieZeiten: zeiten.map(({ tag, von, bis }) => ({ tag, von, bis })), einverstanden: false })
      setGesichert("ja")
    }, 350)
    return () => window.clearTimeout(warten)
  }, [ich, faecher, lehrpersonen, sprachen, beschreibung, zeiten])

  // Lehrpersonen der Schule als Vorschläge (man kann auch einen anderen Namen eintippen)
  const vorschlaege = useMemo(
    () =>
      d.personen
        .filter((p) => p.rollen.includes("lehrperson") && p.status === "aktiv")
        .map((p) => vollerName(p))
        .sort(deutsch.compare),
    [d.personen]
  )

  const gewaehlt = alleFaecher.filter((f) => faecher.includes(f))
  // Frage 2 (Lehrperson) kommt erst dazu, wenn ein Fach gewählt ist: Die Nummern danach zählen mit, damit keine fehlt
  const ab2 = gewaehlt.length ? 2 : 1
  // Wer unterschreibt, stellt der Plattform-Admin ein: die Lehrperson im Fach (Standard) oder der Klassenvorstand.
  // Ist für die Klasse kein Klassenvorstand eingetragen, trägt man die Lehrperson wie sonst selbst ein.
  const nachKlasse = d.plattform.unterschrift.durch === "klassenvorstand"
  const kv = nachKlasse ? klassenvorstandVon(d, personVon(d, ich)?.klasse) : undefined
  const kvName = kv ? vollerName(kv) : ""
  const eingetragen: Record<string, string> = kv ? Object.fromEntries(gewaehlt.map((f) => [f, kvName])) : lehrpersonen
  const blaetter = blaetterAus(gewaehlt, eingetragen, "vorschau")
  const ohneLehrperson = gewaehlt.filter((f) => (eingetragen[f] ?? "").trim().length < 2)
  const inApp = d.plattform.unterschrift.inApp

  const laenge = beschreibung.trim().length
  const ueberschneidung = zeiten.some((a) => zeiten.some((b) => a.nr !== b.nr && a.tag === b.tag && a.von < b.bis && b.von < a.bis))
  const fehler = {
    faecher: faecher.length === 0 ? "Wähl mindestens ein Fach." : undefined,
    lehrpersonen: faecher.length > 0 && ohneLehrperson.length > 0 ? `Trag noch deine Lehrperson ein: ${ohneLehrperson.join(", ")}.` : undefined,
    sprachen: sprachen.length === 0 ? "Wähl mindestens eine Sprache." : undefined,
    beschreibung: laenge < TEXT_MIN ? `Schreib noch ein bisschen mehr: mindestens ${TEXT_MIN} Zeichen.` : laenge > TEXT_MAX ? `Höchstens ${TEXT_MAX} Zeichen.` : undefined,
    zeiten:
      zeiten.length === 0
        ? "Trag mindestens eine freie Zeit ein."
        : zeiten.some((z) => z.von >= z.bis)
          ? "Bei einer Zeit liegt das Ende nicht nach dem Beginn."
          : ueberschneidung
            ? "Zwei Zeiten am selben Tag überschneiden sich."
            : undefined,
    einverstanden: einverstanden ? undefined : "Ohne diese Zustimmung können wir kein Tutor-Profil anlegen.",
  }
  const gueltig = Object.values(fehler).every((f) => !f)
  const zeige = <K extends keyof typeof fehler>(k: K) => (versucht ? fehler[k] : undefined)

  function setZeit(nr: number, teil: Partial<FreieZeit>) {
    setZeiten((alt) =>
      alt.map((z) => {
        if (z.nr !== nr) return z
        const neu = { ...z, ...teil }
        // Wird der Beginn hinter das Ende geschoben, rückt das Ende eine Stunde nach
        if (teil.von && neu.von >= neu.bis) neu.bis = uhrzeiten[Math.min(uhrzeiten.indexOf(neu.von) + 2, uhrzeiten.length - 1)]
        return neu
      })
    )
  }

  function absenden(e: React.FormEvent) {
    e.preventDefault()
    setVersucht(true)
    if (!gueltig) {
      // Zur ersten Fehlermeldung springen, sobald sie gezeichnet ist
      const form = e.currentTarget as HTMLFormElement
      requestAnimationFrame(() => zeigeStelle(form.querySelector<HTMLElement>('[role="alert"]')))
      return
    }
    if (gesperrt) return
    fertig.current = true
    const ok = anmeldungSpeichern(ich, {
      faecher: gewaehlt,
      lehrpersonen: eingetragen,
      sprachen: sprachenListe.filter((s) => sprachen.includes(s)),
      beschreibung,
      freieZeiten: [...zeiten].sort((a, b) => wochentage.indexOf(a.tag) - wochentage.indexOf(b.tag) || a.von.localeCompare(b.von)).map(({ tag, von, bis }) => ({ tag, von, bis })),
    })
    if (!ok) {
      fertig.current = false
      toast.error("Das Speichern hat nicht geklappt", { description: "Versuch es bitte noch einmal." })
      return
    }
    toast.success(blaetter.length === 1 ? "Gespeichert. Dein Blatt ist fertig!" : `Gespeichert. Deine ${blaetter.length} Blätter sind fertig!`, { description: "Jetzt ausdrucken und unterschreiben lassen." })
    onFertig()
    gleiteZu(0)
  }

  return (
    <Panel
      title={vorlage ? "Neue Anmeldung" : "Schritt 1: Deine Angaben"}
      description="Dauert etwa drei Minuten. Du musst nicht alles auf einmal machen: Was du eintippst, bleibt gespeichert, auch wenn du die App schließt."
      action={
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground" aria-live="polite">
          {gesichert === "ja" ? (
            <>
              <CircleCheck className="size-4 text-gut-text" aria-hidden="true" />
              Automatisch gespeichert
            </>
          ) : gesichert === "gleich" ? (
            <>
              <Save className="size-4" aria-hidden="true" />
              Wird gespeichert …
            </>
          ) : null}
        </span>
      }
    >
      <form onSubmit={absenden} noValidate className="grid grid-cols-1 gap-7">
        {gesperrt ? (
          <Hinweis art="achtung" titel="Wir brauchen noch das Okay deiner Eltern">
            <p>Du kannst dir alles ansehen. Anmelden geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
          </Hinweis>
        ) : null}

        {/* Fächer */}
        <div className="grid grid-cols-1 gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <FrageTitel nr={1}>In welchen Fächern hilfst du?</FrageTitel>
            <p className="text-small text-muted-foreground tabular-nums" aria-live="polite">
              {faecher.length} von {MAX_FAECHER} gewählt
            </p>
          </div>
          <ChipAuswahl
            label="Fächer (1 bis 4)"
            zeichen={(f) => <FachZeichen fach={f} />}
            werte={alleFaecher}
            gewaehlt={faecher}
            onChange={(neu) => {
              // Ein fünftes Fach wird nicht angenommen, dafür erscheint der Hinweis
              if (neu.length > MAX_FAECHER) return setZuViele(true)
              setZuViele(false)
              setFaecher(neu)
            }}
          />
          <FeldFehler text={zeige("faecher")} />
          {zuViele ? (
            <p className="text-small font-bold text-achtung-text" role="status">
              Höchstens {MAX_FAECHER} Fächer. Nimm die, in denen du dich am sichersten fühlst.
            </p>
          ) : null}
        </div>

        {/* Lehrperson je Fach */}
        {gewaehlt.length ? (
          <div className="grid grid-cols-1 gap-3">
            <div className="grid grid-cols-1 gap-1">
              <FrageTitel nr={2}>{kv ? "Wer unterschreibt?" : `Wer unterrichtet dich in ${gewaehlt.length === 1 ? "diesem Fach" : "diesen Fächern"}?`}</FrageTitel>
              <p className="text-small text-muted-foreground">
                {kv
                  ? "An der CHS bestätigt dein Klassenvorstand mit einer Unterschrift, dass du die Fächer gut kannst."
                  : "Diese Lehrperson bestätigt mit ihrer Unterschrift, dass du das Fach gut kannst. Hast du in mehreren Fächern dieselbe Lehrperson, reicht ein gemeinsames Blatt."}
              </p>
            </div>
            {nachKlasse && !kv ? (
              <Hinweis art="info">
                <p>Für deine Klasse ist noch kein Klassenvorstand eingetragen. Trag darum bitte selbst ein, wer dich im Fach unterrichtet.</p>
              </Hinweis>
            ) : null}
            {kv ? (
              <div className="flex items-start gap-3 rounded-tile bg-vertieft/70 p-3.5">
                <UserRoundCog className="mt-0.5 size-5 shrink-0 text-marke" aria-hidden="true" />
                <p className="text-small">
                  Dein Klassenvorstand <b>{kvName}</b> unterschreibt für {gewaehlt.length === 1 ? "dein Fach" : "alle deine Fächer"} auf einem Blatt.
                  {inApp ? " Das Blatt kommt auch in der App an und kann gleich dort unterschrieben werden." : ""}
                </p>
              </div>
            ) : (
            <ul className="grid grid-cols-1 gap-2">
              {gewaehlt.map((fach) => {
                // Andere Fächer mit einer anderen Lehrperson (gleiche Person in anderer Schreibweise zählt nicht als andere)
                const eigene = lehrerSchluessel(lehrpersonen[fach] ?? "")
                const andere = gewaehlt.filter((f) => f !== fach && (lehrpersonen[f] ?? "").trim().length >= 2 && lehrerSchluessel(lehrpersonen[f] ?? "") !== eigene)
                // Jede Lehrperson nur einmal anbieten
                const namen = [...new Map(andere.map((f) => [lehrerSchluessel(lehrpersonen[f] ?? ""), [(lehrpersonen[f] ?? "").trim(), f] as const])).values()]
                return (
                  <li key={fach} className="grid grid-cols-1 gap-2 rounded-tile bg-vertieft/70 p-3 sm:grid-cols-[11rem_1fr] sm:items-center">
                    <FachTag fach={fach} className="h-7 justify-self-start text-small" />
                    <div className="grid grid-cols-1 gap-1.5">
                      <Input
                        aria-label={`Deine Lehrperson in ${fach}`}
                        list={`${id}-lehrpersonen`}
                        value={lehrpersonen[fach] ?? ""}
                        maxLength={60}
                        autoComplete="off"
                        onChange={(e) => setLehrpersonen((alt) => ({ ...alt, [fach]: e.target.value }))}
                        placeholder={`Deine Lehrperson in ${fach}`}
                        aria-invalid={versucht && (lehrpersonen[fach] ?? "").trim().length < 2}
                      />
                      <AppHinweis d={d} name={lehrpersonen[fach] ?? ""} inApp={inApp} />
                      {namen.length ? (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <span>Dieselbe wie in:</span>
                          {namen.map(([name, f]) => (
                            <button
                              key={name}
                              type="button"
                              onClick={() => setLehrpersonen((alt) => ({ ...alt, [fach]: name }))}
                              className="inline-flex h-7 items-center rounded-[8px] bg-card px-2 font-bold text-foreground ring-1 ring-linie outline-none hover:bg-marke-hell hover:text-marke-tief focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {f} ({name})
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
            )}
            <datalist id={`${id}-lehrpersonen`}>
              {vorschlaege.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
            <FeldFehler text={zeige("lehrpersonen")} />
            {ohneLehrperson.length === 0 ? (
              <div className="flex items-start gap-3 rounded-tile bg-marke-hell/70 p-3.5 text-small" role="status">
                <FileText className="mt-0.5 size-5 shrink-0 text-marke-tief" aria-hidden="true" />
                <div className="grid grid-cols-1 gap-1">
                  <p className="font-bold text-marke-tief">{blaetter.length === 1 ? "Du bekommst 1 Blatt zum Unterschreiben" : `Du bekommst ${blaetter.length} Blätter zum Unterschreiben`}</p>
                  <ul className="grid grid-cols-1 gap-0.5">
                    {blaetter.map((b, i) => (
                      <li key={b.id}>
                        Blatt {i + 1}: <b>{b.lehrperson}</b> für {b.faecher.join(" und ")}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Sprachen */}
        <div className="grid grid-cols-1 gap-2">
          <FrageTitel nr={ab2 + 1}>In welchen Sprachen kannst du erklären?</FrageTitel>
          <ChipAuswahl label="Sprachen" werte={sprachenListe} gewaehlt={sprachen} onChange={setSprachen} />
          <FeldFehler text={zeige("sprachen")} />
        </div>

        {/* Beschreibung */}
        <div className="grid grid-cols-1 gap-2">
          <FrageTitel nr={ab2 + 2}>Stell dich kurz vor</FrageTitel>
          <Feld label="Über dich und wie du erklärst" fehler={zeige("beschreibung")}>
            {(feldId) => (
              <Textarea
                id={feldId}
                value={beschreibung}
                onChange={(e) => setBeschreibung(e.target.value)}
                maxLength={TEXT_MAX}
                rows={4}
                aria-invalid={!!zeige("beschreibung")}
                aria-describedby={`${id}-privat`}
                placeholder="z. B. Ich rechne gern Schritt für Schritt vor und lasse dich dann selbst probieren."
              />
            )}
          </Feld>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs">
            {/* Der Hinweis bleibt immer stehen, auch wenn darüber eine Fehlermeldung erscheint */}
            <p id={`${id}-privat`} className="text-muted-foreground">
              {privatHinweis}
            </p>
            <p className={cn("tabular-nums", laenge < TEXT_MIN ? "text-muted-foreground" : "font-bold text-gut-text")} aria-live="polite">
              {laenge < TEXT_MIN ? `${laenge} von mindestens ${TEXT_MIN} Zeichen` : `${laenge} von ${TEXT_MAX} Zeichen`}
            </p>
          </div>
        </div>

        {/* Freie Zeiten */}
        <div className="grid grid-cols-1 gap-2">
          <FrageTitel nr={ab2 + 3}>Wann hast du Zeit?</FrageTitel>
          <p className="text-small text-muted-foreground">Trag ein, wann du in einer normalen Schulwoche Nachhilfe geben kannst. Das steht dann in der Übersicht und lässt sich jederzeit ändern.</p>
          <ul className="relative grid grid-cols-1 gap-2">
            <AnimatePresence initial={false} mode="popLayout">
              {zeiten.map((z, i) => {
                const falsch = z.von >= z.bis
                return (
                  <motion.li
                    key={z.nr}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.15 } }}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className={cn("rounded-tile bg-vertieft/70 p-2.5 ring-2", falsch ? "ring-schlecht/60" : "ring-transparent")}
                  >
                    <fieldset className="flex flex-wrap items-center gap-2">
                      <legend className="sr-only">Freie Zeit {i + 1}</legend>
                      <select aria-label="Wochentag" value={z.tag} onChange={(e) => setZeit(z.nr, { tag: e.target.value as Wochentag })} className={cn(auswahlKlasse, "flex-1 basis-[calc(100%-3rem)] sm:flex-none sm:basis-40")}>
                        {wochentage.map((t) => (
                          <option key={t} value={t}>
                            {wochentagLang[t]}
                          </option>
                        ))}
                      </select>
                      <Button type="button" variant="ghost" size="icon" className="sm:order-last sm:ml-auto" aria-label={`Freie Zeit ${i + 1} entfernen`} onClick={() => setZeiten((alt) => alt.filter((x) => x.nr !== z.nr))}>
                        <Trash2 />
                      </Button>
                      <div className="flex min-w-0 flex-1 basis-full items-center gap-2 text-small text-muted-foreground sm:flex-none sm:basis-auto">
                        <span aria-hidden="true">von</span>
                        <select aria-label="Von" value={z.von} onChange={(e) => setZeit(z.nr, { von: e.target.value })} className={cn(auswahlKlasse, "text-foreground tabular-nums sm:w-28 sm:flex-none")}>
                          {uhrzeiten.slice(0, -1).map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                        <span aria-hidden="true">bis</span>
                        <select aria-label="Bis" value={z.bis} aria-invalid={falsch} onChange={(e) => setZeit(z.nr, { bis: e.target.value })} className={cn(auswahlKlasse, "text-foreground tabular-nums sm:w-28 sm:flex-none")}>
                          {uhrzeiten.slice(1).map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                    </fieldset>
                    {falsch ? (
                      <p className="mt-2 text-small font-bold text-schlecht-text" role="alert">
                        Das Ende muss nach dem Beginn liegen.
                      </p>
                    ) : null}
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
          <FeldFehler text={zeige("zeiten")} />
          {zeiten.length < MAX_ZEITEN ? (
            <Button
              type="button"
              variant="outline"
              className="justify-self-start"
              onClick={() => {
                // Nächster Wochentag, der noch nicht vorkommt
                const frei = wochentage.find((t) => !zeiten.some((z) => z.tag === t)) ?? "Mo"
                const nr = naechsteNr.current++
                setZeiten((alt) => [...alt, { nr, tag: frei, von: "14:00", bis: "15:00" }])
              }}
            >
              <Plus />
              Weitere Zeit
            </Button>
          ) : (
            <p className="text-small text-muted-foreground">Mehr als {MAX_ZEITEN} Zeiten brauchst du für den Anfang nicht.</p>
          )}
        </div>

        {/* Zustimmung zum öffentlichen Profil: freiwillig, nicht vorangekreuzt */}
        <div className="grid grid-cols-1 gap-2">
          <Hinweis art="datenschutz" titel="Was andere dann von dir sehen">
            <p>
              Als Tutorin oder Tutor erscheinst du in der Übersicht deiner Schule, sonst nirgends: mit Vor- und Nachnamen, Klasse, Fächern, Sprachen, deinem Text von oben und deinen
              freien Zeiten. Daneben steht ein Knopf, mit dem man dir in Teams schreiben kann. Die Tutor-Rolle kannst du jederzeit pausieren oder zurückgeben.
            </p>
          </Hinweis>
          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-tile border-2 p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              einverstanden ? "border-marke bg-marke-hell/60" : zeige("einverstanden") ? "border-schlecht/70" : "border-linie"
            )}
          >
            <input
              type="checkbox"
              checked={einverstanden}
              onChange={(e) => setEinverstanden(e.target.checked)}
              aria-describedby={zeige("einverstanden") ? `${id}-zustimmung` : undefined}
              className="mt-0.5 size-5 shrink-0"
            />
            {/* Tutorinnen und Tutoren stehen mit vollem Namen in der Übersicht (siehe nameFuer): Die Zustimmung nennt deshalb den Namen, nicht nur den Vornamen */}
            <span className="font-bold">Mein Name, meine Klasse und meine Fächer sind dann für alle an der Schule sichtbar.</span>
          </label>
          <FeldFehler id={`${id}-zustimmung`} text={zeige("einverstanden")} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={gesperrt}>
            <Save />
            Speichern und {blaetter.length > 1 ? "Blätter" : "Blatt"} erstellen
          </Button>
          {onAbbrechen ? (
            <Button type="button" size="lg" variant="outline" onClick={onAbbrechen}>
              Abbrechen
            </Button>
          ) : hatEntwurf || gesichert !== "nie" ? (
            <Button type="button" size="lg" variant="ghost" onClick={() => setVerwerfen(true)}>
              <Trash2 />
              Alles leeren
            </Button>
          ) : null}
          {versucht && !gueltig ? (
            <p className="text-small font-bold text-schlecht-text" role="alert">
              Da fehlt noch etwas. Schau dir die rot markierten Stellen an.
            </p>
          ) : null}
        </div>
      </form>

      <Rueckfrage
        open={verwerfen}
        onOpenChange={setVerwerfen}
        icon={Eraser}
        titel="Alle Angaben leeren?"
        text="Was du bisher eingetragen hast, wird gelöscht. Du kannst danach neu anfangen."
        bestaetigen="Alles leeren"
        gefaehrlich
        onBestaetigen={() => {
          fertig.current = true
          entwurfLoeschen(ich)
          setFaecher([])
          setLehrpersonen({})
          setSprachen(["Deutsch"])
          setBeschreibung("")
          setZeiten([{ nr: naechsteNr.current++, tag: "Mo", von: "14:00", bis: "15:00" }])
          setEinverstanden(false)
          setVersucht(false)
          // Die Änderungen von eben sollen nicht gleich wieder als Entwurf gespeichert werden
          erstesMal.current = true
          fertig.current = false
          setGesichert("nie")
        }}
      />
    </Panel>
  )
}

/**
 * Unter dem Namen der Lehrperson: Passt er zu genau einem Konto, bekommt sie das Blatt auch in die App (wenn erlaubt).
 * Passt er zu keinem, unterschreibt sie eben auf Papier. Erst ab drei Buchstaben, damit es beim Tippen nicht flackert.
 */
function AppHinweis({ d, name, inApp }: { d: Daten; name: string; inApp: boolean }) {
  if (!inApp || name.trim().length < 3) return null
  const konto = lehrpersonZuName(d, name)
  return konto ? (
    <p className="flex items-center gap-1.5 text-xs font-semibold text-gut-text">
      <CircleCheck className="size-3.5 shrink-0" aria-hidden="true" />
      {vollerName(konto)} bekommt das Blatt auch in der App.
    </p>
  ) : (
    <p className="text-xs text-muted-foreground">Nicht in der App gefunden. Dann unterschreibt die Lehrperson auf dem ausgedruckten Blatt.</p>
  )
}

/** Überschrift einer Frage im Formular: links ihre Nummer auf einer Kachel */
function FrageTitel({ nr, children }: { nr: number; children: React.ReactNode }) {
  return (
    <h3 className="flex items-start gap-3 font-heading text-h3">
      <span className="knete springt-auf flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-marke-hell text-base font-extrabold text-marke-tief tabular-nums">{nr}</span>
      <span className="self-center">{children}</span>
    </h3>
  )
}

function FeldFehler({ text, id }: { text?: string; id?: string }) {
  if (!text) return null
  return (
    <p id={id} className="text-small font-bold text-schlecht-text" role="alert">
      {text}
    </p>
  )
}

// ---------------------------------------------------------------------------
// Schritt 2 und 3: Blätter herunterladen, unterschreiben lassen, hochladen, senden
// ---------------------------------------------------------------------------

type PdfAdressen = { einzeln: Record<string, string>; alle: string | null }

/**
 * Die PDFs gleich beim Öffnen des Schritts erstellen: Dann sind „Herunterladen“ und „Öffnen“ gewöhnliche Links
 * (ein erst beim Klick erstelltes PDF würde vom Browser als Pop-up geblockt).
 */
function useBlattPdfs(b: Bewerbung, d: Daten): { adressen: PdfAdressen | null; fehler: boolean } {
  const person = personVon(d, b.personId)
  const name = vollerName(person)
  const klasse = person?.klasse
  const kontakt = d.plattform.kontakt
  const kontaktText = `${kontakt.name} (${kontakt.klasse}) über Teams`
  const [adressen, setAdressen] = useState<PdfAdressen | null>(null)
  const [fehler, setFehler] = useState(false)
  // Neu erstellen nur, wenn sich am Inhalt der Blätter etwas ändert (nicht bei jedem Hochladen)
  const schluessel = JSON.stringify(b.blaetter.map((x) => [x.id, x.lehrperson, x.faecher]))
  useEffect(() => {
    let weg = false
    const erzeugt: string[] = []
    const blaetter: Bestaetigungsblatt[] = JSON.parse(schluessel).map(([id, lehrperson, faecher]: [string, string, string[]]) => ({ id, lehrperson, faecher }))
    const angaben = {
      name,
      klasse,
      schule: appConfig.schoolName,
      schuljahr: appConfig.schuljahr,
      datum: datumZahlen(b.angelegtAm.slice(0, 10)),
      nummer: b.id.replace(/^bw-/, "").toUpperCase(),
      blaetter,
      link: `${window.location.origin}${process.env.NEXT_PUBLIC_BASIS ?? ""}/tutor-werden/`,
      kontakt: kontaktText,
    }
    const adresse = (bytes: Uint8Array) => {
      const a = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }))
      erzeugt.push(a)
      return a
    }
    ;(async () => {
      try {
        const einzeln: Record<string, string> = {}
        for (const blatt of blaetter) einzeln[blatt.id] = adresse(await blaetterPdf(angaben, blatt.id))
        const alle = blaetter.length > 1 ? adresse(await blaetterPdf(angaben)) : null
        if (!weg) setAdressen({ einzeln, alle })
      } catch {
        if (!weg) setFehler(true)
      }
    })()
    return () => {
      weg = true
      erzeugt.forEach((a) => URL.revokeObjectURL(a))
    }
  }, [schluessel, name, klasse, kontaktText, b.angelegtAm, b.id])
  return { adressen, fehler }
}

function BlaetterSchritt({ b, d, ich, gesperrt }: { b: Bewerbung; d: Daten; ich: string; gesperrt: boolean }) {
  const { adressen, fehler } = useBlattPdfs(b, d)
  const [aendern, setAendern] = useState(false)
  const [zurueckziehen, setZurueckziehen] = useState(false)
  const person = personVon(d, ich)
  const name = vollerName(person)
  const hochgeladen = b.blaetter.filter((x) => x.upload).length
  const alle = alleHochgeladen(b)
  const mehrere = b.blaetter.length > 1
  // Bekommt mindestens eine Lehrperson das Blatt auch in ihr Konto? Dann steht das gleich oben dabei.
  const inApp = d.plattform.unterschrift.inApp && b.blaetter.some((x) => !x.upload && lehrpersonZuName(d, x.lehrperson))

  return (
    <div className="grid grid-cols-1 gap-gross">
      <Panel
        title={mehrere ? `Schritt 2: Deine ${b.blaetter.length} Blätter` : "Schritt 2: Dein Blatt"}
        description={
          alle
            ? `${mehrere ? "Alle Blätter sind" : "Dein Blatt ist"} unterschrieben. Jetzt fehlt nur noch „Senden“.`
            : (mehrere
            ? "Für jede Lehrperson gibt es ein eigenes Blatt. Bitte ausdrucken, unterschreiben lassen und hier wieder hochladen."
            : "Bitte ausdrucken, von deiner Lehrperson unterschreiben lassen und hier wieder hochladen.") +
          (inApp ? " Oder einfacher: Deine Lehrperson unterschreibt gleich in der App." : "")
        }
        action={
          adressen?.alle ? (
            <Button asChild variant="outline">
              <a href={adressen.alle} download={blattDateiname(name)}>
                <Download />
                Alle in einem PDF
              </a>
            </Button>
          ) : null
        }
        contentClassName="grid grid-cols-1 gap-4"
      >
        {/* Die drei Schritte nur, solange noch ein Blatt fehlt */}
        {alle ? null : (
        <ol className="grid grid-cols-1 gap-2 text-small sm:grid-cols-3">
          {[
            { icon: Printer, text: "Blatt herunterladen und ausdrucken (zu Hause oder in der Schule)." },
            { icon: FileSignature, text: "Der Lehrperson geben. Sie kreuzt das Fach an und unterschreibt." },
            { icon: Upload, text: "Unterschriebenes Blatt fotografieren und hier hochladen." },
          ].map((s, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-tile bg-vertieft/70 p-3">
              <s.icon className="mt-0.5 size-5 shrink-0 text-marke" aria-hidden="true" />
              <span>
                <b>{i + 1}.</b> {s.text}
              </span>
            </li>
          ))}
        </ol>
        )}

        {fehler ? (
          <Hinweis art="achtung" titel="Das PDF ließ sich nicht erstellen">
            <p>Lade die Seite neu. Klappt es dann noch nicht, schreib {d.plattform.kontakt.name} in Teams.</p>
          </Hinweis>
        ) : null}

        <ul className="grid grid-cols-1 gap-3">
          {b.blaetter.map((blatt, i) => (
            <BlattKarte key={blatt.id} d={d} b={b} blatt={blatt} nr={i + 1} name={name} klasse={person?.klasse ?? ""} pdf={adressen?.einzeln[blatt.id]} gesperrt={gesperrt} />
          ))}
        </ul>
      </Panel>

      <Panel
        title="Schritt 3: Senden"
        description={alle ? "Alles da. Mit „Senden“ geht deine Anmeldung an die Schülervertretung." : `${hochgeladen} von ${b.blaetter.length} ${mehrere ? "Blättern" : "Blatt"} unterschrieben. Senden geht, sobald ${mehrere ? "alle Blätter" : "das Blatt"} da ${mehrere ? "sind" : "ist"}.`}
        contentClassName="grid grid-cols-1 gap-4"
      >
        {!personVon(d, b.personId)?.foto ? (
          <Hinweis art="achtung" titel="Dein Profilbild fehlt noch">
            <p>
              Wer Nachhilfe gibt, zeigt ein echtes Foto von sich, damit andere wissen, wen sie treffen. Die Schülervertretung sieht es sich bei der Freigabe an. Lade es unter{" "}
              <Link href="/profil">Profil &amp; Privatsphäre</Link> hoch, dann kannst du senden.
            </p>
          </Hinweis>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="xl"
            variant="cta"
            disabled={!alle || gesperrt || !personVon(d, b.personId)?.foto}
            onClick={() => {
              if (anmeldungSenden(b.id)) {
                jubeln(36)
                abheben()
                toast.success("Gesendet!", { description: "Die Schülervertretung sieht sich deine Anmeldung an. Du bekommst hier und bei der Glocke Bescheid." })
                gleiteZu(0)
              }
            }}
          >
            <Send />
            Senden
          </Button>
          <Button variant="outline" onClick={() => setAendern(true)}>
            <PencilLine />
            Angaben ändern
          </Button>
          <Button variant="destructive" onClick={() => setZurueckziehen(true)}>
            <Undo2 />
            Anmeldung zurückziehen
          </Button>
        </div>
        <Hinweis art="datenschutz">
          <p>
            Die unterschriebenen Blätter sehen nur die Personen, die deine Anmeldung prüfen (Schülervertretung, Verwaltung, {d.plattform.kontakt.name}), und die Lehrperson ihr eigenes Blatt. Sie werden nur dafür verwendet.
          </p>
        </Hinweis>
      </Panel>

      <Rueckfrage
        open={aendern}
        onOpenChange={setAendern}
        icon={PenLine}
        titel="Angaben ändern?"
        text={
          hochgeladen
            ? "Du kommst zurück zu deinen Angaben. Die Blätter werden dann neu erstellt, und was du schon hochgeladen hast, geht verloren."
            : "Du kommst zurück zu deinen Angaben. Die Blätter werden danach neu erstellt."
        }
        bestaetigen="Angaben ändern"
        onBestaetigen={() => anmeldungAendern(b.id)}
      />
      <Rueckfrage
        open={zurueckziehen}
        onOpenChange={setZurueckziehen}
        icon={Undo2}
        titel="Anmeldung zurückziehen?"
        text="Deine Anmeldung wird gelöscht, samt Blättern, Beschreibung und freien Zeiten. Du kannst dich später neu anmelden."
        bestaetigen="Zurückziehen"
        gefaehrlich
        onBestaetigen={() => {
          bewerbungZurueckziehen(b.id)
          toast.success("Anmeldung zurückgezogen", { description: "Deine Angaben wurden gelöscht." })
        }}
      />
    </div>
  )
}

function BlattKarte({ d, b, blatt, nr, name, klasse, pdf, gesperrt }: { d: Daten; b: Bewerbung; blatt: Bestaetigungsblatt; nr: number; name: string; klasse: string; pdf?: string; gesperrt: boolean }) {
  const eingabe = useRef<HTMLInputElement>(null)
  const [laedt, setLaedt] = useState(false)
  const titel = `Blatt ${nr}${blatt.lehrperson ? ` · ${blatt.lehrperson}` : ""}`
  const st = blattStand(blatt)
  // Die Lehrperson mit Konto: Sie bekommt das Blatt auch in die App (wenn der Plattform-Admin das erlaubt)
  const lehrer = lehrpersonZuName(d, blatt.lehrperson)
  const inApp = d.plattform.unterschrift.inApp && !!lehrer
  const unterschrieben = blatt.unterschrift ? vollerName(personVon(d, blatt.unterschrift.von)) : ""
  const nichtAngekreuzt = blatt.unterschrift ? blatt.faecher.filter((f) => !blatt.unterschrift!.faecher.includes(f)) : []
  const abgelehntVon = blatt.abgelehnt ? vollerName(personVon(d, blatt.abgelehnt.von)) : ""

  async function gewaehlt(e: React.ChangeEvent<HTMLInputElement>) {
    const datei = e.target.files?.[0]
    // Dieselbe Datei soll sich danach noch einmal wählen lassen
    e.target.value = ""
    if (!datei) return
    setLaedt(true)
    try {
      blattHochladen(b.id, blatt.id, await blattEinlesen(datei))
      if (speicherOk()) toast.success(`Blatt ${nr} hochgeladen`)
      else toast.warning(`Blatt ${nr} hochgeladen, aber der Speicher im Browser ist voll`, { description: "Im Prototyp bleibt es nur, solange dieser Tab offen ist. Sende deine Anmeldung gleich ab." })
    } catch (err) {
      toast.error("Das Hochladen hat nicht geklappt", { description: err instanceof UploadFehler ? err.message : "Versuch es bitte noch einmal." })
    } finally {
      setLaedt(false)
    }
  }

  return (
    <li className={cn("grid grid-cols-1 gap-4 rounded-tile p-4 ring-1 @container", st !== "app" && "sm:grid-cols-[1fr_auto]", blatt.upload ? "bg-gut/8 ring-gut/40" : st === "abgelehnt" ? "bg-schlecht/6 ring-schlecht/30" : "bg-card ring-linie")}>
      <div className="flex items-start gap-3.5">
        {blatt.upload ? (
          <BlattMiniatur upload={blatt.upload} titel={titel} />
        ) : (
          <span className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-tile border-2 border-dashed border-linie text-xs font-bold text-muted-foreground">
            <FileText className="size-7" aria-hidden="true" />
            Blatt {nr}
          </span>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-h3">{titel}</h3>
            {/* Am Handy ist die Spalte neben dem Blatt schmal: Dann bricht die Marke in die zweite Zeile um */}
            {st === "app" ? (
              <StatusBadge status="erledigt" label="In der App unterschrieben" className="h-auto min-h-6 max-w-full py-0.5 text-balance whitespace-normal" />
            ) : st === "papier" ? (
              <StatusBadge status="erledigt" label="Hochgeladen" />
            ) : st === "abgelehnt" ? (
              <StatusBadge status="abgelehnt" label="Nicht unterschrieben" />
            ) : (
              <StatusBadge status="offen" label="Unterschrift fehlt noch" className="h-auto min-h-6 max-w-full py-0.5 text-balance whitespace-normal" />
            )}
          </div>
          <FachTags faecher={blatt.faecher} />
          {st === "app" && blatt.unterschrift ? (
            <p className="text-small text-muted-foreground">
              {unterschrieben} hat am {datumZahlen(blatt.unterschrift.am.slice(0, 10))} in der App unterschrieben. Du musst dafür nichts hochladen.
              {nichtAngekreuzt.length ? ` Nicht angekreuzt: ${nichtAngekreuzt.join(", ")}.` : ""}
            </p>
          ) : st === "papier" && blatt.upload ? (
            <p className="text-xs break-all text-muted-foreground">{blatt.upload.name}</p>
          ) : st === "abgelehnt" && blatt.abgelehnt ? (
            <p className="text-small">
              <b>{abgelehntVon} hat nicht unterschrieben:</b> {blatt.abgelehnt.grund} Mit „Angaben ändern“ kannst du eine andere Lehrperson eintragen.
            </p>
          ) : inApp && lehrer ? (
            <p className="flex items-start gap-1.5 text-small text-muted-foreground">
              <Smartphone className="mt-0.5 size-4 shrink-0 text-marke" aria-hidden="true" />
              <span>Liegt auch bei {vollerName(lehrer)} in der App. Wird es dort unterschrieben, musst du nichts ausdrucken.</span>
            </p>
          ) : null}
        </div>
      </div>
      {st === "app" ? null : (
      <div className="grid grid-cols-1 content-start gap-2 @md:grid-cols-2 sm:w-56 sm:@md:grid-cols-1">
        {pdf ? (
          <>
            <Button asChild variant={blatt.upload ? "outline" : "default"}>
              <a href={pdf} download={blattDateiname(name, nr)}>
                <Download />
                PDF herunterladen
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={pdf} target="_blank" rel="noopener">
                <ExternalLink />
                Öffnen und drucken
              </a>
            </Button>
          </>
        ) : (
          <Button disabled variant="outline">
            <Hourglass />
            PDF wird erstellt …
          </Button>
        )}
        <input ref={eingabe} type="file" accept={UPLOAD_ARTEN} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={gewaehlt} />
        <Button variant={blatt.upload ? "outline" : "cta"} disabled={laedt || gesperrt} onClick={() => eingabe.current?.click()}>
          <Upload />
          {laedt ? "Wird hochgeladen …" : blatt.upload ? "Anderes Foto wählen" : "Unterschrieben hochladen"}
        </Button>
        {blatt.upload ? (
          <Button variant="ghost" onClick={() => blattUploadEntfernen(b.id, blatt.id)}>
            <Trash2 />
            Entfernen
          </Button>
        ) : (
          // Nur im Prototyp: ohne Drucker und Lehrperson ausprobieren, wie es weitergeht
          <button
            type="button"
            disabled={gesperrt}
            onClick={() => blattHochladen(b.id, blatt.id, { name: `beispiel-blatt-${nr}.svg`, art: "bild", daten: beispielBlattBild(name, klasse, blatt.faecher, blatt.lehrperson) })}
            className="justify-self-start rounded-[6px] text-xs font-bold text-muted-foreground underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring @md:col-span-2 sm:@md:col-span-1"
          >
            Nur im Prototyp: Beispiel-Blatt einsetzen
          </button>
        )}
      </div>
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------
// Schritt 4: gesendet, wartet auf die Freigabe (oder Rückfrage)
// ---------------------------------------------------------------------------

function WartetAufFreigabe({ b, d, ich, gesperrt }: { b: Bewerbung; d: Daten; ich: string; gesperrt: boolean }) {
  const [antwort, setAntwort] = useState("")
  const [zurueckziehen, setZurueckziehen] = useState(false)
  const rueckfrage = b.status === "rueckfrage"
  const kontakt = d.plattform.kontakt

  return (
    <Panel
      title={rueckfrage ? "Es gibt eine Rückfrage" : "Deine Anmeldung ist unterwegs"}
      description={
        rueckfrage ? "Antworte kurz, dann geht es mit deiner Anmeldung weiter." : "Die Schülervertretung sieht sie sich an. Du bekommst hier und bei der Glocke Bescheid, sobald es etwas Neues gibt."
      }
      action={<StatusBadge status={rueckfrage ? "rueckfrage" : "offen"} label={rueckfrage ? undefined : "Wird geprüft"} />}
      contentClassName="grid grid-cols-1 gap-5"
    >
      <p className="flex items-center gap-2 text-small text-muted-foreground">
        <Hourglass className="size-4 shrink-0" aria-hidden="true" />
        Gesendet {relativeZeit(b.eingereichtAm ?? b.angelegtAm, d.heute)}
      </p>

      {b.verlauf.length ? (
        <div className="grid grid-cols-1 gap-2">
          <h3 className="text-label text-muted-foreground uppercase">Rückfragen und Antworten</h3>
          <ul className="grid grid-cols-1 gap-2">
            {b.verlauf.map((v, i) => {
              const eigene = v.von === ich
              return (
                <li key={`${v.zeit}-${i}`} className={cn("grid max-w-[85%] grid-cols-1 gap-0.5 rounded-tile px-3.5 py-2.5", eigene ? "justify-self-end bg-marke-hell" : "justify-self-start bg-vertieft")}>
                  <p className="text-xs font-bold text-muted-foreground">
                    {eigene ? "Du" : vollerName(personVon(d, v.von))} · {relativeZeit(v.zeit, d.heute)}
                  </p>
                  <p className="break-words whitespace-pre-line">{v.text}</p>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {rueckfrage ? (
        <form
          className="grid grid-cols-1 gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!antwort.trim() || gesperrt) return
            bewerbungNachricht(b.id, ich, antwort)
            setAntwort("")
            toast.success("Antwort gesendet", { description: "Die Schülervertretung bekommt Bescheid." })
          }}
        >
          <Feld label="Deine Antwort" hinweis={privatHinweis}>
            {(id) => <Textarea id={id} value={antwort} onChange={(e) => setAntwort(e.target.value)} maxLength={TEXT_MAX} rows={3} placeholder="Schreib kurz, was die Schülervertretung wissen möchte." disabled={gesperrt} />}
          </Feld>
          <Button type="submit" className="justify-self-start" disabled={!antwort.trim() || gesperrt}>
            <Send />
            Antwort senden
          </Button>
        </form>
      ) : null}

      <Eingereicht b={b} />

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="destructive" onClick={() => setZurueckziehen(true)}>
          <Undo2 />
          Anmeldung zurückziehen
        </Button>
        <TeamsKnopf email={kontakt.email} name={kontakt.name} text="Hallo, ich habe eine Frage zu meiner Tutor-Anmeldung." variant="outline" label={`Frage? ${kontakt.name.split(" ")[0]} in Teams schreiben`} />
      </div>

      <Rueckfrage
        open={zurueckziehen}
        onOpenChange={setZurueckziehen}
        icon={Undo2}
        titel="Anmeldung zurückziehen?"
        text="Deine Anmeldung wird gelöscht, samt Blättern, Beschreibung und freien Zeiten. Du kannst dich später neu anmelden."
        bestaetigen="Zurückziehen"
        gefaehrlich
        onBestaetigen={() => {
          bewerbungZurueckziehen(b.id)
          toast.success("Anmeldung zurückgezogen", { description: "Deine Angaben wurden gelöscht." })
        }}
      />
    </Panel>
  )
}

/** Was eingereicht wurde: Fächer, Blätter, Text, Zeiten */
function Eingereicht({ b }: { b: Bewerbung }) {
  return (
    <div className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/60 p-4">
      <h3 className="font-bold">Das hast du gesendet</h3>
      <dl className="grid grid-cols-1 gap-3 text-small sm:grid-cols-[8rem_1fr] sm:gap-x-4">
        <dt className="text-label text-muted-foreground uppercase sm:pt-1">Fächer</dt>
        <dd>
          <FachTags faecher={b.faecher} />
        </dd>
        <dt className="text-label text-muted-foreground uppercase sm:pt-1">Blätter</dt>
        <dd>
          <ul className="flex flex-wrap gap-3">
            {b.blaetter.map((blatt, i) => (
              <li key={blatt.id} className="flex items-center gap-2.5">
                {blatt.upload ? <BlattMiniatur upload={blatt.upload} titel={`Blatt ${i + 1} · ${blatt.lehrperson}`} className="size-14" /> : null}
                <span className="grid grid-cols-1 leading-tight">
                  <span className="font-bold">{blatt.lehrperson || "ohne Namen"}</span>
                  <span className="text-xs text-muted-foreground">{blatt.faecher.join(", ")}</span>
                </span>
              </li>
            ))}
          </ul>
        </dd>
        <dt className="text-label text-muted-foreground uppercase">Sprachen</dt>
        <dd>{b.sprachen.join(", ")}</dd>
        <dt className="text-label text-muted-foreground uppercase">Über dich</dt>
        <dd className="break-words whitespace-pre-line">{b.beschreibung}</dd>
        <dt className="text-label text-muted-foreground uppercase">Freie Zeiten</dt>
        <dd>
          <ul className="grid grid-cols-1 gap-0.5 tabular-nums">
            {b.freieZeiten.map((z, i) => (
              <li key={`${z.tag}-${z.von}-${i}`}>
                {wochentagLang[z.tag]}, {zeitspanne(z.von, z.bis)}
              </li>
            ))}
          </ul>
        </dd>
      </dl>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Abgelehnt
// ---------------------------------------------------------------------------

function Abgelehnt({ b, d, onNeu }: { b: Bewerbung; d: Daten; onNeu: () => void }) {
  return (
    <Panel
      title="Diesmal hat es nicht geklappt"
      description="Deine Anmeldung wurde nicht angenommen. Lies dir die Begründung durch. Du kannst dich jederzeit wieder anmelden."
      action={<StatusBadge status="abgelehnt" />}
      contentClassName="grid grid-cols-1 gap-5"
    >
      <p className="flex items-center gap-2 text-small text-muted-foreground">
        <Hourglass className="size-4 shrink-0" aria-hidden="true" />
        Gesendet {relativeZeit(b.eingereichtAm ?? b.angelegtAm, d.heute)}
        {b.entschiedenAm ? ` · entschieden ${relativeZeit(b.entschiedenAm, d.heute)}` : ""}
      </p>
      <div className="grid grid-cols-1 gap-1 rounded-tile bg-vertieft p-4">
        <h3 className="text-label text-muted-foreground uppercase">Begründung</h3>
        <p className="break-words whitespace-pre-line">{b.begruendung?.trim() || "Es wurde keine Begründung angegeben. Frag gern bei der Schülervertretung nach."}</p>
      </div>
      <Button onClick={onNeu} className="justify-self-start">
        <GraduationCap />
        Verstanden, neu anmelden
        <ArrowRight />
      </Button>
    </Panel>
  )
}
