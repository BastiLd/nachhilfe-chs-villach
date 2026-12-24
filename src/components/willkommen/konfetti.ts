// ===== KI START: Konfetti zum Abschluss (ganze Datei) =====
// Ein kurzer Konfetti-Wurf, wenn die Begrüßung fertig ist („Los geht’s“) und bei großen Erfolgen in der App
// (bewegung/jubel.ts). Er läuft bewusst außerhalb von React
// in einer eigenen Ebene am <body>: Next hält die Begrüßung nach dem Wechsel in die App unsichtbar bereit,
// darum fliegt das Konfetti über der Startseite zu Ende und räumt sich danach selbst weg.
// Nur transform und opacity werden animiert (Web Animations API, läuft auf der Grafikkarte).
// Die Flugbahn ist ein Wurf mit Luftwiderstand: erst schnell nach oben, dann langsam flatternd nach unten.
// Jedes Stück dreht sich dabei in 3D um eine schräge Achse, so wirkt es wie echtes Papier.
// „Weniger Bewegung“ am Gerät: kein Konfetti.

const FARBEN = ["#007987", "#F59D15", "#22A86A", "#F6C945", "#F27BA0", "#6CB4FF", "#22303F"]

/** Luftwiderstand (1/s) und Sinkgeschwindigkeit (px/s): bestimmen, wie lange das Papier „schwebt“ */
const WIDERSTAND = 2.6
const SINKEN = 420

