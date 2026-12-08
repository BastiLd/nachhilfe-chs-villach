"use client"

// Übersicht der Förderkurse: für Lehrpersonen die eigenen Kurse, für die Verwaltung alle Kurse der Schule.
// Je Kurs eine aufklappbare Karte mit Terminen (einzeln absagen), Angemeldeten, Warteliste, Angaben
// (Plätze, Raum, Beschreibung ändern), „Nachricht an alle“ und „Kurs absagen“.
// Lehrpersonen und Verwaltung sehen volle Namen: Sie brauchen die Liste, um den Kurs zu halten.

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  BookOpen,
  CalendarClock,
  CalendarX,
  Check,
  ChevronDown,
  CirclePlus,
  ListOrdered,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Pencil,
  Send,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage, SchalterZeile, Segmente } from "@/components/bausteine"
import { FachTag, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Belegung, Einklappen, useFrage, wartelisteVon } from "@/components/screens/kurse"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { elternOkOffen, klasseFuer, kursBelegung, kursSichtbarTag, naechsterKursTermin, personVon, vollerName } from "@/lib/abfragen"
import { kursAbsagen, kursAendern, kursNachruecken, kursTerminAbsagen, nachrichtSenden, unterhaltungMit } from "@/lib/aktionen"
import { fachFarbKlasse, fachFarbe } from "@/lib/data-design"
import { datumKurz, relativerTag, zeitspanne, type ISODatum } from "@/lib/dates"
import type { Daten, Kurs, KursTermin } from "@/lib/modell"
import { cn } from "@/lib/utils"

type Variante = "lehrperson" | "admin"
/** Wo ein Kurs steht: Es kommen noch Termine, alle Termine sind vorbei, oder er wurde abgesagt */
type Lage = "laufend" | "beendet" | "abgesagt"

function lageVon(k: Kurs, heute: ISODatum): Lage {
  if (k.status === "abgesagt") return "abgesagt"
  return k.termine.some((t) => t.datum >= heute) ? "laufend" : "beendet"
}

const rhythmusText: Record<Kurs["rhythmus"], string> = { einmalig: "Einmalig", mehrere: "Mehrere Termine", woechentlich: "Wöchentlich" }

const personen = (n: number) => (n === 1 ? "1 Person" : `${n} Personen`)

// ---------------------------------------------------------------------------
// Kleine Kennzahl (wie die großen Kacheln leicht dreidimensional, aber niedriger)
// ---------------------------------------------------------------------------

