"use client"

// Hilfe-Bot, Teil 5: das Chat-Fenster.
//
// Zwei Fassungen mit demselben Inhalt: eingebettet auf der Hilfe-Seite (`HilfeBot`) und als schmaler Griff am rechten
// Rand jeder Seite (`BotKnopf`), der den Bot als Fenster öffnet. Beides schaltet der Plattform-Admin unter Regeln &
// Benachrichtigungen ein und aus. Der Griff ist standardmäßig aus, damit nichts über den Seiten liegt.
//
// Das Gespräch bleibt nur, solange das Fenster offen ist: nichts wird gespeichert, nichts geht an einen Server.
// Beim ersten Öffnen lernt das kleine Netz im Hintergrund (Anzeige „lernt gerade …“); bis dahin antwortet die Suche.

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { animate, AnimatePresence, motion, useMotionValue, type MotionValue } from "motion/react"
import { ArrowRight, ExternalLink, RotateCcw, Send, X } from "lucide-react"

import { Abflug } from "@/components/bewegung/abflug"
import { TeamsKnopf } from "@/components/teams-knopf"
import { useZaehlen } from "@/components/shell/statistik-erfassung"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useAusDemWeg } from "@/hooks/use-aus-dem-weg"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { antworte, lerne, netzFertig, neuerVerlauf, type BotAntwort, type BotKontext, type Verlauf } from "@/lib/bot/bot"
import { useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

type Eintrag = { id: number; von: "ich" | "bot"; text: string; antwort?: BotAntwort }

const START: Record<string, string[]> = {
  schueler: ["Wie finde ich Nachhilfe?", "Wie werde ich Tutor?", "Kostet das was?"],
  tutor: ["Wie ändere ich meine Zeiten?", "Ich brauche eine Pause", "Tipps für die erste Stunde"],
  sv: ["Wie gebe ich eine Anmeldung frei?", "Wie pausiere ich jemanden?", "Wer bekommt welche Benachrichtigung?"],
  lehrperson: ["Was muss ich als Lehrperson tun?", "Wie sage ich es meinen Klassen?", "Wer sieht das Blatt?"],
  schuladmin: ["Wie gebe ich eine Anmeldung frei?", "Wie pausiere ich jemanden?", "Was kann ich einstellen?"],
  plattform: ["Wie blende ich den Kalender ein?", "Wie vergebe ich Rollen?", "Wie mache ich einen QR-Code?"],
}

/** Lernen anstoßen, sobald der Browser Zeit hat; Fortschritt 0 … 1, danach „fertig“ */
function useLernen() {
  const [anteil, setAnteil] = useState(() => (netzFertig() ? 1 : 0))
  useEffect(() => {
    if (netzFertig()) return
    let weg = false
    const start = () => lerne((a) => !weg && setAnteil(a)).then(() => !weg && setAnteil(1))
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(start, { timeout: 1500 })
    else window.setTimeout(start, 300)
    return () => {
      weg = true
    }
  }, [])
  return anteil
}

/** **fett** in Text umsetzen, Zeilenumbrüche behalten */
function Formatiert({ text }: { text: string }) {
  const teile = text.split(/\*\*(.+?)\*\*/g)
  return <p className="whitespace-pre-line">{teile.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}</p>
}

/** Gesicht des Bots: Er blinzelt ab und zu, und solange er überlegt, wandern seine Augen (globals.css) */
function BotGesicht({ denkt = false, className }: { denkt?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2M20 14h2" />
      <path d="M15 13v2M9 13v2" data-bot-augen={denkt ? "denkt" : ""} />
    </svg>
  )
}

/** Blasen im Gespräch springen aus ihrer Ecke auf: die eigene rechts unten, die des Bots links unten */
const BLASE = {
  initial: { opacity: 0, y: 18, scale: 0.82 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring", stiffness: 460, damping: 25, mass: 0.75, opacity: { duration: 0.15 } },
} as const

/** Das Gespräch selbst (für beide Fassungen) */
function Gespraech({ kompakt = false, onSchliessen }: { kompakt?: boolean; onSchliessen?: () => void }) {
  const { ansicht, ich, daten: d, tab, istTutor } = useAnsicht()
  const ruhig = useWenigerBewegung()
  const eingabeId = useId()
  const lernAnteil = useLernen()
  const [eintraege, setEintraege] = useState<Eintrag[]>([])
  const [text, setText] = useState("")
  const [schreibt, setSchreibt] = useState(false)
  const verlauf = useRef<Verlauf>(neuerVerlauf())
  const naechste = useRef(1)
  const [gesendet, setGesendet] = useState(0)
  const zaehlen = useZaehlen()
  const liste = useRef<HTMLDivElement>(null)
  const feld = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = liste.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: ruhig ? "auto" : "smooth" })
  }, [eintraege, schreibt, ruhig])

  function frage(inhalt: string) {
    const f = inhalt.trim()
    if (!f || schreibt) return
    const k: BotKontext = { d, ansicht, ich, tab, istTutor }
    // Anonyme Statistik „Hilfe-Bot benutzt“: einmal je Gespräch, nie die Frage selbst
    if (!eintraege.length) zaehlen("hilfe-bot")
    setEintraege((alt) => [...alt, { id: naechste.current++, von: "ich", text: f }])
    setGesendet((n) => n + 1)
    setText("")
    setSchreibt(true)
    // Kurz „tippen“ lassen: wirkt natürlicher, und das Netz hat einen Moment, falls es gerade fertig lernt
    window.setTimeout(
      () => {
        const antwort = antworte(f, k, verlauf.current)
        setEintraege((alt) => [...alt, { id: naechste.current++, von: "bot", text: "", antwort }])
        setSchreibt(false)
        // Weiterschreiben können, ohne dass die Seite zum Feld springt: Man liest gerade die Antwort
        feld.current?.focus({ preventScroll: true })
      },
      ruhig ? 50 : 380 + Math.min(600, f.length * 8)
    )
  }

  const start = START[ansicht] ?? START.schueler

  return (
    <div className={cn("flex min-h-0 flex-col", kompakt ? "h-full" : "h-[34rem] max-h-[75dvh]")}>
      <header className="flex items-center gap-3 border-b border-linie/80 px-4 py-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-marke text-primary-foreground">
          <BotGesicht className="size-5" denkt={schreibt} />
          <span aria-hidden="true" className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-card", lernAnteil >= 1 ? "bg-gut" : "bg-achtung")} />
        </span>
        <div className="grid min-w-0 flex-1 grid-cols-1 leading-tight">
          <h2 className="font-heading text-h3">Hilfe-Bot</h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {lernAnteil >= 1 ? "Bereit · läuft nur hier im Browser" : `Lernt gerade dazu … ${Math.round(lernAnteil * 100)} %`}
          </p>
        </div>
        {eintraege.length ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Gespräch neu beginnen"
            onClick={() => {
              setEintraege([])
              verlauf.current = neuerVerlauf()
            }}
          >
            <RotateCcw />
          </Button>
        ) : null}
        {onSchliessen ? (
          <Button variant="ghost" size="icon-sm" aria-label="Bot schließen" onClick={onSchliessen}>
            <X />
          </Button>
        ) : null}
      </header>

      <div ref={liste} role="log" aria-live="polite" aria-label="Gespräch mit dem Hilfe-Bot" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="grid grid-cols-1 gap-3">
          <BotBlase>
            <Formatiert text={ansicht === "lehrperson" ? "Grüß Gott! Ich beantworte Fragen zur Nachhilfe-Seite. Schreiben Sie einfach, was Sie wissen möchten." : "Hi! Ich bin der Hilfe-Bot. Frag mich alles zur Nachhilfe-Seite, gern auch mit Tippfehlern oder so, wie du redest. 🙂"} />
            {eintraege.length === 0 ? <Vorschlaege werte={start} onWahl={frage} /> : null}
          </BotBlase>
          <AnimatePresence initial={false}>
            {eintraege.map((e) =>
              e.von === "ich" ? (
                <motion.div
                  key={e.id}
                  {...BLASE}
                  initial={ruhig ? false : BLASE.initial}
                  style={{ originX: 1, originY: 1 }}
                  className="max-w-[85%] justify-self-end rounded-tile rounded-br-[6px] bg-marke px-3.5 py-2.5 text-primary-foreground"
                >
                  <p className="break-words whitespace-pre-line">{e.text}</p>
                </motion.div>
              ) : (
                <motion.div key={e.id} {...BLASE} initial={ruhig ? false : BLASE.initial} style={{ originX: 0, originY: 1 }}>
                  <BotBlase ernst={e.antwort?.ernst}>
                    {e.antwort?.text.map((absatz, i) => <Formatiert key={i} text={absatz} />)}
                    {e.antwort?.links?.length ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {e.antwort.links.map((l) =>
                          l.href.startsWith("/") ? (
                            <Button key={l.href} asChild size="sm" variant="secondary" onClick={kompakt ? onSchliessen : undefined}>
                              <Link href={l.href}>
                                {l.text}
                                <ArrowRight />
                              </Link>
                            </Button>
                          ) : (
                            <Button key={l.href} asChild size="sm" variant="secondary">
                              <a href={l.href} target="_blank" rel="noopener noreferrer">
                                {l.text}
                                <ExternalLink />
                              </a>
                            </Button>
                          )
                        )}
                      </div>
                    ) : null}
                    {e.antwort?.teams ? (
                      <div className="pt-1">
                        <TeamsKnopf email={e.antwort.teams.email} name={e.antwort.teams.name} text={e.antwort.teams.text} size="sm" variant="outline" label={`${e.antwort.teams.name.split(" ")[0]} in Teams schreiben`} />
                      </div>
                    ) : null}
                    {e.antwort?.vorschlaege?.length ? <Vorschlaege werte={e.antwort.vorschlaege} onWahl={frage} /> : null}
                  </BotBlase>
                </motion.div>
              )
            )}
          </AnimatePresence>
          {schreibt ? (
            <motion.div {...BLASE} initial={ruhig ? false : BLASE.initial} style={{ originX: 0, originY: 1 }} className="flex w-fit items-center gap-1 rounded-tile rounded-bl-[6px] bg-vertieft px-3.5 py-3" aria-label="Der Bot schreibt">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-muted-foreground"
                  animate={ruhig ? undefined : { y: [0, -5, 0], scaleY: [0.85, 1.15, 0.85] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }}
                />
              ))}
            </motion.div>
          ) : null}
        </div>
      </div>

      <form
        className="flex items-end gap-2 border-t border-linie/80 p-3"
        onSubmit={(e) => {
          e.preventDefault()
          frage(text)
        }}
      >
        <label htmlFor={eingabeId} className="sr-only">
          Frage an den Bot
        </label>
        <textarea
          id={eingabeId}
          ref={feld}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              frage(text)
            }
          }}
          rows={1}
          maxLength={400}
          placeholder="Frag mich etwas …"
          className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border-2 border-input bg-card px-3 py-2.5 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-body"
        />
        <Button type="submit" size="icon-lg" disabled={!text.trim() || schreibt} aria-label="Frage senden">
          <Abflug icon={Send} nr={gesendet} />
        </Button>
      </form>
    </div>
  )
}

