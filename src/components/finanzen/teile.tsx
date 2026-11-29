"use client"

// Gemeinsame Teile der beiden Finanzen-Screens: Diagrammfarben, Status-Schild, Symbol je Rechnungsart,
// mitzählende Zahl, Regler, Schul-Kachel und die Breite eines Kastens (für die Diagramme).

import { useEffect, useRef, useState, type RefObject } from "react"
import { animate } from "motion/react"
import { Ban, CalendarClock, CircleCheck, CircleX, Gift, Hourglass, Infinity as Unendlich, Megaphone, Receipt, Send, TriangleAlert, type LucideIcon } from "lucide-react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { fachFarbKlasse } from "@/lib/data-design"
import type { ZahlStand } from "@/lib/finanzen"
import type { RechnungArt } from "@/lib/finanzen-daten"
import type { LizenzStufe, Schule } from "@/lib/modell"
import { lizenzStufen, useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Diagrammfarben
// ---------------------------------------------------------------------------

/**
 * Feste Farben für die Diagramme, je hell und dunkel, mit dem Prüfskript der Datenvisualisierung gerechnet
 * (alle Paare auch bei Farbfehlsichtigkeit unterscheidbar, mind. 3 : 1 zur Karte). Bewusst nicht die Haupt- und
 * Akzentfarbe der Schule: Die kann die Verwaltung ändern, und dann würden Reihen gleich aussehen.
 * Die Farbtöne passen zu den Lizenzen bei „Werbung & Lizenzen“: Werbung orange, jährlich blau, einmalig lila.
 * Ausgaben sind ruhiges Grau (sie liegen unter der Nulllinie und sollen nicht schreien).
 */
export const FIN_FARBEN =
  "[--fin-werbung:#e8622e] [--fin-jaehrlich:#1597a5] [--fin-einmalig:#6450dc] [--fin-kosten:#868ba3] dark:[--fin-werbung:#e0662f] dark:[--fin-jaehrlich:#1497a8] dark:[--fin-einmalig:#7c6ff0] dark:[--fin-kosten:#7d82a0]"

export type SerieKey = "werbung" | "jaehrlich" | "einmalig" | "kosten"

/** Reihenfolge = Stapel von unten nach oben (Werbung kommt jeden Monat, die Lizenzen selten), Ausgaben unter null */
export const SERIEN: { key: SerieKey; name: string; farbe: string }[] = [
  { key: "werbung", name: "Werbung", farbe: "var(--fin-werbung)" },
  { key: "jaehrlich", name: "Lizenzen jährlich", farbe: "var(--fin-jaehrlich)" },
  { key: "einmalig", name: "Lizenzen einmalig", farbe: "var(--fin-einmalig)" },
  { key: "kosten", name: "Ausgaben", farbe: "var(--fin-kosten)" },
]

/**
 * Schraffur für die Prognose: schräge Streifen in der Farbe der Reihe auf einem Hauch derselben Farbe. Liest sich
 * hell wie dunkel als „noch nicht da“ (blasse Deckkraft wirkte auf dunklem Grund schlammig braun).
 */
export function schraffur(farbe: string) {
  return `repeating-linear-gradient(135deg, ${farbe} 0 2px, color-mix(in oklab, ${farbe} 18%, transparent) 2px 5px)`
}

/** Farbkästchen für Legenden (Rechteck, weil die Reihen Balken sind); `muster`: schraffiert wie die Prognose */
export function Farbfeld({ farbe, muster, className }: { farbe: string; muster?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-3 shrink-0 rounded-[4px]", className)}
      style={muster ? { background: schraffur(farbe), boxShadow: `inset 0 0 0 1px ${farbe}` } : { background: farbe }}
    />
  )
}

// ---------------------------------------------------------------------------
// Status und Art einer Rechnung
// ---------------------------------------------------------------------------

const standStil: Record<ZahlStand, { label: string; klasse: string; icon: LucideIcon }> = {
  angefragt: { label: "Angefragt", klasse: "bg-lila text-marke-tief dark:text-foreground", icon: Send },
  offen: { label: "Offen", klasse: "bg-achtung/15 text-achtung-text", icon: Hourglass },
  ueberfaellig: { label: "Überfällig", klasse: "bg-schlecht/12 text-schlecht-text", icon: TriangleAlert },
  bezahlt: { label: "Bezahlt", klasse: "bg-gut/12 text-gut-text", icon: CircleCheck },
  storniert: { label: "Storniert", klasse: "bg-vertieft text-muted-foreground", icon: Ban },
  // Ruhig, nicht rot: Für die Schule ist eine abgelehnte Anfrage eine Auskunft, kein Fehler
  abgelehnt: { label: "Abgelehnt", klasse: "bg-vertieft text-muted-foreground", icon: CircleX },
}

/** Schild mit Symbol und Text, nie nur Farbe */
export function StandBadge({ stand, className }: { stand: ZahlStand; className?: string }) {
  const s = standStil[stand]
  return (
    <span className={cn("inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap", s.klasse, className)}>
      <s.icon className="size-3.5" aria-hidden="true" />
      {s.label}
    </span>
  )
}

const artStil: Record<RechnungArt, { icon: LucideIcon; klasse: string }> = {
  werbung: { icon: Megaphone, klasse: "bg-pfirsich text-[#9a3a12]" },
  "lizenz-jaehrlich": { icon: CalendarClock, klasse: "bg-himmel text-[#1f5d99]" },
  "lizenz-einmalig": { icon: Unendlich, klasse: "bg-lila text-marke-tief" },
  kosten: { icon: Receipt, klasse: "bg-vertieft text-muted-foreground" },
}

/** Pastell-Kachel mit dem Symbol der Rechnungsart (wie die Lizenz-Symbole bei „Werbung & Lizenzen“) */
export function ArtSymbol({ art, className }: { art: RechnungArt; className?: string }) {
  const s = artStil[art]
  return (
    <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground", s.klasse, className)}>
      <s.icon className="size-[18px]" />
    </span>
  )
}

// ---------------------------------------------------------------------------
// Lizenz-Schild und Schul-Kachel (sehen aus wie bei „Schulen“ und „Werbung & Lizenzen“)
// ---------------------------------------------------------------------------

export const stufenSymbol: Record<LizenzStufe, LucideIcon> = {
  "werbung-wenig": Megaphone,
  "werbung-normal": Megaphone,
  einmalig: Unendlich,
  jaehrlich: CalendarClock,
  freigestellt: Gift,
}

export function LizenzBadge({ stufe, className }: { stufe: LizenzStufe; className?: string }) {
  const s = lizenzStufen[stufe]
  const Icon = stufenSymbol[stufe]
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-bold whitespace-nowrap",
        // Schrift auf Pastell: im dunklen Design sind die Pastelltöne dunkel, darum dort eine helle Schrift
        s.mitWerbung ? "bg-pfirsich text-[#9a3a12] dark:text-cta-tief" : "bg-minze text-gut-text",
        className
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {s.name}
    </span>
  )
}

