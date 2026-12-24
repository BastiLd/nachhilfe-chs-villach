"use client"

// Alle Termine der Schule als Liste mit Filtern. Bewusst nur Rahmendaten: kein Thema, keine Raum-Minuten.

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, CalendarSearch, MapPin, Search, Video } from "lucide-react"

import { ListenKopf, nameVon, ortText, useAdmin, Zelle } from "@/components/admin/teile"
import { Hinweis, Leer, Segmente } from "@/components/bausteine"
import { FachTag, StatusBadge, type StatusArt } from "@/components/ds"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { dauer, istVorbei, personVon } from "@/lib/abfragen"
import { datumKurz, montagVon, plusTage, schulBasis, stundenText, zeitspanne } from "@/lib/dates"
import type { Daten, Termin } from "@/lib/modell"
import { cn } from "@/lib/utils"
import { deutsch, passtZu } from "@/lib/suche"

type Gruppe = "offen" | "bestaetigt" | "abgeschlossen" | "abgesagt" | "ausgefallen"
type Zeitraum = "woche" | "30" | "alle"

const SEITE = 25
const ALLE_FAECHER = "alle"

const zeitraumText: Record<Zeitraum, string> = { alle: "Ganzes Schuljahr", woche: "Diese Woche", "30": "Letzte 30 Tage" }

// Spalten der Tabellen-Ansicht: Datum · Fach · Tutor und Schüler (untereinander) · Ort · Status.
// Tutor und Schüler teilen sich eine Spalte: So passt die Tabelle schon neben die Seitenleiste eines
// Laptops, und lange Namen haben trotzdem Platz.
const SPALTEN = "@4xl:grid-cols-[8.5rem_10.5rem_minmax(0,1fr)_7rem_11.5rem]"

/** In welchen Filter ein Termin gehört und welches Schild er bekommt (aus Sicht der Verwaltung) */
function einordnen(d: Daten, t: Termin, inKlaerung: Set<string>): { gruppe: Gruppe; status: StatusArt; label?: string; href?: string } {
  const vorbei = istVorbei(t, d.heute)
  switch (t.status) {
    case "angefragt":
    case "gegenvorschlag":
      // Unbeantwortete Anfragen in der Vergangenheit sind verfallen
      if (vorbei) return { gruppe: "abgesagt", status: "deaktiviert", label: "Verfallen" }
      return t.status === "angefragt" ? { gruppe: "offen", status: "angefragt", label: "Angefragt" } : { gruppe: "offen", status: "gegenvorschlag", label: "Neue Zeit vorgeschlagen" }
    case "bestaetigt":
      if (inKlaerung.has(t.id)) return { gruppe: "bestaetigt", status: "rueckfrage", label: "In Klärung", href: "/admin/nicht-erschienen" }
      return vorbei ? { gruppe: "bestaetigt", status: "rueckmeldung", label: "Rückmeldung offen" } : { gruppe: "bestaetigt", status: "bestaetigt" }
    case "abgeschlossen":
      return { gruppe: "abgeschlossen", status: "abgeschlossen" }
    case "ausgefallen":
      return { gruppe: "ausgefallen", status: "ausgefallen" }
    case "abgelehnt":
      return { gruppe: "abgesagt", status: "abgelehnt" }
    case "storniert":
      return { gruppe: "abgesagt", status: "storniert" }
  }
}

