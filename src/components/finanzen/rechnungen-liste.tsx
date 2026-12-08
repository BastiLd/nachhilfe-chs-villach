"use client"

// Liste der Rechnungen: ab genug Platz im Kasten eine Tabelle, darunter (Handy, schmale Spalte) Karten.
// Eine Liste, ein Markup (wie bei „Nutzer“): Der Kasten braucht dafür die Klasse `@container`.

import { useRef } from "react"
import { AnimatePresence, motion, useIsPresent } from "motion/react"
import { BellRing, Check, CircleCheck, Eye, MoreHorizontal, X } from "lucide-react"

import { useAbgang, Zelle, type Abgang } from "@/components/admin/teile"
import { alsBezahltMarkieren, erinnerungVormerken, heuteErinnert } from "@/components/finanzen/rechnung-dialog"
import { ArtSymbol, StandBadge } from "@/components/finanzen/teile"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { datumZahlen, tageZwischen } from "@/lib/dates"
import { empfaengerName, leistungText, zahlStand } from "@/lib/finanzen"
import { euro, NBSP, summeCent, zeitraumText, type Rechnung, type RechnungArt } from "@/lib/finanzen-daten"
import type { Daten } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

// Ganze Klassen als fester Text: Tailwind findet die Breiten-Varianten nur, wenn sie wörtlich dastehen
const SPALTEN = "@4xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_6rem_minmax(0,1.3fr)_8.75rem]"
const eintrag = "min-h-10 gap-2.5 px-2.5 text-small font-bold"

const schulLeistung: Record<RechnungArt, string> = {
  "lizenz-jaehrlich": "Werbefreie Lizenz, jährlich",
  "lizenz-einmalig": "Werbefreie Lizenz, einmalig",
  werbung: "Werbeplatz",
  kosten: "Beleg",
}

function StandText({ r, heute }: { r: Rechnung; heute: string }) {
  const stand = zahlStand(r, heute)
  const tage = tageZwischen(r.faelligAm, heute)
  const text =
    stand === "bezahlt" && r.bezahltAm
      ? `am ${datumZahlen(r.bezahltAm)}`
      : stand === "ueberfaellig"
        ? `seit ${tage === 1 ? "1 Tag" : `${tage} Tagen`}`
        : stand === "offen"
          ? `fällig ${datumZahlen(r.faelligAm)}`
          : stand === "angefragt"
            ? "wartet auf Freischaltung"
            : (r.vermerk ?? "")
  const erinnert = r.erinnerungen?.length ?? 0
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <StandBadge stand={stand} />
      {/* Die Begründung einer Ablehnung steht ganz da; ein langer Storno-Vermerk höchstens zweizeilig (ganz im Blatt) */}
      <span className={cn("text-small", stand === "ueberfaellig" ? "font-bold text-schlecht-text" : "text-muted-foreground", stand === "storniert" && "line-clamp-2")}>{text}</span>
      {erinnert ? (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <BellRing className="size-3.5" aria-hidden="true" />
          {erinnert === 1 ? "1 Erinnerung" : `${erinnert} Erinnerungen`}
        </span>
      ) : null}
    </span>
  )
}

