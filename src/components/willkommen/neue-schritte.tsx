"use client"

// ===== KI START: Schritte 2 bis 4 der Begrüßung (ganze Datei) =====
// 2. So geht's: ein kleiner Film in einem Handy, zum Durchtippen wie Stories (willkommen/handy-film.tsx):
//    Tutor finden, in Teams schreiben, gemeinsam lernen. Daneben stehen die drei Schritte als Liste.
// 3. Selbst helfen: ein Blatt Papier, auf dem sich ein Fach ankreuzt und die Unterschrift von selbst schreibt.
//    Dann schwebt der Stempel der Schülervertretung darüber: Ein Tipp aufs Blatt drückt ihn drauf (das Blatt zuckt,
//    Farbe spritzt). Wer nicht tippt, sieht ihn nach ein paar Sekunden von selbst stempeln. Erklärt Tutor werden
//    in einem Bild; noch ein Tipp spielt es wieder ab. Den Hut daneben kann man hochwerfen.
// 4. Als App: Die Seite auf den Startbildschirm legen, mit der Anleitung für genau dieses Gerät. Freiwillig:
//    „Weiter“ überspringt es einfach. Dazu die App-Kiste (willkommen/app-kiste.tsx): Symbole zum Werfen.
// „Weniger Bewegung“: Alles steht sofort da, nichts läuft von selbst, schreibt, stempelt oder neigt sich.

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useAnimationControls, type Variants } from "motion/react"
import { GraduationCap, Smartphone } from "lucide-react"

import { InstallAnleitung } from "@/components/installieren/anleitung"
import { AppKiste } from "@/components/willkommen/app-kiste"
import { HandyFilm } from "@/components/willkommen/handy-film"
import { Neigbar, spalten, Titel } from "@/components/willkommen/teile"
import { cn } from "@/lib/utils"

const FEDER = { type: "spring", stiffness: 260, damping: 22 } as const

// ---------------------------------------------------------------------------
// 2. So geht's
// ---------------------------------------------------------------------------

