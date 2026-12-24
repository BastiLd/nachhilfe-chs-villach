"use client"

// Gemeinsame Teile der Verwaltungs-Screens: wer gerade verwaltet, aufklappbare Karte, Rollen-Chips,
// Zeilen-Bausteine für Listen, die am Handy zu Karten werden.

import { useId, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ChevronDown } from "lucide-react"

import { personVon, vollerName } from "@/lib/abfragen"
import { TESTPERSONEN, type Daten, type Rolle, type Termin } from "@/lib/modell"
import { useBereit, useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/**
 * Bestand und die Person, die gerade verwaltet. Im Prototyp gibt es keine Anmeldung: In der Verwaltung
 * handelt immer die Test-Schuladministratorin, auch wenn die Seite im Hintergrund offen bleibt.
 */
export function useAdmin() {
  const d = useDaten()
  return { d, ich: TESTPERSONEN.schuladmin as string }
}

/**
 * Abgangs-Animation für Listen-Einträge, aber erst, wenn der Browser übernommen hat. Beim Laden zeichnet der
 * Server den Bestand ohne die Änderungen aus diesem Browser. Was gleich danach wegfällt (z. B. eine schon
 * entschiedene Bewerbung), soll sofort verschwinden und nicht bei jedem Laden noch einmal „hinausfliegen“.
 * Wichtig: in dem Baustein aufrufen, der die Liste zeichnet, und als `exit` an die Einträge geben.
 */
export function useAbgang(abgang: NonNullable<Abgang>): Abgang {
  return useBereit() ? abgang : undefined
}

/** Wohin ein Eintrag beim Verschwinden animiert (oder gar nicht) */
export type Abgang = { opacity?: number; scale?: number; height?: number } | undefined

/** Voller Name zu einer Kennung (die Verwaltung sieht volle Namen) */
export function nameVon(d: Daten, id: string) {
  return vollerName(personVon(d, id))
}

/** „Online“, der Raum oder „Vor Ort“ */
export function ortText(t: Pick<Termin, "ort" | "raum">) {
  return t.ort === "online" ? "Online" : (t.raum ?? "Vor Ort")
}

/** 0,12 → „12 %“ */
export function prozent(anteil: number) {
  return `${Math.round(anteil * 100)} %`
}

// ---------------------------------------------------------------------------
// Dialog-Ziel: merkt sich den Eintrag auch während der Dialog zugeht
// ---------------------------------------------------------------------------

/**
 * Zustand für einen Dialog, der sich auf einen Eintrag bezieht. Anders als ein einfaches „Ziel oder null“
 * bleibt der Eintrag beim Schließen stehen, damit der Text nicht verschwindet, während der Dialog ausblendet.
 */
export function useZiel<T>() {
  const [zustand, setZustand] = useState<{ ziel: T | null; offen: boolean }>({ ziel: null, offen: false })
  return {
    ziel: zustand.ziel,
    offen: zustand.offen,
    oeffnen: (ziel: T) => setZustand({ ziel, offen: true }),
    setOffen: (offen: boolean) => setZustand((z) => ({ ...z, offen })),
  }
}

// ---------------------------------------------------------------------------
// Aufklappbare Karte
// ---------------------------------------------------------------------------

export function Aufklapp({ titel, zahl, children, className }: { titel: string; zahl?: number; children: React.ReactNode; className?: string }) {
  const [offen, setOffen] = useState(false)
  const id = useId()
  return (
    <section className={cn("rounded-card bg-card shadow-weich ring-1 ring-linie/70", className)}>
      <h2 className="font-heading text-h3">
        <button
          type="button"
          aria-expanded={offen}
          aria-controls={offen ? id : undefined}
          onClick={() => setOffen((o) => !o)}
          className="flex min-h-14 w-full items-center justify-between gap-3 rounded-card px-5 py-3 text-left outline-none transition-colors hover:bg-vertieft/45 focus-visible:ring-3 focus-visible:ring-ring/50 md:px-6"
        >
          <span className="flex flex-wrap items-center gap-2">
            {titel}
            {zahl !== undefined ? (
              <span className="rounded-[8px] bg-vertieft px-2 py-0.5 font-sans text-xs font-bold tabular-nums">
                <span className="sr-only">, </span>
                {zahl}
                <span className="sr-only"> {zahl === 1 ? "Eintrag" : "Einträge"}</span>
              </span>
            ) : null}
          </span>
          <motion.span animate={{ rotate: offen ? 180 : 0 }} transition={{ type: "spring", stiffness: 420, damping: 28 }} className="flex shrink-0 text-muted-foreground">
            <ChevronDown className="size-5" aria-hidden="true" />
          </motion.span>
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {offen ? (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 md:px-6 md:pb-6">{children}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Rollen
// ---------------------------------------------------------------------------

export const rollenInfo: Record<Rolle, { label: string; klasse: string }> = {
  schueler: { label: "Schüler", klasse: "bg-himmel" },
  tutor: { label: "Tutor", klasse: "bg-minze" },
  sv: { label: "SV", klasse: "bg-rosa" },
  lehrperson: { label: "Lehrperson", klasse: "bg-pfirsich" },
  schuladmin: { label: "Schuladmin", klasse: "bg-lila" },
  plattform: { label: "Plattform", klasse: "bg-butter" },
}

export function RollenChips({ rollen, className }: { rollen: Rolle[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Rollen">
      {rollen.map((r) => (
        <li key={r} className={cn("inline-flex h-6 items-center rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap text-tinte", rollenInfo[r].klasse)}>
          {rollenInfo[r].label}
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Listen, die bei wenig Platz zu Karten werden
// ---------------------------------------------------------------------------
//
// Eine Liste, ein Markup: Ab einer bestimmten Breite des Kastens (nicht des Bildschirms, denn daneben
// steht die Seitenleiste) liegen die Zellen als Tabellenzeile nebeneinander, darunter als Karte untereinander.
// Der umgebende Kasten braucht dafür die Klasse `@container`.

/** Spaltenköpfe der Tabellen-Ansicht; Screenreader bekommen die Beschriftung stattdessen je Zelle */
export function ListenKopf({ spalten, className }: { spalten: string[]; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("hidden items-center gap-x-4 border-b border-linie px-5 py-3.5", className)}>
      {spalten.map((s, i) => (
        <span key={i} className="text-label text-muted-foreground uppercase">
          {s}
        </span>
      ))}
    </div>
  )
}

// Ganze Klassenlisten als fester Text: Die Breiten-Varianten (@4xl, @5xl) müssen wörtlich im Quelltext stehen
const labelNurKarte = {
  "4xl": "text-label text-muted-foreground uppercase @4xl:sr-only",
  "5xl": "text-label text-muted-foreground uppercase @5xl:sr-only",
} as const

/**
 * Zelle mit Beschriftung. `labelSichtbar`: in der Karten-Ansicht steht die Beschriftung über dem Wert
 * (ab der Breite `ab` nur noch für Screenreader); sonst ist sie immer nur für Screenreader da.
 */
export function Zelle({
  label,
  children,
  className,
  labelSichtbar = false,
  ab = "4xl",
}: {
  label: string
  children: React.ReactNode
  className?: string
  labelSichtbar?: boolean
  ab?: keyof typeof labelNurKarte
}) {
  return (
    <div className={cn("grid min-w-0 grid-cols-1 content-center gap-0.5", className)}>
      <span className={labelSichtbar ? labelNurKarte[ab] : "sr-only"}>{label}</span>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// „Gespeichert“-Rückmeldung
// ---------------------------------------------------------------------------

/**
 * Merkt sich für kurze Zeit, welcher Abschnitt zuletzt gespeichert wurde.
 * `melden` wird nur aus Klick-Handlern aufgerufen (der Timer gehört also nicht zum Zeichnen).
 */
export function useGespeichertMarke() {
  const [marke, setMarke] = useState<{ bereich: string; nr: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const nr = useRef(0)
  function melden(bereich: string) {
    window.clearTimeout(timer.current)
    nr.current += 1
    setMarke({ bereich, nr: nr.current })
    timer.current = window.setTimeout(() => setMarke(null), 2600)
  }
  return { marke, melden }
}

const gespeichertStil = "inline-flex items-center gap-1 rounded-[8px] font-bold whitespace-nowrap text-gut-text"

/**
 * Kleines „Gespeichert“ mit Häkchen im Kopf eines Abschnitts: ploppt auf und verschwindet wieder.
 * Nur ab mittlerer Breite, wo es neben der Überschrift Platz hat (am Handy würde es den Inhalt verschieben;
 * dort meldet sich die `GespeichertFahne`).
 */
export function GespeichertMarke({ marke, bereich }: { marke: { bereich: string; nr: number } | null; bereich: string }) {
  return (
    // popLayout: Wird zweimal kurz hintereinander gespeichert, nimmt das alte Schild keinen Platz mehr ein,
    // während es ausblendet (sonst stehen kurz zwei nebeneinander und der Kopf bricht um)
    <span aria-hidden="true" className="relative hidden h-7 min-w-0 items-center justify-end sm:flex">
      <AnimatePresence initial={false} mode="popLayout">
        {marke && marke.bereich === bereich ? (
          <motion.span
            key={marke.nr}
            initial={{ opacity: 0, scale: 0.7, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 520, damping: 26 }}
            className={`h-7 bg-gut/12 px-2.5 text-xs ${gespeichertStil}`}
          >
            <Check className="size-3.5" />
            Gespeichert
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  )
}

/**
 * Dieselbe Rückmeldung fürs Handy: eine kleine Fahne unten in der Mitte, über der Menüleiste, die nichts verschiebt.
 * Enthält auch die Ansage für Screenreader (einmal je Seite einbauen).
 */
export function GespeichertFahne({ marke }: { marke: { bereich: string; nr: number } | null }) {
  return (
    <>
      <span role="status" className="sr-only">
        {marke ? "Gespeichert" : ""}
      </span>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+env(safe-area-inset-bottom))] z-40 flex justify-center sm:hidden">
        <AnimatePresence initial={false} mode="popLayout">
          {marke ? (
            <motion.span
              key={marke.nr}
              initial={{ opacity: 0, scale: 0.8, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ type: "spring", stiffness: 480, damping: 28 }}
              className={`h-10 bg-card px-4 text-small shadow-schwebend ring-1 ring-linie ${gespeichertStil}`}
            >
              <Check className="size-4" />
              Gespeichert
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
    </>
  )
}
