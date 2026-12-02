// Exportiert alle Logo-Varianten als SVG (Schrift in Pfaden), PDF (Vektor) und PNG (durchsichtig, 4-fach).
// Aufruf: node export-logo.mjs <Zielordner>          (zum Beispiel: node export-logo.mjs ../logo)
// Braucht Chrome oder Edge (siehe chrome.mjs) und Python mit fontTools und brotli (siehe text-zu-pfad.py).
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"
import { starteChrome } from "./chrome.mjs"
import { zeichen, zeichenInnen, wortBild, SCHRIFT_FARBEN, SCHRIFT_DATEIEN, WORTMARKE_CSS, SCHRIFTEN_CSS } from "./logo.mjs"

const HIER = path.dirname(fileURLToPath(import.meta.url))
const ZIEL = path.resolve(process.argv[2] ?? path.join(HIER, "..", "logo"))
const SCHRIFTEN = path.join(HIER, "schriften")
const BAU = fs.mkdtempSync(path.join(os.tmpdir(), "logo-export-"))
fs.mkdirSync(ZIEL, { recursive: true })

const wort = (art, variante) => ({ art, variante, html: wortBild({ art, variante, hoehe: 200, ...SCHRIFT_FARBEN[variante] }) })
const varianten = [
  { name: "nachhilfe-logo-quer-farbig", ...wort("quer", "farbig") },
  { name: "nachhilfe-logo-quer-negativ", ...wort("quer", "negativ") },
  { name: "nachhilfe-logo-quer-schwarz", ...wort("quer", "schwarz") },
  { name: "nachhilfe-logo-quer-graustufen", ...wort("quer", "graustufen") },
  { name: "nachhilfe-logo-hoch-farbig", ...wort("hoch", "farbig") },
  { name: "nachhilfe-logo-hoch-negativ", ...wort("hoch", "negativ") },
  { name: "nachhilfe-signet-farbig", variante: "farbig", groesse: 400 },
  { name: "nachhilfe-signet-negativ", variante: "negativ", groesse: 400 },
  { name: "nachhilfe-signet-schwarz", variante: "schwarz", groesse: 400 },
  { name: "nachhilfe-signet-weiss", variante: "weiss", groesse: 400 },
  { name: "nachhilfe-signet-graustufen", variante: "graustufen", groesse: 400 },
  // App-Icon und Favicon sind dasselbe Zeichen, nur in der Größe, in der sie gebraucht werden
  { name: "nachhilfe-app-icon", variante: "farbig", groesse: 512 },
  { name: "nachhilfe-favicon", variante: "farbig", groesse: 64 },
].map((v) => ({ ...v, html: v.html ?? zeichen({ variante: v.variante, groesse: v.groesse }) }))

/** Misst im Browser: Größe des Logos, Lage des Zeichens und jeden Buchstaben mit Grundlinie */
const MESSEN = `(() => {
  const l = document.getElementById("l").getBoundingClientRect()
  const svg = document.querySelector("#l svg").getBoundingClientRect()
  const laeufe = [...document.querySelectorAll("#l .wm-wort, #l .wm-ort")].map((el) => {
    const st = getComputedStyle(el)
    const text = el.firstChild
    const marke = document.createElement("span")
    marke.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline"
    el.appendChild(marke)
    const grundlinie = marke.getBoundingClientRect().bottom - l.top
    marke.remove()
    const gross = st.textTransform === "uppercase"
    const zeichen = [...text.data].map((z, i) => {
      const r = document.createRange()
      r.setStart(text, i)
      r.setEnd(text, i + 1)
      return { z: gross ? z.toUpperCase() : z, x: r.getBoundingClientRect().left - l.left, y: grundlinie }
    })
    return { familie: st.fontFamily.split(",")[0].replace(/["']/g, "").trim(), gewicht: Number(st.fontWeight), groesse: parseFloat(st.fontSize), farbe: el.style.color, zeichen }
  })
  return { b: l.width, h: l.height, zeichen: { x: svg.left - l.left, y: svg.top - l.top, b: svg.width }, laeufe }
})()`

const hex = (farbe) => {
  const m = farbe.match(/\d+/g)
  return m ? `#${m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase()}` : farbe
}

const chrome = await starteChrome()
const messSeite = await chrome.neueSeite({ breite: 1600, hoehe: 900 })
for (const v of varianten) {
  const html = (seitenStil = "") => `<!doctype html><meta charset=utf-8><style>${SCHRIFTEN_CSS(pathToFileURL(SCHRIFTEN).href)}${WORTMARKE_CSS}
    html,body{margin:0;background:transparent} #l{display:inline-block;vertical-align:top} #l>svg{display:block} ${seitenStil}</style><div id=l>${v.html}</div>`
  const datei = path.join(BAU, `${v.name}.html`)
  fs.writeFileSync(datei, html())
  await messSeite.laden(pathToFileURL(datei).href)
  const m = await messSeite.rechne(MESSEN)
  const b = Math.ceil(m.b)
  const h = Math.ceil(m.h)

  // SVG: Zeichen als Formen, Schrift als Pfade
  let schrift = ""
  if (m.laeufe.length) {
    const eingabe = JSON.stringify({ ordner: SCHRIFTEN, dateien: SCHRIFT_DATEIEN, laeufe: m.laeufe.map((l) => ({ ...l, farbe: hex(l.farbe) })) })
    const aus = execFileSync("python", ["-P", path.join(HIER, "text-zu-pfad.py")], { input: eingabe, maxBuffer: 1 << 26 }).toString()
    schrift = JSON.parse(aus).pfade.join("\n  ")
  }
  const k = m.zeichen.b / 100
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}" width="${b}" height="${h}">
  <title>Nachhilfe CHS Villach</title>
  <g transform="translate(${+m.zeichen.x.toFixed(2)} ${+m.zeichen.y.toFixed(2)}) scale(${+k.toFixed(4)})">
  ${zeichenInnen(v.variante)}
  </g>
  ${schrift}
</svg>
`
  fs.writeFileSync(path.join(ZIEL, `${v.name}.svg`), svg)

  // PNG durchsichtig, 4-fach (für Word, PowerPoint, Social Media)
  const bildSeite = await chrome.neueSeite({ breite: b, hoehe: h, skalierung: 4, durchsichtig: true })
  await bildSeite.laden(pathToFileURL(datei).href)
  await bildSeite.bild(path.join(ZIEL, `${v.name}.png`), { x: 0, y: 0, width: b, height: h })
  // PDF (Vektor) genau in Logogröße, ohne Hintergrund
  fs.writeFileSync(datei, html(`@page{size:${b}px ${h}px;margin:0}`))
  await bildSeite.laden(pathToFileURL(datei).href)
  await bildSeite.pdf(path.join(ZIEL, `${v.name}.pdf`), { breiteMm: (b * 25.4) / 96, hoeheMm: (h * 25.4) / 96, hintergrund: false })
  await bildSeite.schliessen()
  console.log("ok", v.name, b, "×", h)
}
await chrome.schliessen()
fs.rmSync(BAU, { recursive: true, force: true })
