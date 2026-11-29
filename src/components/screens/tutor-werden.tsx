"use client"

// Tutor werden: Erklärung in drei Punkten und die Bewerbung. Wer schon eine Bewerbung hat, sieht
// stattdessen, wie es um sie steht (wird geprüft, Rückfrage, abgelehnt). Wer schon Nachhilfe gibt,
// bekommt den Weg zum Profil.
//
// Datenschutz: Das öffentliche Tutor-Profil ist freiwillig. Die Zustimmung dazu ist ein eigenes,
// nicht vorangekreuztes Häkchen, und die Bewerbung lässt sich jederzeit zurückziehen.

import { useId, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Award, CalendarClock, Clock, HandHeart, Hourglass, Plus, Send, Trash2, Undo2, UserRoundCog } from "lucide-react"
import { toast } from "sonner"

import { ChipAuswahl, Feld, Hinweis, Rueckfrage } from "@/components/bausteine"
import { FachTags, Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { elternOkOffen, personVon, vollerName } from "@/lib/abfragen"
import { bewerbungEinreichen, bewerbungNachricht, bewerbungZurueckziehen } from "@/lib/aktionen"
import { wochentagLang } from "@/lib/data"
import { relativeZeit, tageZwischen, zeitspanne, type Uhrzeit } from "@/lib/dates"
import type { Bewerbung, Daten, FreieZeit, Wochentag } from "@/lib/modell"
import { deutsch } from "@/lib/suche"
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

const punkte = [
  { icon: HandHeart, farbe: "bg-rosa text-[#a3304f]", titel: "Du hilfst anderen weiter", text: "Du erklärst Jüngeren den Stoff, den du selbst schon kannst. Dabei lernst du ihn noch einmal richtig gut." },
  { icon: Clock, farbe: "bg-himmel text-[#1f5d99]", titel: "Du bestimmst die Zeiten", text: "Du trägst ein, wann du frei bist. Jede Anfrage kannst du annehmen, verschieben oder ablehnen." },
  { icon: Award, farbe: "bg-butter text-[#7a5a00]", titel: "Du bekommst ein Zertifikat", text: "Deine Stunden werden gezählt. Am Ende des Schuljahres bestätigt dir die Schule dein Engagement." },
]

export function TutorWerdenScreen() {
  const { ich, istTutor, daten: d } = useAnsicht()
  // Nach einer Ablehnung: erst lesen, dann auf Wunsch neu bewerben
  const [neuBewerben, setNeuBewerben] = useState(false)
  // Die neueste Bewerbung. Zeitstempel sind minutengenau: Bei Gleichstand gilt die zuletzt angelegte
  // (sonst stünde nach „neu bewerben“ in derselben Minute wieder die alte Ablehnung da).
  const letzte = d.bewerbungen.filter((b) => b.personId === ich).sort((a, b) => a.eingereichtAm.localeCompare(b.eingereichtAm)).at(-1)
  const gesperrt = elternOkOffen(d, ich)

  // „Du bist dabei!“ nur in den ersten Tagen nach der Freigabe, danach die ruhige Fassung
  const frisch = letzte?.status === "freigegeben" && !!letzte.entschiedenAm && tageZwischen(letzte.entschiedenAm.slice(0, 10), d.heute) <= 7
  if (istTutor) return <SchonTutor ich={ich} frisch={frisch} />

  const formular = !letzte || letzte.status === "freigegeben" || (letzte.status === "abgelehnt" && neuBewerben)

  return (
    <div className="grid grid-cols-1 gap-gross">
      <section aria-labelledby="tutor-werden-punkte" className="@container grid grid-cols-1 gap-4">
        <h2 id="tutor-werden-punkte" className="font-heading text-h2">
          Was du als Tutorin oder Tutor machst
        </h2>
        {/* Drei Spalten erst, wenn neben der Seitenleiste wirklich Platz dafür ist */}
        <ul className="grid grid-cols-1 gap-klein @2xl:grid-cols-3">
          {punkte.map((p) => (
            <li key={p.titel} className="flex gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 @2xl:flex-col @2xl:gap-3">
              {/* Die Pastelltöne haben eine dunkle Fassung: Im dunklen Design bleibt die Farbe, nur das Symbol wird hell */}
              <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-tile dark:text-foreground", p.farbe)}>
                <p.icon className="size-6" aria-hidden="true" />
              </span>
              <div className="grid grid-cols-1 gap-1">
                <h3 className="font-heading text-h3">{p.titel}</h3>
                <p className="text-small text-muted-foreground">{p.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {formular ? (
        <BewerbungsFormular
          d={d}
          ich={ich}
          gesperrt={gesperrt}
          vorlage={letzte?.status === "abgelehnt" ? letzte : undefined}
          onFertig={() => setNeuBewerben(false)}
          onAbbrechen={letzte?.status === "abgelehnt" ? () => setNeuBewerben(false) : undefined}
        />
      ) : (
        <BewerbungStatus key={letzte.id} b={letzte} d={d} ich={ich} gesperrt={gesperrt} onNeu={() => setNeuBewerben(true)} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Schon Tutorin oder Tutor
// ---------------------------------------------------------------------------

function SchonTutor({ ich, frisch }: { ich: string; frisch: boolean }) {
  return (
    <section className="flex flex-col items-center gap-5 rounded-card bg-card p-6 text-center shadow-weich ring-1 ring-linie/70 sm:flex-row sm:gap-6 sm:p-8 sm:text-left">
      <PersonAvatar id={ich} size="2xl" lebendig />
      <div className="grid grid-cols-1 gap-3">
        <div className="grid grid-cols-1 gap-1.5">
          {frisch ? <StatusBadge status="bestaetigt" label="Bewerbung freigegeben" className="justify-self-center sm:justify-self-start" /> : null}
          <h2 className="font-heading text-h2">{frisch ? "Du bist dabei!" : "Du gibst schon Nachhilfe"}</h2>
          <p className="max-w-xl text-muted-foreground">
            {frisch
              ? "Dein Tutor-Profil ist jetzt in der Suche sichtbar und buchbar. Im Profil kannst du Fächer, Beschreibung und freie Zeiten jederzeit ändern."
              : "Eine Bewerbung brauchst du nicht mehr. Fächer, Beschreibung und freie Zeiten änderst du in deinem Profil. Dort kannst du auch eine Pause machen."}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button asChild>
            <Link href="/profil">
              <UserRoundCog />
              Tutor-Profil bearbeiten
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sessions">
              <CalendarClock />
              Meine Sessions
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Stand der Bewerbung
// ---------------------------------------------------------------------------

function BewerbungStatus({ b, d, ich, gesperrt, onNeu }: { b: Bewerbung; d: Daten; ich: string; gesperrt: boolean; onNeu: () => void }) {
  const [antwort, setAntwort] = useState("")
  const [zurueckziehen, setZurueckziehen] = useState(false)
  const abgelehnt = b.status === "abgelehnt"
  const rueckfrage = b.status === "rueckfrage"

  const kopf = abgelehnt
    ? { titel: "Diesmal hat es nicht geklappt", text: "Die Verwaltung hat deine Bewerbung nicht angenommen. Lies dir die Begründung durch. Du kannst dich jederzeit wieder bewerben." }
    : rueckfrage
      ? { titel: "Die Verwaltung hat eine Rückfrage", text: "Antworte kurz, dann geht es mit deiner Bewerbung weiter." }
      : { titel: "Deine Bewerbung ist unterwegs", text: "Die Verwaltung sieht sie sich an. Du bekommst hier und bei der Glocke Bescheid, sobald es etwas Neues gibt." }

  return (
    <Panel
      title={kopf.titel}
      description={kopf.text}
      action={<StatusBadge status={abgelehnt ? "abgelehnt" : rueckfrage ? "rueckfrage" : "offen"} label={abgelehnt || rueckfrage ? undefined : "Wird geprüft"} />}
      contentClassName="grid grid-cols-1 gap-5"
    >
      <p className="flex items-center gap-2 text-small text-muted-foreground">
        <Hourglass className="size-4 shrink-0" aria-hidden="true" />
        Eingereicht {relativeZeit(b.eingereichtAm, d.heute)}
        {b.entschiedenAm ? ` · entschieden ${relativeZeit(b.entschiedenAm, d.heute)}` : ""}
      </p>

      {abgelehnt ? (
        <div className="grid grid-cols-1 gap-1 rounded-tile bg-vertieft p-4">
          <h3 className="text-label text-muted-foreground uppercase">Begründung der Verwaltung</h3>
          <p className="break-words whitespace-pre-line">{b.begruendung?.trim() || "Es wurde keine Begründung angegeben. Frag gern im Sekretariat nach."}</p>
        </div>
      ) : null}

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
            toast.success("Antwort gesendet", { description: "Die Verwaltung bekommt Bescheid." })
          }}
        >
          <Feld label="Deine Antwort" hinweis={privatHinweis}>
            {(id) => <Textarea id={id} value={antwort} onChange={(e) => setAntwort(e.target.value)} maxLength={TEXT_MAX} rows={3} placeholder="Schreib kurz, was die Verwaltung wissen möchte." disabled={gesperrt} />}
          </Feld>
          <Button type="submit" className="justify-self-start" disabled={!antwort.trim() || gesperrt}>
            <Send />
            Antwort senden
          </Button>
        </form>
      ) : null}

      <div className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/60 p-4">
        <h3 className="font-bold">Das hast du eingereicht</h3>
        <dl className="grid grid-cols-1 gap-3 text-small sm:grid-cols-[8rem_1fr] sm:gap-x-4">
          <dt className="text-label text-muted-foreground uppercase sm:pt-1">Fächer</dt>
          <dd>
            <FachTags faecher={b.faecher} />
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

      <div className="flex flex-wrap gap-2">
        {abgelehnt ? (
          <Button onClick={onNeu}>
            <HandHeart />
            Verstanden, neu bewerben
          </Button>
        ) : (
          <Button variant="destructive" onClick={() => setZurueckziehen(true)}>
            <Undo2 />
            Bewerbung zurückziehen
          </Button>
        )}
      </div>

      <Rueckfrage
        open={zurueckziehen}
        onOpenChange={setZurueckziehen}
        titel="Bewerbung zurückziehen?"
        text="Deine Bewerbung wird gelöscht, samt Beschreibung und freien Zeiten. Du kannst dich später neu bewerben."
        bestaetigen="Zurückziehen"
        gefaehrlich
        onBestaetigen={() => {
          bewerbungZurueckziehen(b.id)
          toast.success("Bewerbung zurückgezogen", { description: "Deine Angaben wurden gelöscht." })
        }}
      />
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Bewerbung schreiben
// ---------------------------------------------------------------------------

type ZeitZeile = FreieZeit & { nr: number }

const auswahlKlasse =
  "h-10 w-full min-w-0 rounded-lg border-2 border-input bg-card px-2 text-base font-medium outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-body dark:[color-scheme:dark]"

function BewerbungsFormular({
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
  /** Frühere, abgelehnte Bewerbung: Ihre Angaben stehen schon drin und lassen sich verbessern */
  vorlage?: Bewerbung
  onFertig: () => void
  onAbbrechen?: () => void
}) {
  const id = useId()
  // Nach deutschem Alphabet (Ä bei A …), damit auch neu angelegte Fächer wie „Ökologie“ dort stehen, wo man sie sucht
  const alleFaecher = [...d.einstellungen.faecher].sort(deutsch.compare)
  const naechsteNr = useRef(vorlage ? vorlage.freieZeiten.length : 1)
  const [faecher, setFaecher] = useState<string[]>(() => (vorlage?.faecher ?? []).filter((f) => alleFaecher.includes(f)))
  const [sprachen, setSprachen] = useState<string[]>(vorlage?.sprachen ?? ["Deutsch"])
  const [beschreibung, setBeschreibung] = useState(vorlage?.beschreibung ?? "")
  const [zeiten, setZeiten] = useState<ZeitZeile[]>(() => (vorlage ? vorlage.freieZeiten.map((z, i) => ({ ...z, nr: i })) : [{ nr: 0, tag: "Mo", von: "14:00", bis: "15:00" }]))
  const [einverstanden, setEinverstanden] = useState(false)
  const [versucht, setVersucht] = useState(false)
  const [zuViele, setZuViele] = useState(false)

  const laenge = beschreibung.trim().length
  const ueberschneidung = zeiten.some((a) => zeiten.some((b) => a.nr !== b.nr && a.tag === b.tag && a.von < b.bis && b.von < a.bis))
  const fehler = {
    faecher: faecher.length === 0 ? "Wähl mindestens ein Fach." : undefined,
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
      requestAnimationFrame(() => form.querySelector('[role="alert"]')?.scrollIntoView({ block: "center" }))
      return
    }
    if (gesperrt) return
    bewerbungEinreichen(ich, {
      faecher: alleFaecher.filter((f) => faecher.includes(f)),
      sprachen: sprachenListe.filter((s) => sprachen.includes(s)),
      beschreibung,
      freieZeiten: [...zeiten].sort((a, b) => wochentage.indexOf(a.tag) - wochentage.indexOf(b.tag) || a.von.localeCompare(b.von)).map(({ tag, von, bis }) => ({ tag, von, bis })),
    })
    toast.success("Bewerbung abgeschickt", { description: "Die Verwaltung sieht sie sich an und meldet sich bei dir." })
    onFertig()
  }

  return (
    <Panel
      title={vorlage ? "Neue Bewerbung" : "Deine Bewerbung"}
      description="Dauert etwa zwei Minuten. Die Verwaltung liest sie und gibt dich frei oder fragt kurz nach. Erst danach erscheint dein Profil in der Suche."
    >
      <form onSubmit={absenden} noValidate className="grid grid-cols-1 gap-6">
        {gesperrt ? (
          <Hinweis art="achtung" titel="Wir brauchen noch das Okay deiner Eltern">
            <p>Du kannst dir alles ansehen. Bewerben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
          </Hinweis>
        ) : null}

        {/* Fächer */}
        <div className="grid grid-cols-1 gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="font-heading text-h3">In welchen Fächern hilfst du?</h3>
            <p className="text-small text-muted-foreground tabular-nums" aria-live="polite">
              {faecher.length} von {MAX_FAECHER} gewählt
            </p>
          </div>
          <ChipAuswahl
            label="Fächer (1 bis 4)"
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

        {/* Sprachen */}
        <div className="grid grid-cols-1 gap-2">
          <h3 className="font-heading text-h3">In welchen Sprachen kannst du erklären?</h3>
          <ChipAuswahl label="Sprachen" werte={sprachenListe} gewaehlt={sprachen} onChange={setSprachen} />
          <FeldFehler text={zeige("sprachen")} />
        </div>

        {/* Beschreibung */}
        <div className="grid grid-cols-1 gap-2">
          <h3 className="font-heading text-h3">Stell dich kurz vor</h3>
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
          <h3 className="font-heading text-h3">Wann hast du Zeit?</h3>
          <p className="text-small text-muted-foreground">Trag ein, wann du in einer normalen Schulwoche Nachhilfe geben kannst. Das lässt sich später jederzeit ändern.</p>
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
                      <select
                        aria-label="Wochentag"
                        value={z.tag}
                        onChange={(e) => setZeit(z.nr, { tag: e.target.value as Wochentag })}
                        className={cn(auswahlKlasse, "flex-1 basis-[calc(100%-3rem)] sm:flex-none sm:basis-40")}
                      >
                        {wochentage.map((t) => (
                          <option key={t} value={t}>
                            {wochentagLang[t]}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="sm:order-last sm:ml-auto"
                        aria-label={`Freie Zeit ${i + 1} entfernen`}
                        onClick={() => setZeiten((alt) => alt.filter((x) => x.nr !== z.nr))}
                      >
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
                        <select
                          aria-label="Bis"
                          value={z.bis}
                          aria-invalid={falsch}
                          onChange={(e) => setZeit(z.nr, { bis: e.target.value })}
                          className={cn(auswahlKlasse, "text-foreground tabular-nums sm:w-28 sm:flex-none")}
                        >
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
              Als Tutorin oder Tutor erscheinst du in der Suche deiner Schule, sonst nirgends: mit Vor- und Nachnamen, Klasse, Fächern, Sprachen, deinem Text von oben und
              deinen freien Zeiten. Deine gegebenen Stunden zeigst du nur, wenn du das im Profil einschaltest. Die Tutor-Rolle kannst du jederzeit pausieren oder zurückgeben.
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
              className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)"
            />
            {/* Tutorinnen und Tutoren stehen mit vollem Namen in der Suche (siehe nameFuer): Die Zustimmung nennt deshalb den Namen, nicht nur den Vornamen */}
            <span className="font-bold">Mein Name, meine Klasse und meine Fächer sind dann für alle an der Schule sichtbar.</span>
          </label>
          <FeldFehler id={`${id}-zustimmung`} text={zeige("einverstanden")} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={gesperrt}>
            <Send />
            Bewerbung abschicken
          </Button>
          {onAbbrechen ? (
            <Button type="button" size="lg" variant="outline" onClick={onAbbrechen}>
              Abbrechen
            </Button>
          ) : null}
          {versucht && !gueltig ? (
            <p className="text-small font-bold text-schlecht-text" role="alert">
              Da fehlt noch etwas. Schau dir die rot markierten Stellen an.
            </p>
          ) : null}
        </div>
      </form>
    </Panel>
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
