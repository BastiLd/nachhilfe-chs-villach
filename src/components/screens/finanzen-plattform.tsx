"use client"

// Finanzen der Plattform (Testperson: Plattform-Admin): alle Schulen zusammen und je Schule.
// Einnahmen aus Lizenzen und Werbung, Rechnungen, Werbeplätze, Ausgaben, Prognose bis Ende August.
// Datenschutz: nur Schulen, Schuladmins und Zahlen, nie einzelne Schülerinnen oder Schüler.

import { useRef, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { ArrowRight, CalendarRange, CircleAlert, CircleCheck, Download, Hourglass, Inbox, Megaphone, PartyPopper, PiggyBank, ReceiptText, Server, TrendingUp, Wallet, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { useZiel } from "@/components/admin/teile"
import { Feld, Hinweis, Leer, Rueckfrage, Segmente } from "@/components/bausteine"
import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { StatTile } from "@/components/dashboard/stat-tile"
import { Panel } from "@/components/ds"
import { BalkenListe, Plaetze } from "@/components/finanzen/balken"
import { MonatsDiagramm, MonatsTabelle } from "@/components/finanzen/monats-diagramm"
import { RechnungDialog } from "@/components/finanzen/rechnung-dialog"
import { RechnungenListe } from "@/components/finanzen/rechnungen-liste"
import { FIN_FARBEN, LizenzBadge, SchulKachel } from "@/components/finanzen/teile"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { personVon, vollerName } from "@/lib/abfragen"
import { werbepartner } from "@/lib/data-design"
import { datumZahlen, schuljahrVon } from "@/lib/dates"
import {
  anfrageAblehnen,
  anfrageAnnehmen,
  anfragen,
  dateiHerunterladen,
  kennzahlen,
  kostenUebersicht,
  lizenzWechselText,
  partnerUebersicht,
  rechnungenCsv,
  schulName,
  schulUebersicht,
  werbeplaetze,
  werbungJeMonat,
  zahlStand,
} from "@/lib/finanzen"
import { euro, monatLang, NBSP, PARTNER_JE_FLAECHE, summeCent, WERBEPLATZ_CENT, type Rechnung } from "@/lib/finanzen-daten"
import { lizenzStufen, useDaten } from "@/lib/prototype-store"
import type { Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

type Filter = "alle" | "offen" | "ueberfaellig" | "bezahlt"

const filterName: Record<Filter, string> = { alle: "Alle", offen: "Offen", ueberfaellig: "Überfällig", bezahlt: "Bezahlt" }

export function FinanzenPlattformScreen() {
  const d = useDaten()
  const k = kennzahlen(d)
  const jahr = schuljahrVon(d.heute)
  const dialog = useZiel<string>()
  const ablehnen = useZiel<Rechnung>()

  function annehmen(r: Rechnung) {
    const ergebnis = anfrageAnnehmen(r.id)
    if (!ergebnis) return
    const stufe = lizenzStufen[r.art === "lizenz-einmalig" ? "einmalig" : "jaehrlich"].name
    toast.success(`${schulName(d, r.schuleId)}: ${stufe}`, { description: `${lizenzWechselText(ergebnis) ?? "Umgestellt."} Die Schule bekommt Bescheid.` })
  }

  return (
    <div className={cn("grid grid-cols-1 gap-gross", FIN_FARBEN)}>
      <Hinweis art="achtung" titel="Alles nur Beispiele">
        <p>Beträge, Preise und Werbepartner sind erfunden, die Preise ein erster Vorschlag. Es fließt kein Geld, und es wird nichts verschickt.</p>
      </Hinweis>

      <Anfragen d={d} onAnsehen={(r) => dialog.oeffnen(r.id)} onAnnehmen={annehmen} onAblehnen={ablehnen.oeffnen} />

      <section aria-label="Kennzahlen" className="grid grid-cols-1 gap-klein sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={`Einnahmen ${jahr}`} value={<Hochzaehlen ziel={k.einnahmen} format={euro} schritt={100} />} icon={Wallet} farbe="minze" hint={`Lizenzen ${euro(k.lizenzen)}${NBSP}· Werbung ${euro(k.werbung)}`} />
        <StatTile
          label={`Im ${monatLang(d.heute).split(" ")[0]} bisher`}
          value={<Hochzaehlen ziel={k.dieserMonat} format={euro} schritt={100} />}
          icon={CalendarRange}
          farbe="himmel"
          hint={<MonatsVergleich jetzt={k.dieserMonat} vormonat={k.vormonat} />}
        />
        <StatTile
          label="Offen"
          value={<Hochzaehlen ziel={k.offen.cent} format={euro} schritt={100} />}
          icon={Hourglass}
          farbe="butter"
          emphasis={k.ueberfaellig.anzahl > 0}
          hint={
            k.offen.anzahl === 0 ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-gut-text">
                <CircleCheck className="size-4" aria-hidden="true" />
                Alles bezahlt
              </span>
            ) : (
              <span className="grid grid-cols-1 gap-0.5">
                <span>{k.offen.anzahl === 1 ? "1 Rechnung" : `${k.offen.anzahl} Rechnungen`}</span>
                {k.ueberfaellig.anzahl ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-achtung-text">
                    <CircleAlert className="size-4" aria-hidden="true" />
                    {k.ueberfaellig.anzahl === 1 ? "1 überfällig" : `${k.ueberfaellig.anzahl} überfällig`} ({euro(k.ueberfaellig.cent)})
                  </span>
                ) : null}
              </span>
            )
          }
        />
        <StatTile
          label="Ergebnis bisher"
          value={<Hochzaehlen ziel={k.ergebnis} format={(n) => euro(n, { vorzeichen: true })} schritt={100} />}
          icon={PiggyBank}
          farbe="lila"
          hint={`Ausgaben ${euro(k.kosten)}${NBSP}· bis Ende August ${euro(k.prognose.ergebnis, { vorzeichen: true })} erwartet`}
        />
      </section>

      <Verlauf d={d} k={k} />

      <RechnungenPanel d={d} onAnsehen={(r) => dialog.oeffnen(r.id)} onAnnehmen={annehmen} onAblehnen={ablehnen.oeffnen} />

      <SchulenPanel d={d} />

      <div className="grid grid-cols-1 gap-gross xl:grid-cols-2">
        <WerbungPanel d={d} />
        <AusgabenPanel d={d} />
      </div>

      <RechnungDialog
        d={d}
        rechnungId={dialog.ziel}
        offen={dialog.offen}
        onOpenChange={dialog.setOffen}
        rolle="plattform"
        onAnnehmen={(r) => annehmen(r)}
        onAblehnen={(r) => {
          dialog.setOffen(false)
          ablehnen.oeffnen(r)
        }}
      />

      <AblehnenFrage
        key={ablehnen.ziel?.id ?? "leer"}
        d={d}
        ziel={ablehnen.ziel}
        offen={ablehnen.offen}
        setOffen={ablehnen.setOffen}
      />
    </div>
  )
}

/**
 * Vergleich mit dem Vormonat bis zum selben Tag („bis zum 29. Oktober“): Der laufende Monat ist erst angebrochen,
 * ein Vergleich mit dem ganzen Vormonat sähe an jedem Monatsanfang wie ein Einbruch aus.
 */
function MonatsVergleich({ jetzt, vormonat }: { jetzt: number; vormonat: ReturnType<typeof kennzahlen>["vormonat"] }) {
  if (!vormonat) return <span>der erste Monat im Schuljahr</span>
  const diff = jetzt - vormonat.cent
  const name = monatLang(vormonat.monat).split(" ")[0]
  const zeitraum = vormonat.bisTag ? `bis zum ${vormonat.bisTag}.${NBSP}${name}` : `im ${name}`
  if (diff === 0) return <span>gleich viel wie {zeitraum}</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <TrendingUp className={cn("size-4 shrink-0", diff < 0 && "-scale-y-100")} aria-hidden="true" />
      <span>
        {euro(Math.abs(diff))} {diff > 0 ? "mehr" : "weniger"} als {zeitraum}
      </span>
    </span>
  )
}

