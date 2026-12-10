"use client"

// Vom linken Rand nach rechts wischen = zurück. Safari kann das selbst, die App am Home-Bildschirm (ohne
// Browserleiste) aber nicht: Dort fehlt die Geste ganz. Darum nur dort: Ein Finger, der ganz am linken Rand
// aufsetzt und nach rechts zieht, holt einen kleinen Pfeil heraus. Weit genug gezogen und losgelassen geht es
// eine Seite zurück, sonst verschwindet der Pfeil wieder. Bei offenem Dialog oder Blatt passiert nichts.

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

/** So nah am Rand muss der Finger aufsetzen */
const RAND = 24
/** So weit (nach der Dämpfung) muss man ziehen, bis Loslassen zurückgeht */
const SCHWELLE = 64
const HOECHSTENS = 96

function alsApp() {
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true
}

function kannZurueck() {
  const navigation = (window as Window & { navigation?: { canGoBack?: boolean } }).navigation
  if (navigation && typeof navigation.canGoBack === "boolean") return navigation.canGoBack
  return window.history.length > 1
}

export function ZurueckWischen() {
  const router = useRouter()
  const wenigerBewegung = useWenigerBewegung()
  const [weg, setWeg] = React.useState(0)
  const [aktiv, setAktiv] = React.useState(false)

  React.useEffect(() => {
    if (!alsApp()) return
    let start: { x: number; y: number } | null = null
    let ziehen = false
    let zuletzt = 0

    const beginn = (e: TouchEvent) => {
      start = null
      ziehen = false
      if (e.touches.length !== 1 || e.touches[0].clientX > RAND) return
      if (document.body.hasAttribute("data-scroll-locked") || document.querySelector("[role=dialog],[role=alertdialog]")) return
      if (!kannZurueck()) return
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const bewegen = (e: TouchEvent) => {
      if (!start || e.touches.length !== 1) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      if (!ziehen) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        if (dx <= 0 || Math.abs(dy) > dx) {
          start = null
          return
        }
        ziehen = true
        setAktiv(true)
      }
      if (e.cancelable) e.preventDefault()
      zuletzt = Math.min(HOECHSTENS, Math.max(0, dx) * 0.5)
      setWeg(zuletzt)
    }

    const ende = () => {
      start = null
      if (!ziehen) return
      ziehen = false
      if (zuletzt >= SCHWELLE) router.back()
      zuletzt = 0
      setWeg(0)
      setAktiv(false)
    }

    window.addEventListener("touchstart", beginn, { passive: true })
    window.addEventListener("touchmove", bewegen, { passive: false })
    window.addEventListener("touchend", ende)
    window.addEventListener("touchcancel", ende)
    return () => {
      window.removeEventListener("touchstart", beginn)
      window.removeEventListener("touchmove", bewegen)
      window.removeEventListener("touchend", ende)
      window.removeEventListener("touchcancel", ende)
    }
  }, [router])

  const bereit = weg >= SCHWELLE
  return (
    <div
      aria-hidden="true"
      data-zurueck-wischen={aktiv ? "" : undefined}
      className={cn(
        "pointer-events-none fixed top-1/2 left-0 z-[60] grid size-11 place-items-center rounded-full border border-linie shadow-lg",
        bereit ? "bg-marke text-primary-foreground" : "bg-card text-foreground",
        aktiv || wenigerBewegung ? "" : "transition-[translate,opacity] duration-200"
      )}
      style={{ translate: `${weg - 48}px -50%`, opacity: aktiv ? Math.max(0.3, weg / SCHWELLE) : 0 }}
    >
      <ArrowLeft className={cn("size-5", bereit && !wenigerBewegung ? "scale-110 transition-transform" : "")} />
    </div>
  )
}
