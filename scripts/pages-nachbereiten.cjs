// Nach `next build` mit PAGES_BASIS (statischer Export für GitHub Pages):
// 1. Next legt die Vorab-Lade-Dateien in Unterordnern ab (out/tutoren/__next.X/tutoren/__PAGE__.txt),
//    der Browser fragt sie aber mit Punkten an (out/tutoren/__next.X.tutoren.__PAGE__.txt).
//    Das Skript legt diese Namen als Kopie daneben, damit es keine 404-Fehler gibt.
// 2. `.nojekyll`, damit GitHub Pages Ordner mit „_“ am Anfang (z. B. `_next`) nicht weglässt.
const fs = require("node:fs")
const path = require("node:path")

const OUT = path.join(__dirname, "..", "out")
if (!fs.existsSync(OUT)) {
  console.error("Kein out/-Ordner. Zuerst bauen: PAGES_BASIS=/name npx next build")
  process.exit(1)
}

let kopien = 0
function geh(ordner) {
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const voll = path.join(ordner, e.name)
    if (!e.isDirectory()) continue
    if (e.name.startsWith("__next.")) {
      // Alle Dateien darunter flach mit Punkten neben den Ordner legen
      const flach = (sub, teile) => {
        for (const f of fs.readdirSync(sub, { withFileTypes: true })) {
          const p = path.join(sub, f.name)
          if (f.isDirectory()) flach(p, [...teile, f.name])
          else {
            const ziel = path.join(ordner, [e.name, ...teile, f.name].join("."))
            if (!fs.existsSync(ziel)) {
              fs.copyFileSync(p, ziel)
              kopien++
            }
          }
        }
      }
      flach(voll, [])
    } else if (e.name !== "_next") geh(voll)
  }
}
geh(OUT)
fs.writeFileSync(path.join(OUT, ".nojekyll"), "")
console.log(`Fertig: ${kopien} Vorab-Lade-Dateien ergänzt, .nojekyll angelegt.`)
