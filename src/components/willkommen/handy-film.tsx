"use client"

// ===== KI START: Handy-Film der Begrüßung (ganze Datei) =====
// Schritt „So geht's“ als kleiner Film in einem Handy, zum Durchtippen wie Stories:
//  1. Tutor finden: die echte Tutoren-Übersicht, dann die Suche „Jakob“, ein Finger tippt auf seine Karte.
//  2. In Teams schreiben: eine kurze Unterhaltung, Nachricht für Nachricht.
//  3. Gemeinsam lernen: Du und Jakob trefft euch (die Figuren der App winken). Kein Bild aus der App: Den Termin
//     macht ihr euch in Teams aus, Buchungen gibt es in der App nicht.
// Oben laufen drei Balken mit (einer je Kapitel). Tippen rechts im Handy springt weiter, links zurück.
// Daneben stehen die drei Schritte als Liste: Der laufende ist hervorgehoben und zeigt seine Erklärung, ein Klick
// springt zu seinem Kapitel. Die Liste trägt den Inhalt (auch für Vorlese-Programme), das Handy ist nur Bild.
//
// Die zwei Bilder der App im ersten Kapitel sind echte Aufnahmen (public/willkommen/, Beispieldaten, alle Personen erfunden).
// Neu aufnehmen mit `node scripts/willkommen-film.mjs`, wenn sich diese Seiten deutlich ändern.
// „Weniger Bewegung“: Der Film läuft nicht von selbst, jedes Kapitel steht als fertiges Bild da.

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { BookOpen, Check, MessagesSquare, Search, type LucideIcon } from "lucide-react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { PersonAvatar } from "@/components/person-avatar"
import { hintergrundFarbe, type AvatarConfig } from "@/lib/avatar"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/** Unteradresse der Seite (auf GitHub Pages z. B. /nachhilfe-chs-villach), damit die Bilder überall gefunden werden */
const BASIS = process.env.NEXT_PUBLIC_BASIS ?? ""
const bild = (name: string) => `${BASIS}/willkommen/${name}.webp`

const kapitel: { titel: string; text: string; icon: LucideIcon; farbe: string; dauer: number }[] = [
  { titel: "Tutor finden", text: "Wer hilft in deinem Fach, und wann?", icon: Search, farbe: "bg-himmel text-[#1d5a8a]", dauer: 4.8 },
  { titel: "In Teams schreiben", text: "Ein Knopf öffnet den richtigen Chat.", icon: MessagesSquare, farbe: "bg-lila text-marke-tief", dauer: 4.6 },
  { titel: "Gemeinsam lernen", text: "In der Schule oder online, wie es euch passt.", icon: BookOpen, farbe: "bg-butter text-[#7a5a00]", dauer: 4 },
]

const gespraech = [
  { ich: true, text: "Hi Jakob! Hast du Zeit für Mathe? 🙂" },
  { ich: false, text: "Klar! Dienstag nach der 6. in der Bibliothek?" },
  { ich: true, text: "Perfekt, danke!" },
]

/** Wohin der Finger im ersten Kapitel tippt (Prozent von links und oben im Bild film-jakob): auf Jakobs Karte */
const TIPP = { x: 50, y: 73 }

