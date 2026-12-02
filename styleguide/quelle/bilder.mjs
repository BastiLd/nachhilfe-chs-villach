// Erzeugt die Bilder, die der Styleguide braucht, im Ordner bilder/ (nicht im Repository):
//   fig0.png … fig5.png   Figuren der App (aus den Quelldateien, mit scripts/figuren-bild.cjs)
//   01-start-computer.jpg, 01-start-handy.jpg, 04-tutoren-filter-handy.jpg   Screenshots der App
// Für die Screenshots muss die App laufen (npm run dev, sonst Adresse mit APP_ADRESSE angeben).
// Aufruf: node bilder.mjs
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { fileURLToPath } from "node:url"
import { starteChrome } from "./chrome.mjs"

const HIER = path.dirname(fileURLToPath(import.meta.url))
const PROJEKT = path.resolve(HIER, "..", "..")
const ZIEL = path.join(HIER, "bilder")
const APP = process.env.APP_ADRESSE ?? "http://localhost:3000"
fs.mkdirSync(ZIEL, { recursive: true })
const sharp = createRequire(path.join(PROJEKT, "package.json"))("sharp")

// Figuren: je eine winkende Figur (Lena, Bastian, Andrea, Petra, Paul, Selina) auf ihrer Pastellfarbe
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "styleguide-figuren-"))
for (let i = 0; i < 6; i++) {
  const roh = path.join(tmp, `roh${i}.png`)
  execFileSync(process.execPath, [path.join(PROJEKT, "scripts", "figuren-bild.cjs"), "personen-ganz", roh, `--ab=${i}`, "--max=1", "--spalten=1", "--ohneText=1", "--mass=3"], { stdio: "ignore" })
  // Das Skript legt 10 px weißen Rand um die Kachel: abschneiden
  const { width, height } = await sharp(roh).metadata()
  await sharp(roh).extract({ left: 10, top: 10, width: width - 20, height: height - 20 }).toFile(path.join(ZIEL, `fig${i}.png`))
  console.log("Figur", i)
}
fs.rmSync(tmp, { recursive: true, force: true })

// Screenshots: Testperson Lena nach der Begrüßung (Führung schon gesehen), helles Aussehen.
// Das Prototyp-Band und das Next.js-Symbol beim Entwickeln gehören nicht zur App und bleiben weg, ebenso die
// kurze Meldung über neue Neuigkeiten (sie würde den Seitenkopf verdecken).
const STAND = {
  version: 3,
  nurSchueler: false,
  begruesst: true,
  plattform: {},
  entwuerfe: {},
  avatare: {},
  eigeneKleidung: {},
  einstellungen: {},
  privatsphaere: {},
  kenntnisnahme: { "lena-moser": { version: "2026-12", am: "2026-12-02T12:00", ab14: true, einwilligung: { foto: true, statistik: true } } },
  aenderungen: {},
  neu: {},
  geloescht: {},
  fotosStandardNeu: true,
  tourGesehen: true,
}
const VORBEREITEN = `
  try { localStorage.setItem("nachhilfe-prototyp-v3", ${JSON.stringify(JSON.stringify(STAND))}); localStorage.setItem("theme", "light") } catch {}
  document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style")
    s.textContent = 'nextjs-portal, aside[aria-label="Hinweis zum Prototyp"], [data-sonner-toaster] { display: none !important }'
    document.head.appendChild(s)
  })
`
const aufnahmen = [
  { datei: "01-start-computer.jpg", adresse: "/", breite: 1440, hoehe: 900, skalierung: 1.5 },
  { datei: "01-start-handy.jpg", adresse: "/", breite: 375, hoehe: 812, skalierung: 3, mobil: true },
  { datei: "04-tutoren-filter-handy.jpg", adresse: "/tutoren?fach=Mathematik", breite: 375, hoehe: 812, skalierung: 3, mobil: true },
]
const chrome = await starteChrome()
for (const a of aufnahmen) {
  const seite = await chrome.neueSeite({ breite: a.breite, hoehe: a.hoehe, skalierung: a.skalierung, mobil: a.mobil })
  await seite.vorJedemLaden(VORBEREITEN)
  await seite.laden(APP + a.adresse)
  // Karten und Listen erscheinen mit einer kleinen Bewegung: abwarten
  await seite.rechne("new Promise((ok) => setTimeout(ok, 2500))")
  await seite.bild(path.join(ZIEL, a.datei), { x: 0, y: 0, width: a.breite, height: a.hoehe }, { format: "jpeg", qualitaet: 86 })
  await seite.schliessen()
  console.log("Screenshot", a.datei)
}
await chrome.schliessen()
