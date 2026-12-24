"use client"

// Farbwahl für Haupt- und Akzentfarbe: ausgesuchte Farben (alle gut lesbar) und „Eigene Farbe“ mit Farbfeld und
// Hex-Code. Für eigene Farben prüft die App sofort den Kontrast und bietet die nächste lesbare Farbe an.
// Stammt die Farbe aus einer Vorlage (z. B. Halloween), heißt sie wie dort („Nachtlila“) und bleibt zugeklappt.

import { useId, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, CircleAlert, CircleCheck, Pipette, Wand2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { kontrast, kontrastText, lesbarGegen, normHex } from "@/lib/design-vorlagen"
import { cn } from "@/lib/utils"

/** Kontrast der Schrift auf einer Farbe, mit Reparatur-Knopf, wenn er nicht reicht */
export type SchriftPruefung = {
  /** Farbe der Schrift auf der gewählten Farbe */
  schrift: string
  /** z. B. „Weiße Schrift darauf“ */
  name: string
  /** In welche Richtung die Farbe wandern muss, damit die Schrift lesbar wird */
  richtung: "heller" | "dunkler"
  /** Beschriftung des Reparatur-Knopfs, z. B. „Passend abdunkeln“ */
  reparatur: string
  /**
   * Steht die Farbe auch selbst als Schrift (Hauptfarbe: Links, Zeile über Titeln)? Dann muss sie auch auf diesen
   * Gründen lesbar sein. So prüft diese Zeile genau wie die Lesbarkeits-Prüfung, und ein Klick repariert beides.
   */
  alsSchrift?: { name: string; gruende: string[] }
}

const MINDESTENS = 4.5

/**
 * Auf- und Zuklappen mit Feder. Abgeschnitten (overflow hidden) wird nur während der Bewegung: Danach ist der Inhalt
 * frei, sonst fehlten am Rand Teile von Auswahlrahmen, Häkchen und Fokus-Ringen.
 */
export const aufklappen = {
  initial: { height: 0, opacity: 0, overflow: "hidden" },
  animate: { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } },
  exit: { height: 0, opacity: 0, overflow: "hidden" },
} as const
/** Bei „Weniger Bewegung“: nur ein- und ausblenden, ohne Feder */
export const einblenden = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } as const
export const aufklappFeder = { type: "spring", stiffness: 420, damping: 38, opacity: { duration: 0.16 } } as const
export const einblendZeit = { duration: 0.16 } as const