/** Wirft Konfetti aus einem Element (z. B. dem gedrückten Knopf). Nur aus Klick-Handlern aufrufen. */
export function konfetti(quelle: Element, anzahl = 36) {
  if (typeof window === "undefined" || typeof Element.prototype.animate !== "function") return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const box = quelle.getBoundingClientRect()
  const x0 = box.left + box.width / 2
  const y0 = box.top + box.height / 3

  const ebene = document.createElement("div")
  ebene.setAttribute("aria-hidden", "true")
  ebene.style.cssText = "position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden"
  document.body.appendChild(ebene)

  let offen = anzahl
  const weg = (teil: HTMLElement) => {
    teil.remove()
    offen -= 1
    if (offen === 0) ebene.remove()
  }

  for (let i = 0; i < anzahl; i++) {
    const rund = i % 5 === 0
    const breite = rund ? 8 : 7 + Math.random() * 4
    const hoehe = rund ? 8 : 11 + Math.random() * 6
    const teil = document.createElement("span")
    teil.style.cssText = `position:absolute;left:${x0 - breite / 2}px;top:${y0 - hoehe / 2}px;width:${breite}px;height:${hoehe}px;border-radius:${rund ? "50%" : "2px"};background:${FARBEN[i % FARBEN.length]};will-change:transform,opacity`
    ebene.appendChild(teil)

    // Wurf im Fächer nach oben (±42° um die Senkrechte)
    const winkel = ((-90 + (Math.random() * 2 - 1) * 42) * Math.PI) / 180
    const tempo = 850 + Math.random() * 650
    const vx = Math.cos(winkel) * tempo
    const vy = Math.sin(winkel) * tempo
    const dauer = 1.7 + Math.random() * 0.8
    const pendel = 6 + Math.random() * 10
    const takt = 5 + Math.random() * 4
    const kipp = (Math.random() < 0.5 ? -1 : 1) * (540 + Math.random() * 720)
    const dreh = (Math.random() * 2 - 1) * 360
    const achse = `${(Math.random() * 2 - 1).toFixed(2)}, 1, ${(Math.random() * 0.6).toFixed(2)}`

    // Bahn mit linearem Luftwiderstand: v(t) nähert sich der Sinkgeschwindigkeit, seitlich bremst die Luft
    const bilder: Keyframe[] = []
    const schritte = 18
    for (let s = 0; s <= schritte; s++) {
      const anteil = s / schritte
      const t = anteil * dauer
      const gebremst = 1 - Math.exp(-WIDERSTAND * t)
      const x = (vx / WIDERSTAND) * gebremst + Math.sin(t * takt) * pendel * Math.min(1, t * 2)
      const y = SINKEN * t + ((vy - SINKEN) / WIDERSTAND) * gebremst
      bilder.push({
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(dreh * anteil).toFixed(1)}deg) rotate3d(${achse}, ${(kipp * anteil).toFixed(1)}deg)`,
        // Taucht aus dem Knopf auf, ist dann voll da und verblasst im letzten Viertel
        opacity: s === 0 ? 0 : anteil < 0.72 ? 1 : Math.max(0, (1 - anteil) / 0.28),
      })
    }
    // fill "backwards": Während der kleinen Verzögerung steht das Stück schon unsichtbar am Start
    const flug = teil.animate(bilder, { duration: dauer * 1000, delay: Math.random() * 90, easing: "linear", fill: "backwards" })
    flug.onfinish = () => weg(teil)
    flug.oncancel = () => weg(teil)
  }
}

/**
 * Ein Papierflieger hebt vom Knopf ab, zieht einen Bogen und fliegt oben rechts aus dem Bild: „Los geht’s“.
 * Wie das Konfetti läuft er in einer eigenen Ebene am <body> und damit über der Startseite zu Ende.
 * „Weniger Bewegung“ am Gerät: kein Flieger. Nur aus Klick-Handlern aufrufen.
 */
export function papierflieger(quelle: Element) {
  if (typeof window === "undefined" || typeof Element.prototype.animate !== "function") return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const box = quelle.getBoundingClientRect()
  const x0 = box.left + box.width / 2
  const y0 = box.top + box.height / 2
  const ebene = document.createElement("div")
  ebene.setAttribute("aria-hidden", "true")
  ebene.style.cssText = "position:fixed;inset:0;z-index:2147483001;pointer-events:none;overflow:hidden"
  const flieger = document.createElement("div")
  flieger.style.cssText = `position:absolute;left:${x0 - 24}px;top:${y0 - 24}px;width:48px;height:48px;will-change:transform;filter:drop-shadow(0 6px 6px rgb(34 48 63 / 0.25))`
  // Die Spitze des Fliegers zeigt im Bild nach rechts oben
  flieger.innerHTML =
    '<svg viewBox="0 0 48 48" width="48" height="48"><path d="M4 22 44 5 31 43 22 28Z" fill="#fff" stroke="#22303F" stroke-width="2.2" stroke-linejoin="round"/><path d="M44 5 22 28v12l5-8" fill="#dfe6ee" stroke="#22303F" stroke-width="2.2" stroke-linejoin="round"/></svg>'
  ebene.appendChild(flieger)
  document.body.appendChild(ebene)

  // Bahn: eine Kurve vom Knopf erst nach links oben, dann weit nach rechts oben hinaus (Zielpunkte relativ zum Start)
  const mitte = { x: -Math.min(200, window.innerWidth * 0.4), y: -Math.min(280, window.innerHeight * 0.32) }
  const ziel = { x: window.innerWidth - x0 + 90, y: -y0 - 90 }
  const bilder: Keyframe[] = []
  const schritte = 24
  for (let i = 0; i <= schritte; i++) {
    const t = i / schritte
    const x = 2 * (1 - t) * t * mitte.x + t * t * ziel.x
    const y = 2 * (1 - t) * t * mitte.y + t * t * ziel.y
    // Die Nase folgt der Flugrichtung (im Bild zeigt sie schon 43° nach oben)
    const dx = 2 * (1 - t) * mitte.x + 2 * t * (ziel.x - mitte.x)
    const dy = 2 * (1 - t) * mitte.y + 2 * t * (ziel.y - mitte.y)
    const winkel = (Math.atan2(dy, dx) * 180) / Math.PI + 43
    bilder.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${winkel.toFixed(1)}deg) scale(${(0.6 + 0.9 * t).toFixed(2)})`, opacity: i === 0 ? 0 : 1, offset: t })
  }
  flieger.animate(bilder, { duration: 1500, easing: "cubic-bezier(0.4, 0, 0.3, 1)", fill: "forwards" }).onfinish = () => ebene.remove()
}
// ===== KI ENDE: Konfetti zum Abschluss (ganze Datei) =====