/** „CHS“, „BG“, „HTL“; sonst die Anfangsbuchstaben */
function kuerzel(name: string) {
  const teile = name.split(/[\s/]+/).filter(Boolean)
  const erstes = teile[0] ?? "?"
  if (erstes.length <= 4 && erstes === erstes.toUpperCase()) return erstes.slice(0, 3)
  return teile
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 3)
}

export function SchulKachel({ schule, className }: { schule: Schule; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center rounded-[12px] font-heading text-small font-extrabold text-tinte", fachFarbKlasse[schule.farbe], className)}>
      {kuerzel(schule.name)}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Zahl, die mitzählt
// ---------------------------------------------------------------------------

// ===== KI START: Mitzählende Zahl =====
/**
 * Zeigt eine Zahl, die bei jeder Änderung mit einer Feder zum neuen Wert läuft (z. B. wenn der Regler bewegt
 * oder eine Rechnung bezahlt wird). Beim ersten Zeichnen steht sofort der richtige Wert da, damit Server und
 * Browser dasselbe zeigen. Bei „weniger Bewegung“ springt sie direkt. Screenreader lesen nur den Endwert.
 *
 * Gleich nach dem Laden wechselt der Bestand von den Beispieldaten (Server) zum eigenen Stand im Browser. Das ist
 * keine Änderung, die man sehen soll: Dann steht der neue Wert sofort da, ohne Zählen (sonst liefe nach jedem
 * Neuladen z. B. „40 €“ zu „20 €“, während der Text daneben schon stimmt).
 */
export function ZaehlZahl({
  wert,
  format,
  schritt = 100,
  className,
}: {
  wert: number
  format: (n: number) => string
  /** Unterwegs auf diese Schritte runden (Standard 100 = ganze Euro bei Cent), damit keine krummen Kommastellen aufblitzen */
  schritt?: number
  className?: string
}) {
  const weniger = useWenigerBewegung()
  const bereit = useBereit()
  const [anzeige, setAnzeige] = useState(wert)
  // Wechsel vom Server- zum Browser-Stand (oder „weniger Bewegung“ ändert sich): schon beim Zeichnen den neuen
  // Wert nehmen, damit kein einziges Bild den alten zeigt
  const [rahmen, setRahmen] = useState({ bereit, weniger })
  if (rahmen.bereit !== bereit || rahmen.weniger !== weniger) {
    setRahmen({ bereit, weniger })
    setAnzeige(wert)
  }
  const aktuell = useRef(wert)
  const bereitGesehen = useRef(bereit)
  useEffect(() => {
    const ersterStand = bereit && !bereitGesehen.current
    bereitGesehen.current = bereit
    if (weniger || ersterStand || aktuell.current === wert) {
      aktuell.current = wert
      return
    }
    const lauf = animate(aktuell.current, wert, {
      type: "spring",
      stiffness: 120,
      damping: 22,
      restDelta: 0.5,
      onUpdate: (v) => {
        aktuell.current = v
        setAnzeige(v)
      },
    })
    return () => lauf.stop()
  }, [wert, weniger, bereit])
  return (
    <span className={className}>
      <span aria-hidden="true">{format(weniger || anzeige === wert ? wert : Math.round(anzeige / schritt) * schritt)}</span>
      <span className="sr-only">{format(wert)}</span>
    </span>
  )
}
// ===== KI ENDE: Mitzählende Zahl =====

// ---------------------------------------------------------------------------
// Regler (Schieberegler mit kantigem 3D-Griff)
// ---------------------------------------------------------------------------

/**
 * Schieberegler: 40 px hohe Tippfläche, sichtbar eine 10 px Spur, die bis zum Griff gefüllt ist.
 * Der Griff ist bewusst nicht rund (wie die Knöpfe) und hat unten eine Kante wie ein 3D-Knopf.
 */
export function Regler({
  id,
  wert,
  min,
  max,
  schritt = 1,
  onChange,
  textWert,
  farbe = "var(--ds-primaer)",
  className,
}: {
  id?: string
  wert: number
  min: number
  max: number
  schritt?: number
  onChange: (n: number) => void
  /** Was Screenreader beim Verschieben ansagen, z. B. „3 Jahre“ */
  textWert: string
  farbe?: string
  className?: string
}) {
  const anteil = ((wert - min) / (max - min || 1)) * 100
  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={schritt}
      value={wert}
      aria-valuetext={textWert}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ "--anteil": `${anteil}%`, "--regler": farbe } as React.CSSProperties}
      className={cn(
        "h-10 w-full cursor-pointer appearance-none rounded-[10px] bg-transparent bg-no-repeat outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        "[background-image:linear-gradient(to_right,var(--regler)_var(--anteil),var(--ds-vertieft)_var(--anteil))] [background-position:center] [background-size:100%_10px]",
        "[&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[9px] [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-(--regler) [&::-webkit-slider-thumb]:bg-card [&::-webkit-slider-thumb]:shadow-[0_3px_0_rgb(27_31_59/0.28)] [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:translate-y-px active:[&::-webkit-slider-thumb]:shadow-[0_1px_0_rgb(27_31_59/0.28)]",
        "[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-[9px] [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-(--regler) [&::-moz-range-thumb]:bg-card [&::-moz-range-thumb]:shadow-[0_3px_0_rgb(27_31_59/0.28)] [&::-moz-range-track]:bg-transparent",
        className
      )}
    />
  )
}

// ---------------------------------------------------------------------------
// Breite eines Kastens (Diagramme rechnen in echten Pixeln, damit Schrift und Balken scharf und gleich groß bleiben)
// ---------------------------------------------------------------------------

export function useBreite(ref: RefObject<HTMLElement | null>) {
  const [breite, setBreite] = useState<number | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const beobachter = new ResizeObserver(([eintrag]) => setBreite(Math.round(eintrag.contentRect.width)))
    beobachter.observe(el)
    return () => beobachter.disconnect()
  }, [ref])
  return breite
}
