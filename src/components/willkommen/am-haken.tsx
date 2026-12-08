"use client"

// ===== KI START: Schild am Haken (ganze Datei) =====
// Hängt etwas wie ein Namensschild an einen Haken: Es pendelt beim Erscheinen aus, lässt sich an Haken, Schnur oder
// Kopfzeile greifen, zur Seite ziehen und loslassen, und folgt der Neigung des Handys (wo das Handy sie von selbst
// meldet). Gerechnet wird ein echtes Pendel: Winkel, Tempo, eine Feder zur Ruhelage und etwas Reibung.
// Sobald in einem Feld darin getippt wird, hängt das Schild still (niemand soll in ein schaukelndes Feld tippen).
// Greifbar ist alles mit `data-griff`. „Weniger Bewegung“: Das Schild hängt einfach da.

import { useEffect, useRef } from "react"
import { motion, useMotionValue } from "motion/react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

/** So weit über der Karte sitzt der Haken (px) */
const HAKEN = 30
const begrenze = (wert: number, min: number, max: number) => Math.min(max, Math.max(min, wert))

export function AmHaken({ className, children }: { className?: string; children: React.ReactNode }) {
  const ruhig = useWenigerBewegung()
  const huelle = useRef<HTMLDivElement>(null)
  const rotate = useMotionValue(0)

  useEffect(() => {
    const el = huelle.current
    if (ruhig || !el) return
    // Winkel in Grad, Tempo in Grad je Sekunde. Start: leicht ausgelenkt, das Schild pendelt aus.
    let winkel = -17
    let tempo = 40
    let ruhelage = 0
    let still = false
    let griff: { zeiger: number; x: number; winkel: number; zeit: number } | null = null
    let bild = 0
    let zuletzt = performance.now()
    let gesetzt = Number.NaN

    const schritt = (jetzt: number) => {
      const dt = Math.min(0.032, (jetzt - zuletzt) / 1000)
      zuletzt = jetzt
      if (!griff) {
        // Beim Tippen: straffe Feder, viel Reibung (das Schild steht fast sofort). Sonst ein weiches Pendel.
        const feder = still ? 150 : 36
        const reibung = still ? 24 : 2.4
        tempo += (-feder * (winkel - (still ? 0 : ruhelage)) - reibung * tempo) * dt
        winkel += tempo * dt
      }
      if (!(Math.abs(winkel - gesetzt) < 0.004)) {
        gesetzt = winkel
        rotate.set(winkel)
      }
      bild = requestAnimationFrame(schritt)
    }
    bild = requestAnimationFrame(schritt)

    const greifen = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("[data-griff]")) return
      // Der Griff gehört dem Schild: Der Schritt soll dabei nicht zur Seite gewischt werden
      e.stopPropagation()
      griff = { zeiger: e.pointerId, x: e.clientX, winkel, zeit: performance.now() }
      tempo = 0
      el.setPointerCapture(e.pointerId)
    }
    const ziehen = (e: PointerEvent) => {
      if (!griff || griff.zeiger !== e.pointerId) return
      const neu = begrenze(griff.winkel + (e.clientX - griff.x) * 0.11, -26, 26)
      const jetzt = performance.now()
      if (jetzt > griff.zeit) tempo = ((neu - winkel) / (jetzt - griff.zeit)) * 1000
      winkel = neu
      griff.zeit = jetzt
    }
    const loslassen = (e: PointerEvent) => {
      if (griff?.zeiger !== e.pointerId) return
      tempo = begrenze(tempo, -240, 240)
      griff = null
    }
    const fokus = (e: FocusEvent) => {
      still = e.type === "focusin" ? e.target instanceof Element && !!e.target.closest("input, textarea, select, [role='combobox']") : false
    }
    const neigen = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null) ruhelage = begrenze(e.gamma * 0.3, -9, 9)
    }
    el.addEventListener("pointerdown", greifen)
    el.addEventListener("pointermove", ziehen)
    el.addEventListener("pointerup", loslassen)
    el.addEventListener("pointercancel", loslassen)
    el.addEventListener("focusin", fokus)
    el.addEventListener("focusout", fokus)
    window.addEventListener("deviceorientation", neigen)
    return () => {
      cancelAnimationFrame(bild)
      el.removeEventListener("pointerdown", greifen)
      el.removeEventListener("pointermove", ziehen)
      el.removeEventListener("pointerup", loslassen)
      el.removeEventListener("pointercancel", loslassen)
      el.removeEventListener("focusin", fokus)
      el.removeEventListener("focusout", fokus)
      window.removeEventListener("deviceorientation", neigen)
      rotate.set(0)
    }
  }, [ruhig, rotate])

  return (
    <div ref={huelle} className={cn("relative", className)} style={{ paddingTop: HAKEN }}>
      {/* Gedreht wird um den Haken, nicht um die Mitte der Karte */}
      <motion.div className="relative" style={{ rotate, transformOrigin: `50% ${7 - HAKEN}px` }}>
        <div data-griff="" aria-hidden="true" className={cn("absolute inset-x-0", !ruhig && "cursor-grab touch-none")} style={{ top: -HAKEN, height: HAKEN + 6 }}>
          <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <path d="M50 6 L26 31 M50 6 L74 31" fill="none" stroke="#8792a0" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="absolute top-0 left-1/2 size-3.5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff,#b9c2cc_55%,#7d8894)] shadow-[0_2px_4px_rgb(34_48_63/0.35)]" />
        </div>
        {children}
      </motion.div>
    </div>
  )
}
// ===== KI ENDE: Schild am Haken (ganze Datei) =====
