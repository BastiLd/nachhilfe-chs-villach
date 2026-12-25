"use client"

// Hilfe-Bot, Teil 5: wo der Bot erscheint.
//
// Zwei Fassungen mit demselben Inhalt: eingebettet auf der Hilfe-Seite (`HilfeBot`) und als schmaler Griff am rechten
// Rand jeder Seite (`BotKnopf`), der den Bot als Fenster öffnet. Beides schaltet der Plattform-Admin unter Regeln &
// Benachrichtigungen ein und aus. Der Griff ist standardmäßig aus, damit nichts über den Seiten liegt.
//
// Diese Datei ist klein und gehört zu jeder Seite. Das Gespräch selbst (gespraech.tsx) mit dem ganzen Wissen des Bots
// wird erst geholt, wenn jemand den Bot sieht oder öffnet. Bis es da ist, steht ein Gerüst in derselben Größe.
// Das Gespräch bleibt stehen, solange die Seite offen ist (gespraech-stand.ts): Nichts wird gespeichert, nichts geht
// an einen Server.

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { animate, AnimatePresence, motion, useMotionValue, type MotionValue } from "motion/react"
import { RotateCcw, WifiOff, X } from "lucide-react"

import { BotGesicht } from "@/components/hilfe/bot-gesicht"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useAusDemWeg } from "@/hooks/use-aus-dem-weg"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { useBereit } from "@/lib/prototype-store"

// ---------------------------------------------------------------------------
// Das Gespräch nachladen
// ---------------------------------------------------------------------------

type Teil = typeof import("@/components/hilfe/gespraech")

let teil: Teil | null = null
let holt: Promise<void> | null = null
let panne = false
const hoerer = new Set<() => void>()
const melde = () => {
  for (const h of hoerer) h()
}
const abonniere = (h: () => void) => {
  hoerer.add(h)
  return () => {
    hoerer.delete(h)
  }
}

/** Das Gespräch holen. Mehrfach aufrufen schadet nicht: schon beim Zeigen auf den Griff, damit es beim Klick da ist. */
function hole() {
  if (teil || holt) return
  panne = false
  holt = import("@/components/hilfe/gespraech")
    .then((m) => {
      teil = m
    })
    .catch(() => {
      panne = true
    })
    .finally(() => {
      holt = null
      melde()
    })
  melde()
}

/** Kopf und Platz des Gesprächs, solange es noch geholt wird (oder nicht geholt werden konnte) */
function Geruest({ onSchliessen, fehlt }: { onSchliessen?: () => void; fehlt: boolean }) {
  return (
    <div className="flex h-full min-h-0 flex-col" aria-busy={!fehlt}>
      <div className="flex items-center gap-3 border-b border-linie/80 px-4 py-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[13px] bg-marke text-primary-foreground">
          <BotGesicht className="size-6" laune={fehlt ? "ratlos" : "denkt"} />
        </span>
        <div className="grid min-w-0 flex-1 grid-cols-1 leading-tight">
          <p className="font-heading text-h3">Hilfe-Bot</p>
          <p className="text-xs text-muted-foreground">{fehlt ? "Nicht erreichbar" : "Kommt gleich …"}</p>
        </div>
        {onSchliessen ? (
          <Button variant="ghost" size="icon-sm" aria-label="Bot schließen" onClick={onSchliessen}>
            <X />
          </Button>
        ) : null}
      </div>
      {fehlt ? (
        <div className="grid min-h-0 flex-1 place-content-center justify-items-center gap-3 px-6 py-6 text-center" role="alert">
          <WifiOff aria-hidden="true" className="size-7 text-muted-foreground" />
          <p className="max-w-xs text-small text-muted-foreground">Der Hilfe-Bot konnte nicht geladen werden. Vielleicht ist die Verbindung gerade weg.</p>
          <Button size="sm" variant="secondary" onClick={hole}>
            <RotateCcw />
            Noch einmal versuchen
          </Button>
        </div>
      ) : (
        <div aria-hidden="true" className="grid min-h-0 flex-1 content-start gap-3 px-4 py-4">
          <Skeleton className="h-16 w-[min(92%,30rem)] rounded-tile rounded-bl-[6px]" />
          <Skeleton className="h-14 w-full max-w-[46rem] rounded-tile" />
          <Skeleton className="h-14 w-full max-w-[46rem] rounded-tile" />
        </div>
      )}
      <span className="sr-only" role="status">
        {fehlt ? "" : "Der Hilfe-Bot wird geladen"}
      </span>
    </div>
  )
}

/** Das Gespräch, sobald es da ist. `kompakt`: im Fenster oder Blatt (sonst eingebettet auf der Hilfe-Seite). */
function Bot({ kompakt, onSchliessen }: { kompakt?: boolean; onSchliessen?: () => void }) {
  const da = useSyncExternalStore(abonniere, () => teil, () => null)
  const fehlt = useSyncExternalStore(abonniere, () => panne, () => false)
  useEffect(() => hole(), [])
  if (!da) return <Geruest onSchliessen={onSchliessen} fehlt={fehlt} />
  return <da.Gespraech kompakt={kompakt} onSchliessen={onSchliessen} />
}

