// ===== KI START: Kacheln neigen sich zur Maus (ganze Datei) =====
// Kacheln mit data-neigung kippen in 3D ein paar Grad zur Maus hin, wie eine lose Karte auf einem Kissen, und ein sanftes
// Licht wandert mit. Beim Verlassen federn sie zurück. Nur mit der Maus: Am Handy gibt es kein Darüberfahren.
// Gerechnet wird eine echte Feder (Bild für Bild), solange sich etwas bewegt; danach ruht alles.
// Das Aussehen des Lichts steht in globals.css bei [data-neigung].

import { wenigerBewegung } from "@/components/bewegung/feder"

const STEIF = 170
const DAEMPFUNG = 15

type Karte = { el: HTMLElement; zielX: number; zielY: number; x: number; y: number; vx: number; vy: number }

/** Startet den Lauscher. Gibt das Aufräumen zurück. */
export function neigung(): () => void {
  const karten = new Map<HTMLElement, Karte>()
  let aktiv: Karte | null = null
  let bild = 0
  let zuletzt = 0

  const rechne = (jetzt: number) => {
    const dt = Math.min(0.032, (jetzt - zuletzt) / 1000 || 0.016)
    zuletzt = jetzt
    let laeuft = false
    for (const k of karten.values()) {
      k.vx += ((k.zielX - k.x) * STEIF - k.vx * DAEMPFUNG) * dt
      k.vy += ((k.zielY - k.y) * STEIF - k.vy * DAEMPFUNG) * dt
      k.x += k.vx * dt
      k.y += k.vy * dt
      const ruht = Math.abs(k.vx) + Math.abs(k.vy) < 0.02 && Math.abs(k.zielX - k.x) + Math.abs(k.zielY - k.y) < 0.02
      if (!ruht) laeuft = true
      if (ruht && k !== aktiv) {
        k.el.style.transform = ""
        karten.delete(k.el)
      } else k.el.style.transform = `perspective(900px) rotateX(${k.x.toFixed(2)}deg) rotateY(${k.y.toFixed(2)}deg)`
    }
    // Steht die Maus still, ruht auch die Rechnung
    bild = laeuft ? requestAnimationFrame(rechne) : 0
  }
  const starte = () => {
    if (bild) return
    zuletzt = performance.now()
    bild = requestAnimationFrame(rechne)
  }

  const lasse = () => {
    if (!aktiv) return
    aktiv.zielX = 0
    aktiv.zielY = 0
    aktiv = null
    starte()
  }

  const bewegt = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-neigung]") : null
    if (aktiv && aktiv.el !== el) lasse()
    if (!el || wenigerBewegung()) return
    if (!aktiv) {
      aktiv = karten.get(el) ?? { el, zielX: 0, zielY: 0, x: 0, y: 0, vx: 0, vy: 0 }
      karten.set(el, aktiv)
    }
    const r = el.getBoundingClientRect()
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    // Große Karten kippen weniger, damit der Rand nicht weit ausschlägt
    const staerke = Math.min(7, 1500 / Math.max(r.width, r.height))
    aktiv.zielY = nx * staerke
    aktiv.zielX = -ny * staerke
    // In Pixeln, nicht in Prozent: Ein farbiger Kopf in der Kachel (data-buehne) rechnet mit denselben Werten
    el.style.setProperty("--licht-x", `${Math.round(e.clientX - r.left)}px`)
    el.style.setProperty("--licht-y", `${Math.round(e.clientY - r.top)}px`)
    starte()
  }

  const auf = { passive: true } as const
  window.addEventListener("pointermove", bewegt, auf)
  document.documentElement.addEventListener("pointerleave", lasse)
  return () => {
    window.removeEventListener("pointermove", bewegt)
    document.documentElement.removeEventListener("pointerleave", lasse)
    cancelAnimationFrame(bild)
    for (const k of karten.values()) k.el.style.transform = ""
  }
}
// ===== KI ENDE: Kacheln neigen sich zur Maus (ganze Datei) =====
