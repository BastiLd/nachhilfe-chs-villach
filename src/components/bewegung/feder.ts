// Die Federn der App für Animationen aus JavaScript (Web Animations). Die Kurven stehen nur einmal, in globals.css
// (--feder, --feder-weich, --feder-wackel, --feder-satt). `var(…)` darf in `easing` nicht stehen, darum wird der
// fertige Wert hier ausgelesen und gemerkt.

export type FederName = "feder" | "feder-weich" | "feder-wackel" | "feder-satt"

const gemerkt = new Map<FederName, string>()

/** Kurve als fertiger Text für `element.animate(…, { easing })`. Nur im Browser aufrufen (Effekte, Handler). */
export function feder(name: FederName): string {
  const da = gemerkt.get(name)
  if (da) return da
  const wert = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
  // Sicherheitsnetz: Kennt der Browser die Kurve nicht, wirft `animate` einen Fehler. Dann lieber schlicht auslaufen.
  const kurve = wert && CSS.supports("transition-timing-function", wert) ? wert : "ease-out"
  gemerkt.set(name, kurve)
  return kurve
}

/** Ist am Gerät „weniger Bewegung“ eingestellt? Für Handler und Effekte; in Bauteilen den Hook `useWenigerBewegung` nehmen. */
export const wenigerBewegung = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
