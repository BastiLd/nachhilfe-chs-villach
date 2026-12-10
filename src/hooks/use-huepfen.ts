import * as React from "react"

/**
 * Für kleine Zähler (ungelesen, offen, Treffer): Ändert sich der Wert, hüpft die Zahl einmal kurz.
 * Beim ersten Zeichnen bleibt sie still, damit nicht jede Seite beim Öffnen „zappelt“.
 * Das Hüpfen selbst steht in globals.css ([data-zaehler]) und entfällt bei „weniger Bewegung“.
 * Die Rückgabe auf das Element der Zahl legen, dazu den Wert als key (dann wird es bei jeder Änderung neu
 * eingesetzt und die Animation läuft erneut): `<span key={zahl} {...useHuepfen(zahl)}>`.
 */
export function useHuepfen(wert: unknown) {
  const [vorher, setVorher] = React.useState(wert)
  const [geaendert, setGeaendert] = React.useState(false)
  // Wert merken, während gezeichnet wird (kein Effekt): so springt die Zahl im selben Bild, in dem sie wechselt
  if (vorher !== wert) {
    setVorher(wert)
    setGeaendert(true)
  }
  return { "data-zaehler": geaendert ? "" : undefined }
}