export function SoGehts({ schritt, reduce, fokus }: { schritt: number; reduce: boolean; fokus: boolean }) {
  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0")}>
      {/* Am quer gehaltenen Handy bleibt der Text schmal, damit der Film daneben Platz hat */}
      <div className="lg:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xs [@media(orientation:landscape)_and_(max-height:31rem)]:shrink-0">
        <Titel schritt={schritt} fokus={fokus}>
          Drei Schritte zur <span className="markiert text-[#1d5a8a]">Nachhilfe</span>.
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">Kein Formular, keine Wartezeit: Du suchst dir jemanden aus und schreibst die Person einfach in Teams an. Kostet nichts.</p>
      </div>

      <HandyFilm reduce={reduce} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. Selbst helfen (Tutor werden)
// ---------------------------------------------------------------------------

export function SelbstHelfen({ schritt, reduce, fokus, abStufe, name }: { schritt: number; reduce: boolean; fokus: boolean; abStufe: number; name: string }) {
  // Nach dem Stempeln spielt ein Tipp das Bild noch einmal ab (ankreuzen, unterschreiben, stempeln)
  const [lauf, setLauf] = useState(0)
  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0")}>
      <div className="lg:max-w-sm">
        <Titel schritt={schritt} fokus={fokus}>
          Gut in einem Fach? <span className="markiert text-[#935600]">Hilf mit!</span>
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Ab der <b>{abStufe}. Klasse</b> kannst du selbst Tutorin oder Tutor werden. Deine Lehrperson bestätigt mit einer Unterschrift, dass du das Fach kannst. Dann gibt dich die
          Schülervertretung frei.
        </p>
        <ol className="mt-4 grid grid-cols-1 gap-1.5 text-small font-semibold text-tinte/85">
          {["Fächer wählen (wird automatisch gespeichert)", "Lehrperson unterschreibt, in der App oder auf Papier", "Senden, die SV gibt dich frei"].map((t, i) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[8px] bg-white font-heading text-xs font-extrabold text-[#935600]">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </div>

      <Blatt key={lauf} reduce={reduce} name={name} onNochmal={() => setLauf((n) => n + 1)} />
    </div>
  )
}

type StempelPhase = "schreibt" | "bereit" | "drueckt" | "fertig"

// Das Stempel-Werkzeug: erst unsichtbar, dann schwebt es über dem Blatt, drückt kurz (staucht sich) und hebt ab
const werkzeug: Variants = {
  schreibt: { opacity: 0, y: -56, rotate: -14, scaleY: 1 },
  bereit: { opacity: 1, y: [-38, -47, -38], rotate: -14, scaleY: 1, transition: { opacity: { duration: 0.3 }, y: { duration: 1.3, repeat: Infinity, ease: "easeInOut" } } },
  drueckt: { opacity: 1, y: 0, rotate: -12, scaleY: 0.82, transition: { duration: 0.15, ease: "easeIn" } },
  fertig: { opacity: 0, y: -54, rotate: -6, scaleY: 1, transition: { duration: 0.4, delay: 0.14, opacity: { duration: 0.25, delay: 0.32 } } },
}

/**
 * Das Blatt der Lehrperson als Bild: ankreuzen, unterschreiben, dann der Stempel der Schülervertretung.
 * Den Stempel drückt man selbst (Tipp aufs Blatt), sonst kommt er nach ein paar Sekunden von allein.
 * Für jeden Durchlauf neu aufgebaut (`key` beim Aufrufer), darum beginnt alles wieder vorn.
 */
function Blatt({ reduce, name, onNochmal }: { reduce: boolean; name: string; onNochmal: () => void }) {
  const zeichnen = (verzug: number, dauer = 0.5) => (reduce ? {} : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: dauer, delay: verzug, ease: "easeOut" as const } })
  const [phase, setPhase] = useState<StempelPhase>("schreibt")
  // Bei „Weniger Bewegung“ ist das Blatt von Anfang an gestempelt
  const gestempelt = reduce || phase === "fertig"
  const wurf = useAnimationControls()

  useEffect(() => {
    if (reduce) return
    const bereit = window.setTimeout(() => setPhase((p) => (p === "schreibt" ? "bereit" : p)), 2900)
    const vonSelbst = window.setTimeout(() => setPhase((p) => (p === "bereit" ? "drueckt" : p)), 7200)
    return () => {
      window.clearTimeout(bereit)
      window.clearTimeout(vonSelbst)
    }
  }, [reduce])
  useEffect(() => {
    if (phase !== "drueckt") return
    const t = window.setTimeout(() => setPhase("fertig"), 170)
    return () => window.clearTimeout(t)
  }, [phase])

  function tippen() {
    if (reduce) return
    if (phase === "bereit") setPhase("drueckt")
    else if (phase === "fertig") onNochmal()
  }
  /** Der Hut fliegt hoch, dreht sich einmal und landet wieder (mit einem kleinen Hüpfer) */
  function hutWerfen(e: React.MouseEvent) {
    e.stopPropagation()
    if (reduce) return
    void wurf.start({ y: [0, -170, 0, -24, 0], rotate: [0, -200, -360, -368, -360], transition: { duration: 1.2, times: [0, 0.36, 0.72, 0.86, 1], ease: ["easeOut", "easeIn", "easeOut", "easeIn"] } })
  }

  return (
    <div onClick={tippen} className={cn("relative grid w-full flex-1 place-items-center py-2 lg:max-w-md", !reduce && "cursor-pointer")} aria-hidden="true">
      <motion.div initial={reduce ? false : { opacity: 0, y: 30, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: -3 }} transition={{ ...FEDER, delay: reduce ? 0 : 0.15 }} className="relative">
        {/* Der Stempel trifft das Blatt: Es zuckt kurz */}
        <motion.div animate={phase === "fertig" && !reduce ? { x: [0, -4, 3, -2, 0], rotate: [0, -0.9, 0.6, 0] } : undefined} transition={{ duration: 0.32, ease: "easeOut" }}>
          <Neigbar reduce={reduce} staerke={7} className="w-[min(17rem,70vw)] rounded-[10px] bg-white p-5 shadow-[0_22px_44px_rgb(147_86_0/0.2)] ring-1 ring-tinte/8">
            {/* Farbband der Schule */}
            <span className="absolute inset-x-0 top-0 flex h-1.5 overflow-hidden rounded-t-[10px]">
              <span className="flex-1 bg-[#008c9d]" />
              <span className="flex-1 bg-[#e74131]" />
              <span className="flex-1 bg-[#f59d15]" />
              <span className="flex-1 bg-[#32435d]" />
            </span>
            <p className="text-[0.65rem] font-bold tracking-wide text-tinte/70 uppercase">Nachhilfe CHS Villach</p>
            <p className="mt-1 font-heading text-[1.05rem] leading-tight font-extrabold">Bestätigung der Lehrperson</p>
            <p className="mt-2 text-xs text-tinte/80">{name}</p>

            <div className="mt-3 grid grid-cols-1 gap-2">
              {["Mathematik", "Rechnungswesen"].map((fach, i) => (
                <div key={fach} className="flex items-center gap-2.5 text-small font-semibold">
                  <svg viewBox="0 0 20 20" className="size-5 shrink-0">
                    <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="none" stroke="#22303f" strokeWidth="1.8" />
                    <motion.path d="M5 10.5l3.4 3.6L15 6.5" fill="none" stroke="#008c9d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" {...zeichnen(0.9 + i * 0.35, 0.3)} />
                  </svg>
                  {fach}
                </div>
              ))}
            </div>

            <div className="mt-5">
              <svg viewBox="0 0 220 44" className="w-full">
                <motion.path
                  d="M8 32c12-22 22-26 25-10s9 16 20-4 18-16 21 2 11 13 24-6 24-9 32 8 22 5 44-6 30-6 38 2"
                  fill="none"
                  stroke="#1d3f8f"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  {...zeichnen(1.7, 1.1)}
                />
                <line x1="4" y1="40" x2="216" y2="40" stroke="#22303f" strokeWidth="1.2" />
              </svg>
              <p className="text-[0.65rem] text-tinte/70">Unterschrift der Lehrperson</p>
            </div>

            {gestempelt ? (
              <>
                {/* Ein Ring läuft vom Stempel weg, wie Farbe, die beim Aufdrücken spritzt */}
                {reduce ? null : (
                  <motion.span
                    initial={{ opacity: 0.45, scale: 0.5 }}
                    animate={{ opacity: 0, scale: 1.8 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="pointer-events-none absolute right-8 bottom-9 size-20 rounded-full border-2 border-[#17804d]"
                  />
                )}
                {/* Stempel der Schülervertretung */}
                <motion.span
                  initial={reduce ? false : { opacity: 0.4, scale: 1.3, rotate: -12 }}
                  animate={{ opacity: 1, scale: 1, rotate: -12 }}
                  transition={{ type: "spring", stiffness: 600, damping: 20 }}
                  className="absolute right-3 bottom-14 rounded-[8px] border-[3px] border-[#17804d] px-2.5 py-1 font-heading text-small font-extrabold tracking-wide text-[#17804d] uppercase"
                >
                  Freigegeben · SV
                </motion.span>
              </>
            ) : null}
          </Neigbar>
        </motion.div>

        {/* Das Stempel-Werkzeug (Griff aus Holz, unten die Platte mit der Farbe) */}
        {reduce ? null : (
          <motion.div className="pointer-events-none absolute right-12 bottom-[3.9rem] origin-bottom" initial="schreibt" animate={phase} variants={werkzeug}>
            <svg viewBox="0 0 64 58" className="h-[3.3rem] w-[3.6rem] drop-shadow-[0_10px_8px_rgb(0_0_0/0.22)]">
              <ellipse cx="32" cy="12" rx="13" ry="11" fill="#c9834a" />
              <ellipse cx="28" cy="8" rx="5" ry="3.4" fill="#e6b184" opacity="0.85" />
              <path d="M26 20h12l3 18H23z" fill="#a8652f" />
              <rect x="8" y="38" width="48" height="12" rx="4" fill="#3d4a5c" />
              <rect x="10" y="50" width="44" height="6" rx="2" fill="#17804d" />
            </svg>
          </motion.div>
        )}
      </motion.div>

      {/* Hut: antippen wirft ihn hoch */}
      <motion.span initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...FEDER, delay: reduce ? 0 : 0.5 }} className="absolute top-0 right-2 lg:right-6">
        <motion.span
          animate={wurf}
          onClick={hutWerfen}
          whileHover={{ scale: 1.08 }}
          className="flex size-14 items-center justify-center rounded-[18px] bg-[#f59d15] text-tinte shadow-[0_5px_0_rgb(147_86_0/0.45)]"
        >
          <GraduationCap className="size-7" />
        </motion.span>
      </motion.span>

      <AnimatePresence>
        {phase === "bereit" ? (
          <motion.p
            key="tipp"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-x-0 -bottom-1 text-center text-xs font-bold text-[#7a4700]"
          >
            Tipp aufs Blatt: Stempel drauf!
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4. Als App installieren (freiwillig)
// ---------------------------------------------------------------------------

export function AlsApp({ schritt, fokus }: { schritt: number; fokus: boolean }) {
  return (
    // Am Handy untereinander: Text, die App-Kiste zum Spielen, dann die Anleitung.
    // Am Computer steht die Kiste links unter dem Text, die Anleitung rechts daneben über beide Zeilen.
    <div className={cn(spalten, "gap-6 pt-4 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,32rem)] lg:justify-center lg:gap-x-14 lg:gap-y-5 lg:pt-0")}>
      <div className="lg:max-w-sm lg:self-end">
        <Titel schritt={schritt} fokus={fokus}>
          Wie eine <span className="markiert text-[#3b3aa6]">echte App</span>.
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Du kannst die Seite auf deinen Startbildschirm legen, ganz ohne App Store. Dann öffnest du sie mit einem Tipp. <b>Musst du aber nicht:</b> Mit „Weiter“ geht es einfach weiter.
        </p>
        <p className="mt-3 flex items-center gap-2 text-small font-semibold text-tinte/80">
          <Smartphone className="size-4 shrink-0" aria-hidden="true" />
          Später findest du die Anleitung im Menü oben rechts.
        </p>
      </div>
      <div className="w-full rounded-[24px] bg-white/85 p-4 shadow-[0_18px_40px_rgb(59_58_166/0.12)] ring-1 ring-tinte/5 sm:p-5 order-3 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-lg">
        <InstallAnleitung kompakt />
      </div>
      <AppKiste className="order-2 lg:order-none lg:col-start-1 lg:row-start-2 lg:self-start [@media(orientation:landscape)_and_(max-height:31rem)]:hidden" />
    </div>
  )
}

// ===== KI ENDE: Schritte 2 bis 4 der Begrüßung (ganze Datei) =====
