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
//  - Die Leiste ist nur einmal eingebaut. Ist der Platz zu schmal für alle Anhänger nebeneinander (Handy,
//    aber auch Tablet oder kleiner Laptop neben dem Menü), wird sie per CSS kleiner: kürzere Ketten,
//    schmalere Anhänger, seitlich wischbar. Gemessen wird der Kasten selbst (Container-Abfrage), nicht das
//    Fenster; so wird nie ein Anhänger abgeschnitten, es gibt keinen Sprung beim Laden und nichts läuft doppelt.

import { useCallback, useEffect, useId, useRef } from "react"
import Link from "next/link"
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "motion/react"
import { Globe, Landmark, Mountain, PenLine, Sigma, Sun, type LucideIcon } from "lucide-react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { fachFarbe, type FachFarbe } from "@/lib/data-design"
import { cn } from "@/lib/utils"

export type ChainSubject = { fach: string; tutoren: number }

const symbole: Record<string, LucideIcon> = {
  Mathematik: Sigma,
  Deutsch: PenLine,
  Englisch: Globe,
  Italienisch: Landmark,
  Spanisch: Sun,
  Slowenisch: Mountain,
}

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
        className="relative mx-2 h-3.5 rounded-full bg-linear-to-b from-[#e6e1f0] via-[#bdb6d0] to-[#9d95b5] shadow-[0_4px_0_rgb(27_31_59/0.14)] dark:from-[#5a5785] dark:to-[#38365e]"
      >
        <span className="absolute inset-x-3 top-[3px] h-[3px] rounded-full bg-white/60" />
      </div>

      {/* Klein: seitlich wischbar; passt doch alles hinein, steht die Reihe in der Mitte („safe“: nie links abgeschnitten).
          Die Reihe reicht bis an den Rand des Bandes (Innenabstand dort: 1rem, ab md 2rem) und blendet an beiden
          Seiten weich aus: So sieht man, dass es weitergeht, und kein Anhänger endet mit einer harten Kante. */}
      <ul className="-mt-1.5 flex justify-around gap-2 pb-6 [perspective:700px] @max-[51rem]:-mx-4 @max-[51rem]:snap-x @max-[51rem]:justify-center-safe @max-[51rem]:gap-3 @max-[51rem]:overflow-x-auto @max-[51rem]:px-6 @max-[51rem]:[mask-image:linear-gradient(to_right,transparent,black_1.25rem,black_calc(100%-1.25rem),transparent)] @max-[51rem]:[scrollbar-width:none] md:@max-[51rem]:-mx-8 md:@max-[51rem]:px-10 @max-[51rem]:[&::-webkit-scrollbar]:hidden">
        {subjects.map((s, i) => (
          <li key={s.fach} className="shrink-0 [transform-style:preserve-3d] @max-[51rem]:snap-center">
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
  const ref = useRef<HTMLAnchorElement>(null)
  const Icon = symbole[subject.fach] ?? Sigma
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
        restDelta: 0.01,
        restSpeed: 0.02,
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
    }
    return () => {
      rz.stop()
      rx.stop()
      ry.stop()
    }
  }, [reduce, rz, rx, ry, laenge, laengeHandy, index, anmelden, istKlein])

  return (
    <motion.div
      className="flex flex-col items-center [transform-style:preserve-3d]"
      style={{ rotateZ: rz, rotateX: rx, rotateY: ry, originX: 0.5, originY: 0 }}
    >
      <Kette laenge={laengeHandy} className="@[51rem]:hidden" />
      <Kette laenge={laenge} className="@max-[51rem]:hidden" />
      <Ring />
      <motion.div whileTap={{ scale: 0.95 }} className="relative -mt-2 [transform-style:preserve-3d]">
        {/* Dicke: gestapelte, dunklere Rückseiten */}
        {Array.from({ length: DICKE }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute inset-0 rounded-[18px]"
            style={{
              background: farbe.kante,
              transform: `translateZ(${-(i + 1) * 1.5}px)`,
              boxShadow: i === DICKE - 1 ? "0 14px 22px rgb(27 31 59 / 0.22)" : undefined,
            }}
          />
        ))}
        <Link
          ref={ref}
          href={`/tutoren?fach=${encodeURIComponent(subject.fach)}`}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse" && ref.current) onStoss(e, ref.current.getBoundingClientRect())
          }}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse" && ref.current) onStoss(e, ref.current.getBoundingClientRect())
          }}
          className={cn(
            "group relative flex flex-col items-center gap-1.5 overflow-hidden rounded-[18px] text-center outline-none",
            "shadow-[inset_0_2px_0_rgb(255_255_255/0.7),inset_0_-3px_0_rgb(27_31_59/0.08)]",
            "ring-0 transition-[box-shadow] hover:shadow-[inset_0_2px_0_rgb(255_255_255/0.7),0_0_0_3px_var(--ds-primaer)] focus-visible:shadow-[0_0_0_3px_var(--ds-primaer)]",
            "w-[104px] px-2 pt-6 pb-3 @[51rem]:w-[128px] @[51rem]:px-3 @[51rem]:pt-7 @[51rem]:pb-4"
          )}
          style={{ background: farbe.vorne, color: farbe.text }}
        >
          {/* Loch für den Ring */}
          <span
            aria-hidden="true"
            className="absolute top-2 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-papier shadow-[inset_0_2px_3px_rgb(27_31_59/0.45),0_1px_0_rgb(255_255_255/0.8)]"
          />
          {/* Glanzlicht, wandert beim Drehen */}
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_35%,rgb(255_255_255/0.85)_50%,transparent_65%)] bg-[length:300%_100%] mix-blend-soft-light"
            style={{ backgroundPosition: glanz, opacity: glanzStaerke }}
          />
          <span
            aria-hidden="true"
            className="relative flex size-9 items-center justify-center rounded-full bg-white/75 shadow-[inset_0_-2px_0_rgb(27_31_59/0.1),0_2px_0_rgb(255_255_255/0.5)] @[51rem]:size-11"
          >
            <Icon className="size-5 @[51rem]:size-6" />
          </span>
          <span className="relative font-heading text-[0.95rem] leading-tight font-extrabold @[51rem]:text-h3 @[51rem]:leading-tight">{subject.fach}</span>
          <span className="relative text-xs font-bold opacity-70">
            {subject.tutoren} {subject.tutoren === 1 ? "Tutor" : "Tutoren"}
          </span>
        </Link>
      </motion.div>
    </motion.div>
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
