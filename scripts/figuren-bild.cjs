// Prüfbilder der Avatar-Figuren: zeichnet die Figur direkt aus den Quelldateien (ohne laufenden Server)
// und legt viele Varianten nebeneinander in ein PNG. Gedacht zum genauen Hinschauen nach Änderungen
// an src/components/avatar/avatar-figure.tsx, src/lib/avatar-form.ts oder src/lib/avatar.ts.
//
// Aufruf:   node scripts/figuren-bild.cjs <satz> <ausgabe.png> [Optionen]
// Sätze:    personen-figur, personen-ganz (winkend), personen-buste, personen-kopf, zufall, frisuren,
//           gesichter, augen, brillen, huete, oberteile, hosen, outfits, vorschau, klein,
//           gehen (Filmstreifen: eine Zeile je Figur, --phasen Bilder eines Doppelschritts),
//           haende (Nahaufnahmen: ruhende Hand links und winkende Hand je Oberteil, Hautton und Vorschau),
//           heben (Hand heben nach dem Hereinlaufen: hängender Arm, dann --phasen Bilder bis zum Winken),
//           laufweg (Daumenkino des Hereinlaufens mit Messung, ob ein Fuß am Boden rutscht)
// Optionen: --mass=3 (Vergrößerung)  --spalten=8  --filter=text  --ab=0 --max=n (Ausschnitt der Liste)
//           --ohneText=1 (ohne Beschriftung)  --dunkel=1 (dunkler Hintergrund)  --roh=datei.svg (erstes SVG speichern)
//           --phasen=8 und --richtung=0|1 (nur „gehen“: Bilder je Doppelschritt, Laufrichtung)
//           --weg=150 --dauer=1.6 --bilder=14 (nur „laufweg“: gemessene Strecke in Figur-Einheiten)
// Beispiel: node scripts/figuren-bild.cjs frisuren frisuren.png --mass=2 --spalten=8
//           node scripts/figuren-bild.cjs gehen gehen.png --mass=2 --spalten=8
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
const { koerperMasse } = require(path.join(projekt, "src", "lib", "avatar-form.ts"))
const { AvatarFigure } = require(path.join(projekt, "src", "components", "avatar", "avatar-figure.tsx"))

