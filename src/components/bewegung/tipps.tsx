"use client"

// ===== KI START: Hinweisblase für Knöpfe (ganze Datei) =====
// Eine einzige Blase für die ganze App. Der Text sagt immer, was beim Drücken passiert. Reine Symbol-Knöpfe bekommen sie
// von selbst mit ihrem Namen für Vorlese-Programme (aria-label). Mit data-tipp="…" gibt man einen kürzeren oder anderen
// Text an, auch für Knöpfe mit Beschriftung; data-tipp="" schaltet sie ab.
//  - Von Knopf zu Knopf gleitet die Blase mit und ändert dabei Text und Breite.
//  - Schaltet der Knopf etwas um (sein Text ändert sich), bleibt sie stehen und der Text rollt weiter. So sieht man
//    gleich, was der nächste Druck macht. Bei allen anderen Knöpfen verschwindet sie beim Drücken.
//  - Nur Maus und Tastatur-Fokus. Vorlese-Programme lesen den Namen des Knopfs, nicht die Blase.
// Anders als das `title` des Browsers: sofort da, wenn schon eine Blase offen war, und im Aussehen der App.

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { animate, AnimatePresence, motion, useMotionValue, type MotionValue } from "motion/react"

import { wenigerBewegung } from "@/components/bewegung/feder"

const FEDER = { type: "spring", stiffness: 520, damping: 32, mass: 0.7 } as const
/** Abstand zum Knopf und zum Rand des Fensters */
const LUFT = 9

/** Text für die Blase oder null, wenn dieses Element keine bekommt */
function textVon(el: HTMLElement): string | null {
  if (el.dataset.tipp !== undefined) return el.dataset.tipp || null
  // Reiner Symbol-Knopf: klein und ohne sichtbaren Text
  const name = el.getAttribute("aria-label")
  if (!name || el.offsetWidth > 64 || el.offsetHeight > 64 || el.textContent?.trim()) return null
  return name
}

function finde(ziel: EventTarget | null) {
  const el = ziel instanceof Element ? ziel.closest<HTMLElement>("[data-tipp], button:not([role]), a[href], [role='button']") : null
  return el && textVon(el) ? el : null
}