export function HandyFilm({ reduce }: { reduce: boolean }) {
  const [nr, setNr] = useState(0)
  // Zählt jeden Wechsel mit: So beginnt ein Kapitel auch dann von vorn, wenn man es noch einmal antippt
  const [lauf, setLauf] = useState(0)
  const zeige = (ziel: number) => {
    setNr((ziel + kapitel.length) % kapitel.length)
    setLauf((n) => n + 1)
  }

  // Der Film läuft von selbst weiter und beginnt nach dem letzten Kapitel wieder vorn
  useEffect(() => {
    if (reduce) return
    const t = window.setTimeout(() => {
      setNr((n) => (n + 1) % kapitel.length)
      setLauf((n) => n + 1)
    }, kapitel[nr].dauer * 1000)
    return () => window.clearTimeout(t)
  }, [nr, lauf, reduce])

  return (
    <div className="flex w-full flex-1 items-center justify-center gap-3 sm:gap-4 lg:max-w-xl lg:gap-6">
      {/* Das Handy wiegt sich leicht in 3D (globals.css, „wiegen“) */}
      <div aria-hidden="true" className="relative w-40 shrink-0 rounded-[1.9rem] max-[379px]:w-32 bg-tinte p-[5px] motion-safe:animate-[wiegen_7s_ease-in-out_infinite] shadow-[0_22px_44px_rgb(29_90_138/0.28)] sm:w-56 lg:w-64 [@media(orientation:landscape)_and_(max-height:31rem)]:w-28">
        <div data-ohne-licht="" className="relative aspect-[390/844] overflow-hidden rounded-[1.6rem] bg-white">
          <AnimatePresence initial={false}>
            <motion.div
              key={`${nr}-${lauf}`}
              className="absolute inset-0"
              initial={reduce ? false : { opacity: 0, x: 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -26 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {nr === 0 ? <Suchen reduce={reduce} /> : nr === 1 ? <Chat reduce={reduce} /> : <Treffen reduce={reduce} />}
            </motion.div>
          </AnimatePresence>

          {/* Balken wie bei Stories: Der laufende füllt sich */}
          <div className="absolute inset-x-2 top-1.5 z-10 flex gap-1">
            {kapitel.map((k, i) => (
              <span key={k.titel} className="h-[3px] flex-1 overflow-hidden rounded-full bg-tinte/20">
                <motion.span
                  key={`${i}-${lauf}`}
                  className="block h-full origin-left rounded-full bg-tinte/80"
                  initial={{ scaleX: i < nr ? 1 : 0 }}
                  animate={{ scaleX: i <= nr ? 1 : 0 }}
                  transition={i === nr && !reduce ? { duration: k.dauer, ease: "linear" } : { duration: 0 }}
                />
              </span>
            ))}
          </div>

          {/* Tippen im Handy: links zurück, rechts weiter */}
          <div className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer" onClick={() => zeige(nr - 1)} />
          <div className="absolute inset-y-0 right-0 z-20 w-2/3 cursor-pointer" onClick={() => zeige(nr + 1)} />
        </div>
      </div>

      <ol className="grid min-w-0 flex-1 grid-cols-1 gap-2">
        {kapitel.map((k, i) => (
          <li key={k.titel}>
            <button
              type="button"
              onClick={() => zeige(i)}
              aria-current={nr === i ? "step" : undefined}
              className={cn(
                "flex w-full items-start gap-2 rounded-[16px] p-2 text-left sm:gap-2.5 sm:p-2.5 outline-none transition-[background-color,box-shadow] duration-200 focus-visible:ring-3 focus-visible:ring-marke/60",
                nr === i ? "bg-white shadow-[0_10px_24px_rgb(29_90_138/0.14)] ring-1 ring-tinte/5" : "bg-white/45 hover:bg-white/70"
              )}
            >
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[12px]", k.farbe)}>
                <k.icon className="size-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                {/* Die Nummer bleibt beim ersten Wort (geschütztes Leerzeichen), sonst stünde sie am Handy allein in einer Zeile */}
                <span className="block font-heading text-[0.94rem] leading-tight font-extrabold sm:text-[1.02rem]">
                  {i + 1}.{"\u00a0"}
                  {k.titel}
                </span>
                {/* Die Erklärung klappt beim laufenden Schritt auf (sie steht immer im Dokument) */}
                <span className={cn("grid text-xs text-tinte/80 transition-[grid-template-rows,opacity] duration-300", nr === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <span className="overflow-hidden pt-0.5">{k.text}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Ein Tipp mit dem Finger: ein Kreis, der kurz drückt und wieder verschwindet */
function Finger({ verzug }: { verzug: number }) {
  return (
    <motion.span
      className="pointer-events-none absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-tinte/25 ring-2 ring-white/85"
      style={{ left: `${TIPP.x}%`, top: `${TIPP.y}%` }}
      initial={{ opacity: 0, scale: 1.6 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [1.6, 1, 0.78, 1.7] }}
      transition={{ duration: 0.95, delay: verzug, times: [0, 0.3, 0.55, 1] }}
    />
  )
}

function Suchen({ reduce }: { reduce: boolean }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- fertige kleine Bilder aus public/, keine Umrechnung nötig */}
      <img src={bild("film-tutoren")} alt="" className="absolute inset-0 size-full object-cover" />
      {/* Die Suche „Jakob“: Das zweite Bild blendet darüber */}
      <motion.img
        src={bild("film-jakob")}
        alt=""
        className="absolute inset-0 size-full object-cover"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: reduce ? 0 : 1.6 }}
      />
      {reduce ? null : <Finger verzug={3.5} />}
    </>
  )
}

function Chat({ reduce }: { reduce: boolean }) {
  return (
    <div className="flex size-full flex-col bg-[#f3f2f7]">
      <div className="flex items-center gap-1.5 bg-[#464eb8] px-2 pt-5 pb-1.5 text-white">
        <PersonAvatar id="jakob-wieser" size="xs" />
        <span className="text-[0.6rem] font-bold lg:text-xs">Jakob Wieser</span>
      </div>
      <div className="grid flex-1 grid-cols-1 content-start gap-1.5 p-2">
        {/* Die Nachrichten erscheinen nacheinander (bei weniger Bewegung stehen sofort alle da) */}
        {gespraech.map((n, i) => (
          <motion.p
            key={n.text}
            initial={reduce ? false : { opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 26, delay: reduce ? 0 : 0.5 + i * 1.1 }}
            className={cn("w-fit max-w-[88%] rounded-[10px] px-2 py-1 text-[0.55rem] leading-snug font-semibold lg:text-[0.7rem]", n.ich ? "justify-self-end rounded-br-[3px] bg-[#464eb8] text-white" : "rounded-bl-[3px] bg-white")}
          >
            {n.text}
          </motion.p>
        ))}
      </div>
    </div>
  )
}

/**
 * Kapitel 3: Die zwei treffen sich. Bewusst kein Bild aus der App: Den Termin macht ihr euch in Teams aus, und
 * gelernt wird in der Schule oder online. Die Figuren sind die der App (du und Jakob, beide erfunden).
 */
function Treffen({ reduce }: { reduce: boolean }) {
  const ich = useAvatar("lena-moser")
  const jakob = useAvatar("jakob-wieser")
  const figur = (config: AvatarConfig, seite: number, verzug: number) => (
    <motion.span
      className="block w-[46%] overflow-hidden rounded-[22%] shadow-[0_6px_14px_rgb(122_90_0/0.18)]"
      style={{ background: hintergrundFarbe[config.hintergrund] }}
      initial={reduce ? false : { x: seite * 60, opacity: 0, rotate: seite * 8 }}
      animate={{ x: 0, opacity: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 20, delay: reduce ? 0 : verzug }}
    >
      <AvatarFigure config={{ ...config, gesicht: "lachend" }} crop="buste" lebendig winken className="size-full" />
    </motion.span>
  )
  return (
    <div className="flex size-full flex-col items-center justify-center gap-[7%] bg-butter px-[7%] pt-[10%]">
      <div className="flex w-full items-end justify-between">
        {figur(ich, -1, 0.35)}
        {figur(jakob, 1, 0.55)}
      </div>
      <motion.span
        className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[0.55rem] font-extrabold text-[#7a5a00] shadow-[0_3px_8px_rgb(122_90_0/0.16)] lg:text-xs"
        initial={reduce ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 18, delay: reduce ? 0 : 1.2 }}
      >
        <BookOpen className="size-3 lg:size-3.5" />
        Dienstag, Bibliothek
      </motion.span>
      <motion.span
        className="flex size-9 items-center justify-center rounded-full bg-[#17804d] text-white shadow-[0_6px_14px_rgb(23_128_77/0.4)] ring-4 ring-white lg:size-11"
        initial={reduce ? false : { scale: 0, rotate: -40 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 14, delay: reduce ? 0 : 1.8 }}
      >
        <Check className="size-5" strokeWidth={3.2} />
      </motion.span>
    </div>
  )
}
// ===== KI ENDE: Handy-Film der Begrüßung (ganze Datei) =====
