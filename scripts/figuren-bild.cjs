// Prüfbilder der Avatar-Figuren: zeichnet die Figur direkt aus den Quelldateien (ohne laufenden Server)
// und legt viele Varianten nebeneinander in ein PNG. Gedacht zum genauen Hinschauen nach Änderungen
// an src/components/avatar/avatar-figure.tsx, src/lib/avatar-form.ts oder src/lib/avatar.ts.
//
// Aufruf:   node scripts/figuren-bild.cjs <satz> <ausgabe.png> [Optionen]
// Sätze:    personen-figur, personen-ganz (winkend), personen-buste, personen-kopf, zufall, frisuren,
//           gesichter, augen, brillen, huete, oberteile, hosen, outfits, vorschau, klein
// Optionen: --mass=3 (Vergrößerung)  --spalten=8  --filter=text  --ab=0 --max=n (Ausschnitt der Liste)
//           --ohneText=1 (ohne Beschriftung)  --dunkel=1 (dunkler Hintergrund)  --roh=datei.svg (erstes SVG speichern)
// Beispiel: node scripts/figuren-bild.cjs frisuren frisuren.png --mass=2 --spalten=8
const path = require("path")
const fs = require("fs")
const Module = require("module")

const projekt = path.resolve(__dirname, "..")
const [satzName, ausgabe, ...rest] = process.argv.slice(2)
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, "").split("=")))
const ts = require(path.join(projekt, "node_modules", "typescript"))
const sharp = require(path.join(projekt, "node_modules", "sharp"))

// "@/…" auf src/ legen und .ts/.tsx beim Laden übersetzen
const resolve = Module._resolveFilename
Module._resolveFilename = function (request, parent, ...r) {
  if (request.startsWith("@/")) request = path.join(projekt, "src", request.slice(2))
  if (!request.startsWith(".") && !path.isAbsolute(request) && parent && !parent.filename.includes("node_modules")) {
    // Pakete immer aus dem Projekt laden
    try {
      return resolve.call(this, request, { ...parent, paths: [path.join(projekt, "node_modules")], filename: path.join(projekt, "x.js") }, ...r)
    } catch {}
  }
  return resolve.call(this, request, parent, ...r)
}
for (const ext of [".ts", ".tsx"]) {
  require.extensions[ext] = (module, filename) => {
    const out = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
      fileName: filename,
    })
    module._compile(out.outputText, filename)
  }
}

const React = require(path.join(projekt, "node_modules", "react"))
const { renderToStaticMarkup } = require(path.join(projekt, "node_modules", "react-dom", "server"))
const A = require(path.join(projekt, "src", "lib", "avatar.ts"))
const { AvatarFigure } = require(path.join(projekt, "src", "components", "avatar", "avatar-figure.tsx"))

const hg = { minze: "#C7EEDD", pfirsich: "#FFDCC8", lila: "#DFD8FF", himmel: "#CFE6FF", butter: "#FFF0B8", rosa: "#FFD3DE" }
const basis = { ...A.standardAvatar, frisur: "kurz", haarfarbe: 1, oberteil: "shirt", hintergrund: "himmel" }
const mit = (t) => ({ ...basis, ...t })
const ids = ["lena-moser", "basti-klaus", "andrea-kofler", "petra-url", "paul-hafner", "selina-wutte", "jakob-wieser", "sophie-gruber", "elias-kogler", "hannah-pichler", "noah-steiner", "marie-ogris", "luca-wernig", "emma-sternig", "david-petschnig", "laura-tschernitz", "felix-hribernig", "anna-sabitzer", "tobias-url", "valentina-kropfitsch", "nina-ressmann", "timo-krassnig", "mia-lassnig", "jonas-mikl"]
const L = A.labels

