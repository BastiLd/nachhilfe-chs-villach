// ===== KI START: Atem der Figuren (ganze Datei) =====
// Lebendige Figuren heben und senken im Ruhezustand ganz leicht den Oberkörper: ein bis zwei Bildpunkte in knapp zwei
// Sekunden. Neu gemalt wird erst, wenn sich dabei wieder ein Siebtel Bildpunkt getan hat (vier bis zwölf Mal in der
// Sekunde), das Auge sieht keinen Unterschied. Mit 60 Bildern in der Sekunde müsste der Browser die Figur und was mit ihr
// in einer Ebene liegt ununterbrochen neu malen, das kostet am Handy Akku. Ein Taktgeber reicht für alle Figuren. Wer
// nicht zu sehen ist, setzt aus; ohne sichtbare Figur steht der Takt still.
// Nicht für „Weniger Bewegung“: Das prüft, wer hier anmeldet (avatar-figure.tsx).

import { animate } from "motion/react"

/** Kleinster Abstand zweier Bilder in ms */
const BILD = 80
/** Erst nach so vielen Bildpunkten Bewegung wird neu gemalt */
const STUFE = 0.15
/** So weit hebt sich der Oberkörper, in Einheiten der Zeichnung (viewBox) */
const HUB = 1.1
/** Einmal ein und aus, in ms. Jede Figur braucht ein wenig anders lang, sonst atmeten alle im Gleichschritt. */
const DAUER = [3600, 3950, 3400, 3780, 4100]

type Figur = {
  teile: Set<SVGGElement>
  seit: number
  dauer: number
  /** So hoch steht der Oberkörper gerade, in Einheiten der Zeichnung */
  hub: number
  /** STUFE in Einheiten der Zeichnung, je nach Größe der Figur am Bildschirm */
  stufe: number
  zuSehen: boolean
}

const figuren = new Map<Element, Figur>()
let nummer = 0
let uhr: ReturnType<typeof setInterval> | undefined
let auge: IntersectionObserver | undefined

const setze = (teil: SVGGElement, hub: number) => teil.setAttribute("transform", `translate(0 ${hub.toFixed(2)})`)

function schritt() {
  if (document.hidden) return
  const jetzt = performance.now()
  for (const f of figuren.values()) {
    if (!f.zuSehen) continue
    const genau = (HUB / 2) * (Math.cos(((jetzt - f.seit) / f.dauer) * 2 * Math.PI) - 1)
    const hub = Math.round(genau / f.stufe) * f.stufe
    if (hub === f.hub) continue
    f.hub = hub
    for (const teil of f.teile) setze(teil, hub)
  }
}

/** Taktgeber nur laufen lassen, solange eine Figur zu sehen ist */
function stelleUhr() {
  const noetig = [...figuren.values()].some((f) => f.zuSehen)
  if (noetig && !uhr) uhr = setInterval(schritt, BILD)
  if (!noetig && uhr) {
    clearInterval(uhr)
    uhr = undefined
  }
}

/** Lässt diesen Teil der Figur atmen. Teile derselben Figur bewegen sich gemeinsam. Gibt das Aufhören zurück. */
export function atme(teil: SVGGElement): () => void {
  const svg = teil.ownerSVGElement ?? teil
  auge ??= new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      const f = figuren.get(e.target)
      if (!f) continue
      f.zuSehen = e.isIntersecting
      if (e.isIntersecting && e.target instanceof SVGSVGElement) {
        const { width, height } = e.target.viewBox.baseVal
        const massstab = Math.min(e.boundingClientRect.width / width, e.boundingClientRect.height / height)
        if (massstab > 0) f.stufe = STUFE / massstab
      }
    }
    stelleUhr()
  })
  let figur = figuren.get(svg)
  if (!figur) {
    figur = { teile: new Set(), seit: performance.now(), dauer: DAUER[nummer++ % DAUER.length], hub: 0, stufe: STUFE, zuSehen: false }
    figuren.set(svg, figur)
    auge.observe(svg)
  }
  const f = figur
  f.teile.add(teil)
  return () => {
    f.teile.delete(teil)
    if (!f.teile.size) {
      figuren.delete(svg)
      auge?.unobserve(svg)
      stelleUhr()
    }
    // Die Figur geht los oder schläft ein: sanft zurück in die Ruhelage (ist sie schon weg, gibt es nichts zu tun)
    if (teil.isConnected && f.hub) animate(f.hub, 0, { duration: 0.3, ease: "easeOut", onUpdate: (hub) => setze(teil, hub) })
  }
}
// ===== KI ENDE: Atem der Figuren (ganze Datei) =====
