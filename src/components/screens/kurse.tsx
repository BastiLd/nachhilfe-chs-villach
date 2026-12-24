"use client"

// Förderkurse aus Sicht der Schülerinnen und Schüler: Kurse für die eigene Klasse ansehen,
// anmelden (oder auf die Warteliste), abmelden, der Lehrperson schreiben.
// Die Karte (`KursKarte`) zeigt auch die Vorschau im Kurs-Formular, damit Lehrpersonen genau das sehen,
// was später bei den Schülerinnen und Schülern steht.

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { BookOpen, CalendarClock, Check, ChevronDown, LogOut, MapPin, MessageCircle, Plus, UserRound, Users, UsersRound } from "lucide-react"
import { toast } from "sonner"

import { Hinweis, Leer, Rueckfrage, Segmente } from "@/components/bausteine"
import { jubeln } from "@/components/bewegung/jubel"
import { DatumBlock, FachTag, StatusBadge, SymbolKachel } from "@/components/ds"
import { fachBild } from "@/components/fach-zeichen"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { elternOkOffen, istBelegt, kursBelegung, kurseFuerSchueler, kurseGeplantFuer, meineAnmeldung, naechsterKursTermin, personVon, vollerName } from "@/lib/abfragen"
import { kursAbmelden, kursAnmelden, kursNachruecken } from "@/lib/aktionen"
import { fachFarbKlasse, fachFarbe } from "@/lib/data-design"
import { datumKurz, relativerTag, zeitspanne, type ISODatum } from "@/lib/dates"
import type { Daten, Kurs, KursTermin } from "@/lib/modell"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Gemeinsames für alle Kurs-Screens
// ---------------------------------------------------------------------------

/** „4AK, 4BK“ oder „alle Klassen“ */
export function klassenText(klassen: string[]) {
  return klassen.length ? klassen.join(", ") : "alle Klassen"
}

/** Warteliste eines Kurses in der Reihenfolge, in der nachgerückt wird (wer zuerst da war, kommt zuerst) */
export function wartelisteVon(d: Daten, kursId: string) {
  return d.anmeldungen.filter((a) => a.kursId === kursId && a.status === "warteliste").sort((a, b) => a.am.localeCompare(b.am))
}

/**
 * Zustand für eine Rückfrage zu einem Eintrag. Der Eintrag bleibt beim Schließen stehen,
 * damit Titel und Text nicht verschwinden, während das Fenster ausblendet.
 */
export function useFrage<T>() {
  const [zustand, setZustand] = useState<{ ziel: T | null; offen: boolean }>({ ziel: null, offen: false })
  return {
    ziel: zustand.ziel,
    offen: zustand.offen,
    oeffnen: (ziel: T) => setZustand({ ziel, offen: true }),
    setOffen: (offen: boolean) => setZustand((z) => ({ ...z, offen })),
  }
}