export function AdminSessionsScreen() {
  const { d } = useAdmin()
  const [gruppe, setGruppe] = useState<"alle" | Gruppe>("alle")
  const [fach, setFach] = useState(ALLE_FAECHER)
  const [zeitraum, setZeitraum] = useState<Zeitraum>("alle")
  const [q, setQ] = useState("")
  const [sichtbar, setSichtbar] = useState(SEITE)

  const inKlaerung = new Set(d.faelle.filter((f) => f.status === "offen").map((f) => f.terminId))
  // Die laufende Schulwoche (am Wochenende die kommende, wie bei den Kennzahlen)
  const montag = montagVon(schulBasis(d.heute))
  const sonntag = plusTage(montag, 6)
  const vor30 = plusTage(d.heute, -30)

  // Erst alle Filter außer dem Status: Daraus kommen die Zahlen an den Status-Knöpfen
  const basis = d.termine
    .filter((t) => fach === ALLE_FAECHER || t.fach === fach)
    .filter((t) => (zeitraum === "alle" ? true : zeitraum === "woche" ? t.datum >= montag && t.datum <= sonntag : t.datum >= vor30 && t.datum <= d.heute))
    .filter((t) => passtZu(`${nameVon(d, t.tutorId)} ${nameVon(d, t.schuelerId)}`, q))
    .map((t) => ({ t, ...einordnen(d, t, inKlaerung) }))
  const zahl = (g: Gruppe) => basis.filter((e) => e.gruppe === g).length
  const liste = basis.filter((e) => gruppe === "alle" || e.gruppe === gruppe).sort((a, b) => (b.t.datum + b.t.von).localeCompare(a.t.datum + a.t.von))
  const gezeigt = liste.slice(0, sichtbar)

  const fertig = liste.filter((e) => e.gruppe === "abgeschlossen")
  const minuten = fertig.reduce((s, e) => s + dauer(e.t), 0)
  // Nach deutschem Alphabet: „Ökonomie“ steht bei O, nicht hinter Z
  const faecher = [...new Set([...d.einstellungen.faecher, ...d.termine.map((t) => t.fach)])].sort(deutsch.compare)
  const gefiltert = gruppe !== "alle" || fach !== ALLE_FAECHER || zeitraum !== "alle" || q.trim() !== ""

  function zurueck() {
    setGruppe("alle")
    setFach(ALLE_FAECHER)
    setZeitraum("alle")
    setQ("")
    setSichtbar(SEITE)
  }

  return (
    <div className="grid grid-cols-1 gap-klein">
      <div className="grid grid-cols-1 gap-3">
        <Segmente
          label="Termine nach Status filtern"
          aktiv={gruppe}
          onChange={(g) => {
            setGruppe(g)
            setSichtbar(SEITE)
          }}
          werte={[
            { key: "alle", label: "Alle", zahl: basis.length },
            { key: "offen", label: "Angefragt", zahl: zahl("offen") },
            { key: "bestaetigt", label: "Bestätigt", zahl: zahl("bestaetigt") },
            { key: "abgeschlossen", label: "Abgeschlossen", zahl: zahl("abgeschlossen") },
            { key: "abgesagt", label: "Abgesagt", zahl: zahl("abgesagt") },
            { key: "ausgefallen", label: "Nicht stattgefunden", zahl: zahl("ausgefallen") },
          ]}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          <div className="relative sm:col-span-2 lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setSichtbar(SEITE)
              }}
              placeholder="Tutor oder Schüler"
              aria-label="Termine suchen (Name von Tutor oder Schüler)"
              className="pl-9"
            />
          </div>
          <Select
            value={fach}
            onValueChange={(v) => {
              setFach(v)
              setSichtbar(SEITE)
            }}
          >
            <SelectTrigger className="w-full lg:w-60" aria-label="Nach Fach filtern">
              {/* Text direkt mitgeben: Sonst ist das Feld leer, bis der Browser übernommen hat */}
              <SelectValue>{fach === ALLE_FAECHER ? "Alle Fächer" : fach}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALLE_FAECHER} className="min-h-10">
                Alle Fächer
              </SelectItem>
              {faecher.map((f) => (
                <SelectItem key={f} value={f} className="min-h-10">
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={zeitraum}
            onValueChange={(v) => {
              setZeitraum(v as Zeitraum)
              setSichtbar(SEITE)
            }}
          >
            <SelectTrigger className="w-full lg:w-52" aria-label="Zeitraum">
              <SelectValue>{zeitraumText[zeitraum]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(zeitraumText) as Zeitraum[]).map((z) => (
                <SelectItem key={z} value={z} className="min-h-10">
                  {zeitraumText[z]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-small text-muted-foreground" role="status">
        <span className="font-bold text-foreground">{liste.length === 1 ? "1 Termin" : `${liste.length} Termine`}</span>
        {zeitraum === "woche" ? ` in der Woche ab ${datumKurz(montag)}` : zeitraum === "30" ? " in den letzten 30 Tagen" : ""}
        {fertig.length ? ` · ${fertig.length} abgeschlossen, zusammen ${stundenText(minuten)} Stunden Nachhilfe` : ""}
      </p>

      {liste.length ? (
        <div className="@container rounded-card bg-card shadow-weich ring-1 ring-linie/70">
          <ListenKopf spalten={["Datum", "Fach", "Tutor · Schüler", "Ort", "Status"]} className={cn("@4xl:grid", SPALTEN)} />
          <ul className="divide-y divide-linie/70">
            {gezeigt.map(({ t, status, label, href }) => {
              const schueler = personVon(d, t.schuelerId)
              return (
                <li key={t.id} className={cn("grid grid-cols-2 gap-x-3 gap-y-3 px-4 py-4 md:px-5 @4xl:items-center @4xl:gap-x-4 @4xl:gap-y-0.5 @4xl:py-3", SPALTEN)}>
                  <div className="col-span-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 @4xl:contents">
                    <Zelle label="Datum und Zeit" className="@4xl:col-start-1 @4xl:row-span-2 @4xl:row-start-1">
                      <span className="font-bold whitespace-nowrap">{datumKurz(t.datum)}</span>
                      <span className="text-small whitespace-nowrap text-muted-foreground tabular-nums">{zeitspanne(t.von, t.bis)}</span>
                    </Zelle>
                    <Zelle label="Status" className="justify-items-start @4xl:col-start-5 @4xl:row-span-2 @4xl:row-start-1">
                      {href ? (
                        // Das Schild bleibt 24 px hoch; die Tippfläche darum ist 40 px (negativer Rand, damit die Zeile nicht wächst)
                        <Link
                          href={href}
                          className="group/klaerung -my-2 inline-flex min-h-10 items-center gap-1 rounded-[8px] pr-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                          data-tipp="Zum Klärungsfall"
                        >
                          <StatusBadge status={status} label={label} />
                          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover/klaerung:translate-x-0.5" aria-hidden="true" />
                          <span className="sr-only"> (zum Klärungsfall)</span>
                        </Link>
                      ) : (
                        <StatusBadge status={status} label={label} />
                      )}
                    </Zelle>
                  </div>
                  <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 @4xl:contents">
                    <Zelle label="Fach" className="justify-items-start @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1">
                      <FachTag fach={t.fach} />
                    </Zelle>
                    <Zelle label="Ort" className="@4xl:col-start-4 @4xl:row-span-2 @4xl:row-start-1">
                      <span className="inline-flex items-center gap-1.5 text-small">
                        {t.ort === "online" ? <Video className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> : <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                        {ortText(t)}
                      </span>
                    </Zelle>
                  </div>
                  {/* In der Tabelle stehen beide in einer Spalte: oben der Tutor, darunter „mit“ dem Schüler */}
                  <Zelle label="Tutor" labelSichtbar ab="4xl" className="@4xl:col-start-3 @4xl:row-start-1 @4xl:self-end">
                    <span className="text-small font-bold break-words">{nameVon(d, t.tutorId)}</span>
                  </Zelle>
                  <Zelle label="Schüler" labelSichtbar ab="4xl" className="@4xl:col-start-3 @4xl:row-start-2 @4xl:self-start">
                    <span className="text-small break-words">
                      <span className="hidden text-muted-foreground @4xl:inline" aria-hidden="true">
                        mit{" "}
                      </span>
                      <span className="font-bold @4xl:font-medium">{nameVon(d, t.schuelerId)}</span>
                      {schueler?.klasse ? <span className="text-muted-foreground"> · {schueler.klasse}</span> : null}
                    </span>
                  </Zelle>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <Leer icon={CalendarSearch} titel="Keine Termine für diese Auswahl" text={gefiltert ? "Mit anderen Filtern findest du vielleicht mehr." : "Sobald jemand einen Termin anfragt, steht er hier."}>
          {gefiltert ? (
            <Button variant="outline" onClick={zurueck}>
              Filter zurücksetzen
            </Button>
          ) : null}
        </Leer>
      )}

      {liste.length > gezeigt.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-small text-muted-foreground">
            {gezeigt.length} von {liste.length} angezeigt
          </p>
          <Button variant="outline" onClick={() => setSichtbar((s) => s + SEITE)}>
            Mehr anzeigen
          </Button>
        </div>
      ) : null}

      <Hinweis art="datenschutz">
        <p>Hier stehen nur die Rahmendaten. Worum es in einem Termin ging, was im Chat steht und wie lange jemand im Online-Raum war, zeigt diese Liste bewusst nicht.</p>
      </Hinweis>
    </div>
  )
}
