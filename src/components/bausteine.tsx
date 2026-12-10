"use client"

// Bausteine mit Verhalten, die mehrere Screens brauchen: Umschalter, Schalter, Leerzustand,
// Hinweis, Rückfrage vor heiklen Aktionen, beschriftetes Feld.

import { useEffect, useId, useRef, useState } from "react"
import { motion } from "motion/react"
import { Check, Copy, Info, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useHuepfen } from "@/hooks/use-huepfen"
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
  const id = useId()
  const leiste = useRef<HTMLDivElement>(null)
  // Ist die Leiste breiter als der Platz (Handy), lässt sie sich wischen. Ein weicher Rand zeigt, auf
  // welcher Seite es weitergeht, und der gewählte Knopf wird immer ganz ins Bild gerollt.
  const [rand, setRand] = useState({ links: false, rechts: false })
  useEffect(() => {
    const el = leiste.current
    if (!el) return
    const messen = () => setRand({ links: el.scrollLeft > 2, rechts: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 })
    const beobachter = new ResizeObserver(messen)
    beobachter.observe(el)
    el.addEventListener("scroll", messen, { passive: true })
    return () => {
      beobachter.disconnect()
      el.removeEventListener("scroll", messen)
    }
  }, [])
  useEffect(() => {
    const el = leiste.current
    const knopf = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!el || !knopf || el.scrollWidth <= el.clientWidth) return
    // Nur die Leiste rollen, nie die ganze Seite
    if (knopf.offsetLeft < el.scrollLeft) el.scrollTo({ left: knopf.offsetLeft - 8, behavior: "smooth" })
    else if (knopf.offsetLeft + knopf.offsetWidth > el.scrollLeft + el.clientWidth) el.scrollTo({ left: knopf.offsetLeft + knopf.offsetWidth - el.clientWidth + 8, behavior: "smooth" })
  }, [aktiv])
  const maske = rand.links && rand.rechts ? "[mask-image:linear-gradient(90deg,transparent,#000_28px,#000_calc(100%-28px),transparent)]" : rand.rechts ? "[mask-image:linear-gradient(90deg,#000_calc(100%-28px),transparent)]" : rand.links ? "[mask-image:linear-gradient(90deg,transparent,#000_28px)]" : ""
  return (
    <div
      ref={leiste}
      role="group"
      aria-label={label}
      className={cn("flex w-fit max-w-full gap-1 overflow-x-auto rounded-tile bg-vertieft p-1 [scrollbar-width:none]", maske, className)}
    >
      {werte.map((w) => (
        <button
          key={w.key}
          type="button"
          aria-pressed={aktiv === w.key}
          onClick={() => onChange(w.key)}
          className={cn(
            "relative flex h-10 shrink-0 items-center gap-2 rounded-[12px] px-3 text-small font-bold transition-[color,background-color,scale] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-[0.97] sm:px-4",
            aktiv === w.key ? "text-foreground" : "text-muted-foreground hover:bg-card/50 hover:text-foreground"
          )}
        >
          {aktiv === w.key ? (
            <motion.span layoutId={`segment-${id}`} className="absolute inset-0 rounded-[12px] bg-card shadow-weich" transition={{ type: "spring", stiffness: 480, damping: 34 }} />
          ) : null}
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

export function Schalter({ an, onChange, label, disabled }: { an: boolean; onChange: (an: boolean) => void; label: string; disabled?: boolean }) {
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
        an ? "justify-end bg-marke enabled:hover:bg-[color-mix(in_oklch,var(--ds-primaer),white_12%)]" : "justify-start bg-gedaempft/80 enabled:hover:bg-gedaempft"
      )}
    >
      {/* Beim Drücken zieht sich der Knopf etwas in die Breite, als ob er gleich losrutscht */}
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 30 }} className="size-6 rounded-[7px] bg-white shadow-[0_2px_0_rgb(34_48_63/0.2)] transition-[scale] duration-150 motion-safe:group-enabled/schalter:group-active/schalter:scale-x-[1.22] motion-safe:group-enabled/schalter:group-active/schalter:scale-y-[0.9]" />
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
 * Leer-Zustand. `ebene="h1"`, wenn er allein die ganze Seite füllt (z. B. eine ausgeschaltete Seite): Dann ist der
 * Titel die Hauptüberschrift, und Vorlese-Programme finden die Seite über ihre Überschrift.
 */
export function Leer({ icon: Icon, titel, text, children, className, ebene = "p" }: { icon?: LucideIcon; titel: string; text?: string; children?: React.ReactNode; className?: string; ebene?: "h1" | "h2" | "p" }) {
  const Titel = ebene
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-card border-2 border-dashed border-linie px-6 py-12 text-center", className)}>
      {Icon ? <Icon className="size-8 text-muted-foreground motion-safe:animate-[schweben_3.6s_ease-in-out_infinite]" aria-hidden="true" /> : null}
      <Titel className="font-heading text-h3">{titel}</Titel>
      {text ? <p className="max-w-md text-small text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  )
}

const hinweisArt = {
  info: { icon: Info, klasse: "bg-himmel/60 text-foreground", symbol: "text-[#1f5d99] dark:text-foreground" },
  datenschutz: { icon: ShieldCheck, klasse: "bg-minze/60 text-foreground", symbol: "text-gut-text dark:text-foreground" },
  achtung: { icon: TriangleAlert, klasse: "bg-butter/70 text-foreground", symbol: "text-[#7a5a00] dark:text-foreground" },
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

export function Rueckfrage({
  open,
  onOpenChange,
  titel,
  text,
  bestaetigen,
  onBestaetigen,
  gefaehrlich = false,
  gesperrt = false,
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
  /** Zusätzliche Eingaben (Grund, Begründung) */
  children?: React.ReactNode
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{titel}</DialogTitle>
          {text ? <DialogDescription>{text}</DialogDescription> : null}
        </DialogHeader>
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

/** Beschriftung über einem Eingabefeld; `children` bekommt die passende id */
export function Feld({ label, hinweis, fehler, children, className }: { label: string; hinweis?: string; fehler?: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn("grid grid-cols-1 gap-1.5", className)}>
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

/** Auswahl-Chips (mehrere möglich), z. B. Fächer oder Klassen */
export function ChipAuswahl({ werte, gewaehlt, onChange, label }: { werte: readonly string[]; gewaehlt: string[]; onChange: (neu: string[]) => void; label: string }) {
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
              "h-10 rounded-[10px] px-3.5 text-small font-bold ring-2 transition-[color,background-color,box-shadow,scale] duration-150 outline-none focus-visible:ring-ring motion-safe:active:scale-[0.97]",
              an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
            )}
          >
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
