// ===== KI START: Neues Aussehen breitet sich als Kreis aus (ganze Datei) =====
// Beim Wechsel von Hell auf Dunkel (oder zum nächsten Design) wächst das neue Aussehen als Kreis aus dem gedrückten Knopf
// über den ganzen Bildschirm. Das macht der Browser selbst (View Transitions): Er hält das alte Bild fest, `aendern`
// stellt um, und das neue Bild wird mit einem wachsenden Kreis darübergelegt. Das Aussehen dazu steht in globals.css
// (html[data-kreis]). Kann der Browser es nicht oder ist „Weniger Bewegung“ an, wechselt alles einfach sofort.

import { flushSync } from "react-dom"

import { wenigerBewegung } from "@/components/bewegung/feder"

type MitWechsel = Document & { startViewTransition?: (los: () => void) => { ready: Promise<void>; finished: Promise<void> } }

let laeuft = 0

/**
 * `quelle`: der gedrückte Knopf (Mitte des Kreises) oder ein Punkt im Fenster, wenn es den Knopf gleich nicht mehr gibt
 * (Eintrag im Rechtsklick-Menü). Nur aus Klick-Handlern oder Zeitgebern aufrufen, nie beim Zeichnen einer Komponente.
 */
export function kreisWechsel(quelle: Element | { x: number; y: number } | null, aendern: () => void) {
  const seite = document as MitWechsel
  if (!quelle || !seite.startViewTransition || wenigerBewegung()) return aendern()
  const r = quelle instanceof Element ? quelle.getBoundingClientRect() : { left: quelle.x, top: quelle.y, width: 0, height: 0 }
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  const weit = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const html = document.documentElement
  const nr = ++laeuft
  html.setAttribute("data-kreis", "")
  const wechsel = seite.startViewTransition(() => flushSync(aendern))
  wechsel.ready
    .then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${weit}px at ${x}px ${y}px)`] }, { duration: 650, easing: "cubic-bezier(0.45, 0, 0.15, 1)", pseudoElement: "::view-transition-new(root)" }))
    // Abgebrochen (gleich noch einmal gedrückt): Das neue Aussehen steht trotzdem schon
    .catch(() => {})
  wechsel.finished.finally(() => {
    if (nr === laeuft) html.removeAttribute("data-kreis")
  })
}
// ===== KI ENDE: Neues Aussehen breitet sich als Kreis aus (ganze Datei) =====
