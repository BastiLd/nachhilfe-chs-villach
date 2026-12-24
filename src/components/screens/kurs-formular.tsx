"use client"

// Formular „Förderkurs erstellen“ für Lehrpersonen und (mit Auswahl der Lehrperson) für die Verwaltung.
// Rechts (am Handy darunter) steht live die Karte, wie Schülerinnen und Schüler sie sehen werden.
// Alle Termine sind Kalendertage (ISO-Text); gerechnet wird ohne Uhr, „heute“ kommt aus dem Bestand.

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { BookOpen, CalendarDays, Check, MapPin, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ChipAuswahl, Feld, Hinweis, Segmente } from "@/components/bausteine"
import { fokusZeigen } from "@/components/bewegung/sprung"
import { Panel } from "@/components/ds"
import { KursKarte, klassenText } from "@/components/screens/kurse"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { StufenReihen } from "@/components/stufen-reihen"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useIsMobile } from "@/hooks/use-mobile"
import { kursSichtbarTag, personVon, vollerName } from "@/lib/abfragen"
import { kursAnlegen } from "@/lib/aktionen"
import { datumKurz, datumLang, istSchultag, minutenZwischen, plusTage, schulfrei, schultag, wochentagNr, zeitspanne, type ISODatum } from "@/lib/dates"
import type { Daten, Kurs, KursTermin } from "@/lib/modell"
import { deutsch } from "@/lib/suche"

type Variante = "lehrperson" | "admin"
type Rhythmus = Kurs["rhythmus"]
type TerminEingabe = { datum: string; von: string; bis: string }
type Zeile = TerminEingabe & { key: number }

type Eingabe = {
  titel: string
  fach: string
  beschreibung: string
  ort: "vor-ort" | "online"
  raum: string
  plaetze: string
  klassen: string[]
  lehrpersonId: string
  rhythmus: Rhythmus
  einmal: TerminEingabe
  mehrere: Zeile[]
  /** Wöchentlich: erster Termin (bestimmt den Wochentag), Uhrzeit und Anzahl der Termine */
  woche: TerminEingabe
  wochen: string
}

const MAX_TERMINE = 12
const wochentage = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"]

/** Derselbe Wochentag in der nächsten Woche, in der Schule ist (Ferien und Feiertage werden übersprungen) */
function eineWocheSpaeter(tag: ISODatum): ISODatum {
  let neu = plusTage(tag, 7)
  for (let n = 0; n < 12 && !istSchultag(neu); n++) neu = plusTage(neu, 7)
  return neu
}

/**
 * Leeres Formular: Termine starten am nächsten Schultag, damit die Vorschau gleich etwas zeigt.
 * Hat die Lehrperson dann schon einen Kurs, wird der nächste freie Schultag vorgeschlagen.
 */
function anfang(d: Daten, lehrpersonId: string): Eingabe {
  const zeit = { von: "14:00", bis: "15:00" }
  const belegt = (tag: ISODatum) =>
    d.kurse.some((k) => k.status === "aktiv" && k.lehrpersonId === lehrpersonId && k.termine.some((t) => !t.abgesagt && t.datum === tag && t.von < zeit.bis && zeit.von < t.bis))
  let start = schultag(d.heute, 1)
  for (let n = 2; n <= 10 && belegt(start); n++) start = schultag(d.heute, n)
  return {
    titel: "",
    fach: "",
    beschreibung: "",
    ort: "vor-ort",
    raum: "",
    plaetze: "10",
    klassen: [],
    lehrpersonId,
    rhythmus: "einmalig",
    einmal: { datum: start, ...zeit },
    mehrere: [
      { key: 1, datum: start, ...zeit },
      { key: 2, datum: eineWocheSpaeter(start), ...zeit },
    ],
    woche: { datum: start, ...zeit },
    wochen: "4",
  }
}

// ---------------------------------------------------------------------------
// Prüfen
// ---------------------------------------------------------------------------

