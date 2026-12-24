// ===== KI START: Knöpfe mit Physik (ganze Datei) =====
// Ein Lauscher für die ganze App: Was man drückt, neigt sich zum Finger hin und gibt nach. Beim Loslassen schwingt es
// wie Wackelpudding aus (breiter und flacher, schmäler und höher, dazu ein kleines Drehen). Mit der Tastatur gibt es
// denselben Ruck ohne Neigung.
//
//  - Wie stark, hängt von der Größe ab: Der Rand bewegt sich immer nur ein paar Pixel, bei einem kleinen Symbol-Knopf
//    genauso wie bei einem Knopf über die ganze Breite.
//  - Alles kommt über Web Animations OBEN DRAUF (composite „add“). Die Klassen am Knopf (einsinken, Schatten) bleiben,
//    und nach der Schwingung ist nichts übrig.
//  - Wird aus dem Tippen ein Wischen, geht der Knopf einfach zurück, ohne zu wackeln.
//  - Ausnehmen (auch alles darin): data-ohne-druck, z. B. für Dinge, die man zieht.
//  - „Weniger Bewegung“: Es passiert nichts, der Knopf zeigt das Drücken nur über Farbe und Einsinken.

import { feder, wenigerBewegung } from "@/components/bewegung/feder"

const DRUECKBAR = "button, a[href], summary, [role='button'], [role='tab'], [role='switch'], [role='radio'], [role='option'], [role='menuitem'], label:has(input)"

const klemme = (wert: number, max: number) => Math.max(-max, Math.min(max, wert))

type Druck = { el: HTMLElement; /** Ort des Fingers von −1 (links, oben) bis 1 */ nx: number; ny: number; breite: number; hoehe: number; lauf?: Animation }

function findeZiel(ziel: EventTarget | null): HTMLElement | null {
  const el = ziel instanceof Element ? ziel.closest<HTMLElement>(DRUECKBAR) : null
  if (!el || el.closest("[data-ohne-druck]") || el.matches(":disabled, [aria-disabled='true'], [data-disabled]")) return null
  // Links mitten im Text lassen sich nicht verformen
  return getComputedStyle(el).display === "inline" ? null : el
}

/** Lage beim Drücken: `anteil` 1 = ganz gedrückt, 0 = in Ruhe, unter 0 = darüber hinaus zurückgeschwungen */
function lage({ nx, ny, breite, hoehe }: Druck, anteil: number, wackeln = 0) {
  const kippY = Math.min(10, 620 / breite) * nx * anteil
  const kippX = -Math.min(16, 460 / hoehe) * ny * anteil
  const nach = Math.min(0.05, 6 / breite) * anteil
  const x = 1 - nach + Math.min(0.1, 8 / breite) * wackeln
  const y = 1 - nach - Math.min(0.15, 6.5 / hoehe) * wackeln
  const dreh = Math.min(4.5, 300 / breite) * wackeln * (nx < 0 ? -1 : 1)
  return `perspective(700px) rotateX(${kippX.toFixed(2)}deg) rotateY(${kippY.toFixed(2)}deg) rotate(${dreh.toFixed(2)}deg) scale(${x.toFixed(4)}, ${y.toFixed(4)})`
}

const DAUER = 720
const PERIODE = 236
const BILDER = 36

/** Gedämpfte Schwingung aus der gedrückten Lage zurück in die Ruhe */
function schwinge(d: Druck, staerke = 1) {
  const bilder = Array.from({ length: BILDER + 1 }, (_, i) => {
    const t = (i / BILDER) * DAUER
    const rest = i === BILDER ? 0 : Math.exp(-t / 165)
    const winkel = (2 * Math.PI * t) / PERIODE
    return { transform: lage(d, rest * Math.cos(winkel), rest * Math.sin(winkel) * staerke) }
  })
  d.lauf?.cancel()
  d.el.animate(bilder, { duration: DAUER, composite: "add" })
}

let zuletzt: HTMLElement | null = null
/** Der Knopf, der als Letztes gedrückt wurde (für Konfetti und Papierflieger, siehe jubel.ts) */
export const zuletztGedrueckt = () => (zuletzt?.isConnected ? zuletzt : null)

/** Startet den Lauscher. Gibt das Aufräumen zurück. */
export function knopfPhysik(): () => void {
  let druck: Druck | null = null
  let warten = 0

  const druecke = (d: Druck) => {
    d.lauf = d.el.animate([{ transform: lage(d, 1) }], { duration: 110, easing: "ease-out", fill: "forwards", composite: "add" })
  }
  const runter = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || wenigerBewegung()) return
    const el = findeZiel(e.target)
    if (!el) return
    zuletzt = el
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    const d: Druck = { el, nx: klemme((e.clientX - r.left - r.width / 2) / (r.width / 2), 1), ny: klemme((e.clientY - r.top - r.height / 2) / (r.height / 2), 1), breite: r.width, hoehe: r.height }
    druck = d
    // Am Handy kurz abwarten, ob es ein Wischen wird: Sonst zuckte beim Scrollen jeder Knopf unter dem Finger
    if (e.pointerType === "mouse") druecke(d)
    else warten = window.setTimeout(() => druecke(d), 60)
  }
  const hoch = (e: PointerEvent) => {
    if (!druck || !e.isPrimary) return
    window.clearTimeout(warten)
    const d = druck
    druck = null
    // Daneben losgelassen: kein Klick, also auch kein Wackeln
    if (d.el.contains(e.target as Node)) schwinge(d)
    else zurueck(d)
  }
  const zurueck = (d: Druck) => {
    if (!d.lauf) return
    d.lauf.cancel()
    d.el.animate([{ transform: lage(d, 1) }, { transform: lage(d, 0) }], { duration: 320, easing: feder("feder-weich"), composite: "add" })
  }
  const abbruch = () => {
    window.clearTimeout(warten)
    if (druck) zurueck(druck)
    druck = null
  }
  // Eingabetaste und Leertaste lösen einen Klick ohne Zeiger aus (detail 0)
  const klick = (e: MouseEvent) => {
    if (e.detail !== 0 || !e.isTrusted || wenigerBewegung()) return
    const el = findeZiel(e.target)
    if (!el) return
    zuletzt = el
    const r = el.getBoundingClientRect()
    if (r.width && r.height) schwinge({ el, nx: 0, ny: 0, breite: r.width, hoehe: r.height })
  }

  const auf = { capture: true, passive: true } as const
  window.addEventListener("pointerdown", runter, auf)
  window.addEventListener("pointerup", hoch, auf)
  window.addEventListener("pointercancel", abbruch, auf)
  window.addEventListener("blur", abbruch)
  window.addEventListener("click", klick, auf)
  return () => {
    window.clearTimeout(warten)
    window.removeEventListener("pointerdown", runter, auf)
    window.removeEventListener("pointerup", hoch, auf)
    window.removeEventListener("pointercancel", abbruch, auf)
    window.removeEventListener("blur", abbruch)
    window.removeEventListener("click", klick, auf)
  }
}
// ===== KI ENDE: Knöpfe mit Physik (ganze Datei) =====
