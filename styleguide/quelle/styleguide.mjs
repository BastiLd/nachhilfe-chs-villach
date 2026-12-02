// Baut den Styleguide (Corporate Design Manual) für „Nachhilfe CHS Villach“ als PDF.
// Aufruf: node styleguide.mjs [PDF-Ziel] [Ordner für Vorschaubilder der Seiten]
// Vorher einmal: node bilder.mjs (Figuren und Screenshots der App im Ordner bilder/)
// Braucht Chrome oder Edge (siehe chrome.mjs).
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { starteChrome } from "./chrome.mjs"
import { FARBEN, FORM, zeichen, zeichenInnen, wortBild, SCHRIFT_FARBEN, WORTMARKE_CSS, SCHRIFTEN_CSS } from "./logo.mjs"

const HIER = path.dirname(fileURLToPath(import.meta.url))
const PDF = path.resolve(process.argv[2] ?? path.join(HIER, "..", "Styleguide_Nachhilfe_CHS_Villach.pdf"))
const SEITEN = process.argv[3] ? path.resolve(process.argv[3]) : null
const BILDER = path.join(HIER, "bilder")
const url = (...t) => pathToFileURL(path.join(...t)).href
const shot = (n) => url(BILDER, n)
const fig = (i) => url(BILDER, `fig${i}.png`)
for (const n of [0, 1, 2, 3, 4, 5].map((i) => `fig${i}.png`).concat(["01-start-computer.jpg", "01-start-handy.jpg", "04-tutoren-filter-handy.jpg"])) {
  if (!fs.existsSync(path.join(BILDER, n))) {
    console.error(`Bild fehlt: bilder/${n}. Zuerst „node bilder.mjs“ ausführen (die App muss dafür laufen).`)
    process.exit(1)
  }
}

const { blau, tuerkis, rot, orange, marke, tinte, gedaempft, papier, linie } = FARBEN
const PASTELL = { minze: "#C7EEDD", pfirsich: "#FCE3BD", lila: "#DCDCF8", himmel: "#D5ECF7", butter: "#FFF0B8", rosa: "#FAD6D2" }