const DATUM = /^\d{4}-\d{2}-\d{2}$/
const ZEIT = /^\d{2}:\d{2}$/

function datumFehler(datum: string, heute: ISODatum, max: ISODatum) {
  if (!DATUM.test(datum)) return "Bitte ein Datum wählen."
  if (datum < heute) return "Dieser Tag ist schon vorbei."
  if (datum > max) return "Bitte höchstens ein Jahr im Voraus planen."
  if (!istSchultag(datum)) {
    const grund = schulfrei(datum)
    return grund ? `An diesem Tag ist schulfrei (${grund}). Bitte einen Schultag wählen.` : "Das ist ein Wochenende. Förderkurse finden an Schultagen statt (Montag bis Freitag)."
  }
  return undefined
}

function zeitFehler(von: string, bis: string) {
  if (!ZEIT.test(von) || !ZEIT.test(bis)) return "Bitte Beginn und Ende angeben."
  const minuten = minutenZwischen(von, bis)
  if (minuten <= 0) return "Das Ende muss nach dem Beginn liegen."
  if (minuten < 15) return "Ein Termin dauert mindestens 15 Minuten."
  return undefined
}

/** Ganze Zahl im erlaubten Bereich oder null */
function zahl(text: string, min: number, max: number) {
  if (!/^\d{1,3}$/.test(text.trim())) return null
  const n = Number(text)
  return n >= min && n <= max ? n : null
}

type TerminFehler = { datum?: string; zeit?: string }

type Pruefung = {
  titel?: string
  fach?: string
  raum?: string
  plaetze?: string
  lehrperson?: string
  wochen?: string
  einmal: TerminFehler
  woche: TerminFehler
  mehrere: Record<number, TerminFehler>
  /** Die fertigen Termine (nur gültige), nach Zeit geordnet */
  termine: KursTermin[]
  /** Wöchentlich: Tage, die wegen Ferien oder Feiertagen ausgelassen wurden */
  uebersprungen: ISODatum[]
  ok: boolean
}

function pruefe(e: Eingabe, d: Daten, variante: Variante): Pruefung {
  const max = plusTage(d.heute, 365)
  const termin = (t: TerminEingabe): TerminFehler => ({ datum: datumFehler(t.datum, d.heute, max), zeit: zeitFehler(t.von, t.bis) })
  const gut = (f: TerminFehler) => !f.datum && !f.zeit

  const einmal = termin(e.einmal)
  const woche = termin(e.woche)
  const wochenZahl = zahl(e.wochen, 2, MAX_TERMINE)

  // Mehrere Termine: jeder Tag nur einmal (ein Termin wird über seinen Tag abgesagt)
  const mehrere: Record<number, TerminFehler> = {}
  const gesehen = new Set<string>()
  for (const z of e.mehrere) {
    const f = termin(z)
    if (!f.datum && gesehen.has(z.datum)) f.datum = "Diesen Tag gibt es schon. Pro Tag ist ein Termin möglich."
    gesehen.add(z.datum)
    mehrere[z.key] = f
  }

  let termine: KursTermin[] = []
  const uebersprungen: ISODatum[] = []
  let termineOk = false
  if (e.rhythmus === "einmalig") {
    termineOk = gut(einmal)
    if (termineOk) termine = [{ ...e.einmal }]
  } else if (e.rhythmus === "mehrere") {
    termineOk = e.mehrere.every((z) => gut(mehrere[z.key]))
    termine = e.mehrere.filter((z) => gut(mehrere[z.key])).map((z) => ({ datum: z.datum, von: z.von, bis: z.bis }))
  } else {
    termineOk = gut(woche) && wochenZahl !== null
    if (gut(woche)) {
      // Woche für Woche weiter, bis die gewünschte Zahl erreicht ist; schulfreie Tage werden ausgelassen
      let tag = e.woche.datum
      for (let n = 0; termine.length < (wochenZahl ?? 1) && n < 60; n++) {
        if (istSchultag(tag)) termine.push({ datum: tag, von: e.woche.von, bis: e.woche.bis })
        else uebersprungen.push(tag)
        tag = plusTage(tag, 7)
      }
    }
  }
  termine.sort((a, b) => (a.datum + a.von).localeCompare(b.datum + b.von))

  const p: Omit<Pruefung, "ok"> = {
    titel: e.titel.trim().length < 3 ? "Bitte gib dem Kurs einen Titel (mindestens 3 Zeichen)." : undefined,
    fach: d.einstellungen.faecher.includes(e.fach) ? undefined : "Bitte ein Fach wählen.",
    raum: e.ort === "vor-ort" && !e.raum.trim() ? "Bitte den Raum angeben, z. B. „Raum 3.02“ oder „Bibliothek“." : undefined,
    plaetze: zahl(e.plaetze, 2, 30) === null ? "Bitte eine Zahl von 2 bis 30 eingeben." : undefined,
    lehrperson: variante === "admin" && !personVon(d, e.lehrpersonId)?.rollen.includes("lehrperson") ? "Bitte eine Lehrperson wählen." : undefined,
    wochen: e.rhythmus === "woechentlich" && wochenZahl === null ? `Bitte eine Zahl von 2 bis ${MAX_TERMINE} eingeben.` : undefined,
    einmal,
    woche,
    mehrere,
    termine,
    uebersprungen,
  }
  return { ...p, ok: termineOk && !p.titel && !p.fach && !p.raum && !p.plaetze && !p.lehrperson && !p.wochen }
}