export function Tipps() {
  const [text, setText] = useState<string | null>(null)
  const anker = useRef<HTMLElement | null>(null)
  const inhalt = useRef<HTMLSpanElement>(null)
  const offen = useRef(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const breite = useMotionValue(0)
  const hoehe = useMotionValue(0)
  const pfeil = useMotionValue(0)
  const [unten, setUnten] = useState(false)

  useEffect(() => {
    let uhr = 0
    /** Zuletzt gedrückter Knopf: Erst wenn die Maus ihn verlassen hat, zeigt er seine Blase wieder */
    let ruhe: HTMLElement | null = null
    let zuletzt = 0

    const waechter = new MutationObserver(() => setText(anker.current && textVon(anker.current)))
    const weg = () => {
      window.clearTimeout(uhr)
      waechter.disconnect()
      if (anker.current) zuletzt = performance.now()
      anker.current = null
      setText(null)
    }
    const zeige = (el: HTMLElement) => {
      window.clearTimeout(uhr)
      const neu = el.isConnected ? textVon(el) : null
      if (!neu) return weg()
      anker.current = el
      waechter.disconnect()
      waechter.observe(el, { attributes: true, attributeFilter: ["data-tipp", "aria-label"] })
      setText(neu)
    }

    const ueber = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const el = finde(e.target)
      if (el !== ruhe) ruhe = null
      if (el && (el === anker.current || el === ruhe)) return
      window.clearTimeout(uhr)
      if (!el) {
        // Kurz warten: Auf dem Weg zum Nachbarknopf soll die Blase nicht verschwinden
        if (anker.current) uhr = window.setTimeout(weg, 90)
        return
      }
      if (anker.current || performance.now() - zuletzt < 200) zeige(el)
      else uhr = window.setTimeout(() => zeige(el), 320)
    }
    const fokus = (e: FocusEvent) => {
      const el = finde(e.target)
      if (el && el.matches(":focus-visible")) zeige(el)
      else if (anker.current && !anker.current.matches(":hover")) weg()
    }
    const klick = (e: MouseEvent) => {
      const el = finde(e.target)
      if (!el) return weg()
      const vorher = textVon(el)
      window.clearTimeout(uhr)
      // Hat der Klick den Text geändert, ist es ein Umschalter: stehen lassen
      window.setTimeout(() => {
        const neu = el.isConnected ? textVon(el) : null
        if (neu && neu !== vorher) {
          if (el.matches(":hover, :focus-visible")) zeige(el)
          return
        }
        ruhe = el
        weg()
      }, 60)
    }
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") weg()
    }

    const auf = { capture: true, passive: true } as const
    window.addEventListener("pointerover", ueber, auf)
    window.addEventListener("focusin", fokus, auf)
    window.addEventListener("click", klick, auf)
    window.addEventListener("keydown", taste, auf)
    window.addEventListener("scroll", weg, auf)
    document.documentElement.addEventListener("pointerleave", weg)
    return () => {
      weg()
      window.removeEventListener("pointerover", ueber, auf)
      window.removeEventListener("focusin", fokus, auf)
      window.removeEventListener("click", klick, auf)
      window.removeEventListener("keydown", taste, auf)
      window.removeEventListener("scroll", weg, auf)
      document.documentElement.removeEventListener("pointerleave", weg)
    }
  }, [])

  // Platz ausrechnen, sobald der neue Text im Dokument steht. Solange die Blase offen ist, geht sie mit: Der Knopf kann
  // sich noch bewegen (die Karte setzt sich gerade) oder verschwinden (andere Seite).
  useLayoutEffect(() => {
    if (!text) {
      offen.current = false
      return
    }
    let zuletzt = ""
    const platziere = () => {
      const el = anker.current
      const kasten = inhalt.current
      if (!el || !kasten) return
      const r = el.getBoundingClientRect()
      if (!el.isConnected || !r.width) {
        anker.current = null
        return setText(null)
      }
      const lage = `${Math.round(r.left)} ${Math.round(r.top)} ${Math.round(r.width)}`
      if (lage === zuletzt) return
      zuletzt = lage
      rechne(r, kasten)
    }
    const rechne = (r: DOMRect, kasten: HTMLElement) => {
      const b = kasten.offsetWidth
      const h = kasten.offsetHeight
      const mitte = r.left + r.width / 2
      const links = Math.max(8, Math.min(window.innerWidth - b - 8, mitte - b / 2))
      const drunter = r.top < h + LUFT + 8
      const setze = (wert: MotionValue<number>, ziel: number) => {
        if (offen.current && !wenigerBewegung()) animate(wert, ziel, FEDER)
        else {
          wert.stop()
          wert.set(ziel)
        }
      }
      setze(x, links)
      setze(y, drunter ? r.bottom + LUFT : r.top - h - LUFT)
      setze(breite, b)
      setze(hoehe, h)
      setze(pfeil, Math.max(12, Math.min(b - 12, mitte - links)))
      setUnten(drunter)
      offen.current = true
    }
    platziere()
    const takt = window.setInterval(platziere, 90)
    return () => window.clearInterval(takt)
  }, [text, x, y, breite, hoehe, pfeil])

  return (
    <AnimatePresence>
      {text ? (
        // Lage und Größe sitzen am äußeren Kasten, der kein `initial` hat. Am inneren würde Motion sie auf den Anfang (0)
        // zurücksetzen, sobald React ihn ein zweites Mal einhängt. Das macht React im Entwickler-Modus (start.bat) immer:
        // Die Blase wäre dort leer.
        <motion.div key="blase" aria-hidden="true" className="nicht-drucken pointer-events-none fixed top-0 left-0 z-[200]" style={{ x, y, width: breite, height: hoehe }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.7, y: unten ? -8 : 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 560, damping: 22, mass: 0.7 }}
            style={{ originX: 0.5, originY: unten ? 0 : 1 }}
            className="relative size-full rounded-[9px] bg-foreground text-background shadow-schwebend"
          >
            <motion.span style={{ left: pfeil }} className={`absolute size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-foreground ${unten ? "-top-1" : "-bottom-1"}`} />
            <span className="absolute inset-0 overflow-hidden rounded-[9px]">
              <AnimatePresence initial={false}>
                <motion.span
                  key={text}
                  // Nur setzen, nie leeren: Der alte Text geht erst nach dem neuen
                  ref={(el) => {
                    if (el) inhalt.current = el
                  }}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ type: "spring", stiffness: 520, damping: 34 }}
                  className="absolute top-0 left-0 w-max max-w-[17rem] px-2.5 py-1.5 text-xs leading-4 font-semibold text-pretty"
                >
                  {text}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
// ===== KI ENDE: Hinweisblase für Knöpfe (ganze Datei) =====
