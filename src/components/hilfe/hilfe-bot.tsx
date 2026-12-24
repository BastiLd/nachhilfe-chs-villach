"use client"

// Hilfe-Bot, Teil 5: das Chat-Fenster.
//
// Zwei Fassungen mit demselben Inhalt: eingebettet auf der Hilfe-Seite (`HilfeBot`) und als kleiner runder Knopf
// unten rechts auf jeder Seite (`BotKnopf`), der den Bot als Fenster öffnet. Beides schaltet der Plattform-Admin unter
// Regeln & Benachrichtigungen ein und aus.
//
// Das Gespräch bleibt nur, solange das Fenster offen ist: nichts wird gespeichert, nichts geht an einen Server.
// Beim ersten Öffnen lernt das kleine Netz im Hintergrund (Anzeige „lernt gerade …“); bis dahin antwortet die Suche.

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, Bot, ExternalLink, RotateCcw, Send, Sparkles, X } from "lucide-react"

import { TeamsKnopf } from "@/components/teams-knopf"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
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
    setEintraege((alt) => [...alt, { id: naechste.current++, von: "ich", text: f }])
    setText("")
    setSchreibt(true)
    // Kurz „tippen“ lassen: wirkt natürlicher, und das Netz hat einen Moment, falls es gerade fertig lernt
    window.setTimeout(
      () => {
        const antwort = antworte(f, k, verlauf.current)
        setEintraege((alt) => [...alt, { id: naechste.current++, von: "bot", text: "", antwort }])
        setSchreibt(false)
        feld.current?.focus()
      },
      ruhig ? 50 : 380 + Math.min(600, f.length * 8)
    )
  }

  const start = START[ansicht] ?? START.schueler

  return (
    <div className={cn("flex min-h-0 flex-col", kompakt ? "h-full" : "h-[34rem] max-h-[75dvh]")}>
      <header className="flex items-center gap-3 border-b border-linie/80 px-4 py-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-marke text-primary-foreground">
          <Bot className="size-5" aria-hidden="true" />
          <span aria-hidden="true" className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-card", lernAnteil >= 1 ? "bg-gut" : "bg-achtung")} />
        </span>
        <div className="grid min-w-0 flex-1 grid-cols-1 leading-tight">
          <h2 className="font-heading text-h3">Hilfe-Bot</h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {lernAnteil >= 1 ? "Bereit · läuft nur in deinem Browser" : `Lernt gerade dazu … ${Math.round(lernAnteil * 100)} %`}
          </p>
        </div>
        {eintraege.length ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Gespräch neu beginnen"
            title="Neu beginnen"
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
                <motion.div key={e.id} initial={ruhig ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="max-w-[85%] justify-self-end rounded-tile rounded-br-[6px] bg-marke px-3.5 py-2.5 text-primary-foreground">
                  <p className="break-words whitespace-pre-line">{e.text}</p>
                </motion.div>
              ) : (
                <motion.div key={e.id} initial={ruhig ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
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
            <div className="flex w-fit items-center gap-1 rounded-tile bg-vertieft px-3.5 py-3" aria-label="Der Bot schreibt">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-muted-foreground"
                  animate={ruhig ? undefined : { y: [0, -3, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }}
                />
              ))}
            </div>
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
          Deine Frage an den Bot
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
          <Send />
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
      {werte.map((w) => (
        <button
          key={w}
          type="button"
          onClick={() => onWahl(w)}
          className="inline-flex min-h-9 items-center rounded-[10px] bg-card px-3 text-left text-small font-bold text-marke-tief ring-1 ring-marke/30 outline-none transition-colors hover:bg-marke-hell focus-visible:ring-3 focus-visible:ring-ring/50"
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

// Hier steht unten rechts selbst etwas Wichtiges (Senden im Chat, die Auswahl bei „Dein Look“): kein Knopf darüber.
// Der Bot ist dort über „Hilfe“ im Menü erreichbar.
const OHNE_KNOPF = ["/hilfe", "/nachrichten", "/lehrer/nachrichten", "/admin/nachrichten", "/plattform/nachrichten", "/team-chat", "/look", "/session-raum"]

/** Runder Knopf unten rechts auf jeder Seite. Beim Hinunterscrollen geht er aus dem Weg, damit er nichts verdeckt. */
export function BotKnopf() {
  const { daten: d, pathname } = useAnsicht()
  const bereit = useBereit()
  const mobil = useIsMobile()
  const ruhig = useWenigerBewegung()
  const [offen, setOffen] = useState(false)
  const ausDemWeg = useAusDemWeg()
  const bot = d.plattform.bot
  // Tastatur: Beim Öffnen springt der Fokus ins Fenster (der Knopf verschwindet ja), Escape schließt es von überall,
  // und danach steht der Fokus wieder auf dem Knopf
  const fenster = useRef<HTMLDivElement>(null)
  const knopf = useRef<HTMLButtonElement>(null)
  const warOffen = useRef(false)
  useEffect(() => {
    if (offen === warOffen.current) return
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
  }, [offen])
  if (!bereit || !bot.an || !bot.ueberall || OHNE_KNOPF.includes(pathname)) return null
  // Am Handy liegt unten die Leiste: Der Knopf sitzt darüber
  const unten = mobil ? "bottom-[calc(7.5rem+env(safe-area-inset-bottom))]" : "bottom-4 md:bottom-6"

  return (
    <>
      <AnimatePresence>
        {!offen && !ausDemWeg ? (
          <motion.button
            key="knopf"
            ref={knopf}
            type="button"
            initial={ruhig ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            onClick={() => setOffen(true)}
            aria-label="Hilfe-Bot öffnen"
            aria-haspopup="dialog"
            data-tour="bot"
            data-statistik="hilfe-bot"
            className={cn(
              "nicht-drucken fixed right-4 z-40 flex size-13 items-center justify-center rounded-full bg-marke text-primary-foreground shadow-schwebend outline-none ring-4 ring-background transition-[scale,box-shadow] focus-visible:ring-ring/60 motion-safe:hover:scale-105 md:right-6",
              unten
            )}
          >
            <Sparkles className="size-6" aria-hidden="true" />
          </motion.button>
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {offen ? (
          <motion.div
            key="fenster"
            ref={fenster}
            tabIndex={-1}
            role="dialog"
            aria-label="Hilfe-Bot"
            initial={ruhig ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onKeyDown={(e) => e.key === "Escape" && setOffen(false)}
            className={cn(
              "nicht-drucken fixed z-50 overflow-hidden bg-card shadow-schwebend ring-1 ring-linie outline-none",
              mobil ? "inset-x-0 bottom-0 h-[85dvh] rounded-t-[22px] pb-[env(safe-area-inset-bottom)]" : "right-6 bottom-6 h-[min(36rem,calc(100dvh-6rem))] w-[24rem] rounded-card"
            )}
          >
            <Gespraech kompakt onSchliessen={() => setOffen(false)} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