// ---------------------------------------------------------------------------
// Datum mit Beginn und Ende
// ---------------------------------------------------------------------------

function TerminFelder({
  wert,
  onChange,
  fehler,
  heute,
  datumLabel = "Datum",
  datumHinweis,
}: {
  wert: TerminEingabe
  onChange: (neu: TerminEingabe) => void
  /** Nur die Fehler, die gerade gezeigt werden sollen */
  fehler: TerminFehler
  heute: ISODatum
  datumLabel?: string
  datumHinweis?: string
}) {
  // items-start: Felder mit und ohne Hinweiszeile stehen sonst verschieden hoch.
  // @container: Drei Felder nebeneinander nur, wenn die Formularspalte breit genug ist (sonst werden die Uhrzeiten abgeschnitten).
  return (
    <div className="@container">
      <div className="grid grid-cols-2 items-start gap-3 @md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Feld
          label={datumLabel}
          fehler={fehler.datum}
          hinweis={datumHinweis ?? (DATUM.test(wert.datum) ? datumLang(wert.datum) : "Nur Schultage ab heute")}
          className="col-span-2 @md:col-span-1"
        >
          {(id) => (
            <Input
              id={id}
              type="date"
              min={heute}
              max={plusTage(heute, 365)}
              value={wert.datum}
              aria-invalid={fehler.datum ? true : undefined}
              onChange={(ev) => onChange({ ...wert, datum: ev.target.value })}
            />
          )}
        </Feld>
        <Feld label="Von">
          {(id) => <Input id={id} type="time" value={wert.von} aria-invalid={fehler.zeit ? true : undefined} onChange={(ev) => onChange({ ...wert, von: ev.target.value })} />}
        </Feld>
        <Feld label="Bis">
          {(id) => <Input id={id} type="time" value={wert.bis} aria-invalid={fehler.zeit ? true : undefined} onChange={(ev) => onChange({ ...wert, bis: ev.target.value })} />}
        </Feld>
        {fehler.zeit ? (
          <p className="col-span-full text-small font-bold text-schlecht-text" role="alert">
            {fehler.zeit}
          </p>
        ) : null}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Das Formular
// ---------------------------------------------------------------------------

export function KursFormular({ variante }: { variante: Variante }) {
  const { ich, daten: d } = useAnsicht()
  const router = useRouter()
  const handy = useIsMobile()
  const formular = useRef<HTMLFormElement>(null)
  const naechsteZeile = useRef(3)
  // Schutz vor dem Doppelklick: Nach dem Anlegen zählt kurz kein zweites Absenden
  const geradeAngelegt = useRef(false)
  // Lehrpersonen legen für sich selbst an; die Verwaltung wählt die Lehrperson aus
  const [e, setE] = useState<Eingabe>(() => anfang(d, variante === "admin" ? "" : ich))
  const [versucht, setVersucht] = useState(false)

  const setze = (teil: Partial<Eingabe>) => setE((alt) => ({ ...alt, ...teil }))
  const uebersicht = variante === "admin" ? "/admin/foerderkurse" : "/lehrer/kurse"

  const p = pruefe(e, d, variante)
  // Nach Nachnamen im deutschen Alphabet („Öhler“ steht bei O, nicht am Ende)
  const lehrpersonen = d.personen
    .filter((x) => x.rollen.includes("lehrperson") && x.status !== "deaktiviert")
    .sort((a, b) => deutsch.compare(a.nachname, b.nachname) || deutsch.compare(a.vorname, b.vorname))
  const faecher = [...d.einstellungen.faecher].sort(deutsch.compare)
  const lehrperson = personVon(d, e.lehrpersonId)
  const raum = e.ort === "online" ? "Online" : e.raum.trim()
  const klassen = d.einstellungen.klassen.filter((k) => e.klassen.includes(k))
  const plaetze = zahl(e.plaetze, 2, 30)

  // Fehlendes erst nach dem ersten Absenden anmahnen; ein falsch gewähltes Datum sofort erklären
  const spaeter = (f?: string) => (versucht ? f : undefined)
  const terminZeigen = (f: TerminFehler, t: TerminEingabe): TerminFehler => ({
    datum: versucht || DATUM.test(t.datum) ? f.datum : undefined,
    zeit: versucht || (ZEIT.test(t.von) && ZEIT.test(t.bis)) ? f.zeit : undefined,
  })

  // Überschneidungen mit bestehenden Kursen: nur ein Hinweis, anlegen geht trotzdem
  const konflikte = p.termine.flatMap((t) =>
    d.kurse
      .filter((k) => k.status === "aktiv")
      .flatMap((k) => {
        const selbePerson = !!e.lehrpersonId && k.lehrpersonId === e.lehrpersonId
        const selberRaum = e.ort === "vor-ort" && !!raum && k.raum.trim().toLowerCase() === raum.toLowerCase()
        if (!selbePerson && !selberRaum) return []
        return k.termine
          .filter((x) => !x.abgesagt && x.datum === t.datum && x.von < t.bis && t.von < x.bis)
          .map((x) => ({ key: `${k.id}-${x.datum}`, text: `${datumKurz(x.datum)}, ${zeitspanne(x.von, x.bis)}: „${k.titel}“ (${selbePerson ? "dieselbe Lehrperson" : `auch in ${k.raum}`})` }))
      })
  )

  // Die Schule zeigt Kurse erst einige Tage vor dem ersten Termin
  const tageVorher = d.einstellungen.regeln.kurseSichtbarTage
  const zeigenAb = kursSichtbarTag({ termine: p.termine }, tageVorher)
  const spaeterSichtbar = !!zeigenAb && zeigenAb > d.heute

  function wochentagWaehlen(nr: number) {
    // Vom gewählten ersten Termin (frühestens heute) zum nächsten Schultag mit diesem Wochentag springen
    let tag = DATUM.test(e.woche.datum) && e.woche.datum >= d.heute ? e.woche.datum : d.heute
    for (let n = 0; n < 400 && (wochentagNr(tag) !== nr || !istSchultag(tag)); n++) tag = plusTage(tag, 1)
    setze({ woche: { ...e.woche, datum: tag } })
  }

  function zeileDazu() {
    const letzte = e.mehrere.at(-1)
    const datum = letzte && DATUM.test(letzte.datum) ? eineWocheSpaeter(letzte.datum) : ""
    setze({ mehrere: [...e.mehrere, { key: naechsteZeile.current++, datum, von: letzte?.von ?? "14:00", bis: letzte?.bis ?? "15:00" }] })
  }

  function zuruecksetzen() {
    setE(anfang(d, variante === "admin" ? "" : ich))
    setVersucht(false)
  }

  function absenden(ev: React.FormEvent) {
    ev.preventDefault()
    if (geradeAngelegt.current) return
    if (!p.ok || plaetze === null) {
      setVersucht(true)
      toast.error("Da fehlt noch etwas", { description: "Die betroffenen Felder sind rot markiert." })
      // Zum ersten markierten Feld springen, sobald die Markierungen gezeichnet sind
      window.setTimeout(() => fokusZeigen(formular.current?.querySelector<HTMLElement>('[aria-invalid="true"]')), 0)
      return
    }
    const titel = e.titel.trim()
    // Zweite Angabe: wer anlegt. Legt die Verwaltung den Kurs an, bekommt die Lehrperson Bescheid.
    kursAnlegen({ lehrpersonId: e.lehrpersonId, titel, fach: e.fach, beschreibung: e.beschreibung.trim(), raum, plaetze, klassen, rhythmus: e.rhythmus, termine: p.termine }, ich)
    geradeAngelegt.current = true
    window.setTimeout(() => (geradeAngelegt.current = false), 1500)
    const anzahl = p.termine.length === 1 ? "1 Termin" : `${p.termine.length} Termine`
    toast.success(`„${titel}“ ist angelegt`, {
      description: spaeterSichtbar && zeigenAb ? `${anzahl} für ${klassenText(klassen)}. Ab ${datumKurz(zeigenAb)} sehen die Klassen den Kurs.` : `${anzahl}, ab sofort sichtbar für ${klassenText(klassen)}.`,
    })
    zuruecksetzen()
    router.push(uebersicht)
  }

  const wochentag = DATUM.test(e.woche.datum) && wochentagNr(e.woche.datum) <= 5 ? String(wochentagNr(e.woche.datum)) : ""

  return (
    // @container: Vorschau neben dem Formular nur, wenn neben der Seitenleiste genug Platz ist (am Tablet steht sie darunter)
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-gross @4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <form ref={formular} noValidate onSubmit={absenden} className="grid grid-cols-1 gap-klein">
          {!d.einstellungen.module.foerderkurse ? (
            <Hinweis art="achtung" titel="Förderkurse sind gerade ausgeschaltet">
              <p>Der Kurs lässt sich trotzdem anlegen. Schülerinnen und Schüler sehen ihn erst, wenn die Verwaltung Förderkurse wieder einschaltet.</p>
            </Hinweis>
          ) : null}

          <Panel icon={BookOpen} ton="himmel" title="Worum geht es?" contentClassName="grid grid-cols-1 gap-4">
            <Feld label="Titel" fehler={spaeter(p.titel)}>
              {(id) => (
                <Input
                  id={id}
                  value={e.titel}
                  maxLength={60}
                  placeholder="z. B. Mathe-Fit vor der Schularbeit"
                  aria-invalid={spaeter(p.titel) ? true : undefined}
                  onChange={(ev) => setze({ titel: ev.target.value })}
                />
              )}
            </Feld>
            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
              <Feld label="Fach" fehler={spaeter(p.fach)}>
                {(id) => (
                  <Select value={e.fach} onValueChange={(fach) => setze({ fach })}>
                    <SelectTrigger id={id} className="w-full" aria-invalid={spaeter(p.fach) ? true : undefined}>
                      <SelectValue placeholder="Fach wählen" />
                    </SelectTrigger>
                    <SelectContent>
                      {faecher.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Feld>
              {variante === "admin" ? (
                <Feld label="Lehrperson" fehler={spaeter(p.lehrperson)}>
                  {(id) => (
                    <Select value={e.lehrpersonId} onValueChange={(lehrpersonId) => setze({ lehrpersonId })}>
                      <SelectTrigger id={id} className="w-full" aria-invalid={spaeter(p.lehrperson) ? true : undefined}>
                        <SelectValue placeholder="Lehrperson wählen" />
                      </SelectTrigger>
                      <SelectContent>
                        {lehrpersonen.map((x) => (
                          <SelectItem key={x.id} value={x.id}>
                            {vollerName(x)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Feld>
              ) : null}
            </div>
            <Feld label="Beschreibung (freiwillig)" hinweis="Was wird geübt, was bringt man mit? Bitte keine Namen und keine Gesundheits- oder Familienangaben.">
              {(id) => <Textarea id={id} value={e.beschreibung} maxLength={400} rows={3} onChange={(ev) => setze({ beschreibung: ev.target.value })} />}
            </Feld>
          </Panel>

          <Panel icon={MapPin} ton="minze" title="Wo und für wen?" contentClassName="grid grid-cols-1 gap-4">
            {d.einstellungen.module.online ? (
              <div className="grid grid-cols-1 gap-1.5">
                <p className="text-label text-muted-foreground uppercase">Ort</p>
                <Segmente
                  label="Ort des Kurses"
                  aktiv={e.ort}
                  onChange={(ort) => setze({ ort })}
                  werte={[
                    { key: "vor-ort", label: "In der Schule" },
                    { key: "online", label: "Online" },
                  ]}
                />
              </div>
            ) : null}
            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
              {e.ort === "vor-ort" ? (
                <Feld label="Raum" fehler={spaeter(p.raum)}>
                  {(id) => (
                    <Input
                      id={id}
                      value={e.raum}
                      maxLength={40}
                      placeholder="z. B. Raum 3.02"
                      aria-invalid={spaeter(p.raum) ? true : undefined}
                      onChange={(ev) => setze({ raum: ev.target.value })}
                    />
                  )}
                </Feld>
              ) : (
                <Hinweis art="info">
                  <p>Online-Kurse haben in der App keinen eigenen Videoraum. Schick den Link später über „Nachricht an alle“ an die Angemeldeten.</p>
                </Hinweis>
              )}
              <Feld label="Plätze" fehler={spaeter(p.plaetze)} hinweis="2 bis 30">
                {(id) => (
                  <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={30}
                    value={e.plaetze}
                    aria-invalid={spaeter(p.plaetze) ? true : undefined}
                    onChange={(ev) => setze({ plaetze: ev.target.value })}
                  />
                )}
              </Feld>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              <p className="text-label text-muted-foreground uppercase">Klassen</p>
              <div role="group" aria-label="Klassen" className="py-1">
                {/* Die Kachel mit der Stufe wählt die ganze Stufe auf einmal („für die 1. und 2. Klassen“) */}
                <StufenReihen
                  klassen={d.einstellungen.klassen}
                  onStufe={(reihe) => setze({ klassen: reihe.every((k) => e.klassen.includes(k)) ? e.klassen.filter((k) => !reihe.includes(k)) : [...new Set([...e.klassen, ...reihe])] })}
                  stufeName={(reihe, stufe) => `${stufe === null ? "Alle übrigen Klassen" : `Alle ${stufe}. Klassen`} ${reihe.every((k) => e.klassen.includes(k)) ? "abwählen" : "wählen"}`}
                >
                  {(reihe, stufe) => <ChipAuswahl label={stufe === null ? "Übrige Klassen" : `${stufe}. Klassen`} werte={reihe} gewaehlt={e.klassen} onChange={(neu) => setze({ klassen: neu })} />}
                </StufenReihen>
              </div>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {klassen.length
                  ? `Nur ${klassen.join(", ")} ${klassen.length === 1 ? "sieht" : "sehen"} den Kurs und ${klassen.length === 1 ? "kann" : "können"} sich anmelden.`
                  : "Keine Klasse gewählt: Der Kurs ist für alle Klassen offen."}
              </p>
            </div>
          </Panel>

          <Panel icon={CalendarDays} ton="butter" title="Wann?" contentClassName="grid grid-cols-1 gap-4">
            <Segmente
              label="Rhythmus"
              // Am schmalen Handy etwas engere Knöpfe, damit alle drei ohne Wischen Platz haben
              className="max-sm:[&>button]:px-2"
              aktiv={e.rhythmus}
              onChange={(rhythmus) => setze({ rhythmus })}
              werte={[
                { key: "einmalig", label: "Einmalig" },
                { key: "mehrere", label: handy ? "Mehrere" : "Mehrere Termine" },
                { key: "woechentlich", label: "Wöchentlich" },
              ]}
            />

            {e.rhythmus === "einmalig" ? <TerminFelder wert={e.einmal} onChange={(einmal) => setze({ einmal })} fehler={terminZeigen(p.einmal, e.einmal)} heute={d.heute} /> : null}

            {e.rhythmus === "mehrere" ? (
              <div className="grid grid-cols-1 gap-3">
                <ul className="grid grid-cols-1 gap-3">
                  <AnimatePresence initial={false}>
                    {e.mehrere.map((z, i) => (
                      <motion.li
                        key={z.key}
                        layout="position"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{ type: "spring", stiffness: 460, damping: 36 }}
                        role="group"
                        aria-label={`Termin ${i + 1}`}
                        className="grid grid-cols-1 gap-2 rounded-tile bg-vertieft/60 p-3"
                      >
                        <div className="flex min-h-10 items-center justify-between gap-2">
                          <p className="font-bold">Termin {i + 1}</p>
                          {e.mehrere.length > 2 ? (
                            <Button type="button" variant="ghost" size="icon" aria-label={`Termin ${i + 1} entfernen`} onClick={() => setze({ mehrere: e.mehrere.filter((x) => x.key !== z.key) })}>
                              <Trash2 />
                            </Button>
                          ) : null}
                        </div>
                        <TerminFelder
                          wert={z}
                          onChange={(neu) => setze({ mehrere: e.mehrere.map((x) => (x.key === z.key ? { ...x, ...neu } : x)) })}
                          fehler={terminZeigen(p.mehrere[z.key] ?? {}, z)}
                          heute={d.heute}
                        />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="button" variant="outline" disabled={e.mehrere.length >= MAX_TERMINE} onClick={zeileDazu}>
                    <Plus />
                    Termin hinzufügen
                  </Button>
                  {e.mehrere.length >= MAX_TERMINE ? <p className="text-xs text-muted-foreground">Mehr als {MAX_TERMINE} Termine gehen nicht in einem Kurs.</p> : null}
                </div>
              </div>
            ) : null}

            {e.rhythmus === "woechentlich" ? (
              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
                  <Feld label="Wochentag">
                    {(id) => (
                      <Select value={wochentag} onValueChange={(nr) => wochentagWaehlen(Number(nr))}>
                        <SelectTrigger id={id} className="w-full">
                          <SelectValue placeholder="Wochentag" />
                        </SelectTrigger>
                        <SelectContent>
                          {wochentage.map((name, i) => (
                            <SelectItem key={name} value={String(i + 1)}>
                              {name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </Feld>
                  <Feld label="Termine" fehler={spaeter(p.wochen)} hinweis={`2 bis ${MAX_TERMINE}`}>
                    {(id) => (
                      <Input
                        id={id}
                        type="number"
                        inputMode="numeric"
                        min={2}
                        max={MAX_TERMINE}
                        value={e.wochen}
                        aria-invalid={spaeter(p.wochen) ? true : undefined}
                        onChange={(ev) => setze({ wochen: ev.target.value })}
                      />
                    )}
                  </Feld>
                </div>
                <TerminFelder wert={e.woche} onChange={(woche) => setze({ woche })} fehler={terminZeigen(p.woche, e.woche)} heute={d.heute} datumLabel="Erster Termin" />
                <p className="text-xs text-muted-foreground">
                  Die weiteren Termine folgen im Wochenabstand. Ferien und Feiertage werden übersprungen. Schulautonome Tage kennt die App nicht: Solche Termine lassen sich später einzeln absagen.
                </p>
                {p.uebersprungen.length ? (
                  <Hinweis art="info" titel={p.uebersprungen.length === 1 ? "Ein schulfreier Tag wird übersprungen" : "Schulfreie Tage werden übersprungen"}>
                    <p>Kein Termin am {p.uebersprungen.map((t) => `${datumKurz(t)} (${schulfrei(t) ?? "schulfrei"})`).join(", ")}. Der Kurs läuft dafür entsprechend länger.</p>
                  </Hinweis>
                ) : null}
              </div>
            ) : null}

            {spaeterSichtbar && zeigenAb ? (
              <Hinweis art="info">
                <p>
                  Schülerinnen und Schüler sehen den Kurs ab {datumKurz(zeigenAb)}, also {tageVorher} Tage vor dem ersten Termin. So hat es die Schule eingestellt.
                </p>
              </Hinweis>
            ) : null}

            {konflikte.length ? (
              <Hinweis art="achtung" titel="Überschneidung mit einem anderen Kurs">
                <ul className="grid grid-cols-1 gap-0.5">
                  {konflikte.slice(0, 3).map((k) => (
                    <li key={k.key}>{k.text}</li>
                  ))}
                  {konflikte.length > 3 ? <li>und {konflikte.length - 3} weitere</li> : null}
                </ul>
                <p>Der Kurs lässt sich trotzdem anlegen.</p>
              </Hinweis>
            ) : null}
          </Panel>

          {/* Zusammenfassung über den Knöpfen: Neben ihnen blieb ihr in der schmalen Formularspalte nur Platz für drei kurze Zeilen */}
          <div className="grid grid-cols-1 gap-3">
            <p className="text-small text-muted-foreground sm:text-right" aria-live="polite">
              {p.termine.length === 1 ? "1 Termin" : `${p.termine.length} Termine`} · {plaetze ?? "?"} Plätze · für {klassenText(klassen)}
              {zeigenAb ? ` · ${spaeterSichtbar ? `sichtbar ab ${datumKurz(zeigenAb)}` : "sofort sichtbar"}` : ""}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  zuruecksetzen()
                  router.push(uebersicht)
                }}
              >
                Abbrechen
              </Button>
              <Button type="submit" size="lg">
                <Check />
                Förderkurs anlegen
              </Button>
            </div>
          </div>
        </form>

        <aside aria-label="Vorschau" className="grid grid-cols-1 gap-3 @4xl:sticky @4xl:top-24">
          <p className="text-label text-muted-foreground uppercase">So sehen es Schülerinnen und Schüler</p>
          <KursKarte
            vorschau
            kurs={{ titel: e.titel.trim(), fach: e.fach, beschreibung: e.beschreibung.trim(), raum, plaetze: plaetze ?? 2, klassen, termine: p.termine }}
            lehrperson={lehrperson ? vollerName(lehrperson) : "Lehrperson wählen"}
            heute={d.heute}
            belegung={{ angemeldet: 0, warteliste: 0 }}
          >
            {/* Nur zum Ansehen: Der Knopf ist in der Vorschau weder anklickbar noch mit der Tastatur erreichbar */}
            <div inert aria-hidden="true">
              <Button type="button" tabIndex={-1} className="w-full">
                <Plus />
                Anmelden
              </Button>
            </div>
          </KursKarte>
          <p className="text-xs text-muted-foreground">Die Vorschau ändert sich beim Tippen. Gespeichert wird erst mit „Förderkurs anlegen“.</p>
        </aside>
      </div>
    </div>
  )
}
