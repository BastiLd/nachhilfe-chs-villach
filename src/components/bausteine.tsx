"use client"

// Bausteine mit Verhalten, die mehrere Screens brauchen: Umschalter, Schalter, Leerzustand,
// Hinweis, Rückfrage vor heiklen Aktionen, beschriftetes Feld.

import { useEffect, useId, useRef, useState } from "react"
import { animate, motion, useMotionValue, useTransform, useVelocity } from "motion/react"
import { Check, CircleQuestionMark, Copy, Info, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react"

import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { SymbolKachel, type KachelTon, type Pastell } from "@/components/ds"
import { pastellZu, SchildFigur } from "@/components/schild-figur"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useHuepfen } from "@/hooks/use-huepfen"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import type { AvatarConfig } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Umschalter mit gleitender Markierung (Filter, keine Reiter)
// ---------------------------------------------------------------------------

/**
 * Wählt eine von mehreren Ansichten oder Filtern. Bedienung wie eine Gruppe von Umschalt-Knöpfen
 * (jeder Knopf sagt Screenreadern, ob er gedrückt ist); die Markierung gleitet zum gewählten Knopf.
 */
export function Segmente<T extends string>({
  werte,
  aktiv,
  onChange,
  label,
  className,
}: {
  werte: { key: T; label: string; zahl?: number }[]
  aktiv: T
  onChange: (k: T) => void
  /** Wofür die Auswahl ist (für Screenreader), z. B. „Buchungen filtern“ */
  label: string
  className?: string
}) {
  return (
    // Passt nicht alles in eine Zeile (Handy), brechen die Knöpfe um und füllen jede Zeile ganz aus: So steht jede
    // Auswahl vollständig da, nichts ist abgeschnitten und nichts muss seitlich gewischt werden.
    <div role="group" aria-label={label} className={cn("relative flex w-fit max-w-full flex-wrap gap-1 rounded-tile bg-vertieft p-1", className)}>
      <GleitMarke className="rounded-[12px] bg-card shadow-klein" />
      {werte.map((w) => (
        <button
          key={w.key}
          type="button"
          aria-pressed={aktiv === w.key}
          onClick={() => onChange(w.key)}
          className={cn(
            "relative flex h-10 grow items-center justify-center gap-1.5 rounded-[12px] px-2 text-small font-bold transition-[color,background-color,scale] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-[0.97] sm:gap-2 sm:px-4",
            aktiv === w.key ? "text-foreground" : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
          )}
        >
          {aktiv === w.key ? <GleitZiel className="rounded-[12px] bg-card shadow-klein" /> : null}
          <span className="relative">{w.label}</span>
          {w.zahl !== undefined ? <SegmentZahl zahl={w.zahl} /> : null}
        </button>
      ))}
    </div>
  )
}

