// Nimmt die drei Bilder für den Handy-Film der Begrüßung auf (Schritt „So geht's“): die Tutoren-Übersicht, dieselbe
// Seite nach der Suche „Jakob“ und „Meine Buchungen“. Alle am Handy, hell, mit Beispieldaten. Die Bilder liegen
// danach in public/willkommen/. Neu aufnehmen, wenn sich das Aussehen dieser Seiten deutlich ändert.
// Das Skript sagt am Ende, wo der Knopf „In Teams schreiben“ im zweiten Bild sitzt: Dorthin tippt der Finger im
// Film (TIPP in src/components/willkommen/handy-film.tsx).
//
// Aufruf (die App muss laufen, z. B. mit `npm run dev`):
//   node scripts/willkommen-film.mjs                      (nimmt http://localhost:3000)
//   node scripts/willkommen-film.mjs http://localhost:3300/nachhilfe-chs-villach
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { fileURLToPath, pathToFileURL } from "node:url"

const hier = path.dirname(fileURLToPath(import.meta.url))
const repo = path.join(hier, "..")
const adresse = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "")
const require = createRequire(path.join(repo, "package.json"))
const sharp = require("sharp")
const { starteChrome } = await import(pathToFileURL(path.join(repo, "styleguide/quelle/chrome.mjs")).href)

const ziel = path.join(repo, "public/willkommen")
fs.mkdirSync(ziel, { recursive: true })
// Stand im Browser: Begrüßung und Führung erledigt, Datenschutz bestätigt, Beispieldaten an
const k = { version: "2026-12", am: "2026-12-08T09:00", einwilligung: { foto: true, statistik: true } }
const stand = { version: 3, nurSchueler: false, begruesst: true, tourGesehen: true, plattform: { beispieldaten: true }, entwuerfe: {}, avatare: {}, eigeneKleidung: {}, einstellungen: {}, privatsphaere: {}, kenntnisnahme: { "lena-moser": k }, aenderungen: {}, neu: {}, geloescht: {}, fotosStandardNeu: true }
// Was im Film stört: das Band des Prototyps, Meldungen, der Hilfe-Bot, das Zeichen von Next beim Entwickeln
const ohne = `aside[aria-label="Hinweis zum Prototyp"], [data-sonner-toaster], [data-tour="bot"], nextjs-portal { display: none !important }`

const chrome = await starteChrome()
try {
  const seite = await chrome.neueSeite({ breite: 390, hoehe: 844, skalierung: 2, mobil: true })
  await seite.vorJedemLaden(`localStorage.setItem("nachhilfe-prototyp-v3", ${JSON.stringify(JSON.stringify(stand))}); localStorage.setItem("theme", "light")`)
  const foto = async (name) => {
    const roh = path.join(ziel, name + ".png")
    await seite.bild(roh, { x: 0, y: 0, width: 390, height: 844 })
    const datei = path.join(ziel, name + ".webp")
    await sharp(roh).resize({ width: 480 }).webp({ quality: 74 }).toFile(datei)
    fs.rmSync(roh)
    console.log(name, Math.round(fs.statSync(datei).size / 1024), "KB")
  }
  const oeffne = async (pfad) => {
    await seite.laden(adresse + pfad)
    await seite.rechne(`document.head.insertAdjacentHTML("beforeend", ${JSON.stringify(`<style>${ohne}</style>`)})`)
    await seite.rechne("new Promise((r) => setTimeout(r, 2600))")
  }
  await oeffne("/tutoren/")
  await foto("film-tutoren")
  // Suche „Jakob“: Das Feld bekommt den Text so, wie ihn auch Tippen setzen würde
  await seite.rechne(`(() => { const feld = document.querySelector('input[placeholder*="Namen"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(feld, "Jakob"); feld.dispatchEvent(new Event("input", { bubbles: true })) })()`)
  await seite.rechne("new Promise((r) => setTimeout(r, 1500))")
  await foto("film-jakob")
  const knopf = await seite.rechne(`(() => { const k = [...document.querySelectorAll("main a, main button")].find((e) => e.textContent.includes("In Teams schreiben")); if (!k) return null; const r = k.getBoundingClientRect(); return { x: Math.round(((r.left + r.width / 2) / 390) * 100), y: Math.round(((r.top + r.height / 2) / 844) * 100) } })()`)
  console.log("Knopf „In Teams schreiben“ (Prozent von links und oben):", JSON.stringify(knopf))
  await oeffne("/buchungen/")
  await foto("film-termin")
  await seite.schliessen()
} finally {
  await chrome.schliessen()
}