/** Inhalt weich auf- und zuklappen */
export function Einklappen({ offen, children, className }: { offen: boolean; children: React.ReactNode; className?: string }) {
  return (
    <AnimatePresence initial={false}>
      {offen ? (
        <motion.div
          key="inhalt"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 40 }}
          className={cn("overflow-hidden", className)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

const gruenText = "text-gut-text"
const rotText = "text-schlecht-text"

/** Balken „9 von 12 Plätzen belegt“; die Zahl steht immer als Text daneben */
export function Belegung({ angemeldet, plaetze, warteliste = 0, className }: { angemeldet: number; plaetze: number; warteliste?: number; className?: string }) {
  const gesamt = Math.max(1, plaetze)
  const frei = Math.max(0, gesamt - angemeldet)
  const voll = frei === 0
  return (
    <div className={cn("grid grid-cols-1 gap-1.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-small">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <Users className="size-4" aria-hidden="true" />
          {angemeldet} von {gesamt} Plätzen belegt
        </span>
        <span className={cn("font-bold", voll ? rotText : gruenText)}>{voll ? "voll" : `${frei} frei`}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-[5px] bg-vertieft" aria-hidden="true">
        <motion.div
          className={cn("h-full origin-left rounded-[5px]", voll ? "bg-schlecht" : "bg-marke")}
          initial={false}
          animate={{ scaleX: Math.min(1, angemeldet / gesamt) }}
          transition={{ type: "spring", stiffness: 160, damping: 22 }}
        />
      </div>
      {warteliste > 0 ? (
        <p className="text-xs text-muted-foreground">
          {warteliste} {warteliste === 1 ? "Person" : "Personen"} auf der Warteliste
        </p>
      ) : null}
    </div>
  )
}

/** Alle Termine eines Kurses: vergangene blass, abgesagte durchgestrichen mit „entfällt“ */
export function TerminListe({ termine, heute, className }: { termine: KursTermin[]; heute: ISODatum; className?: string }) {
  const naechster = termine.find((t) => t.datum >= heute && !t.abgesagt)
  return (
    <ul className={cn("grid grid-cols-1 divide-y divide-linie/70", className)}>
      {termine.map((t) => {
        const vorbei = t.datum < heute
        return (
          <li key={`${t.datum}-${t.von}`} className="flex min-h-9 items-center justify-between gap-3 py-1.5 text-small">
            {/* Umbruch nur zwischen Tag und Uhrzeit, nie mitten in „15:00–16:30“ */}
            <span className={cn("flex flex-wrap gap-x-2 tabular-nums", (vorbei || t.abgesagt) && "text-muted-foreground")}>
              <span className={cn("font-bold whitespace-nowrap", t.abgesagt && "line-through decoration-2")}>{datumKurz(t.datum)}</span>
              <span className={cn("font-medium whitespace-nowrap", t.abgesagt && "line-through decoration-2")}>{zeitspanne(t.von, t.bis)}</span>
            </span>
            {t.abgesagt ? (
              <span className={cn("shrink-0 rounded-[8px] bg-schlecht/12 px-2 py-0.5 text-xs font-bold", rotText)}>entfällt</span>
            ) : vorbei ? (
              <span className="shrink-0 text-xs text-muted-foreground">vorbei</span>
            ) : t === naechster ? (
              <span className="shrink-0 rounded-[8px] bg-marke-hell px-2 py-0.5 text-xs font-bold text-marke-tief">nächster</span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Die Kurs-Karte
// ---------------------------------------------------------------------------

export type KursStatus = { art: "angemeldet" } | { art: "warteliste"; platz: number }

type KartenKurs = Pick<Kurs, "titel" | "fach" | "beschreibung" | "raum" | "plaetze" | "klassen" | "termine">

export function KursKarte({
  kurs,
  lehrperson,
  heute,
  belegung,
  status,
  vorschau = false,
  children,
}: {
  kurs: KartenKurs
  /** Voller Name der Lehrperson */
  lehrperson: string
  heute: ISODatum
  belegung: { angemeldet: number; warteliste: number }
  /** Eigener Stand: angemeldet oder Platz auf der Warteliste */
  status?: KursStatus
  /** Vorschau im Formular: Terminliste immer offen, nichts zum Anklicken */
  vorschau?: boolean
  /** Knöpfe am Fuß der Karte */
  children?: React.ReactNode
}) {
  const [alleOffen, setAlleOffen] = useState(false)
  const naechster = naechsterKursTermin(kurs as Kurs, heute)
  const mehrere = kurs.termine.length > 1

  return (
    <article data-neigung="" className="flex h-full flex-col overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
      <div data-buehne="" className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3.5 p-5 pb-4 text-tinte", fachFarbKlasse[fachFarbe(kurs.fach)])}>
        <SymbolKachel icon={fachBild[kurs.fach] ?? BookOpen} ton="karte" mass="gross" />
        <div className="grid grid-cols-1 gap-1.5">
          <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
            <FachTag fach={kurs.fach || "Fach"} className="bg-card/75" />
            <AnimatePresence mode="popLayout" initial={false}>
              {status ? (
                <motion.span
                  key={status.art}
                  className="inline-flex"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 20 }}
                >
                  <StatusBadge status={status.art} label={status.art === "warteliste" ? `Warteliste · Platz ${status.platz}` : "Angemeldet"} className="bg-card/85" />
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
          <h2 className="font-heading text-h2 text-balance break-words">{kurs.titel || "Titel des Kurses"}</h2>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        {kurs.beschreibung ? <p className="break-words whitespace-pre-line">{kurs.beschreibung}</p> : null}

        <ul className="grid grid-cols-1 gap-2 text-small">
          <li className="flex items-center gap-2">
            <UserRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">Lehrperson: </span>
            {lehrperson}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">Ort: </span>
            {kurs.raum || "Raum folgt"}
          </li>
          <li className="flex items-start gap-2">
            <UsersRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Für {klassenText(kurs.klassen)}</span>
          </li>
        </ul>

        <div className="grid grid-cols-1 gap-1 rounded-tile bg-vertieft p-3">
          <div className="flex items-center gap-3">
            {naechster ? <DatumBlock datum={naechster.datum} className="bg-card" /> : null}
            <div className="grid grid-cols-1 gap-0.5">
              <p className="text-label text-muted-foreground uppercase">{mehrere || !naechster ? "Nächster Termin" : "Termin"}</p>
              {naechster ? (
                <p className="font-bold">
                  {relativerTag(naechster.datum, heute)}, {zeitspanne(naechster.von, naechster.bis)}
                </p>
              ) : (
                <p className="font-bold">{kurs.termine.length ? "Kein weiterer Termin geplant" : "Noch kein Termin gewählt"}</p>
              )}
            </div>
          </div>
          {mehrere ? (
            vorschau ? (
              <TerminListe termine={kurs.termine} heute={heute} className="mt-2 border-t border-linie/70 pt-1" />
            ) : (
              <>
                <button
                  type="button"
                  aria-expanded={alleOffen}
                  onClick={() => setAlleOffen((o) => !o)}
                  className="mt-1 flex h-10 items-center justify-between gap-2 rounded-[10px] px-2 text-small font-bold text-marke-tief outline-none hover:bg-card/70 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {alleOffen ? "Weniger anzeigen" : `Alle ${kurs.termine.length} Termine anzeigen`}
                  <ChevronDown className={cn("size-4 transition-transform duration-500 ease-feder", alleOffen && "rotate-180")} aria-hidden="true" />
                </button>
                <Einklappen offen={alleOffen}>
                  <TerminListe termine={kurs.termine} heute={heute} className="px-2" />
                </Einklappen>
              </>
            )
          ) : null}
        </div>

        <Belegung angemeldet={belegung.angemeldet} plaetze={kurs.plaetze} warteliste={belegung.warteliste} />

        {children ? <div className="mt-auto grid grid-cols-1 gap-2 pt-1">{children}</div> : null}
      </div>
    </article>
  )
}

// ---------------------------------------------------------------------------
// Der Screen
// ---------------------------------------------------------------------------

type Filter = "alle" | "angemeldet"

export function KurseScreen() {
  const { ich, daten: d } = useAnsicht()
  const [filter, setFilter] = useState<Filter>("alle")
  const abmelden = useFrage<{ kurs: Kurs; art: KursStatus["art"] }>()
  const konflikt = useFrage<Kurs>()

  if (!d.einstellungen.module.foerderkurse) {
    return (
      <Leer
        icon={BookOpen}
        titel="Förderkurse sind gerade ausgeschaltet"
        text="Deine Schule bietet im Moment keine Förderkurse über die App an. Nachhilfe bei Tutorinnen und Tutoren kannst du weiterhin buchen."
      >
        <Button asChild>
          <Link href="/tutoren">Tutoren finden</Link>
        </Button>
      </Leer>
    )
  }

  // Unter 14 ohne Okay der Eltern: ansehen ja, anmelden und schreiben nein
  const gesperrt = elternOkOffen(d, ich)
  const chatAn = d.einstellungen.module.chat
  const klasse = personVon(d, ich)?.klasse
  const lehrpersonName = (k: Kurs) => vollerName(personVon(d, k.lehrpersonId))

  // Die Schule legt fest, wie viele Tage vor dem ersten Termin ein Kurs erscheint.
  // Wer schon angemeldet ist, sieht seinen Kurs immer.
  const tageVorher = d.einstellungen.regeln.kurseSichtbarTage
  const fuerMich = kurseFuerSchueler(d, ich)
  // Geplante Kurse, die noch nicht freigeschaltet sind: nur die Tage, ohne Titel
  const bald = kurseGeplantFuer(d, ich)
  const baldText = bald.length ? `Ab ${datumKurz(bald[0])} siehst du ${bald.length === 1 ? "ihn" : "den nächsten"} hier und kannst dich anmelden. Deine Schule zeigt Förderkurse ${tageVorher} Tage vor dem ersten Termin.` : ""

  const eintraege = fuerMich
    .map((kurs) => {
      const eigene = meineAnmeldung(d, kurs.id, ich)
      const naechster = naechsterKursTermin(kurs, d.heute)
      const status: KursStatus | undefined =
        eigene?.status === "angemeldet"
          ? { art: "angemeldet" }
          : eigene?.status === "warteliste"
            ? { art: "warteliste", platz: wartelisteVon(d, kurs.id).findIndex((a) => a.id === eigene.id) + 1 }
            : undefined
      return { kurs, status, naechster, belegung: kursBelegung(d, kurs.id) }
    })
    .sort((a, b) => {
      const zeit = (t?: KursTermin) => (t ? t.datum + t.von : "9999")
      return zeit(a.naechster).localeCompare(zeit(b.naechster)) || a.kurs.titel.localeCompare(b.kurs.titel, "de")
    })

  const meine = eintraege.filter((e) => e.status)
  const sichtbar = filter === "angemeldet" ? meine : eintraege

  // Abgesagte Kurse, für die ich angemeldet war: kurz sagen, dass sie nicht stattfinden
  const abgesagte = d.kurse.filter((k) => k.status === "abgesagt" && k.termine.some((t) => t.datum >= d.heute) && meineAnmeldung(d, k.id, ich))

  /** Kurstermine, zu denen ich schon etwas anderes habe (Nachhilfe oder ein anderer Kurs) */
  function ueberschneidungen(kurs: Kurs) {
    return kurs.termine.filter((t) => !t.abgesagt && t.datum >= d.heute && istBelegt(d, ich, t.datum, t.von, t.bis))
  }

  /** Erst prüfen: Gibt es Überschneidungen, fragen wir nach, statt still doppelt zu buchen */
  function anmeldenPruefen(kurs: Kurs) {
    if (ueberschneidungen(kurs).length) konflikt.oeffnen(kurs)
    else anmelden(kurs)
  }

  function anmelden(kurs: Kurs) {
    const neu = kursAnmelden(kurs.id, ich)
    if (neu === "angemeldet") {
      jubeln()
      toast.success(`Du bist bei „${kurs.titel}“ dabei`, { description: "Die Termine stehen jetzt in deinem Kalender." })
    } else if (neu === "warteliste") {
      toast.success("Du stehst auf der Warteliste", { description: "Wird ein Platz frei, rückst du automatisch nach und bekommst Bescheid." })
    }
  }

  /** Von der Warteliste auf einen freien Platz wechseln (wenn die Lehrperson Plätze dazugegeben hat) */
  function platzNehmen(kurs: Kurs) {
    // Ohne Okay der Eltern würde die neue Anmeldung abgelehnt: dann lieber den Wartelisten-Platz behalten
    if (gesperrt) return
    // Dieselbe Aktion wie „Nachrücken lassen“ bei der Lehrperson: Freie Plätze gehen der Reihe nach an die
    // Warteliste. Die Anmeldung bleibt dieselbe (kein Ab- und Neuanmelden, keine zweite Meldung an die Lehrperson).
    if (kursNachruecken(kurs.id, ich).includes(ich)) {
      jubeln()
      toast.success(`Du bist bei „${kurs.titel}“ dabei`, { description: "Die Termine stehen jetzt in deinem Kalender." })
    } else {
      toast.info("Der Platz war gerade wieder weg", { description: "Du stehst weiter auf der Warteliste." })
    }
  }

  // Der Stand wird beim Öffnen gemerkt: So bleibt der Text gleich, während das Fenster nach dem Abmelden ausblendet
  const ziel = abmelden.ziel?.kurs
  const zielStatus = abmelden.ziel?.art

  return (
    // @container: Die Zahl der Spalten richtet sich nach dem Platz neben der Seitenleiste, nicht nach dem Fenster
    <div className="@container grid grid-cols-1 gap-klein">
      {gesperrt ? (
        <Hinweis art="achtung" titel="Anmelden geht noch nicht">
          <p>Für Anmeldungen und Nachrichten fehlt noch das Okay deiner Eltern. Umsehen kannst du dich schon jetzt, und abmelden geht immer.</p>
        </Hinweis>
      ) : null}

      {abgesagte.length ? (
        <Hinweis art="achtung" titel={abgesagte.length === 1 ? "Ein Kurs wurde abgesagt" : "Kurse wurden abgesagt"}>
          <ul className="grid grid-cols-1 gap-0.5">
            {abgesagte.map((k) => (
              <li key={k.id}>
                „{k.titel}“ bei {vollerName(personVon(d, k.lehrpersonId))} findet nicht mehr statt.
              </li>
            ))}
          </ul>
        </Hinweis>
      ) : null}

      <Segmente
        label="Kurse filtern"
        aktiv={filter}
        onChange={setFilter}
        werte={[
          { key: "alle", label: "Für mich", zahl: eintraege.length },
          { key: "angemeldet", label: "Angemeldet", zahl: meine.length },
        ]}
      />

      {sichtbar.length ? (
        <ul className="grid grid-cols-1 gap-klein @xl:grid-cols-2 @6xl:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {sichtbar.map(({ kurs, status, belegung }) => {
              const frei = Math.max(0, kurs.plaetze - belegung.angemeldet)
              const voll = frei === 0
              // Es gibt freie Plätze, obwohl ich warte (die Lehrperson hat Plätze dazugegeben): Ich darf nachrücken, wenn ich weit genug vorne stehe
              const platzFrei = status?.art === "warteliste" && status.platz <= frei
              return (
                <motion.li
                  key={kurs.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                >
                  <KursKarte kurs={kurs} lehrperson={lehrpersonName(kurs)} heute={d.heute} belegung={belegung} status={status}>
                    {!status && voll ? (
                      <p className="text-small text-muted-foreground">Alle Plätze sind belegt. Auf der Warteliste rückst du automatisch nach, sobald ein Platz frei wird.</p>
                    ) : null}
                    {platzFrei ? (
                      <p className="text-small font-medium">
                        {gesperrt
                          ? "Ein Platz ist frei. Nehmen kannst du ihn, sobald deine Eltern zugestimmt haben. Bis dahin bleibt dein Platz auf der Warteliste."
                          : "Für dich ist ein Platz frei geworden. Mit „Platz nehmen“ bist du fix dabei."}
                      </p>
                    ) : status?.art === "warteliste" ? (
                      <p className="text-small text-muted-foreground">
                        {status.platz === 1 ? "Du stehst ganz vorne" : status.platz === 2 ? "Vor dir wartet noch 1 Person" : `Vor dir warten noch ${status.platz - 1} Personen`}. Wird ein Platz frei, rückst du
                        automatisch nach und bekommst Bescheid.
                      </p>
                    ) : null}
                    {/* Die Hauptaktion nimmt den Platz, „Nachricht“ bleibt kurz daneben: So sehen alle Karten gleich aus,
                        und am Handy rutscht höchstens ein dritter Knopf in die nächste Zeile */}
                    <div className="flex flex-wrap gap-2">
                      {platzFrei ? (
                        // Eigene Zeile über den anderen Knöpfen: Das ist jetzt das Wichtigste auf der Karte
                        <Button className="basis-full" disabled={gesperrt} onClick={() => platzNehmen(kurs)}>
                          <Check />
                          Platz nehmen
                        </Button>
                      ) : null}
                      {status ? (
                        <Button variant="outline" className="flex-1 basis-36" onClick={() => abmelden.oeffnen({ kurs, art: status.art })}>
                          <LogOut />
                          {status.art === "warteliste" ? "Warteliste verlassen" : "Abmelden"}
                        </Button>
                      ) : (
                        <Button variant={voll ? "outline" : "default"} className="flex-1 basis-36" disabled={gesperrt} onClick={() => anmeldenPruefen(kurs)}>
                          <Plus />
                          {voll ? "Auf die Warteliste" : "Anmelden"}
                        </Button>
                      )}
                      {chatAn ? (
                        gesperrt ? (
                          <Button variant="secondary" disabled aria-label={`Nachricht an ${lehrpersonName(kurs)}`}>
                            <MessageCircle />
                            Nachricht
                          </Button>
                        ) : (
                          <Button asChild variant="secondary">
                            <Link href={`/nachrichten?mit=${encodeURIComponent(kurs.lehrpersonId)}`} aria-label={`Nachricht an ${lehrpersonName(kurs)}`}>
                              <MessageCircle />
                              Nachricht
                            </Link>
                          </Button>
                        )
                      ) : null}
                    </div>
                  </KursKarte>
                </motion.li>
              )
            })}
            {/* Was noch kommt, steht als letzte Kachel neben den Kursen */}
            {bald.length && filter === "alle" ? (
              <motion.li key="bald" layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
                <Leer icon={CalendarClock} farbe="himmel" ebene="h2" titel={bald.length === 1 ? "Ein weiterer Kurs ist geplant" : `${bald.length} weitere Kurse sind geplant`} text={baldText} className="h-full justify-center" />
              </motion.li>
            ) : null}
          </AnimatePresence>
        </ul>
      ) : filter === "angemeldet" ? (
        <Leer icon={BookOpen} titel="Du bist für keinen Kurs angemeldet" text="Schau bei „Für mich“ nach: Dort stehen alle Kurse, die für deine Klasse offen sind.">
          {eintraege.length ? (
            <Button variant="outline" onClick={() => setFilter("alle")}>
              Kurse für mich zeigen
            </Button>
          ) : null}
        </Leer>
      ) : bald.length ? (
        <Leer icon={CalendarClock} farbe="himmel" titel={bald.length === 1 ? "Der nächste Kurs ist schon geplant" : `${bald.length} Kurse sind schon geplant`} text={baldText}>
          <Button asChild variant="outline">
            <Link href="/tutoren">Tutoren finden</Link>
          </Button>
        </Leer>
      ) : (
        <Leer
          icon={BookOpen}
          titel="Gerade gibt es keinen Förderkurs für dich"
          text={`Sobald eine Lehrperson einen Kurs ${klasse ? `für die ${klasse}` : "für deine Klasse"} anlegt, bekommst du Bescheid.`}
        >
          <Button asChild variant="outline">
            <Link href="/tutoren">Tutoren finden</Link>
          </Button>
        </Leer>
      )}

      <Hinweis art="datenschutz" titel="Wer sieht, dass du angemeldet bist?">
        <p>Nur die Lehrperson des Kurses und die Verwaltung. Andere Schülerinnen und Schüler sehen bloß, wie viele Plätze belegt sind.</p>
      </Hinweis>

      <Rueckfrage
        open={abmelden.offen}
        onOpenChange={abmelden.setOffen}
        icon={LogOut}
        titel={zielStatus === "warteliste" ? "Warteliste verlassen?" : `Von „${ziel?.titel ?? ""}“ abmelden?`}
        text={
          zielStatus === "warteliste"
            ? `Du gibst deinen Platz auf der Warteliste für „${ziel?.titel ?? ""}“ auf.`
            : "Dein Platz wird frei. Wartet schon jemand, rückt die Person sofort nach."
        }
        bestaetigen={zielStatus === "warteliste" ? "Warteliste verlassen" : "Abmelden"}
        gefaehrlich
        onBestaetigen={() => {
          if (!ziel) return
          kursAbmelden(ziel.id, ich)
          toast.success(zielStatus === "warteliste" ? "Du stehst nicht mehr auf der Warteliste" : `Von „${ziel.titel}“ abgemeldet`)
        }}
      />
      <Rueckfrage
        open={konflikt.offen}
        onOpenChange={konflikt.setOffen}
        icon={CalendarClock}
        ton="butter"
        titel="Da hast du schon etwas vor"
        text={
          konflikt.ziel
            ? `Zu ${ueberschneidungen(konflikt.ziel).length === 1 ? "diesem Termin" : "diesen Terminen"} von „${konflikt.ziel.titel}“ hast du schon etwas anderes eingetragen: ${ueberschneidungen(konflikt.ziel)
                .map((t) => `${datumKurz(t.datum)}, ${zeitspanne(t.von, t.bis)}`)
                .join("; ")}. Du kannst dich trotzdem anmelden und dann einen der Termine verschieben.`
            : undefined
        }
        bestaetigen="Trotzdem anmelden"
        onBestaetigen={() => {
          if (konflikt.ziel) anmelden(konflikt.ziel)
        }}
      />
    </div>
  )
}
