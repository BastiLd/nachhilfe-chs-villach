"use client"

// Herunterziehen zum Neuladen, vor allem für die App am Handy-Startbildschirm (dort gibt es keinen Neu-laden-Knopf).
// Das leere Aufziehen über der Kopfzeile (iOS-Gummiband) schaltet globals.css ab (overscroll-behavior). Stattdessen:
// Steht die Seite ganz oben und zieht man weiter herunter, erscheint ein Kreis. Loslassen, wenn er voll ist: Die App
// fragt public/version.json ab (entsteht beim Bauen, siehe next.config.ts), sagt, ob es eine neuere Version gibt,
// und lädt dann neu.

import * as React from "react"
import { usePathname } from "next/navigation"
import { ArrowDown, Check, RotateCw, Sparkles } from "lucide-react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

/** So weit (in Pixeln, nach der Dämpfung) muss man ziehen, bis Loslassen neu lädt */
const SCHWELLE = 72
/** Weiter als das wandert der Kreis nicht */
const HOECHSTENS = 110

type Stand = "ruhe" | "ziehen" | "pruefen" | "neu" | "aktuell"

const FASSUNG = process.env.NEXT_PUBLIC_FASSUNG ?? ""
const BASIS = process.env.NEXT_PUBLIC_BASIS ?? ""

/**
 * Liegt der Finger in etwas mit eigenem Wischen? Dann nicht eingreifen:
 * - Dialog, Blatt, Meldung (Meldungen wischt man selbst weg) oder ausdrücklich ausgenommen
 * - eine eigene Liste, die scrollen kann (z. B. der Chat-Verlauf): Dort scrollt man, auch wenn sie gerade oben steht
 * - etwas zum Zeichnen oder Ziehen (Unterschrift, Whiteboard, Griffe): erkennbar an touch-action ohne pan-y
 */
function gehoertWoandersHin(ziel: EventTarget | null): boolean {
  let el = ziel instanceof Element ? ziel : null
  if (el?.closest("[role=dialog],[role=alertdialog],[data-sonner-toaster],[data-kein-neuladen]")) return true
  while (el && el !== document.body && el !== document.documentElement) {
    const stil = getComputedStyle(el)
    const ta = stil.touchAction
    if (ta !== "auto" && ta !== "manipulation" && !ta.includes("pan-y")) return true
    if ((stil.overflowY === "auto" || stil.overflowY === "scroll") && el.scrollHeight > el.clientHeight + 1) return true
    el = el.parentElement
  }
  // Offenes Menü oder Blatt (Radix sperrt dann das Scrollen der Seite)
  return document.body.hasAttribute("data-scroll-locked")
}

async function neueFassung(): Promise<boolean | null> {
  try {
    const antwort = await fetch(`${BASIS}/version.json?t=${Date.now()}`, { cache: "no-store" })
    if (!antwort.ok) return null
    const daten: unknown = await antwort.json()
    const neu = typeof daten === "object" && daten !== null && "fassung" in daten ? String(daten.fassung) : ""
    if (!neu || !FASSUNG) return null
    return neu !== FASSUNG
  } catch {
    return null
  }
}

/** Seite frisch vom Server holen (nicht aus dem Zwischenspeicher des Browsers) und neu laden */
async function frischLaden() {
  try {
    await fetch(location.href, { cache: "reload" })
  } catch {}
  location.reload()
}

export function NeuLaden() {
  const pfad = usePathname()
  const wenigerBewegung = useWenigerBewegung()
  const [stand, setStand] = React.useState<Stand>("ruhe")
  const [weg, setWeg] = React.useState(0)

  // Die Begrüßung hat eigene Dinge zum Ziehen und Wischen
  const aus = pfad.startsWith("/willkommen")

  React.useEffect(() => {
    if (aus) return
    let start: { x: number; y: number } | null = null
    let aktiv = false
    let zuletzt = 0
    // Läuft die Prüfung schon, zählt kein weiteres Ziehen (danach wird ohnehin neu geladen)
    let laeuft = false

    const beginn = (e: TouchEvent) => {
      start = null
      aktiv = false
      if (laeuft || e.touches.length !== 1) return
      if (window.scrollY > 0 || gehoertWoandersHin(e.target)) return
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    }

    const bewegen = (e: TouchEvent) => {
      if (!start || e.touches.length !== 1) return
      const dy = e.touches[0].clientY - start.y
      const dx = e.touches[0].clientX - start.x
      if (!aktiv) {
        // Erst entscheiden, wenn klar ist, wohin der Finger will: nach oben oder seitlich heißt normal scrollen
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return
        if (dy <= 0 || Math.abs(dx) > dy || window.scrollY > 0) {
          start = null
          return
        }
        aktiv = true
      }
      if (e.cancelable) e.preventDefault()
      // Gedämpft: je weiter, desto zäher
      zuletzt = Math.min(HOECHSTENS, Math.max(0, dy) * 0.5)
      setWeg(zuletzt)
      setStand("ziehen")
    }

    const ende = () => {
      if (!aktiv) {
        start = null
        return
      }
      start = null
      aktiv = false
      if (zuletzt < SCHWELLE) {
        setWeg(0)
        setStand("ruhe")
        return
      }
      laeuft = true
      setWeg(SCHWELLE)
      setStand("pruefen")
      void (async () => {
        const [neu] = await Promise.all([neueFassung(), new Promise((r) => setTimeout(r, 500))])
        setStand(neu ? "neu" : "aktuell")
        await new Promise((r) => setTimeout(r, neu ? 900 : 600))
        await frischLaden()
      })()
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
  }, [aus])

  if (aus || stand === "ruhe") return null

  const anteil = Math.min(1, weg / SCHWELLE)
  const bereit = stand === "ziehen" && anteil >= 1
  const text =
    stand === "pruefen"
      ? "Suche nach neuer Version …"
      : stand === "neu"
        ? "Neue Version gefunden. Lädt neu …"
        : stand === "aktuell"
          ? "Du hast die neueste Version. Lädt neu …"
          : bereit
            ? "Loslassen zum Neuladen"
            : "Zum Neuladen ziehen"

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-center gap-2 rounded-full border border-linie bg-card px-3 py-2 text-small font-semibold text-foreground shadow-lg",
          stand === "ziehen" || wenigerBewegung ? "" : "transition-transform duration-200"
        )}
        style={{ transform: `translateY(${weg - 44}px)`, opacity: stand === "ziehen" ? Math.max(0.3, anteil) : 1 }}
      >
        <span
          className={cn(
            "grid size-7 place-items-center rounded-full",
            stand === "neu" ? "bg-marke text-primary-foreground" : stand === "aktuell" ? "bg-emerald-600 text-white" : "bg-muted"
          )}
        >
          {stand === "pruefen" ? (
            <RotateCw className={cn("size-4", wenigerBewegung ? "" : "animate-spin")} aria-hidden />
          ) : stand === "neu" ? (
            <Sparkles className="size-4" aria-hidden />
          ) : stand === "aktuell" ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <ArrowDown
              className="size-4 transition-transform duration-150"
              style={{ transform: `rotate(${bereit ? 180 : 0}deg)` }}
              aria-hidden
            />
          )}
        </span>
        {text}
      </div>
    </div>
  )
}