export function Farbwahl({
  titel,
  farben,
  wert,
  onChange,
  pruefung,
  vorlagenFarbe,
}: {
  titel: string
  farben: { wert: string; name: string }[]
  wert: string
  onChange: (w: string) => void
  pruefung: SchriftPruefung
  /** Die Farbe stammt aus einer Vorlage: Name der Farbe und der Vorlage (statt „Eigene Farbe“) */
  vorlagenFarbe?: { name: string; vorlage: string } | null
}) {
  const id = useId()
  const ruhig = useWenigerBewegung()
  const gewaehlt = farben.find((f) => f.wert.toLowerCase() === wert.toLowerCase())
  const ausVorlage = !gewaehlt && vorlagenFarbe ? vorlagenFarbe : null
  // Wirklich eigene Farbe (weder ausgesucht noch aus einer Vorlage): Dann ist der Hex-Code gleich offen
  const eigen = !gewaehlt && !ausVorlage
  // Offen, sobald eine eigene Farbe gilt; sonst nur, wenn jemand „Eigene Farbe“ antippt. Wer im offenen Bereich tippt
  // oder wählt, behält ihn offen (auch wenn der Code dabei kurz einer ausgesuchten Farbe entspricht).
  const [aufgeklappt, setAufgeklappt] = useState(false)
  const offen = aufgeklappt || eigen
  const imBereich = (w: string) => {
    setAufgeklappt(true)
    onChange(w)
  }
  return (
    <div role="group" aria-label={titel} className="grid grid-cols-1 content-start gap-2">
      <span className="text-label text-muted-foreground uppercase">
        {titel}
        <span className="text-foreground normal-case"> · {gewaehlt ? gewaehlt.name : ausVorlage ? `${ausVorlage.name} (${ausVorlage.vorlage})` : "Eigene Farbe"}</span>
      </span>
      {/* Am Handy 40 px und engere Abstände: So passen alle sechs Felder auch auf 360 px breite Geräte in eine Reihe */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {farben.map((f) => {
          const an = gewaehlt?.wert === f.wert
          return (
            <button
              key={f.wert}
              type="button"
              aria-label={f.name}
              aria-pressed={an}
              onClick={() => onChange(f.wert)}
              className={cn(
                "flex size-10 items-center justify-center rounded-[12px] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] ring-offset-2 ring-offset-card transition-transform duration-300 ease-feder outline-none focus-visible:ring-3 focus-visible:ring-ring active:translate-y-0.5 motion-safe:hover:scale-110 sm:size-11",
                an && "ring-3 ring-foreground/70"
              )}
              style={{ background: f.wert }}
            >
              {an ? <Check className="size-5 text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.4)]" aria-hidden="true" /> : null}
            </button>
          )
        })}
        {/* Eigene Farbe: Regenbogen-Rand, innen die eigene Farbe oder die der Vorlage (sonst eine Pipette) */}
        <button
          type="button"
          aria-label={eigen ? `Eigene Farbe ${wert}` : ausVorlage ? `Farbe der Vorlage ${ausVorlage.vorlage}: ${ausVorlage.name}, als eigene Farbe bearbeiten` : "Eigene Farbe wählen"}
          data-tipp={offen && !eigen ? "Farbfeld schließen" : ausVorlage ? `${ausVorlage.name} (${ausVorlage.vorlage}) anpassen` : eigen ? "Deine eigene Farbe" : "Eigene Farbe wählen"}
          aria-pressed={!gewaehlt}
          aria-expanded={offen}
          aria-controls={`${id}-eigen`}
          onClick={() => setAufgeklappt((o) => (eigen ? true : !o))}
          className={cn(
            "flex size-10 items-center justify-center rounded-[12px] bg-[conic-gradient(from_200deg,#ff6b6b,#ffc94a,#5ccb8a,#4cc3ff,#8b7bff,#ff6bd5,#ff6b6b)] p-[3px] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] ring-offset-2 ring-offset-card transition-transform duration-300 ease-feder outline-none focus-visible:ring-3 focus-visible:ring-ring active:translate-y-0.5 motion-safe:hover:scale-110 sm:size-11",
            !gewaehlt && "ring-3 ring-foreground/70"
          )}
        >
          <span className="flex size-full items-center justify-center rounded-[9px] bg-card" style={gewaehlt ? undefined : { background: wert }}>
            {gewaehlt ? <Pipette className="size-4.5 text-foreground" aria-hidden="true" /> : <Check className="size-5 text-white drop-shadow-[0_1px_1px_rgb(0_0_0/0.5)]" aria-hidden="true" />}
          </span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {offen ? (
          <motion.div key="eigen" id={`${id}-eigen`} {...(ruhig ? einblenden : aufklappen)} transition={ruhig ? einblendZeit : aufklappFeder}>
            <div className="grid grid-cols-1 gap-2 pt-1">
              <FarbEingabe label={`${titel}, eigene Farbe`} wert={wert} onChange={imBereich} />
              <KontrastZeile farbe={wert} pruefung={pruefung} onReparieren={imBereich} />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/** Farbfeld (öffnet die Farbauswahl des Geräts) und Hex-Code zum Eintippen */
export function FarbEingabe({ label, wert, onChange, disabled }: { label: string; wert: string; onChange: (w: string) => void; disabled?: boolean }) {
  const fehlerId = useId()
  // Eingetippter Text und der Wert, zu dem er gehört. Ändert sich der Wert von außen (Farbfeld, „Passend abdunkeln“),
  // gilt wieder der Wert: So steht nie ein alter Code im Feld.
  // „fertig“: erst nach dem Verlassen des Feldes meckern, nicht schon mitten im Tippen
  const [eingabe, setEingabe] = useState<{ roh: string; zu: string; fertig: boolean } | null>(null)
  const gilt = eingabe && eingabe.zu.toLowerCase() === wert.toLowerCase() ? eingabe : null
  const text = gilt?.roh ?? null
  const setText = (roh: string | null, zu = wert) => setEingabe(roh === null ? null : { roh, zu, fertig: false })
  const anzeige = text ?? wert
  const fehler = gilt?.fertig && gilt.roh.trim() !== "" && !normHex(gilt.roh) ? "Bitte als #RRGGBB eingeben, z. B. #007987." : undefined
  return (
    <div className="grid grid-cols-1 gap-1">
      <div className="flex items-center gap-2">
        {/* Ring: Auch Weiß auf einer weißen Karte bleibt als Feld erkennbar */}
        <input
          type="color"
          value={wert.toLowerCase()}
          disabled={disabled}
          aria-label={`${label}: Farbe auswählen`}
          onChange={(ev) => {
            setText(null)
            onChange(ev.target.value.toUpperCase())
          }}
          className="size-10 shrink-0 cursor-pointer appearance-none rounded-[10px] border-0 bg-transparent p-0 shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] ring-1 ring-black/10 transition-[scale] duration-300 ease-feder outline-none motion-safe:enabled:hover:scale-108 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:ring-white/15 [&::-moz-color-swatch]:rounded-[10px] [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-[10px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <Input
          value={anzeige}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-label={`${label} als Hex-Code`}
          aria-invalid={!!fehler}
          aria-describedby={fehler ? fehlerId : undefined}
          onChange={(ev) => {
            const v = ev.target.value
            // Sofort übernehmen, sobald sechs Stellen da sind; kurze Codes wie #abc erst beim Verlassen
            const n = normHex(v)
            if (n && v.replace("#", "").trim().length === 6) {
              setText(v, n)
              onChange(n)
            } else setText(v)
          }}
          onBlur={() => {
            if (text === null) return
            const n = normHex(text)
            if (n) onChange(n)
            if (n || !text.trim()) setText(null)
            else setEingabe({ roh: text, zu: wert, fertig: true })
          }}
          className="w-[7.5rem] font-mono uppercase"
        />
      </div>
      {fehler ? (
        <p id={fehlerId} className="text-small font-bold text-schlecht-text" role="alert">
          {fehler}
        </p>
      ) : null}
    </div>
  )
}

/**
 * „Weiße Schrift darauf: 5,6 : 1 · gut lesbar“ oder eine Warnung mit Reparatur. Text und Knopf stehen untereinander:
 * So bleibt der Text auch in einer schmalen Spalte lesbar (nebeneinander wurde er zu einer dünnen Säule gequetscht).
 */
export function KontrastZeile({ farbe, pruefung, onReparieren }: { farbe: string; pruefung: SchriftPruefung; onReparieren: (w: string) => void }) {
  const gruende = pruefung.alsSchrift?.gruende ?? []
  const aufKnopf = kontrast(pruefung.schrift, farbe)
  const alsSchrift = gruende.length ? Math.min(...gruende.map((g) => kontrast(farbe, g))) : null
  const besteht = (f: string) => [pruefung.schrift, ...gruende].every((g) => kontrast(f, g) >= MINDESTENS)
  const ok = besteht(farbe)
  const vorschlag = ok ? null : lesbarGegen(farbe, [pruefung.schrift, ...gruende], MINDESTENS, pruefung.richtung)
  // Gibt es in dieser Richtung keine Farbe, die alles schafft (z. B. dunkle Flächen im hellen Modus), kein Knopf
  const reparierbar = vorschlag !== null && besteht(vorschlag)
  const messung = (name: string, v: number) => (
    <span className="whitespace-nowrap">
      {name}: {kontrastText(v)}
      {v < MINDESTENS ? <span className="sr-only"> (zu wenig)</span> : null}
    </span>
  )
  return (
    <div className={cn("grid grid-cols-1 justify-items-start gap-2 rounded-[12px] px-3 py-2 text-small", ok ? "bg-gut/10" : "bg-achtung/15")}>
      <p className="flex items-start gap-2">
        {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-gut-text" aria-hidden="true" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-achtung-text" aria-hidden="true" />}
        <span className="min-w-0">
          <span className="font-bold">
            {messung(pruefung.name, aufKnopf)}
            {alsSchrift !== null && pruefung.alsSchrift ? (
              <>
                {" · "}
                {messung(pruefung.alsSchrift.name, alsSchrift)}
              </>
            ) : null}
          </span>
          {/* Angesagt wird nur der Zustand, nicht jede Zahl beim Ziehen im Farbfeld */}
          <span aria-live="polite" className="block">
            {ok ? "Gut lesbar." : reparierbar ? `Zu wenig Kontrast, mindestens ${kontrastText(MINDESTENS)} sind nötig.` : `Zu wenig Kontrast. Mit dieser Farbe geht es hier nicht, prüft die Flächen in den Experten-Einstellungen.`}
          </span>
        </span>
      </p>
      {reparierbar && vorschlag ? (
        <Button type="button" size="sm" variant="outline" onClick={() => onReparieren(vorschlag)} className="h-10">
          <Wand2 />
          {pruefung.reparatur}
          <span className="size-3.5 rounded-[4px] ring-1 ring-black/15" style={{ background: vorschlag }} aria-hidden="true" />
          <span className="sr-only"> auf {vorschlag}</span>
        </Button>
      ) : null}
    </div>
  )
}
