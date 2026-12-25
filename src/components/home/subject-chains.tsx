"use client"

// ===== KI START: Fächer als 3D-Schlüsselanhänger (ganze Datei) =====
// Fach-Anhänger hängen wie an einem Schlüsselbund: Stange → Kette → Ring → dicker Anhänger.
//  - Darüberfahren: Stoß in Richtung der Maus. Der Anhänger pendelt in 3D gedämpft aus:
//      seitlich (rotateZ), nach vorne und hinten (rotateX) und verdreht sich an der Kette (rotateY).
//    Jede Achse hat ihre eigene Feder; die Verdrehung ist weicher und schwingt länger nach.
//  - Der Anhänger hat Dicke (gestapelte Rückseiten), ein Glanzlicht wandert mit der Drehung mit.
//  - Die Nachbarn wackeln über die Stange leicht mit.
//  - Ein neuer Stoß unterbricht das Pendeln und nimmt die aktuelle Geschwindigkeit mit.
//  - Klick oder Tippen: Suche mit diesem Fach als Filter.
//  - „Weniger Bewegung“: kein Pendeln.
//  - Die Klickfläche pendelt NICHT mit: Über jedem Anhänger liegt eine unsichtbare, feste Fläche (die Ruhelage).
//    So trifft man das Fach immer, auch wenn der Anhänger gerade wegschwingt, mit Maus und mit dem Finger.
//  - Die Leiste ist nur einmal eingebaut. Ist der Platz zu schmal für alle Anhänger nebeneinander (Handy,
//    aber auch Tablet oder kleiner Laptop neben dem Menü), wird sie per CSS kleiner (kürzere Ketten, schmalere
//    Anhänger) und zeigt nur so viele Fächer, wie nebeneinander passen: am Handy drei. Nichts muss seitlich
//    gewischt werden; alle weiteren Fächer stehen hinter dem Link darunter. Gemessen wird der Kasten selbst
//    (Container-Abfrage), nicht das Fenster.

import { useCallback, useEffect, useId, useRef } from "react"
import Link from "next/link"
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"
import { BookOpen } from "lucide-react"

import { fachBild } from "@/components/fach-zeichen"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { fachFarbe, type FachFarbe } from "@/lib/data-design"
import { cn } from "@/lib/utils"

export type ChainSubject = { fach: string; tutoren: number }

/** „5 Tutoren“, und am Anfang, solange es für ein Fach keinen gibt, lieber „noch niemand“ als „0 Tutoren“ */
const tutorenText = (n: number) => (n === 0 ? "noch niemand" : n === 1 ? "1 Tutor" : `${n} Tutoren`)

/** Vorderseite (hell → kräftig) und Kante (dunkler) je Pastellfarbe */
const tagFarben: Record<FachFarbe, { vorne: string; kante: string; text: string }> = {
  himmel: { vorne: "linear-gradient(150deg,#e4f1ff 0%,#bcdcff 55%,#9cc8fb 100%)", kante: "#7fb1ec", text: "#173f6b" },
  rosa: { vorne: "linear-gradient(150deg,#ffe8ee 0%,#ffc8d6 55%,#f9a9be 100%)", kante: "#e88aa3", text: "#6e1f37" },
  minze: { vorne: "linear-gradient(150deg,#e3f8ee 0%,#bdeccf 55%,#97dcb8 100%)", kante: "#73c49d", text: "#124f35" },
  pfirsich: { vorne: "linear-gradient(150deg,#ffeee4 0%,#ffd2b9 55%,#ffb894 100%)", kante: "#f0976d", text: "#6b2d10" },
  butter: { vorne: "linear-gradient(150deg,#fff8d9 0%,#ffeba0 55%,#fbd96c 100%)", kante: "#e5bc3f", text: "#5c4300" },
  lila: { vorne: "linear-gradient(150deg,#f0ecff 0%,#d9d0ff 55%,#c0b2fb 100%)", kante: "#a493ef", text: "#352583" },
}

/** Kettenlängen in px, leicht versetzt, damit es lebendig aussieht */
const LAENGEN = [40, 70, 52, 82, 46, 62]
const LAENGEN_HANDY = [22, 40, 28, 46, 26, 36]

const STEIFIGKEIT = 60
// Höchster Stoß je Achse in Grad pro Sekunde (sonst schlägt der Anhänger über die Stange)
const MAX = { z: 170, x: 120, y: 150 }
const DICKE = 6 // Anzahl der Rückseiten-Schichten (je 1,5 px)

type Stoss = { z: number; x: number; y: number }

