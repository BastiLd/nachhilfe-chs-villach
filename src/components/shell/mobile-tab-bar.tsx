"use client"

// ===== KI START: Handy-Leiste mit Ring-Knopf (ganze Datei) =====
// Dunkle Leiste am Handy (Farben aus dem Erscheinungsbild der Schule: --ds-leiste …, folgen ihrer Seitenleiste
// und Akzentfarbe; Standard Dunkelblau). „Session buchen“ sitzt nicht IN der Leiste: Die Leiste wölbt sich nach oben
// und legt sich wie eine Fassung ganz um den Knopf, oben UND unten. Die Fläche hinter dem Knopf ist
// blickdicht und hat dieselbe Farbe wie die Leiste (kein dunkler Ring), damit beim Scrollen kein Inhalt durchscheint.
// Der Knopf schwingt ganz leicht wie eine Welle; die Fassung atmet mit, aber weniger, dadurch lebt auch die Lücke.
// Die Leiste steht auf jeder Seite, die Welle läuft also immer: Knopf und Fassung sind darum eigene Ebenen, die sich nur
// verschieben (globals.css, „Handy-Leiste“). Das macht die Grafikkarte allein, die Seite rechnet und malt dabei nichts
// neu. Auch der Schatten liegt nur unter den ruhenden Teilen. „Weniger Bewegung“: alles steht still.
//
// Die Leiste gibt es am Handy auf JEDER Seite und für jede Rolle (auch auf Datenanfragen, Nachrichten …):
// Start · eigener Bereich · [Hauptknopf] · Hilfe · Mehr. Weitere Seiten erreicht man über „Mehr“ oder den Menü-Knopf oben links. Der fünfte Platz „Mehr“ öffnet ein Blatt von unten (dort, wo der
// Daumen ist) mit allen Menüpunkten als große Kacheln und den Rechts-Links.
//
// Was in der Leiste steht, richtet sich nach dem Menü der Schule (Plattform → Menüs & Tabs). Standard an der CHS:
// Start · Tutor werden · [Tutor finden] · Hilfe · Mehr. Ist das Buchen in der App eingeschaltet, heißt der
// Hauptknopf „Session buchen“, und rechts stehen Chats oder der Kalender.

import { useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { CalendarDays, CalendarPlus, CircleQuestionMark, ClipboardCheck, GraduationCap, House, IdCard, LayoutDashboard, Menu, MessageCircle, Search, UserRoundCog, Users, type LucideIcon } from "lucide-react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useHuepfen } from "@/hooks/use-huepfen"
import { ungelesenGesamt, zaehler } from "@/lib/abfragen"
import { aktiverEintrag, ansichten, footerLinks } from "@/lib/nav"
import { cn } from "@/lib/utils"

const BREITE = 136 // Breite des Mittelstücks
const M = BREITE / 2
const HUB = 40 // so weit wölbt sich die Fassung über die Leiste
const LEISTE = 70 // Höhe der Leiste (unter einem zweizeiligen Namen wie „Tutor-Profil“ bleibt etwas Luft)
const KNOPF_R = 29
const LOCH_R = 36 // Knopf + Lücke
const RING_R = 45 // äußerer Rand der Fassung
const MITTE_Y = HUB + 6 // Knopfmitte knapp unter der Oberkante der Leiste
const SCHATTEN = "drop-shadow(0 -4px 14px rgb(34 48 63 / 0.18))"

type Tab = { title: string; href: string; icon: LucideIcon }

const START: Tab = { title: "Start", href: "/", icon: House }

/** Mittelstück der Leiste: Die Oberkante läuft links und rechts weich in den Kreis der Fassung hinein */
function schultern() {
  const f = (v: number) => v.toFixed(2)
  const dy = -16 // hier setzt die weiche Rundung zur Leiste am Außenkreis an
  const dx = Math.sqrt(RING_R * RING_R - dy * dy)
  // Einen halben Punkt tiefer als der Kreis in der Ruhelage: So passt der Übergang auch, wenn die Fassung unten steht
  const yA = MITTE_Y + 0.6 + dy
  return [
    `M0 ${HUB}`,
    `H6`,
    `C${f(M - dx - 10)} ${HUB} ${f(M - dx - 4)} ${f(yA + 6)} ${f(M - dx)} ${f(yA)}`,
    `H${f(M + dx)}`,
    `C${f(M + dx + 4)} ${f(yA + 6)} ${f(M + dx + 10)} ${HUB} ${BREITE - 6} ${HUB}`,
    `H${BREITE}`,
    `V${HUB + LEISTE + 60}`,
    `H0 Z`,
  ].join(" ")
}
const SCHULTERN = schultern()

/** Kreis mit diesem Halbmesser um die Mitte des Knopfs */
const rund = (r: number): React.CSSProperties => ({ width: r * 2, height: r * 2, marginLeft: -r, bottom: `calc(${LEISTE + HUB - MITTE_Y - r}px + env(safe-area-inset-bottom))` })

export function MobileTabBar() {
  const mobil = useIsMobile()
  // Nur am Handy zeichnen: Am Computer steht das Menü an der Seite
  if (!mobil) return null
  return <Leiste />
}

function Leiste() {
  const { pathname, ich, daten, tab, istTutor, nav, persona, wer, ansicht } = useAnsicht()
  // Im Blatt „Mehr“ ist nur der längste passende Eintrag markiert (sonst leuchtet z. B. „Übersicht“ mit)
  const aktivImMehr = aktiverEintrag(nav.flatMap((g) => g.items.map((i) => i.href)), pathname, ansichten[ansicht].home)
  const unter = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const [mehr, setMehr] = useState(false)
  const offen = zaehler(daten, ich)
  const buchen = tab("/buchungen")
  // Links neben „Start“: mit Buchen die Tutoren-Suche (der Hauptknopf führt dann auch dorthin), sonst „Tutor werden“
  const profilTab: Tab = { title: "Profil", href: "/profil", icon: UserRoundCog }
  // Wer eine eigene Aufgabe hat (SV, Plattform), hat sie hier immer griffbereit
  const zweiter: Tab & { zahl?: number } =
    wer === "sv"
      ? { title: "Freigaben", href: "/sv", icon: ClipboardCheck, zahl: offen["/sv"] }
      : wer === "plattform"
        ? { title: "Plattform", href: "/plattform", icon: LayoutDashboard }
        : wer === "lehrperson" || wer === "schuladmin"
          ? profilTab
          : buchen
            ? { title: "Tutoren", href: "/tutoren", icon: Search }
            : tab("/tutor-werden")
              ? { title: istTutor ? "Tutor-Profil" : "Tutor werden", href: "/tutor-werden", icon: istTutor ? IdCard : GraduationCap }
              : profilTab
  const start: Tab = wer === "lehrperson" ? { ...START, href: "/lehrer" } : wer === "schuladmin" ? { ...START, href: "/admin" } : START
  const haupt = wer === "lehrperson" ? { text: "Tutoren", href: "/lehrer/tutoren", icon: Search } : wer === "schuladmin" ? { text: "Nutzer", href: "/admin/nutzer", icon: Users } : null
  // Rechts: Chats, sonst Kalender, sonst Hilfe (je nachdem, was die Schule eingeschaltet hat)
  const dritter: Tab & { zahl?: number } =
    tab("/nachrichten") && daten.einstellungen.module.chat
      ? { title: "Chats", href: "/nachrichten", icon: MessageCircle, zahl: ungelesenGesamt(daten, ich) }
      : tab("/kalender")
        ? { title: "Kalender", href: "/kalender", icon: CalendarDays }
        : { title: "Hilfe", href: "/hilfe", icon: CircleQuestionMark }
  const hauptText = haupt ? haupt.text : buchen ? "Session buchen" : "Tutor finden"
  const HauptSymbol = haupt ? haupt.icon : buchen ? CalendarPlus : Search
  const hauptHref = haupt ? haupt.href : "/tutoren"
  // Platz einer Kachel im Blatt „Mehr“ über alle Gruppen hinweg (staffelt ihr Erscheinen, siehe globals.css)
  const vorher = (gruppe: number) => nav.slice(0, gruppe).reduce((summe, g) => summe + g.items.length, 0)

  return (
    <nav aria-label="Schnellzugriff" className="fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="relative">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end" style={{ filter: SCHATTEN }}>
          <div className="grid grid-cols-2 rounded-tl-[18px] bg-(--ds-leiste) pb-[env(safe-area-inset-bottom)]">
            <TabLink tab={start} active={pathname === start.href} />
            <TabLink tab={zweiter} active={unter(zweiter.href)} zahl={zweiter.zahl} />
          </div>
          <svg width={BREITE} height={HUB + LEISTE} viewBox={`0 0 ${BREITE} ${HUB + LEISTE}`} className="-mx-px mb-[env(safe-area-inset-bottom)] block overflow-visible" aria-hidden="true">
            <path d={SCHULTERN} className="fill-(--ds-leiste)" />
            {/* Ruhende Kuppel unter der Fassung, nur für den Schatten: So viel kleiner, wie die Fassung schwingt, damit sie nie hervorschaut */}
            <circle cx={M} cy={MITTE_Y} r={RING_R - 1.2} className="fill-(--ds-leiste)" />
          </svg>
          <div className="grid grid-cols-2 rounded-tr-[18px] bg-(--ds-leiste) pb-[env(safe-area-inset-bottom)]">
            <TabLink tab={dritter} active={unter(dritter.href)} zahl={dritter.zahl} />
            <button type="button" data-tour="mehr" aria-haspopup="dialog" aria-expanded={mehr} onClick={() => setMehr(true)} className={tabKlasse("text-white/70 hover:text-white")} style={{ height: LEISTE }}>
              <span className="relative flex h-8 w-12 items-center justify-center">
                <Menu className="size-5" aria-hidden="true" />
              </span>
              Mehr
            </button>
          </div>
        </div>

        {/* Fassung mit der Rille zwischen ihr und dem Knopf: blickdicht, deckt die ruhende Kuppel darunter ganz zu */}
        <div data-leiste="fassung" aria-hidden="true" className="pointer-events-none absolute left-1/2 flex items-center justify-center rounded-full bg-(--ds-leiste)" style={rund(RING_R)}>
          <span className="rounded-full bg-(--ds-leiste-rille)" style={{ width: LOCH_R * 2, height: LOCH_R * 2 }} />
        </div>

        {/* Hauptknopf in Akzentfarbe, rundum von der Fassung umschlossen. Symbol und 3D-Kante kommen aus dem
            Erscheinungsbild (dunkles Symbol auf heller Akzentfarbe, keine Kante bei flachen Knöpfen) */}
        <div data-leiste="knopf" className="absolute left-1/2" style={rund(KNOPF_R)}>
          <div data-leiste="neigung" className="size-full">
            <Link
              href={hauptHref}
              data-statistik="tutor-finden"
              aria-label={hauptText}
              className="flex size-full items-center justify-center rounded-full bg-cta text-(--ds-leiste-symbol) shadow-(--ds-schatten-hauptknopf) outline-none focus-visible:ring-4 focus-visible:ring-cta/40 active:scale-95"
            >
              <HauptSymbol className="size-6" aria-hidden="true" />
            </Link>
          </div>
        </div>
        {/* Rahmen für die Führung (shell/tour.tsx): umschließt Knopf und Namen, sonst liefe er mitten durch den Namen */}
        <span aria-hidden="true" data-tour-nav={hauptHref} className="pointer-events-none absolute bottom-[calc(16px+env(safe-area-inset-bottom))] left-1/2 h-20 w-22 -translate-x-1/2" />
        {/* Auf derselben Linie wie die erste Zeile der anderen Namen */}
        <span aria-hidden="true" className="pointer-events-none absolute bottom-[calc(17px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 text-[0.7rem] leading-[1.15] font-bold whitespace-nowrap text-(--ds-leiste-akzent)">
          {hauptText}
        </span>
      </div>

      <Sheet open={mehr} onOpenChange={setMehr}>
        <SheetContent side="bottom" style={{ backgroundColor: "var(--ds-karte)" }} className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-[22px] border-0 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] text-card-foreground">
          <span aria-hidden="true" className="mx-auto mb-1 h-1.5 w-10 shrink-0 rounded-full bg-linie" />
          <SheetHeader className="px-1 pt-1 pb-3 text-left">
            <SheetTitle className="font-heading text-h2">Mehr</SheetTitle>
            <SheetDescription>
              {persona.name}
              {persona.klasse ? ` · ${persona.klasse}` : ""} · {persona.rolleLabel}
            </SheetDescription>
          </SheetHeader>
          <nav aria-label="Alle Seiten" className="grid grid-cols-1 gap-4">
            {nav.map((gruppe, i) => (
              <div key={gruppe.label ?? i} className="grid grid-cols-1 gap-2">
                {gruppe.label ? <p className="px-1 text-label tracking-[0.08em] text-muted-foreground uppercase">{gruppe.label}</p> : null}
                <ul className="grid grid-cols-2 gap-2">
                  {gruppe.items.map((item, j) => {
                    const aktiv = item.href === aktivImMehr
                    const zahl = offen[item.href] ?? 0
                    return (
                      <li key={item.href} data-mehr-kachel="" style={{ "--nr": vorher(i) + j } as React.CSSProperties}>
                        <Link
                          href={item.href}
                          onClick={() => setMehr(false)}
                          aria-current={aktiv ? "page" : undefined}
                          className={cn(
                            "relative flex min-h-14 items-center gap-2.5 rounded-tile px-3 py-2.5 text-small leading-tight font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                            aktiv ? "bg-marke-hell text-marke-tief ring-1 ring-marke/30" : "bg-vertieft/70 active:bg-vertieft"
                          )}
                        >
                          <item.icon className="size-5 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 text-pretty">{item.title}</span>
                          {zahl ? (
                            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-[6px] bg-gefahr px-1 text-xs text-white">
                              {zahl}
                              <span className="sr-only"> offen</span>
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <nav aria-label="Rechtliches" className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 border-t border-linie pt-3 text-small text-muted-foreground">
            {footerLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMehr(false)} className="inline-flex min-h-10 items-center underline-offset-2 hover:underline">
                {l.title}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </nav>
  )
}

/**
 * Ein Platz in der Leiste. Symbole und Namen stehen je auf einer Linie. Eine Spalte ist am Handy nur etwa 60 px breit:
 * Ein langer Name („Tutor werden“, „Tutor-Profil“) darf ab 375 px Breite ein paar Pixel in den leeren Rand der Nachbarn
 * ragen und bleibt so in einer Zeile. Nur auf noch schmaleren Handys bricht er in eine zweite Zeile um.
 */
function tabKlasse(farbe: string) {
  return cn(
    "relative flex min-w-0 flex-col items-center justify-start gap-0.5 px-0.5 pt-1.5 text-center text-[0.7rem] leading-[1.15] font-bold text-balance outline-none transition-colors min-[375px]:whitespace-nowrap focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-inset",
    farbe
  )
}

function TabLink({ tab, active, zahl = 0 }: { tab: Tab; active: boolean; zahl?: number }) {
  const huepfen = useHuepfen(zahl)
  return (
    <Link
      href={tab.href}
      data-tour-nav={tab.href}
      aria-current={active ? "page" : undefined}
      className={tabKlasse(active ? "text-white" : "text-white/70 hover:text-white")}
      style={{ height: LEISTE }}
    >
      <span className="relative flex h-8 w-12 items-center justify-center">
        {active ? <motion.span layoutId="tab-markierung" className="absolute inset-0 rounded-[10px] bg-white/14" transition={{ type: "spring", stiffness: 500, damping: 34 }} /> : null}
        <tab.icon className={cn("relative size-5", active && "motion-safe:animate-[plopp_0.42s_cubic-bezier(0.34,1.56,0.64,1)]")} aria-hidden="true" />
        {zahl ? (
          <span key={zahl} {...huepfen} className="absolute top-0 right-1 flex h-4 min-w-4 items-center justify-center rounded-[5px] bg-gefahr px-1 text-[0.6rem] text-white">
            {zahl}
            <span className="sr-only"> ungelesen</span>
          </span>
        ) : null}
      </span>
      {tab.title}
    </Link>
  )
}
// ===== KI ENDE: Handy-Leiste mit Ring-Knopf (ganze Datei) =====
