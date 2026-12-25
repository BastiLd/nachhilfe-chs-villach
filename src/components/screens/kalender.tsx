"use client"

// Kalender der aktuellen Person: Nachhilfe-Termine, eigene Stunden als Tutor, Förderkurse und offene Anfragen.
// Alles kommt aus dem Bestand (kalenderEintraege); Woche und Monat lassen sich wirklich blättern.
// Breite Ansicht: Wochenraster mit Uhrzeiten. Schmale Ansicht (Handy): Liste nach Tagen, nichts zum Querscrollen.

import { useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight, Clock, Hourglass, MapPin, Presentation, UserRound, UsersRound, Video } from "lucide-react"

import { Leer, Segmente } from "@/components/bausteine"
import { FachTag, Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { gegenueber, kalenderEintraege, nameFuer, personVon, terminGruppe, vollerName, type KalenderEintrag } from "@/lib/abfragen"
import { fachFarbKlasse, fachFarbe, fachInfo } from "@/lib/data-design"
import {
  datumKurz,
  datumLang,
  datumTeile,
  dauerText,
  kalenderwoche,
  minutenZwischen,
  monatName,
  monatsRaster,
  montagVon,
  plusMonate,
  plusTage,
  relativerTag,
  schulBasis,
  schulfrei,
  schulwoche,
  tageZwischen,
  wochentagLang,
  wochentagNr,
  zeitspanne,
  type ISODatum,
  type Uhrzeit,
} from "@/lib/dates"
import type { Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

const PRO_STUNDE = 72

type Art = KalenderEintrag["art"]

const artLabel: Record<Art, string> = {
  termin: "Nachhilfe",
  unterricht: "Du unterrichtest",
  kurs: "Förderkurs",
  anfrage: "Anfrage offen",
}

const streifen =
  "bg-[repeating-linear-gradient(135deg,transparent_0_8px,rgb(255_255_255/0.5)_8px_14px)] dark:bg-[repeating-linear-gradient(135deg,transparent_0_8px,rgb(255_255_255/0.08)_8px_14px)]"

/** Schulfreie Tage (Ferien, Feiertage): leise schraffiert, damit ein leerer Tag sich selbst erklärt */
const freiMuster = "repeating-linear-gradient(135deg, transparent 0 7px, var(--ds-linie) 7px 8px)"

/** Farbe und Muster eines Eintrags: Fachfarbe, eigene Stunden in Markenfarbe, Kurse gestreift, Anfragen gestrichelt */
function eintragStil(e: Pick<KalenderEintrag, "art" | "fach">) {
  if (e.art === "unterricht") return "bg-marke text-primary-foreground"
  if (e.art === "anfrage") return "border-2 border-dashed border-achtung bg-card text-foreground"
  return cn(fachFarbKlasse[fachFarbe(e.fach)], "text-foreground", e.art === "kurs" && streifen)
}

const zielText: Record<string, string> = {
  "/buchungen": "Zu meinen Buchungen",
  "/sessions": "Zu meinen Sessions",
  "/kurse": "Zum Kursangebot",
  "/lehrer/kurse": "Zu meinen Förderkursen",
}

const stunden = (zeit: Uhrzeit) => {
  const [h, m] = zeit.split(":").map(Number)
  return h + m / 60
}

/** „30. Nov.“ */
const tagMonat = (iso: ISODatum) => datumKurz(iso).split(", ")[1]

/**
 * Inhalt eines Kästchens im Wochenraster. In der schmalen Spalte bliebe von einem ganzen Satz wie „Rechnungswesen
 * mit Paul“ nur „Rechnungs-wesen mit…“ übrig, also ohne den Namen. Darum steht zuerst, worum es geht (der Name
 * oder der Kurs), darunter das Fach in der kurzen Form („Mathe“), davor ein kleines Zeichen für die Art. Die Art
 * zeigt auch der Stil des Kästchens (gefüllt, gestreift, gestrichelt; siehe Legende). Der volle Titel steht in
 * „Details“ und im Namen für Screenreader.
 */
function rasterTeile(e: KalenderEintrag): { kopf: string; fach: string } {
  const fach = fachInfo[e.fach]?.kurz ?? e.fach
  const ohne = (...vorne: string[]) => vorne.reduce((t, v) => (t.startsWith(v) ? t.slice(v.length) : t), e.titel)
  if (e.art === "termin") return { kopf: ohne(`${e.fach} bei `), fach }
  if (e.art === "unterricht") return { kopf: ohne("Du unterrichtest "), fach }
  // Dass es eine Anfrage ist, zeigen die Sanduhr und der gestrichelte Rand: In der Zeile bleibt Platz fürs Fach
  if (e.art === "anfrage") return { kopf: ohne("Anfrage von ", "Anfrage an "), fach }
  return { kopf: e.titel, fach }
}

/** Kleines Zeichen für die Art (Nachhilfe, die man selbst bekommt, braucht keins) */
function ArtZeichen({ art }: { art: Art }) {
  const klasse = "size-3 shrink-0"
  if (art === "unterricht") return <Presentation className={klasse} aria-hidden="true" />
  if (art === "anfrage") return <Hourglass className={klasse} aria-hidden="true" />
  if (art === "kurs") return <UsersRound className={klasse} aria-hidden="true" />
  return null
}

// Weiche Trennstellen in langen Wörtern. Der Browser trennt Deutsch nicht überall von selbst (ohne Wörterbuch
// bricht er mitten im Wort um, „Rechnungswese|n“). Mit diesen Stellen wird daraus „Rechnungs-|wesen“.
const TRENNSTELLEN: Record<string, string> = Object.fromEntries(
  [
    "Mathe|matik",
    "Rechnungs|wesen",
    "Wirtschafts|informatik",
    "Betriebs|wirtschaft",
    "Volks|wirtschaft",
    "Natur|wissen|schaften",
    "Italie|nisch",
    "Slowe|nisch",
    "Spa|nisch",
    "Eng|lisch",
    "Förder|kurs",
    "Werk|statt",
    "Buch|haltung",
    // Gründe für schulfreie Tage (Kopf der Tagesspalte)
    "Weihnachts|ferien",
    "Semester|ferien",
    "Oster|ferien",
    "Pfingst|ferien",
    "Herbst|ferien",
    "Sommer|ferien",
    "Empfäng|nis",
    "Aller|heiligen",
    "Aller|seelen",
    "National|feiertag",
    "Staats|feiertag",
    "Volks|abstimmung",
    "Himmel|fahrt",
    "Fron|leichnam",
  ].map((w) => [w.replaceAll("|", ""), w.replaceAll("|", "\u00AD")])
)
const trennbar = (text: string) => text.replace(/[A-Za-zÄÖÜäöüß]+/g, (wort) => TRENNSTELLEN[wort] ?? wort)

/** Überschneidungen: Einträge, die gleichzeitig laufen, stehen nebeneinander */
function spalten(liste: KalenderEintrag[]) {
  const aus = new Map<string, { spalte: number; von: number }>()
  let gruppe: { e: KalenderEintrag; spalte: number }[] = []
  let ende = ""
  const abschliessen = () => {
    const breite = Math.max(...gruppe.map((g) => g.spalte)) + 1
    for (const g of gruppe) aus.set(g.e.id, { spalte: g.spalte, von: breite })
    gruppe = []
    ende = ""
  }
  for (const e of [...liste].sort((a, b) => a.von.localeCompare(b.von))) {
    if (gruppe.length && e.von >= ende) abschliessen()
    const belegt = new Set(gruppe.filter((g) => g.e.bis > e.von).map((g) => g.spalte))
    let spalte = 0
    while (belegt.has(spalte)) spalte++
    gruppe.push({ e, spalte })
    if (e.bis > ende) ende = e.bis
  }
  if (gruppe.length) abschliessen()
  return aus
}

/** Tage der Woche für die Liste am Handy: Freie Tage ohne Einträge, die mit demselben Grund aufeinander folgen, sind eine Gruppe */
function tagesGruppen(woche: ISODatum[], liste: KalenderEintrag[]) {
  const gruppen: { tage: ISODatum[]; frei: string | undefined; eintraege: KalenderEintrag[] }[] = []
  for (const t of woche) {
    const frei = schulfrei(t)
    const eintraege = liste.filter((e) => e.datum === t)
    const davor = gruppen.at(-1)
    if (davor && frei && davor.frei === frei && !eintraege.length && !davor.eintraege.length) davor.tage.push(t)
    else gruppen.push({ tage: [t], frei, eintraege })
  }
  return gruppen
}

/** Was zu einem Eintrag noch aus dem Bestand kommt: die andere Person, der Status, der Weg in den Session-Raum */
function eintragInfo(d: Daten, ich: string, e: KalenderEintrag) {
  const termin = e.art === "kurs" ? undefined : d.termine.find((t) => t.id === e.id)
  const kurs = e.art === "kurs" ? d.kurse.find((k) => `${k.id}-${e.datum}` === e.id) : undefined
  const mit = termin ? nameFuer(d, gegenueber(termin, ich), ich) : kurs && kurs.lehrpersonId !== ich ? vollerName(personVon(d, kurs.lehrpersonId)) : undefined
  const mitId = termin ? gegenueber(termin, ich) : kurs && kurs.lehrpersonId !== ich ? kurs.lehrpersonId : undefined
  const online = termin?.ort === "online" && termin.status === "bestaetigt" && d.einstellungen.module.online
  return {
    termin,
    mit,
    /** Kennung dazu, für das Gesicht neben dem Eintrag */
    mitId,
    status: termin ? (terminGruppe(termin, d.heute) === "rueckmeldung" ? ("rueckmeldung" as const) : termin.status) : undefined,
    // Der Raum öffnet am Tag des Termins
    raumHref: online && termin.datum === d.heute ? `/session-raum?termin=${encodeURIComponent(termin.id)}` : undefined,
    raumSpaeter: online && termin.datum > d.heute,
  }
}

export function KalenderScreen() {
  const { ich, persona, bereich, istTutor, daten: d } = useAnsicht()
  const ruhig = useWenigerBewegung()
  const heute = d.heute
  const dieseWoche = montagVon(schulBasis(heute))
  const dieserMonat = `${heute.slice(0, 7)}-01`
  const [ansicht, setAnsicht] = useState<"woche" | "monat">("woche")
  const [montag, setMontag] = useState<ISODatum>(dieseWoche)
  const [monat, setMonat] = useState<ISODatum>(dieserMonat)
  const [tag, setTag] = useState<ISODatum>(heute)
  const [auswahlId, setAuswahlId] = useState<string | null>(null)
  const [richtung, setRichtung] = useState(1)
  const seite = useRef<HTMLDivElement>(null)

  // Wer sich gerade nur als Schülerin oder Schüler ansieht, hat keinen Tutor-Bereich: dann auch keine Tutor-Einträge
  const mitTutorTeil = bereich !== "student" || istTutor
  const eintraege = kalenderEintraege(d, ich).filter((e) => mitTutorTeil || e.href !== "/sessions")
  const woche = schulwoche(montag)
  const inWoche = eintraege.filter((e) => e.datum >= woche[0] && e.datum <= woche[4])
  const auswahl = inWoche.find((e) => e.id === auswahlId) ?? inWoche.find((e) => e.datum >= heute) ?? inWoche[0] ?? null
  const amTag = eintraege.filter((e) => e.datum === tag)
  const tagFrei = schulfrei(tag)
  // Ist die ganze Woche aus demselben Grund schulfrei (Ferien)? Dann reicht ein Hinweis statt fünf.
  const wocheFrei = woche.every((t) => schulfrei(t) === schulfrei(woche[0])) ? schulfrei(woche[0]) : undefined
  const tagImMonat = tag.slice(0, 7) === monat.slice(0, 7)
  // „Heute“, „Morgen“, „Gestern“ als Überschrift, sonst der Wochentag mit Datum
  const tagNah = Math.abs(tageZwischen(heute, tag)) <= 1
  const istSchueler = persona.person.rollen.includes("schueler")

  const titel = ansicht === "woche" ? `KW ${kalenderwoche(montag)} · ${tagMonat(woche[0])} bis ${tagMonat(woche[4])} ${woche[4].slice(0, 4)}` : monatName(monat)
  const einheit = ansicht === "woche" ? "Woche" : "Monat"
  const istAktuell = ansicht === "woche" ? montag === dieseWoche : monat === dieserMonat && tag === heute

  function blaettern(n: number) {
    setRichtung(n)
    if (ansicht === "woche") setMontag((m) => plusTage(m, n * 7))
    else setMonat((m) => plusMonate(m, n))
  }

  /** Die Seitenspalte steht auf schmalen Bildschirmen unter dem Kalender: nach einem Klick dorthin rollen */
  function zeigeSeite() {
    requestAnimationFrame(() => {
      const spalte = seite.current
      if (!spalte) return
      // Steht die Spalte schon gut sichtbar neben dem Kalender, bleibt die Seite ruhig
      const oben = spalte.getBoundingClientRect().top
      if (oben >= 0 && oben < window.innerHeight * 0.6) return
      spalte.scrollIntoView({ block: "nearest", behavior: ruhig ? "auto" : "smooth" })
    })
  }

  const leerKnoepfe = istSchueler ? (
    <>
      <Button asChild>
        <Link href="/tutoren">Tutor finden</Link>
      </Button>
      {d.einstellungen.module.foerderkurse ? (
        <Button asChild variant="outline">
          <Link href="/kurse">Förderkurse ansehen</Link>
        </Button>
      ) : null}
    </>
  ) : (
    <Button asChild>
      <Link href="/lehrer/kurs-erstellen">Förderkurs erstellen</Link>
    </Button>
  )

  return (
    <div className="@container grid grid-cols-1 gap-klein">
      {/* Am Handy steht der Zeitraum in einer eigenen Zeile, darunter passen Blättern und Umschalter nebeneinander */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="contents @xl:flex @xl:min-w-0 @xl:items-center @xl:gap-2">
          <span className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label={ansicht === "woche" ? "Vorige Woche" : "Voriger Monat"} onClick={() => blaettern(-1)}>
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon" aria-label={ansicht === "woche" ? "Nächste Woche" : "Nächster Monat"} onClick={() => blaettern(1)}>
              <ChevronRight />
            </Button>
            <Button
              variant="outline"
              disabled={istAktuell}
              onClick={() => {
                setRichtung(montag > dieseWoche || monat > dieserMonat ? -1 : 1)
                setMontag(dieseWoche)
                setMonat(dieserMonat)
                setTag(heute)
              }}
            >
              Heute
            </Button>
          </span>
          <h2 className="font-heading text-h3 @max-xl:order-first @max-xl:w-full @xl:ml-1" aria-live="polite">
            <span className="sr-only">{einheit}: </span>
            {titel}
          </h2>
        </div>
        <Segmente
          label="Ansicht des Kalenders"
          aktiv={ansicht}
          onChange={setAnsicht}
          werte={[
            { key: "woche", label: "Woche" },
            { key: "monat", label: "Monat" },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-gross @4xl:grid-cols-[minmax(0,1fr)_18.75rem]">
        <AnimatePresence mode="wait" initial={false}>
          {ansicht === "woche" ? (
            <motion.div key="woche" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="min-w-0">
              <motion.div key={montag} initial={{ opacity: 0, x: richtung * 18 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}>
                {/* Breit: Raster mit Uhrzeiten */}
                <WochenRaster
                  className="hidden @xl:block"
                  woche={woche}
                  eintraege={inWoche}
                  gesicht={(e) => eintragInfo(d, ich, e).mitId}
                  heute={heute}
                  auswahlId={auswahl?.id ?? null}
                  onWahl={(id) => {
                    setAuswahlId(id)
                    zeigeSeite()
                  }}
                />
                {/* Schmal: Liste nach Tagen, jede Karte zeigt gleich alles */}
                <div className="grid grid-cols-1 gap-klein @xl:hidden">
                  {inWoche.length === 0 ? (
                    <Leer
                      icon={CalendarDays}
                      titel={wocheFrei ? `${wocheFrei}: schulfrei` : "Keine Termine in dieser Woche"}
                      text={wocheFrei ? "In dieser Woche ist keine Schule, deshalb steht hier nichts." : "Hier stehen bestätigte Termine, offene Anfragen und deine Förderkurse."}
                    >
                      {wocheFrei ? null : leerKnoepfe}
                    </Leer>
                  ) : null}
                  {/* Tage mit Einträgen, dazu schulfreie Tage als leise Zeile (eine ganz freie Woche erklärt schon der Hinweis oben).
                      Freie Tage hintereinander mit demselben Grund stehen zusammen: „Montag bis Mittwoch“ */}
                  {tagesGruppen(woche, inWoche)
                    .filter((g) => g.eintraege.length || (g.frei && !(wocheFrei && inWoche.length === 0)))
                    .map(({ tage, frei, eintraege: amTag }) => {
                      const t = tage[0]
                      const ende = tage[tage.length - 1]
                      return (
                        <section key={t} className="grid grid-cols-1 gap-2" aria-label={t === ende ? datumLang(t) : `${datumLang(t)} bis ${datumLang(ende)}`}>
                          <h3 className="flex flex-wrap items-center gap-2 font-heading text-h3">
                            {t === ende ? `${wochentagLang(t)}, ${tagMonat(t)}` : `${wochentagLang(t)} bis ${wochentagLang(ende)}`}
                            {tage.includes(heute) ? <span className="rounded-[8px] bg-marke px-2 py-0.5 text-xs font-bold text-primary-foreground">Heute</span> : null}
                          </h3>
                          {frei ? <FreiZeile grund={frei} /> : null}
                          {amTag.length ? (
                            <ul className="grid grid-cols-1 gap-2">
                              {amTag.map((e) => (
                                <EintragKarte key={e.id} d={d} ich={ich} e={e} />
                              ))}
                            </ul>
                          ) : null}
                        </section>
                      )
                    })}
                </div>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div key="monat" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="min-w-0">
              <motion.div key={monat} initial={{ opacity: 0, x: richtung * 18 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}>
                <MonatsRaster
                  monat={monat}
                  eintraege={eintraege}
                  heute={heute}
                  gewaehlt={tagImMonat ? tag : null}
                  onWahl={(t) => {
                    setTag(t)
                    zeigeSeite()
                  }}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={seite} className="grid min-w-0 scroll-mt-24 grid-cols-1 content-start gap-klein">
          {ansicht === "woche" ? (
            <Panel title="Details" className="hidden @xl:grid">
              {auswahl ? (
                <motion.div key={auswahl.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
                  <EintragDetails d={d} ich={ich} e={auswahl} />
                </motion.div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  <p className="text-small text-muted-foreground">{wocheFrei ? `${wocheFrei}: In dieser Woche ist schulfrei.` : "In dieser Woche steht nichts im Kalender."}</p>
                  {wocheFrei ? null : <div className="flex flex-wrap gap-2">{leerKnoepfe}</div>}
                </div>
              )}
            </Panel>
          ) : (
            <Panel title={!tagImMonat ? "Tag wählen" : tagNah ? relativerTag(tag, heute) : `${wochentagLang(tag)}, ${tagMonat(tag)}`} description={tagImMonat && tagNah ? datumLang(tag) : undefined}>
              {!tagImMonat ? (
                <p className="text-small text-muted-foreground">Tippe auf einen Tag, um seine Einträge zu sehen.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {tagFrei ? <FreiZeile grund={tagFrei} /> : null}
                  {amTag.length === 0 ? (
                    tagFrei ? null : (
                      <p className="text-small text-muted-foreground">An diesem Tag steht nichts im Kalender.</p>
                    )
                  ) : (
                    <ul className="grid grid-cols-1 gap-2">
                      {amTag.map((e) => (
                        <EintragKarte key={e.id} d={d} ich={ich} e={e} />
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Panel>
          )}
          <Panel title="Legende">
            <ul className="grid grid-cols-1 gap-2 text-small">
              {(Object.keys(artLabel) as Art[]).map((a) => (
                <li key={a} className="flex items-center gap-2.5">
                  {/* Mit demselben kleinen Zeichen wie im Wochenraster */}
                  <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-[6px]", eintragStil({ art: a, fach: "Mathematik" }))} aria-hidden="true">
                    <ArtZeichen art={a} />
                  </span>
                  {artLabel[a]}
                  {a === "termin" ? <span className="text-muted-foreground">(Farbe je Fach)</span> : null}
                </li>
              ))}
              <li className="flex items-center gap-2.5">
                <span className="size-5 shrink-0 rounded-[6px] bg-vertieft ring-1 ring-linie" style={{ backgroundImage: freiMuster }} aria-hidden="true" />
                Schulfrei
                <span className="text-muted-foreground">(Ferien, Feiertage)</span>
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Woche als Raster
// ---------------------------------------------------------------------------

function WochenRaster({
  woche,
  eintraege,
  gesicht,
  heute,
  auswahlId,
  onWahl,
  className,
}: {
  woche: ISODatum[]
  eintraege: KalenderEintrag[]
  /** Wer beim Termin dabei ist: Das Gesicht steht im Kästchen, wenn dafür Platz ist */
  gesicht: (e: KalenderEintrag) => string | undefined
  heute: ISODatum
  auswahlId: string | null
  onWahl: (id: string) => void
  className?: string
}) {
  // Üblich ist 12 bis 18 Uhr; liegt ein Eintrag außerhalb, wächst das Raster mit
  const start = Math.min(12, ...eintraege.map((e) => Math.floor(stunden(e.von))))
  const ende = Math.max(18, ...eintraege.map((e) => Math.ceil(stunden(e.bis))))
  const hoehe = (ende - start) * PRO_STUNDE

  return (
    <div className={cn("overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70", className)}>
      <div className="grid grid-cols-[3.25rem_repeat(5,minmax(0,1fr))]">
        <div className="border-b border-linie" />
        {woche.map((t) => {
          const teile = datumTeile(t)
          const istHeute = t === heute
          const frei = schulfrei(t)
          return (
            <div key={t} className={cn("grid min-w-0 grid-cols-1 content-start justify-items-center gap-0.5 border-b border-l border-linie px-1 py-2.5", istHeute && "bg-marke-hell/40")} aria-current={istHeute ? "date" : undefined}>
              <span className="flex items-baseline justify-center gap-1.5">
                <span className="text-label text-muted-foreground uppercase">{teile.wochentag}</span>
                <span className={cn("font-heading text-h3", istHeute && "rounded-[8px] bg-marke px-1.5 text-primary-foreground")}>{teile.tag}.</span>
                {istHeute ? <span className="sr-only">heute</span> : null}
              </span>
              {/* Grund für den schulfreien Tag: klein unter dem Datum, die Spalte darunter ist schraffiert */}
              {frei ? (
                <span className="line-clamp-2 max-w-full text-center text-[0.7rem] leading-tight font-semibold break-words text-muted-foreground hyphens-manual" lang="de">
                  <span className="sr-only">schulfrei: </span>
                  {trennbar(frei)}
                </span>
              ) : null}
            </div>
          )
        })}

        {/* Zeitachse */}
        <div className="relative" style={{ height: hoehe }} aria-hidden="true">
          {Array.from({ length: ende - start }, (_, i) => (
            <span key={i} className="absolute right-2 text-xs font-semibold text-muted-foreground tabular-nums" style={{ top: i * PRO_STUNDE + 4 }}>
              {start + i}:00
            </span>
          ))}
        </div>

        {woche.map((t) => {
          const amTag = eintraege.filter((e) => e.datum === t)
          const lage = spalten(amTag)
          const frei = schulfrei(t)
          const stundenLinien = `repeating-linear-gradient(to bottom, transparent 0 ${PRO_STUNDE - 1}px, var(--ds-linie) ${PRO_STUNDE - 1}px ${PRO_STUNDE}px)`
          return (
            <ul
              key={t}
              aria-label={frei ? `${datumLang(t)}, schulfrei: ${frei}` : datumLang(t)}
              className={cn("relative border-l border-linie", t === heute && "bg-marke-hell/40", frei && "bg-vertieft/50")}
              style={{ height: hoehe, backgroundImage: frei ? `${stundenLinien}, ${freiMuster}` : stundenLinien }}
            >
              {amTag.map((e) => {
                const l = lage.get(e.id) ?? { spalte: 0, von: 1 }
                const oben = (stunden(e.von) - start) * PRO_STUNDE
                const hoch = Math.max(36, (stunden(e.bis) - stunden(e.von)) * PRO_STUNDE)
                const teile = rasterTeile(e)
                const wer = gesicht(e)
                return (
                  <li key={e.id} className="@container absolute p-[3px]" style={{ top: oben, height: hoch, left: `${(l.spalte / l.von) * 100}%`, width: `${100 / l.von}%` }}>
                    <motion.button
                      type="button"
                      onClick={() => onWahl(e.id)}
                      aria-pressed={auswahlId === e.id}
                      aria-label={`${artLabel[e.art]}: ${e.titel}, ${e.von} bis ${e.bis} Uhr`}
                      data-tipp={e.titel}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      className={cn(
                        "relative grid size-full grid-cols-1 content-start gap-0.5 overflow-hidden rounded-[11px] p-1.5 text-left shadow-klein outline-none focus-visible:ring-3 focus-visible:ring-ring/60 @[5.5rem]:px-1.5 @[5.5rem]:py-2",
                        eintragStil(e),
                        auswahlId === e.id && "ring-3 ring-marke/60"
                      )}
                    >
                      {/* Stehen Einträge nebeneinander, ist für den Titel kein Platz („Englisc…“): Dann steht nur die
                          Zeit da, die Farbe zeigt das Fach, und der ganze Titel kommt beim Antippen in „Details“.
                          Sonst: Name oder Kurs, darunter Art und Fach, dann die Zeit. Kurze Einträge (unter einer
                          Stunde) lassen die mittlere Zeile weg, damit die Zeit Platz hat. Umbrochen wird zwischen
                          Wörtern und an den weichen Trennstellen, nie mitten im Wort. */}
                      <span className="hidden min-w-0 grid-cols-1 gap-0.5 @[5.5rem]:grid" lang="de">
                        <span
                          className={cn(
                            "leading-tight font-bold break-words hyphens-manual",
                            hoch < 68 ? "truncate text-xs" : hoch < 90 ? "line-clamp-1 text-small" : "line-clamp-2 text-small",
                            wer && hoch >= 68 && "@[7.5rem]:pr-7"
                          )}
                        >
                          {trennbar(teile.kopf)}
                        </span>
                        {hoch >= 68 ? (
                          <span className="flex min-w-0 items-center gap-1 text-xs leading-tight font-semibold">
                            <ArtZeichen art={e.art} />
                            <span className="truncate">{teile.fach}</span>
                          </span>
                        ) : null}
                        <span className="truncate text-xs leading-tight font-medium tabular-nums">{zeitspanne(e.von, e.bis)}</span>
                      </span>
                      {/* Oben rechts neben dem Namen: Darunter bleibt die ganze Breite für das Fach („Rechnungswesen“) */}
                      {wer && hoch >= 68 ? <PersonAvatar id={wer} size="xs" className="absolute top-1.5 right-1.5 hidden rounded-[8px] ring-2 ring-card/80 @[7.5rem]:inline-flex" /> : null}
                      <span className="grid grid-cols-1 text-small leading-tight font-bold tabular-nums @[5.5rem]:hidden" aria-hidden="true">
                        <span>{e.von}</span>
                        <span className="text-xs font-semibold">bis {e.bis}</span>
                      </span>
                    </motion.button>
                  </li>
                )
              })}
            </ul>
          )
        })}
      </div>
      {eintraege.length === 0 ? <p className="border-t border-linie p-4 text-center text-small text-muted-foreground">Keine Termine in dieser Woche.</p> : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Monat
// ---------------------------------------------------------------------------

const wochentage = [
  ["Mo", "Montag"],
  ["Di", "Dienstag"],
  ["Mi", "Mittwoch"],
  ["Do", "Donnerstag"],
  ["Fr", "Freitag"],
  ["Sa", "Samstag"],
  ["So", "Sonntag"],
] as const

function MonatsRaster({ monat, eintraege, heute, gewaehlt, onWahl }: { monat: ISODatum; eintraege: KalenderEintrag[]; heute: ISODatum; gewaehlt: ISODatum | null; onWahl: (t: ISODatum) => void }) {
  const raster = monatsRaster(monat)
  return (
    <div className="@container rounded-card bg-card p-2.5 shadow-weich ring-1 ring-linie/70 sm:p-4">
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {wochentage.map(([kurz, lang]) => (
          <span key={kurz} className="pb-1 text-center text-label text-muted-foreground uppercase">
            <abbr title={lang} className="no-underline">
              {kurz}
            </abbr>
          </span>
        ))}
        {raster.map((t, i) => {
          if (!t) return <span key={`leer-${i}`} />
          const amTag = eintraege.filter((e) => e.datum === t)
          const istHeute = t === heute
          const an = t === gewaehlt
          const frei = schulfrei(t)
          return (
            <button
              key={t}
              type="button"
              onClick={() => onWahl(t)}
              aria-pressed={an}
              aria-current={istHeute ? "date" : undefined}
              aria-label={`${datumLang(t)}${istHeute ? ", heute" : ""}${frei ? `, schulfrei: ${frei}` : ""}, ${amTag.length === 0 ? "kein Eintrag" : amTag.length === 1 ? "1 Eintrag" : `${amTag.length} Einträge`}`}
              data-tipp={frei}
              style={frei && !an ? { backgroundImage: freiMuster } : undefined}
              className={cn(
                "flex aspect-square min-h-10 min-w-0 flex-col items-center justify-center gap-1 rounded-ctl text-small font-bold transition-[background-color,box-shadow,translate] outline-none focus-visible:ring-3 focus-visible:ring-ring/60 motion-safe:hover:-translate-y-0.5 @xl:aspect-auto @xl:h-[6.25rem] @xl:items-stretch @xl:justify-start @xl:p-2 @xl:text-body",
                frei && !an && "text-muted-foreground",
                an ? "bg-marke-hell text-marke-tief ring-2 ring-marke/45" : "bg-vertieft/60 hover:bg-vertieft",
                wochentagNr(t) > 5 && !an && "text-muted-foreground",
                istHeute && "ring-2 ring-marke"
              )}
            >
              <span className="tabular-nums @xl:text-left @xl:leading-none">{Number(t.slice(8))}</span>
              {/* Breit genug: bis zu zwei Schilder mit Uhrzeit und Fach in der Farbe des Eintrags */}
              <span className="hidden min-w-0 grid-cols-1 gap-1 @xl:grid" aria-hidden="true">
                {amTag.slice(0, 2).map((e) => (
                  <span key={e.id} className={cn("flex h-5 min-w-0 items-center gap-1 rounded-[6px] px-1.5 text-[0.7rem] leading-none font-bold", eintragStil(e), e.art === "anfrage" && "border px-1")}>
                    <ArtZeichen art={e.art} />
                    <span className="truncate">{fachInfo[e.fach]?.kurz ?? e.fach}</span>
                  </span>
                ))}
                {amTag.length > 2 ? <span className="text-left text-[0.7rem] leading-none font-bold text-muted-foreground">+{amTag.length - 2} mehr</span> : null}
              </span>
              <span className="flex h-2 items-center gap-0.5 @xl:hidden" aria-hidden="true">
                {amTag.slice(0, 3).map((e) => (
                  <span key={e.id} className={cn("size-2 rounded-full", e.art === "anfrage" ? "border border-achtung bg-card" : e.art === "unterricht" ? "bg-marke" : cn(fachFarbKlasse[fachFarbe(e.fach)], "ring-1 ring-foreground/25 dark:ring-foreground/55"))} />
                ))}
                {amTag.length > 3 ? <span className="text-[0.6rem] leading-none">+{amTag.length - 3}</span> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Ein Eintrag: als Karte in Listen und ausführlich in der Seitenspalte
// ---------------------------------------------------------------------------

function EintragAktionen({ d, ich, e }: { d: Daten; ich: string; e: KalenderEintrag }) {
  const info = eintragInfo(d, ich, e)
  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="flex flex-wrap gap-2">
        {info.raumHref ? (
          <Button asChild>
            <Link href={info.raumHref}>
              <Video />
              Session-Raum öffnen
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="outline">
          <Link href={e.href}>{zielText[e.href] ?? "Öffnen"}</Link>
        </Button>
      </div>
      {info.raumSpaeter ? <p className="text-xs text-muted-foreground">Den Session-Raum kannst du am Tag des Termins öffnen.</p> : null}
    </div>
  )
}

function EintragKarte({ d, ich, e }: { d: Daten; ich: string; e: KalenderEintrag }) {
  const info = eintragInfo(d, ich, e)
  return (
    <li className="grid grid-cols-1 gap-3 rounded-tile bg-card p-3 shadow-weich ring-1 ring-linie/70">
      <div className="flex gap-3">
        <span className={cn("w-2 shrink-0 self-stretch rounded-[5px]", eintragStil(e))} aria-hidden="true" />
        {info.mitId ? <PersonAvatar id={info.mitId} className="self-start" /> : null}
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
          <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-label text-muted-foreground uppercase">{artLabel[e.art]}</span>
            <FachTag fach={e.fach} />
          </p>
          <p className="font-bold">{e.titel}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-small text-muted-foreground">
            <span className="tabular-nums">{zeitspanne(e.von, e.bis)} Uhr</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              {e.ort}
            </span>
          </p>
          {/* „Bestätigt“ ist der Normalfall, „Anfrage offen“ steht schon als Art darüber */}
          {info.status && info.status !== "bestaetigt" && info.status !== "angefragt" ? <StatusBadge status={info.status} className="justify-self-start" /> : null}
        </div>
      </div>
      <EintragAktionen d={d} ich={ich} e={e} />
    </li>
  )
}

function EintragDetails({ d, ich, e }: { d: Daten; ich: string; e: KalenderEintrag }) {
  const info = eintragInfo(d, ich, e)
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label text-muted-foreground uppercase">{artLabel[e.art]}</span>
        <FachTag fach={e.fach} />
      </div>
      <div className="flex items-center gap-3">
        {info.mitId ? <PersonAvatar id={info.mitId} size="lg" lebendig /> : null}
        <h3 className="min-w-0 font-heading text-h3 text-pretty">{e.titel}</h3>
      </div>
      <ul className="grid grid-cols-1 gap-2 text-small">
        <li className="flex items-start gap-2">
          <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>
            {datumLang(e.datum)}
            <br />
            <span className="tabular-nums">{zeitspanne(e.von, e.bis)} Uhr</span> ({dauerText(minutenZwischen(e.von, e.bis))})
          </span>
        </li>
        <li className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {e.ort}
        </li>
        {info.mit ? (
          <li className="flex items-start gap-2">
            <UserRound className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>
              <span className="sr-only">{e.art === "kurs" ? "Lehrperson: " : "Mit "}</span>
              {info.mit}
            </span>
          </li>
        ) : null}
      </ul>
      {info.status && info.status !== "angefragt" ? <StatusBadge status={info.status} className="justify-self-start" /> : null}
      {info.termin?.thema ? (
        <p className="rounded-tile bg-vertieft/70 p-3 text-small">
          <span className="font-bold">Thema: </span>
          {info.termin.thema}
        </p>
      ) : null}
      <EintragAktionen d={d} ich={ich} e={e} />
    </div>
  )
}

/** Leise Zeile für einen schulfreien Tag: Grund aus dem Schulkalender (Ferien, Feiertag) */
function FreiZeile({ grund }: { grund: string }) {
  return (
    <p className="flex items-center gap-2 rounded-ctl bg-vertieft/60 px-3 py-2 text-small text-muted-foreground ring-1 ring-linie/70" style={{ backgroundImage: freiMuster }}>
      <CalendarOff className="size-4 shrink-0" aria-hidden="true" />
      <span>
        <span className="font-bold text-foreground">Schulfrei:</span> {grund}
      </span>
    </p>
  )
}