const hg = { minze: "#C7EEDD", pfirsich: "#FFDCC8", lila: "#DFD8FF", himmel: "#CFE6FF", butter: "#FFF0B8", rosa: "#FFD3DE" }
const basis = { ...A.standardAvatar, frisur: "kurz", haarfarbe: 1, oberteil: "shirt", hintergrund: "himmel" }
const mit = (t) => ({ ...basis, ...t })
const ids = ["lena-moser", "bastian-klaus", "andrea-kofler", "petra-url", "paul-hafner", "selina-wutte", "jakob-wieser", "sophie-gruber", "elias-kogler", "hannah-pichler", "noah-steiner", "marie-ogris", "luca-wernig", "emma-sternig", "david-petschnig", "laura-tschernitz", "felix-hribernig", "anna-sabitzer", "tobias-url", "valentina-kropfitsch", "nina-ressmann", "timo-krassnig", "mia-lassnig", "jonas-mikl"]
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
  // Gang: je Figur eine Zeile mit den Haltungen eines Doppelschritts (Takt 0 … 1)
  gehen: () => {
    const n = Number(opt.phasen || 8)
    const richtung = Number(opt.richtung || 0)
    const figuren = [
      ["lena-moser", A.avatarFor("lena-moser")],
      ["rock", mit({ hose: "rock", oberteil: "streifen", frisur: "zopf", haut: 4, koerper: "schmal" })],
      ["shorts", mit({ hose: "shorts", oberteil: "shirt", haut: 2, koerper: "breit", frisur: "lang" })],
      ["stiefel", mit({ hose: "jeans", schuhe: "stiefel", oberteil: "pulli", haut: 5, frisur: "afro" })],
      ["jogger", mit({ hose: "jogger", schuhe: "slipper", oberteil: "kittel", haut: 1, frisur: "dutt" })],
    ]
    return figuren.flatMap(([name, config]) =>
      Array.from({ length: n }, (_, i) => ({ label: `${name} · ${i}/${n}`, crop: "figur", config, gehBild: { takt: i / n, kraft: 1, richtung } }))
    )
  },
  // Hand heben nach dem Hereinlaufen: zuerst der hängende Arm, dann Bilder des Hebens (0 = hängt, 1 = winkt)
  heben: () => {
    const n = Number(opt.phasen || 8)
    const figuren = [
      ["lena-moser", A.avatarFor("lena-moser")],
      ["shirt", mit({ oberteil: "shirt", haut: 3 })],
      ["hemd · breit", mit({ oberteil: "hemd", oberteilfarbe: 6, haut: 5, koerper: "breit" })],
    ]
    return figuren.flatMap(([name, config]) => [
      { label: `${name} · hängt`, crop: "ganz", config },
      ...Array.from({ length: n + 1 }, (_, i) => ({ label: `${name} · ${(i / n).toFixed(2)}`, crop: "ganz", config, winken: true, hebBild: i / n })),
    ])
  },
  // Hände ganz nah: ruhende Hand links und winkende Hand, je Oberteil (Ärmel und Bündchen), Hautton und Vorschau
  haende: () => {
    const ruhe = (c) => {
      const s = koerperMasse[c.koerper].s
      return `${60 - s - 22} 95 30 30`
    }
    const wink = (c) => {
      const s = koerperMasse[c.koerper].s
      return `${60 + s + 3} 54 30 30`
    }
    const varianten = [
      ["Shirt · Haut 1", mit({ oberteil: "shirt", haut: 0 })],
      ["Shirt · Haut 4", mit({ oberteil: "shirt", haut: 3 })],
      ["Ringel · Haut 6", mit({ oberteil: "streifen", haut: 5, oberteilfarbe: 3 })],
      ["Pulli · Haut 2", mit({ oberteil: "pulli", haut: 1, oberteilfarbe: 2 })],
      ["Hoodie · Haut 5", mit({ oberteil: "hoodie", haut: 4, oberteilfarbe: 5 })],
      ["Hemd · Haut 3", mit({ oberteil: "hemd", haut: 2, oberteilfarbe: 6 })],
      ["Kittel · Haut 7", mit({ oberteil: "kittel", haut: 6 })],
      ["Schal · breit", mit({ oberteil: "schal", koerper: "breit", oberteilfarbe: 4 })],
      ["Rechner · schmal", mit({ oberteil: "rechner", koerper: "schmal", haut: 7 })],
    ]
    const kacheln = varianten.flatMap(([name, config]) => [
      { label: `${name} · ruht`, crop: "figur", config, viewBox: ruhe(config), px: 150 },
      { label: `${name} · winkt`, crop: "figur", config, winken: true, viewBox: wink(config), px: 150 },
    ])
    const grau = mit({ brille: "rund", hut: "cap", frisur: "lang" })
    kacheln.push(
      { label: "Vorschau · ruht", crop: "figur", config: grau, silhouette: "hose", viewBox: ruhe(grau), px: 150 },
      { label: "Vorschau · winkt", crop: "figur", config: grau, silhouette: "hose", winken: true, viewBox: wink(grau), px: 150 }
    )
    return kacheln
  },
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")

/**
 * Laufweg: das Hereinlaufen als Daumenkino. Jede Zeile ist ein Zeitpunkt; die Figur steht dort, wo der Rahmen
 * gerade ist, mit der Haltung aus Takt, Kraft und Laufplan (dieselbe Rechnung wie im Browser). Senkrechte Linien
 * alle 10 Einheiten; rote Striche am Boden = wo ein Fuß gerade fest steht. Dazu wird gemessen, wie weit ein Fuß
 * am Boden höchstens rutscht (soll 0 sein).
 * Optionen: --weg=150 (gemessene Strecke in Figur-Einheiten), --dauer=1.6, --bilder=14, --person=lena-moser
 */
