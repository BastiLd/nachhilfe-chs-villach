"use client"

// Datenanfragen in der Verwaltung: Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und
// Zustimmungen der Eltern.
// Jede Anfrage braucht innerhalb eines Monats eine Antwort; die Liste zeigt, wie viele Tage bleiben.
// Wichtig für den Datenschutz: Auch bei einer Auskunft liest die Verwaltung keine Nachrichten mit.
// Das Datenpaket zeigt ihr deshalb nur Zahlen statt Wortlaut (siehe `DatenPaket` in profil.tsx).

import { useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Ban, Check, ChevronDown, Clock, Eye, FileClock, History, Hourglass, ShieldCheck, Trash2, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage, Segmente } from "@/components/bausteine"
import { StatTile } from "@/components/dashboard/stat-tile"
import { Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { DatenPaketVon, fristEnde } from "@/components/screens/profil"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { anstehende, gegebeneMinuten, meineDaten, personVon, profilVon, vollerName } from "@/lib/abfragen"
import { datenAnfrageErledigen, elternAnfrageHinfaellig } from "@/lib/aktionen"
import { datumOhneTag, relativeZeit, stundenText, tageZwischen, type ISODatum } from "@/lib/dates"
import { datenAnfrageArten, datenAnfrageArtikel, identitaetsPruefungen, type Daten, type DatenAnfrage, type DatenAnfrageArt, type IdentitaetsPruefung } from "@/lib/modell"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Frist
// ---------------------------------------------------------------------------

type Frist = { ende: ISODatum; rest: number; stufe: "ok" | "bald" | "ueber" }

/** Monatsfrist einer Anfrage. Die Zustimmung der Eltern ist keine Anfrage mit gesetzlicher Frist. */
function fristVon(a: DatenAnfrage, heute: ISODatum): Frist | null {
  if (a.art === "eltern") return null
  const ende = fristEnde(a.am)
  const rest = tageZwischen(heute, ende)
  return { ende, rest, stufe: rest < 0 ? "ueber" : rest < 7 ? "bald" : "ok" }
}

function fristText(f: Frist) {
  if (f.rest < 0) return f.rest === -1 ? "seit 1 Tag überfällig" : `seit ${-f.rest} Tagen überfällig`
  if (f.rest === 0) return "heute fällig"
  const tage = f.rest === 1 ? "noch 1 Tag" : `noch ${f.rest} Tage`
  return f.stufe === "bald" ? `${tage}, bald fällig` : tage
}

const fristStil = {
  ok: { klasse: "bg-vertieft text-muted-foreground", icon: Clock },
  bald: { klasse: "bg-achtung/15 text-achtung-text", icon: Hourglass },
  ueber: { klasse: "bg-schlecht/12 text-schlecht-text", icon: TriangleAlert },
} as const

function FristBadge({ frist }: { frist: Frist }) {
  const stil = fristStil[frist.stufe]
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap", stil.klasse)}>
      <stil.icon className="size-3.5" aria-hidden="true" />
      {fristText(frist)}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Der Screen
// ---------------------------------------------------------------------------

export function DatenanfragenScreen() {
  const { bereich, daten } = useAnsicht()
  // Die Verwaltung der Schule, der Plattform-Admin und (nur wenn er es erlaubt hat) die Schülervertretung
  const darf = bereich === "schuladmin" || bereich === "plattform" || (bereich === "sv" && daten.plattform.verwaltung.datenanfragenSv)
  if (!darf) {
    return (
      <Leer icon={ShieldCheck} titel="Nur für die Verwaltung" text="Datenanfragen beantwortet die Verwaltung der Schule. Deine eigenen Anfragen findest du unter „Profil & Privatsphäre“.">
        <Button asChild>
          <Link href="/profil#daten">Zu „Meine Daten“</Link>
        </Button>
      </Leer>
    )
  }
  return <Verwaltung />
}

function Verwaltung() {
  const { ich, daten: d } = useAnsicht()
  const [filter, setFilter] = useState<"offen" | "erledigt">("offen")
  const [aufgeklappt, setAufgeklappt] = useState<string | null>(null)
  const [allesProtokoll, setAllesProtokoll] = useState(false)

  // Offene: die älteste zuerst, denn ihre Frist läuft zuerst ab. Beantwortete: die zuletzt beantwortete zuerst.
  const offene = d.datenAnfragen.filter((a) => a.status === "offen").sort((a, b) => a.am.localeCompare(b.am))
  const fertige = [...d.datenAnfragen]
    .reverse()
    .filter((a) => a.status !== "offen")
    .sort((a, b) => (b.erledigtAm ?? b.am).localeCompare(a.erledigtAm ?? a.am))
  const liste = filter === "offen" ? offene : fertige

  const fristen = offene.map((a) => fristVon(a, d.heute)).filter((f): f is Frist => f !== null)
  const naechste = fristen.length ? fristen.reduce((min, f) => (f.rest < min.rest ? f : min)) : null
  const eilig = fristen.filter((f) => f.stufe !== "ok").length

  // Neueste zuerst; bei gleicher Minute steht der später angelegte Eintrag oben (darum erst umdrehen)
  const protokoll = [...d.protokoll].reverse().sort((a, b) => b.zeit.localeCompare(a.zeit))
  const protokollSichtbar = allesProtokoll ? protokoll : protokoll.slice(0, 6)

  // @container: Spalten nach der Breite dieser Seite, nicht des Fensters (Tablet mit offener Seitenleiste ist schmal)
  return (
    <div className="@container grid grid-cols-1 gap-gross">
      <div className="grid grid-cols-1 gap-klein @2xl:grid-cols-3">
        <StatTile label="Offen" value={offene.length} icon={FileClock} farbe="lila" emphasis={eilig > 0} hint={offene.length === 0 ? "Alles beantwortet" : eilig > 0 ? `${eilig} davon ${eilig === 1 ? "ist" : "sind"} bald fällig oder überfällig` : "Keine davon ist eilig"} />
        <StatTile
          label="Nächste Frist"
          value={naechste ? (naechste.rest < 0 ? "überfällig" : naechste.rest === 0 ? "heute" : `${naechste.rest} ${naechste.rest === 1 ? "Tag" : "Tage"}`) : "–"}
          icon={Hourglass}
          farbe="butter"
          hint={naechste ? `Antwort bis ${datumOhneTag(naechste.ende)}` : "Keine Anfrage mit Frist offen"}
          className="[&_p.font-heading]:text-[2rem]"
        />
        <StatTile label="Beantwortet" value={fertige.length} icon={Check} farbe="minze" hint="Erledigt oder mit Begründung abgelehnt" />
      </div>

      <Hinweis art="datenschutz" titel="Ein Monat Zeit für jede Antwort">
        <p>
          Wer Auskunft, Berichtigung, Löschung oder Einschränkung verlangt oder widerspricht, bekommt innerhalb eines Monats eine Antwort (Art. 12 Abs. 3 DSGVO). Die Person sieht ihre
          Anfrage und deine Antwort unter „Profil &amp; Privatsphäre“. Jede Entscheidung steht unten im Protokoll.
        </p>
      </Hinweis>

      <section aria-labelledby="datenanfragen-titel" className="grid grid-cols-1 gap-klein">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="datenanfragen-titel" className="font-heading text-h2">
            Anfragen
          </h2>
          <Segmente
            label="Anfragen filtern"
            aktiv={filter}
            onChange={(f) => {
              setFilter(f)
              setAufgeklappt(null)
            }}
            werte={[
              { key: "offen", label: "Offen", zahl: offene.length },
              { key: "erledigt", label: "Erledigt", zahl: fertige.length },
            ]}
          />
        </div>

        {liste.length === 0 ? (
          filter === "offen" ? (
            <Leer icon={ShieldCheck} titel="Keine offene Anfrage" text="Im Moment wartet niemand auf eine Antwort. Neue Anfragen erscheinen hier und über die Glocke." />
          ) : (
            <Leer icon={History} titel="Noch nichts beantwortet" text="Erledigte und abgelehnte Anfragen stehen hier, damit nachvollziehbar bleibt, was entschieden wurde." />
          )
        ) : (
          <ul className="grid grid-cols-1 gap-3">
            <AnimatePresence initial={false} mode="popLayout">
              {liste.map((a) => (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="rounded-card bg-card shadow-weich ring-1 ring-linie/70"
                >
                  <AnfrageKarte d={d} a={a} admin={ich} offen={aufgeklappt === a.id} onUmschalten={() => setAufgeklappt(aufgeklappt === a.id ? null : a.id)} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </section>

      <Panel title="Protokoll" description="Wer in der Verwaltung was getan hat. Das Protokoll lässt sich nicht ändern.">
        {protokoll.length === 0 ? (
          <Leer icon={History} titel="Noch keine Einträge" text="Sobald die Verwaltung etwas entscheidet, steht es hier." className="py-8" />
        ) : (
          <div className="grid grid-cols-1 gap-3">
            <ul className="grid grid-cols-1">
              {protokollSichtbar.map((p) => (
                <li key={p.id} className="grid grid-cols-1 gap-0.5 border-t border-linie py-2.5 first:border-t-0 first:pt-0 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-baseline @xl:gap-4">
                  <span>
                    <span className="font-bold">{vollerName(personVon(d, p.wer))}</span> <span className="text-foreground/90">· {p.was}</span>
                  </span>
                  <span className="text-small whitespace-nowrap text-muted-foreground">{relativeZeit(p.zeit, d.heute)}</span>
                </li>
              ))}
            </ul>
            {protokoll.length > 6 ? (
              <Button type="button" variant="outline" className="w-fit" aria-expanded={allesProtokoll} onClick={() => setAllesProtokoll(!allesProtokoll)}>
                {allesProtokoll ? "Weniger anzeigen" : `Alle ${protokoll.length} Einträge anzeigen`}
              </Button>
            ) : null}
          </div>
        )}
      </Panel>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Eine Anfrage
// ---------------------------------------------------------------------------

function AnfrageKarte({ d, a, admin, offen, onUmschalten }: { d: Daten; a: DatenAnfrage; admin: string; offen: boolean; onUmschalten: () => void }) {
  const id = useId()
  const person = personVon(d, a.personId)
  const frist = a.status === "offen" ? fristVon(a, d.heute) : null
  return (
    <>
      <button
        type="button"
        aria-expanded={offen}
        aria-controls={`${id}-detail`}
        onClick={onUmschalten}
        className="flex w-full items-center gap-3 rounded-card p-4 text-left outline-none transition-colors hover:bg-vertieft/40 focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5"
      >
        <PersonAvatar id={a.personId} size="lg" className="max-sm:hidden" />
        <span className="grid min-w-0 flex-1 grid-cols-1 gap-1.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-heading text-h3 break-words">{vollerName(person)}</span>
            {person?.klasse ? <span className="text-small text-muted-foreground">{person.klasse}</span> : null}
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex h-6 items-center rounded-[8px] bg-marke-hell px-2.5 text-xs font-bold whitespace-nowrap text-marke-tief">{datenAnfrageArten[a.art]}</span>
            {a.art === "eltern" ? null : <span className="text-xs font-semibold whitespace-nowrap text-muted-foreground">{datenAnfrageArtikel[a.art]} DSGVO</span>}
            {a.status === "offen" ? frist ? <FristBadge frist={frist} /> : <span className="inline-flex h-6 items-center rounded-[8px] bg-vertieft px-2.5 text-xs font-bold text-muted-foreground">keine gesetzliche Frist</span> : <StatusBadge status={a.status} label={a.art === "eltern" ? (a.status === "erledigt" ? "Eingetragen" : "Keine Zustimmung") : undefined} />}
          </span>
          <span className="text-small text-muted-foreground">
            Eingegangen {relativeZeit(a.am, d.heute)}
            {frist ? ` · Antwort bis ${datumOhneTag(frist.ende)}` : ""}
            {a.status !== "offen" && a.erledigtAm ? ` · beantwortet ${relativeZeit(a.erledigtAm, d.heute)}` : ""}
          </span>
        </span>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px] transition-colors", offen ? "bg-marke-hell text-marke-tief" : "bg-vertieft text-muted-foreground")}>
          <ChevronDown className={cn("size-4 transition-transform duration-200", offen && "rotate-180")} aria-hidden="true" />
          <span className="sr-only">{offen ? "Einklappen" : "Aufklappen"}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {offen ? (
          <motion.div
            id={`${id}-detail`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="overflow-hidden"
          >
            <div className="border-t border-linie p-4 md:p-5">{a.status === "offen" ? <Bearbeiten d={d} a={a} admin={admin} /> : <Abgeschlossen d={d} a={a} />}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}

const ergebnisErledigt: Record<DatenAnfrageArt, string> = {
  auskunft: "Auskunft erteilt",
  berichtigung: "Berichtigt",
  loeschung: "Konto gelöscht",
  einschraenkung: "Einschränkung eingetragen",
  widerspruch: "Widerspruch anerkannt",
  eltern: "Zustimmung liegt vor",
}

function Abgeschlossen({ d, a }: { d: Daten; a: DatenAnfrage }) {
  const tage = a.erledigtAm ? tageZwischen(a.am.slice(0, 10), a.erledigtAm.slice(0, 10)) : null
  const zeilen: [string, string][] = [
    ["Ergebnis", a.status === "erledigt" ? ergebnisErledigt[a.art] : a.art === "eltern" ? "Keine Zustimmung eingetragen" : "Abgelehnt"],
    ["Beantwortet", a.erledigtAm ? `${datumOhneTag(a.erledigtAm.slice(0, 10))}${tage !== null ? ` (${tage <= 0 ? "am selben Tag" : tage === 1 ? "nach 1 Tag" : `nach ${tage} Tagen`})` : ""}` : "ohne Datum"],
    [a.art === "eltern" ? "Formular" : "Identität geprüft", a.pruefung ? identitaetsPruefungen[a.pruefung] : "nicht festgehalten"],
    [a.status === "abgelehnt" ? "Begründung" : "Notiz", a.notiz || "keine"],
  ]
  return (
    <div className="grid grid-cols-1 gap-2.5">
      <dl className="grid grid-cols-1 gap-2.5 @xl:grid-cols-2">
        {zeilen.map(([name, wert]) => (
          <div key={name} className="grid grid-cols-1 content-start gap-0.5 rounded-tile bg-vertieft/70 p-3.5">
            <dt className="text-label text-muted-foreground uppercase">{name}</dt>
            <dd className="font-semibold break-words">{wert}</dd>
          </div>
        ))}
      </dl>
      <p className="text-small text-muted-foreground">
        {vollerName(personVon(d, a.personId))} sieht das Ergebnis {a.notiz ? `und die ${a.status === "abgelehnt" ? "Begründung" : "Notiz"} ` : ""}unter „Profil &amp; Privatsphäre“. Wie genau geprüft wurde, steht nur
        hier und im Protokoll.
      </p>
    </div>
  )
}

const notizBeispiel: Record<DatenAnfrageArt, string> = {
  auskunft: "Zum Beispiel: Auskunft im Sekretariat übergeben.",
  berichtigung: "Zum Beispiel: Klasse im Schulkonto korrigiert.",
  loeschung: "Zum Beispiel: Wie gewünscht gelöscht.",
  einschraenkung: "Zum Beispiel: Gilt, bis die Berichtigung geklärt ist. Wir melden uns vorher.",
  widerspruch: "Zum Beispiel: Wir verwenden deine Daten nicht weiter, dein Konto wird gelöscht.",
  eltern: "Zum Beispiel: Formular wurde im Sekretariat abgegeben.",
}

// Schritt 2 und der grüne Knopf, je Art
const schrittZwei: Record<DatenAnfrageArt, string> = {
  auskunft: "Auskunft geben",
  berichtigung: "Angabe im Schulkonto korrigieren",
  loeschung: "Prüfen, was gelöscht wird",
  einschraenkung: "Prüfen und Verarbeitung einschränken",
  widerspruch: "Widerspruch prüfen",
  eltern: "Entscheiden",
}

const erledigenKnopf: Record<DatenAnfrageArt, string> = {
  auskunft: "Als erledigt markieren",
  berichtigung: "Als erledigt markieren",
  loeschung: "Löschen und erledigen",
  einschraenkung: "Einschränkung eintragen",
  widerspruch: "Widerspruch anerkennen",
  eltern: "Zustimmung liegt vor",
}

const erledigtToast: Record<DatenAnfrageArt, string> = {
  auskunft: "Auskunft erledigt",
  berichtigung: "Berichtigung erledigt",
  loeschung: "Konto gelöscht",
  einschraenkung: "Einschränkung eingetragen",
  widerspruch: "Widerspruch anerkannt",
  eltern: "Zustimmung eingetragen",
}

// Die zwei Wege, wie die Verwaltung prüft, von wem eine Anfrage kommt (das Formular gibt es nur bei „eltern“)
const pruefWege = ["schulkonto", "persoenlich"] as const satisfies readonly IdentitaetsPruefung[]
const pruefWegText: Record<(typeof pruefWege)[number], string> = { schulkonto: "Über das Schulkonto angemeldet", persoenlich: "Persönlich im Sekretariat" }

function Schritt({ nr, titel, children }: { nr: number; titel: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-2">
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-marke-hell font-heading font-bold text-marke-tief" aria-hidden="true">
        {nr}
      </span>
      <h3 className="self-center font-heading text-h3">
        <span className="sr-only">Schritt {nr}: </span>
        {titel}
      </h3>
      <div className="col-span-2 grid grid-cols-1 gap-3 @lg:col-span-1 @lg:col-start-2">{children}</div>
    </div>
  )
}

function Bearbeiten({ d, a, admin }: { d: Daten; a: DatenAnfrage; admin: string }) {
  const id = useId()
  const [geprueft, setGeprueft] = useState<IdentitaetsPruefung | null>(null)
  const [notiz, setNotiz] = useState(a.notiz ?? "")
  const [paketOffen, setPaketOffen] = useState(false)
  const [frage, setFrage] = useState<"loeschen" | "ablehnen" | null>(null)

  const person = personVon(d, a.personId)
  const name = vollerName(person)
  const eltern = a.art === "eltern"
  // Die Person hat die Altersfrage inzwischen anders beantwortet (oder ist schon freigeschaltet):
  // Dann wartet niemand mehr auf ein Formular, und die Anfrage lässt sich ohne Zustimmung schließen.
  const hinfaellig = eltern && elternAnfrageHinfaellig(d, a.personId)
  const kommende = anstehende(d, a.personId)
  const anmeldungen = d.anmeldungen.filter((x) => x.schuelerId === a.personId)

  // Die Notiz liest die Person. Wie die Identität geprüft wurde, geht getrennt davon mit (eigenes Feld und Protokoll).
  function erledigen() {
    datenAnfrageErledigen(a.id, "erledigt", admin, notiz, geprueft ?? undefined)
    toast.success(erledigtToast[a.art], {
      description: eltern
        ? `${name} kann jetzt buchen, schreiben und sich anmelden.`
        : a.art === "einschraenkung" || a.art === "widerspruch"
          ? `${name} wurde verständigt. Im Prototyp ändert sich an den Daten nichts.`
          : `${name} wurde verständigt.`,
    })
  }

  function loeschen() {
    // Die Aktion räumt selbst auf: Sie sagt kommende Termine ab (die andere Seite bekommt Bescheid), gibt
    // Kursplätze frei (die Warteliste rückt nach), sperrt das Konto und entfernt Figur und Einstellungen.
    datenAnfrageErledigen(a.id, "erledigt", admin, notiz, geprueft ?? undefined)
    toast.success("Konto gelöscht", { description: `${name} wurde verständigt. Der Vorgang steht im Protokoll.` })
  }

  function schliessen() {
    datenAnfrageErledigen(a.id, "abgelehnt", admin, person?.elternOk ? "Nicht mehr nötig: Die Zustimmung liegt schon vor." : "Nicht mehr nötig: Die Altersfrage wurde inzwischen mit „14 oder älter“ beantwortet.")
    toast("Anfrage geschlossen", { description: `Für ${name} ändert sich nichts. Der Vorgang steht im Protokoll.` })
  }

  function ablehnen() {
    datenAnfrageErledigen(a.id, "abgelehnt", admin, notiz, geprueft ?? undefined)
    toast(eltern ? "Zustimmung als abgelehnt eingetragen" : a.art === "widerspruch" ? "Widerspruch abgelehnt" : "Anfrage abgelehnt", { description: eltern ? `${name} kann sich weiter nur umsehen.` : `${name} liest deine Begründung unter „Meine Daten“.` })
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <Schritt nr={1} titel={eltern ? "Formular prüfen" : "Identität prüfen"}>
        {hinfaellig ? (
          <Hinweis art="info" titel="Diese Anfrage wird nicht mehr gebraucht">
            <p>
              {person?.elternOk
                ? `Für ${name} liegt die Zustimmung der Erziehungsberechtigten schon vor.`
                : `${name} hat die Altersfrage inzwischen mit „14 oder älter“ beantwortet und kann die App normal nutzen. Prüf im Schulkonto, ob das stimmt.`}{" "}
              Du kannst die Anfrage schließen, ohne eine Zustimmung einzutragen.
            </p>
            <div>
              <Button type="button" variant="outline" className="mt-1" onClick={schliessen}>
                <Check />
                Anfrage schließen
              </Button>
            </div>
          </Hinweis>
        ) : null}
        {eltern ? (
          <>
            <p className="text-small text-muted-foreground">
              {hinfaellig
                ? `Als die Anfrage entstand, hat ${name} angegeben, noch nicht 14 zu sein.`
                : `${name} hat angegeben, noch nicht 14 zu sein. Buchen, Schreiben und Anmelden bleiben gesperrt, bis die Erziehungsberechtigten zugestimmt haben.`}
            </p>
            <label className="flex cursor-pointer items-start gap-3 rounded-tile bg-vertieft/70 p-3.5 ring-1 ring-linie/70 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              <input type="checkbox" checked={geprueft === "formular"} onChange={(e) => setGeprueft(e.target.checked ? "formular" : null)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
              <span className="text-small">
                <span className="font-bold">Das unterschriebene Formular liegt im Sekretariat vor.</span> <span className="text-muted-foreground">Unterschrift und Name des Kindes sind geprüft.</span>
              </span>
            </label>
          </>
        ) : (
          <fieldset className="grid grid-cols-1 gap-2">
            <legend className="mb-2 text-small text-muted-foreground">Stell sicher, dass die Anfrage wirklich von {name} kommt. Wie wurde das geprüft?</legend>
            <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
              {pruefWege.map((k) => (
                <label
                  key={k}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[12px] border-2 px-3 py-2 text-small font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    geprueft === k ? "border-marke bg-marke-hell text-marke-tief" : "border-linie bg-card"
                  )}
                >
                  <input type="radio" name={`${id}-identitaet`} className="sr-only" checked={geprueft === k} onChange={() => setGeprueft(k)} />
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-[6px] border-2", geprueft === k ? "border-marke bg-marke text-primary-foreground" : "border-linie")} aria-hidden="true">
                    {geprueft === k ? <Check className="size-3.5" /> : null}
                  </span>
                  {pruefWegText[k]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </Schritt>

      <Schritt nr={2} titel={schrittZwei[a.art]}>
        {a.art === "auskunft" ? (
          <>
            <p className="text-small text-muted-foreground">
              {name} sieht das vollständige Datenpaket jederzeit selbst unter „Meine Daten“ und kann es dort als Datei herunterladen. Du siehst hier eine Übersicht ohne den Wortlaut von
              Nachrichten, ohne Themen und Absagegründe und ohne die Privatsphäre-Einstellungen.
            </p>
            <Button type="button" variant="outline" className="w-fit" onClick={() => setPaketOffen(true)}>
              <Eye />
              Datenpaket ansehen
            </Button>
          </>
        ) : a.art === "loeschung" ? (
          <LoeschVorschau d={d} a={a} kommende={kommende.length} anmeldungen={anmeldungen.length} />
        ) : a.art === "berichtigung" ? (
          <Hinweis art="info" titel="Name und Klasse kommen vom Schulkonto">
            <p>
              In der App lässt sich beides nicht ändern. Korrigiere die Angabe im Schulkonto (oder bitte die Schul-IT darum). Die App übernimmt sie bei der nächsten Anmeldung. Frag bei {name}{" "}
              nach, falls unklar ist, was nicht stimmt.
            </p>
          </Hinweis>
        ) : a.art === "einschraenkung" ? (
          <>
            <p className="text-small text-muted-foreground">
              {name} verlangt, dass die Daten vorerst nicht weiter verwendet werden (Art. 18 DSGVO). Das steht {name} zu, solange eine Berichtigung oder ein Widerspruch geprüft wird, oder wenn
              die Daten eigentlich gelöscht werden müssten, {name} sie aber noch braucht. Frag nach, wenn der Grund unklar ist.
            </p>
            <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
              <Kasten titel="Das heißt „eingeschränkt“">
                <li>Die Daten bleiben gespeichert, werden aber nicht mehr verwendet.</li>
                <li>Ein Tutor-Profil steht nicht mehr in der Suche, es gibt keine neuen Termine und Nachrichten.</li>
                <li>Automatische Löschfristen ruhen so lange.</li>
              </Kasten>
              <Kasten titel="Deine Aufgaben">
                <li>
                  Kommende Termine von {name} klären (derzeit {kommende.length}).
                </li>
                <li>{name} verständigen, bevor die Einschränkung wieder aufgehoben wird (Art. 18 Abs. 3).</li>
              </Kasten>
            </div>
            <ImPrototyp>
              Mit „Einschränkung eintragen“ wird nur deine Antwort gespeichert und {name} verständigt. Das Konto und die Daten bleiben, wie sie sind. In der echten App markiert der Server
              das Konto: Profil aus der Suche, keine neuen Buchungen und Nachrichten, keine Löschung, bis du die Einschränkung aufhebst.
            </ImPrototyp>
          </>
        ) : a.art === "widerspruch" ? (
          <>
            <p className="text-small text-muted-foreground">
              {name} widerspricht der Verarbeitung der eigenen Daten (Art. 21 DSGVO). Die Schule darf sie dann nur weiter verwenden, wenn sie zwingende Gründe hat, die schwerer wiegen. Bis
              das geprüft ist, gelten die Daten als eingeschränkt (Art. 18 Abs. 1 lit. d).
            </p>
            <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
              <Kasten titel="Anerkennen heißt">
                <li>Die Schule verwendet die Daten von {name} in der App nicht weiter und löscht sie (Art. 17 Abs. 1 lit. c DSGVO).</li>
                <li>Ohne diese Daten lässt sich die App nicht nutzen: Das Konto endet wie bei einer Löschung. Sag {name} vorher, was das heißt.</li>
              </Kasten>
              <Kasten titel="Ablehnen heißt">
                <li>Nur mit einer Begründung, die {name} lesen kann.</li>
                <li>{name} kann sich danach bei der Datenschutzbehörde beschweren.</li>
              </Kasten>
            </div>
            <ImPrototyp>
              Mit „Widerspruch anerkennen“ wird nur deine Antwort gespeichert und {name} verständigt. Das Konto bleibt, wie es ist. In der echten App beendet der Server die Verarbeitung: Das
              Konto wird gesperrt und nach der Frist gelöscht, wie bei einer Löschung.
            </ImPrototyp>
          </>
        ) : (
          <p className="text-small text-muted-foreground">
            Mit „Zustimmung liegt vor“ wird {name} sofort freigeschaltet. Lehnen die Erziehungsberechtigten ab, trägst du das mit „Abgelehnt“ ein: Dann bleibt es beim Umsehen.
          </p>
        )}
      </Schritt>

      <Schritt nr={3} titel="Antworten">
        <Feld label={`Notiz für ${name} (freiwillig)`} hinweis={`${name} liest diese Notiz unter „Meine Daten“. Bitte keine Gesundheits- oder Familienangaben.`}>
          {(feldId) => <Textarea id={feldId} value={notiz} maxLength={300} rows={2} onChange={(e) => setNotiz(e.target.value)} placeholder={notizBeispiel[a.art]} />}
        </Feld>
        {geprueft === null ? (
          <p className="text-small font-semibold text-muted-foreground" role="status">
            {eltern ? "Bestätige zuerst in Schritt 1, dass das Formular vorliegt." : "Wähle zuerst in Schritt 1, wie die Identität geprüft wurde."}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {a.art === "loeschung" ? (
            <Button type="button" variant="gefahr" disabled={geprueft === null} onClick={() => setFrage("loeschen")}>
              <Trash2 />
              Löschen und erledigen
            </Button>
          ) : (
            <Button type="button" variant="success" disabled={geprueft === null} onClick={erledigen}>
              <Check />
              {erledigenKnopf[a.art]}
            </Button>
          )}
          <Button type="button" variant="destructive" onClick={() => setFrage("ablehnen")}>
            <Ban />
            {eltern ? "Abgelehnt" : "Ablehnen"}
          </Button>
        </div>
      </Schritt>

      <Dialog open={paketOffen} onOpenChange={setPaketOffen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Datenpaket von {name}</DialogTitle>
            <DialogDescription>Übersicht für die Verwaltung: ohne Wortlaut von Nachrichten, ohne Themen und Absagegründe, ohne Privatsphäre-Einstellungen.</DialogDescription>
          </DialogHeader>
          <DatenPaketVon d={d} personId={a.personId} fuerVerwaltung />
        </DialogContent>
      </Dialog>

      <Rueckfrage
        open={frage === "loeschen"}
        onOpenChange={(o) => setFrage(o ? "loeschen" : null)}
        titel={`Konto von ${name} löschen?`}
        text={`Das Konto wird sofort gesperrt und nach 30 Tagen endgültig gelöscht. ${
          kommende.length === 0 ? "" : kommende.length === 1 ? "Der kommende Termin wird abgesagt, die andere Person bekommt Bescheid. " : `Die ${kommende.length} kommenden Termine werden abgesagt, die anderen bekommen Bescheid. `
        }${anmeldungen.length > 0 ? "Plätze in Förderkursen werden frei, die Warteliste rückt nach. " : ""}Das lässt sich nicht rückgängig machen.`}
        bestaetigen="Konto löschen"
        gefaehrlich
        onBestaetigen={loeschen}
      />
      <Rueckfrage
        open={frage === "ablehnen"}
        onOpenChange={(o) => setFrage(o ? "ablehnen" : null)}
        titel={eltern ? "Zustimmung als abgelehnt eintragen?" : `${datenAnfrageArten[a.art]} ablehnen?`}
        text={
          eltern
            ? `${name} kann sich dann weiter nur umsehen. Eine spätere Zustimmung ist jederzeit möglich: Dafür legt die App eine neue Anfrage an, sobald ${name} die Datenschutz-Info neu bestätigt.`
            : a.art === "widerspruch"
              ? `Ablehnen darfst du nur, wenn die Schule zwingende Gründe hat, die Daten weiter zu verwenden (Art. 21 Abs. 1 DSGVO), oder wenn sich nicht klären lässt, ob der Widerspruch wirklich von ${name} kommt. ${name} liest deine Begründung.`
              : `Ablehnen darfst du nur mit einem guten Grund, zum Beispiel wenn sich nicht klären lässt, ob die Anfrage wirklich von ${name} kommt. ${name} liest deine Begründung.`
        }
        bestaetigen={eltern ? "Als abgelehnt eintragen" : a.art === "widerspruch" ? "Widerspruch ablehnen" : "Anfrage ablehnen"}
        gefaehrlich
        gesperrt={!eltern && notiz.trim().length < 10}
        onBestaetigen={ablehnen}
      >
        {eltern ? null : (
          <Feld label="Begründung" hinweis="Mindestens ein kurzer Satz. Bitte keine Gesundheits- oder Familienangaben.">
            {(feldId) => <Textarea id={feldId} value={notiz} maxLength={300} rows={3} onChange={(e) => setNotiz(e.target.value)} />}
          </Feld>
        )}
      </Rueckfrage>
    </div>
  )
}

function Kasten({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 content-start gap-2 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70">
      <p className="font-bold">{titel}</p>
      <ul className="grid list-disc grid-cols-1 gap-1 pl-5 text-small marker:text-marke">{children}</ul>
    </div>
  )
}

/** Ehrlicher Kasten: was der Prototyp bei dieser Antwort wirklich tut und was die echte App täte */
function ImPrototyp({ children }: { children: React.ReactNode }) {
  return (
    <Hinweis art="info" titel="Im Prototyp">
      <p>{children}</p>
    </Hinweis>
  )
}

/** Vor einer Löschung: was verschwindet und was aus gutem Grund bleibt */
function LoeschVorschau({ d, a, kommende, anmeldungen }: { d: Daten; a: DatenAnfrage; kommende: number; anmeldungen: number }) {
  // Nur zum Zählen, deshalb die Fassung ohne Inhalte
  const { zahlen, bewerbungen } = meineDaten(d, a.personId, "verwaltung")
  const minuten = gegebeneMinuten(d, a.personId)
  const zahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`
  const mitFoto = !!d.personen.find((p) => p.id === a.personId)?.foto
  const weg = [
    "Das Konto in der App: sofort gesperrt, nach 30 Tagen endgültig entfernt",
    ...(profilVon(d, a.personId) ? ["Das Tutor-Profil (verschwindet sofort aus der Suche)"] : []),
    ...(mitFoto ? ["Das Profilfoto (sofort, für alle)"] : []),
    "Avatar, Privatsphäre-Einstellungen und die Kenntnisnahme der Datenschutz-Info",
    `${zahl(zahlen.termine, "Termin", "Termine")}${kommende > 0 ? `, davon ${zahl(kommende, "kommender, der vorher abgesagt wird", "kommende, die vorher abgesagt werden")}` : ""}`,
    `${zahl(zahlen.eigeneNachrichten, "eigene Nachricht", "eigene Nachrichten")} in ${zahl(zahlen.unterhaltungen, "Unterhaltung", "Unterhaltungen")}`,
    ...(anmeldungen > 0 ? [`${zahl(anmeldungen, "Anmeldung", "Anmeldungen")} zu Förderkursen (die Warteliste rückt nach)`] : []),
    ...(bewerbungen.length > 0 ? [zahl(bewerbungen.length, "Tutor-Bewerbung", "Tutor-Bewerbungen")] : []),
    ...(zahlen.benachrichtigungen > 0 ? [zahl(zahlen.benachrichtigungen, "Benachrichtigung", "Benachrichtigungen")] : []),
  ]
  const bleibt: [was: string, warum: string][] = [
    ...(minuten > 0 ? ([[`Die Summe der gegebenen Stunden je Schuljahr (derzeit ${stundenText(minuten)} Stunden), ohne einzelne Termine`, "weil ein ausgestelltes Zertifikat gültig bleiben soll."]] as [string, string][]) : []),
    ["Der Eintrag im Protokoll, dass diese Anfrage erledigt wurde", "weil die Schule nachweisen muss, dass sie geantwortet hat."],
    ["Name und Klasse im Schulkonto", "weil das Schulkonto nicht zu dieser App gehört. Es wird nur hier gelöscht."],
  ]
  return (
    <>
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
        <div className="grid grid-cols-1 content-start gap-2 rounded-tile bg-rosa/50 p-4">
          <p className="flex items-center gap-2 font-bold">
            <Trash2 className="size-4 text-[#b42339] dark:text-foreground" aria-hidden="true" />
            Das wird gelöscht
          </p>
          <ul className="grid list-disc grid-cols-1 gap-1 pl-5 text-small">
            {weg.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-1 content-start gap-2 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70">
          <p className="flex items-center gap-2 font-bold">
            <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
            Das bleibt, weil …
          </p>
          <ul className="grid list-disc grid-cols-1 gap-1 pl-5 text-small">
            {bleibt.map(([was, warum]) => (
              <li key={was}>
                <span className="font-semibold">{was},</span> {warum}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Hinweis art="info" titel="Im Prototyp">
        <p>
          Das Konto wird als „deaktiviert“ markiert, kommende Termine werden abgesagt und Kursplätze freigegeben. Profilfoto, selbst gestaltete Figur, Privatsphäre-Einstellungen und
          Kenntnisnahme werden aus dem Speicher entfernt. Die erfundenen Beispieldaten selbst bleiben Teil des Programms.
        </p>
      </Hinweis>
    </>
  )
}
