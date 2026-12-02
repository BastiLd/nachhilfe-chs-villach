// Logo „Nachhilfe CHS Villach“: zwei Sprechblasen auf dem Dunkelblau der CHS. Die weiße fragt („?“),
// die orange antwortet („!“), so wie in einem Chat. Dieselben Formen wie in der App
// (src/components/app-logo.tsx, src/app/icon.svg, scripts/logo-icons.cjs, Lehrer-Blatt in src/lib/blatt-pdf.ts).
// Alle Formen sind reine Vektoren (Pfade und Kreise), keine Pixel und keine Schrift.

export const FARBEN = {
  // Die vier Farben der CHS Villach, je eine für einen Schulzweig
  blau: "#32435D", // Mode
  tuerkis: "#008C9D", // Wirtschaft
  rot: "#E74131", // Medien
  orange: "#F59D15", // Kunst
  // Grundfarben der App
  marke: "#007987", // Türkis für Knöpfe, Links und Fokus: eine Spur dunkler, damit weiße Schrift darauf lesbar ist
  tinte: "#22303F",
  gedaempft: "#56616E",
  papier: "#F3F4F6",
  linie: "#DCE0E5",
  weiss: "#FFFFFF",
}

/** Die Formen im Raster 100 × 100 */
export const FORM = {
  quadrat: "M24 0H76A24 24 0 0 1 100 24V76A24 24 0 0 1 76 100H24A24 24 0 0 1 0 76V24A24 24 0 0 1 24 0Z",
  frage: "M20 20h44a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64h-6A10 10 0 0 1 10 54V30a10 10 0 0 1 10-10Z",
  antwort: "M46 40h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-4v11L64 80H46a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10Z",
  fragezeichen: "M19.5 34a7.5 7.5 0 1 1 11 6.6c-2.4 1.3-3.5 2.6-3.5 5.4",
  rufzeichen: "M64 49v13",
}
// Die feine helle Kante hält das Zeichen auch auf dunklem Grund zusammen (wie in der App)
const KANTE = "M24 1H76A23 23 0 0 1 99 24V76A23 23 0 0 1 76 99H24A23 23 0 0 1 1 76V24A23 23 0 0 1 24 1Z"
// Für die einfarbigen Fassungen: die Frage-Blase ohne das Stück unter der Antwort-Blase, mit einer Fuge von 2,5
// (die Antwort-Blase um 2,5 vergrößert und ausgeschnitten; Schnitt mit dem Schwänzchen bei x 33,5 / y 69,57)
const FRAGE_FREI = "M20 20H64A10 10 0 0 1 74 30V37.5H46A12.5 12.5 0 0 0 33.5 50V69.57L26 76V64H20A10 10 0 0 1 10 54V30A10 10 0 0 1 20 20Z"

/**
 * Die Varianten des Zeichens. Mehrfarbig: Flächen einzeln. Einfarbig (schwarz, weiß): eine Farbe, die Blasen sind
 * ausgespart (dort scheint der Grund durch), eine schmale Fuge trennt die beiden Blasen. Reine Pfade ohne Maske,
 * damit PDF und SVG überall Vektor bleiben.
 */
export const VARIANTEN = {
  farbig: { grund: FARBEN.blau, frage: FARBEN.weiss, antwort: FARBEN.orange, fz: FARBEN.tuerkis, rz: FARBEN.tinte, kante: 0.16 },
  negativ: { grund: FARBEN.blau, frage: FARBEN.weiss, antwort: FARBEN.orange, fz: FARBEN.tuerkis, rz: FARBEN.tinte, kante: 0.3 },
  graustufen: { grund: "#414141", frage: "#FFFFFF", antwort: "#A6A6A6", fz: "#606060", rz: "#2E2E2E", kante: 0 },
  schwarz: { einfarbig: "#000000" },
  weiss: { einfarbig: "#FFFFFF" },
}

/** Inhalt des Zeichens (ohne <svg>) im Raster 100 × 100 */
export function zeichenInnen(variante = "farbig") {
  const v = typeof variante === "string" ? VARIANTEN[variante] : variante
  if (v.einfarbig) {
    const f = v.einfarbig
    return `<path fill="${f}" fill-rule="evenodd" d="${FORM.quadrat} ${FRAGE_FREI} ${FORM.antwort}"/>
  <path d="${FORM.fragezeichen}" fill="none" stroke="${f}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="27" cy="54.5" r="3.5" fill="${f}"/>
  <path d="${FORM.rufzeichen}" fill="none" stroke="${f}" stroke-width="6.4" stroke-linecap="round"/>
  <circle cx="64" cy="71.5" r="3.7" fill="${f}"/>`
  }
  return `<path d="${FORM.quadrat}" fill="${v.grund}"/>
  ${v.kante ? `<path d="${KANTE}" fill="none" stroke="#fff" stroke-opacity="${v.kante}" stroke-width="2"/>` : ""}
  <path d="${FORM.frage}" fill="${v.frage}"/>
  <path d="${FORM.antwort}" fill="${v.antwort}"/>
  <path d="${FORM.fragezeichen}" fill="none" stroke="${v.fz}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="27" cy="54.5" r="3.5" fill="${v.fz}"/>
  <path d="${FORM.rufzeichen}" fill="none" stroke="${v.rz}" stroke-width="6.4" stroke-linecap="round"/>
  <circle cx="64" cy="71.5" r="3.7" fill="${v.rz}"/>`
}