async function laufweg() {
  const { laufPlan, laufStand } = require(path.join(projekt, "src", "components", "avatar", "herein-laufen.tsx"))
  const F = require(path.join(projekt, "src", "lib", "avatar-form.ts"))
  const mass = Number(opt.mass || 1.5)
  const lauf = laufPlan(Number(opt.weg || 150), Number(opt.dauer || 1.6))
  const D = lauf.weg
  const n = Number(opt.bilder || 14)
  const config = A.avatarFor(opt.person || "lena-moser")
  const Bk = F.koerperMasse[config.koerper]
  // Fußlage im Bild (Einheiten ab dem Start des Rahmens) und ob der Fuß am Boden steht
  const fuesse = (t) => {
    const s = laufStand(t, lauf.plan)
    const P = F.gangPose(s.takt, s.kraft, 1, lauf.plan)
    return [-1, 1].map((seite) => {
      const L = F.beinLage(Bk, seite, P)
      return { x: s.weg + L.fuss[0], amBoden: L.fuss[1] >= 140.95 }
    })
  }
  // Rutschen messen: Solange ein Fuß am Boden steht, darf er sich im Bild nicht bewegen
  let rutschen = 0
  const auf = [null, null]
  for (let i = 0; i <= 4000; i++) {
    fuesse(i / 4000).forEach((f, j) => {
      if (!f.amBoden) auf[j] = null
      else if (auf[j] === null) auf[j] = f.x
      else rutschen = Math.max(rutschen, Math.abs(f.x - auf[j]))
    })
  }
  const W = Math.round((D + 136) * mass)
  const H = Math.round(168 * mass)
  const linien = Array.from({ length: Math.ceil((D + 136) / 10) }, (_, i) => `<path d="M${i * 10 * mass} 0 V${H}" stroke="#000" stroke-opacity="0.07" />`).join("")
  const teile = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const s = laufStand(t, lauf.plan)
    let svg = renderToStaticMarkup(React.createElement(AvatarFigure, { config, crop: "figur", gehBild: { takt: s.takt, kraft: s.kraft, richtung: 1, plan: lauf.plan } }))
    svg = svg.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(136 * mass)}" height="${H}"`)
    const figur = await sharp(Buffer.from(svg)).png().toBuffer()
    const boden = (152.2 + 8) * mass
    const marken = fuesse(t)
      .filter((f) => f.amBoden)
      .map((f) => `<path d="M${(f.x + 8) * mass} ${boden - 4} V${boden + 6}" stroke="#E8465A" stroke-width="2"/>`)
      .join("")
    const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${linien}<path d="M0 ${boden} H${W}" stroke="#000" stroke-opacity="0.18"/>${marken}<text x="6" y="14" font-family="Segoe UI, Arial" font-size="11" fill="#444">t ${t.toFixed(2)} · Takt ${s.takt.toFixed(2)} · Kraft ${s.kraft.toFixed(2)} · Weg ${s.weg.toFixed(1)}</text></svg>`
    const streifen = await sharp({ create: { width: W, height: H, channels: 4, background: hg[config.hintergrund] } })
      .composite([
        { input: figur, left: Math.round(s.weg * mass), top: 0 },
        { input: Buffer.from(text), left: 0, top: 0 },
      ])
      .png()
      .toBuffer()
    teile.push({ input: streifen, left: 0, top: i * (H + 4) })
  }
  await sharp({ create: { width: W, height: (n + 1) * (H + 4), channels: 3, background: "#FFFFFF" } }).composite(teile).png().toFile(ausgabe)
  console.log(
    `Laufweg: ${lauf.plan.schritte} Schritte à ${lauf.plan.schritt.toFixed(1)} E., gegangen ${D.toFixed(1)} von ${Number(opt.weg || 150)} E., ${lauf.sekunden.toFixed(2)} s, Fuß am Boden rutscht höchstens ${rutschen.toFixed(2)} E. → ${ausgabe}`
  )
}

;(async () => {
  if (satzName === "laufweg") return laufweg()
  if (!saetze[satzName] || !ausgabe) throw new Error(`Aufruf: node scripts/figuren-bild.cjs <satz> <ausgabe.png> [Optionen]. Sätze: ${Object.keys(saetze).join(", ")}, laufweg`)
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
    let svg = renderToStaticMarkup(
      React.createElement(AvatarFigure, { config: k.config, crop: k.crop, winken: k.winken, silhouette: k.silhouette, gehBild: k.gehBild, hebBild: k.hebBild })
    )
    // Nahaufnahme: anderer Ausschnitt der Zeichenfläche
    if (k.viewBox) svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${k.viewBox}"`)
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