// ---------------------------------------------------------------------------
// Fassungen
// ---------------------------------------------------------------------------

/**
 * Eingebettet (Hilfe-Seite). Geholt wird der Bot erst, wenn er in die Nähe des Bildschirms kommt.
 * Die Höhe lässt Platz für Kopfzeile und Handy-Leiste: So sieht man Kopf und Eingabe des Bots gleichzeitig.
 */
export function HilfeBot() {
  const bereit = useBereit()
  const rahmen = useRef<HTMLElement>(null)
  const [nah, setNah] = useState(false)
  useEffect(() => {
    const el = rahmen.current
    if (!el || nah) return
    const waechter = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNah(true), { rootMargin: "500px 0px" })
    waechter.observe(el)
    return () => waechter.disconnect()
  }, [nah])
  return (
    <section ref={rahmen} aria-label="Hilfe-Bot" className="nicht-drucken h-[38rem] max-h-[max(22rem,calc(100dvh-12rem))] overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
      {bereit && nah ? <Bot /> : <Geruest fehlt={false} />}
    </section>
  )
}

// Hier steht am rechten Rand selbst etwas Wichtiges (die eigenen Nachrichten im Chat, die Auswahl bei „Dein Look“), oder
// der Bot ist ohnehin da (Hilfe-Seite): kein Griff darüber. Er ist dort über „Hilfe“ im Menü erreichbar.
const OHNE_GRIFF = ["/hilfe", "/nachrichten", "/lehrer/nachrichten", "/admin/nachrichten", "/plattform/nachrichten", "/team-chat", "/look", "/session-raum"]

/** Griff am rechten Rand auf jeder Seite, wenn der Plattform-Admin ihn eingeschaltet hat */
export function BotKnopf() {
  const { daten: d, pathname } = useAnsicht()
  const bereit = useBereit()
  // Gehört hierher und nicht in den Griff: Er bleibt an seiner Stelle, auch wenn er auf einer Seite kurz weg war
  const lage = useMotionValue(0)
  const { an, knopf } = d.plattform.bot
  if (!bereit || !an || !knopf || OHNE_GRIFF.includes(pathname)) return null
  return <Griff lage={lage} />
}

const GRIFF_FEDER = { type: "spring", stiffness: 420, damping: 24, mass: 0.8 } as const
/** So weit verschiebt ein Druck auf die Pfeiltasten (px) */
const SCHRITT = 48

/**
 * Schmal und am Rand, damit er nichts verdeckt; mit der Maus darauf kommt der Name heraus. Man zieht ihn hinauf und
 * hinunter (er gleitet nach und prallt an den Enden ab), mit der Tastatur gehen die Pfeiltasten. Beim Hinunterscrollen
 * verschwindet er im Rand. Am Computer wächst das Fenster aus ihm heraus, am Handy ist es ein Blatt zum Wegwischen.
 */
