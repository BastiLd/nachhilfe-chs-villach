// Nimmt die zwei Bilder für den Handy-Film der Begrüßung auf (Schritt „So geht's“): die Tutoren-Übersicht und
// dieselbe Seite nach der Suche „Jakob“. Beide am Handy, hell, mit Beispieldaten. Die Bilder liegen danach in
// public/willkommen/. Dazu ein Bild der Startseite am Computer für die Anleitung „Als App installieren“
// (public/anleitung/computer-seite.webp). Neu aufnehmen, wenn sich das Aussehen dieser Seiten deutlich ändert.
// Das Skript sagt am Ende, wo Jakobs Karte im zweiten Bild sitzt: Dorthin tippt der Finger im Film
// (TIPP in src/components/willkommen/handy-film.tsx).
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
// Was im Film stört: das Band des Prototyps, wichtige Neuigkeiten, Meldungen, der Hilfe-Bot, das Zeichen von Next beim Entwickeln
const ohne = `aside[aria-label="Hinweis zum Prototyp"], aside[aria-label="Ungelesene Neuigkeit"], [data-sonner-toaster], [data-tour="bot"], nextjs-portal { display: none !important }`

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
  const karte = await seite.rechne(`(() => { const k = [...document.querySelectorAll("main h2, main h3, main p, main span")].find((e) => e.textContent.trim().startsWith("Jakob ")); if (!k) return null; const r = k.closest("li, article")?.getBoundingClientRect() ?? k.getBoundingClientRect(); return { x: Math.round(((r.left + r.width / 2) / 390) * 100), y: Math.round(((r.top + 66) / 844) * 100) } })()`)
  console.log("Jakobs Karte (Prozent von links und oben, für TIPP):", JSON.stringify(karte))
  await seite.schliessen()

  // Die Startseite am Computer, für das gezeichnete Browserfenster in src/components/installieren/computer-bild.tsx
  const computer = await chrome.neueSeite({ breite: 1240, hoehe: 740 })
  await computer.vorJedemLaden(`localStorage.setItem("nachhilfe-prototyp-v3", ${JSON.stringify(JSON.stringify(stand))}); localStorage.setItem("theme", "light")`)
  await computer.laden(adresse + "/")
  await computer.rechne(`document.head.insertAdjacentHTML("beforeend", ${JSON.stringify(`<style>${ohne}</style>`)})`)
  await computer.rechne("new Promise((r) => setTimeout(r, 2600))")
  // Die Figuren über der Karte tauchen erst nacheinander auf: Bewegungen gleich ans Ende stellen (endlose lassen das nicht zu)
  await computer.rechne("document.getAnimations().forEach((a) => { try { a.finish() } catch {} })")
  const roh = path.join(ziel, "computer-seite.png")
  await computer.bild(roh, { x: 0, y: 0, width: 1240, height: 740 })
  const datei = path.join(repo, "public/anleitung/computer-seite.webp")
  await sharp(roh).resize({ width: 820 }).webp({ quality: 78 }).toFile(datei)
  fs.rmSync(roh)
  console.log("computer-seite", Math.round(fs.statSync(datei).size / 1024), "KB")
  await computer.schliessen()
} finally {
  await chrome.schliessen()
}
