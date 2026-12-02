// Erzeugt die PNG-Symbole der App aus dem Logo (dieselben Formen wie src/components/app-logo.tsx):
//   public/icons/icon-192.png, icon-512.png, icon-maskierbar-512.png und src/app/apple-icon.png
// Aufruf: node scripts/logo-icons.cjs   (braucht „sharp“, das mit Next.js installiert wird)
const path = require("node:path")
const sharp = require("sharp")

const zeichen = `
  <path d="M20 20h44a10 10 0 0 1 10 10v24a10 10 0 0 1-10 10H40L26 76V64h-6A10 10 0 0 1 10 54V30a10 10 0 0 1 10-10Z" fill="#fff"/>
  <path d="M46 40h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-4v11L64 80H46a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10Z" fill="#F59B15"/>
  <path d="M19.5 34a7.5 7.5 0 1 1 11 6.6c-2.4 1.3-3.5 2.6-3.5 5.4" fill="none" stroke="#007987" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="27" cy="54.5" r="3.5" fill="#007987"/>
  <path d="M64 49v13" fill="none" stroke="#22303F" stroke-width="6.4" stroke-linecap="round"/>
  <circle cx="64" cy="71.5" r="3.7" fill="#22303F"/>`

/** rund: Eckenradius des Quadrats (0 = volle Fläche); mass: wie groß das Zeichen darin ist */
const svg = (rund, mass) => {
  const versatz = (100 - 100 * mass) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${rund}" fill="#32435D"/><g transform="translate(${versatz} ${versatz}) scale(${mass})">${zeichen}</g></svg>`
}

const wurzel = path.join(__dirname, "..")
const dateien = [
  ["public/icons/icon-192.png", 192, svg(24, 1)],
  ["public/icons/icon-512.png", 512, svg(24, 1)],
  // Maskierbar: Android schneidet selbst zu (Kreis, Tropfen …), darum volle Fläche und das Zeichen in der sicheren Mitte
  ["public/icons/icon-maskierbar-512.png", 512, svg(0, 0.68)],
  // iPhone rundet die Ecken selbst: volle Fläche ohne durchsichtige Ecken
  ["src/app/apple-icon.png", 180, svg(0, 0.86)],
]

Promise.all(dateien.map(([ziel, px, bild]) => sharp(Buffer.from(bild), { density: 600 }).resize(px, px).png().toFile(path.join(wurzel, ziel)))).then(() => console.log("Symbole geschrieben:", dateien.map((d) => d[0]).join(", ")))