const saetze = {
  "personen-figur": () => ids.map((id) => ({ label: id, config: A.avatarFor(id), crop: "figur" })),
  "personen-ganz": () => ids.map((id) => ({ label: id, config: A.avatarFor(id), crop: "ganz", winken: true })),
  "personen-buste": () => ids.map((id) => ({ label: id, config: A.avatarFor(id), crop: "buste" })),
  "personen-kopf": () => ids.map((id) => ({ label: id, config: A.avatarFor(id), crop: "kopf" })),
  zufall: () => Array.from({ length: 40 }, (_, i) => ({ label: `auto ${i}`, config: A.avatarFor(`zufall-person-${i * 7}`), crop: "figur" })),
  frisuren: () => A.frisuren.flatMap((frisur, i) => A.kopfformen.map((kopf, j) => ({ label: `${L.frisur[frisur]} · ${L.kopf[kopf]}`, crop: "kopf", config: mit({ frisur, kopf, haarfarbe: (i + j) % A.haarfarben.length, haut: (i * 2 + j) % 6, hintergrund: A.hintergruende[(i + j) % 6] }) }))),
  gesichter: () => A.gesichter.flatMap((gesicht, i) => [0, 2, 5, 7].map((haut) => ({ label: `${L.gesicht[gesicht]} · Haut ${haut + 1}`, crop: "kopf", config: mit({ gesicht, haut, augen: (i + haut) % A.augenfarben.length, frisur: A.frisuren[(i + haut) % A.frisuren.length], haarfarbe: haut % A.haarfarben.length }) }))),
  augen: () => A.augenfarben.map((_, augen) => ({ label: `Augen ${augen + 1}`, crop: "kopf", config: mit({ augen, haut: augen % 6 }) })),
  brillen: () => [...A.brillen.map((brille) => ({ label: `Brille ${L.brille[brille]}`, crop: "kopf", config: mit({ brille, frisur: "scheitel" }) })), ...A.details.map((detail) => ({ label: L.detail[detail], crop: "kopf", config: mit({ detail, frisur: "dutt", haut: 0 }) }))],
  huete: () => A.kopfbedeckungen.flatMap((hut, i) => A.frisuren.map((frisur, j) => ({ label: `${L.hut[hut]} · ${L.frisur[frisur]}`, crop: "kopf", config: mit({ hut, frisur, hutfarbe: (i + j) % 8, kopf: A.kopfformen[j % 4], haarfarbe: j % A.haarfarben.length }) }))),
  oberteile: () => A.oberteile.flatMap((oberteil, i) => A.koerperbauten.map((koerper) => ({ label: `${L.oberteil[oberteil]} · ${L.koerper[koerper]}`, crop: "figur", winken: i % 2 === 0, config: mit({ oberteil, koerper, oberteilfarbe: i % 8, hosenfarbe: (i + 1) % 8 }) }))),
  hosen: () => A.hosen.flatMap((hose, i) => A.schuhe.map((schuhe, j) => ({ label: `${L.hose[hose]} · ${L.schuhe[schuhe]}`, crop: "figur", config: mit({ hose, schuhe, hosenfarbe: (i * 2 + j) % 8, schuhfarbe: (i + j) % 6, oberteilfarbe: (i + 3) % 8 }) }))),
  outfits: () => A.outfits.map((o, i) => ({ label: o.name, crop: "figur", config: { ...A.avatarFor(ids[i % ids.length]), ...o.teile } })),
  vorschau: () => ["haut", "gesicht", "haar", "brille", "hut", "oberteil", "hose", "schuhe"].map((silhouette) => ({ label: silhouette, crop: "figur", silhouette, config: mit({ brille: "rund", hut: "cap", frisur: "lang" }) })),
  klein: () => ids.slice(0, 12).flatMap((id) => [24, 32, 40].map((px) => ({ label: `${id} ${px}`, crop: px < 56 ? "kopf" : "buste", px, config: A.avatarFor(id) }))),
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

;(async () => {
  if (!saetze[satzName] || !ausgabe) throw new Error(`Aufruf: node scripts/figuren-bild.cjs <satz> <ausgabe.png> [Optionen]. Sätze: ${Object.keys(saetze).join(", ")}`)
  let kacheln = saetze[satzName]()
  if (opt.filter) kacheln = kacheln.filter((k) => k.label.toLowerCase().includes(opt.filter.toLowerCase()))
  if (opt.max) kacheln = kacheln.slice(Number(opt.ab || 0), Number(opt.ab || 0) + Number(opt.max))
  if (!kacheln.length) throw new Error("Keine Kacheln (Filter prüfen)")
  const mass = Number(opt.mass || 3)
  const spalten = Number(opt.spalten || 8)
  const schrift = opt.ohneText ? 0 : 16
  const abstand = 10
  const fertig = []
  for (const k of kacheln) {
    const figur = k.crop === "figur"
    const b = Math.round((k.px ?? (figur ? 136 : 132)) * mass)
    const h = Math.round((k.px ?? (figur ? 168 : 132)) * mass)
    let svg = renderToStaticMarkup(React.createElement(AvatarFigure, { config: k.config, crop: k.crop, winken: k.winken, silhouette: k.silhouette }))
    svg = svg.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${b}" height="${h}"`)
    if (opt.roh && !fertig.length) fs.writeFileSync(opt.roh, svg)
    const bild = await sharp(Buffer.from(svg)).png().toBuffer()
    const grund = await sharp({ create: { width: b, height: h, channels: 4, background: opt.dunkel ? "#23274A" : hg[k.config.hintergrund] } })
      .composite([{ input: bild, left: 0, top: 0 }])
      .png()
      .toBuffer()
    fertig.push({ ...k, b, h, grund })
  }
  const zb = Math.max(...fertig.map((k) => k.b))
  const zh = Math.max(...fertig.map((k) => k.h)) + schrift
  const zeilen = Math.ceil(fertig.length / spalten)
  const W = Math.min(spalten, fertig.length) * (zb + abstand) + abstand
  const H = zeilen * (zh + abstand) + abstand
  const teile = []
  fertig.forEach((k, i) => {
    const x = (i % spalten) * (zb + abstand) + abstand
    const y = Math.floor(i / spalten) * (zh + abstand) + abstand
    teile.push({ input: k.grund, left: x + Math.round((zb - k.b) / 2), top: y })
    if (schrift) {
      const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${zb}" height="${schrift}"><text x="${zb / 2}" y="12" font-family="Segoe UI, Arial" font-size="11" text-anchor="middle" fill="#444">${esc(k.label.slice(0, Math.floor(zb / 6)))}</text></svg>`
      teile.push({ input: Buffer.from(text), left: x, top: y + zh - schrift })
    }
  })
  await sharp({ create: { width: W, height: H, channels: 3, background: "#FFFFFF" } }).composite(teile).png().toFile(ausgabe)
  console.log(`${fertig.length} Kacheln → ${ausgabe} (${W}×${H})`)
})().catch((e) => {
  console.error("FEHLER:", e.stack || e.message)
  process.exit(1)
})
