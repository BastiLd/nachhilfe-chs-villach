// ===== KI START: Licht folgt der Maus (ganze Datei) =====
// Jede Fläche unter der Maus (Karte, Kachel, Bühne) erfährt, wo die Maus in ihr steht: --licht-x und --licht-y.
// globals.css zeichnet dort ein weiches Licht (Abschnitt „Alles reagiert auf die Maus“). Liegt eine Kachel in einer
// Karte, bekommen beide ihren Ort, sonst stünde das Licht der Karte an einer alten Stelle.
// Gerechnet wird höchstens einmal je Bild und nur für die Flächen unter der Maus. Das Licht ist keine Bewegung der
// Seite, es bleibt darum auch bei „Weniger Bewegung“.

const FLAECHE = ".rounded-card, .rounded-tile, .rounded-band, [data-licht]"
/** So viele Flächen ineinander bekommen höchstens ihr Licht (tiefer verschachtelt ist in der App nichts) */
const TIEFE = 4

/** Startet den Lauscher. Gibt das Aufräumen zurück. */
export function licht(): () => void {
  let ziel: Element | null = null
  let x = 0
  let y = 0
  let bild = 0

  const setze = () => {
    bild = 0
    // Erst alles messen, dann alles schreiben: So rechnet der Browser das Layout nur einmal
    const flaechen: [HTMLElement, DOMRect][] = []
    for (let el = ziel?.closest<HTMLElement>(FLAECHE) ?? null; el && flaechen.length < TIEFE; el = el.parentElement?.closest<HTMLElement>(FLAECHE) ?? null) {
      // Kacheln, die sich neigen, setzen ihr Licht selbst (neigung.ts)
      if (!el.hasAttribute("data-neigung")) flaechen.push([el, el.getBoundingClientRect()])
    }
    for (const [el, r] of flaechen) {
      el.style.setProperty("--licht-x", `${Math.round(x - r.left)}px`)
      el.style.setProperty("--licht-y", `${Math.round(y - r.top)}px`)
    }
  }

  const bewegt = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !(e.target instanceof Element)) return
    ziel = e.target
    x = e.clientX
    y = e.clientY
    if (!bild) bild = requestAnimationFrame(setze)
  }

  const auf = { passive: true } as const
  window.addEventListener("pointermove", bewegt, auf)
  return () => {
    window.removeEventListener("pointermove", bewegt)
    cancelAnimationFrame(bild)
  }
}
// ===== KI ENDE: Licht folgt der Maus (ganze Datei) =====
