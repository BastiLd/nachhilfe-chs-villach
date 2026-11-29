// Exportiert alle Logo-Varianten als PDF (Vektor), SVG (Schrift in Pfade umgewandelt) und PNG (transparent).
// Aufruf: node export-logo.mjs <Zielordner>
import { chromium } from "../shots-tool/node_modules/playwright-core/index.mjs"
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { pathToFileURL } from "node:url"
import { signet, icon, wortBild, WORTMARKE_CSS, SCHRIFTEN_CSS, FARBEN } from "./logo.mjs"

const HIER = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1")
const ZIEL = path.resolve(process.argv[2] ?? path.join(HIER, "ausgabe", "logo"))
fs.mkdirSync(ZIEL, { recursive: true })
const basis = pathToFileURL(path.join(HIER, "schriften")).href

const SW = { links: "#000000", rechts: "#000000", mitte: "#FFFFFF" }
const GRAU = { links: "#6E6E6E", rechts: "#A6A6A6", mitte: "#141414" }
const NEG = { links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte }
const NEG_SW = { links: "#FFFFFF", rechts: "#FFFFFF", mitte: "#000000" }

const varianten = [
  { name: "nachhilfe-logo-quer-farbig", html: wortBild({ hoehe: 200 }) },
  { name: "nachhilfe-logo-quer-negativ", html: wortBild({ hoehe: 200, text: "#FFFFFF", unter: "#C9CBE3", farben: { mitte: "#FFFFFF" } }), dunkel: true },
  { name: "nachhilfe-logo-quer-schwarz", html: wortBild({ hoehe: 200, text: "#000000", unter: "#000000", farben: SW }) },
  { name: "nachhilfe-logo-quer-graustufen", html: wortBild({ hoehe: 200, text: "#141414", unter: "#6E6E6E", farben: GRAU }) },
  { name: "nachhilfe-logo-hoch-farbig", html: wortBild({ art: "hoch", hoehe: 200 }) },
  { name: "nachhilfe-logo-hoch-negativ", html: wortBild({ art: "hoch", hoehe: 200, text: "#FFFFFF", unter: "#C9CBE3", farben: { mitte: "#FFFFFF" } }), dunkel: true },
  { name: "nachhilfe-signet-farbig", html: signet({ groesse: 400 }) },
  { name: "nachhilfe-signet-negativ", html: signet({ groesse: 400, ...NEG }), dunkel: true },
  { name: "nachhilfe-signet-schwarz", html: signet({ groesse: 400, ...SW }) },
  { name: "nachhilfe-signet-weiss", html: signet({ groesse: 400, ...NEG_SW }), dunkel: true },
  { name: "nachhilfe-signet-graustufen", html: signet({ groesse: 400, ...GRAU }) },
  { name: "nachhilfe-app-icon", html: icon({ groesse: 512, grund: FARBEN.indigo, links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 }) },
  { name: "nachhilfe-favicon", html: icon({ groesse: 512, grund: FARBEN.tinte, links: FARBEN.indigo, rechts: FARBEN.orange, mitte: "#FFFFFF", rund: 24 }) },
]

const browser = await chromium.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
for (const v of varianten) {
  const html = `<!doctype html><meta charset=utf-8><style>${SCHRIFTEN_CSS(basis)}${WORTMARKE_CSS}
    html,body{margin:0;background:transparent} #l{display:inline-block;padding:0}</style><div id=l>${v.html}</div>`
  fs.writeFileSync(path.join(HIER, "_export.html"), html)
  await page.goto(pathToFileURL(path.join(HIER, "_export.html")).href)
  await page.evaluate(() => document.fonts.ready)
  const box = await page.locator("#l").boundingBox()
  const b = Math.ceil(box.width), h = Math.ceil(box.height)
  // PNG transparent, 4-fach (für Druck und Präsentation)
  await page.setViewportSize({ width: b, height: h })
  await page.locator("#l").screenshot({ path: path.join(ZIEL, `${v.name}.png`), omitBackground: true, scale: "device" })
  const p2 = await browser.newPage({ viewport: { width: b, height: h }, deviceScaleFactor: 4 })
  await p2.goto(pathToFileURL(path.join(HIER, "_export.html")).href)
  await p2.evaluate(() => document.fonts.ready)
  await p2.locator("#l").screenshot({ path: path.join(ZIEL, `${v.name}.png`), omitBackground: true })
  // PDF (Vektor) genau in Logogröße
  await p2.pdf({ path: path.join(ZIEL, `${v.name}.pdf`), width: `${b}px`, height: `${h}px`, printBackground: false, pageRanges: "1" })
  await p2.close()
  await page.setViewportSize({ width: 1600, height: 900 })
  console.log("ok", v.name, b, "×", h)
}
browser.close().catch(() => {})

// SVG mit Schrift als Pfade (aus dem Vektor-PDF)
execFileSync("python", [path.join(HIER, "pdf-zu-svg.py"), ZIEL], { stdio: "inherit" })
process.exit(0)
