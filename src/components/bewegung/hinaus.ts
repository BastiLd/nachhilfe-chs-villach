// ===== KI START: Offener Chat gleitet hinaus (ganze Datei) =====
// Am Handy liegt ein offener Chat über der ganzen Seite. Beim Zurückgehen schiebt er sich nach rechts hinaus und gibt die
// Liste frei. Unterwegs ist nur eine Kopie: React entfernt das Original, sobald die neue Adresse da ist, einmal früher,
// einmal später. So ist die Bewegung immer gleich, und die Liste lässt sich schon währenddessen bedienen.

import { wenigerBewegung } from "@/components/bewegung/feder"
import { kopieVon } from "@/components/bewegung/kopie"

/** Kopie von `el` nach rechts aus dem Bildschirm schieben. Aufrufen, bevor `el` entfernt wird. */
export function hinausschieben(el: HTMLElement) {
  if (wenigerBewegung() || !el.offsetWidth) return
  const kopie = kopieVon(el)
  // Sonst käme die Kopie zuerst noch einmal herein
  kopie.style.animation = "none"
  kopie.style.pointerEvents = "none"
  document.body.append(kopie)
  // Das Original darunter sofort unsichtbar. Bliebe es doch stehen (Seitenwechsel abgebrochen), kommt es wieder zum Vorschein.
  el.style.opacity = "0"
  window.setTimeout(() => (el.style.opacity = ""), 1500)
  // Eine Kopie fängt überall oben an: gleich an dieselbe Stelle rollen
  const innen = kopie.querySelectorAll("*")
  el.querySelectorAll("*").forEach((e, i) => {
    if (e.scrollTop) innen[i].scrollTop = e.scrollTop
  })
  const lauf = kopie.animate([{ transform: "translateX(0)" }, { transform: "translateX(calc(100% + 48px))" }], { duration: 340, easing: "cubic-bezier(0.4, 0, 0.3, 1)", fill: "forwards" })
  lauf.onfinish = lauf.oncancel = () => kopie.remove()
}
// ===== KI ENDE: Offener Chat gleitet hinaus (ganze Datei) =====