function Griff({ lage }: { lage: MotionValue<number> }) {
  const mobil = useIsMobile()
  const ruhig = useWenigerBewegung()
  const ausDemWeg = useAusDemWeg()
  const [offen, setOffen] = useState(false)
  const [imFokus, setImFokus] = useState(false)
  /** Höhe des Griffs am Fenster (0 oben, 1 unten): Von dort wächst es */
  const [ursprung, setUrsprung] = useState(1)
  const schiene = useRef<HTMLDivElement>(null)
  const knopf = useRef<HTMLButtonElement>(null)
  const fenster = useRef<HTMLDivElement>(null)
  const gezogen = useRef(false)
  const warOffen = useRef(false)

  // Tastatur (Computer): Beim Öffnen springt der Fokus ins Fenster, mit der Maus gleich ins Feld zum Lostippen. Escape
  // schließt es von überall, und danach steht der Fokus wieder auf dem Griff. Am Handy macht das alles das Blatt.
  useEffect(() => {
    if (mobil || offen === warOffen.current) return
    warOffen.current = offen
    const t = window.setTimeout(() => {
      // Ist das Gespräch noch nicht geholt, gibt es das Feld noch nicht: Dann holt es sich den Fokus selbst (gespraech.tsx)
      const feld = offen && window.matchMedia("(pointer: fine)").matches ? fenster.current?.querySelector<HTMLElement>("textarea") : null
      ;(feld ?? (offen ? fenster.current : knopf.current))?.focus({ preventScroll: true })
    }, 60)
    if (!offen) return () => window.clearTimeout(t)
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (fenster.current?.contains(document.activeElement) || document.activeElement === document.body)) setOffen(false)
    }
    window.addEventListener("keydown", taste)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener("keydown", taste)
    }
  }, [offen, mobil])

  const oeffnen = () => {
    if (gezogen.current) return
    const k = knopf.current?.getBoundingClientRect()
    if (k) {
      const hoch = Math.min(640, window.innerHeight - 96)
      const oben = window.innerHeight - 24 - hoch
      setUrsprung(Math.min(1, Math.max(0, (k.top + k.height / 2 - oben) / hoch)))
    }
    setOffen(true)
  }

  const schieben = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
    const s = schiene.current?.getBoundingClientRect()
    const k = knopf.current?.getBoundingClientRect()
    if (!s || !k) return
    e.preventDefault()
    const um = e.key === "ArrowUp" ? Math.max(-SCHRITT, s.top - k.top) : Math.min(SCHRITT, s.bottom - k.bottom)
    if (ruhig) lage.jump(lage.get() + um)
    else animate(lage, lage.get() + um, GRIFF_FEDER)
  }

  const weg = offen || (ausDemWeg && !imFokus)
  return (
    <>
      {/* Schiene: So weit lässt sich der Griff ziehen, unter der Kopfzeile bis über Fußzeile und Handy-Leiste */}
      <div ref={schiene} className="nicht-drucken pointer-events-none fixed top-24 right-0 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-40 w-9 md:bottom-24">
        <motion.button
          ref={knopf}
          type="button"
          data-ohne-druck=""
          data-tipp=""
          drag="y"
          dragConstraints={schiene}
          dragElastic={0.22}
          dragMomentum={!ruhig}
          dragTransition={{ power: 0.28, timeConstant: 240, bounceStiffness: 420, bounceDamping: 17 }}
          onPointerEnter={hole}
          onPointerDown={() => {
            gezogen.current = false
            hole()
          }}
          onDragStart={() => {
            gezogen.current = true
          }}
          initial={{ x: "130%" }}
          animate={{ x: weg ? "130%" : "0%" }}
          whileTap={ruhig ? undefined : { scaleX: 1.14, scaleY: 0.92 }}
          transition={ruhig ? { duration: 0 } : GRIFF_FEDER}
          // Der Schatten rechts füllt den Rand, wenn der Griff überschwingt
          style={{ y: lage, originX: 1, boxShadow: "1.5rem 0 0 var(--ds-primaer), var(--ds-schatten-schwebend)" }}
          onClick={oeffnen}
          onKeyDown={schieben}
          onFocus={(e) => {
            setImFokus(e.currentTarget.matches(":focus-visible"))
            hole()
          }}
          onBlur={() => setImFokus(false)}
          aria-label="Hilfe-Bot öffnen"
          aria-haspopup="dialog"
          aria-expanded={offen}
          tabIndex={offen ? -1 : undefined}
          className="group pointer-events-auto absolute top-[62%] right-0 flex h-13 w-max touch-none items-center rounded-l-[14px] bg-marke pr-1.5 pl-2 text-primary-foreground outline-none select-none focus-visible:ring-4 focus-visible:ring-ring/50"
        >
          <BotGesicht className="size-5.5 shrink-0 motion-safe:group-hover:animate-[glocke-kurz_0.7s_ease-in-out]" />
          {/* Kommt mit der Maus oder dem Tastatur-Fokus heraus */}
          <span aria-hidden="true" className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-450 ease-feder-weich group-focus-visible:grid-cols-[1fr] pointer-fine:group-hover:grid-cols-[1fr] motion-reduce:transition-none">
            <span className="overflow-hidden text-small font-bold whitespace-nowrap">
              <span className="block pr-2 pl-2">Hilfe-Bot</span>
            </span>
          </span>
        </motion.button>
      </div>

      <AnimatePresence>
        {offen && !mobil ? (
          <motion.div
            key="fenster"
            ref={fenster}
            tabIndex={-1}
            role="dialog"
            aria-label="Hilfe-Bot"
            initial={ruhig ? false : { opacity: 0, scale: 0.3, x: 40 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={ruhig ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.3, x: 40, transition: { duration: 0.2, ease: [0.5, 0, 0.9, 0.5] } }}
            transition={{ type: "spring", stiffness: 380, damping: 27, mass: 0.85, opacity: { duration: 0.16 } }}
            style={{ originX: 1, originY: ursprung }}
            onKeyDown={(e) => e.key === "Escape" && setOffen(false)}
            className="nicht-drucken fixed right-6 bottom-6 z-50 h-[min(40rem,calc(100dvh-6rem))] w-[26rem] overflow-hidden rounded-card bg-card shadow-schwebend ring-1 ring-linie outline-none"
          >
            <Bot kompakt onSchliessen={() => setOffen(false)} />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Sheet open={offen && mobil} onOpenChange={setOffen}>
        <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="gap-0 overflow-hidden rounded-t-[22px] border-0 pt-2 pb-[env(safe-area-inset-bottom)] text-body data-[side=bottom]:h-[85dvh]">
          <SheetTitle className="sr-only">Hilfe-Bot</SheetTitle>
          <span aria-hidden="true" className="mx-auto h-1.5 w-10 shrink-0 rounded-full bg-linie" />
          <div className="min-h-0 flex-1">
            <Bot kompakt onSchliessen={() => setOffen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