/** Zahl neben einem Filter (z. B. „Offen 3“): hüpft kurz, wenn sie sich ändert */
function SegmentZahl({ zahl }: { zahl: number }) {
  const huepfen = useHuepfen(zahl)
  return (
    <span key={zahl} {...huepfen} className="relative rounded-[5px] bg-marke-hell px-1.5 text-xs text-marke-tief tabular-nums">
      {zahl}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Schalter (Ein/Aus) mit Feder, bewusst nicht ganz rund
// ---------------------------------------------------------------------------

/**
 * Tastatur für eine Gruppe aus Knöpfen mit `role="radio"` (an die Gruppe hängen, `onKeyDown`): Wie bei echten
 * Radioknöpfen wechseln die Pfeiltasten die Auswahl, Pos1 und Ende springen zum ersten und letzten Eintrag.
 * Dazu bekommt nur der gewählte Knopf `tabIndex={0}`, die anderen `-1`: Mit Tab kommt man zur Auswahl, nicht zu jedem Knopf.
 */
export function radioPfeile(e: React.KeyboardEvent<HTMLElement>) {
  const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
  if (!schritt && e.key !== "Home" && e.key !== "End") return
  const knoepfe = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'))
  const i = knoepfe.findIndex((k) => k === document.activeElement)
  if (i < 0) return
  e.preventDefault()
  const ziel = e.key === "Home" ? 0 : e.key === "End" ? knoepfe.length - 1 : (i + schritt + knoepfe.length) % knoepfe.length
  knoepfe[ziel].focus()
  knoepfe[ziel].click()
}

/** Weg des Knopfs im Schalter (px) */
const SCHALTER_WEG = 24

export function Schalter({ an, onChange, label, disabled }: { an: boolean; onChange: (an: boolean) => void; label: string; disabled?: boolean }) {
  const ruhig = useWenigerBewegung()
  const x = useMotionValue(an ? SCHALTER_WEG : 0)
  // Je schneller er rutscht, desto länger und flacher wird er; am Rand prallt er kurz ab
  const tempo = useVelocity(x)
  const lang = useTransform(tempo, (v) => 1 + Math.min(0.32, Math.abs(v) / 1500))
  const flach = useTransform(tempo, (v) => 1 - Math.min(0.2, Math.abs(v) / 2400))
  // Lang wird er nach hinten: Die vordere Kante bleibt, wo sie ist, und stößt nicht aus dem Schalter
  const vorne = useTransform(tempo, (v) => (v < 0 ? 0 : v > 0 ? 1 : 0.5))
  useEffect(() => {
    const ziel = an ? SCHALTER_WEG : 0
    if (ruhig) return x.jump(ziel)
    const lauf = animate(x, ziel, { type: "spring", stiffness: 560, damping: 23, mass: 0.8 })
    return () => lauf.stop()
  }, [an, ruhig, x])
  return (
    <button
      type="button"
      role="switch"
      aria-checked={an}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!an)}
      className={cn(
        // Die unsichtbare Fläche davor macht die Tippfläche 48 px hoch; sichtbar bleibt der Schalter 32 px
        "group/schalter relative flex h-8 w-14 shrink-0 items-center rounded-[10px] p-1 transition-colors outline-none before:absolute before:-inset-x-1 before:-inset-y-2 before:content-[''] focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
        // „Aus“ muss sich klar vom Hintergrund abheben (mindestens 3 : 1), darum kein blasses Grau
        an ? "bg-marke enabled:hover:bg-[color-mix(in_oklch,var(--ds-primaer),white_12%)]" : "bg-gedaempft/80 enabled:hover:bg-gedaempft"
      )}
    >
      {/* Beim Drücken zieht sich der Knopf etwas in die Breite, als ob er gleich losrutscht */}
      <motion.span
        style={{ x, scaleX: lang, scaleY: flach, originX: vorne }}
        className="flex size-6 items-center justify-center rounded-[7px] bg-white shadow-[0_2px_0_rgb(34_48_63/0.2)] transition-[scale] duration-150 motion-safe:group-enabled/schalter:group-active/schalter:scale-x-[1.22] motion-safe:group-enabled/schalter:group-active/schalter:scale-y-[0.9]"
      >
        {/* Das Häkchen zeichnet sich beim Einschalten: So sieht man „an“ auch ohne die Farbe */}
        <svg viewBox="0 0 24 24" fill="none" stroke="#22303f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
          <path d="M5 12.5 10 17.5 19 7" pathLength={1} strokeDasharray="1 2" className={cn("motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300", an ? "[stroke-dashoffset:0] motion-safe:delay-100" : "[stroke-dashoffset:1.4]")} />
        </svg>
      </motion.span>
    </button>
  )
}

