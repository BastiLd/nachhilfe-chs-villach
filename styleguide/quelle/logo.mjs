// Logo „Nachhilfe CHS Villach“: zwei Sprechblasen, Frage (Indigo) und Antwort (Orange).
// Wo sie sich überschneiden, entsteht Verstehen: die Schnittfläche ist die dritte Farbe.
// Alle Formen sind reine Vektoren (Kreise und Pfade), keine Pixel.

export const FARBEN = {
  indigo: "#5B5BF7",
  orange: "#FF7A45",
  tinte: "#1B1F3B",
  papier: "#FAF7F2",
  gedaempft: "#62667D",
  weiss: "#FFFFFF",
}

// Geometrie im Raster 100 × 100
const L = { cx: 41, cy: 41, r: 29 }
const R = { cx: 63, cy: 59, r: 25 }
// Schwänzchen: weich in den Kreis übergehend
const schwanzL = "M33 69.5 Q25 80 11 85 Q20 74 19.5 60 Z"
const schwanzR = "M75.5 81 Q82 87.5 90 89.5 Q85.5 81 86.5 70 Z"

const kreis = (k) => `M${k.cx - k.r} ${k.cy}a${k.r} ${k.r} 0 1 0 ${2 * k.r} 0a${k.r} ${k.r} 0 1 0 ${-2 * k.r} 0Z`
export const kreisL = kreis(L)
export const kreisR = kreis(R)
export const blaseL = `${kreisL} ${schwanzL}`
export const blaseR = `${kreisR} ${schwanzR}`
/** Blase = Kreis + Schwänzchen; nur das Schwänzchen bekommt runde Ecken */
const blase = (kreisPfad, schwanz, farbe) => `<path d="${kreisPfad}" fill="${farbe}"/><path d="${schwanz}" fill="${farbe}" stroke="${farbe}" stroke-width="2.4" stroke-linejoin="round"/>`
/** Die Schnittfläche beider Kreise als eigener Pfad (berechnete Schnittpunkte, keine Maske) */
export const linse = "M69.33 34.82A25 25 0 0 0 40.55 70A29 29 0 0 0 69.33 34.82Z"
const schnitt = (_id, farbe) => `<path d="${linse}" fill="${farbe}"/>`

let zaehler = 0
/**
 * Das Signet. f = { links, rechts, mitte }; Kontur = optionaler Umriss statt Füllung (Strichstärke).
 */
export function signet({ links = FARBEN.indigo, rechts = FARBEN.orange, mitte = FARBEN.tinte, groesse = 100, titel = "Nachhilfe CHS Villach" } = {}) {
  const id = `s${++zaehler}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${groesse}" height="${groesse}" role="img" aria-label="${titel}">
  ${blase(kreisL, schwanzL, links)}
  ${blase(kreisR, schwanzR, rechts)}
  ${schnitt(id, mitte)}
</svg>`
}

/** Icon / Favicon: Signet auf abgerundetem Quadrat (nicht ganz rund) */
export function icon({ grund = FARBEN.tinte, links = FARBEN.indigo, rechts = FARBEN.orange, mitte = FARBEN.weiss, groesse = 100, rund = 22 } = {}) {
  const id = `i${++zaehler}`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${groesse}" height="${groesse}" role="img" aria-label="Nachhilfe CHS Villach">
  <rect width="100" height="100" rx="${rund}" fill="${grund}"/>
  <g transform="translate(13 13) scale(.74)">
    ${blase(kreisL, schwanzL, links)}
    ${blase(kreisR, schwanzR, rechts)}
    ${schnitt(id, mitte)}
  </g>
</svg>`
}

/**
 * Wort-Bild-Marke als HTML (Schrift wird beim Export in Pfade umgewandelt).
 * art: "quer" (Signet links) oder "hoch" (Signet oben)
 */
export function wortBild({ art = "quer", text = FARBEN.tinte, unter = FARBEN.gedaempft, farben = {}, hoehe = 120 } = {}) {
  const s = signet({ ...farben, groesse: hoehe })
  const wort = `<span class="wm-wort" style="color:${text}">Nachhilfe</span>`
  const ort = `<span class="wm-ort" style="color:${unter}">CHS Villach</span>`
  if (art === "hoch") {
    return `<div class="wm wm-hoch" style="--h:${hoehe}px">${s}<div class="wm-text">${wort}${ort}</div></div>`
  }
  return `<div class="wm wm-quer" style="--h:${hoehe}px">${s}<div class="wm-text">${wort}${ort}</div></div>`
}

/** CSS für die Wort-Bild-Marke (Abstände in Teilen der Signethöhe, damit sie mitwächst) */
export const WORTMARKE_CSS = `
.wm { display: inline-flex; align-items: center; line-height: 1 }
.wm svg { display: block; flex: none }
.wm-quer { gap: calc(var(--h) * .2) }
.wm-hoch { flex-direction: column; gap: calc(var(--h) * .16) }
.wm-text { display: flex; flex-direction: column; gap: calc(var(--h) * .07) }
.wm-hoch .wm-text { align-items: center }
.wm-wort { font-family: "Bricolage Grotesque"; font-weight: 800; font-size: calc(var(--h) * .5); letter-spacing: -.02em; line-height: .9 }
.wm-ort { font-family: "Plus Jakarta Sans"; font-weight: 700; font-size: calc(var(--h) * .17); letter-spacing: .24em; text-transform: uppercase; padding-left: .08em }
`

export const SCHRIFTEN_CSS = (basis) => `
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; font-stretch: 75% 100%; src: url("${basis}/bricolage-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD }
@font-face { font-family: "Bricolage Grotesque"; font-weight: 200 800; font-stretch: 75% 100%; src: url("${basis}/bricolage-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF }
@font-face { font-family: "Plus Jakarta Sans"; font-weight: 200 800; src: url("${basis}/jakarta-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD }
@font-face { font-family: "Plus Jakarta Sans"; font-weight: 200 800; src: url("${basis}/jakarta-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF }
@font-face { font-family: "Eszett"; src: local("Segoe UI"), local("Arial"); font-weight: 100 550; unicode-range: U+00DF }
@font-face { font-family: "Eszett"; src: local("Segoe UI Bold"), local("Arial Bold"); font-weight: 551 900; unicode-range: U+00DF }
`
