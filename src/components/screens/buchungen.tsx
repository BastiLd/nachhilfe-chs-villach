"use client"

// Meine Buchungen: alles, was ich als Schülerin oder Schüler angefragt oder gebucht habe.
// Von hier aus: absagen (mit festem Grund), einen Gegenvorschlag beantworten, nach dem Termin melden,
// ob er stattgefunden hat, und beim selben Tutor nochmal buchen.

import { useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, CalendarCheck, CalendarX, Check, Clock, History, MapPin, MessageCircle, Repeat, Search, ThumbsDown, ThumbsUp, Video, X } from "lucide-react"
import { toast } from "sonner"

import { Hinweis, Leer, Rueckfrage, Segmente, useRueckfrage } from "@/components/bausteine"
import { jubeln } from "@/components/bewegung/jubel"
import { DatumBlock, FachTag, StatusBadge, type StatusArt } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { darfNachricht, naherTag } from "@/components/tutors/tutor-daten"
import { Button } from "@/components/ui/button"
import { istBelegt, istVorbei, klasseFuer, nameFuer, terminGruppe, termineAls, tutorenListe, vornameVon, type TerminGruppe } from "@/lib/abfragen"
import { gegenvorschlagBeantworten, istKurzfristig, rueckmeldungGeben, terminAbsagen } from "@/lib/aktionen"
import { datumKurz, zeitspanne, type ISODatum } from "@/lib/dates"
import { absageGruende, type AbsageGrund, type Daten, type Termin } from "@/lib/modell"
import { cn } from "@/lib/utils"

const filterText: Record<TerminGruppe, string> = {
  anstehend: "Anstehend",
  rueckmeldung: "Rückmeldung offen",
  vergangen: "Vergangen",
  abgesagt: "Abgesagt",
}

/** Wohin ein Termin für MICH gehört: Habe ich schon gemeldet, ist er für mich erledigt, auch wenn die andere Seite noch fehlt */
function meineGruppe(t: Termin, heute: ISODatum): TerminGruppe {
  const gruppe = terminGruppe(t, heute)
  return gruppe === "rueckmeldung" && t.rueckmeldungSchueler !== "offen" ? "vergangen" : gruppe
}

/** Status-Schild aus meiner Sicht */
function schild(d: Daten, t: Termin): { status: StatusArt; label?: string } {
  const vorbei = istVorbei(t, d.heute)
  if (t.status === "bestaetigt" && vorbei) {
    if (t.rueckmeldungSchueler === "offen") return { status: "rueckmeldung" }
    if (d.faelle.some((f) => f.terminId === t.id && f.status === "offen")) return { status: "rueckfrage", label: "Verwaltung klärt" }
    return { status: "offen", label: `Wartet auf ${vornameVon(d, t.tutorId)}` }
  }
  if ((t.status === "angefragt" || t.status === "gegenvorschlag") && vorbei) return { status: "ausgefallen", label: "Nicht beantwortet" }
  return { status: t.status }
}

function ortVon(t: Pick<Termin, "ort" | "raum">) {
  return t.ort === "online" ? "Online" : `Vor Ort · ${t.raum ?? "Raum folgt"}`
}