/** Zeile mit Titel, Erklärung und Schalter */
export function SchalterZeile({
  titel,
  text,
  an,
  onChange,
  disabled,
}: {
  titel: string
  text?: string
  an: boolean
  onChange: (an: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="grid grid-cols-1 gap-0.5">
        <span className="font-bold">{titel}</span>
        {text ? <span className="text-small text-muted-foreground">{text}</span> : null}
      </span>
      <Schalter an={an} onChange={onChange} label={titel} disabled={disabled} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Leerzustand und Hinweise
// ---------------------------------------------------------------------------

/**
 * Leer-Zustand: Die eigene Figur schaut über ein Schild mit dem Symbol der Seite, dahinter Karopapier.
 * `gut`: Es ist nichts zu tun, und das ist erfreulich (grün, die Figur lacht). `klein`: in schmalen Karten und Spalten.
 * `ebene="h1"`, wenn er allein die ganze Seite füllt (z. B. eine ausgeschaltete Seite): Dann ist der Titel die
 * Hauptüberschrift, und Vorlese-Programme finden die Seite über ihre Überschrift.
 */
export function Leer({
  icon,
  titel,
  text,
  children,
  className,
  ebene = "p",
  klein = false,
  gut = false,
  farbe,
  gesicht,
}: {
  icon: LucideIcon
  titel: string
  text?: string
  children?: React.ReactNode
  className?: string
  ebene?: "h1" | "h2" | "p"
  klein?: boolean
  gut?: boolean
  /** Pastellton hinter der Figur; ohne Angabe je nach Titel verschieden */
  farbe?: Pastell
  /** Ausdruck der Figur; ohne Angabe neugierig, bei `gut` lachend */
  gesicht?: AvatarConfig["gesicht"]
}) {
  const Titel = ebene
  const { ich } = useAnsicht()
  const config = useAvatar(ich)
  return (
    <div
      data-leer=""
      className={cn(
        "relative isolate flex flex-col items-center gap-1.5 overflow-hidden rounded-card px-5 text-center ring-1 ring-inset",
        klein ? "pt-5 pb-6" : "pt-8 pb-9",
        gut ? "bg-gut/6 ring-gut/30" : "bg-vertieft/35 ring-linie/80",
        className
      )}
    >
      <span aria-hidden="true" className="kariert absolute inset-0 -z-10" />
      <SchildFigur config={config} icon={icon} farbe={farbe ?? (gut ? "minze" : pastellZu(titel))} gesicht={gesicht ?? (gut ? "lachend" : "neugierig")} className={cn("mb-2", klein ? "text-[0.78rem]" : "text-[0.95rem]")} />
      <Titel className="font-heading text-h3 text-balance">{titel}</Titel>
      {text ? <p className="max-w-md text-small text-balance text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-3 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  )
}

const hinweisArt = {
  info: { icon: Info, klasse: "bg-himmel/60 text-foreground", symbol: "text-auf-himmel" },
  datenschutz: { icon: ShieldCheck, klasse: "bg-minze/60 text-foreground", symbol: "text-auf-minze" },
  achtung: { icon: TriangleAlert, klasse: "bg-butter/70 text-foreground", symbol: "text-auf-butter" },
} as const

/** Kasten mit Symbol: Erklärung, Datenschutz-Hinweis oder Warnung */
export function Hinweis({ art = "info", titel, children, className }: { art?: keyof typeof hinweisArt; titel?: string; children: React.ReactNode; className?: string }) {
  const a = hinweisArt[art]
  return (
    <div className={cn("flex gap-3 rounded-tile p-4", a.klasse, className)}>
      <a.icon className={cn("mt-0.5 size-5 shrink-0", a.symbol)} aria-hidden="true" />
      <div className="grid grid-cols-1 gap-1 text-small">
        {titel ? <p className="font-bold">{titel}</p> : null}
        <div className="grid grid-cols-1 gap-1 [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-2">{children}</div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Rückfrage vor heiklen Aktionen (Absagen, Löschen, Ablehnen)
// ---------------------------------------------------------------------------

/**
 * Kopf eines Fensters: links ein farbiges Zeichen, daneben der Titel. Die Erklärung steht am Handy in voller Breite darunter,
 * sonst unter dem Titel. Geht es um eine Person, winkt dort sie selbst (fenster-kopf.tsx).
 */
export function FensterTitel({ icon, ton = "himmel", titel, text }: { icon: LucideIcon; ton?: KachelTon; titel: React.ReactNode; text?: React.ReactNode }) {
  return (
    <DialogHeader className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2.5 sm:gap-y-1.5">
      <SymbolKachel icon={icon} ton={ton} />
      <DialogTitle className="flex min-h-11 items-center text-balance">{titel}</DialogTitle>
      {text ? <DialogDescription className="col-span-2 sm:col-span-1 sm:col-start-2">{text}</DialogDescription> : null}
    </DialogHeader>
  )
}

export function Rueckfrage({
  open,
  onOpenChange,
  titel,
  text,
  bestaetigen,
  onBestaetigen,
  gefaehrlich = false,
  gesperrt = false,
  icon,
  ton,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  titel: string
  text?: React.ReactNode
  /** Beschriftung des Knopfes, z. B. „Termin absagen“ */
  bestaetigen: string
  onBestaetigen: () => void
  gefaehrlich?: boolean
  /** Knopf noch gesperrt (z. B. solange kein Grund gewählt ist) */
  gesperrt?: boolean
  /** Symbol neben dem Titel; ohne Angabe ein Warndreieck (gefährlich) oder ein Fragezeichen */
  icon?: LucideIcon
  ton?: KachelTon
  /** Zusätzliche Eingaben (Grund, Begründung) */
  children?: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <FensterTitel icon={icon ?? (gefaehrlich ? TriangleAlert : CircleQuestionMark)} ton={ton ?? (gefaehrlich ? "rosa" : "himmel")} titel={titel} text={text} />
        {children}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Zurück
          </Button>
          <Button
            type="button"
            disabled={gesperrt}
            variant={gefaehrlich ? "gefahr" : "default"}
            onClick={() => {
              onBestaetigen()
              onOpenChange(false)
            }}
          >
            {bestaetigen}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Kleiner Helfer: Zustand für eine Rückfrage, die sich auf einen Eintrag bezieht */
export function useRueckfrage<T>() {
  // Offen und Eintrag getrennt: Beim Schließen bleibt der Eintrag stehen, sonst wechseln Titel und Text
  // mitten im Ausblenden. Im Bestätigen-Handler deshalb immer `offen` prüfen, nicht nur `ziel`.
  const [ziel, setZiel] = useState<T | null>(null)
  const [offen, setOffen] = useState(false)
  return {
    ziel,
    offen,
    oeffnen: (z: T) => {
      setZiel(z)
      setOffen(true)
    },
    schliessen: () => setOffen(false),
  }
}

// ---------------------------------------------------------------------------
// Beschriftetes Feld
// ---------------------------------------------------------------------------

/**
 * Beschriftung über einem Eingabefeld; `children` bekommt die passende id. `content-start`: Stehen zwei Felder
 * nebeneinander und nur eines hat einen Hinweis darunter, fangen beide trotzdem auf derselben Höhe an.
 */
export function Feld({ label, hinweis, fehler, children, className }: { label: string; hinweis?: string; fehler?: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn("grid grid-cols-1 content-start gap-1.5", className)}>
      <label htmlFor={id} className="text-label text-muted-foreground uppercase">
        {label}
      </label>
      {children(id)}
      {fehler ? (
        <p key={fehler} data-feld-fehler="" className="text-small font-bold text-schlecht-text" role="alert">
          {fehler}
        </p>
      ) : hinweis ? (
        <p className="text-xs text-muted-foreground">{hinweis}</p>
      ) : null}
    </div>
  )
}

/** Auswahl-Chips (mehrere möglich), z. B. Fächer oder Klassen. `zeichen` steht vor dem Namen (bei Fächern <FachZeichen />). */
export function ChipAuswahl({
  werte,
  gewaehlt,
  onChange,
  label,
  zeichen,
}: {
  werte: readonly string[]
  gewaehlt: string[]
  onChange: (neu: string[]) => void
  label: string
  zeichen?: (wert: string) => React.ReactNode
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {werte.map((w) => {
        const an = gewaehlt.includes(w)
        return (
          <button
            key={w}
            type="button"
            aria-pressed={an}
            onClick={() => onChange(an ? gewaehlt.filter((x) => x !== w) : [...gewaehlt, w])}
            className={cn(
              "flex h-10 items-center gap-2 rounded-[10px] px-3.5 text-small font-bold ring-2 transition-[color,background-color,box-shadow,scale] duration-150 outline-none focus-visible:ring-ring motion-safe:active:scale-[0.97]",
              zeichen && "pl-1.5",
              an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
            )}
          >
            {zeichen?.(w)}
            {w}
          </button>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Rückmeldung „Kopiert“
// ---------------------------------------------------------------------------

/**
 * Merkt sich kurz (1,6 s), was gerade erledigt wurde, z. B. welcher Text kopiert ist. Danach wieder null.
 * `[marke, setzen] = useKurzeMarke<string>()`; `setzen("Titel")` nach dem Kopieren.
 */
export function useKurzeMarke<T>(dauer = 1600) {
  const [marke, setMarke] = useState<T | null>(null)
  const uhr = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(uhr.current), [])
  function setzen(wert: T) {
    window.clearTimeout(uhr.current)
    setMarke(wert)
    uhr.current = window.setTimeout(() => setMarke(null), dauer)
  }
  return [marke, setzen] as const
}

/** Symbol für „Kopieren“-Knöpfe: Nach dem Kopieren springt kurz ein Häkchen an seine Stelle */
export function KopierSymbol({ kopiert }: { kopiert: boolean }) {
  return kopiert ? <Check aria-hidden="true" className="motion-safe:animate-[plopp_0.4s_cubic-bezier(0.34,1.56,0.64,1)]" /> : <Copy aria-hidden="true" />
}
