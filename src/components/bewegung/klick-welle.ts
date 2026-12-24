// ===== KI START: Klick ins Leere wirft einen Ring (ganze Datei) =====
// Knöpfe geben beim Drücken nach (knopf-physik.ts). Wer daneben klickt, auf eine Karte, einen Text oder den Rand,
// bekam bisher gar keine Antwort. Jetzt breitet sich dort ein kleiner Ring aus, wie ein Tropfen im Wasser.
//  - Nur mit der Maus: Am Handy tippt man beim Scrollen ständig auf freie Flächen.
//  - Nicht auf Dingen, die selbst antworten (Knöpfe, Links, Felder) oder die man zieht (data-ohne-druck).
//  - Der Ring gehört nicht zur Seite: Er nimmt keine Klicks an und räumt sich selbst weg.
//  - „Weniger Bewegung“: kein Ring.

import { wenigerBewegung } from "@/components/bewegung/feder"

const ANTWORTET_SELBST = "button, a[href], summary, input, textarea, select, label, [role='button'], [role='tab'], [role='switch'], [role='radio'], [role='option'], [role='menuitem'], [role='slider'], [contenteditable], [data-ohne-druck], video, canvas"

/** Ein Ring an dieser Stelle des Fensters. Das Rechtsklick-Menü wirft ihn dort, wo es aufgeht. */
export function ring(x: number, y: number) {
  if (wenigerBewegung()) return
  const el = document.createElement("span")
  el.setAttribute("aria-hidden", "true")
  el.className = "klick-welle"
  el.style.left = `${x}px`
  el.style.top = `${y}px`
  document.body.append(el)
  const lauf = el.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.35)", opacity: 0.85 },
      { transform: "translate(-50%, -50%) scale(0.8)", opacity: 0.55, offset: 0.4 },
      { transform: "translate(-50%, -50%) scale(1)", opacity: 0 },
    ],
    { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  )
  const weg = () => el.remove()
  lauf.addEventListener("finish", weg)
  lauf.addEventListener("cancel", weg)
}

/** Startet den Lauscher. Gibt das Aufräumen zurück. */
export function klickWelle(): () => void {
  const runter = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !e.isPrimary) return
    if (!(e.target instanceof Element) || e.target.closest(ANTWORTET_SELBST)) return
    ring(e.clientX, e.clientY)
  }

  const auf = { capture: true, passive: true } as const
  window.addEventListener("pointerdown", runter, auf)
  return () => window.removeEventListener("pointerdown", runter, auf)
}
// ===== KI ENDE: Klick ins Leere wirft einen Ring (ganze Datei) =====
