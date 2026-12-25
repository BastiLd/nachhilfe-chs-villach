"use client"

// Hilfe-Bot, Teil 6: das Gespräch selbst.
//
// Kopf mit dem Gesicht des Bots, darunter der Start, der Verlauf oder die Themen zum Stöbern, unten die Eingabe.
// An dieser Datei hängt das ganze Wissen des Bots. Sie wird deshalb erst geholt, wenn jemand den Bot wirklich sieht
// oder öffnet (hilfe-bot.tsx).
//
//  - Start: Begrüßung mit dem, was für die Person gerade ansteht, häufige Fragen als Kacheln, Bereiche zum Stöbern.
//  - Antworten: Text, nummerierte Schritte, Aufzählung, der Weg der eigenen Anmeldung, Karten von Tutorinnen und
//    Tutoren, Knöpfe (Seite öffnen, hell oder dunkel, „zeig mir, wo“, Teams), darunter die nächsten Fragen zum Antippen.
//  - Eine lange Antwort beginnt oben lesbar: Die Frage rückt an den oberen Rand, nicht das Ende der Antwort an den unteren.
//  - Beim Tippen schlägt der Bot passende Fragen vor. „Hat das geholfen?“ führt bei Nein zu anderen Themen und zu einem
//    Menschen. Nichts davon wird gezählt oder gespeichert.

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowDown,
  ArrowRight,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  Heart,
  HeartHandshake,
  LibraryBig,
  LifeBuoy,
  Lightbulb,
  Lock,
  MessagesSquare,
  MonitorSmartphone,
  Moon,
  MousePointerClick,
  PenLine,
  Phone,
  RotateCcw,
  Search,
  Send,
  Settings2,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Abflug } from "@/components/bewegung/abflug"
import { kreisWechsel } from "@/components/bewegung/kreis-wechsel"
import { zeige } from "@/components/bewegung/sprung"
import { SymbolWechsel } from "@/components/bewegung/symbol-wechsel"
import { BotGesicht, type Laune } from "@/components/hilfe/bot-gesicht"
import { frage, neuBeginnen, starteLernen, urteile, useGespraech, useLernStand } from "@/components/hilfe/gespraech-stand"
import { PersonAvatar } from "@/components/person-avatar"
import { useZaehlen } from "@/components/shell/statistik-erfassung"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { TeamsKnopf } from "@/components/teams-knopf"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { begruessung, gruppeVon, themen, tippe, type Antwort, type BotAktion, type BotKontext, type BotPerson, type BotStand, type Gruppe, type Vorschlag } from "@/lib/bot/bot"
import { ECHT } from "@/lib/fassung"
import { OEFFENTLICH } from "@/lib/schloss"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Kleine Bausteine
// ---------------------------------------------------------------------------

/** Symbol und Farbe je Bereich (für Kacheln und die Themen zum Stöbern) */
const BEREICH: Record<Gruppe, { icon: LucideIcon; farbe: string }> = {
  "Nachhilfe finden": { icon: Search, farbe: "bg-himmel" },
  "Tutor werden": { icon: GraduationCap, farbe: "bg-minze" },
  "Als Tutor": { icon: HeartHandshake, farbe: "bg-minze" },
  Freigaben: { icon: ClipboardCheck, farbe: "bg-butter" },
  Lehrpersonen: { icon: PenLine, farbe: "bg-pfirsich" },
  Verwaltung: { icon: Settings2, farbe: "bg-lila" },
  Plattform: { icon: SlidersHorizontal, farbe: "bg-butter" },
  "Die App": { icon: Smartphone, farbe: "bg-lila" },
  "Profil & Daten": { icon: ShieldCheck, farbe: "bg-pfirsich" },
  Hilfe: { icon: LifeBuoy, farbe: "bg-rosa" },
  Plaudern: { icon: Shapes, farbe: "bg-vertieft" },
  Anderes: { icon: Shapes, farbe: "bg-vertieft" },
}

function BereichSymbol({ gruppe, className }: { gruppe: Gruppe | undefined; className?: string }) {
  const { icon: Icon, farbe } = BEREICH[gruppe ?? "Anderes"]
  return (
    <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-[11px] text-foreground", farbe, className)}>
      <Icon className="size-4.5" />
    </span>
  )
}

/** **fett** in Text umsetzen, Zeilenumbrüche behalten */
function Formatiert({ text, className }: { text: string; className?: string }) {
  const teile = text.split(/\*\*(.+?)\*\*/g)
  return <p className={cn("break-words whitespace-pre-line", className)}>{teile.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}</p>
}

