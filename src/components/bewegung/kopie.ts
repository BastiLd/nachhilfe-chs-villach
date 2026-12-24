/**
 * Kopie eines Elements, die nur noch fürs Auge da ist (etwas gleitet oder blendet hinaus, das React schon entfernt hat):
 * nicht bedienbar, für Screenreader unsichtbar, wird nicht gedruckt.
 */
export function kopieVon(el: HTMLElement): HTMLElement {
  const kopie = el.cloneNode(true) as HTMLElement
  // Keine doppelten Kennungen auf der Seite. In Zeichnungen (Avatare) müssen sie bleiben: Dort zeigen Verläufe und
  // Masken darauf, ohne sie wäre die Figur blass und ohne Haare.
  for (const k of [kopie, ...kopie.querySelectorAll("[id]:not(svg *), [name]")]) {
    k.removeAttribute("id")
    k.removeAttribute("name")
  }
  kopie.inert = true
  kopie.setAttribute("aria-hidden", "true")
  kopie.classList.add("nicht-drucken")
  return kopie
}