function Kennzahl({ label, wert, hinweis, icon: Icon, farbe, className }: { label: string; wert: React.ReactNode; hinweis?: React.ReactNode; icon: LucideIcon; farbe: string; className?: string }) {
  return (
    <li className={cn("flex items-center gap-3 rounded-tile bg-card p-4 shadow-[0_4px_0_var(--ds-linie),0_12px_24px_rgb(34_48_63/0.05)] ring-1 ring-linie", className)}>
      {/* Symbol nur, wenn die Kachel breit genug ist: Bei drei Kacheln neben der Seitenleiste (lg) bliebe sonst kaum Platz für den Text */}
      <span className={cn("hidden size-11 shrink-0 items-center justify-center rounded-[12px] sm:flex lg:hidden xl:flex dark:text-foreground", farbe)}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <p className="text-label text-muted-foreground uppercase">{label}</p>
        <p className="font-heading text-[1.625rem] leading-8 font-extrabold tracking-tight tabular-nums">{wert}</p>
        {/* Bis zu zwei Zeilen: Beim nächsten Termin steht dort der ganze Kurstitel */}
        {hinweis ? <p className="line-clamp-2 text-xs text-pretty text-muted-foreground">{hinweis}</p> : null}
      </div>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Eine Person in der Liste
// ---------------------------------------------------------------------------

function Teilnehmer({ d, id, ich, platz, nachrichtenPfad, hinweis }: { d: Daten; id: string; ich: string; platz?: number; nachrichtenPfad?: string; hinweis?: string }) {
  const person = personVon(d, id)
  const name = vollerName(person)
  const klasse = klasseFuer(d, id, ich)
  return (
    <li className="flex items-center gap-3 rounded-tile bg-vertieft/60 py-1.5 pr-1.5 pl-2">
      {platz ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-card text-small font-bold tabular-nums">
          <span className="sr-only">Platz </span>
          {platz}
        </span>
      ) : null}
      <PersonAvatar id={id} size="sm" />
      <span className="grid min-w-0 flex-1 grid-cols-1">
        {/* Namen brechen um statt abgeschnitten zu werden: Die Lehrperson braucht den ganzen Namen */}
        <span className="leading-tight font-bold break-words">{name}</span>
        {klasse ? <span className="text-xs text-muted-foreground">{klasse}</span> : null}
        {hinweis ? <span className="text-xs font-bold text-achtung-text">{hinweis}</span> : null}
      </span>
      {nachrichtenPfad ? (
        <Button asChild variant="ghost" size="icon">
          <Link href={`${nachrichtenPfad}?mit=${encodeURIComponent(id)}`} aria-label={`Nachricht an ${name}`}>
            <MessageCircle />
          </Link>
        </Button>
      ) : (
        // Gleiche Höhe wie mit Knopf, damit die Liste ruhig bleibt
        <span className="h-10" aria-hidden="true" />
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------
// Ein Kurs als aufklappbare Karte
// ---------------------------------------------------------------------------

function KursEintrag({ kurs, lage, variante, offen, onToggle }: { kurs: Kurs; lage: Lage; variante: Variante; offen: boolean; onToggle: () => void }) {
  const { ich, daten: d } = useAnsicht()
  const [bearbeiten, setBearbeiten] = useState<{ plaetze: string; raum: string; beschreibung: string } | null>(null)
  const [nachricht, setNachricht] = useState({ offen: false, text: "", mitWarteliste: false })
  const [absagenOffen, setAbsagenOffen] = useState(false)
  const terminFrage = useFrage<KursTermin>()

  const aktiv = lage === "laufend"
  const chatAn = d.einstellungen.module.chat
  const nachrichtenPfad = chatAn ? (variante === "admin" ? "/admin/nachrichten" : "/lehrer/nachrichten") : undefined
  const nachName = (id: string) => {
    const p = personVon(d, id)
    return `${p?.nachname ?? ""} ${p?.vorname ?? ""}`
  }
  const angemeldete = d.anmeldungen.filter((a) => a.kursId === kurs.id && a.status === "angemeldet").sort((a, b) => nachName(a.schuelerId).localeCompare(nachName(b.schuelerId), "de"))
  const warteliste = wartelisteVon(d, kurs.id)
  // Wem noch die Zustimmung der Eltern fehlt, der behält den Platz auf der Warteliste, rückt aber nicht nach
  const ohneOkay = (id: string) => elternOkOffen(d, id)
  const koennenNachruecken = warteliste.filter((a) => !ohneOkay(a.schuelerId)).length
  const frei = Math.max(0, kurs.plaetze - angemeldete.length)
  const naechster = naechsterKursTermin(kurs, d.heute)
  const lehrperson = vollerName(personVon(d, kurs.lehrpersonId))
  const offeneTermine = kurs.termine.filter((t) => t.datum >= d.heute && !t.abgesagt).length
  // Die Schule zeigt Kurse erst einige Tage vor dem ersten Termin: bis dahin sehen ihn Schülerinnen und Schüler noch nicht
  const zeigenAb = kursSichtbarTag(kurs, d.einstellungen.regeln.kurseSichtbarTage)
  const nochVersteckt = aktiv && !!zeigenAb && zeigenAb > d.heute

  // Wer die Nachricht bekommt: die Angemeldeten, auf Wunsch auch die Warteliste (wartet nur jemand, dann diese Personen)
  const empfaenger = [...angemeldete, ...(nachricht.mitWarteliste || !angemeldete.length ? warteliste : [])].map((a) => a.schuelerId)

  function nachrichtSchliessen() {
    setNachricht({ offen: false, text: "", mitWarteliste: false })
  }

  function nachrichtAnAlle() {
    const text = `Zu „${kurs.titel}“: ${nachricht.text.trim()}`
    let gesendet = 0
    for (const id of empfaenger) {
      const unterhaltung = unterhaltungMit(ich, id)
      // Gesperrte Unterhaltungen bleiben gesperrt
      if (d.unterhaltungen.find((u) => u.id === unterhaltung)?.blockiertVon) continue
      nachrichtSenden(unterhaltung, ich, text)
      gesendet++
    }
    const offenGeblieben = empfaenger.length - gesendet
    toast.success(`Nachricht an ${personen(gesendet)} gesendet`, {
      description: offenGeblieben ? `Bei ${personen(offenGeblieben)} ging es nicht: Die Unterhaltung ist gesperrt.` : "Jede Person bekommt sie einzeln. Antworten landen bei deinen Nachrichten.",
    })
    nachrichtSchliessen()
  }

  /** Freie Plätze an die Warteliste geben, in der Reihenfolge der Anmeldung */
  function nachruecken() {
    // Die Aktion gibt freie Plätze in der Reihenfolge der Warteliste weiter und benachrichtigt jede Person.
    // Wem noch die Zustimmung der Eltern fehlt, bleibt auf der Warteliste.
    const dran = kursNachruecken(kurs.id)
    if (!dran.length) {
      toast.info("Gerade kann niemand nachrücken", { description: variante === "admin" ? "Bei den Wartenden fehlt noch die Zustimmung der Eltern." : "Die Verwaltung kümmert sich darum." })
      return
    }
    toast.success(dran.length === 1 ? `${vollerName(personVon(d, dran[0]))} ist jetzt dabei` : `${dran.length} Personen sind nachgerückt`, {
      description: dran.length === 1 ? "Die Benachrichtigung dazu ist schon unterwegs." : "Alle haben dazu eine Benachrichtigung bekommen.",
    })
  }

  // --- Angaben bearbeiten ---
  const minPlaetze = Math.max(2, angemeldete.length)
  const neuePlaetze = bearbeiten && /^\d{1,2}$/.test(bearbeiten.plaetze.trim()) ? Number(bearbeiten.plaetze) : NaN
  const plaetzeFehler = bearbeiten && !(neuePlaetze >= minPlaetze && neuePlaetze <= 30)
    ? angemeldete.length > 2
      ? `Bitte eine Zahl von ${minPlaetze} bis 30. Weniger geht nicht, weil schon ${angemeldete.length} angemeldet sind.`
      : "Bitte eine Zahl von 2 bis 30."
    : undefined
  const raumFehler = bearbeiten && !bearbeiten.raum.trim() ? "Bitte den Raum angeben." : undefined

  function speichern(ev: React.FormEvent) {
    ev.preventDefault()
    if (!bearbeiten || plaetzeFehler || raumFehler) return
    const raum = bearbeiten.raum.trim()
    const raumNeu = raum !== kurs.raum
    kursAendern(kurs.id, { plaetze: neuePlaetze, raum, beschreibung: bearbeiten.beschreibung.trim() }, ich)
    setBearbeiten(null)
    const mehrPlatz = neuePlaetze > angemeldete.length && koennenNachruecken > 0
    toast.success("Änderungen gespeichert", {
      description: raumNeu
        ? angemeldete.length
          ? `Der neue Raum steht auf der Kurskarte. ${angemeldete.length === 1 ? "Die angemeldete Person weiß" : `Alle ${angemeldete.length} Angemeldeten wissen`} schon Bescheid.`
          : "Der neue Raum steht ab sofort auf der Kurskarte."
        : mehrPlatz
          ? "Es wartet noch jemand: Mit „Nachrücken lassen“ gibst du freie Plätze weiter."
          : undefined,
      // Den neuen Raum meldet die App schon selbst. Der Knopf ist nur noch für das, was sie nicht weiß
      // (warum, ab wann, was mitzubringen ist): Er öffnet „Nachricht an alle“ mit leerem Text.
      action: raumNeu && chatAn && angemeldete.length ? { label: "Allen schreiben", onClick: () => setNachricht({ offen: true, text: "", mitWarteliste: false }) } : undefined,
    })
  }

  const termin = terminFrage.ziel

  return (
    <div className="overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
      <h3>
        <button
          type="button"
          aria-expanded={offen}
          onClick={onToggle}
          className="flex w-full items-center gap-4 rounded-card p-4 text-left outline-none transition-colors hover:bg-vertieft/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:p-5"
        >
          <span className={cn("hidden size-12 shrink-0 items-center justify-center rounded-tile text-tinte sm:flex", fachFarbKlasse[fachFarbe(kurs.fach)])} aria-hidden="true">
            <BookOpen className="size-5" />
          </span>
          <span className="grid min-w-0 flex-1 grid-cols-1 gap-1.5">
            <span className="flex flex-wrap items-center gap-2 font-sans">
              <FachTag fach={kurs.fach} />
              {lage === "abgesagt" ? <StatusBadge status="storniert" /> : lage === "beendet" ? <StatusBadge status="abgeschlossen" label="Beendet" /> : null}
              {nochVersteckt && zeigenAb ? <StatusBadge status="pausiert" label={`Sichtbar ab ${datumKurz(zeigenAb)}`} /> : null}
              {aktiv && frei === 0 ? <StatusBadge status="warteliste" label={warteliste.length ? `Voll · ${warteliste.length} auf Warteliste` : "Voll"} /> : null}
            </span>
            <span className="font-heading text-h3 break-words md:text-[1.25rem] md:leading-7">{kurs.titel}</span>
            <span className="flex flex-wrap gap-x-4 gap-y-1 font-sans text-small font-medium tracking-normal text-muted-foreground">
              {variante === "admin" ? (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="size-4" aria-hidden="true" />
                  {lehrperson}
                </span>
              ) : null}
              {aktiv ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="size-4" aria-hidden="true" />
                  {naechster ? `${relativerTag(naechster.datum, d.heute)}, ${naechster.von}` : "Kein offener Termin"}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden="true" />
                {kurs.raum}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" aria-hidden="true" />
                {angemeldete.length} von {kurs.plaetze} belegt
              </span>
            </span>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-200", offen && "rotate-180")} aria-hidden="true" />
        </button>
      </h3>

      <Einklappen offen={offen}>
        {/* @container: Die Aufteilung richtet sich nach der Breite der Karte, nicht nach dem Fenster */}
        <div className="@container grid grid-cols-1 gap-6 border-t border-linie p-4 md:p-5">
          <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-8">
            {/* Termine */}
            <section className="grid grid-cols-1 content-start gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="font-heading text-h3">Termine</h4>
                <p className="text-small text-muted-foreground">
                  {rhythmusText[kurs.rhythmus]}
                  {kurs.termine.length > 1 ? ` · ${kurs.termine.length} Termine` : ""}
                </p>
              </div>
              <ul className="grid grid-cols-1 divide-y divide-linie/70">
                {kurs.termine.map((t) => {
                  const vorbei = t.datum < d.heute
                  return (
                    <li key={`${t.datum}-${t.von}`} className="flex min-h-12 items-center justify-between gap-2 py-1">
                      <span className={cn("grid grid-cols-1", (vorbei || t.abgesagt) && "text-muted-foreground")}>
                        <span className={cn("font-bold tabular-nums", t.abgesagt && "line-through decoration-2")}>{datumKurz(t.datum)}</span>
                        <span className="text-small text-muted-foreground tabular-nums">{zeitspanne(t.von, t.bis)}</span>
                      </span>
                      {t.abgesagt ? (
                        <span className="rounded-[8px] bg-schlecht/12 px-2 py-0.5 text-xs font-bold text-schlecht-text">entfällt</span>
                      ) : vorbei ? (
                        <span className="text-xs text-muted-foreground">vorbei</span>
                      ) : aktiv ? (
                        <Button variant="ghost" className="text-schlecht-text hover:bg-destructive/10" aria-label={`Termin am ${datumKurz(t.datum)} absagen`} onClick={() => terminFrage.oeffnen(t)}>
                          <CalendarX />
                          Absagen
                        </Button>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            </section>

            {/* Angemeldete und Warteliste */}
            <section className="@container grid grid-cols-1 content-start gap-4">
              <div className="grid grid-cols-1 gap-3">
                <h4 className="font-heading text-h3">Angemeldet</h4>
                <Belegung angemeldet={angemeldete.length} plaetze={kurs.plaetze} />
                {angemeldete.length ? (
                  <ul className="grid grid-cols-1 gap-2 @md:grid-cols-2">
                    {angemeldete.map((a) => (
                      <Teilnehmer key={a.id} d={d} id={a.schuelerId} ich={ich} nachrichtenPfad={nachrichtenPfad} />
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-tile border-2 border-dashed border-linie px-4 py-5 text-center text-small text-muted-foreground">
                    {aktiv ? "Noch niemand angemeldet. Sobald sich jemand anmeldet, bekommst du Bescheid." : "Niemand war angemeldet."}
                  </p>
                )}
              </div>

              {warteliste.length ? (
                <div className="grid grid-cols-1 gap-3">
                  <h4 className="flex items-center gap-2 font-heading text-h3">
                    <ListOrdered className="size-5 text-muted-foreground" aria-hidden="true" />
                    Warteliste ({warteliste.length})
                  </h4>
                  <ol className="grid grid-cols-1 gap-2 @md:grid-cols-2">
                    {warteliste.map((a, i) => (
                      <Teilnehmer
                        key={a.id}
                        d={d}
                        id={a.schuelerId}
                        ich={ich}
                        platz={i + 1}
                        nachrichtenPfad={nachrichtenPfad}
                        // Den Grund (unter 14, Eltern) sieht nur die Verwaltung; die Lehrperson erfährt nur, dass es gerade nicht geht
                        hinweis={ohneOkay(a.schuelerId) ? (variante === "admin" ? "Okay der Eltern fehlt noch" : "kann gerade nicht nachrücken") : undefined}
                      />
                    ))}
                  </ol>
                  {aktiv && frei > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-butter/70 p-3">
                      <p className="text-small font-medium">
                        {frei === 1 ? "1 Platz ist frei" : `${frei} Plätze sind frei`}, {warteliste.length === 1 ? "1 Person wartet" : `${warteliste.length} Personen warten`}.
                        {koennenNachruecken ? "" : variante === "admin" ? " Nachrücken geht erst, wenn die Eltern zugestimmt haben." : " Die Wartenden können gerade nicht nachrücken; die Verwaltung kümmert sich darum."}
                      </p>
                      {koennenNachruecken ? (
                        <Button onClick={nachruecken}>
                          <Check />
                          Nachrücken lassen
                        </Button>
                      ) : null}
                    </div>
                  ) : aktiv ? (
                    <p className="text-xs text-muted-foreground">Meldet sich jemand ab, rückt Platz 1 automatisch nach.</p>
                  ) : null}
                </div>
              ) : null}
            </section>
          </div>

          {/* Angaben: ansehen oder ändern */}
          <section className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/60 p-4">
            <h4 className="font-heading text-h3">Angaben</h4>
            {bearbeiten ? (
              <form noValidate onSubmit={speichern} className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <Feld label="Plätze" fehler={plaetzeFehler} hinweis={`${minPlaetze} bis 30`}>
                    {(id) => (
                      <Input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        min={minPlaetze}
                        max={30}
                        value={bearbeiten.plaetze}
                        aria-invalid={plaetzeFehler ? true : undefined}
                        onChange={(ev) => setBearbeiten({ ...bearbeiten, plaetze: ev.target.value })}
                      />
                    )}
                  </Feld>
                  <Feld label="Raum" fehler={raumFehler} hinweis="Raum in der Schule oder „Online“">
                    {(id) => (
                      <Input id={id} value={bearbeiten.raum} maxLength={40} aria-invalid={raumFehler ? true : undefined} onChange={(ev) => setBearbeiten({ ...bearbeiten, raum: ev.target.value })} />
                    )}
                  </Feld>
                </div>
                <Feld label="Beschreibung" hinweis="Bitte keine Namen und keine Gesundheits- oder Familienangaben.">
                  {(id) => <Textarea id={id} rows={3} maxLength={400} value={bearbeiten.beschreibung} onChange={(ev) => setBearbeiten({ ...bearbeiten, beschreibung: ev.target.value })} />}
                </Feld>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="outline" onClick={() => setBearbeiten(null)}>
                    Verwerfen
                  </Button>
                  <Button type="submit" disabled={!!plaetzeFehler || !!raumFehler}>
                    <Check />
                    Speichern
                  </Button>
                </div>
              </form>
            ) : (
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 @2xl:grid-cols-4">
                <div className="col-span-full grid grid-cols-1 gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Beschreibung</dt>
                  <dd className="break-words whitespace-pre-line">{kurs.beschreibung || "Keine Beschreibung"}</dd>
                </div>
                <div className="grid grid-cols-1 content-start gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Raum</dt>
                  <dd className="font-bold break-words">{kurs.raum}</dd>
                </div>
                <div className="grid grid-cols-1 content-start gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Plätze</dt>
                  <dd className="font-bold tabular-nums">{kurs.plaetze}</dd>
                </div>
                <div className="grid grid-cols-1 content-start gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Klassen</dt>
                  <dd className="font-bold">{kurs.klassen.length ? kurs.klassen.join(", ") : "Alle Klassen"}</dd>
                </div>
                <div className="grid grid-cols-1 content-start gap-0.5">
                  <dt className="text-label text-muted-foreground uppercase">Lehrperson</dt>
                  <dd className="font-bold">{lehrperson}</dd>
                </div>
                {nochVersteckt && zeigenAb ? (
                  <div className="col-span-full grid grid-cols-1 gap-0.5">
                    <dt className="text-label text-muted-foreground uppercase">Sichtbar für die Klassen</dt>
                    <dd>
                      Ab {datumKurz(zeigenAb)}, also {d.einstellungen.regeln.kurseSichtbarTage} Tage vor dem ersten Termin. So hat es die Schule eingestellt.
                    </dd>
                  </div>
                ) : null}
              </dl>
            )}
          </section>

          {aktiv && !bearbeiten ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {chatAn && empfaenger.length ? (
                <Button onClick={() => setNachricht({ offen: true, text: "", mitWarteliste: false })}>
                  <MessagesSquare />
                  Nachricht an alle
                </Button>
              ) : null}
              <Button variant="outline" onClick={() => setBearbeiten({ plaetze: String(kurs.plaetze), raum: kurs.raum, beschreibung: kurs.beschreibung })}>
                <Pencil />
                Angaben ändern
              </Button>
              <Button variant="destructive" className="sm:ml-auto" onClick={() => setAbsagenOffen(true)}>
                <CalendarX />
                Kurs absagen
              </Button>
            </div>
          ) : null}
        </div>
      </Einklappen>

      {/* Nachricht an alle: geht einzeln in jede Unterhaltung, niemand sieht die anderen Empfänger */}
      <Dialog open={nachricht.offen} onOpenChange={(o) => (o ? setNachricht({ ...nachricht, offen: true }) : nachrichtSchliessen())}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nachricht an alle</DialogTitle>
            <DialogDescription>
              Geht einzeln an {personen(empfaenger.length)} von „{kurs.titel}“. Niemand sieht, wer sie sonst noch bekommt.
            </DialogDescription>
          </DialogHeader>
          <Feld label="Nachricht" hinweis="Der Kursname steht automatisch davor. Bitte keine Gesundheits- oder Familienangaben.">
            {(id) => <Textarea id={id} rows={4} maxLength={500} value={nachricht.text} placeholder="z. B. Bitte bringt nächstes Mal das Formelheft mit." onChange={(ev) => setNachricht({ ...nachricht, text: ev.target.value })} />}
          </Feld>
          {angemeldete.length && warteliste.length ? (
            <SchalterZeile
              titel="Auch an die Warteliste"
              text={warteliste.length === 1 ? "1 Person wartet auf einen Platz." : `${warteliste.length} Personen warten auf einen Platz.`}
              an={nachricht.mitWarteliste}
              onChange={(mitWarteliste) => setNachricht({ ...nachricht, mitWarteliste })}
            />
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={nachrichtSchliessen}>
              Zurück
            </Button>
            <Button type="button" disabled={!nachricht.text.trim()} onClick={nachrichtAnAlle}>
              <Send />
              An {personen(empfaenger.length)} senden
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Rueckfrage
        open={terminFrage.offen}
        onOpenChange={terminFrage.setOffen}
        titel={termin ? `Termin am ${datumKurz(termin.datum)} absagen?` : "Termin absagen?"}
        text={
          <>
            {angemeldete.length ? `${angemeldete.length === 1 ? "Die angemeldete Person bekommt" : `Die ${angemeldete.length} Angemeldeten bekommen`} Bescheid.` : "Noch ist niemand angemeldet."}{" "}
            {offeneTermine > 1 ? "Die anderen Termine bleiben." : "Das ist der letzte offene Termin des Kurses."} Das lässt sich nicht rückgängig machen.
          </>
        }
        bestaetigen="Termin absagen"
        gefaehrlich
        onBestaetigen={() => {
          if (!termin) return
          kursTerminAbsagen(kurs.id, termin.datum, ich)
          toast.success(`Termin am ${datumKurz(termin.datum)} abgesagt`, { description: angemeldete.length ? "Die Angemeldeten wurden verständigt." : undefined })
        }}
      />

      <Rueckfrage
        open={absagenOffen}
        onOpenChange={setAbsagenOffen}
        titel={`„${kurs.titel}“ absagen?`}
        text={
          <>
            Alle Termine entfallen.{" "}
            {angemeldete.length + warteliste.length
              ? `${personen(angemeldete.length + warteliste.length)} ${angemeldete.length + warteliste.length === 1 ? "bekommt" : "bekommen"} Bescheid${warteliste.length ? " (auch die Warteliste)" : ""}.`
              : "Angemeldet ist noch niemand."}{" "}
            Das lässt sich nicht rückgängig machen.
          </>
        }
        bestaetigen="Kurs absagen"
        gefaehrlich
        onBestaetigen={() => {
          kursAbsagen(kurs.id, ich)
          toast.success(`„${kurs.titel}“ wurde abgesagt`, { description: angemeldete.length + warteliste.length ? "Alle Betroffenen wurden verständigt." : undefined })
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Der Screen
// ---------------------------------------------------------------------------

type Eintrag = { kurs: Kurs; lage: Lage; naechster?: KursTermin }

const lageTitel: Record<Lage, string> = { laufend: "Laufende Kurse", beendet: "Beendete Kurse", abgesagt: "Abgesagte Kurse" }

export function LehrerKurseScreen({ variante = "lehrperson" }: { variante?: Variante }) {
  const { ich, daten: d } = useAnsicht()
  const admin = variante === "admin"
  const [umgeschaltet, setUmgeschaltet] = useState<Record<string, boolean>>({})
  const [archiv, setArchiv] = useState<Record<"beendet" | "abgesagt", boolean>>({ beendet: false, abgesagt: false })
  // Filter der Verwaltung
  const [lage, setLage] = useState<Lage>("laufend")
  const [fach, setFach] = useState("alle")

  const erstellen = admin ? "/admin/foerderkurs-erstellen" : "/lehrer/kurs-erstellen"

  const alle: Eintrag[] = (admin ? d.kurse : d.kurse.filter((k) => k.lehrpersonId === ich)).map((kurs) => ({ kurs, lage: lageVon(kurs, d.heute), naechster: naechsterKursTermin(kurs, d.heute) }))
  const zeit = (t?: KursTermin) => (t ? t.datum + t.von : "9999")
  const nachLage = (l: Lage) =>
    alle
      .filter((e) => e.lage === l)
      .sort((a, b) => (l === "laufend" ? zeit(a.naechster).localeCompare(zeit(b.naechster)) : (b.kurs.termine.at(-1)?.datum ?? "").localeCompare(a.kurs.termine.at(-1)?.datum ?? "")) || a.kurs.titel.localeCompare(b.kurs.titel, "de"))
  const laufend = nachLage("laufend")
  const beendet = nachLage("beendet")
  const abgesagt = nachLage("abgesagt")

  // Kennzahlen aus den laufenden Kursen
  const belegung = laufend.map((e) => kursBelegung(d, e.kurs.id))
  const angemeldet = belegung.reduce((s, b) => s + b.angemeldet, 0)
  const wartend = belegung.reduce((s, b) => s + b.warteliste, 0)
  const naechster = laufend.find((e) => e.naechster)

  // Bei Lehrpersonen ist der erste Kurs gleich offen: Dort schaut man am häufigsten nach
  const istOffen = (id: string) => umgeschaltet[id] ?? (!admin && id === laufend[0]?.kurs.id)
  const umschalten = (id: string) => setUmgeschaltet((u) => ({ ...u, [id]: !istOffen(id) }))

  const faecher = [...new Set(alle.map((e) => e.kurs.fach))].sort((a, b) => a.localeCompare(b, "de"))
  const fachAktiv = faecher.includes(fach) ? fach : "alle"
  const gefiltert = (admin ? nachLage(lage) : laufend).filter((e) => !admin || fachAktiv === "alle" || e.kurs.fach === fachAktiv)

  const liste = (eintraege: Eintrag[]) => (
    <ul className="grid grid-cols-1 gap-klein">
      <AnimatePresence initial={false}>
        {eintraege.map((e) => (
          <motion.li
            key={e.kurs.id}
            layout="position"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <KursEintrag kurs={e.kurs} lage={e.lage} variante={variante} offen={istOffen(e.kurs.id)} onToggle={() => umschalten(e.kurs.id)} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )

  if (!alle.length) {
    return (
      <Leer
        icon={BookOpen}
        titel={admin ? "An der Schule gibt es noch keinen Förderkurs" : "Du hast noch keinen Förderkurs"}
        text="Ein Kurs ist in zwei Minuten angelegt: Titel, Raum, Termine. Die passenden Klassen finden ihn dann unter „Kursangebote“."
      >
        <Button asChild>
          <Link href={erstellen}>
            <CirclePlus />
            Förderkurs erstellen
          </Link>
        </Button>
      </Leer>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-gross">
      {!d.einstellungen.module.foerderkurse ? (
        <Hinweis art="achtung" titel="Förderkurse sind gerade ausgeschaltet">
          <p>
            Schülerinnen und Schüler sehen im Moment keine Kurse und können sich nicht anmelden.{" "}
            {admin ? <Link href="/admin/einstellungen">In den Einstellungen wieder einschalten</Link> : "Die Verwaltung kann das in den Einstellungen wieder einschalten."}
          </p>
        </Hinweis>
      ) : null}

      <ul aria-label="Überblick" className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-klein">
        <Kennzahl label="Kurse" wert={laufend.length} hinweis={laufend.length === 1 ? "läuft gerade" : "laufen gerade"} icon={BookOpen} farbe="bg-lila text-marke-tief" />
        <Kennzahl label="Angemeldet" wert={angemeldet} hinweis={wartend ? `${wartend} auf der Warteliste` : "in allen Kursen"} icon={UsersRound} farbe="bg-minze text-[#11704a]" />
        <Kennzahl
          className="col-span-2 lg:col-span-1"
          label="Nächster Termin"
          wert={naechster?.naechster ? relativerTag(naechster.naechster.datum, d.heute) : "Keiner"}
          hinweis={naechster?.naechster ? `${naechster.naechster.von} Uhr · ${naechster.kurs.titel}` : "Kein offener Termin"}
          icon={CalendarClock}
          farbe="bg-pfirsich text-cta-tief"
        />
      </ul>

      {admin ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Segmente
            label="Kurse nach Stand filtern"
            className="max-sm:[&>button]:px-2.5"
            aktiv={lage}
            onChange={setLage}
            werte={[
              { key: "laufend", label: "Laufend", zahl: laufend.length || undefined },
              { key: "beendet", label: "Beendet", zahl: beendet.length || undefined },
              { key: "abgesagt", label: "Abgesagt", zahl: abgesagt.length || undefined },
            ]}
          />
          <Select value={fachAktiv} onValueChange={setFach}>
            <SelectTrigger aria-label="Nach Fach filtern" className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="alle">Alle Fächer</SelectItem>
              {faecher.map((f) => (
                <SelectItem key={f} value={f}>
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-3">
        <h2 className={cn("font-heading text-h2", admin && "sr-only")}>{lageTitel[admin ? lage : "laufend"]}</h2>
        {gefiltert.length ? (
          liste(gefiltert)
        ) : admin ? (
          <Leer icon={BookOpen} titel="Kein Kurs passt zu diesem Filter" text={fachAktiv === "alle" ? undefined : `In ${fachAktiv} gibt es hier gerade keinen Kurs.`}>
            {fachAktiv !== "alle" || lage !== "laufend" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setFach("alle")
                  setLage("laufend")
                }}
              >
                Filter zurücksetzen
              </Button>
            ) : (
              <Button asChild>
                <Link href={erstellen}>
                  <CirclePlus />
                  Förderkurs erstellen
                </Link>
              </Button>
            )}
          </Leer>
        ) : (
          <Leer icon={BookOpen} titel="Gerade läuft kein Kurs" text="Deine früheren Kurse findest du weiter unten.">
            <Button asChild>
              <Link href={erstellen}>
                <CirclePlus />
                Förderkurs erstellen
              </Link>
            </Button>
          </Leer>
        )}
      </section>

      {/* Lehrpersonen: Abgesagtes und Beendetes eingeklappt darunter */}
      {!admin
        ? (["abgesagt", "beendet"] as const).map((l) => {
            const eintraege = l === "abgesagt" ? abgesagt : beendet
            if (!eintraege.length) return null
            return (
              <section key={l} className="grid grid-cols-1">
                <h2>
                  <button
                    type="button"
                    aria-expanded={archiv[l]}
                    onClick={() => setArchiv((a) => ({ ...a, [l]: !a[l] }))}
                    className="flex h-12 w-full items-center justify-between gap-3 rounded-tile bg-vertieft px-4 text-left font-heading text-h3 outline-none transition-colors hover:bg-[color-mix(in_oklch,var(--ds-vertieft),var(--ds-tinte)_6%)] focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span>
                      {l === "abgesagt" ? "Abgesagt" : "Beendet"} <span className="text-muted-foreground tabular-nums">({eintraege.length})</span>
                    </span>
                    <ChevronDown className={cn("size-5 text-muted-foreground transition-transform duration-200", archiv[l] && "rotate-180")} aria-hidden="true" />
                  </button>
                </h2>
                {/* Etwas Rand im eingeklappten Bereich, damit die Schatten der Karten nicht abgeschnitten werden */}
                <Einklappen offen={archiv[l]} className="-mx-4 -mb-6 px-4 pt-3 pb-6">
                  {liste(eintraege)}
                </Einklappen>
              </section>
            )
          })
        : null}
    </div>
  )
}