/** Blasen im Gespräch springen aus ihrer Ecke auf: die eigene rechts unten, die des Bots links unten */
const BLASE = {
  initial: { opacity: 0, y: 18, scale: 0.82 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: { type: "spring", stiffness: 460, damping: 25, mass: 0.75, opacity: { duration: 0.15 } },
} as const

const nr = (n: number) => ({ "--nr": n }) as CSSProperties

/** Kleines Zeichen, das bei manchen Launen kurz neben dem Kopf aufspringt */
const ZEICHEN: Partial<Record<Laune, ReactNode>> = {
  herz: <Heart className="size-3 fill-current text-schlecht" />,
  stolz: <Sparkles className="size-3 text-achtung-text" />,
  ratlos: <span className="text-[0.6875rem] leading-none font-extrabold">?</span>,
}

/** Der Bot im Kopf des Fensters: Gesicht mit Laune, Punkt für „lernt noch“ oder „bereit“ */
function BotBild({ laune, anlass, ruhig }: { laune: Laune; anlass: number; ruhig: boolean }) {
  const fertig = useLernStand() >= 1
  const zeichen = ZEICHEN[laune]
  return (
    <span className="relative flex size-11 shrink-0 items-center justify-center rounded-[13px] bg-marke text-primary-foreground">
      <BotGesicht className="size-6" laune={laune} />
      <span aria-hidden="true" className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-card transition-colors duration-500", fertig ? "bg-gut" : "bg-achtung")} />
      {zeichen && !ruhig ? (
        <motion.span
          key={anlass}
          aria-hidden="true"
          initial={{ scale: 0, opacity: 0, y: 6 }}
          animate={{ scale: [0, 1.25, 1, 1, 0.6], opacity: [0, 1, 1, 1, 0], y: [6, -2, 0, 0, -6] }}
          transition={{ duration: 2.6, times: [0, 0.14, 0.24, 0.82, 1], ease: "easeOut" }}
          className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-card text-foreground shadow-weich ring-1 ring-linie"
        >
          {zeichen}
        </motion.span>
      ) : null}
    </span>
  )
}

function Status({ denkt }: { denkt: boolean }) {
  const anteil = useLernStand()
  return (
    <p className="text-xs text-muted-foreground">
      {anteil < 1 ? (
        <>
          Lernt dazu …{" "}
          <span aria-hidden="true" className="tabular-nums">
            {Math.round(anteil * 100)} %
          </span>
        </>
      ) : denkt ? (
        "Überlegt …"
      ) : (
        <>
          Bereit<span className="@max-lg:hidden"> · läuft nur hier im Browser</span>
        </>
      )}
    </p>
  )
}

/** Fragen zum Antippen (unter einer Antwort, über der Eingabe) */
function Vorschlaege({ werte, onWahl, ab = 2 }: { werte: Vorschlag[]; onWahl: (v: Vorschlag) => void; ab?: number }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {werte.map((v, i) => (
        <button
          key={v.text}
          type="button"
          onClick={() => onWahl(v)}
          style={nr(ab + i * 2)}
          className="faellt-ein inline-flex min-h-9 items-center rounded-[10px] bg-card px-3 py-1.5 text-left text-small font-bold text-marke-tief ring-1 ring-marke/30 outline-none transition-colors hover:bg-marke-hell focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-10"
        >
          {v.text}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Teile einer Antwort
// ---------------------------------------------------------------------------

/** Wo die eigene Anmeldung steht: erledigt, jetzt dran, kommt noch */
function Stand({ stand }: { stand: BotStand }) {
  const geschafft = stand.aktuell >= stand.schritte.length
  return (
    <ol aria-label="Weg der Anmeldung" className="grid grid-cols-1 gap-1.5 rounded-tile bg-card p-3 ring-1 ring-linie/70">
      {stand.schritte.map((s, i) => {
        const fertig = i < stand.aktuell
        const jetzt = i === stand.aktuell
        return (
          <li key={s} aria-current={jetzt ? "step" : undefined} style={nr(i * 3)} className="faellt-ein flex items-center gap-2.5">
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                fertig ? "bg-gut-flaeche text-white" : jetzt ? (stand.haengt ? "bg-butter text-achtung-text ring-2 ring-achtung/60" : "bg-marke text-primary-foreground") : "bg-vertieft text-muted-foreground"
              )}
            >
              {fertig ? <Check className="size-3.5" strokeWidth={3} /> : jetzt && stand.haengt ? "!" : i + 1}
            </span>
            <span className={cn("min-w-0 text-small break-words", jetzt ? "font-bold text-foreground" : "text-muted-foreground")}>
              {s}
              {fertig ? <span className="sr-only"> (erledigt)</span> : null}
            </span>
            {jetzt ? <span className={cn("ml-auto shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-bold", stand.haengt ? "bg-butter text-achtung-text" : "bg-marke-hell text-marke-tief")}>{stand.haengt ? "hängt gerade" : "jetzt dran"}</span> : null}
          </li>
        )
      })}
      {geschafft ? (
        <li className="flex items-center gap-2.5 text-small font-bold text-gut-text">
          <Sparkles className="size-4 shrink-0" /> Alles geschafft
        </li>
      ) : null}
    </ol>
  )
}

/** So viele freie Zeiten zeigt eine Karte, der Rest steht als „+ 2 weitere“ dahinter */
const ZEITEN = 4

function PersonKarte({ p, platz, onWeg }: { p: BotPerson; platz: number; onWeg?: () => void }) {
  const mehr = p.zeiten.length - ZEITEN
  return (
    <li style={nr(platz * 3)} className="faellt-ein grid grid-cols-1 content-start gap-2.5 rounded-tile bg-card p-3 ring-1 ring-linie/70">
      <div className="flex items-center gap-3">
        <PersonAvatar id={p.id} lebendig />
        <div className="grid min-w-0 grid-cols-1">
          <p className="font-bold break-words">{p.name}</p>
          <p className="text-small break-words text-muted-foreground">{[p.klasse, p.faecher.join(", ")].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      {p.zeiten.length ? (
        <p className="flex flex-wrap gap-1">
          <span className="sr-only">Freie Zeiten: </span>
          {p.zeiten.slice(0, ZEITEN).map((z) => (
            <span key={z} className="rounded-md bg-vertieft px-1.5 py-0.5 text-xs font-medium whitespace-nowrap">
              {z}
            </span>
          ))}
          {mehr > 0 ? <span className="px-0.5 py-0.5 text-xs text-muted-foreground">+ {mehr} weitere</span> : null}
        </p>
      ) : null}
      {p.buchen || p.email ? (
        <div className="flex flex-wrap gap-1.5">
          {p.buchen ? (
            <Button asChild size="sm" onClick={onWeg}>
              <Link href={p.buchen}>
                <CalendarPlus />
                Termin buchen
              </Link>
            </Button>
          ) : null}
          {p.email ? <TeamsKnopf email={p.email} name={p.name} text={p.teamsText} size="sm" variant={p.buchen ? "outline" : "default"} /> : null}
        </div>
      ) : null}
    </li>
  )
}

const DARSTELLUNG = { light: Sun, dark: Moon, system: MonitorSmartphone } as const

/** Was der Bot gleich selbst macht: hell oder dunkel schalten, eine Stelle der Seite zeigen */
function Aktion({ a, onZeigen }: { a: BotAktion; onZeigen: (ziel: string[], von: HTMLElement) => void }) {
  const { theme, setTheme } = useTheme()
  if (a.art === "zeigen") {
    return (
      <Button size="sm" variant="secondary" onClick={(e) => onZeigen(a.ziel, e.currentTarget)}>
        <MousePointerClick />
        {a.text}
      </Button>
    )
  }
  const Icon = DARSTELLUNG[a.wert]
  const aktiv = (theme ?? "system") === a.wert
  return (
    <Button size="sm" variant={aktiv ? "default" : "secondary"} aria-pressed={aktiv} onClick={(e) => kreisWechsel(e.currentTarget, () => setTheme(a.wert))}>
      {aktiv ? <Check /> : <Icon />}
      {a.text}
    </Button>
  )
}

/** Knöpfe am Ende einer Antwort */
function Knoepfe({ antwort, onWeg, onZeigen }: { antwort: Antwort; onWeg?: () => void; onZeigen: (ziel: string[], von: HTMLElement) => void }) {
  const { aktionen = [], links = [], teams } = antwort
  if (!aktionen.length && !links.length && !teams) return null
  // Der erste Weg in die App ist der Hauptknopf, außer es gibt schon einen: wenn der Bot anbietet, es gleich selbst zu
  // machen, oder wenn auf den Karten darüber „In Teams schreiben“ steht
  const haupt = aktionen.length || antwort.personen?.length ? -1 : links.findIndex((l) => l.href.startsWith("/"))
  return (
    <div className="flex flex-wrap gap-1.5 pt-0.5">
      {aktionen.map((a) => (
        <Aktion key={a.text} a={a} onZeigen={onZeigen} />
      ))}
      {links.map((l, i) =>
        l.href.startsWith("/") ? (
          <Button key={l.href} asChild size="sm" variant={i === haupt ? "default" : "secondary"} onClick={onWeg}>
            <Link href={l.href}>
              {l.text}
              <ArrowRight />
            </Link>
          </Button>
        ) : l.href.startsWith("tel:") ? (
          <Button key={l.href} asChild size="sm">
            <a href={l.href}>
              <Phone />
              {l.text}
            </a>
          </Button>
        ) : (
          <Button key={l.href} asChild size="sm" variant="secondary">
            <a href={l.href} target="_blank" rel="noopener noreferrer">
              {l.text}
              <ExternalLink />
              <span className="sr-only"> (öffnet eine andere Seite)</span>
            </a>
          </Button>
        )
      )}
      {teams ? <TeamsKnopf email={teams.email} name={teams.name} text={teams.text} size="sm" variant="outline" label={`${teams.name.split(" ")[0]} in Teams schreiben`} /> : null}
    </div>
  )
}

function BotBlase({ children, ernst, breit }: { children: ReactNode; ernst?: boolean; breit?: boolean }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-2.5 justify-self-start rounded-tile rounded-bl-[6px] px-3.5 py-3 text-foreground",
        breit ? "w-full max-w-[46rem]" : "max-w-[min(92%,38rem)]",
        ernst ? "bg-rosa ring-2 ring-schlecht/40" : "bg-vertieft"
      )}
    >
      {children}
    </div>
  )
}

/** Inhalt einer Antwort des Bots */
function AntwortInhalt({ antwort, onWeg, onZeigen }: { antwort: Antwort; onWeg?: () => void; onZeigen: (ziel: string[], von: HTMLElement) => void }) {
  return (
    <>
      {antwort.geraten ? (
        <p className="flex items-start gap-1.5 text-small text-muted-foreground">
          <Lightbulb className="mt-px size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">
            Verstanden habe ich: <span className="font-bold text-foreground">„{antwort.geraten}“</span>
          </span>
        </p>
      ) : null}
      {antwort.text.map((absatz, i) => (
        <Formatiert key={i} text={absatz} />
      ))}
      {antwort.schritte?.length ? (
        <ol className="grid grid-cols-1 gap-2">
          {antwort.schritte.map((s, i) => (
            <li key={i} style={nr(i * 3)} className="faellt-ein flex gap-2.5">
              <span aria-hidden="true" className="mt-px flex size-5.5 shrink-0 items-center justify-center rounded-full bg-marke text-[0.6875rem] font-bold text-primary-foreground">
                {i + 1}
              </span>
              <span className="sr-only">Schritt {i + 1}: </span>
              <Formatiert text={s} className="min-w-0" />
            </li>
          ))}
        </ol>
      ) : null}
      {antwort.punkte?.length ? (
        <ul className="grid grid-cols-1 gap-1.5">
          {antwort.punkte.map((p, i) => (
            <li key={i} style={nr(i * 3)} className="faellt-ein flex gap-2.5">
              <span aria-hidden="true" className="mt-[0.5625rem] size-1.5 shrink-0 rounded-full bg-marke" />
              <Formatiert text={p} className="min-w-0" />
            </li>
          ))}
        </ul>
      ) : null}
      {antwort.danach?.map((absatz, i) => (
        <Formatiert key={i} text={absatz} />
      ))}
      {antwort.stand ? <Stand stand={antwort.stand} /> : null}
      {antwort.personen?.length ? (
        <ul aria-label="Passende Tutorinnen und Tutoren" className="grid grid-cols-1 gap-2 @2xl:grid-cols-2 @4xl:grid-cols-3">
          {antwort.personen.map((p, i) => (
            <PersonKarte key={p.id} p={p} platz={i} onWeg={onWeg} />
          ))}
        </ul>
      ) : null}
      <Knoepfe antwort={antwort} onWeg={onWeg} onZeigen={onZeigen} />
    </>
  )
}

/** „Hat das geholfen?“ unter der letzten Antwort */
function Urteil({ urteil, onUrteil }: { urteil?: "gut" | "schlecht"; onUrteil: (u: "gut" | "schlecht") => void }) {
  if (urteil === "schlecht") return null
  if (urteil === "gut") return <p className="springt-auf origin-left text-xs font-bold text-gut-text">Freut mich! 🙂</p>
  return (
    <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
      <span className="pr-1">Hat das geholfen?</span>
      <Button variant="ghost" size="icon-sm" className="pointer-coarse:size-10" aria-label="Ja, das hat geholfen" onClick={() => onUrteil("gut")}>
        <ThumbsUp />
      </Button>
      <Button variant="ghost" size="icon-sm" className="pointer-coarse:size-10" aria-label="Nein, das hat nicht geholfen" onClick={() => onUrteil("schlecht")}>
        <ThumbsDown />
      </Button>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Themen zum Stöbern
// ---------------------------------------------------------------------------

function Themen({ k, sie, bereich, onBereich, onWahl, ruhig }: { k: BotKontext; sie: boolean; bereich: Gruppe | undefined; onBereich: (g: Gruppe | undefined) => void; onWahl: (v: Vorschlag) => void; ruhig: boolean }) {
  const liste = themen(k)
  const offen = liste.find((g) => g.gruppe === bereich)
  return (
    <motion.div key={offen?.gruppe ?? "alle"} initial={ruhig ? false : { opacity: 0, x: offen ? 28 : -28 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32, opacity: { duration: 0.16 } }} className="mx-auto grid w-full max-w-[46rem] grid-cols-1 gap-3">
      {offen ? (
        <>
          <div>
            <Button variant="ghost" size="sm" className="-ml-2" onClick={() => onBereich(undefined)}>
              <ChevronLeft />
              Alle Bereiche
            </Button>
          </div>
          <h3 className="flex items-center gap-2.5 font-heading text-h3">
            <BereichSymbol gruppe={offen.gruppe} />
            {offen.gruppe}
          </h3>
          <ul className="grid grid-cols-1 gap-1.5 @2xl:grid-cols-2">
            {offen.fragen.map((f, i) => (
              <li key={f.thema} className="contents">
                <button
                  type="button"
                  onClick={() => onWahl(f)}
                  style={nr(Math.min(i, 14))}
                  className="group faellt-ein flex min-h-11 items-center justify-between gap-2 rounded-[12px] bg-card px-3 py-2 text-left text-small font-bold ring-1 ring-linie/70 outline-none transition-colors hover:bg-marke-hell hover:text-marke-tief hover:ring-marke/30 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="min-w-0 break-words">{f.text}</span>
                  <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-feder group-hover:translate-x-0.5 group-hover:text-marke-tief" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className="text-small text-muted-foreground">{sie ? "Wählen Sie einen Bereich. Oder schreiben Sie unten einfach Ihre Frage." : "Such dir einen Bereich aus. Oder schreib unten einfach deine Frage."}</p>
          <ul className="grid grid-cols-2 gap-2 @2xl:grid-cols-3">
            {liste.map((g, i) => (
              <li key={g.gruppe} className="contents">
                <button
                  type="button"
                  onClick={() => onBereich(g.gruppe)}
                  style={nr(i)}
                  className="faellt-ein flex min-h-[5.5rem] flex-col items-start justify-between gap-2 rounded-tile bg-card p-3 text-left shadow-weich ring-1 ring-linie/70 outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <BereichSymbol gruppe={g.gruppe} />
                  <span className="grid grid-cols-1">
                    <span className="text-small font-bold break-words">{g.gruppe}</span>
                    <span className="text-xs text-muted-foreground">{g.fragen.length === 1 ? "1 Frage" : `${g.fragen.length} Fragen`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Eingabe
// ---------------------------------------------------------------------------

/**
 * Das Feld unten. Der getippte Text lebt hier und nicht im Gespräch: So zeichnet beim Tippen nur dieses Stück neu,
 * nicht der ganze Verlauf mit allen Figuren.
 */
function Eingabe({ k, sie, denkt, gesendet, fokus, onFrage }: { k: BotKontext; sie: boolean; denkt: boolean; gesendet: number; fokus: boolean; onFrage: (v: Vorschlag) => boolean }) {
  const id = useId()
  const [text, setText] = useState("")
  const [tipps, setTipps] = useState<Vorschlag[]>([])
  const feld = useRef<HTMLTextAreaElement>(null)
  const kJetzt = useRef(k)
  useEffect(() => {
    kJetzt.current = k
  })

  // Passende Fragen, kurz nachdem jemand aufgehört hat zu tippen
  useEffect(() => {
    const uhr = window.setTimeout(() => setTipps(tippe(text, kJetzt.current, 3)), text.trim().length < 3 ? 0 : 170)
    return () => window.clearTimeout(uhr)
  }, [text])

  // Das Feld wächst mit dem Text, bis zu vier Zeilen
  useLayoutEffect(() => {
    const el = feld.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight + 4}px`
  }, [text])

  // Am Computer gleich lostippen können, wenn das Fenster aufgeht. Am Handy nicht: Dort verdeckte die Tastatur den Start.
  useEffect(() => {
    if (!fokus || !window.matchMedia("(pointer: fine)").matches) return
    const fenster = feld.current?.closest<HTMLElement>('[role="dialog"]')
    if (fenster && (document.activeElement === document.body || fenster.contains(document.activeElement))) feld.current?.focus({ preventScroll: true })
  }, [fokus])

  const sende = (v: Vorschlag) => {
    if (!onFrage(v)) return
    setText("")
    setTipps([])
    // Am Handy die Tastatur einfahren, damit die Antwort Platz hat. Am Computer bleibt der Cursor im Feld.
    if (window.matchMedia("(pointer: coarse)").matches) feld.current?.blur()
    else feld.current?.focus({ preventScroll: true })
  }

  const zeigeTipps = tipps.length > 0 && !denkt
  return (
    <div className="relative border-t border-linie/80">
      <AnimatePresence>
        {zeigeTipps ? (
          <motion.div
            key="tipps"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 480, damping: 30 }}
            role="group"
            aria-label={sie ? "Meinten Sie eine dieser Fragen?" : "Meintest du eine dieser Fragen?"}
            className="absolute inset-x-0 bottom-full z-10 bg-linear-to-t from-card from-70% to-transparent px-3 pt-6 pb-2.5"
          >
            <div className="mx-auto w-full max-w-[46rem]">
              <Vorschlaege werte={tipps} onWahl={sende} ab={0} />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <form
        className="mx-auto flex w-full max-w-[47.5rem] items-end gap-2 p-3"
        onSubmit={(e) => {
          e.preventDefault()
          sende({ text })
        }}
      >
        <label htmlFor={id} className="sr-only">
          Frage an den Bot
        </label>
        <textarea
          id={id}
          ref={feld}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              sende({ text })
            } else if (e.key === "Escape" && zeigeTipps) {
              // Nur die Vorschläge schließen, nicht gleich das ganze Fenster
              e.stopPropagation()
              setTipps([])
            }
          }}
          rows={1}
          maxLength={400}
          enterKeyHint="send"
          placeholder={sie ? "Ihre Frage …" : "Frag mich etwas …"}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border-2 border-input bg-card px-3 py-2.5 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-body"
        />
        <Button type="submit" size="icon-lg" disabled={!text.trim() || denkt} aria-label="Frage senden">
          <Abflug icon={Send} nr={gesendet} />
        </Button>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Das Gespräch
// ---------------------------------------------------------------------------

/** So viele Bereiche stehen am Start zum Antippen, der Rest hinter „Alle Themen“ */
const BEREICHE_AM_START = 3

/** Liegen zwei Rechtecke übereinander? */
const ueberlappt = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * `kompakt`: im Fenster am Rand oder im Blatt am Handy (füllt den Platz, Links schließen das Fenster).
 * Sonst eingebettet auf der Hilfe-Seite.
 */
export function Gespraech({ kompakt = false, onSchliessen }: { kompakt?: boolean; onSchliessen?: () => void }) {
  const { ansicht, ich, daten: d, tab, istTutor, nav } = useAnsicht()
  const ruhig = useWenigerBewegung()
  const zaehlen = useZaehlen()
  const stand = useGespraech()
  const [themenOffen, setThemenOffen] = useState(false)
  const [bereich, setBereich] = useState<Gruppe | undefined>(undefined)
  const [obenWeg, setObenWeg] = useState(false)
  const liste = useRef<HTMLDivElement>(null)
  const erstesMal = useRef(true)

  const sie = ansicht === "lehrperson"
  const k: BotKontext = { d, ansicht, ich, tab, istTutor, seiten: new Set(nav.flatMap((g) => g.items.map((i) => i.href))), echt: ECHT, oeffentlich: OEFFENTLICH }
  // Andere Rolle oder Person: Das Gespräch beginnt neu, die Antworten stünden sonst in der falschen Anrede
  const fuer = `${ansicht}:${ich}`
  const meins = stand.fuer === fuer
  useEffect(() => {
    if (!meins) neuBeginnen(fuer)
  }, [meins, fuer])
  useEffect(() => starteLernen(), [])

  const eintraege = meins ? stand.eintraege : []
  const denkt = meins && stand.denkt
  const gruss = begruessung(k)
  const letzte = eintraege.at(-1)
  const letzteAntwort = eintraege.findLast((e) => e.von === "bot")
  const laune: Laune = denkt ? "denkt" : letzteAntwort ? (letzteAntwort.urteil === "gut" ? "herz" : (letzteAntwort.antwort.stimmung ?? "ruhig")) : "froh"

  // Nach einer neuen Nachricht an die richtige Stelle rollen
  const anzahl = eintraege.length
  useLayoutEffect(() => {
    const el = liste.current
    if (!el) return
    const ende = el.scrollHeight - el.clientHeight
    let ziel = ende
    const blasen = el.querySelectorAll<HTMLElement>("[data-von]")
    const neu = blasen[blasen.length - 1]
    // Noch kein Gespräch: Die Begrüßung steht oben
    if (!neu) ziel = 0
    else if (neu.dataset.von === "bot" && !denkt) {
      // Die Frage zur Antwort an den oberen Rand, wenn sonst der Anfang der Antwort aus dem Bild rutschte
      const davor = blasen[blasen.length - 2]
      const anfang = davor?.dataset.von === "ich" ? davor : neu
      ziel = Math.min(ende, anfang.offsetTop - 12)
    }
    el.scrollTo({ top: ziel, behavior: ruhig || erstesMal.current ? "instant" : "smooth" })
    erstesMal.current = false
  }, [anzahl, denkt, ruhig])

  const stelle = (v: Vorschlag, weiter = false) => {
    if (!v.text.trim() || denkt) return false
    // Anonyme Statistik „Hilfe-Bot benutzt“: einmal je Gespräch, nie die Frage selbst
    if (!anzahl) zaehlen("hilfe-bot")
    setThemenOffen(false)
    return frage(v, k, { ruhig, weiter })
  }

  /** „Zeig mir, wo“: zur ersten sichtbaren Stelle gleiten und sie aufleuchten lassen */
  const zeigeStelle = (ziele: string[], von: HTMLElement) => {
    const stelle = ziele.flatMap((z) => [...document.querySelectorAll<HTMLElement>(z)]).find((e) => e.getClientRects().length > 0)
    if (!stelle) {
      toast("Das ist auf dieser Seite gerade nicht zu sehen", { description: sie ? "Folgen Sie bitte den Schritten in der Antwort." : "Folge bitte den Schritten in der Antwort." })
      return
    }
    // Liegt das Fenster des Bots über der Stelle (am Handy immer: Das Blatt dunkelt die Seite ab), macht es erst Platz
    const fenster = kompakt ? von.closest<HTMLElement>('[role="dialog"]') : null
    if (fenster && onSchliessen && (fenster.matches('[data-slot="sheet-content"]') || ueberlappt(fenster.getBoundingClientRect(), stelle.getBoundingClientRect()))) {
      onSchliessen()
      window.setTimeout(() => zeige(stelle), 340)
    } else zeige(stelle)
  }

  const Titel = kompakt ? "h2" : "h3"
  const bereiche = themen(k)
  return (
    <div className="@container flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-linie/80 px-4 py-3">
        <BotBild laune={laune} anlass={letzteAntwort?.id ?? 0} ruhig={ruhig} />
        <div className="grid min-w-0 flex-1 grid-cols-1 leading-tight">
          <Titel className="font-heading text-h3">Hilfe-Bot</Titel>
          <Status denkt={denkt} />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {/* Zeigt immer, was der nächste Druck macht */}
          <Button
            variant="secondary"
            size="sm"
            aria-label={themenOffen ? "Zurück zum Gespräch" : "Alle Themen ansehen"}
            data-tipp={themenOffen ? "Zurück zum Gespräch" : "Alle Themen ansehen"}
            onClick={() => {
              setThemenOffen(!themenOffen)
              setBereich(undefined)
            }}
          >
            <SymbolWechsel icon={themenOffen ? MessagesSquare : LibraryBig} className="size-3.5" />
            <span className="@max-[21rem]:sr-only">{themenOffen ? "Gespräch" : "Themen"}</span>
          </Button>
          {anzahl ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Gespräch neu beginnen"
              onClick={() => {
                neuBeginnen()
                setThemenOffen(false)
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
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={liste}
          role="log"
          aria-live="polite"
          aria-label="Gespräch mit dem Hilfe-Bot"
          inert={themenOffen}
          onScroll={(e) => {
            const el = e.currentTarget
            setObenWeg(el.scrollHeight - el.scrollTop - el.clientHeight > 140)
          }}
          className="relative h-full overflow-y-auto overscroll-contain px-4 py-4"
        >
          <div className="mx-auto grid w-full max-w-[46rem] grid-cols-1 gap-3">
            <BotBlase>
              {gruss.text.map((absatz, i) => (
                <Formatiert key={i} text={absatz} />
              ))}
            </BotBlase>

            {anzahl === 0 ? (
              <div className="grid grid-cols-1 gap-2.5 pt-1">
                <p className="text-label text-muted-foreground uppercase">Häufig gefragt</p>
                <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-3">
                  {gruss.vorschlaege.map((v, i) => (
                    <button
                      key={v.text}
                      type="button"
                      onClick={() => stelle(v)}
                      style={nr(2 + i * 3)}
                      className="group faellt-ein flex min-h-13 items-center gap-3 rounded-tile bg-card p-2 pr-3 text-left shadow-weich ring-1 ring-linie/70 outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <BereichSymbol gruppe={gruppeVon(v.thema)} />
                      <span className="min-w-0 flex-1 text-small font-bold break-words">{v.text}</span>
                      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-feder group-hover:translate-x-0.5 group-hover:text-marke-tief" />
                    </button>
                  ))}
                </div>
                <p className="pt-1.5 text-label text-muted-foreground uppercase">Oder stöbern</p>
                <div className="flex flex-wrap gap-1.5">
                  {bereiche.slice(0, BEREICHE_AM_START).map((g, i) => {
                    const Icon = BEREICH[g.gruppe].icon
                    return (
                      <button
                        key={g.gruppe}
                        type="button"
                        onClick={() => {
                          setBereich(g.gruppe)
                          setThemenOffen(true)
                        }}
                        style={nr(12 + i * 2)}
                        className="faellt-ein inline-flex min-h-9 items-center gap-1.5 rounded-[10px] bg-vertieft px-3 py-1.5 text-small font-bold outline-none transition-colors hover:bg-marke-hell hover:text-marke-tief focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-10"
                      >
                        <Icon aria-hidden="true" className="size-3.5 shrink-0" />
                        {g.gruppe}
                      </button>
                    )
                  })}
                  {bereiche.length > BEREICHE_AM_START ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBereich(undefined)
                        setThemenOffen(true)
                      }}
                      style={nr(20)}
                      className="faellt-ein inline-flex min-h-9 items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-small font-bold text-marke-tief outline-none transition-colors hover:bg-marke-hell focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:min-h-10"
                    >
                      Alle Themen
                      <ChevronRight aria-hidden="true" className="size-3.5" />
                    </button>
                  ) : null}
                </div>
                <p className="flex items-start gap-1.5 pt-1.5 text-xs text-muted-foreground">
                  <Lock aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                  {sie ? "Ihre Fragen bleiben in Ihrem Browser. Sie werden nicht gespeichert und nicht verschickt." : "Deine Fragen bleiben in deinem Browser. Sie werden nicht gespeichert und nicht verschickt."}
                </p>
              </div>
            ) : null}

            <AnimatePresence initial={false}>
              {eintraege.map((e) =>
                e.von === "ich" ? (
                  <motion.div
                    key={e.id}
                    data-von="ich"
                    {...BLASE}
                    initial={ruhig ? false : BLASE.initial}
                    style={{ originX: 1, originY: 1 }}
                    className="max-w-[min(85%,34rem)] justify-self-end rounded-tile rounded-br-[6px] bg-marke px-3.5 py-2.5 text-primary-foreground"
                  >
                    <p className="break-words whitespace-pre-line">{e.text}</p>
                  </motion.div>
                ) : (
                  <motion.div key={e.id} data-von="bot" {...BLASE} initial={ruhig ? false : BLASE.initial} style={{ originX: 0, originY: 1 }} className="grid grid-cols-1 gap-2">
                    <BotBlase ernst={e.antwort.ernst} breit={!!e.antwort.personen?.length}>
                      <AntwortInhalt antwort={e.antwort} onWeg={kompakt ? onSchliessen : undefined} onZeigen={zeigeStelle} />
                    </BotBlase>
                    {e === letzte && !denkt ? (
                      <>
                        {e.antwort.vorschlaege.length ? <Vorschlaege werte={e.antwort.vorschlaege} onWahl={(v) => stelle(v, true)} ab={4} /> : null}
                        {e.antwort.bewertbar ? <Urteil urteil={e.urteil} onUrteil={(u) => urteile(e.id, u, k, ruhig)} /> : null}
                      </>
                    ) : null}
                  </motion.div>
                )
              )}
            </AnimatePresence>

            {denkt ? (
              <motion.div {...BLASE} initial={ruhig ? false : BLASE.initial} style={{ originX: 0, originY: 1 }} className="flex w-fit items-center gap-1 rounded-tile rounded-bl-[6px] bg-vertieft px-3.5 py-3" role="status" aria-label="Der Bot überlegt">
                {[0, 1, 2].map((i) => (
                  <motion.span key={i} className="size-1.5 rounded-full bg-muted-foreground" animate={ruhig ? undefined : { y: [0, -5, 0], scaleY: [0.85, 1.15, 0.85] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />
                ))}
              </motion.div>
            ) : null}
          </div>
        </div>

        {/* Zurück ans Ende, wenn man hinaufgerollt hat */}
        <AnimatePresence>
          {obenWeg && !themenOffen ? (
            <motion.div key="unten" initial={{ opacity: 0, y: 10, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.7, transition: { duration: 0.14 } }} transition={{ type: "spring", stiffness: 460, damping: 24 }} className="pointer-events-none absolute right-4 bottom-3 flex">
              <Button
                variant="outline"
                size="icon-sm"
                className="pointer-events-auto rounded-full shadow-schwebend"
                aria-label="Zum Ende des Gesprächs"
                onClick={() => liste.current?.scrollTo({ top: liste.current.scrollHeight, behavior: ruhig ? "instant" : "smooth" })}
              >
                <ArrowDown />
              </Button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Themen zum Stöbern: liegen über dem Gespräch, das darunter an seiner Stelle stehen bleibt */}
        <AnimatePresence>
          {themenOffen ? (
            <motion.div
              key="themen"
              initial={ruhig ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={ruhig ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 10, transition: { duration: 0.14 } }}
              transition={{ type: "spring", stiffness: 440, damping: 32, opacity: { duration: 0.16 } }}
              role="region"
              aria-label="Themen zum Stöbern"
              className="absolute inset-0 overflow-y-auto overscroll-contain bg-card px-4 py-4"
            >
              <Themen k={k} sie={sie} bereich={bereich} onBereich={setBereich} onWahl={(v) => stelle(v)} ruhig={ruhig} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <Eingabe k={k} sie={sie} denkt={denkt} gesendet={stand.gesendet} fokus={kompakt} onFrage={(v) => stelle(v)} />
    </div>
  )
}