export function BuchungenScreen() {
  const { ich, daten: d } = useAnsicht()
  const gruppenId = useId()
  const [filter, setFilter] = useState<TerminGruppe>("anstehend")
  const absage = useRueckfrage<{ id: string; kurzfristig: boolean }>()
  const [grund, setGrund] = useState<AbsageGrund | null>(null)
  const nein = useRueckfrage<string>()
  const ablehnen = useRueckfrage<string>()

  const termine = termineAls(d, ich, "schueler")
  const nach = (g: TerminGruppe) => termine.filter((t) => meineGruppe(t, d.heute) === g)
  const zahl: Record<TerminGruppe, number> = {
    anstehend: nach("anstehend").length,
    rueckmeldung: nach("rueckmeldung").length,
    vergangen: nach("vergangen").length,
    abgesagt: nach("abgesagt").length,
  }
  // „Rückmeldung offen“ gibt es nur, solange etwas offen ist
  const aktiv: TerminGruppe = filter === "rueckmeldung" && !zahl.rueckmeldung ? "anstehend" : filter
  const filterListe = (["anstehend", "rueckmeldung", "vergangen", "abgesagt"] as const).filter((k) => k !== "rueckmeldung" || zahl.rueckmeldung > 0)
  // Anstehend: zuerst, was auf meine Antwort wartet, dann nach Datum. Alles andere: Neuestes zuerst.
  const liste =
    aktiv === "anstehend"
      ? [...nach("anstehend")].sort((a, b) => Number(b.status === "gegenvorschlag") - Number(a.status === "gegenvorschlag"))
      : [...nach(aktiv)].reverse()

  const frist = d.einstellungen.regeln.absageFristStunden
  const buchbar = new Set(tutorenListe(d).map((t) => t.person.id))
  const eltern = elternOkOffen(d, ich)
  const find = (id: string | null | undefined) => termine.find((t) => t.id === id)
  const absageTermin = find(absage.ziel?.id)
  const neinTermin = find(nein.ziel)
  const ablehnTermin = find(ablehnen.ziel)

  function absagenOeffnen(t: Termin) {
    // Die Uhr lesen wir erst beim Klick (nicht beim Zeichnen): Liegt der Termin näher als die Frist der Schule?
    // Dieselbe Rechnung wie beim Speichern der Absage; kurzfristig zählt nur bei bestätigten Terminen.
    setGrund(null)
    absage.oeffnen({ id: t.id, kurzfristig: t.status === "bestaetigt" && istKurzfristig(t.datum, t.von, frist) })
  }

  function absagen() {
    if (!absageTermin || !grund) return
    terminAbsagen(absageTermin.id, "schueler", grund)
    const vorname = vornameVon(d, absageTermin.tutorId)
    toast.success(absageTermin.status === "bestaetigt" ? "Termin abgesagt" : "Anfrage zurückgezogen", { description: `${vorname} bekommt sofort Bescheid.` })
  }

  function melden(t: Termin, wert: "ja" | "nein") {
    rueckmeldungGeben(t.id, "schueler", wert)
    // War das die letzte offene Rückmeldung, verschwindet dieser Filter. Die Auswahl geht dann sichtbar zurück auf
    // „Anstehend“ (sonst spränge die Liste später von selbst um, sobald wieder eine Rückmeldung offen ist).
    if (zahl.rueckmeldung <= 1) setFilter("anstehend")
    const vorname = vornameVon(d, t.tutorId)
    if (t.rueckmeldungTutor === "offen") toast.success("Danke für deine Rückmeldung", { description: `Jetzt fehlt noch die Antwort von ${vorname}.` })
    else if (t.rueckmeldungTutor !== wert) toast.info("Danke für deine Rückmeldung", { description: `${vorname} hat etwas anderes gemeldet. Die Verwaltung klärt das und gibt euch Bescheid.` })
    else if (wert === "ja") {
      jubeln()
      toast.success("Termin abgeschlossen", { description: `Die Stunde zählt jetzt für das Zertifikat von ${vorname}.` })
    }
    else toast.success("Danke für deine Rückmeldung", { description: "Der Termin gilt als nicht stattgefunden." })
  }

  function vorschlag(t: Termin, annehmen: boolean) {
    const v = t.gegenvorschlag
    gegenvorschlagBeantworten(t.id, annehmen)
    if (annehmen && v) toast.success("Neue Zeit angenommen", { description: `${datumKurz(v.datum)}, ${zeitspanne(v.von, v.bis)}. Der Termin steht jetzt fest.` })
    else toast.success("Vorschlag abgelehnt", { description: "Die Anfrage ist damit beendet. Du kannst jederzeit neu anfragen." })
  }

  return (
    <div className="grid grid-cols-1 gap-klein">
      {eltern ? (
        <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
          <p>Was schon vereinbart ist, bleibt hier sichtbar, und absagen kannst du jederzeit. Neu buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
        </Hinweis>
      ) : null}
      {/* „Session buchen“ steht im Seitenkopf (page.tsx): Neben den vier Filtern war dafür erst ab sehr breiten Fenstern Platz */}
      <Segmente label="Buchungen filtern" aktiv={aktiv} onChange={setFilter} werte={filterListe.map((k) => ({ key: k, label: filterText[k], zahl: zahl[k] }))} />

      {aktiv === "anstehend" && liste.length ? (
        <p className="text-small text-muted-foreground">
          Absagen geht jederzeit. Bis {frist} Stunden vorher bleibt es ohne Vermerk.
        </p>
      ) : null}
      {aktiv === "rueckmeldung" ? (
        <Hinweis titel="Kurz bestätigen, dann zählt die Stunde">
          <p>Sagt ihr beide Ja, wird die Stunde für das Zertifikat gutgeschrieben. Bei unterschiedlichen Antworten fragt die Verwaltung bei euch nach.</p>
        </Hinweis>
      ) : null}

      <section aria-labelledby={`${gruppenId}-titel`} className="grid grid-cols-1 gap-3">
        <h2 id={`${gruppenId}-titel`} className="sr-only">
          {filterText[aktiv]}
        </h2>
        {liste.length ? (
          <ul className="relative grid grid-cols-1 gap-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {liste.map((t) => (
                <motion.li
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 320, damping: 30 }}
                >
                  <BuchungKarte
                    t={t}
                    gruppe={aktiv}
                    nochmal={buchbar.has(t.tutorId) && !eltern}
                    onAbsagen={() => absagenOeffnen(t)}
                    onJa={() => melden(t, "ja")}
                    onNein={() => nein.oeffnen(t.id)}
                    onAnnehmen={eltern ? undefined : () => vorschlag(t, true)}
                    onAblehnen={() => ablehnen.oeffnen(t.id)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : aktiv === "anstehend" ? (
          <Leer icon={CalendarCheck} titel="Noch nichts geplant" text="Such dir jemanden für dein Fach aus und frag einen Termin an. Die Zusage kommt meist noch am selben Tag.">
            <Button asChild>
              <Link href="/tutoren">
                <Search />
                Tutorinnen und Tutoren finden
              </Link>
            </Button>
          </Leer>
        ) : aktiv === "vergangen" ? (
          <Leer icon={History} titel="Noch keine vergangenen Termine" text="Sobald ein Termin vorbei ist, findest du ihn hier und kannst gleich den nächsten buchen." />
        ) : (
          <Leer gut icon={CalendarX} titel="Nichts abgesagt" text="Abgesagte Termine und abgelehnte Anfragen landen hier." />
        )}
      </section>

      {/* Absagen: Grund aus einer festen Liste, kein Freitext */}
      <Rueckfrage
        open={absage.offen}
        onOpenChange={(open) => !open && absage.schliessen()}
        icon={CalendarX}
        titel={absageTermin?.status === "bestaetigt" ? "Termin absagen?" : "Anfrage zurückziehen?"}
        text={absageTermin ? `${absageTermin.fach} bei ${nameFuer(d, absageTermin.tutorId, ich)} am ${datumKurz(absageTermin.datum)}, ${zeitspanne(absageTermin.von, absageTermin.bis)}.` : undefined}
        bestaetigen={absageTermin?.status === "bestaetigt" ? "Termin absagen" : "Anfrage zurückziehen"}
        onBestaetigen={absagen}
        gefaehrlich
        gesperrt={!grund}
      >
        <fieldset className="grid grid-cols-1 gap-2">
          <legend className="mb-2 text-label text-muted-foreground uppercase">Grund</legend>
          {(Object.keys(absageGruende) as AbsageGrund[]).map((g) => (
            <label
              key={g}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-ctl border-2 px-3 py-2 text-small font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                grund === g ? "border-marke bg-marke-hell text-marke-tief" : "border-linie hover:border-marke/40"
              )}
            >
              <input type="radio" name={`${gruppenId}-grund`} checked={grund === g} onChange={() => setGrund(g)} className="size-4 shrink-0 accent-(--ds-primaer)" />
              {absageGruende[g]}
            </label>
          ))}
          <p className="text-xs text-muted-foreground">Ein Grund aus der Liste reicht. Mehr musst du nicht erklären.</p>
        </fieldset>
        {absage.ziel?.kurzfristig ? (
          <Hinweis art="achtung" titel="Das ist kurzfristig">
            <p>
              Der Termin beginnt in weniger als {frist} Stunden. Die Absage wird als kurzfristig vermerkt.{" "}
              {d.einstellungen.regeln.nachZweiMal === "gespraech" ? "Nach zwei kurzfristigen Absagen meldet sich die Verwaltung für ein kurzes Gespräch." : "Nach zwei kurzfristigen Absagen bekommst du einen Hinweis von der Verwaltung."}
            </p>
          </Hinweis>
        ) : null}
      </Rueckfrage>

      <Rueckfrage
        open={nein.offen}
        onOpenChange={(open) => !open && nein.schliessen()}
        icon={CalendarX}
        ton="butter"
        titel="Hat der Termin nicht stattgefunden?"
        text={
          neinTermin
            ? `${neinTermin.fach} bei ${nameFuer(d, neinTermin.tutorId, ich)} am ${datumKurz(neinTermin.datum).replace(/\.$/, "")}. Mit „Nein“ zählt die Stunde nicht für das Zertifikat. Meldet ${vornameVon(d, neinTermin.tutorId)} etwas anderes, fragt die Verwaltung bei euch nach.`
            : undefined
        }
        bestaetigen="Nein, hat nicht stattgefunden"
        onBestaetigen={() => neinTermin && melden(neinTermin, "nein")}
      />

      <Rueckfrage
        open={ablehnen.offen}
        onOpenChange={(open) => !open && ablehnen.schliessen()}
        icon={X}
        titel="Vorschlag ablehnen?"
        text={ablehnTermin ? `Die Anfrage bei ${nameFuer(d, ablehnTermin.tutorId, ich)} ist damit beendet. Du kannst jederzeit eine neue Zeit anfragen.` : undefined}
        bestaetigen="Vorschlag ablehnen"
        onBestaetigen={() => ablehnTermin && vorschlag(ablehnTermin, false)}
        gefaehrlich
      />
    </div>
  )
}