// ---------- Farben ----------
function rgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function cmyk(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255)
  const k = 1 - Math.max(r, g, b)
  if (k >= 1) return [0, 0, 0, 100]
  return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100))
}
function lum(hex) {
  const f = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const [r, g, b] = rgb(hex).map(f)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const kontrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** Schrift auf einer Farbfläche: Tinte oder Weiß, je nachdem, was besser lesbar ist */
const schriftAuf = (hex) => (kontrast(hex, tinte) >= kontrast(hex, "#FFFFFF") ? tinte : "#FFFFFF")

const primaer = [
  { name: "Dunkelblau", zweig: "Mode", hex: blau, rolle: "Grund des Zeichens, Seitenleiste, dunkle Flächen", wirkung: "Ruhig und verlässlich: Die Schule gibt den sicheren Rahmen." },
  { name: "Türkis", zweig: "Wirtschaft", hex: tuerkis, rolle: "Fragezeichen im Logo und Farbband. Für Knöpfe, Links und Text die dunklere Stufe (Marken-Türkis)", wirkung: "Frisch, klar und vertrauenswürdig: Wissen und Austausch." },
  { name: "Rot", zweig: "Medien", hex: rot, rolle: "Farbband, Hinweise und Warnungen, immer sparsam", wirkung: "Aufmerksamkeit und Energie, nur in kleinen Mengen." },
  { name: "Orange", zweig: "Kunst", hex: orange, rolle: "Antwort-Blase im Logo und der Hauptknopf, Schrift darauf in Tinte", wirkung: "Wärme, Optimismus und Hilfsbereitschaft: die Hand, die hilft." },
]
const sekundaer = [
  { name: "Marken-Türkis", hex: marke },
  { name: "Tinte", hex: tinte },
  { name: "Gedämpft", hex: gedaempft },
  { name: "Papier", hex: papier },
  { name: "Minze", hex: PASTELL.minze },
  { name: "Pfirsich", hex: PASTELL.pfirsich },
  { name: "Lila", hex: PASTELL.lila },
  { name: "Himmel", hex: PASTELL.himmel },
  { name: "Butter", hex: PASTELL.butter },
  { name: "Rosa", hex: PASTELL.rosa },
]

const farbKarte = (f, gross = true) => {
  const trenn = gross ? " · " : " "
  return `<div class="fk ${gross ? "gross" : "klein"}">
    <div class="fk-flaeche" style="background:${f.hex};color:${schriftAuf(f.hex)}"><b>${f.name}</b>${f.zweig ? `<span>CHS · ${f.zweig}</span>` : ""}</div>
    <dl><dt>HEX</dt><dd>${f.hex}</dd><dt>RGB</dt><dd>${rgb(f.hex).join(trenn)}</dd><dt>CMYK</dt><dd>${cmyk(f.hex).join(trenn)}</dd></dl>
    ${gross && f.rolle ? `<p class="fk-rolle">${f.rolle}</p><p class="fk-wirkung">${f.wirkung}</p>` : ""}
  </div>`
}

const paare = [
  [tinte, papier, "Tinte auf Papier", "Fließtext"],
  ["#FFFFFF", marke, "Weiß auf Marken-Türkis", "Knöpfe, Flächen"],
  [tinte, orange, "Tinte auf Orange", "Hauptknopf"],
  ["#FFFFFF", blau, "Weiß auf Dunkelblau", "Seitenleiste, Negativ"],
  [tinte, PASTELL.minze, "Tinte auf Minze", "Fach-Chips"],
  [gedaempft, "#FFFFFF", "Gedämpft auf Weiß", "Nebentext"],
  ["#FFFFFF", tuerkis, "Weiß auf CHS-Türkis", "darum für Text das Marken-Türkis"],
  ["#FFFFFF", orange, "Weiß auf Orange", "nicht für Text"],
]
const kontrastKarte = ([vorne, hinten, name, wo]) => {
  const k = kontrast(vorne, hinten)
  const ok = k >= 4.5 ? "gut" : k >= 3 ? "gross" : "nein"
  const text = ok === "gut" ? "✓ für jeden Text" : ok === "gross" ? "nur große Schrift" : "✕ nicht für Text"
  return `<div class="kk" style="background:${hinten};color:${vorne}">
    <span class="kk-aa">Aa</span><span class="kk-name">${name}</span>
    <span class="kk-wert">${k.toFixed(1).replace(".", ",")} : 1</span>
    <span class="kk-urteil kk-${ok}">${text}</span><span class="kk-wo">${wo}</span></div>`
}

// ---------- Bausteine ----------
/** Das Farbband der Schule (wie über jeder Seitenüberschrift der App) */
const band = (klasse = "") => `<span class="band ${klasse}"><i style="background:${tuerkis}"></i><i style="background:${rot}"></i><i style="background:${orange}"></i><i style="background:${blau}"></i></span>`
/** Der Spruch der App, gesetzt wie eine Schaukel (wie src/components/spruch.tsx) */
const spruch = (farbe = tinte, breite = 250) => `<svg class="spruch" viewBox="0 0 250 40" width="${breite}" height="${(breite * 40) / 250}" role="img" aria-label="Schüler-helfen-Schülern">
  <g fill="${farbe}" font-family="Open Sans" font-size="17" font-weight="700">
    <text x="87" y="20" text-anchor="end" transform="rotate(4 87 20)">Schüler-</text>
    <text x="125" y="27" text-anchor="middle">helfen</text>
    <text x="163" y="20" text-anchor="start" transform="rotate(-4 163 20)">-Schülern</text>
  </g>
  <line x1="98" y1="33" x2="152" y2="33" stroke="${orange}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`

let seitenNr = 0
const inhalt = []
function seite(kapitel, titel, koerper, { klasse = "", ohneKopf = false, inInhalt = true } = {}) {
  seitenNr++
  if (inInhalt && titel) inhalt.push({ nr: seitenNr, kapitel, titel })
  return `<section class="seite ${klasse}">
    ${ohneKopf ? "" : `<header class="kopf"><span class="kopf-marke">${zeichen({ groesse: 20 })}<span>Nachhilfe CHS Villach · Corporate Design Manual</span></span><span class="kopf-kap">${kapitel}</span></header>`}
    ${titel && !ohneKopf ? `<h2 class="titel">${titel}</h2>` : ""}
    ${koerper}
    ${ohneKopf ? "" : `<footer class="fuss"><span>Styleguide · Version 2.0 · Dezember 2026</span><span class="seitenzahl">${String(seitenNr).padStart(2, "0")}</span></footer>`}
  </section>`
}
const karte = (titel, text, farbe = "#fff") => `<div class="karte" style="background:${farbe}"><h4>${titel}</h4>${text}</div>`

// Handgezeichnete Wirkung (leicht zitternde Linien)
const RAU = `<svg width="0" height="0" style="position:absolute"><defs>
  <filter id="rau"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
  <filter id="rau2"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter>
</defs></svg>`

// ---------- Seiten ----------
const seiten = []

// Deckblatt
seiten.push(
  seite(
    "",
    "",
    `<div class="deck">
      <div class="deck-links">
        <div class="deck-muster"></div>
        <div class="deck-zeichen">${zeichen({ groesse: 290 })}</div>
        <div class="deck-spruch">${spruch("#FFFFFF", 300)}</div>
      </div>
      <div class="deck-rechts">
        ${wortBild({ hoehe: 92 })}
        <div>
          ${band("deck-band")}
          <p class="ueber">Corporate Design Manual</p>
          <h1>Styleguide</h1>
          <p class="deck-sub">Logo, Farben, Schrift, Bildsprache und Anwendungen der schulinternen Nachhilfe-App der CHS Villach.</p>
        </div>
        <div class="deck-meta">
          <span><b>Version</b> 2.0 · Dezember 2026: neues Logo, Farben der CHS</span>
          <span><b>Aufgabe</b> 3 und 4 · Corporate Design und Logodesign</span>
          <span><b>Gestaltung</b> Basti Klaus · 2BKMD</span>
        </div>
      </div>
    </div>`,
    { ohneKopf: true, klasse: "ohne-rand", inInhalt: false },
  ),
)

// Platzhalter Inhaltsverzeichnis (wird unten ersetzt)
seiten.push("@@INHALT@@")
seitenNr++

// 1 Unternehmen
seiten.push(
  seite(
    "01 · Unternehmen",
    "Wer wir sind",
    `<div class="raster-2">
      <div>
        <p class="lead">„Nachhilfe CHS Villach“ ist die Nachhilfe-Plattform der Schülervertretung: Schülerinnen und Schüler, die ein Fach gut können, helfen anderen, die gerade nicht weiterkommen. In der App findet man passende Tutorinnen und Tutoren, bucht eine Stunde und lernt gemeinsam, vor Ort oder online.</p>
        <table class="steckbrief">
          <tr><th>Name</th><td>Nachhilfe CHS Villach (kurz: „Nachhilfe“)</td></tr>
          <tr><th>Art</th><td>Schulinterne Plattform, Projekt der Schülervertretung (SV) der CHS Villach. Nicht gewinnorientiert, Teil des Schulbetriebs</td></tr>
          <tr><th>Gründung</th><td>2026</td></tr>
          <tr><th>Angebot</th><td>Nachhilfe von Schülern für Schüler in allen Fächern, Förderkurse der Lehrpersonen, Kalender, Chat und Zertifikat für Tutorinnen und Tutoren</td></tr>
          <tr><th>Preis</th><td>Für Schülerinnen und Schüler kostenlos</td></tr>
          <tr><th>Sitz</th><td>CHS Villach, Kärnten</td></tr>
        </table>
      </div>
      <div class="stapel">
        ${karte("Vision", "<p>An unserer Schule bleibt niemand mit einer Frage allein. Jede und jeder kann etwas erklären, und jede Frage ist willkommen.</p>", "#D5EDEF")}
        ${karte("Mission", "<p>Wir verbinden die, die fragen, mit denen, die erklären können: schnell, sicher und auf Augenhöhe. Die App macht das Finden und Buchen so leicht wie eine Nachricht.</p>", "#FDEBCB")}
        ${karte("Was uns besonders macht (USP)", `<ul class="haken"><li><b>Von Schülern für Schüler:</b> gleiche Sprache, gleiche Lehrer, gleiche Schularbeiten</li><li><b>Kostenlos und in der Schule:</b> keine teure Nachhilfe-Firma, kein Weg in die Stadt</li><li><b>Datenschutz zuerst:</b> kein Tracking, keine Werbung, niemand liest mit</li><li><b>Tutoren gewinnen auch:</b> Erfahrung, Zertifikat und Anerkennung</li></ul>`, "#fff")}
      </div>
    </div>
    <div class="ziele">
      <h3>Unsere Ziele</h3>
      <div class="raster-4">
        <div class="ziel"><span class="ziel-nr">1</span><b>Bessere Noten</b><p>Weniger Nachprüfungen, mehr Sicherheit vor Schularbeiten.</p></div>
        <div class="ziel"><span class="ziel-nr">2</span><b>Gemeinschaft</b><p>Klassen und Jahrgänge lernen sich kennen und helfen sich.</p></div>
        <div class="ziel"><span class="ziel-nr">3</span><b>Chancengleichheit</b><p>Hilfe hängt nicht vom Geld der Eltern ab.</p></div>
        <div class="ziel"><span class="ziel-nr">4</span><b>Verantwortung</b><p>Tutorinnen und Tutoren lernen erklären, planen und führen.</p></div>
      </div>
    </div>`,
  ),
)

// 2 Zielgruppe und Logoart
seiten.push(
  seite(
    "02 · Marke",
    "Zielgruppe und Logoart",
    `<div class="raster-2">
      <div class="stapel">
        <div class="frage"><span>Alter</span><p><b>14 bis 20 Jahre:</b> Schülerinnen und Schüler der CHS Villach. Dazu Lehrpersonen und Verwaltung, die Förderkurse anbieten und die Plattform betreuen.</p></div>
        <div class="frage"><span>Geschlecht und Interessen</span><p><b>Alle Geschlechter gleichermaßen.</b> Jugendliche, die auf dem Handy leben, Apps wie Instagram, Duolingo und WhatsApp gewohnt sind und Schule gern ohne Umwege erledigen. Die einen suchen Hilfe vor der nächsten Schularbeit, die anderen wollen zeigen, was sie können.</p></div>
        <div class="frage"><span>Preissegment</span><p><b>Kostenlos für Schüler.</b> Die Schule trägt die Plattform; Werbung gibt es höchstens wenig und nur passend zur Schule (z. B. Schulbedarf).</p></div>
        <div class="frage"><span>Werte und Gefühle</span><p><b>Vertrauen, Hilfsbereitschaft, Augenhöhe, Sicherheit und Freude am Lernen.</b> Die Marke soll wirken wie ein netter Mitschüler, nicht wie ein Schulbuch.</p></div>
      </div>
      <div class="stapel">
        <h3>Logoart: Wort-Bild-Marke</h3>
        <table class="logoarten">
          <tr><th>Wortmarke</th><td>reiner Schriftzug</td><td>Google, Coca-Cola</td></tr>
          <tr><th>Bildmarke</th><td>reines Symbol</td><td>Apple, X</td></tr>
          <tr class="gewaehlt"><th>Wort-Bild-Marke ✓</th><td>Schriftzug + Zeichen</td><td>Adidas, Burger King</td></tr>
          <tr><th>Emblem</th><td>Text und Symbol in einer Form</td><td>Starbucks</td></tr>
          <tr><th>Abstrakte Marke</th><td>geometrisches Symbol</td><td>Nike, Pepsi</td></tr>
        </table>
        <p>Die Wort-Bild-Marke sagt sofort, <b>was</b> wir sind (Schriftzug „Nachhilfe“) und <b>wie</b> es sich anfühlt (zwei Sprechblasen: eine fragt, eine antwortet). Das Zeichen allein funktioniert als App-Icon und Favicon, wo kein Platz für Schrift ist.</p>
        <div class="logo-buehne klein">${wortBild({ hoehe: 74 })}</div>
      </div>
    </div>`,
  ),
)

// 3 Moodboard
const notiz = (text, farbe, x, y, w, dreh) =>
  `<div class="notiz hand" style="left:${x}mm;top:${y}mm;width:${w}mm;background:${farbe};transform:rotate(${dreh}deg)">${text}</div>`
const polaroid = (src, text, x, y, w, dreh, bg = "#fff") =>
  `<figure class="polaroid" style="left:${x}mm;top:${y}mm;width:${w}mm;transform:rotate(${dreh}deg)"><div class="pol-bild" style="background:${bg}"><img src="${src}"></div><figcaption class="hand">${text}</figcaption></figure>`
const klebe = (x, y, w, dreh, farbe) => `<span class="klebe" style="left:${x}mm;top:${y}mm;width:${w}mm;transform:rotate(${dreh}deg);background:${farbe}"></span>`
const chip = (hex, name, x, y, dreh) =>
  `<div class="chip-farbe" style="left:${x}mm;top:${y}mm;transform:rotate(${dreh}deg)"><span style="background:${hex}"></span><b class="hand">${name}</b><i>${hex}</i></div>`
seiten.push(
  seite(
    "03 · Moodboard",
    "",
    `<div class="mood">
      <h2 class="hand mood-titel">So fühlt sich <u>Nachhilfe</u> an</h2>
      <p class="hand mood-unter">freundlich · auf Augenhöhe · bunt, aber ruhig · sicher</p>
      ${polaroid(fig(0), "Lena erklärt Mathe", 14, 54, 50, -5, PASTELL.himmel)}
      ${polaroid(fig(2), "jede Frage zählt!", 64, 104, 44, 4)}
      ${polaroid(shot("01-start-handy.jpg"), "unsere App", 214, 26, 50, 5)}
      ${polaroid(fig(4), "Tutorin? Ich!", 236, 112, 44, -6)}
      ${polaroid(fig(1), "endlich verstanden :)", 112, 128, 44, -3)}
      ${klebe(28, 50, 22, -12, "rgba(245,157,21,.45)")}
      ${klebe(76, 101, 20, 8, "rgba(0,140,157,.35)")}
      ${klebe(226, 21, 22, 10, "rgba(199,238,221,.9)")}
      ${klebe(248, 108, 20, -8, "rgba(250,214,210,.9)")}
      ${klebe(124, 124, 20, 6, "rgba(255,240,184,.95)")}
      ${notiz("Schüler helfen Schülern", PASTELL.butter, 116, 44, 48, 3)}
      ${notiz("kostenlos &amp; mitten in der Schule", PASTELL.rosa, 168, 54, 42, -4)}
      ${notiz("niemand liest mit: Datenschutz zuerst", PASTELL.minze, 166, 104, 46, 5)}
      ${notiz("wie ein netter Mitschüler, nicht wie ein Schulbuch", PASTELL.lila, 14, 140, 50, 2)}
      <div class="mood-logo" style="left:120mm;top:76mm">${zeichen({ groesse: 130 })}</div>
      ${chip(blau, "Dunkelblau", 72, 48, -3)}
      ${chip(tuerkis, "Türkis", 72, 61, 2)}
      ${chip(rot, "Rot", 72, 74, -2)}
      ${chip(orange, "Orange", 72, 87, 3)}
      <div class="mood-schrift" style="left:188mm;top:136mm;transform:rotate(-2deg)"><span class="aa">Aa</span><span><b>Open Sans</b><br>wie auf chs-villach.at</span></div>
      <svg class="mood-kritzel" viewBox="0 0 297 180" preserveAspectRatio="none">
        <g filter="url(#rau)" fill="none" stroke="${tinte}" stroke-width="1.1" stroke-linecap="round" opacity=".75">
          <circle cx="182" cy="16" r="6"/><circle cx="192" cy="19" r="4.5"/>
          <path d="M262 64 q6 -6 12 0 q6 6 12 0" stroke="${orange}"/>
          <path d="M186 152 l3 -7 l3 7 l-7 -4 h8 z" stroke="${tuerkis}"/>
          <path d="M160 52 C 150 56 146 60 144 64" /><path d="M141 60 l3 5 4 -4" />
        </g>
      </svg>
      <div class="mood-worte hand"><span style="color:${marke}">Vertrauen</span><span style="color:${rot}">Mut</span><span>Teamgeist</span><span style="color:#11704A">Neugier</span><span style="color:#B65F00">Freude</span></div>
    </div>`,
    { klasse: "seite-mood" },
  ),
)

// 4 Handskizzen
const skizze = (buchstabe, titel, svgInnen, notizText, gewaehlt = false) => `<div class="skizze ${gewaehlt ? "gewaehlt" : ""}">
    <span class="sk-nr hand">${buchstabe}</span>
    <svg viewBox="0 0 120 100"><g filter="url(#rau2)" fill="none" stroke="#3B4656" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${svgInnen}</g></svg>
    <b class="hand">${titel}</b><p class="hand">${notizText}</p>
    ${gewaehlt ? `<span class="sk-kreis hand">gewählt ✓</span>` : ""}
  </div>`
seiten.push(
  seite(
    "04 · Logo",
    "Von der Skizze zum Logo",
    `<div class="skizzen-seite">
      <div class="skizzen">
        ${skizze("A", "Glühbirne + Buch", `<path d="M60 18c-14 0-23 10-23 22 0 9 6 14 9 19v8h28v-8c3-5 9-10 9-19 0-12-9-22-23-22z"/><path d="M48 72h24M50 78h20"/><path d="M30 88c10-6 20-6 30 0 10-6 20-6 30 0"/><path d="M60 82v6"/><path d="M53 40l7 8 7-8"/>`, "zu typisch, sieht aus wie jede Lern-App")}
        ${skizze("B", "High five", `<path d="M30 70c-4-14 2-30 10-38l6 6-4 10 8-18 6 3-4 14 6-16 6 3-4 16 5-12 6 3-6 20c-3 9-12 14-22 12"/><path d="M90 70c4-14-2-30-10-38l-6 6 4 10-8-18-6 3 4 14-6-16-6 3 4 16"/><path d="M57 22l3-8M64 24l6-6M52 24l-6-6"/>`, "nett, aber als Icon zu kleinteilig")}
        ${skizze("C", "Frage und Antwort", `<rect x="22" y="12" width="78" height="78" rx="18"/><path d="M36 24h34a7 7 0 0 1 7 7v18a7 7 0 0 1-7 7H52l-10 9v-9h-6a7 7 0 0 1-7-7V31a7 7 0 0 1 7-7z"/><path d="M58 40h28a7 7 0 0 1 7 7v15a7 7 0 0 1-7 7h-3v8l-10-8H58a7 7 0 0 1-7-7V47a7 7 0 0 1 7-7z" stroke="${orange}"/><path d="M38 33a5 5 0 1 1 7 4.5c-1.6.9-2.3 1.8-2.3 3.6" stroke="${tuerkis}"/><path d="M42.7 47.5v.4" stroke="${tuerkis}" stroke-width="2.2"/><path d="M72 49v8M72 62.5v.4" stroke="${tinte}" stroke-width="1.8"/>`, "eine fragt, eine antwortet, wie im Chat", true)}
        ${skizze("D", "N aus zwei Pfeilen", `<path d="M36 78V26l48 52V26"/><path d="M30 34l6-8 6 8"/><path d="M78 70l6 8 6-8"/><path d="M28 88h64"/>`, "schlau, aber kalt und schwer zu lesen")}
      </div>
      <div class="scan-platz">
        <span class="hand">Platz für den Scan deiner Handskizzen</span>
        <p>Die Skizzen links sind digital vorgezeichnet. Für die Abgabe hier die eingescannten Bleistift-Skizzen einfügen.</p>
      </div>
    </div>
    <div class="weg">
      <div><b>1 · Ideen sammeln</b><p>Vier Richtungen skizziert: Wissen (A), Teamwork (B), Gespräch (C), Initial (D).</p></div>
      <div><b>2 · Auswählen</b><p>C passt am besten zur App, in der alles mit einer Frage und einer Antwort beginnt.</p></div>
      <div><b>3 · Vereinfachen</b><p>Zwei Blasen mit Frage- und Rufzeichen auf dem Dunkelblau der Schule, im Raster ausgerichtet.</p></div>
      <div><b>4 · Vektorisieren</b><p>Reine Pfade, Schrift in Pfade umgewandelt, Exporte als SVG, PNG und PDF.</p></div>
    </div>`,
  ),
)

// 5 Logo: Bedeutung und Konstruktion
const konstruktion = `<svg viewBox="-16 -13 132 128" width="400" height="388" font-family="Open Sans">
  <defs><pattern id="gitter" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#E3E6EA" stroke-width=".35"/></pattern></defs>
  <rect x="0" y="0" width="100" height="100" fill="url(#gitter)" stroke="#D0D5DB" stroke-width=".4"/>
  <g opacity=".3">${zeichenInnen("farbig")}</g>
  <g fill="none" stroke="${tinte}" stroke-width=".5"><path d="${FORM.quadrat}"/><path d="${FORM.frage}"/><path d="${FORM.antwort}"/></g>
  <g fill="none" stroke="${tinte}" stroke-width=".4" stroke-dasharray="1.6 1.2">
    <circle cx="24" cy="24" r="24"/><path d="M24 24L7.03 7.03"/>
    <circle cx="27" cy="34" r="7.5"/>
  </g>
  <g fill="${tinte}"><circle cx="24" cy="24" r=".9"/><circle cx="27" cy="34" r=".9"/></g>
  <g fill="none" stroke="${tinte}" stroke-width=".35">
    <path d="M10 -6.5H74M10 -8.5V-4.5M74 -8.5V-4.5"/>
    <path d="M36 106.5H92M36 104.5V108.5M92 104.5V108.5"/>
    <path d="M106.5 0V100M104.5 0H108.5M104.5 100H108.5"/>
  </g>
  <g font-size="3.6" font-weight="700" fill="${tinte}">
    <text x="42" y="-9" text-anchor="middle">Frage 64 × 44</text>
    <text x="64" y="112.6" text-anchor="middle">Antwort 56 × 40</text>
    <text x="110.5" y="50" text-anchor="middle" transform="rotate(90 110.5 50)">100</text>
    <text x="13.5" y="17.5">r 24</text>
    <text x="34.5" y="31">r 7,5</text>
  </g>
</svg>`
seiten.push(
  seite(
    "04 · Logo",
    "Das Logo und seine Bedeutung",
    `<div class="raster-2 mitte">
      <div class="konstruktion">
        ${konstruktion}
        <p class="bild-text">Konstruktion im Raster 100 × 100: Quadrat mit Ecken im Radius 24, zwei Blasen mit Ecken im Radius 10. Die Antwort liegt versetzt über der Frage, wie in einem Chat.</p>
      </div>
      <div class="stapel">
        <div class="bedeutung"><span class="punkt" style="background:#fff;box-shadow:inset 0 0 0 .4mm ${linie}"></span><div><b>Die Frage</b><p>Die weiße Blase mit dem türkisen Fragezeichen: Jemand traut sich zu fragen.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:${orange}"></span><div><b>Die Antwort</b><p>Die orange Blase mit dem Rufzeichen antwortet von unten rechts, so wie im Chat.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:${blau}"></span><div><b>Der Rahmen</b><p>Das Dunkelblau der CHS hält beides zusammen: Die Schule gibt den sicheren Rahmen für jede Frage.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:${PASTELL.minze}"></span><div><b>Runde Ecken</b><p>Rundungen wirken freundlich und nahbar. Als App-Icon ist das Zeichen am Handy sofort zu erkennen.</p></div></div>
        <div class="logo-buehne">${wortBild({ hoehe: 96 })}</div>
      </div>
    </div>`,
  ),
)

// 6 Logo-Varianten
const buehne = (inhaltHtml, titel, text, grund = "#fff", dunkel = false) => `<div class="variante">
  <div class="v-buehne ${dunkel ? "dunkel" : ""}" style="background:${grund}">${inhaltHtml}</div>
  <b>${titel}</b><p>${text}</p></div>`
seiten.push(
  seite(
    "04 · Logo",
    "Logo-Varianten und Einsatz",
    `<div class="raster-3">
      ${buehne(wortBild({ hoehe: 70 }), "Hauptlogo quer", "Standard für Website, Briefe, Präsentationen, Plakate. Immer zuerst diese Variante wählen.")}
      ${buehne(wortBild({ art: "hoch", hoehe: 62 }), "Logo hoch", "Für schmale, hohe Flächen: Roll-up, Instagram-Story, T-Shirt-Rücken.")}
      ${buehne(`<div class="mit-spruch">${wortBild({ hoehe: 50 })}${spruch(tinte, 200)}</div>`, "Logo mit Spruch", "Für Plakate, Social Media und die Anmeldeseite: Der Spruch hängt darunter wie eine Schaukel, „helfen“ ist unterstrichen.")}
      ${buehne(`<div class="icons">${zeichen({ groesse: 110 })}<div class="icon-reihe">${zeichen({ groesse: 56 })}${zeichen({ groesse: 32 })}</div></div>`, "App-Icon", "Auf dem Handy-Startbildschirm und in der Seitenleiste der App. Abgerundetes Quadrat, nicht ganz rund.")}
      ${buehne(`<div class="icons">${zeichen({ groesse: 48 })}${zeichen({ groesse: 32 })}${zeichen({ groesse: 16 })}</div>`, "Favicon", "Dasselbe Zeichen ohne Schrift. Auch mit 16 px im Browser-Tab erkennbar: zwei Blasen, zwei Zeichen.")}
      ${buehne(`<div class="browser-tab"><span class="tab">${zeichen({ groesse: 16 })} Nachhilfe CHS Villach</span><span class="tab blass">Neuer Tab</span></div>`, "Im Browser-Tab", "So erscheint das Icon neben dem Seitentitel.", "#E9ECEF")}
    </div>`,
  ),
)

// 7 Positiv / Negativ / SW / Graustufen
const variante = (v, hoehe = 78) => wortBild({ hoehe, variante: v, ...SCHRIFT_FARBEN[v] })
seiten.push(
  seite(
    "04 · Logo",
    "Positiv, Negativ, Schwarz-Weiß",
    `<div class="raster-2 pn">
      ${buehne(variante("farbig"), "Positiv", "Logo dunkel auf hellem Grund (Weiß oder Papier). Die Standardform.", papier)}
      ${buehne(variante("negativ"), "Negativ", "Logo hell auf dunklem Grund (Tinte oder Dunkelblau). Die helle Kante um das Zeichen wird kräftiger, damit es sich vom Grund abhebt.", tinte, true)}
      ${buehne(variante("schwarz"), "Schwarz-Weiß", "Nur Schwarz: Die Blasen bleiben als Weißraum frei, eine schmale Fuge trennt sie. Für Stempel, Gravur und einfarbigen Druck. Auf dunklem Grund dieselbe Form in Weiß.", "#fff")}
      ${buehne(variante("graustufen"), "Graustufen", "Für Schwarz-Weiß-Kopien in der Schule: Quadrat dunkelgrau, Antwort hellgrau, Zeichen fast schwarz.", "#fff")}
    </div>
    <p class="warum"><b>Warum?</b> Das Logo muss überall lesbar bleiben: auf hellem und dunklem Hintergrund (Kontrast) und dort, wo es keine Farbe gibt (Kopierer, Stempel, Gravur).</p>`,
  ),
)

// 8 Schutzraum, Mindestgröße, Teilverwendung
seiten.push(
  seite(
    "04 · Logo",
    "Schutzraum, Mindestgröße, Teilverwendung",
    `<div class="raster-3 oben">
      <div class="stapel">
        <h3>Schutzraum</h3>
        <div class="schutz">
          <div class="schutz-rahmen">${wortBild({ hoehe: 70 })}</div>
          <span class="x x-o">x</span><span class="x x-u">x</span><span class="x x-l">x</span><span class="x x-r">x</span>
        </div>
        <p><b>x = ein Viertel der Zeichenhöhe</b> (so groß wie der Eckenradius des Quadrats). Rund um das Logo bleibt mindestens x frei: kein Text, keine Bilder, kein Rand.</p>
      </div>
      <div class="stapel">
        <h3>Mindestgröße</h3>
        <div class="mindest">
          <div><div class="m-logo">${wortBild({ hoehe: 30 })}</div><span>Druck: 30 mm breit<br>Bildschirm: 120 px</span></div>
          <div><div class="m-logo">${zeichen({ groesse: 30 })}</div><span>Zeichen: 8 mm<br>24 px</span></div>
          <div><div class="m-logo">${zeichen({ groesse: 16 })}</div><span>Favicon<br>ab 16 px</span></div>
        </div>
        <p>Kleiner wird der Schriftzug „CHS Villach“ unlesbar. Darunter nur noch das Zeichen allein verwenden.</p>
      </div>
      <div class="stapel">
        <h3>Teilverwendung</h3>
        <div class="teil ok"><div>${zeichen({ groesse: 54 })}</div><p><b>✓ Zeichen allein</b><br>App-Icon, Favicon, Sticker, Profilbild</p></div>
        <div class="teil ok"><div>${wortBild({ hoehe: 34 })}</div><p><b>✓ Ganzes Logo</b><br>überall, wo Platz ist</p></div>
        <div class="teil nein"><div><span class="nur-wort">Nachhilfe</span></div><p><b>✕ Schriftzug allein</b><br>nicht als Logo. Im Fließtext wird der Name normal geschrieben</p></div>
      </div>
    </div>
    <div class="platzierung">
      <h3>Platzierung</h3>
      <div class="pl-reihe">
        <div class="mini brief"><span class="mini-logo">${wortBild({ hoehe: 14 })}</span><i></i><i></i><i class="kurz"></i><i></i><i class="kurz"></i><b>Brief A4 · oben links</b></div>
        <div class="mini folie"><span class="mini-logo">${wortBild({ hoehe: 11 })}</span><strong>Titel der Folie</strong><i></i><i class="kurz"></i><b>Präsentation · oben links</b></div>
        <div class="mini poster"><strong>Große Überschrift</strong><i></i><i class="kurz"></i><span class="mini-logo unten">${variante("negativ", 12)}</span><b>Plakat · unten links, Negativ</b></div>
        <p>Das Logo sitzt immer an einer Ecke, mit mindestens <b>2x</b> Abstand zum Rand. Pro Seite steht es genau einmal.</p>
      </div>
    </div>`,
  ),
)

// 9 Don'ts
const dont = (html, text) => `<div class="dont"><div class="dont-buehne">${html}<span class="dont-x">✕</span></div><p>${text}</p></div>`
const vertauscht = { grund: orange, frage: blau, antwort: "#FFFFFF", fz: rot, rz: tuerkis, kante: 0 }
seiten.push(
  seite(
    "04 · Logo",
    "So bitte nicht",
    `<div class="raster-4 donts">
      ${dont(`<div style="transform:scaleX(1.4)">${wortBild({ hoehe: 38 })}</div>`, "Nicht verzerren oder stauchen")}
      ${dont(wortBild({ hoehe: 46, variante: vertauscht, text: orange, unter: rot }), "Farben nicht tauschen oder ändern")}
      ${dont(`<div style="transform:rotate(-18deg)">${wortBild({ hoehe: 46 })}</div>`, "Nicht drehen oder kippen")}
      ${dont(`<div style="filter:drop-shadow(5px 6px 0 #a3a3a3) drop-shadow(0 0 8px #ff00ff)">${wortBild({ hoehe: 46 })}</div>`, "Keine Schatten, Glanz oder Effekte")}
      ${dont(`<div class="unruhig">${wortBild({ hoehe: 46 })}</div>`, "Nicht auf unruhigen Bildern oder Mustern")}
      ${dont(`<div class="wm wm-quer" style="--h:46px">${zeichen({ groesse: 46 })}<div class="wm-text"><span style="font-family:'Comic Sans MS',cursive;font-size:24px;color:${tinte}">Nachhilfe</span><span style="font-family:Georgia;font-size:9px;color:${gedaempft}">CHS Villach</span></div></div>`, "Schrift nicht austauschen")}
      ${dont(`<div style="display:flex;align-items:center;gap:4px">${zeichen({ groesse: 46 })}<span style="font:800 20px 'Open Sans';color:${tinte};margin-left:46px">Nachhilfe</span></div>`, "Abstände nicht verändern")}
      ${dont(`<div style="opacity:.35">${wortBild({ hoehe: 46 })}</div>`, "Nicht blass oder durchsichtig")}
    </div>`,
  ),
)

// 10 Farben
seiten.push(
  seite(
    "05 · Farben",
    "Farbpalette",
    `<h3 class="abschnitt">Die vier Farben der CHS <span>aus dem Logo der Schule, je eine für einen Schulzweig</span></h3>
    <div class="raster-4">${primaer.map((f) => farbKarte(f)).join("")}</div>
    <h3 class="abschnitt">Grund- und Pastellfarben <span>Schrift, Flächen, Fächer, Avatar-Hintergründe</span></h3>
    <div class="raster-10">${sekundaer.map((f) => farbKarte(f, false)).join("")}</div>
    <p class="fein">Die vier CHS-Farben sind genau die Werte aus dem Logo der Schule. Marken-Türkis ist eine Spur dunkler als das CHS-Türkis, damit weiße Schrift darauf und türkise Schrift auf Weiß gut lesbar sind. CMYK-Werte sind Richtwerte, ohne Farbprofil aus RGB umgerechnet: vor dem Druck mit der Druckerei abstimmen (z. B. ISO Coated v2). Verteilung als Faustregel: 60 % Papier und Weiß, 25 % Tinte und Dunkelblau, 10 % Türkis, 5 % Orange und Rot.</p>`,
  ),
)

// 11 Kontraste
seiten.push(
  seite(
    "05 · Farben",
    "Farbkombinationen und Kontrast",
    `<p class="lead schmal">Lesbarkeit geht vor. Text braucht ein Kontrastverhältnis von mindestens <b>4,5 : 1</b> (Barrierefreiheit nach WCAG), große Schrift ab 18 pt mindestens 3 : 1.</p>
    <div class="raster-4 kontraste">${paare.map(kontrastKarte).join("")}</div>
    <div class="verteilung">
      <span style="flex:60;background:${papier};color:${tinte}">Papier/Weiß 60 %</span>
      <span style="flex:25;background:${tinte}">Tinte, Dunkelblau 25 %</span>
      <span style="flex:10;background:${marke}">Türkis 10 %</span>
      <span style="flex:5;background:${orange};color:${tinte}">5 %</span>
    </div>`,
  ),
)

// 12 Typografie
seiten.push(
  seite(
    "06 · Schrift",
    "Typografie",
    `<div class="raster-3 oben schrift">
      <div class="schrift-karte">
        <span class="etikett">Hausschrift · Logo, Überschriften und Text</span>
        <div class="probe" style="font-family:'Open Sans';font-weight:800">Aa</div>
        <h4 style="font-family:'Open Sans';font-weight:800;font-size:22pt;margin:0">Open Sans</h4>
        <p class="abc" style="font-family:'Open Sans';font-weight:600">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>ÄÖÜ äöü ß 0123456789 ?!&amp;</p>
        <p>Dieselbe Schrift wie auf der Website der CHS Villach: offen, freundlich und auch klein am Handy sehr gut lesbar. Schnitte Regular (400) bis ExtraBold (800). Frei verwendbar (Open Font License).</p>
      </div>
      <div class="schrift-karte">
        <span class="etikett">Zur Wahl · nur für Überschriften</span>
        <div class="probe" style="font-family:'Bricolage Grotesque';font-weight:800">Aa</div>
        <h4 style="font-family:'Bricolage Grotesque';font-weight:800;font-size:20pt;margin:0">Bricolage Grotesque</h4>
        <h4 style="font-family:'Plus Jakarta Sans';font-weight:800;font-size:15pt;margin:0">Plus Jakarta Sans</h4>
        <p>In der App kann die Schule für Überschriften auch eine dieser beiden Schriften wählen (Erscheinungsbild, Vorlage „Klassik“). Beide frei verwendbar. Im Logo steht immer Open Sans.</p>
      </div>
      <div class="schrift-karte">
        <span class="etikett">Korrespondenzschrift</span>
        <div class="probe" style="font-family:Arial;font-weight:700">Aa</div>
        <h4 style="font-family:Arial;font-weight:700;font-size:20pt;margin:0">Arial</h4>
        <p class="abc" style="font-family:Arial">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>ÄÖÜ äöü ß 0123456789 ?!&amp;</p>
        <p>Für E-Mails, Briefe, Word-Dokumente und Formulare. Auf jedem Computer vorhanden, keine Lizenzprobleme, gut lesbar.</p>
        <p class="hand hand-probe">+ Handschrift „Caveat“ nur für Notizen, Sticker und Moodboards</p>
      </div>
    </div>
    <div class="hierarchie">
      <div><span>H1 · Open Sans 800 · 28 pt</span><b style="font:800 28pt 'Open Sans';letter-spacing:-.02em">Finde deinen Tutor</b></div>
      <div><span>H2 · Open Sans 700 · 18 pt</span><b style="font:700 18pt 'Open Sans'">Deine nächsten Termine</b></div>
      <div><span>Text · Open Sans 400 · 11 pt</span><b style="font:400 11pt 'Open Sans'">Lena erklärt dir Rechnungswesen, am Dienstag in Raum 2.02.</b></div>
      <div><span>Label · Open Sans 700 · 8 pt, Versalien</span><b style="font:700 8pt 'Open Sans';letter-spacing:.12em;text-transform:uppercase;color:${marke}">Rechtliches</b></div>
    </div>
    <p class="fein">Kerning und Laufweite: Überschriften leicht enger (−2 %), Labels in Versalien weiter (+12 %), Fließtext normal. Zeilenabstand Text 150 %, Überschriften 110 %.</p>`,
  ),
)

// 13 Sekundäre Stilelemente
const fachChip = (t, f) => `<span class="fach" style="background:${f}">${t}</span>`
seiten.push(
  seite(
    "07 · Gestaltung",
    "Sekundäre Stilelemente",
    `<div class="raster-3 oben stil">
      <div class="stil-karte"><h4>Farbband der Schule</h4><div class="band-flaeche">${band("band-gross")}<div class="band-beispiel">${band()}<span>Tutoren · Schuljahr 2026/27</span><b>Finde deinen Tutor</b></div></div><p>Die vier Farben der CHS als schmales Band über jeder Seitenüberschrift und auf der Anmeldeseite. Immer in dieser Reihenfolge.</p></div>
      <div class="stil-karte"><h4>Fach-Chips in Pastell</h4><div class="chips">${fachChip("Mathematik", PASTELL.himmel)}${fachChip("Deutsch", PASTELL.rosa)}${fachChip("Englisch", PASTELL.minze)}${fachChip("Rechnungswesen", PASTELL.butter)}${fachChip("BWL", PASTELL.lila)}${fachChip("Italienisch", PASTELL.pfirsich)}</div><p>Jedes Fach hat seine Pastellfarbe. Schrift immer in Tinte.</p></div>
      <div class="stil-karte"><h4>3D-Knöpfe</h4><div class="knoepfe"><span class="knopf k-orange">In Teams schreiben</span><span class="knopf k-tuerkis">Tutor werden</span><span class="knopf k-hell">Abbrechen</span></div><p>Knöpfe haben eine Kante unten und sinken beim Drücken ein. Orange nur für die wichtigste Aktion einer Seite.</p></div>
      <div class="stil-karte"><h4>Rundungen</h4><div class="radien"><span style="border-radius:10px">10</span><span style="border-radius:14px">14</span><span style="border-radius:18px">18</span><span style="border-radius:26px">26</span></div><p>Ein Grundwert, daraus abgeleitet: Knöpfe 10, Kacheln 14, Karten 18, große Bänder 26 px. Nie ganz rund.</p></div>
      <div class="stil-karte"><h4>Figuren</h4><div class="figuren">${[0, 1, 2, 3, 4].map((i) => `<img src="${fig(i)}">`).join("")}</div><p>Eigene, freundliche Figuren statt Fotos. Jede Person stellt sich ihren Look selbst zusammen.</p></div>
      <div class="stil-karte"><h4>Icons</h4><div class="icon-satz">${["M4 6h16M4 12h16M4 18h10", "M12 3v18M3 12h18", "M5 12l4 4 10-10", "M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11z", "M4 5h16v11H8l-4 4z", "M8 3v4M16 3v4M4 9h16M5 5h14v15H5z"].map((d) => `<svg viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="${tinte}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`).join("")}</div><p>Linien-Icons (Lucide), 1,8 px Strich, runde Enden: passen zu den runden Formen des Logos.</p></div>
    </div>`,
  ),
)

// 14 Bildsprache
const bildFarben = [PASTELL.himmel, PASTELL.rosa, PASTELL.minze, PASTELL.butter, PASTELL.lila, PASTELL.pfirsich]
seiten.push(
  seite(
    "08 · Bildsprache",
    "Bildsprache",
    `<div class="raster-2 oben">
      <div class="stapel">
        <div class="karte"><h4>Ziel und Wirkung</h4><p>Freundlich, warm, jung und ruhig. Die Bilder sollen sagen: „Hier hilft man sich gern.“ Kein Leistungsdruck, keine Prüfungsangst, keine Stockfotos mit perfekten Models.</p></div>
        <div class="karte"><h4>Motive</h4><ul class="haken"><li><b>Illustrierte Figuren</b> statt Fotos von Schülerinnen und Schülern (Datenschutz)</li><li>Alltag in der Schule: zu zweit am Tisch, am Handy, vor der Schularbeit</li><li>Vielfalt: verschiedene Hautfarben, Frisuren, Brillen, Kleidung</li><li>Gesten des Helfens: winken, zeigen, erklären, gemeinsam lachen</li></ul></div>
        <div class="karte"><h4>Einsatzbereiche</h4><p><b>App:</b> Avatare und Begrüßung · <b>Social Media:</b> Figuren auf Pastellgrund · <b>Plakate und Flyer:</b> Figuren + große Überschrift · <b>Präsentationen:</b> Screens der App</p></div>
        <div class="karte warnung"><h4>Vermeiden</h4><p>Echte Fotos von Schülern ohne Einwilligung, düstere Farbfilter, Comic-Übertreibung, fremde Figuren und Marken.</p></div>
      </div>
      <div class="bild-raster">
        ${[0, 1, 2, 3, 4, 5].map((i) => `<div class="bild" style="background:${bildFarben[i]}"><img src="${fig(i)}"></div>`).join("")}
        <div class="bild-regeln"><span class="hand">So bauen wir Bilder:</span><p>Figur freigestellt · Hintergrund in einer Pastellfarbe · Blick zur Betrachterin oder zum Betrachter · eine Geste (winken, zeigen) · viel Luft rundherum</p></div>
      </div>
    </div>`,
  ),
)

// 15 Mockups 1: Visitenkarte, T-Shirt
const tshirt = `<svg viewBox="0 0 300 300" class="shirt"><path d="M95 30 L60 42 L18 86 L46 122 L72 102 L72 282 L228 282 L228 102 L254 122 L282 86 L240 42 L205 30 C196 52 174 64 150 64 C126 64 104 52 95 30 Z" fill="${tinte}"/><path d="M95 30 C104 52 126 64 150 64 C174 64 196 52 205 30" fill="none" stroke="#34465C" stroke-width="5"/><path d="M72 102 L72 282" stroke="#18222D" stroke-width="2"/><path d="M228 102 L228 282" stroke="#18222D" stroke-width="2"/></svg>`
seiten.push(
  seite(
    "09 · Anwendung",
    "Mockups: Visitenkarte und T-Shirt",
    `<div class="raster-2 mock">
      <div class="tisch">
        <div class="vk vk-vorne">
          ${wortBild({ hoehe: 34 })}
          <div class="vk-person"><b>Basti Klaus</b><span>Projektleitung · Schülervertretung</span></div>
          <div class="vk-kontakt"><span>CHS Villach</span><span>bastild.github.io/nachhilfe-chs-villach</span></div>
        </div>
        <div class="vk vk-hinten">
          <div class="vk-zeichen">${zeichen({ groesse: 74, variante: "negativ" })}</div>
          <span class="hand">Frag einfach.<br>Wir erklären's.</span>
          ${band("vk-band")}
        </div>
        <span class="mock-label">Visitenkarte 85 × 55 mm · Vorder- und Rückseite</span>
      </div>
      <div class="tisch tisch-hell">
        <div class="shirt-wrap">${tshirt}<div class="shirt-druck">${zeichen({ groesse: 60, variante: "negativ" })}<span>Nachhilfe</span><em class="hand">ich helfe!</em></div></div>
        <span class="mock-label">T-Shirt für Tutorinnen und Tutoren · Brustdruck Negativ-Logo</span>
      </div>
    </div>`,
  ),
)

// 16 Mockups 2: Website, App, Plakat
seiten.push(
  seite(
    "09 · Anwendung",
    "Mockups: Website, App und Plakat",
    `<div class="mock2">
      <div class="laptop">
        <div class="laptop-schirm"><img src="${shot("01-start-computer.jpg")}"></div>
        <div class="laptop-boden"></div>
        <span class="mock-label">Website / Web-App am Laptop</span>
      </div>
      <div class="handy-gruppe">
        <div class="handy"><img src="${shot("04-tutoren-filter-handy.jpg")}"></div>
        <div class="homescreen">
          <div class="hs-raster">
            ${[PASTELL.rosa, PASTELL.himmel, PASTELL.minze, PASTELL.butter, PASTELL.lila, PASTELL.pfirsich].map((c) => `<span class="hs-app" style="background:${c}"></span>`).join("")}
            <span class="hs-unser">${zeichen({ groesse: 54 })}<i>Nachhilfe</i></span>
            ${["#E9ECEF", "#D5EDEF"].map((c) => `<span class="hs-app" style="background:${c}"></span>`).join("")}
          </div>
        </div>
        <span class="mock-label">App am Handy · App-Icon am Startbildschirm</span>
      </div>
      <div class="plakat">
        <div class="pl-muster"></div>
        <div class="pl-inhalt">
          ${variante("negativ", 30)}
          ${band("pl-band")}
          <h3>Du kannst Mathe?<br><span>Erklär's weiter.</span></h3>
          <div class="pl-figuren"><img src="${fig(0)}"><img src="${fig(3)}"></div>
          <p>Werde Tutorin oder Tutor in der Nachhilfe-App der SV.</p>
          <span class="pl-knopf">Jetzt in der App bewerben</span>
        </div>
        <span class="mock-label">Plakat A3 für die Gänge</span>
      </div>
    </div>`,
  ),
)

// 17 Designbegründung
seiten.push(
  seite(
    "10 · Begründung",
    "Designbegründung",
    `<div class="raster-3 oben begruendung">
      <div class="karte"><span class="b-icon" style="background:#E9ECEF">${band("b-band")}</span><h4>Farben</h4><p>Die vier Farben kommen aus dem Logo der <b>CHS Villach</b>, je eine für einen Schulzweig. So sieht man sofort: Diese App gehört zur Schule. <b>Dunkelblau</b> gibt Ruhe und einen sicheren Rahmen, <b>Türkis</b> wirkt frisch und vertrauenswürdig, <b>Orange</b> steht für Wärme und Hilfsbereitschaft und markiert sparsam die wichtigste Aktion. <b>Rot</b> bleibt für Hinweise. Für Text und Knöpfe ist das Türkis eine Spur dunkler, damit alle Textkombinationen mindestens 4,5 : 1 Kontrast erreichen.</p></div>
      <div class="karte"><span class="b-icon" style="background:#FDEBCB">${zeichen({ groesse: 24 })}</span><h4>Formen</h4><p>Zwei <b>Sprechblasen</b> zeigen, worum es geht: ein Gespräch zwischen zwei Menschen. Die weiße <b>fragt</b>, die orange <b>antwortet</b>, von unten rechts wie in einem Chat. Das <b>abgerundete Quadrat</b> ist die Form eines App-Icons: Das Zeichen wirkt am Handy, im Browser-Tab und auf Papier gleich. <b>Runde Ecken</b> stehen für Gemeinschaft und Nähe. Wenige, klare Formen halten das Zeichen auch mit 16 px erkennbar.</p></div>
      <div class="karte"><span class="b-icon" style="background:#C7EEDD;color:#11704A">Aa</span><h4>Schrift</h4><p><b>Open Sans</b> ist die Schrift der Website der CHS: offen, freundlich und am Handy sehr gut lesbar. So passen App und Schule zusammen. Im Logo steht „Nachhilfe“ in ExtraBold mit leicht engerer Laufweite, damit das Wort kompakt wirkt. „CHS Villach“ steht in Versalien mit weiter Laufweite: ruhig, ordentlich und klar untergeordnet (visuelle Hierarchie). Der <b>Spruch</b> hängt wie eine Schaukel, „helfen“ ist unterstrichen.</p></div>
    </div>
    <div class="fazit">
      <div class="fazit-logo">${wortBild({ hoehe: 60 })}${spruch(tinte, 210)}</div>
      <p>Das Ergebnis ist eine Marke, die <b>freundlich, sicher und auf Augenhöhe</b> wirkt und sichtbar zur CHS Villach gehört, so wie eine gute Mitschülerin, die einem gerne etwas erklärt.</p>
    </div>`,
  ),
)

// 18 Dateien und Checkliste
seiten.push(
  seite(
    "11 · Abgabe",
    "Dateien und Checkliste",
    `<div class="raster-2 oben">
      <div class="karte">
        <h4>Logo-Dateien (Ordner „logo“)</h4>
        <table class="dateien">
          <tr><th>Format</th><th>Wofür</th></tr>
          <tr><td>SVG</td><td>Web und Weiterbearbeitung, Schrift in Pfade umgewandelt</td></tr>
          <tr><td>PDF</td><td>Druck (Vektor), lässt sich in Illustrator öffnen und als .ai speichern</td></tr>
          <tr><td>PNG</td><td>transparent, 4-fache Auflösung, für Word, PowerPoint, Social Media</td></tr>
        </table>
        <p class="fein">Varianten: Logo quer (farbig, negativ, schwarz, Graustufen), Logo hoch (farbig, negativ), Zeichen allein (farbig, negativ, schwarz, weiß, Graustufen), App-Icon (512 px), Favicon (64 px).</p>
        <p class="fein">Farbmodus: RGB für Bildschirm. Für den Druck in Illustrator auf CMYK umstellen (Werte siehe Kapitel 05).</p>
      </div>
      <div class="karte">
        <h4>Inhalt des Styleguides</h4>
        <ul class="check">
          <li>Corporate Identity: Angebot, Unternehmensart, Ziele <i>S. 03</i></li>
          <li>Zielgruppe und Logoart <i>S. 04</i></li>
          <li>Moodboard <i>S. 05</i></li>
          <li class="offen">Handskizzen <em>Scan noch einfügen</em> <i>S. 06</i></li>
          <li>Farbiges Logo + Schwarz-Weiß-Logo <i>S. 08, 09</i></li>
          <li>Positiv- und Negativversion, Favicon/Icon <i>S. 08, 09</i></li>
          <li>Schutzraum, Mindestgröße, Don'ts <i>S. 10, 11</i></li>
          <li>Farbpalette mit HEX-, RGB- und CMYK-Werten <i>S. 12</i></li>
          <li>Schriften (Typografie) <i>S. 14</i></li>
          <li>Mockups <i>S. 17, 18</i></li>
          <li>Designbegründung <i>S. 19</i></li>
        </ul>
      </div>
    </div>
    <div class="online">
      ${zeichen({ groesse: 60, variante: "negativ" })}
      <div><b>Die App online ansehen</b><span>bastild.github.io/nachhilfe-chs-villach</span></div>
      <div><b>Quellcode und Logo-Dateien</b><span>github.com/BastiLd/nachhilfe-chs-villach</span></div>
      <p class="hand">Danke fürs Lesen!</p>
    </div>`,
  ),
)

// Inhaltsverzeichnis einsetzen (Seite 2)
const inhaltSeite = (() => {
  const merk = seitenNr
  seitenNr = 1
  const html = seite(
    "",
    "Inhalt",
    `<div class="inhalt">
      ${inhalt
        .map((e, i) => {
          const neu = i === 0 || inhalt[i - 1].kapitel !== e.kapitel
          return `<div class="inhalt-zeile ${neu ? "neu" : ""}"><span class="ik">${neu ? e.kapitel : ""}</span><span class="it">${e.titel}</span><span class="ip">${String(e.nr).padStart(2, "0")}</span></div>`
        })
        .join("")}
    </div>
    <div class="inhalt-deko">${zeichen({ groesse: 200 })}<p class="hand">Eine fragt, eine antwortet.</p></div>`,
    { inInhalt: false },
  )
  seitenNr = merk
  return html
})()
const alleSeiten = seiten.map((s) => (s === "@@INHALT@@" ? inhaltSeite : s)).join("\n")

// ---------- CSS ----------
const css = `
${SCHRIFTEN_CSS(url(HIER, "schriften"))}
${WORTMARKE_CSS}
@page { size: 297mm 210mm; margin: 0 }
* { box-sizing: border-box }
html, body { margin: 0; background: ${papier}; color: ${tinte}; font-family: "Open Sans", sans-serif; font-size: 9.4pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact }
h1, h2, h3, h4 { font-family: "Open Sans"; margin: 0; line-height: 1.1 }
p { margin: 0 }
.hand { font-family: "Caveat", cursive; font-weight: 600 }
.seite { width: 297mm; height: 210mm; padding: 14mm 16mm 13mm; position: relative; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; gap: 6mm; background: ${papier} }
.seite.ohne-rand { padding: 0 }
.kopf { display: flex; justify-content: space-between; align-items: center; font-size: 7.4pt; color: ${gedaempft}; font-weight: 600; letter-spacing: .02em }
.kopf-marke { display: flex; gap: 2.5mm; align-items: center }
.kopf-kap { font-weight: 800; color: ${marke}; text-transform: uppercase; letter-spacing: .14em }
.titel { font-size: 25pt; font-weight: 800; letter-spacing: -.02em; margin-top: -1mm }
.titel::after { content: ""; display: block; width: 18mm; height: 2mm; border-radius: 2mm; background: linear-gradient(90deg, ${tuerkis} 0 25%, ${rot} 25% 50%, ${orange} 50% 75%, ${blau} 75%); margin-top: 3mm }
.fuss { position: absolute; left: 16mm; right: 16mm; bottom: 7mm; display: flex; justify-content: space-between; font-size: 7pt; color: ${gedaempft} }
.seitenzahl { font-weight: 800; color: ${tinte}; font-size: 9pt }
.raster-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9mm; flex: 1; min-height: 0 }
.raster-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6mm }
.raster-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5mm }
.raster-10 { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 2mm }
.mitte { align-items: center }
.oben { align-items: start }
.stapel { display: flex; flex-direction: column; gap: 3.5mm }
.lead { font-size: 11pt; line-height: 1.55 }
.lead.schmal { max-width: 200mm }
.fein { font-size: 7.6pt; color: ${gedaempft} }
.karte { background: #fff; border-radius: 5mm; padding: 5mm 6mm; box-shadow: 0 1mm 4mm rgb(34 48 63 / .06) }
.karte h4 { font-size: 11.5pt; font-weight: 800; margin-bottom: 1.5mm }
.karte.warnung { background: #FBE4E1 }
ul.haken { margin: 0; padding: 0; list-style: none; display: grid; gap: 1.4mm }
ul.haken li { padding-left: 5mm; position: relative }
ul.haken li::before { content: ""; position: absolute; left: 0; top: 1.6mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: ${orange} }
h3 { font-size: 14pt; font-weight: 800 }
h3.abschnitt { font-size: 12.5pt; display: flex; gap: 3mm; align-items: baseline }
h3.abschnitt span { font-weight: 500; font-size: 8.4pt; color: ${gedaempft} }

/* Farbband der Schule */
.band { display: inline-flex; width: 16mm; height: 1.6mm; border-radius: 1mm; overflow: hidden; vertical-align: middle }
.band i { flex: 1 }

/* Deckblatt */
.deck { display: grid; grid-template-columns: 128mm 1fr; height: 100% }
.deck-links { background: ${marke}; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9mm; overflow: hidden }
.deck-zeichen { position: relative; filter: drop-shadow(0 4mm 8mm rgb(15 24 32 / .35)) }
.deck-zeichen svg { display: block }
.deck-muster { position: absolute; inset: 0; opacity: .1; background-image: radial-gradient(circle at 30% 30%, #fff 0 4.5mm, transparent 4.6mm), radial-gradient(circle at 70% 70%, #fff 0 3.2mm, transparent 3.3mm); background-size: 22mm 22mm }
.deck-spruch { position: relative }
.deck-rechts { padding: 22mm 20mm 18mm; display: flex; flex-direction: column; justify-content: space-between }
.deck-band { width: 22mm; height: 2.2mm; margin-bottom: 4mm }
.ueber { text-transform: uppercase; letter-spacing: .2em; font-weight: 800; color: ${marke}; font-size: 10pt; margin-bottom: 3mm }
.deck h1 { font-size: 58pt; font-weight: 800; letter-spacing: -.03em; line-height: .95 }
.deck-sub { font-size: 12pt; color: ${gedaempft}; margin-top: 5mm; max-width: 120mm }
.deck-meta { display: grid; gap: 1.5mm; font-size: 9pt; border-top: .4mm solid ${linie}; padding-top: 5mm }
.deck-meta b { display: inline-block; width: 26mm; color: ${gedaempft}; font-weight: 600 }

/* Inhalt */
.inhalt { display: grid; gap: 0; width: 160mm; margin-top: 2mm }
.inhalt-zeile { display: grid; grid-template-columns: 42mm 1fr 12mm; padding: 1.05mm 0; border-bottom: .3mm solid ${linie}; font-size: 9.4pt }
.inhalt-zeile.neu { border-top: .5mm solid ${tinte}; margin-top: .6mm }
.ik { color: ${marke}; font-weight: 800; font-size: 7.8pt; text-transform: uppercase; letter-spacing: .1em; padding-top: .7mm }
.it { font-weight: 600 }
.ip { text-align: right; font-weight: 800 }
.inhalt-deko { position: absolute; right: 26mm; top: 50mm; text-align: center }
.inhalt-deko svg { filter: drop-shadow(0 3mm 6mm rgb(34 48 63 / .22)) }
.inhalt-deko p { font-size: 18pt; color: ${gedaempft}; transform: rotate(-3deg); margin-top: 4mm }

/* Unternehmen */
.steckbrief { width: 100%; border-collapse: collapse; margin-top: 5mm }
.steckbrief th { text-align: left; width: 24mm; color: ${gedaempft}; font-weight: 600; vertical-align: top; padding: 1.6mm 0; border-bottom: .3mm solid ${linie} }
.steckbrief td { padding: 1.6mm 0; border-bottom: .3mm solid ${linie} }
.ziele { margin-top: auto }
.ziele h3 { font-size: 12pt; margin-bottom: 2.5mm }
.ziel { background: #fff; border-radius: 4mm; padding: 3.5mm 4mm; display: grid; gap: .8mm; font-size: 8.4pt }
.ziel b { font-size: 10pt }
.ziel-nr { width: 6mm; height: 6mm; border-radius: 1.8mm; background: ${blau}; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 8pt }

/* Zielgruppe */
.frage { background: #fff; border-radius: 4mm; padding: 3.5mm 5mm; display: grid; grid-template-columns: 30mm 1fr; gap: 4mm }
.frage span { font-weight: 800; color: ${marke}; font-size: 7.8pt; text-transform: uppercase; letter-spacing: .08em; padding-top: .6mm }
.logoarten { width: 100%; border-collapse: separate; border-spacing: 0 1mm; font-size: 8.6pt }
.logoarten th { text-align: left; padding: 2mm 3mm; background: #fff; border-radius: 2mm 0 0 2mm; width: 40mm }
.logoarten td { padding: 2mm 3mm; background: #fff }
.logoarten td:last-child { border-radius: 0 2mm 2mm 0; color: ${gedaempft}; font-style: italic }
.logoarten tr.gewaehlt th, .logoarten tr.gewaehlt td { background: ${blau}; color: #fff }
.logoarten tr.gewaehlt td:last-child { color: #C9D3E0 }
.logo-buehne { background: #fff; border-radius: 5mm; padding: 9mm; display: flex; justify-content: center; align-items: center }
.logo-buehne.klein { padding: 7mm }

/* Moodboard */
.seite-mood { background: #ECEEF1; background-image: radial-gradient(#D5DAE0 .5mm, transparent .6mm); background-size: 6mm 6mm }
.mood { position: absolute; inset: 0 }
.mood-titel { position: absolute; left: 16mm; top: 19mm; font-size: 40pt; font-family: "Caveat"; font-weight: 700; transform: rotate(-2deg) }
.mood-titel u { text-decoration-color: ${orange}; text-decoration-thickness: 1.2mm; text-underline-offset: 1.5mm }
.mood-unter { position: absolute; left: 18mm; top: 36mm; font-size: 17pt; color: ${gedaempft} }
.polaroid { position: absolute; margin: 0; background: #fff; padding: 2.6mm 2.6mm 0; box-shadow: 0 1.5mm 4mm rgb(34 48 63 / .18) }
.pol-bild { aspect-ratio: 1; overflow: hidden }
.pol-bild img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block }
.polaroid figcaption { text-align: center; font-size: 15pt; padding: 1mm 0 1.5mm; color: ${tinte} }
.klebe { position: absolute; height: 6.5mm; z-index: 3; opacity: .9 }
.notiz { position: absolute; padding: 4mm 4mm 5mm; font-size: 17pt; line-height: 1.05; box-shadow: 0 1mm 3mm rgb(34 48 63 / .14); z-index: 2 }
.mood-logo { position: absolute; z-index: 2; filter: drop-shadow(0 2mm 3mm rgb(34 48 63 / .25)) }
.chip-farbe { position: absolute; background: #fff; padding: 1.5mm; width: 38mm; display: grid; grid-template-columns: 10mm 1fr; grid-template-rows: auto auto; column-gap: 2.5mm; box-shadow: 0 1mm 3mm rgb(34 48 63 / .14); z-index: 2 }
.chip-farbe span { grid-row: span 2; height: 10mm; border-radius: 1mm }
.chip-farbe b { font-size: 14pt; line-height: 1 }
.chip-farbe i { font-style: normal; font-size: 7pt; color: ${gedaempft}; font-family: Consolas, monospace }
.mood-schrift { position: absolute; background: ${blau}; color: #fff; border-radius: 3mm; padding: 3mm 5mm; display: flex; gap: 4mm; align-items: center; font-size: 8.5pt; z-index: 2 }
.mood-schrift .aa { font-weight: 800; font-size: 26pt; color: ${orange} }
.mood-kritzel { position: absolute; left: 0; top: 14mm; width: 297mm; height: 180mm; pointer-events: none; z-index: 4 }
.mood-worte { position: absolute; left: 216mm; top: 86mm; display: flex; flex-direction: column; font-size: 19pt; line-height: 1; transform: rotate(4deg); gap: 1mm }

/* Skizzen */
.skizzen-seite { display: grid; grid-template-columns: 1fr 62mm; gap: 6mm; flex: 1; min-height: 0 }
.skizzen { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: 1fr 1fr; gap: 3mm 8mm; background: #fff; border-radius: 4mm; padding: 5mm; background-image: linear-gradient(#EEF1F6 .25mm, transparent .25mm), linear-gradient(90deg, #EEF1F6 .25mm, transparent .25mm); background-size: 5mm 5mm }
.skizze { position: relative; display: grid; grid-template-columns: 46mm 1fr; grid-template-rows: auto 1fr; align-items: center; column-gap: 4mm; padding: 2mm 3mm }
.skizze svg { grid-row: span 2; width: 46mm; height: auto }
.skizze b { align-self: end; font-size: 18pt; line-height: 1 }
.skizze p { align-self: start; font-size: 14pt; color: ${gedaempft}; line-height: 1.05; margin-top: 1mm }
.sk-nr { position: absolute; left: 0; top: -1mm; font-size: 22pt; color: ${marke} }
.skizze.gewaehlt::before { content: ""; position: absolute; inset: 0 auto 0 -1mm; width: 54mm; border: .6mm solid ${orange}; border-radius: 48% 52% 45% 55% / 52% 46% 54% 48%; transform: rotate(-2deg) }
.sk-kreis { position: absolute; right: 2mm; bottom: 2mm; background: ${orange}; color: ${tinte}; font-size: 13pt; padding: 0 2.5mm; border-radius: 2mm; transform: rotate(6deg) }
.scan-platz { border: .6mm dashed #AEB6BF; border-radius: 4mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 6mm; gap: 3mm; color: ${gedaempft}; font-size: 8pt }
.scan-platz .hand { font-size: 18pt; color: ${tinte}; line-height: 1.05 }
.weg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm; font-size: 8.2pt }
.weg div { border-top: .8mm solid ${tinte}; padding-top: 2mm }
.weg b { font-size: 10pt; font-weight: 800 }

/* Konstruktion */
.konstruktion { display: flex; flex-direction: column; align-items: center; gap: 2mm }
.bild-text { font-size: 7.8pt; color: ${gedaempft}; text-align: center; max-width: 110mm }
.bedeutung { display: grid; grid-template-columns: 7mm 1fr; gap: 3mm; align-items: start }
.bedeutung .punkt { width: 7mm; height: 7mm; border-radius: 50% }
.bedeutung b { font-size: 11.5pt; font-weight: 800 }

/* Varianten */
.variante { display: flex; flex-direction: column; gap: 1.5mm; font-size: 8.2pt }
.variante b { font-size: 10.5pt; font-weight: 800; margin-top: 1mm }
.v-buehne { height: 44mm; border-radius: 4mm; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 .3mm ${linie} }
.pn .v-buehne { height: 35mm }
.pn { gap: 3mm 9mm }
.icons { display: flex; align-items: center; gap: 6mm }
.icons svg { filter: drop-shadow(0 1mm 1.5mm rgb(34 48 63 / .2)) }
.icon-reihe { display: flex; flex-direction: column; gap: 3mm; align-items: center }
.mit-spruch { display: flex; flex-direction: column; align-items: center; gap: 1.5mm }
.browser-tab { display: flex; gap: 1mm; align-items: end; width: 85%; border-bottom: 1.5mm solid #fff }
.browser-tab .tab { background: #fff; border-radius: 2.5mm 2.5mm 0 0; padding: 2.5mm 4mm; display: flex; gap: 2mm; align-items: center; font-size: 8pt; font-weight: 600 }
.browser-tab .tab.blass { background: transparent; color: ${gedaempft} }
.warum { background: #fff; border-left: 1.5mm solid ${orange}; padding: 3mm 5mm; border-radius: 0 3mm 3mm 0 }

/* Schutzraum */
.schutz { position: relative; background: #fff; border-radius: 4mm; padding: 13mm 11mm; display: flex; justify-content: center }
.schutz-rahmen { outline: .4mm dashed ${orange}; outline-offset: 17.5px }
.x { position: absolute; font-family: "Caveat"; font-weight: 700; font-size: 15pt; color: #B65F00 }
.x-o { top: 1mm; left: 50% } .x-u { bottom: 0; left: 50% } .x-l { left: 2.5mm; top: 42% } .x-r { right: 2.5mm; top: 42% }
.mindest { background: #fff; border-radius: 4mm; padding: 6mm 5mm; display: grid; gap: 4mm }
.mindest > div { display: grid; grid-template-columns: 36mm 1fr; align-items: center; gap: 3mm; font-size: 8pt; color: ${gedaempft} }
.m-logo { display: flex; justify-content: center }
.teil { background: #fff; border-radius: 4mm; padding: 3mm 4mm; display: grid; grid-template-columns: 36mm 1fr; align-items: center; gap: 3mm; font-size: 8pt }
.teil > div { display: flex; justify-content: center }
.teil.ok b { color: #11704A } .teil.nein b { color: #B42339 }
.nur-wort { font: 800 15pt "Open Sans"; letter-spacing: -.02em }

/* Don'ts */
.dont { display: flex; flex-direction: column; gap: 2mm; font-size: 8.4pt; font-weight: 600 }
.dont-buehne { position: relative; height: 52mm; background: #fff; border-radius: 4mm; display: flex; align-items: center; justify-content: center; overflow: hidden }
.dont-x { position: absolute; right: 2.5mm; top: 2mm; width: 7mm; height: 7mm; border-radius: 50%; background: #C8324A; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 9pt }
.unruhig { padding: 4mm; background: repeating-linear-gradient(45deg, ${orange} 0 3mm, ${tuerkis} 3mm 6mm, #FFF0B8 6mm 9mm) }

/* Farben */
.fk { background: #fff; border-radius: 4mm; overflow: hidden; display: flex; flex-direction: column }
.fk-flaeche { height: 24mm; padding: 3mm 4mm; display: flex; flex-direction: column; justify-content: end; font-size: 12.5pt; line-height: 1.15 }
.fk-flaeche b { font-weight: 800 }
.fk-flaeche span { font-size: 7.4pt; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; opacity: .9 }
.fk.klein .fk-flaeche { height: 14mm; font-size: 7.6pt; padding: 2mm; box-shadow: inset 0 -.3mm 0 ${linie} }
.fk dl { display: grid; grid-template-columns: auto 1fr; gap: .3mm 3mm; margin: 0; padding: 3mm 4mm 2mm; font-size: 7.8pt }
.fk.klein dl { padding: 1.8mm 2mm; font-size: 5.7pt; gap: 0 1.2mm }
.fk dt { color: ${gedaempft}; font-weight: 600 }
.fk dd { margin: 0; font-family: Consolas, monospace }
.fk-rolle { padding: 0 4mm; font-size: 7.8pt; font-weight: 700 }
.fk-wirkung { padding: 1mm 4mm 4mm; font-size: 7.8pt; color: ${gedaempft} }

/* Kontraste */
.kk { border-radius: 4mm; padding: 4mm; display: grid; gap: .5mm; min-height: 37mm; box-shadow: inset 0 0 0 .3mm rgb(34 48 63 / .08) }
.kk-aa { font-weight: 800; font-size: 23pt; line-height: 1 }
.kk-name { font-weight: 700 }
.kk-wert { font-weight: 800; font-size: 12.5pt }
.kk-urteil { font-size: 7.2pt; font-weight: 800; background: rgb(255 255 255 / .88); color: ${tinte}; border-radius: 1.5mm; padding: .5mm 2mm; justify-self: start }
.kk-urteil.kk-nein { background: #C8324A; color: #fff }
.kk-wo { font-size: 7.2pt; opacity: .9 }
.verteilung { display: flex; height: 13mm; border-radius: 3mm; overflow: hidden; box-shadow: inset 0 0 0 .3mm ${linie}; font-size: 8pt; font-weight: 700; color: #fff }
.verteilung span:first-child { box-shadow: inset 0 0 0 .3mm #CDD3DA; border-radius: 3mm 0 0 3mm }
.verteilung span { display: flex; align-items: center; padding-left: 3mm; white-space: nowrap }

/* Schrift */
.schrift-karte { background: #fff; border-radius: 5mm; padding: 5mm; display: flex; flex-direction: column; gap: 2mm; font-size: 8pt }
.etikett { font-size: 6.8pt; font-weight: 800; text-transform: uppercase; letter-spacing: .12em; color: ${marke} }
.probe { font-size: 48pt; line-height: 1 }
.abc { font-size: 8.2pt; line-height: 1.45; color: ${tinte} }
.hand-probe { font-size: 15pt; color: #B65F00; margin-top: 1mm }
.hierarchie { background: #fff; border-radius: 5mm; padding: 4mm 6mm; display: grid; gap: 1.5mm }
.hierarchie div { display: grid; grid-template-columns: 58mm 1fr; align-items: baseline }
.hierarchie span { font-size: 7.2pt; color: ${gedaempft}; font-weight: 600 }

/* Stilelemente */
.stil-karte { background: #fff; border-radius: 5mm; padding: 4.5mm; display: flex; flex-direction: column; gap: 2.5mm; font-size: 7.8pt; min-height: 58mm }
.stil-karte h4 { font-size: 10.5pt; font-weight: 800 }
.stil-karte > p { color: ${gedaempft}; margin-top: auto }
.band-flaeche { display: grid; gap: 3mm; justify-items: start }
.band-gross { width: 60mm; height: 4mm; border-radius: 2mm }
.band-beispiel { display: grid; gap: 1mm; background: ${papier}; border-radius: 3mm; padding: 3mm 4mm; width: 100% }
.band-beispiel span:not(.band) { font-size: 6.6pt; font-weight: 800; color: ${marke}; text-transform: uppercase; letter-spacing: .1em }
.band-beispiel b { font-size: 12pt; font-weight: 800; line-height: 1.1 }
.chips { display: flex; flex-wrap: wrap; gap: 2mm }
.fach { padding: 1.8mm 3.5mm; border-radius: 2mm; font-weight: 700; font-size: 8.6pt }
.knoepfe { display: flex; flex-wrap: wrap; gap: 2.5mm }
.knopf { padding: 2.2mm 4mm; border-radius: 2.6mm; font-weight: 800; font-size: 7.8pt }
.k-orange { background: ${orange}; color: ${tinte}; box-shadow: 0 1mm 0 #B8740A }
.k-tuerkis { background: ${marke}; color: #fff; box-shadow: 0 1mm 0 #005B66 }
.k-hell { background: #E9ECEF; color: ${tinte}; box-shadow: 0 1mm 0 #CDD3DA }
.radien { display: flex; gap: 3mm; align-items: end }
.radien span { width: 19mm; height: 19mm; background: #D5EDEF; border: .4mm solid ${marke}; display: grid; place-items: center; font-weight: 800; color: #005B66 }
.figuren { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1.5mm }
.figuren img { width: 100%; height: auto; aspect-ratio: 1; border-radius: 50%; object-fit: cover; object-position: top }
.icon-satz { display: flex; flex-wrap: wrap; gap: 3mm }
.icon-satz svg { width: 10mm; height: 10mm }

/* Bildsprache */
.bild-raster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; align-content: start }
.bild { border-radius: 4mm; overflow: hidden; aspect-ratio: 1 }
.bild img { width: 100%; height: 100%; object-fit: cover }
.bild-regeln { grid-column: 1 / -1; background: #fff; border-radius: 4mm; padding: 3.5mm 5mm; font-size: 8.4pt }
.bild-regeln .hand { font-size: 17pt; color: ${marke}; display: block; line-height: 1 }

/* Mockups */
.mock { gap: 6mm }
.tisch { position: relative; border-radius: 5mm; background: linear-gradient(160deg, #D9CFC1, #C9BCA9); overflow: hidden; display: flex; align-items: center; justify-content: center; min-height: 128mm }
.tisch-hell { background: linear-gradient(160deg, #D5EDEF, #B9E0E4) }
.mock-label { position: absolute; left: 4mm; bottom: 3mm; font-size: 7.2pt; font-weight: 700; color: ${tinte}; background: rgb(255 255 255 / .82); padding: .8mm 2.5mm; border-radius: 1.5mm }
.vk { position: absolute; width: 85mm; height: 55mm; border-radius: 1.5mm; box-shadow: 0 3mm 7mm rgb(34 48 63 / .3), 0 .5mm 1mm rgb(34 48 63 / .2) }
.vk-vorne { background: #fff; left: 10mm; top: 14mm; transform: rotate(-6deg); padding: 6mm; display: flex; flex-direction: column; justify-content: space-between; z-index: 2 }
.vk-person { display: grid; font-size: 7pt; line-height: 1.3 } .vk-person b { font-size: 10pt; font-weight: 800 }
.vk-kontakt { display: grid; font-size: 6pt; color: ${gedaempft}; border-top: .3mm solid ${linie}; padding-top: 1.5mm }
.vk-hinten { background: ${marke}; right: 8mm; bottom: 16mm; transform: rotate(5deg); overflow: hidden }
.vk-zeichen { position: absolute; left: 6mm; top: 6mm; filter: drop-shadow(0 1mm 2mm rgb(15 24 32 / .3)) }
.vk-hinten .hand { position: absolute; left: 6mm; bottom: 5mm; color: #fff; font-size: 17pt; line-height: 1 }
.vk-band { position: absolute; right: 6mm; bottom: 6.5mm; width: 18mm }
.shirt-wrap { position: relative; width: 112mm; filter: drop-shadow(0 3mm 5mm rgb(34 48 63 / .3)) }
.shirt { width: 100%; display: block }
.shirt-druck { position: absolute; left: 50%; top: 33%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 1mm }
.shirt-druck span { font: 800 13pt "Open Sans"; color: #fff; letter-spacing: -.01em }
.shirt-druck em { font-style: normal; color: ${orange}; font-size: 14pt; transform: rotate(-4deg); margin-top: -1mm }
.mock2 { display: grid; grid-template-columns: 1.25fr 1fr .72fr; grid-template-rows: minmax(0, 1fr); gap: 6mm; flex: 1; min-height: 0; margin-bottom: 4mm }
.mock2 > * { min-height: 0; overflow: hidden }
.laptop { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 5mm; background: linear-gradient(160deg, #E9ECEF, #DCE0E5); padding: 6mm 6mm 12mm }
.laptop-schirm { width: 100%; aspect-ratio: 16/10; background: #111; border-radius: 3mm 3mm 0 0; padding: 2.4mm; box-shadow: 0 2mm 6mm rgb(34 48 63 / .3); overflow: hidden; min-height: 0 }
.laptop-schirm img { width: 100%; height: 100%; min-height: 0; object-fit: cover; object-position: top; display: block; border-radius: .6mm }
.laptop-boden { width: 112%; height: 4mm; background: linear-gradient(#C9CCD6, #9EA2B1); border-radius: 0 0 4mm 4mm }
.handy-gruppe { position: relative; border-radius: 5mm; background: linear-gradient(160deg, #FDEBCB, #FAD9A0); display: flex; align-items: center; justify-content: center; gap: 4mm; padding: 6mm 4mm 12mm }
.handy, .homescreen { width: 40mm; aspect-ratio: 9/19.5; border-radius: 6mm; background: #111; padding: 1.6mm; box-shadow: 0 2mm 6mm rgb(34 48 63 / .3) }
.handy img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 4.6mm; display: block }
.homescreen { background: linear-gradient(170deg, ${tinte}, ${marke}); padding: 8mm 3mm }
.hs-raster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3.2mm 2.2mm; justify-items: center }
.hs-app { width: 9mm; height: 9mm; border-radius: 2.2mm; position: relative; display: block }
.hs-unser { background: none; width: auto; height: auto; display: flex; flex-direction: column; align-items: center; gap: .6mm; grid-column: span 3; margin: 3mm 0 }
.hs-unser svg { width: 15mm; height: 15mm; filter: drop-shadow(0 1mm 2mm rgb(0 0 0 / .35)) }
.hs-unser i { font-style: normal; color: #fff; font-size: 6pt; font-weight: 700 }
.plakat { position: relative; border-radius: 5mm; background: ${blau}; overflow: hidden; box-shadow: 0 2mm 6mm rgb(34 48 63 / .3) }
.pl-muster { position: absolute; inset: 0; opacity: .1; background-image: radial-gradient(circle at 30% 35%, #fff 0 3.4mm, transparent 3.5mm), radial-gradient(circle at 72% 70%, ${orange} 0 2.6mm, transparent 2.7mm); background-size: 14mm 14mm }
.pl-inhalt { position: relative; padding: 7mm 6mm 12mm; display: flex; flex-direction: column; gap: 4mm; color: #fff; height: 100% }
.pl-band { width: 14mm; margin-top: 1mm }
.plakat h3 { font-size: 19pt; line-height: 1.02; color: #fff }
.plakat h3 span { color: ${orange} }
.pl-figuren { display: flex; gap: 2mm }
.pl-figuren img { width: 22mm; height: 22mm; border-radius: 4mm; object-fit: cover; object-position: top }
.plakat p { font-size: 7.8pt; color: #C9D3E0 }
.pl-knopf { background: ${orange}; color: ${tinte}; font-weight: 800; font-size: 7.8pt; padding: 2mm 3mm; border-radius: 2.5mm; box-shadow: 0 1mm 0 #B8740A; align-self: start }

/* Begründung */
.begruendung .karte { display: flex; flex-direction: column; gap: 2.5mm; font-size: 9.4pt; line-height: 1.6; min-height: 90mm }
.b-icon { width: 10mm; height: 10mm; border-radius: 3mm; display: grid; place-items: center; font-weight: 800 }
.b-band { width: 6mm; height: 1.6mm }
.fazit { margin-top: auto; background: #fff; border-radius: 5mm; padding: 5mm 7mm; display: flex; gap: 10mm; align-items: center; font-size: 10.6pt }
.fazit-logo { display: flex; flex-direction: column; align-items: center; gap: 1mm; flex: none }

/* Abgabe */
.dateien { width: 100%; border-collapse: collapse; margin: 2mm 0 3mm; font-size: 8.4pt }
.dateien th { text-align: left; color: ${gedaempft}; font-weight: 600; border-bottom: .4mm solid ${tinte}; padding: 1.2mm 0 }
.dateien td { padding: 1.5mm 0; border-bottom: .3mm solid ${linie} } .dateien td:first-child { font-weight: 800; width: 16mm }
ul.check { list-style: none; margin: 2mm 0 0; padding: 0; display: grid; gap: 1.6mm; font-size: 8.6pt }
ul.check li { display: flex; gap: 2.5mm; align-items: baseline }
ul.check li::before { content: "✓"; width: 4.5mm; height: 4.5mm; border-radius: 1.2mm; background: #17804D; color: #fff; display: grid; place-items: center; font-size: 7pt; font-weight: 800; flex: none }
ul.check i { font-style: normal; color: ${gedaempft}; margin-left: auto }
ul.check em { font-style: normal; color: #B42339; font-weight: 700 }
ul.check li.offen::before { content: ""; background: #fff; box-shadow: inset 0 0 0 .4mm #B42339 }
.platzierung { margin-top: auto; margin-bottom: 7mm }
.platzierung h3 { margin-bottom: 2.5mm }
.pl-reihe { display: grid; grid-template-columns: 34mm 50mm 34mm 1fr; gap: 6mm; align-items: end }
.pl-reihe > p { font-size: 8.8pt; align-self: center }
.mini { position: relative; background: #fff; border-radius: 1.5mm; box-shadow: 0 1mm 3mm rgb(34 48 63 / .12); padding: 3mm; display: flex; flex-direction: column; gap: 1.5mm }
.mini.brief { height: 44mm } .mini.folie { height: 28mm } .mini.poster { height: 44mm; background: ${tinte} }
.mini i { display: block; height: 1.2mm; border-radius: .6mm; background: ${linie} } .mini i.kurz { width: 60% }
.mini.poster i { background: #3A4A5E }
.mini strong { font: 800 8pt "Open Sans" } .mini.poster strong { color: #fff; font-size: 9.6pt; margin-top: 3mm }
.mini-logo { margin-bottom: 2mm } .mini-logo.unten { margin-top: auto; margin-bottom: 0 }
.mini b { position: absolute; left: 0; bottom: -5.5mm; font-size: 7.2pt; color: ${gedaempft}; white-space: nowrap }
.online { margin-top: auto; margin-bottom: 4mm; background: ${marke}; color: #fff; border-radius: 5mm; padding: 5mm 7mm; display: flex; gap: 9mm; align-items: center }
.online div { display: grid; font-size: 8pt } .online b { font-size: 10.5pt; font-weight: 800 } .online span { opacity: .92 }
.online .hand { margin-left: auto; font-size: 22pt; transform: rotate(-4deg) }
`

const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Styleguide Nachhilfe CHS Villach</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body>${RAU}${alleSeiten}</body></html>`

// ---------- Bauen ----------
const BAU = fs.mkdtempSync(path.join(os.tmpdir(), "styleguide-"))
const htmlDatei = path.join(BAU, "styleguide.html")
fs.writeFileSync(htmlDatei, html)
const chrome = await starteChrome()
const seite1 = await chrome.neueSeite({ breite: 1123, hoehe: 794, skalierung: 1.5 })
await seite1.laden(pathToFileURL(htmlDatei).href)
const fehlend = await seite1.rechne(`[...document.fonts].filter((f) => f.status === "error").map((f) => f.family)`)
if (fehlend.length) console.log("Schriften mit Fehler:", fehlend)
const kaputt = await seite1.rechne(`[...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src)`)
if (kaputt.length) console.log("Bilder nicht geladen:", kaputt)
fs.mkdirSync(path.dirname(PDF), { recursive: true })
await seite1.pdf(PDF, { breiteMm: 297, hoeheMm: 210 })
const boxen = await seite1.rechne(`[...document.querySelectorAll("section.seite")].map((s) => { const r = s.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height } })`)
// Vorschaubilder jeder Seite zum Prüfen
if (SEITEN) {
  fs.mkdirSync(SEITEN, { recursive: true })
  for (const [i, b] of boxen.entries()) await seite1.bild(path.join(SEITEN, `s${String(i + 1).padStart(2, "0")}.png`), b)
}
await chrome.schliessen()
fs.rmSync(BAU, { recursive: true, force: true })
console.log("PDF:", PDF, "Seiten:", boxen.length)