/**
 * Ab dieser Breite des Kastens passen alle sechs großen Anhänger nebeneinander (6 × 128 px + Abstände).
 * Derselbe Wert steht als `51rem` in den Klassen (`@[51rem]:` groß, `@max-[51rem]:` klein).
 */
const GROSS_AB_PX = 816

export function SubjectChains({ subjects }: { subjects: ChainSubject[] }) {
  // Auf Server und Browser beim ersten Zeichnen gleich (anders als useReducedMotion von Motion)
  const reduce = useWenigerBewegung()
  const kasten = useRef<HTMLDivElement>(null)
  const tempo = useRef({ x: 0, y: 0, t: 0, vx: 0, vy: 0 })
  const pendel = useRef<((s: Stoss) => void)[]>([])
  const anmelden = useCallback((index: number, fn: (s: Stoss) => void) => {
    pendel.current[index] = fn
  }, [])
  /** Ist gerade die kleine Darstellung zu sehen? (nur in Effekten und Handlern aufrufen) */
  const istKlein = useCallback(() => (kasten.current?.clientWidth ?? GROSS_AB_PX) < GROSS_AB_PX, [])

  // Mausgeschwindigkeit über dem Band messen (px pro ms)
  function onPointerMove(event: React.PointerEvent) {
    const now = event.timeStamp
    const last = tempo.current
    const dt = now - last.t
    if (dt > 0 && dt < 120) {
      last.vx = last.vx * 0.5 + ((event.clientX - last.x) / dt) * 0.5
      last.vy = last.vy * 0.5 + ((event.clientY - last.y) / dt) * 0.5
    }
    last.x = event.clientX
    last.y = event.clientY
    last.t = now
  }

  function stoss(index: number, s: Stoss) {
    pendel.current[index]?.(s)
    // Die Stange gibt den Stoß abgeschwächt an die Nachbarn weiter
    window.setTimeout(() => {
      const leise = { z: s.z * 0.2, x: s.x * 0.25, y: s.y * 0.15 }
      pendel.current[index - 1]?.(leise)
      pendel.current[index + 1]?.(leise)
    }, 70)
  }

  const klemme = (v: number, max: number) => Math.max(-max, Math.min(max, v))

  return (
    <div ref={kasten} onPointerMove={onPointerMove} className="@container relative">
      {/* Stange */}
      <div
        aria-hidden="true"
        className="relative mx-2 h-3.5 rounded-full bg-linear-to-b from-[#e6e1f0] via-[#bdb6d0] to-[#9d95b5] shadow-[0_4px_0_rgb(34_48_63/0.14)] dark:from-[#5a5785] dark:to-[#38365e]"
      >
        <span className="absolute inset-x-3 top-[3px] h-[3px] rounded-full bg-white/60" />
      </div>

      {/* Es stehen immer nur so viele Anhänger da, wie nebeneinander passen (3, 4, 5 oder alle 6): kein Wischen */}
      <ul className="-mt-1.5 flex justify-around gap-2 pb-6 [perspective:700px]">
        {subjects.map((s, i) => (
          <li key={s.fach} className={cn("shrink-0 [transform-style:preserve-3d]", i === 3 && "@max-[30rem]:hidden", i === 4 && "@max-[38rem]:hidden", i >= 5 && "@max-[51rem]:hidden")}>
            <Anhaenger
              subject={s}
              laenge={LAENGEN[i % LAENGEN.length]}
              laengeHandy={LAENGEN_HANDY[i % LAENGEN_HANDY.length]}
              index={i}
              reduce={reduce}
              istKlein={istKlein}
              anmelden={anmelden}
              onStoss={(event, rect) => {
                const mitte = rect.left + rect.width / 2
                const seite = event.clientX < mitte ? -1 : 1 // wo getroffen
                let vx = -tempo.current.vx * 90
                if (Math.abs(vx) < 80) vx = seite * 100
                stoss(i, {
                  z: klemme(vx, MAX.z),
                  // nach hinten gedrückt, je schneller die Maus, desto mehr
                  x: klemme(-(70 + Math.abs(tempo.current.vy) * 80 + Math.abs(tempo.current.vx) * 25), MAX.x),
                  // Verdrehung: Treffer am Rand dreht stärker
                  y: klemme(seite * (90 + Math.abs(tempo.current.vx) * 60), MAX.y),
                })
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Anhaenger({
  subject,
  laenge,
  laengeHandy,
  index,
  reduce,
  istKlein,
  anmelden,
  onStoss,
}: {
  subject: ChainSubject
  /** Kettenlänge in der großen und in der kleinen Darstellung */
  laenge: number
  laengeHandy: number
  index: number
  reduce: boolean
  istKlein: () => boolean
  anmelden: (index: number, fn: (s: Stoss) => void) => void
  onStoss: (event: React.PointerEvent, rect: DOMRect) => void
}) {
  const rz = useMotionValue(0)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const ref = useRef<HTMLDivElement>(null)
  const Icon = fachBild[subject.fach] ?? BookOpen
  const farbe = tagFarben[fachFarbe(subject.fach)]

  // Glanzlicht wandert mit der Drehung
  const glanz = useTransform(ry, [-50, 50], ["0% 0%", "100% 0%"])
  const glanzStaerke = useTransform([ry, rx], ([y, x]: number[]) => 0.35 + Math.min(Math.abs(y) + Math.abs(x), 50) / 90)

  useEffect(() => {
    // Längere Kette = langsameres Pendel (wie beim echten Pendel). Welche Kette gerade zu sehen ist,
    // weiß nur der Browser, deshalb wird das hier (und nicht beim Zeichnen) nachgesehen.
    const sichtbar = istKlein() ? laengeHandy : laenge
    const steif = STEIFIGKEIT * (60 / (sichtbar + 70)) * 2.2
    const feder = (mv: MotionValue<number>, v: number, stiffness: number, damping: number) =>
      animate(mv, 0, {
        type: "spring",
        velocity: Math.max(-220, Math.min(220, mv.getVelocity() + v)),
        stiffness,
        damping,
        mass: 1,
        // Unter einem Zwölftel Grad sieht man kein Pendeln mehr: Dann hängt der Anhänger still, und die Seite rechnet nicht weiter
        restDelta: 0.08,
        restSpeed: 0.5,
      })
    const schwing = (s: Stoss) => {
      if (reduce) return
      feder(rz, s.z, steif, 2.4)
      feder(rx, s.x, steif * 1.2, 2.8)
      feder(ry, s.y, steif * 0.55, 1.5)
    }
    anmelden(index, schwing)
    // Beim Laden: kurz einschwingen, als wäre der Schlüsselbund gerade aufgehängt worden
    if (!reduce) {
      rz.set(index % 2 ? -6 : 5)
      rx.set(12)
      ry.set(index % 2 ? 20 : -16)
      schwing({ z: 0, x: 0, y: 0 })
    } else {
      // „Weniger Bewegung“ steht erst nach dem ersten Zeichnen fest: Da hat das Einschwingen schon begonnen und bliebe sonst schief stehen
      for (const mv of [rz, rx, ry]) mv.set(0)
    }
    return () => {
      rz.stop()
      rx.stop()
      ry.stop()
    }
  }, [reduce, rz, rx, ry, laenge, laengeHandy, index, anmelden, istKlein])

  return (
    <div className="group relative [transform-style:preserve-3d]">
      {/* Feste Klickfläche in der Ruhelage: Sie schwingt nicht mit, deshalb trifft man das Fach immer */}
      <Link
        href={`/tutoren?fach=${encodeURIComponent(subject.fach)}`}
        data-statistik={`fach:${subject.fach}`}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse" && ref.current) onStoss(e, ref.current.getBoundingClientRect())
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" && ref.current) onStoss(e, ref.current.getBoundingClientRect())
        }}
        // Bewusst ohne eigene Tiefe (translateZ): Die Perspektive der Leiste schöbe die Fläche am Rand sonst neben den
        // Anhänger. Der Anhänger selbst fängt keine Klicks ab (pointer-events-none). Den Tastatur-Fokus zeigt er direkt an.
        className="absolute -inset-x-1 inset-y-0 z-10 rounded-[18px] outline-none"
      >
        <span className="sr-only">
          {subject.fach}: {subject.tutoren ? `${tutorenText(subject.tutoren)} ansehen` : tutorenText(0)}
        </span>
      </Link>
    <motion.div
      aria-hidden="true"
      className="pointer-events-none flex flex-col items-center [transform-style:preserve-3d]"
      style={{ rotateZ: rz, rotateX: rx, rotateY: ry, originX: 0.5, originY: 0 }}
    >
      <Kette laenge={laengeHandy} className="@[51rem]:hidden" />
      <Kette laenge={laenge} className="@max-[51rem]:hidden" />
      <Ring />
      <div className="relative -mt-2 transition-transform [transform-style:preserve-3d] group-active:scale-95">
        {/* Dicke: gestapelte, dunklere Rückseiten */}
        {Array.from({ length: DICKE }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute inset-0 rounded-[18px]"
            style={{
              background: farbe.kante,
              transform: `translateZ(${-(i + 1) * 1.5}px)`,
              boxShadow: i === DICKE - 1 ? "0 14px 22px rgb(34 48 63 / 0.22)" : undefined,
            }}
          />
        ))}
        <div
          ref={ref}
          className={cn(
            "relative flex flex-col items-center gap-1.5 overflow-hidden rounded-[18px] text-center",
            "shadow-[inset_0_2px_0_rgb(255_255_255/0.7),inset_0_-3px_0_rgb(34_48_63/0.08)]",
            // Beim Zeigen reicht das Schwingen. Ein Rahmen steht nur bei der Tastatur da, eng um den Anhänger.
            "transition-[box-shadow,filter] group-hover:brightness-[1.04] group-has-[a:focus-visible]:shadow-[inset_0_2px_0_rgb(255_255_255/0.7),0_0_0_2px_var(--ds-karte),0_0_0_5px_var(--ring)]",
            "w-[min(104px,29cqw)] px-1 pt-6 pb-3 @[51rem]:w-[128px] @[51rem]:px-1.5 @[51rem]:pt-7 @[51rem]:pb-4"
          )}
          style={{ background: farbe.vorne, color: farbe.text }}
        >
          {/* Loch für den Ring */}
          <span
            aria-hidden="true"
            className="absolute top-2 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-papier shadow-[inset_0_2px_3px_rgb(34_48_63/0.45),0_1px_0_rgb(255_255_255/0.8)]"
          />
          {/* Glanzlicht, wandert beim Drehen */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_35%,rgb(255_255_255/0.85)_50%,transparent_65%)] bg-[length:300%_100%] mix-blend-soft-light"
            style={{ backgroundPosition: glanz, opacity: glanzStaerke }}
          />
          <span
            aria-hidden="true"
            className="relative flex size-9 items-center justify-center rounded-full bg-white/75 shadow-[inset_0_-2px_0_rgb(34_48_63/0.1),0_2px_0_rgb(255_255_255/0.5)] @[51rem]:size-11"
          >
            <Icon className="size-5 @[51rem]:size-6" />
          </span>
          <span className="relative max-w-full font-heading text-[min(0.76rem,4.3cqw)] leading-tight font-extrabold tracking-tight whitespace-nowrap @[51rem]:text-[1.05rem] @[51rem]:tracking-normal">{subject.fach}</span>
          <span className="relative text-xs font-bold whitespace-nowrap opacity-80">{tutorenText(subject.tutoren)}</span>
        </div>
      </div>
    </motion.div>
    </div>
  )
}

/** Kette aus abwechselnd liegenden und stehenden Gliedern (Metall mit Glanz) */
function Kette({ laenge, className }: { laenge: number; className?: string }) {
  const id = `kette-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const glieder = Math.max(3, Math.round(laenge / 8))
  const schritt = laenge / glieder
  return (
    <svg width={14} height={laenge} viewBox={`0 0 14 ${laenge}`} aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#8d86a8" />
          <stop offset="0.45" stopColor="#e9e6f2" />
          <stop offset="1" stopColor="#7d7697" />
        </linearGradient>
      </defs>
      {Array.from({ length: glieder }, (_, i) => {
        const y = i * schritt + schritt / 2
        return i % 2 ? (
          <rect key={i} x={5.8} y={y - schritt * 0.62} width={2.4} height={schritt * 1.24} rx={1.2} fill={`url(#${id})`} />
        ) : (
          <ellipse key={i} cx={7} cy={y} rx={3.6} ry={schritt * 0.62} fill="none" stroke={`url(#${id})`} strokeWidth={2.2} />
        )
      })}
    </svg>
  )
}

/** Schlüsselring, an dem der Anhänger hängt */
function Ring() {
  const id = `ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  return (
    <svg width={26} height={24} viewBox="0 0 26 24" aria-hidden="true" className="-mt-1">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f2fa" />
          <stop offset="0.5" stopColor="#a39cbd" />
          <stop offset="1" stopColor="#6f6890" />
        </linearGradient>
      </defs>
      <ellipse cx={13} cy={12} rx={9.5} ry={9} fill="none" stroke={`url(#${id})`} strokeWidth={3} />
      <ellipse cx={13.6} cy={12.4} rx={9.5} ry={9} fill="none" stroke="#6f6890" strokeOpacity={0.35} strokeWidth={1} />
    </svg>
  )
}
// ===== KI ENDE: Fächer als 3D-Schlüsselanhänger (ganze Datei) =====