// ---------------------------------------------------------------------------
// Anfragen von Schulen
// ---------------------------------------------------------------------------

function Anfragen({ d, onAnsehen, onAnnehmen, onAblehnen }: { d: Daten; onAnsehen: (r: Rechnung) => void; onAnnehmen: (r: Rechnung) => void; onAblehnen: (r: Rechnung) => void }) {
  const liste = anfragen(d)
  if (!liste.length) return null
  return (
    <section aria-labelledby="anfragen-titel" className="grid grid-cols-1 gap-3 rounded-card bg-lila/60 p-5 ring-1 ring-marke/25 md:p-6 dark:bg-lila/40">
      <h2 id="anfragen-titel" className="flex items-center gap-2 font-heading text-h3 md:text-[1.25rem] md:leading-7">
        <Inbox className="size-5 text-marke-tief dark:text-foreground" aria-hidden="true" />
        {liste.length === 1 ? "Eine Schule möchte werbefrei werden" : `${liste.length} Schulen möchten werbefrei werden`}
      </h2>
      <ul className="grid grid-cols-1 gap-3">
        {liste.map((r) => {
          const schule = d.schulen.find((s) => s.id === r.schuleId)
          const wer = r.angefragtVon ? vollerName(personVon(d, r.angefragtVon)) : "die Verwaltung"
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-tile bg-card p-4 shadow-weich">
              {schule ? <SchulKachel schule={schule} /> : null}
              <div className="grid min-w-[min(14rem,100%)] flex-1 grid-cols-1 gap-0.5">
                <p className="font-bold">
                  {schulName(d, r.schuleId)}: {r.art === "lizenz-einmalig" ? "werbefrei einmalig" : "werbefrei jährlich"}
                  {NBSP}· {euro(summeCent(r))}
                  {r.art === "lizenz-jaehrlich" ? " pro Schuljahr" : ""}
                </p>
                <p className="text-small text-muted-foreground">
                  angefragt von {wer} am {datumZahlen(r.datum)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" onClick={() => onAnsehen(r)}>
                  Ansehen
                  <span className="sr-only">: Anfrage von {schulName(d, r.schuleId)}</span>
                </Button>
                <Button variant="outline" onClick={() => onAblehnen(r)}>
                  Ablehnen
                  <span className="sr-only">: Anfrage von {schulName(d, r.schuleId)}</span>
                </Button>
                <Button onClick={() => onAnnehmen(r)}>
                  <CircleCheck />
                  Umstellen und Rechnung stellen
                  <span className="sr-only">: {schulName(d, r.schuleId)}</span>
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-muted-foreground">Beim Umstellen wird die Schule werbefrei und bekommt eine Rechnung mit 30 Tagen Zahlungsziel. Im Prototyp fließt kein Geld.</p>
    </section>
  )
}

function AblehnenFrage({ d, ziel, offen, setOffen }: { d: Daten; ziel: Rechnung | null; offen: boolean; setOffen: (o: boolean) => void }) {
  const [grund, setGrund] = useState("")
  return (
    <Rueckfrage
      open={offen}
      onOpenChange={setOffen}
      titel="Anfrage ablehnen?"
      text={ziel ? `${schulName(d, ziel.schuleId)} bleibt bei der jetzigen Lizenz und bekommt Bescheid.` : undefined}
      bestaetigen="Ablehnen"
      gefaehrlich
      onBestaetigen={() => {
        if (!ziel) return
        anfrageAblehnen(ziel.id, grund)
        toast(`Anfrage von ${schulName(d, ziel.schuleId)} abgelehnt`, { description: "Die Schule bekommt Bescheid." })
      }}
    >
      <Feld label="Begründung (freiwillig)" hinweis="Die Schuladmins lesen sie in ihrer Benachrichtigung.">
        {(id) => <Textarea id={id} value={grund} maxLength={200} rows={2} placeholder="z. B. Bitte meldet euch kurz, wir klären das persönlich." onChange={(e) => setGrund(e.target.value)} />}
      </Feld>
    </Rueckfrage>
  )
}

// ---------------------------------------------------------------------------
// Verlauf im Schuljahr
// ---------------------------------------------------------------------------

function Verlauf({ d, k }: { d: Daten; k: ReturnType<typeof kennzahlen> }) {
  const [ansicht, setAnsicht] = useState<"diagramm" | "tabelle">("diagramm")
  return (
    <Panel
      title="Einnahmen und Ausgaben"
      description={`Schuljahr ${schuljahrVon(d.heute)} nach Monaten. Einnahmen zählen, wenn das Geld da ist.`}
      action={
        <Segmente
          label="Darstellung"
          aktiv={ansicht}
          onChange={setAnsicht}
          werte={[
            { key: "diagramm", label: "Diagramm" },
            { key: "tabelle", label: "Tabelle" },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 gap-5">
        {ansicht === "diagramm" ? <MonatsDiagramm werte={k.verlauf} /> : <MonatsTabelle werte={k.verlauf} />}

        <div className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="grid grid-cols-1 gap-1">
            <p className="text-label text-muted-foreground uppercase">Erwartet bis Ende August</p>
            <p className="text-small text-muted-foreground">
              Wenn die Werbung wie jetzt weiterläuft (im Juli und August ruht sie), die offenen Rechnungen bezahlt werden und keine Lizenz dazukommt.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-4 text-right sm:gap-6">
            <div>
              <dt className="text-xs text-muted-foreground">Einnahmen</dt>
              <dd className="font-heading text-h3 whitespace-nowrap tabular-nums">{euro(k.prognose.einnahmen)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Ausgaben</dt>
              <dd className="font-heading text-h3 whitespace-nowrap tabular-nums">{euro(k.prognose.kosten)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Ergebnis</dt>
              <dd className={cn("font-heading text-h3 whitespace-nowrap tabular-nums", k.prognose.ergebnis >= 0 ? "text-gut-text" : "text-schlecht-text")}>
                {euro(k.prognose.ergebnis, { vorzeichen: true })}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Rechnungen
// ---------------------------------------------------------------------------

/** So viele Rechnungen stehen zuerst da; der Rest kommt mit „Alle anzeigen“ (die CSV-Datei enthält immer alle) */
const SEITE = 8

/**
 * Was dasteht, wenn ein Filter nichts findet. Grün und mit Jubel nur, wo „nichts“ eine gute Nachricht ist
 * (nichts offen, nichts überfällig); bei „Alle“ und „Bezahlt“ ruhig und neutral.
 */
function leerText(filter: Filter, offenGesamt: number): { icon: LucideIcon; titel: string; text: string; gut: boolean } {
  if (filter === "offen") return { icon: PartyPopper, titel: "Alles bezahlt", text: "Keine offene Rechnung. Neue Rechnungen erscheinen hier von selbst.", gut: true }
  if (filter === "ueberfaellig")
    return {
      icon: CircleCheck,
      titel: "Nichts überfällig",
      text: offenGesamt ? "Die offenen Rechnungen sind alle noch in der Zahlungsfrist." : "Alles ist bezahlt, keine Rechnung wartet.",
      gut: true,
    }
  if (filter === "bezahlt") return { icon: Hourglass, titel: "Noch nichts bezahlt", text: "In diesem Schuljahr ist noch keine Zahlung eingegangen.", gut: false }
  return { icon: ReceiptText, titel: "Noch keine Rechnungen", text: "Sobald Werbung läuft oder eine Schule werbefrei wird, stehen die Rechnungen hier.", gut: false }
}

function RechnungenPanel({ d, onAnsehen, onAnnehmen, onAblehnen }: { d: Daten; onAnsehen: (r: Rechnung) => void; onAnnehmen: (r: Rechnung) => void; onAblehnen: (r: Rechnung) => void }) {
  const [filter, setFilter] = useState<Filter>("alle")
  // Zählt die Filterwechsel: Nach einem Wechsel blendet die neue Liste weich ein (beim ersten Zeichnen nicht)
  const [wechsel, setWechsel] = useState(0)
  const [alleZeigen, setAlleZeigen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)
  const alle = d.rechnungen.filter((r) => r.art !== "kosten")
  const passt = (r: Rechnung, f: Filter) => {
    const stand = zahlStand(r, d.heute)
    if (f === "alle") return true
    if (f === "offen") return stand === "offen" || stand === "ueberfaellig"
    return stand === f
  }
  const zahl = (f: Filter) => alle.filter((r) => passt(r, f)).length
  // Offene nach Dringlichkeit (zuerst fällig), sonst die neuesten zuerst
  const liste = alle
    .filter((r) => passt(r, filter))
    .sort((a, b) => (filter === "offen" || filter === "ueberfaellig" ? a.faelligAm.localeCompare(b.faelligAm) : b.datum.localeCompare(a.datum) || b.nummer.localeCompare(a.nummer)))
  // Gezählt wird, was wirklich verrechnet ist (keine Anfragen, keine stornierten oder abgelehnten)
  const summe = liste.reduce((s, r) => s + (r.status === "offen" || r.status === "bezahlt" ? summeCent(r) : 0), 0)
  const leer = leerText(filter, zahl("offen"))

  return (
    <Panel
      title="Rechnungen"
      description="Werbefreie Lizenzen der Schulen und Werbeplätze der Partner"
      action={
        <Button
          variant="outline"
          disabled={!liste.length}
          onClick={() => {
            dateiHerunterladen(`rechnungen-${filter}-${d.heute}.csv`, rechnungenCsv(d, liste))
            toast.success("CSV-Datei gespeichert", { description: `${liste.length === 1 ? "1 Rechnung" : `${liste.length} Rechnungen`} (${filterName[filter]}), mit Strichpunkt getrennt.` })
          }}
        >
          <Download />
          Als CSV
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4">
        <div ref={filterRef} className="flex flex-wrap items-center justify-between gap-3">
          {/* Am Handy 2 × 2, damit alle vier Filter (mit Zahl) zu sehen sind; ab sm eine Leiste */}
          <Segmente
            label="Rechnungen filtern"
            aktiv={filter}
            onChange={(f) => {
              setFilter(f)
              setWechsel((n) => n + 1)
              setAlleZeigen(false)
            }}
            werte={(Object.keys(filterName) as Filter[]).map((f) => ({ key: f, label: filterName[f], zahl: zahl(f) }))}
            className="grid w-full grid-cols-2 sm:flex sm:w-fit [&>button]:justify-center"
          />
          <p className="text-small text-muted-foreground" role="status">
            {liste.length === 1 ? "1 Rechnung" : `${liste.length} Rechnungen`}
            {NBSP}· {euro(summe)}
          </p>
        </div>
        {/* Ein anderer Filter baut die Liste neu auf und blendet sie weich ein: Zeilen gleiten nicht einzeln
            über- oder untereinander (einzelne Änderungen wie „bezahlt“ animiert die Liste selbst) */}
        <motion.div key={filter} className="grid grid-cols-1 gap-4" initial={wechsel ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
          {liste.length ? (
            <>
              <RechnungenListe
                d={d}
                liste={alleZeigen ? liste : liste.slice(0, SEITE)}
                rolle="plattform"
                onAnsehen={onAnsehen}
                onAnnehmen={onAnnehmen}
                onAblehnen={onAblehnen}
                fokusErsatz={() => filterRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()}
              />
              {liste.length > SEITE ? (
                <Button variant="outline" className="justify-self-start" aria-expanded={alleZeigen} onClick={() => setAlleZeigen((a) => !a)}>
                  {alleZeigen ? "Weniger anzeigen" : `Alle ${liste.length} anzeigen`}
                </Button>
              ) : null}
            </>
          ) : (
            <Leer icon={leer.icon} titel={leer.titel} text={leer.text} className={leer.gut ? "border-gut/40 bg-gut/5" : undefined} />
          )}
        </motion.div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Schulen
// ---------------------------------------------------------------------------

const SCHUL_SPALTEN = "@3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)]"

function SchulenPanel({ d }: { d: Daten }) {
  const liste = schulUebersicht(d).sort((a, b) => b.umsatz - a.umsatz || a.schule.name.localeCompare(b.schule.name, "de"))
  const kopf = "text-label text-muted-foreground uppercase"
  return (
    <Panel
      title="Schulen"
      description="Was jede Schule im Schuljahr bringt: ihre Lizenz und die Werbung, die dort lief"
      action={
        <Button asChild variant="outline">
          <Link href="/plattform/werbung">
            Lizenzen ändern
            <ArrowRight />
          </Link>
        </Button>
      }
    >
      <div className="@container -mx-5 border-y border-linie/70 md:-mx-6">
        <div aria-hidden="true" className={cn("hidden items-center gap-x-4 border-b border-linie px-5 py-3 md:px-6 @3xl:grid", SCHUL_SPALTEN)}>
          <span className={kopf}>Schule</span>
          <span className={kopf}>Lizenz</span>
          <span className={cn(kopf, "text-right")}>Umsatz {schuljahrVon(d.heute)}</span>
          <span className={cn(kopf, "text-right")}>Offen</span>
        </div>
        <ul className="divide-y divide-linie/70">
          {liste.map((e) => (
            <li key={e.schule.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-5 py-3.5 md:px-6", SCHUL_SPALTEN)}>
              <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
                <SchulKachel schule={e.schule} />
                <div className="grid min-w-0 grid-cols-1">
                  <span className="font-bold [overflow-wrap:anywhere]">{e.schule.name}</span>
                  <span className="text-small text-muted-foreground">
                    {e.schule.ort}
                    {NBSP}· {e.schule.zahlen.nutzer} Nutzer
                  </span>
                </div>
              </div>
              <div className="col-span-2 col-start-1 row-start-2 flex flex-wrap items-center gap-2 @3xl:col-span-1 @3xl:col-start-2 @3xl:row-start-1">
                <span className="sr-only">Lizenz: </span>
                <LizenzBadge stufe={e.schule.lizenz} />
                {e.anfrage ? (
                  <span className="inline-flex h-7 items-center rounded-[8px] bg-lila px-2.5 text-xs font-bold text-marke-tief dark:text-foreground">möchte werbefrei</span>
                ) : null}
              </div>
              <div className="col-start-2 row-start-1 grid grid-cols-1 justify-items-end text-right @3xl:col-start-3">
                <span className="sr-only">Umsatz im Schuljahr: </span>
                <span className="font-heading text-h3 whitespace-nowrap tabular-nums">{euro(e.umsatz)}</span>
                <span className="text-xs whitespace-nowrap text-muted-foreground">
                  {e.umsatz
                    ? [e.lizenz ? `Lizenz ${euro(e.lizenz)}` : "", e.werbung ? `Werbung ${euro(e.werbung)}` : ""].filter(Boolean).join(`${NBSP}· `)
                    : lizenzStufen[e.schule.lizenz].mitWerbung && !e.schule.unter14
                      ? "Werbung startet"
                      : "kostenlos"}
                </span>
              </div>
              <div className="col-span-2 col-start-1 row-start-3 text-small @3xl:col-span-1 @3xl:col-start-4 @3xl:row-start-1 @3xl:text-right">
                {e.offen ? (
                  <>
                    <span className="text-muted-foreground @3xl:sr-only">Offen: </span>
                    <span className={cn("font-bold whitespace-nowrap tabular-nums", e.ueberfaellig ? "text-schlecht-text" : "text-achtung-text")}>
                      {euro(e.offen)}
                      {e.ueberfaellig ? `${NBSP}· überfällig` : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Nichts offen</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Von den Schulen sieht die Plattform nur Zahlen, nie einzelne Schülerinnen oder Schüler.</p>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Werbung
// ---------------------------------------------------------------------------

function WerbungPanel({ d }: { d: Daten }) {
  const plaetze = werbeplaetze(d)
  const gesamt = plaetze.reduce((s, p) => s + p.plaetze, 0)
  const belegt = plaetze.reduce((s, p) => s + Math.min(p.partner.length, p.plaetze), 0)
  const frei = gesamt - belegt
  const partner = partnerUebersicht(d)
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <Megaphone className="size-5 shrink-0 text-cta-tief" aria-hidden="true" />
          Werbeplätze
        </span>
      }
      description={`Je Anzeigenfläche wechseln sich bis zu ${PARTNER_JE_FLAECHE} Partner täglich ab. Jeder zahlt ${euro(WERBEPLATZ_CENT)} je Schule und Monat, egal wie oft die Anzeige erscheint: Es wird nichts gezählt.`}
    >
      <div className="grid grid-cols-1 gap-6">
        <dl className="grid grid-cols-3 gap-3 rounded-tile bg-vertieft/70 p-3 text-center">
          <div>
            <dt className="text-label text-muted-foreground uppercase">Belegt</dt>
            <dd className="font-heading text-h3 tabular-nums">
              {belegt} / {gesamt}
            </dd>
          </div>
          <div>
            <dt className="text-label text-muted-foreground uppercase">Frei</dt>
            <dd className="font-heading text-h3 tabular-nums">{frei}</dd>
          </div>
          <div>
            <dt className="text-label text-muted-foreground uppercase">Im Monat</dt>
            <dd className="font-heading text-h3 whitespace-nowrap tabular-nums">{euro(werbungJeMonat(d))}</dd>
          </div>
        </dl>

        {plaetze.length ? (
          <ul className="grid grid-cols-1 gap-4" aria-label="Plätze je Schule">
            {plaetze.map((p) => {
              const voll = p.partner.length >= p.plaetze
              // Erlaubt die Schule mehr Werbe-Bereiche, als Plätze da sind, warten die übrigen Partner (ohne Rechnung)
              const warten = p.ohnePlatz.map((id) => werbepartner.find((w) => w.id === id)?.name).filter(Boolean)
              return (
                <li key={p.schule.id} className="grid grid-cols-1 gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-bold">{p.schule.name}</span>
                    <span className="text-small text-muted-foreground">
                      {p.flaechen === 1 ? "1 Anzeigenfläche" : `${p.flaechen} Anzeigenflächen`}
                      {NBSP}· {voll ? "voll" : `${p.plaetze - p.partner.length} frei`}
                    </span>
                  </div>
                  <Plaetze belegt={p.partner.length} gesamt={p.plaetze} farbe="var(--fin-werbung)" hell="var(--ds-pfirsich)" />
                  {warten.length ? (
                    <p className="text-xs text-muted-foreground">
                      Passen auch, haben aber keinen Platz: {warten.join(", ")}. Sie kommen dran, sobald ein Platz frei wird, und zahlen bis dahin nichts.
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <Leer icon={Megaphone} titel="Keine Schule mit Werbung" text="Alle Schulen sind werbefrei oder haben Kinder unter 14." className="py-8" />
        )}
        {frei > 0 ? (
          <p className="text-small text-muted-foreground">
            Mit allen freien Plätzen kämen <span className="font-bold text-foreground">{euro(frei * WERBEPLATZ_CENT)} im Monat</span> dazu.
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-3">
          <h3 className="text-label text-muted-foreground uppercase">Einnahmen je Partner im Schuljahr</h3>
          <BalkenListe
            beschriftung="Einnahmen je Werbepartner"
            farbe="var(--fin-werbung)"
            eintraege={partner.map((p) => ({
              key: p.partner.id,
              name: p.partner.name,
              zusatz: (
                <>
                  {p.partner.kategorie}
                  {NBSP}· {p.schulen.length ? p.schulen.map((s) => s.name).join(", ") : "gerade an keiner Schule"}
                  {p.offen ? (
                    <span className={cn("font-bold", p.ueberfaellig ? "text-schlecht-text" : "text-achtung-text")}>
                      {NBSP}· {euro(p.offen)} offen{p.ueberfaellig ? ", überfällig" : ""}
                    </span>
                  ) : null}
                </>
              ),
              wert: p.schuljahr,
              text: euro(p.schuljahr),
              unterText: p.jeMonat ? `${euro(p.jeMonat)} im Monat` : undefined,
            }))}
          />
        </div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Ausgaben
// ---------------------------------------------------------------------------

function AusgabenPanel({ d }: { d: Daten }) {
  const kosten = kostenUebersicht(d)
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <Server className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          Ausgaben
        </span>
      }
      description="Was der Betrieb kostet. Server, Backups und E-Mail liegen in der EU."
    >
      <div className="grid grid-cols-1 gap-6">
        <dl className="grid grid-cols-2 gap-3 rounded-tile bg-vertieft/70 p-3 text-center">
          <div>
            <dt className="text-label text-muted-foreground uppercase">Im Schuljahr bisher</dt>
            <dd className="font-heading text-h3 tabular-nums">{euro(kosten.gesamt)}</dd>
          </div>
          <div>
            <dt className="text-label text-muted-foreground uppercase">Jeden Monat</dt>
            <dd className="font-heading text-h3 tabular-nums">{euro(kosten.jeMonat)}</dd>
          </div>
        </dl>
        <BalkenListe
          beschriftung="Ausgaben nach Art im Schuljahr"
          farbe="var(--fin-kosten)"
          eintraege={kosten.arten.map((a) => ({
            key: a.art,
            name: a.name,
            zusatz: a.text,
            wert: a.schuljahr,
            text: euro(a.schuljahr),
            unterText: a.jaehrlich ? `${euro(a.cent)} im Jahr` : `${euro(a.cent)} im Monat`,
          }))}
        />
        <p className="text-xs text-muted-foreground">Die Anbieter stehen noch nicht fest. Alle Beträge sind grobe Schätzungen für einen kleinen Betrieb.</p>
      </div>
    </Panel>
  )
}