function BuchungKarte({
  t,
  gruppe,
  nochmal,
  onAbsagen,
  onJa,
  onNein,
  onAnnehmen,
  onAblehnen,
}: {
  t: Termin
  gruppe: TerminGruppe
  /** Tutor ist (noch) buchbar und ich darf buchen */
  nochmal: boolean
  onAbsagen: () => void
  onJa: () => void
  onNein: () => void
  /** Fehlt (unter 14 ohne Zustimmung der Eltern), ist „Neue Zeit annehmen“ gesperrt */
  onAnnehmen?: () => void
  onAblehnen: () => void
}) {
  const { ich, daten: d } = useAnsicht()
  const name = nameFuer(d, t.tutorId, ich)
  const vorname = vornameVon(d, t.tutorId)
  const klasse = klasseFuer(d, t.tutorId, ich)
  const s = schild(d, t)
  const schreiben = darfNachricht(d, ich, t.tutorId)
  const heute = t.datum === d.heute
  const raumOffen = gruppe === "anstehend" && t.status === "bestaetigt" && t.ort === "online" && d.einstellungen.module.online
  const v = t.status === "gegenvorschlag" && gruppe === "anstehend" ? t.gegenvorschlag : undefined
  const vBelegt = v ? istBelegt(d, ich, v.datum, v.von, v.bis, t.id) : false
  const tag = gruppe === "anstehend" ? naherTag(t.datum, d.heute) : null

  return (
    <article className="grid grid-cols-1 gap-4 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 md:p-5 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-6">
      <div className="flex min-w-0 gap-4">
        <DatumBlock datum={t.datum} className="self-start" />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <FachTag fach={t.fach} />
            <StatusBadge status={s.status} label={s.label} />
          </div>
          <div className="flex items-center gap-2.5">
            <PersonAvatar id={t.tutorId} />
            <div className="min-w-0">
              <h3 className="font-heading text-h3 text-pretty">bei {name}</h3>
              {klasse ? <p className="text-small text-muted-foreground">Klasse {klasse}</p> : null}
            </div>
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              {/* Tag und Uhrzeit als EIN Stück: Sonst käme zum Leerzeichen noch der Abstand der Zeile dazu */}
              <span>
                {tag ? `${tag}, ` : null}
                <span className="tabular-nums">{zeitspanne(t.von, t.bis)}</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              {t.ort === "online" ? <Video className="size-3.5" aria-hidden="true" /> : <MapPin className="size-3.5" aria-hidden="true" />}
              {ortVon(t)}
            </span>
          </p>
          {t.thema ? (
            <p className="text-small">
              <span className="text-muted-foreground">Thema: </span>„{t.thema}“
            </p>
          ) : null}
          {/* Steht bei den Angaben (nicht bei den Knöpfen): Dort machte der Satz die Knopf-Spalte am Laptop unnötig breit */}
          {raumOffen && !heute ? <p className="text-xs text-muted-foreground">Den Session-Raum öffnest du hier am Tag des Termins.</p> : null}
          {gruppe === "abgesagt" ? <AbsageInfo t={t} vorname={vorname} /> : null}
        </div>
      </div>

      {/* Tutor schlägt eine andere Zeit vor: alt und neu nebeneinander, dann Ja oder Nein */}
      {v ? (
        <div className="grid grid-cols-1 gap-3 rounded-tile bg-butter/50 p-4 lg:col-span-2">
          <p className="font-bold">{vorname} kann zu dieser Zeit nicht und schlägt eine andere vor:</p>
          <dl className="grid grid-cols-1 gap-2 text-small sm:grid-cols-2">
            <div className="rounded-ctl bg-card/70 px-3 py-2">
              <dt className="text-label text-muted-foreground uppercase">Bisher angefragt</dt>
              <dd className="text-muted-foreground line-through decoration-1">
                {datumKurz(t.datum)}, {zeitspanne(t.von, t.bis)}
              </dd>
            </div>
            <div className="rounded-ctl bg-card px-3 py-2 ring-2 ring-marke/50">
              <dt className="text-label text-marke uppercase dark:text-marke-tief">Neuer Vorschlag</dt>
              <dd className="font-bold">
                {datumKurz(v.datum)}, {zeitspanne(v.von, v.bis)}
              </dd>
            </div>
          </dl>
          {vBelegt ? <p className="text-small font-bold text-schlecht-text">Achtung: Zu dieser Zeit hast du schon etwas anderes eingetragen.</p> : null}
          {/* Am Handy untereinander in voller Breite: Nebeneinander passen die zwei Knöpfe dort nicht */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button variant="success" className="sm:flex-1 lg:flex-none" onClick={onAnnehmen} disabled={!onAnnehmen} title={onAnnehmen ? undefined : "Geht, sobald deine Eltern zugestimmt haben"}>
              <Check />
              Neue Zeit annehmen
            </Button>
            <Button variant="outline" className="sm:flex-1 lg:flex-none" onClick={onAblehnen}>
              <X />
              Ablehnen
            </Button>
          </div>
        </div>
      ) : null}

      {/* Nach dem Termin: beide Seiten melden kurz, ob er stattgefunden hat */}
      {gruppe === "rueckmeldung" ? (
        <div className="flex flex-col gap-3 rounded-tile bg-butter/50 p-4 sm:flex-row sm:items-center sm:justify-between lg:col-span-2">
          <div className="grid grid-cols-1 gap-0.5">
            <p className="font-bold">Hat der Termin stattgefunden?</p>
            <p className="text-small text-muted-foreground">Mit deinem Ja und dem von {vorname} wird die Stunde gutgeschrieben.</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="success" className="flex-1 sm:flex-none" onClick={onJa}>
              <ThumbsUp />
              Ja
            </Button>
            <Button variant="outline" className="flex-1 sm:flex-none" onClick={onNein}>
              <ThumbsDown />
              Nein
            </Button>
          </div>
        </div>
      ) : null}

      <Aktionen>
        {raumOffen && heute ? (
          <Button asChild>
            <Link href={`/session-raum?termin=${t.id}`}>
              <Video />
              Session-Raum
              <ArrowRight />
            </Link>
          </Button>
        ) : null}
        {gruppe !== "abgesagt" && schreiben ? (
          <Button asChild variant="outline">
            <Link href={`/nachrichten?mit=${t.tutorId}`}>
              <MessageCircle />
              Nachricht
              <span className="sr-only"> an {name}</span>
            </Link>
          </Button>
        ) : null}
        {(gruppe === "vergangen" || gruppe === "abgesagt") && nochmal ? (
          <Button asChild variant={gruppe === "vergangen" ? "secondary" : "outline"}>
            <Link href={`/tutoren?buchen=${t.tutorId}`}>
              <Repeat />
              {gruppe === "vergangen" ? "Nochmal buchen" : "Neu anfragen"}
              <span className="sr-only"> bei {name}</span>
            </Link>
          </Button>
        ) : null}
        {/* Beim Gegenvorschlag gibt es schon „Ablehnen“: Ein zweiter Knopf zum Zurückziehen wäre doppelt */}
        {gruppe === "anstehend" && !v ? (
          <Button variant="destructive" onClick={onAbsagen}>
            <X />
            {t.status === "bestaetigt" ? (
              "Absagen"
            ) : (
              <>
                {/* Am Handy die kurze Fassung: So passt der Knopf neben „Nachricht“ in eine Zeile */}
                <span className="sm:hidden">Zurückziehen</span>
                <span className="max-sm:hidden">Anfrage zurückziehen</span>
              </>
            )}
          </Button>
        ) : null}
      </Aktionen>
    </article>
  )
}

/**
 * Knöpfe: am Handy und Tablet als Zeile unter der Karte, am Computer rechts neben den Angaben (erst ab lg:
 * Neben dem Menü bliebe vorher kaum Platz für Name und Uhrzeit). Ohne Inhalt entfällt sie samt Trennlinie.
 */
function Aktionen({ children }: { children: React.ReactNode }) {
  const knoepfe = (Array.isArray(children) ? children : [children]).filter(Boolean)
  if (!knoepfe.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 border-t max-sm:[&>a]:flex-1 max-sm:[&>button]:flex-1 border-linie/70 pt-4 lg:col-start-2 lg:row-start-1 lg:max-w-[22rem] lg:justify-end lg:border-t-0 lg:pt-0">{children}</div>
  )
}

/** Wer abgesagt hat und warum (nur der Grund aus der festen Liste) */
function AbsageInfo({ t, vorname }: { t: Termin; vorname: string }) {
  if (t.status === "storniert" && t.absage) {
    const vonMir = t.absage.von === "schueler"
    // Die Gründe sind in der Ich-Form geschrieben; bei der anderen Person passt „Ich bin verhindert“ nicht
    const grund = !vonMir && t.absage.grund === "verhindert" ? "verhindert" : absageGruende[t.absage.grund]
    return (
      <p className="text-small">
        <span className="font-bold">{vonMir ? "Von dir abgesagt" : `${vorname} hat abgesagt`}</span>
        <span className="text-muted-foreground">
          {" "}
          · Grund: {grund}
          {vonMir && t.absage.kurzfristig ? " · kurzfristig" : ""}
        </span>
      </p>
    )
  }
  if (t.status === "abgelehnt") return <p className="text-small text-muted-foreground">{vorname} konnte zu dieser Zeit nicht.</p>
  if (t.status === "angefragt" || t.status === "gegenvorschlag") return <p className="text-small text-muted-foreground">Die Anfrage wurde nicht rechtzeitig beantwortet.</p>
  return null
}