function BotBlase({ children, ernst }: { children: React.ReactNode; ernst?: boolean }) {
  return (
    <div className={cn("grid max-w-[92%] grid-cols-1 gap-2 justify-self-start rounded-tile rounded-bl-[6px] px-3.5 py-3 text-foreground", ernst ? "bg-rosa ring-2 ring-schlecht/40" : "bg-vertieft")}>
      {children}
    </div>
  )
}

function Vorschlaege({ werte, onWahl }: { werte: string[]; onWahl: (f: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {werte.map((w, i) => (
        <button
          key={w}
          type="button"
          onClick={() => onWahl(w)}
          style={{ "--nr": 2 + i * 2 } as React.CSSProperties}
          className="faellt-ein inline-flex min-h-9 items-center rounded-[10px] bg-card px-3 text-left text-small font-bold text-marke-tief ring-1 ring-marke/30 outline-none transition-colors hover:bg-marke-hell focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {w}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Fassungen
// ---------------------------------------------------------------------------

/** Eingebettet (Hilfe-Seite) */
export function HilfeBot() {
  const bereit = useBereit()
  return (
    <section aria-label="Hilfe-Bot" className="overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70">
      {bereit ? <Gespraech /> : <div className="h-[34rem] max-h-[75dvh]" />}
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

  // Tastatur (Computer): Beim Öffnen springt der Fokus ins Fenster, Escape schließt es von überall, und danach steht der
  // Fokus wieder auf dem Griff. Am Handy macht das alles das Blatt.
  useEffect(() => {
    if (mobil || offen === warOffen.current) return
    warOffen.current = offen
    const t = window.setTimeout(() => (offen ? fenster.current : knopf.current)?.focus({ preventScroll: true }), 60)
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
      const hoch = Math.min(576, window.innerHeight - 96)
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
          onPointerDown={() => {
            gezogen.current = false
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
          onFocus={(e) => setImFokus(e.currentTarget.matches(":focus-visible"))}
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
            className="nicht-drucken fixed right-6 bottom-6 z-50 h-[min(36rem,calc(100dvh-6rem))] w-[24rem] overflow-hidden rounded-card bg-card shadow-schwebend ring-1 ring-linie outline-none"
          >
            <Gespraech kompakt onSchliessen={() => setOffen(false)} />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Sheet open={offen && mobil} onOpenChange={setOffen}>
        <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="gap-0 overflow-hidden rounded-t-[22px] border-0 pt-2 pb-[env(safe-area-inset-bottom)] text-body data-[side=bottom]:h-[85dvh]">
          <SheetTitle className="sr-only">Hilfe-Bot</SheetTitle>
          <span aria-hidden="true" className="mx-auto h-1.5 w-10 shrink-0 rounded-full bg-linie" />
          <div className="min-h-0 flex-1">
            <Gespraech kompakt onSchliessen={() => setOffen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