/** Das Zeichen als <svg> (App-Icon, Favicon, Signet: überall dasselbe Zeichen) */
export function zeichen({ variante = "farbig", groesse = 100, titel = "Nachhilfe CHS Villach" } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${groesse}" height="${groesse}" role="img" aria-label="${titel}">
  ${zeichenInnen(variante)}
</svg>`
}

/**
 * Wort-Bild-Marke als HTML: Zeichen, „Nachhilfe“ und „CHS Villach“ in Open Sans (wie in der App).
 * art: "quer" (Zeichen links) oder "hoch" (Zeichen oben). Beim Export wird die Schrift in Pfade umgewandelt.
 */
export function wortBild({ art = "quer", variante = "farbig", text = FARBEN.tinte, unter = FARBEN.gedaempft, hoehe = 120 } = {}) {
  const s = zeichen({ variante, groesse: hoehe })
  const wort = `<span class="wm-wort" style="color:${text}">Nachhilfe</span>`
  const ort = `<span class="wm-ort" style="color:${unter}">CHS Villach</span>`
  return `<div class="wm wm-${art}" style="--h:${hoehe}px">${s}<div class="wm-text">${wort}${ort}</div></div>`
}

/** Farben der Schrift je Variante (für Logo-Dateien und Styleguide gleich) */
export const SCHRIFT_FARBEN = {
  farbig: { text: FARBEN.tinte, unter: FARBEN.gedaempft },
  negativ: { text: "#FFFFFF", unter: "#C9D3E0" },
  schwarz: { text: "#000000", unter: "#000000" },
  graustufen: { text: "#2E2E2E", unter: "#6E6E6E" },
  weiss: { text: "#FFFFFF", unter: "#FFFFFF" },
}

/** CSS für die Wort-Bild-Marke (Abstände in Teilen der Zeichenhöhe, damit alles mitwächst) */
export const WORTMARKE_CSS = `
.wm { display: inline-flex; align-items: center; line-height: 1 }
.wm svg { display: block; flex: none }
.wm-quer { gap: calc(var(--h) * .2) }
.wm-hoch { flex-direction: column; gap: calc(var(--h) * .16) }
.wm-text { display: flex; flex-direction: column; gap: calc(var(--h) * .08) }
.wm-hoch .wm-text { align-items: center }
.wm-wort { font-family: "Open Sans"; font-weight: 800; font-size: calc(var(--h) * .5); letter-spacing: -.025em; line-height: .86; white-space: nowrap }
.wm-ort { font-family: "Open Sans"; font-weight: 700; font-size: calc(var(--h) * .155); letter-spacing: .22em; text-transform: uppercase; line-height: 1; padding-left: .04em; white-space: nowrap }
`

const LATIN = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"
const LATIN_EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF"

/** Die Schriftdateien im Ordner schriften/ (basis = file-Adresse dieses Ordners) */
export const SCHRIFTEN_CSS = (basis) => `
@font-face { font-family: "Open Sans"; font-weight: 300 800; src: url("${basis}/opensans-latin.woff2") format("woff2"); unicode-range: ${LATIN} }
@font-face { font-family: "Open Sans"; font-weight: 300 800; src: url("${basis}/opensans-latin-ext.woff2") format("woff2"); unicode-range: ${LATIN_EXT} }
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; font-stretch: 75% 100%; src: url("${basis}/bricolage-latin.woff2") format("woff2"); unicode-range: ${LATIN} }
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; font-stretch: 75% 100%; src: url("${basis}/bricolage-latin-ext.woff2") format("woff2"); unicode-range: ${LATIN_EXT} }
@font-face { font-family: "Plus Jakarta Sans"; font-weight: 200 800; src: url("${basis}/jakarta-latin.woff2") format("woff2"); unicode-range: ${LATIN} }
@font-face { font-family: "Plus Jakarta Sans"; font-weight: 200 800; src: url("${basis}/jakarta-latin-ext.woff2") format("woff2"); unicode-range: ${LATIN_EXT} }
@font-face { font-family: "Eszett"; src: local("Segoe UI"), local("Arial"); font-weight: 100 550; unicode-range: U+00DF }
@font-face { font-family: "Eszett"; src: local("Segoe UI Bold"), local("Arial Bold"); font-weight: 551 900; unicode-range: U+00DF }
`

/** Welche Schriftdatei zu welcher Familie gehört (für die Umwandlung in Pfade) */
export const SCHRIFT_DATEIEN = {
  "Open Sans": ["opensans-latin.woff2", "opensans-latin-ext.woff2"],
  "Bricolage Grotesque": ["bricolage-latin.woff2", "bricolage-latin-ext.woff2"],
  "Plus Jakarta Sans": ["jakarta-latin.woff2", "jakarta-latin-ext.woff2"],
}