function Zeile({
  d,
  r,
  rolle,
  abgang,
  onAnsehen,
  onAnnehmen,
  onAblehnen,
  onFokusNachAktion,
  ref,
}: {
  d: Daten
  r: Rechnung
  rolle: "plattform" | "schule"
  abgang: Abgang
  onAnsehen: (r: Rechnung) => void
  onAnnehmen?: (r: Rechnung) => void
  onAblehnen?: (r: Rechnung) => void
  onFokusNachAktion: (id: string) => void
  /** AnimatePresence mit „popLayout“ misst die Zeile über diesen Verweis */
  ref?: React.Ref<HTMLLIElement>
}) {
  const stand = zahlStand(r, d.heute)
  const name = empfaengerName(d, r)
  const offen = stand === "offen" || stand === "ueberfaellig"
  const mitMenue = rolle === "plattform" && (offen || stand === "angefragt")
  const erledigt = stand === "storniert" || stand === "abgelehnt"
  // Geht die Zeile gerade (z. B. bezahlt im Filter „Offen“)? Dann bekommt sie keinen Fokus mehr
  const imBild = useIsPresent()
  // Wurde im Menü etwas gewählt, das den Menü-Knopf verschwinden lässt (bezahlt)? Dann führt der Fokus nicht
  // ins Leere (<body>), sondern zu „Ansehen“ dieser Zeile oder der nächsten.
  const gewaehlt = useRef(false)
  // Für Screenreader: welche Rechnung ein Knopf meint (eine Anfrage hat noch keine Nummer)
  const welche = rolle === "schule" ? (r.nummer ? `Rechnung ${r.nummer}` : "eure Anfrage") : r.nummer ? `${r.nummer} an ${name}` : `Anfrage von ${name}`
  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={abgang}
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
      data-weg={imBild ? undefined : ""}
      className={cn(
        // Eigener Hintergrund: Gleitet eine Zeile über eine, die gerade geht, liegt kein Text über Text
        "relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 bg-card px-5 py-3.5 md:px-6 @4xl:py-3",
        SPALTEN,
        // Überfällig: schmaler roter Streifen am Rand, zusätzlich zum Schild (nie nur Farbe)
        stand === "ueberfaellig" && "before:absolute before:top-3 before:bottom-3 before:left-0 before:w-1 before:rounded-r-[3px] before:bg-schlecht",
        erledigt && "text-muted-foreground"
      )}
    >
      <div className="flex min-w-0 items-center gap-3 @4xl:col-start-1 @4xl:row-start-1">
        <ArtSymbol art={r.art} />
        <div className="grid min-w-0 grid-cols-1">
          {/* Die Schule kennt den Empfänger (sich selbst): Dort steht, wofür die Rechnung ist */}
          <span className="font-bold [overflow-wrap:anywhere]">{rolle === "schule" ? schulLeistung[r.art] : name}</span>
          <span className="text-small text-muted-foreground">{rolle === "schule" ? zeitraumText(r) : leistungText(r)}</span>
        </div>
      </div>

      <Zelle label="Betrag" className="justify-self-end text-right @4xl:col-start-3 @4xl:row-start-1">
        <span className={cn("font-heading text-h3 whitespace-nowrap tabular-nums", erledigt && "line-through decoration-2")}>{euro(summeCent(r))}</span>
      </Zelle>

      <Zelle label="Stand" className="col-span-2 @4xl:col-span-1 @4xl:col-start-4 @4xl:row-start-1">
        <StandText r={r} heute={d.heute} />
      </Zelle>

      {/* Am Handy (schmaler als 28rem) bekommen Rechnungsnummer und Knöpfe je eine eigene Zeile: Teilten sie sich die
          rechte Spalte mit dem Betrag, bliebe für den Namen zu wenig Platz und er bräche mitten im Wort um */}
      <Zelle label="Rechnung" className="col-span-2 @md:col-span-1 @4xl:col-start-2 @4xl:row-start-1">
        {/* Nummer und Datum brechen nie in sich um, nur dazwischen (der Punkt bleibt an der Nummer) */}
        <span className="text-small">
          <span className="whitespace-nowrap">
            <span className="font-bold tabular-nums">{r.nummer || "Anfrage"}</span>
            <span className="text-muted-foreground">{NBSP}·</span>
          </span>{" "}
          <span className="whitespace-nowrap text-muted-foreground">{datumZahlen(r.datum)}</span>
        </span>
      </Zelle>

      <div className="col-span-2 flex items-center justify-end gap-1.5 @md:col-span-1 @4xl:col-start-5 @4xl:row-start-1">
        <Button variant="outline" size="sm" className="h-10" data-ansehen={r.id} onClick={() => onAnsehen(r)}>
          <Eye />
          Ansehen
          <span className="sr-only">: {welche}</span>
        </Button>
        {mitMenue ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Weitere Aktionen: ${welche}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-72 rounded-tile p-1.5"
              onCloseAutoFocus={(e) => {
                if (!gewaehlt.current) return
                gewaehlt.current = false
                e.preventDefault()
                onFokusNachAktion(r.id)
              }}
            >
              <DropdownMenuLabel className="px-2.5 py-1.5 text-xs font-bold text-muted-foreground">
                {r.nummer || "Anfrage"}
                {NBSP}· {euro(summeCent(r))}
              </DropdownMenuLabel>
              {offen ? (
                <>
                  <DropdownMenuItem
                    className={eintrag}
                    onSelect={() => {
                      gewaehlt.current = true
                      alsBezahltMarkieren(d, r)
                    }}
                  >
                    <Check />
                    Als bezahlt markieren
                  </DropdownMenuItem>
                  <DropdownMenuItem className={eintrag} disabled={heuteErinnert(r, d.heute)} onSelect={() => erinnerungVormerken(r)}>
                    <BellRing />
                    {heuteErinnert(r, d.heute) ? "Heute schon erinnert" : "Zahlungserinnerung vormerken"}
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem className={eintrag} onSelect={() => onAnnehmen?.(r)}>
                    <CircleCheck />
                    Umstellen und Rechnung stellen
                  </DropdownMenuItem>
                  <DropdownMenuItem className={eintrag} onSelect={() => onAblehnen?.(r)}>
                    <X />
                    Ablehnen
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : rolle === "plattform" ? (
          // Platzhalter, damit die Knöpfe in der Tabelle untereinander stehen
          <span aria-hidden="true" className="hidden size-10 shrink-0 @4xl:block" />
        ) : null}
      </div>
    </motion.li>
  )
}

export function RechnungenListe({
  d,
  liste,
  rolle,
  onAnsehen,
  onAnnehmen,
  onAblehnen,
  fokusErsatz,
}: {
  d: Daten
  liste: Rechnung[]
  rolle: "plattform" | "schule"
  onAnsehen: (r: Rechnung) => void
  onAnnehmen?: (r: Rechnung) => void
  onAblehnen?: (r: Rechnung) => void
  /** Wohin der Fokus geht, wenn nach einer Aktion keine Zeile mehr da ist (z. B. zum Filter) */
  fokusErsatz?: () => void
}) {
  // Hier und nicht in der Zeile: Eine Zeile, die geht, behält sonst die Eigenschaften vom letzten Zeichnen
  const abgang = useAbgang({ opacity: 0, scale: 0.97 })
  // Gleich nach dem Laden kommt der eigene Stand aus dem Browser dazu: Zeilen, die nur dort stehen, sind einfach da
  // (sie gleiten nicht herein). Der Schlüssel baut die Liste dafür einmal neu auf, ohne Start-Animation.
  const bereit = useBereit()
  const listenRef = useRef<HTMLUListElement>(null)
  const kopf = "text-label text-muted-foreground uppercase"

  /** Fokus nach einer Aktion: „Ansehen“ derselben Zeile, sonst der nächsten (oder vorigen), sonst der Ersatz */
  function fokusNachAktion(id: string) {
    const knoepfe = [...(listenRef.current?.querySelectorAll<HTMLElement>("[data-ansehen]") ?? [])]
    const bleiben = knoepfe.filter((k) => !k.closest("[data-weg]"))
    const eigener = knoepfe.find((k) => k.dataset.ansehen === id)
    if (eigener && bleiben.includes(eigener)) return eigener.focus()
    const stelle = eigener ? knoepfe.indexOf(eigener) : -1
    const ziel = bleiben.find((k) => knoepfe.indexOf(k) > stelle) ?? bleiben.at(-1)
    if (ziel) ziel.focus()
    else fokusErsatz?.()
  }

  return (
    // overflow-clip: Eine Zeile, die geht, verschwindet im Kasten und liegt nie über der Karte darunter
    <div className="@container -mx-5 overflow-clip border-y border-linie/70 md:-mx-6">
      {/* Spaltenköpfe nur in der Tabellen-Ansicht; Screenreader bekommen die Beschriftung je Zelle */}
      <div aria-hidden="true" className={cn("hidden items-center gap-x-4 border-b border-linie px-5 py-3 md:px-6 @4xl:grid", SPALTEN)}>
        <span className={kopf}>{rolle === "schule" ? "Leistung" : "An"}</span>
        <span className={kopf}>Rechnung</span>
        <span className={cn(kopf, "text-right")}>Betrag</span>
        <span className={kopf}>Stand</span>
        <span />
      </div>
      <ul ref={listenRef} className="relative divide-y divide-linie/70">
        <AnimatePresence key={bereit ? "browser" : "server"} initial={false} mode="popLayout">
          {liste.map((r) => (
            <Zeile key={r.id} d={d} r={r} rolle={rolle} abgang={abgang} onAnsehen={onAnsehen} onAnnehmen={onAnnehmen} onAblehnen={onAblehnen} onFokusNachAktion={fokusNachAktion} />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  )
}
