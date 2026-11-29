// Baut den Styleguide (Corporate Design Manual) für „Nachhilfe CHS Villach“ als HTML und PDF.
// Aufruf: node styleguide.mjs <PDF-Ziel>
import { chromium } from "../shots-tool/node_modules/playwright-core/index.mjs"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { signet, icon, wortBild, WORTMARKE_CSS, SCHRIFTEN_CSS, FARBEN, kreisL, kreisR, linse } from "./logo.mjs"

const HIER = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1")
const PDF = process.argv[2] ?? path.join(HIER, "ausgabe", "Styleguide_Nachhilfe_CHS_Villach.pdf")
const url = (...t) => pathToFileURL(path.join(...t)).href
const SHOTS = path.join(HIER, "..", "shots")
const shot = (n) => url(SHOTS, n)
const fig = (i) => url(HIER, `fig${i}.png`)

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

const primaer = [
  { name: "Lern-Indigo", hex: "#5B5BF7", rolle: "Hauptfarbe: Logo, Knöpfe, Links, Überschriften-Akzente", wirkung: "Vertrauen und Kompetenz (Blau), mit einem Hauch Violett: kreativ und jung statt amtlich." },
  { name: "Hilfe-Orange", hex: "#FF7A45", rolle: "Akzent: nur für die Hauptaktion „Session buchen“ und die Antwort-Blase", wirkung: "Optimismus, Energie und Wärme: die Hand, die hilft." },
  { name: "Tinte", hex: "#1B1F3B", rolle: "Schrift, dunkle Flächen, Schnittfläche im Logo", wirkung: "Ruhig und klar, weicher als reines Schwarz." },
]
const sekundaer = [
  { name: "Papier", hex: "#FAF7F2" },
  { name: "Minze", hex: "#C7EEDD" },
  { name: "Pfirsich", hex: "#FFDCC8" },
  { name: "Lila", hex: "#DFD8FF" },
  { name: "Himmel", hex: "#CFE6FF" },
  { name: "Butter", hex: "#FFF0B8" },
  { name: "Rosa", hex: "#FFD3DE" },
  { name: "Gedämpft", hex: "#62667D" },
]

const farbKarte = (f, gross = true) => {
  const [r, g, b] = rgb(f.hex)
  const [c, m, y, k] = cmyk(f.hex)
  const hell = lum(f.hex) > 0.45
  return `<div class="fk ${gross ? "gross" : "klein"}">
    <div class="fk-flaeche" style="background:${f.hex};color:${hell ? FARBEN.tinte : "#fff"}"><b>${f.name}</b></div>
    <dl><dt>HEX</dt><dd>${f.hex}</dd><dt>RGB</dt><dd>${r} · ${g} · ${b}</dd><dt>CMYK</dt><dd>${c} · ${m} · ${y} · ${k}</dd></dl>
    ${gross && f.rolle ? `<p class="fk-rolle">${f.rolle}</p><p class="fk-wirkung">${f.wirkung}</p>` : ""}
  </div>`
}

const paare = [
  ["#1B1F3B", "#FAF7F2", "Tinte auf Papier", "Fließtext"],
  ["#FFFFFF", "#5B5BF7", "Weiß auf Indigo", "Knöpfe, Flächen"],
  ["#1B1F3B", "#FF7A45", "Tinte auf Orange", "„Session buchen“"],
  ["#FFFFFF", "#1B1F3B", "Weiß auf Tinte", "Negativ, Handy-Leiste"],
  ["#1B1F3B", "#C7EEDD", "Tinte auf Minze", "Fach-Chips"],
  ["#62667D", "#FFFFFF", "Gedämpft auf Weiß", "Nebentext"],
  ["#FFFFFF", "#FF7A45", "Weiß auf Orange", "nicht für Text"],
  ["#5B5BF7", "#1B1F3B", "Indigo auf Tinte", "nur große Überschriften"],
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
let seitenNr = 0
const inhalt = []
function seite(kapitel, titel, koerper, { klasse = "", ohneKopf = false, inInhalt = true } = {}) {
  seitenNr++
  if (inInhalt && titel) inhalt.push({ nr: seitenNr, kapitel, titel })
  return `<section class="seite ${klasse}">
    ${ohneKopf ? "" : `<header class="kopf"><span class="kopf-marke">${signet({ groesse: 22 })}<span>Nachhilfe CHS Villach · Corporate Design Manual</span></span><span class="kopf-kap">${kapitel}</span></header>`}
    ${titel && !ohneKopf ? `<h2 class="titel">${titel}</h2>` : ""}
    ${koerper}
    ${ohneKopf ? "" : `<footer class="fuss"><span>Styleguide · Version 1.0 · November 2026</span><span class="seitenzahl">${String(seitenNr).padStart(2, "0")}</span></footer>`}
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
        ${signet({ groesse: 330, links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte })}
        <p class="hand deck-hand">Schüler helfen Schülern.</p>
      </div>
      <div class="deck-rechts">
        ${wortBild({ hoehe: 92 })}
        <div>
          <p class="ueber">Corporate Design Manual</p>
          <h1>Styleguide</h1>
          <p class="deck-sub">Logo, Farben, Schrift, Bildsprache und Anwendungen der schulinternen Nachhilfe-App der CHS Villach.</p>
        </div>
        <div class="deck-meta">
          <span><b>Version</b> 1.0 · November 2026</span>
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
        ${karte("Vision", "<p>An unserer Schule bleibt niemand mit einer Frage allein. Jede und jeder kann etwas erklären, und jede Frage ist willkommen.</p>", "#E6E5FF")}
        ${karte("Mission", "<p>Wir verbinden die, die fragen, mit denen, die erklären können: schnell, sicher und auf Augenhöhe. Die App macht das Finden und Buchen so leicht wie eine Nachricht.</p>", "#FFE3D6")}
        ${karte("Was uns besonders macht (USP)", `<ul class="haken"><li><b>Von Schülern für Schüler:</b> gleiche Sprache, gleiche Lehrer, gleiche Schularbeiten</li><li><b>Kostenlos und in der Schule:</b> keine teure Nachhilfe-Firma, kein Weg in die Stadt</li><li><b>Datenschutz zuerst:</b> niemand liest Chats mit, Fotos sind freiwillig</li><li><b>Tutoren gewinnen auch:</b> Erfahrung, Zertifikat und Anerkennung</li></ul>`, "#fff")}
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
        <div class="frage"><span>Alter</span><p><b>14 bis 20 Jahre:</b> Schülerinnen und Schüler der CHS Villach (Handelsakademie und Handelsschule). Dazu Lehrpersonen und Verwaltung, die Förderkurse anbieten und die Plattform betreuen.</p></div>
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
        <p>Die Wort-Bild-Marke sagt sofort, <b>was</b> wir sind (Schriftzug „Nachhilfe“) und <b>wie</b> es sich anfühlt (zwei Sprechblasen im Gespräch). Das Zeichen allein funktioniert als App-Icon und Favicon, wo kein Platz für Schrift ist.</p>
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
      ${polaroid(fig(0), "Lena erklärt Mathe", 14, 54, 50, -5, "#CFE6FF")}
      ${polaroid(fig(2), "jede Frage zählt!", 64, 98, 44, 4)}
      ${polaroid(shot("01-start-handy.jpg"), "unsere App", 214, 26, 50, 5)}
      ${polaroid(fig(4), "Tutorin? Ich!", 236, 112, 44, -6)}
      ${polaroid(fig(1), "endlich verstanden :)", 112, 128, 44, -3)}
      ${klebe(28, 50, 22, -12, "rgba(255,122,69,.45)")}
      ${klebe(76, 95, 20, 8, "rgba(91,91,247,.35)")}
      ${klebe(226, 21, 22, 10, "rgba(199,238,221,.9)")}
      ${klebe(248, 108, 20, -8, "rgba(255,211,222,.9)")}
      ${klebe(124, 124, 20, 6, "rgba(255,240,184,.95)")}
      ${notiz("Schüler helfen Schülern", "#FFF0B8", 116, 44, 48, 3)}
      ${notiz("kostenlos &amp; mitten in der Schule", "#FFD3DE", 168, 54, 42, -4)}
      ${notiz("niemand liest mit – Datenschutz zuerst", "#C7EEDD", 166, 104, 46, 5)}
      ${notiz("wie ein netter Mitschüler, nicht wie ein Schulbuch", "#DFD8FF", 14, 140, 50, 2)}
      <div class="mood-logo" style="left:116mm;top:74mm">${signet({ groesse: 150 })}</div>
      ${chip("#5B5BF7", "Lern-Indigo", 72, 48, -3)}
      ${chip("#FF7A45", "Hilfe-Orange", 72, 63, 2)}
      ${chip("#1B1F3B", "Tinte", 72, 78, -2)}
      <div class="mood-schrift" style="left:188mm;top:136mm;transform:rotate(-2deg)"><span class="aa">Aa</span><span><b>Bricolage Grotesque</b><br>Plus Jakarta Sans</span></div>
      <svg class="mood-kritzel" viewBox="0 0 297 180" preserveAspectRatio="none">
        <g filter="url(#rau)" fill="none" stroke="#1B1F3B" stroke-width="1.1" stroke-linecap="round" opacity=".75">
          <circle cx="182" cy="16" r="6"/><circle cx="192" cy="19" r="4.5"/>
          <path d="M262 64 q6 -6 12 0 q6 6 12 0" stroke="#FF7A45"/>
          <path d="M186 152 l3 -7 l3 7 l-7 -4 h8 z" stroke="#5B5BF7"/>
          <path d="M160 52 C 150 56 146 60 144 64" /><path d="M141 60 l3 5 4 -4" />
        </g>
      </svg>
      <div class="mood-worte hand"><span style="color:#5B5BF7">Vertrauen</span><span style="color:#FF7A45">Mut</span><span>Teamgeist</span><span style="color:#11704A">Neugier</span><span style="color:#B42339">Freude</span></div>
    </div>`,
    { klasse: "seite-mood" },
  ),
)

// 4 Handskizzen
const skizze = (buchstabe, titel, svgInnen, notizText, gewaehlt = false) => `<div class="skizze ${gewaehlt ? "gewaehlt" : ""}">
    <span class="sk-nr hand">${buchstabe}</span>
    <svg viewBox="0 0 120 100"><g filter="url(#rau2)" fill="none" stroke="#3a3d52" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${svgInnen}</g></svg>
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
        ${skizze("C", "Zwei Sprechblasen", `<circle cx="48" cy="44" r="24"/><path d="M34 62l-12 14 18-8"/><circle cx="70" cy="58" r="20"/><path d="M82 72l10 10-4-14"/><path d="M58 33c8 5 12 14 11 24" stroke="#FF7A45"/><path d="M52 64c-2-9 1-20 8-27" stroke="#FF7A45"/><path d="M57 44l2 4M61 50l2 3M55 52l3 2" stroke="#5B5BF7"/>`, "Frage + Antwort, in der Mitte entsteht Verstehen", true)}
        ${skizze("D", "N aus zwei Pfeilen", `<path d="M36 78V26l48 52V26"/><path d="M30 34l6-8 6 8"/><path d="M78 70l6 8 6-8"/><path d="M28 88h64"/>`, "schlau, aber kalt und schwer zu lesen")}
      </div>
      <div class="scan-platz">
        <span class="hand">Platz für den Scan deiner Handskizzen</span>
        <p>Die Skizzen links sind digital vorgezeichnet. Für die Abgabe hier die eingescannten Bleistift-Skizzen einfügen.</p>
      </div>
    </div>
    <div class="weg">
      <div><b>1 · Ideen sammeln</b><p>Vier Richtungen skizziert: Wissen (A), Teamwork (B), Gespräch (C), Initial (D).</p></div>
      <div><b>2 · Auswählen</b><p>C passt am besten zur App, in der alles über Anfragen und Nachrichten läuft.</p></div>
      <div><b>3 · Vereinfachen</b><p>Aus Kritzeln werden zwei Kreise und zwei Schwänzchen, im Raster ausgerichtet.</p></div>
      <div><b>4 · Vektorisieren</b><p>Reine Pfade, Schrift in Pfade umgewandelt, Exporte als SVG, PNG und PDF.</p></div>
    </div>`,
  ),
)

// 5 Logo: Bedeutung und Konstruktion
seiten.push(
  seite(
    "04 · Logo",
    "Das Logo und seine Bedeutung",
    `<div class="raster-2 mitte">
      <div class="konstruktion">
        <svg viewBox="-8 -8 116 116" width="380" height="380">
          <defs><pattern id="gitter" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#E2DED6" stroke-width=".35"/></pattern></defs>
          <rect x="0" y="0" width="100" height="100" fill="url(#gitter)" stroke="#D5D0C6" stroke-width=".4"/>
          ${signet({ groesse: 100 }).replace(/<svg[^>]*>|<\/svg>/g, "")}
          <g fill="none" stroke="#1B1F3B" stroke-width=".45" stroke-dasharray="1.6 1.2">
            <path d="${kreisL}"/><path d="${kreisR}"/>
            <path d="M41 41 L63 59"/>
          </g>
          <g fill="#1B1F3B"><circle cx="41" cy="41" r="1.2"/><circle cx="63" cy="59" r="1.2"/></g>
          <g font-family="Plus Jakarta Sans" font-size="3.6" font-weight="700" fill="#1B1F3B">
            <text x="22" y="27">r = 29</text><text x="74" y="50">r = 25</text>
            <text x="46" y="57" fill="#fff">Schnitt</text>
          </g>
        </svg>
        <p class="bild-text">Konstruktion im Raster 100 × 100: zwei Kreise (Radius 29 und 25), Mittelpunkte diagonal versetzt.</p>
      </div>
      <div class="stapel">
        <div class="bedeutung"><span class="punkt" style="background:#5B5BF7"></span><div><b>Die Frage</b><p>Die große Blase in Indigo: jemand traut sich zu fragen.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:#FF7A45"></span><div><b>Die Antwort</b><p>Die kleinere Blase in Orange antwortet von unten rechts, wie im Chat.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:#1B1F3B"></span><div><b>Das Verstehen</b><p>Wo sich beide überschneiden, entsteht etwas Drittes: das gemeinsame Verstehen. Diese Fläche ist das Herz der Marke.</p></div></div>
        <div class="bedeutung"><span class="punkt" style="background:#C7EEDD"></span><div><b>Kreise statt Ecken</b><p>Rundungen stehen für Gemeinschaft, Schutz und Harmonie. Sie wirken freundlich und nahbar.</p></div></div>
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
      ${buehne(signet({ groesse: 120 }), "Signet", "Das Zeichen allein, wenn der Name schon dasteht oder für Sticker und Muster.")}
      ${buehne(`<div class="icons">${icon({ groesse: 110, grund: FARBEN.indigo, links: "#fff", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 })}<div class="icon-reihe">${icon({ groesse: 56, grund: FARBEN.indigo, links: "#fff", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 })}${icon({ groesse: 32, grund: FARBEN.indigo, links: "#fff", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 })}</div></div>`, "App-Icon", "Auf dem Handy-Startbildschirm und in der Seitenleiste der App. Abgerundetes Quadrat, nicht ganz rund.")}
      ${buehne(`<div class="icons">${icon({ groesse: 110, grund: FARBEN.tinte, links: FARBEN.indigo, rechts: FARBEN.orange, mitte: "#fff", rund: 24 })}<div class="icon-reihe">${icon({ groesse: 32, grund: FARBEN.tinte, links: FARBEN.indigo, rechts: FARBEN.orange, mitte: "#fff", rund: 24 })}${icon({ groesse: 16, grund: FARBEN.tinte, links: FARBEN.indigo, rechts: FARBEN.orange, mitte: "#fff", rund: 24 })}</div></div>`, "Favicon / Icon", "Stark vereinfacht: nur das Zeichen auf Tinte, ohne Schrift. Bleibt auch mit 16 px im Browser-Tab erkennbar.")}
      ${buehne(`<div class="browser-tab"><span class="tab">${icon({ groesse: 16, grund: FARBEN.indigo, links: "#fff", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 })} Nachhilfe CHS Villach</span><span class="tab blass">Neuer Tab</span></div>`, "Im Browser-Tab", "So erscheint das Icon neben dem Seitentitel.", "#E9E3D9")}
    </div>`,
  ),
)

// 7 Positiv / Negativ / SW / Graustufen
seiten.push(
  seite(
    "04 · Logo",
    "Positiv, Negativ, Schwarz-Weiß",
    `<div class="raster-2 pn">
      ${buehne(wortBild({ hoehe: 78 }), "Positiv", "Logo dunkel auf hellem Grund (Weiß oder Papier). Die Standardform.", "#FAF7F2")}
      ${buehne(wortBild({ hoehe: 78, text: "#fff", unter: "#C9CBE3", farben: { mitte: "#fff" } }), "Negativ", "Logo hell auf dunklem Grund (Tinte). Die Schnittfläche wird weiß, damit sie leuchtet.", "#1B1F3B", true)}
      ${buehne(wortBild({ hoehe: 78, text: "#000", unter: "#000", farben: { links: "#000", rechts: "#000", mitte: "#fff" } }), "Schwarz-Weiß", "Nur Schwarz, die Schnittfläche bleibt als Weißraum frei. Für Stempel, Fax, Gravur, einfarbigen Druck.", "#fff")}
      ${buehne(wortBild({ hoehe: 78, text: "#141414", unter: "#6E6E6E", farben: { links: "#6E6E6E", rechts: "#A6A6A6", mitte: "#141414" } }), "Graustufen", "Für Schwarz-Weiß-Kopien in der Schule: Frage dunkelgrau, Antwort hellgrau, Verstehen fast schwarz.", "#fff")}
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
        <p><b>x = Höhe der Schnittfläche</b> (etwa die halbe Signethöhe). Rund um das Logo bleibt mindestens x frei: kein Text, keine Bilder, kein Rand.</p>
      </div>
      <div class="stapel">
        <h3>Mindestgröße</h3>
        <div class="mindest">
          <div><div class="m-logo">${wortBild({ hoehe: 30 })}</div><span>Druck: 30 mm breit<br>Bildschirm: 120 px</span></div>
          <div><div class="m-logo">${signet({ groesse: 30 })}</div><span>Signet: 8 mm<br>24 px</span></div>
          <div><div class="m-logo">${icon({ groesse: 16, grund: FARBEN.tinte, links: FARBEN.indigo, rechts: FARBEN.orange, mitte: "#fff", rund: 24 })}</div><span>Favicon<br>ab 16 px</span></div>
        </div>
        <p>Kleiner wird der Schriftzug „CHS Villach“ unlesbar. Darunter nur noch das Signet oder das Favicon verwenden.</p>
      </div>
      <div class="stapel">
        <h3>Teilverwendung</h3>
        <div class="teil ok"><div>${signet({ groesse: 54 })}</div><p><b>✓ Signet allein</b><br>App-Icon, Favicon, Sticker, Profilbild, Muster</p></div>
        <div class="teil ok"><div>${wortBild({ hoehe: 34 })}</div><p><b>✓ Ganzes Logo</b><br>überall, wo Platz ist</p></div>
        <div class="teil nein"><div><span class="nur-wort">Nachhilfe</span></div><p><b>✕ Schriftzug allein</b><br>nicht als Logo. Im Fließtext wird der Name normal geschrieben</p></div>
      </div>
    </div>
    <div class="platzierung">
      <h3>Platzierung</h3>
      <div class="pl-reihe">
        <div class="mini brief"><span class="mini-logo">${wortBild({ hoehe: 14 })}</span><i></i><i></i><i class="kurz"></i><i></i><i class="kurz"></i><b>Brief A4 · oben links</b></div>
        <div class="mini folie"><span class="mini-logo">${wortBild({ hoehe: 11 })}</span><strong>Titel der Folie</strong><i></i><i class="kurz"></i><b>Präsentation · oben links</b></div>
        <div class="mini poster"><strong>Große Überschrift</strong><i></i><i class="kurz"></i><span class="mini-logo unten">${wortBild({ hoehe: 12, text: "#fff", unter: "#C9CBE3", farben: { mitte: "#fff" } })}</span><b>Plakat · unten links, Negativ</b></div>
        <p>Das Logo sitzt immer an einer Ecke, mit mindestens <b>2x</b> Abstand zum Rand. Pro Seite steht es genau einmal.</p>
      </div>
    </div>`,
  ),
)

// 9 Don'ts
const dont = (html, text) => `<div class="dont"><div class="dont-buehne">${html}<span class="dont-x">✕</span></div><p>${text}</p></div>`
seiten.push(
  seite(
    "04 · Logo",
    "So bitte nicht",
    `<div class="raster-4 donts">
      ${dont(`<div style="transform:scaleX(1.4)">${wortBild({ hoehe: 38 })}</div>`, "Nicht verzerren oder stauchen")}
      ${dont(wortBild({ hoehe: 46, text: "#FF7A45", farben: { links: "#FF7A45", rechts: "#5B5BF7", mitte: "#FFF0B8" } }), "Farben nicht tauschen oder ändern")}
      ${dont(`<div style="transform:rotate(-18deg)">${wortBild({ hoehe: 46 })}</div>`, "Nicht drehen oder kippen")}
      ${dont(`<div style="filter:drop-shadow(5px 6px 0 #a3a3a3) drop-shadow(0 0 8px #ff00ff)">${wortBild({ hoehe: 46 })}</div>`, "Keine Schatten, Glanz oder Effekte")}
      ${dont(`<div class="unruhig">${wortBild({ hoehe: 46 })}</div>`, "Nicht auf unruhigen Bildern oder Mustern")}
      ${dont(`<div class="wm wm-quer" style="--h:46px">${signet({ groesse: 46 })}<div class="wm-text"><span style="font-family:'Comic Sans MS',cursive;font-size:24px;color:#1B1F3B">Nachhilfe</span><span style="font-family:Georgia;font-size:9px;color:#62667D">CHS Villach</span></div></div>`, "Schrift nicht austauschen")}
      ${dont(`<div style="display:flex;align-items:center;gap:4px">${signet({ groesse: 46 })}<span style="font:800 20px Bricolage Grotesque;color:#1B1F3B;margin-left:46px">Nachhilfe</span></div>`, "Abstände nicht verändern")}
      ${dont(`<div style="opacity:.35">${wortBild({ hoehe: 46 })}</div>`, "Nicht blass oder durchsichtig")}
    </div>`,
  ),
)

// 10 Farben
seiten.push(
  seite(
    "05 · Farben",
    "Farbpalette",
    `<h3 class="abschnitt">Primärfarben <span>prägen das Erscheinungsbild, kommen am häufigsten vor</span></h3>
    <div class="raster-3">${primaer.map((f) => farbKarte(f)).join("")}</div>
    <h3 class="abschnitt">Sekundärfarben <span>ergänzen: Fächer, Hintergründe, Infografiken, Avatar-Hintergründe</span></h3>
    <div class="raster-8">${sekundaer.map((f) => farbKarte(f, false)).join("")}</div>
    <p class="fein">CMYK-Werte sind Richtwerte, ohne Farbprofil aus RGB umgerechnet. Vor dem Druck mit der Druckerei abstimmen (z. B. ISO Coated v2). Verteilung als Faustregel: 60 % Papier und Weiß, 25 % Tinte, 10 % Indigo, 5 % Orange.</p>`,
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
      <span style="flex:60;background:#FAF7F2;color:#1B1F3B">Papier/Weiß 60 %</span>
      <span style="flex:25;background:#1B1F3B">Tinte 25 %</span>
      <span style="flex:10;background:#5B5BF7">Indigo 10 %</span>
      <span style="flex:5;background:#FF7A45;color:#1B1F3B">5 %</span>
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
        <span class="etikett">Hausschrift · Überschriften und Logo</span>
        <div class="probe" style="font-family:'Bricolage Grotesque';font-weight:800">Aa</div>
        <h4 style="font-family:'Bricolage Grotesque';font-weight:800;font-size:22pt;margin:0">Bricolage Grotesque</h4>
        <p class="abc" style="font-family:'Bricolage Grotesque';font-weight:700">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>ÄÖÜ äöü ß 0123456789 ?!&amp;</p>
        <p>Serifenlos (Grotesk) mit leichtem Eigensinn: modern und klar, aber mit Charakter. Schnitte Bold (700) und ExtraBold (800). Frei verwendbar (Open Font License).</p>
      </div>
      <div class="schrift-karte">
        <span class="etikett">Hausschrift · Text und App</span>
        <div class="probe" style="font-family:'Plus Jakarta Sans';font-weight:600">Aa</div>
        <h4 style="font-family:'Plus Jakarta Sans';font-weight:800;font-size:20pt;margin:0">Plus Jakarta Sans</h4>
        <p class="abc" style="font-family:'Eszett','Plus Jakarta Sans';font-weight:500">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>ÄÖÜ äöü ß 0123456789 ?!&amp;</p>
        <p>Geometrisch und offen, auch klein am Handy gut lesbar. Schnitte Regular bis ExtraBold. Frei verwendbar. Das „ß“ kommt aus einer Systemschrift, weil es in Plus Jakarta Sans wie ein β aussieht.</p>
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
      <div><span>H1 · Bricolage 800 · 32 pt</span><b style="font:800 30pt 'Bricolage Grotesque';letter-spacing:-.02em">Finde deinen Tutor</b></div>
      <div><span>H2 · Bricolage 700 · 20 pt</span><b style="font:700 19pt 'Bricolage Grotesque'">Deine nächsten Termine</b></div>
      <div><span>Text · Jakarta 400 · 11 pt</span><b style="font:400 11pt 'Plus Jakarta Sans'">Lena erklärt dir Rechnungswesen, am Dienstag in Raum 2.02.</b></div>
      <div><span>Label · Jakarta 700 · 8 pt, Versalien</span><b style="font:700 8pt 'Plus Jakarta Sans';letter-spacing:.14em;text-transform:uppercase;color:#5B5BF7">Rechtliches</b></div>
    </div>
    <p class="fein">Kerning und Laufweite: Überschriften leicht enger (−2 %), Labels in Versalien weiter (+14 %), Fließtext normal. Zeilenabstand Text 150 %, Überschriften 110 %.</p>`,
  ),
)

// 13 Sekundäre Stilelemente
const fachChip = (t, f) => `<span class="fach" style="background:${f}">${t}</span>`
seiten.push(
  seite(
    "07 · Gestaltung",
    "Sekundäre Stilelemente",
    `<div class="raster-3 oben stil">
      <div class="stil-karte"><h4>Sprechblasen-Muster</h4><div class="muster-flaeche"></div><p>Aus dem Signet: kleine Blasen als Hintergrund für Plakate, Social Media und die Begrüßung.</p></div>
      <div class="stil-karte"><h4>Fach-Chips in Pastell</h4><div class="chips">${fachChip("Mathematik", "#CFE6FF")}${fachChip("Deutsch", "#FFD3DE")}${fachChip("Englisch", "#C7EEDD")}${fachChip("Rechnungswesen", "#FFF0B8")}${fachChip("BWL", "#DFD8FF")}${fachChip("Italienisch", "#FFDCC8")}</div><p>Jedes Fach hat seine Pastellfarbe. Schrift immer in Tinte.</p></div>
      <div class="stil-karte"><h4>3D-Knöpfe</h4><div class="knoepfe"><span class="knopf k-orange">Session buchen</span><span class="knopf k-indigo">Termin anfragen</span><span class="knopf k-hell">Abbrechen</span></div><p>Knöpfe haben eine Kante unten und sinken beim Drücken ein. Ecken abgerundet (12 px), nie ganz rund.</p></div>
      <div class="stil-karte"><h4>Rundungen</h4><div class="radien"><span style="border-radius:12px">12</span><span style="border-radius:16px">16</span><span style="border-radius:20px">20</span><span style="border-radius:28px">28</span></div><p>Ein Grundwert, daraus abgeleitet: Knöpfe 12, Kacheln 16, Karten 20, große Bänder 28 px.</p></div>
      <div class="stil-karte"><h4>Figuren</h4><div class="figuren">${[0, 1, 2, 3, 4].map((i) => `<img src="${fig(i)}">`).join("")}</div><p>Eigene, freundliche Figuren statt Fotos. Jede Person stellt sich ihren Look selbst zusammen.</p></div>
      <div class="stil-karte"><h4>Icons</h4><div class="icon-satz">${["M4 6h16M4 12h16M4 18h10", "M12 3v18M3 12h18", "M5 12l4 4 10-10", "M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11z", "M4 5h16v11H8l-4 4z", "M8 3v4M16 3v4M4 9h16M5 5h14v15H5z"].map((d) => `<svg viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="#1B1F3B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`).join("")}</div><p>Linien-Icons (Lucide), 1,8 px Strich, runde Enden: passen zu den runden Formen des Logos.</p></div>
    </div>`,
  ),
)

// 14 Bildsprache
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
        ${[0, 1, 2, 3, 4, 5].map((i) => `<div class="bild" style="background:${["#CFE6FF", "#FFD3DE", "#C7EEDD", "#FFF0B8", "#DFD8FF", "#FFDCC8"][i]}"><img src="${fig(i)}"></div>`).join("")}
        <div class="bild-regeln"><span class="hand">So bauen wir Bilder:</span><p>Figur freigestellt · Hintergrund in einer Pastellfarbe · Blick zur Betrachterin oder zum Betrachter · eine Geste (winken, zeigen) · viel Luft rundherum</p></div>
      </div>
    </div>`,
  ),
)

// 15 Mockups 1: Visitenkarte, T-Shirt
const tshirt = `<svg viewBox="0 0 300 300" class="shirt"><path d="M95 30 L60 42 L18 86 L46 122 L72 102 L72 282 L228 282 L228 102 L254 122 L282 86 L240 42 L205 30 C196 52 174 64 150 64 C126 64 104 52 95 30 Z" fill="#1B1F3B"/><path d="M95 30 C104 52 126 64 150 64 C174 64 196 52 205 30" fill="none" stroke="#2c315a" stroke-width="5"/><path d="M72 102 L72 282" stroke="#141831" stroke-width="2"/><path d="M228 102 L228 282" stroke="#141831" stroke-width="2"/></svg>`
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
          <div class="vk-signet">${signet({ groesse: 150, links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte })}</div>
          <span class="hand">Frag einfach.<br>Wir erklären's.</span>
        </div>
        <span class="mock-label">Visitenkarte 85 × 55 mm · Vorder- und Rückseite</span>
      </div>
      <div class="tisch tisch-hell">
        <div class="shirt-wrap">${tshirt}<div class="shirt-druck">${signet({ groesse: 64, links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte })}<span>Nachhilfe</span><em class="hand">ich helfe!</em></div></div>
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
            ${["#FFD3DE", "#CFE6FF", "#C7EEDD", "#FFF0B8", "#DFD8FF", "#FFDCC8"].map((c) => `<span class="hs-app" style="background:${c}"></span>`).join("")}
            <span class="hs-app hs-unser">${icon({ groesse: 54, grund: FARBEN.indigo, links: "#fff", rechts: FARBEN.orange, mitte: FARBEN.tinte, rund: 24 })}<i>Nachhilfe</i></span>
            ${["#E9E3D9", "#E6E5FF"].map((c) => `<span class="hs-app" style="background:${c}"></span>`).join("")}
          </div>
        </div>
        <span class="mock-label">App am Handy · App-Icon am Startbildschirm</span>
      </div>
      <div class="plakat">
        <div class="pl-muster"></div>
        <div class="pl-inhalt">
          ${wortBild({ hoehe: 30, text: "#fff", unter: "#C9CBE3", farben: { mitte: "#fff" } })}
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
      <div class="karte"><span class="b-icon" style="background:#E6E5FF"><svg viewBox="0 0 24 24" width="20" height="20"><circle cx="7" cy="12" r="4" fill="#5B5BF7"/><circle cx="14" cy="12" r="4" fill="#FF7A45"/><circle cx="19.5" cy="12" r="2.6" fill="#1B1F3B"/></svg></span><h4>Farben</h4><p><b>Indigo</b> verbindet das Vertrauen und die Kompetenz von Blau mit der Kreativität von Violett. So wirkt die App verlässlich, aber nicht amtlich. <b>Orange</b> steht für Optimismus, Energie und Jugendlichkeit und markiert sparsam die wichtigste Aktion: Hilfe holen. <b>Tinte</b> statt Schwarz ist weicher und trotzdem gut lesbar. Pastelltöne geben den Fächern Ordnung, ohne laut zu sein. Alle Textkombinationen erfüllen mindestens 4,5 : 1 Kontrast.</p></div>
      <div class="karte"><span class="b-icon" style="background:#FFE3D6">${signet({ groesse: 22 })}</span><h4>Formen</h4><p>Zwei <b>Kreise als Sprechblasen</b> zeigen, worum es geht: ein Gespräch zwischen zwei Menschen. Die <b>Schnittfläche</b> ist das gemeinsame Verstehen, das bei der Nachhilfe entsteht. Kreise und Rundungen stehen für <b>Gemeinschaft, Schutz und Harmonie</b>. Die Blasen sind leicht versetzt (asymmetrisch): Das wirkt lebendig, wie ein echtes Hin und Her. Viel <b>Weißraum</b> und ein einfaches Raster halten das Zeichen auch als 16-px-Favicon erkennbar.</p></div>
      <div class="karte"><span class="b-icon" style="background:#C7EEDD;color:#11704A">Aa</span><h4>Schrift</h4><p><b>Bricolage Grotesque</b> ist eine serifenlose Grotesk mit etwas Eigensinn: modern und klar, aber mit Persönlichkeit, passend zu Jugendlichen. Im Logo ExtraBold mit leicht engerem Kerning, damit „Nachhilfe“ kompakt wirkt. <b>Plus Jakarta Sans</b> ist sachlich und am Handy sehr gut lesbar. „CHS Villach“ steht in Versalien mit weiter Laufweite: ruhig, ordentlich und klar untergeordnet (visuelle Hierarchie).</p></div>
    </div>
    <div class="fazit">
      <div class="fazit-logo">${wortBild({ hoehe: 64 })}</div>
      <p>Das Ergebnis ist eine Marke, die <b>freundlich, sicher und auf Augenhöhe</b> wirkt, so wie eine gute Mitschülerin, die einem gerne etwas erklärt.</p>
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
        <p class="fein">Varianten: Logo quer (farbig, negativ, schwarz, Graustufen), Logo hoch (farbig, negativ), Signet (farbig, negativ, schwarz, weiß, Graustufen), App-Icon, Favicon.</p>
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
      ${signet({ groesse: 64, links: "#FFFFFF", rechts: FARBEN.orange, mitte: FARBEN.tinte })}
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
    <div class="inhalt-deko">${signet({ groesse: 220 })}<p class="hand">Frage + Antwort = Verstehen</p></div>`,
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
html, body { margin: 0; background: #FAF7F2; color: #1B1F3B; font-family: "Eszett", "Plus Jakarta Sans", sans-serif; font-size: 9.6pt; line-height: 1.5; -webkit-print-color-adjust: exact; print-color-adjust: exact }
h1, h2, h3, h4 { font-family: "Bricolage Grotesque"; margin: 0; line-height: 1.1 }
p { margin: 0 }
.hand { font-family: "Caveat", cursive; font-weight: 600 }
.seite { width: 297mm; height: 210mm; padding: 14mm 16mm 13mm; position: relative; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; gap: 6mm; background: #FAF7F2 }
.seite.ohne-rand { padding: 0 }
.kopf { display: flex; justify-content: space-between; align-items: center; font-size: 7.5pt; color: #62667D; font-weight: 600; letter-spacing: .02em }
.kopf-marke { display: flex; gap: 2.5mm; align-items: center }
.kopf-kap { font-weight: 800; color: #5B5BF7; text-transform: uppercase; letter-spacing: .14em }
.titel { font-size: 27pt; font-weight: 800; letter-spacing: -.02em; margin-top: -1mm }
.titel::after { content: ""; display: block; width: 18mm; height: 2.2mm; border-radius: 2mm; background: #FF7A45; margin-top: 3mm }
.fuss { position: absolute; left: 16mm; right: 16mm; bottom: 7mm; display: flex; justify-content: space-between; font-size: 7pt; color: #62667D }
.seitenzahl { font-family: "Bricolage Grotesque"; font-weight: 800; color: #1B1F3B; font-size: 9pt }
.raster-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9mm; flex: 1; min-height: 0 }
.raster-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6mm }
.raster-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm }
.raster-8 { display: grid; grid-template-columns: repeat(8, 1fr); gap: 3mm }
.mitte { align-items: center }
.oben { align-items: start }
.stapel { display: flex; flex-direction: column; gap: 3.5mm }
.lead { font-size: 12pt; line-height: 1.55 }
.lead.schmal { max-width: 200mm }
.fein { font-size: 7.8pt; color: #62667D }
.karte { background: #fff; border-radius: 5mm; padding: 5mm 6mm; box-shadow: 0 1mm 4mm rgb(27 31 59 / .06) }
.karte h4 { font-size: 12pt; margin-bottom: 1.5mm }
.karte.warnung { background: #FFE9EC }
ul.haken { margin: 0; padding: 0; list-style: none; display: grid; gap: 1.4mm }
ul.haken li { padding-left: 5mm; position: relative }
ul.haken li::before { content: ""; position: absolute; left: 0; top: 1.6mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: #FF7A45 }
h3 { font-size: 15pt; font-weight: 800 }
h3.abschnitt { font-size: 13pt; display: flex; gap: 3mm; align-items: baseline }
h3.abschnitt span { font-family: "Plus Jakarta Sans"; font-weight: 500; font-size: 8.5pt; color: #62667D }

/* Deckblatt */
.deck { display: grid; grid-template-columns: 128mm 1fr; height: 100% }
.deck-links { background: #5B5BF7; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6mm; overflow: hidden }
.deck-links > svg { position: relative; filter: drop-shadow(0 4mm 8mm rgb(27 31 59 / .28)) }
.deck-muster { position: absolute; inset: 0; opacity: .14; background-image: radial-gradient(circle at 30% 30%, #fff 0 4.5mm, transparent 4.6mm), radial-gradient(circle at 70% 70%, #fff 0 3.2mm, transparent 3.3mm); background-size: 22mm 22mm }
.deck-hand { color: #fff; font-size: 26pt; position: relative; transform: rotate(-3deg) }
.deck-rechts { padding: 22mm 20mm 18mm; display: flex; flex-direction: column; justify-content: space-between }
.ueber { text-transform: uppercase; letter-spacing: .2em; font-weight: 800; color: #FF7A45; font-size: 10pt; margin-bottom: 3mm }
.deck h1 { font-size: 64pt; font-weight: 800; letter-spacing: -.03em; line-height: .95 }
.deck-sub { font-size: 12.5pt; color: #62667D; margin-top: 5mm; max-width: 120mm }
.deck-meta { display: grid; gap: 1.5mm; font-size: 9pt; border-top: .4mm solid #E9E3D9; padding-top: 5mm }
.deck-meta b { display: inline-block; width: 26mm; color: #62667D; font-weight: 600 }

/* Inhalt */
.inhalt { display: grid; gap: 0; width: 160mm; margin-top: 2mm }
.inhalt-zeile { display: grid; grid-template-columns: 42mm 1fr 12mm; padding: 1.05mm 0; border-bottom: .3mm solid #E9E3D9; font-size: 9.6pt }
.inhalt-zeile.neu { border-top: .5mm solid #1B1F3B; margin-top: .6mm }
.ik { color: #5B5BF7; font-weight: 800; font-size: 8pt; text-transform: uppercase; letter-spacing: .1em; padding-top: .7mm }
.it { font-weight: 600 }
.ip { text-align: right; font-family: "Bricolage Grotesque"; font-weight: 800 }
.inhalt-deko { position: absolute; right: 22mm; top: 50mm; text-align: center }
.inhalt-deko p { font-size: 18pt; color: #62667D; transform: rotate(-3deg); margin-top: 3mm }

/* Unternehmen */
.steckbrief { width: 100%; border-collapse: collapse; margin-top: 5mm }
.steckbrief th { text-align: left; width: 24mm; color: #62667D; font-weight: 600; vertical-align: top; padding: 1.6mm 0; border-bottom: .3mm solid #E9E3D9 }
.steckbrief td { padding: 1.6mm 0; border-bottom: .3mm solid #E9E3D9 }
.ziele { margin-top: auto }
.ziele h3 { font-size: 12pt; margin-bottom: 2.5mm }
.ziel { background: #fff; border-radius: 4mm; padding: 3.5mm 4mm; display: grid; gap: .8mm; font-size: 8.6pt }
.ziel b { font-size: 10pt }
.ziel-nr { width: 6mm; height: 6mm; border-radius: 1.8mm; background: #1B1F3B; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 8pt }

/* Zielgruppe */
.frage { background: #fff; border-radius: 4mm; padding: 3.5mm 5mm; display: grid; grid-template-columns: 30mm 1fr; gap: 4mm }
.frage span { font-weight: 800; color: #5B5BF7; font-size: 8pt; text-transform: uppercase; letter-spacing: .08em; padding-top: .6mm }
.logoarten { width: 100%; border-collapse: separate; border-spacing: 0 1mm; font-size: 8.8pt }
.logoarten th { text-align: left; padding: 2mm 3mm; background: #fff; border-radius: 2mm 0 0 2mm; width: 40mm }
.logoarten td { padding: 2mm 3mm; background: #fff }
.logoarten td:last-child { border-radius: 0 2mm 2mm 0; color: #62667D; font-style: italic }
.logoarten tr.gewaehlt th, .logoarten tr.gewaehlt td { background: #1B1F3B; color: #fff }
.logoarten tr.gewaehlt td:last-child { color: #C9CBE3 }
.logo-buehne { background: #fff; border-radius: 5mm; padding: 9mm; display: flex; justify-content: center; align-items: center }
.logo-buehne.klein { padding: 7mm }

/* Moodboard */
.seite-mood { background: #F3EEE6; background-image: radial-gradient(#E2DACD .5mm, transparent .6mm); background-size: 6mm 6mm }
.mood { position: absolute; inset: 0 }
.mood-titel { position: absolute; left: 16mm; top: 19mm; font-size: 40pt; font-family: "Caveat"; font-weight: 700; transform: rotate(-2deg) }
.mood-titel u { text-decoration-color: #FF7A45; text-decoration-thickness: 1.2mm; text-underline-offset: 1.5mm }
.mood-unter { position: absolute; left: 18mm; top: 36mm; font-size: 17pt; color: #62667D }
.polaroid { position: absolute; margin: 0; background: #fff; padding: 2.6mm 2.6mm 0; box-shadow: 0 1.5mm 4mm rgb(27 31 59 / .18) }
.pol-bild { aspect-ratio: 1; overflow: hidden }
.pol-bild img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block }
.polaroid figcaption { text-align: center; font-size: 15pt; padding: 1mm 0 1.5mm; color: #1B1F3B }
.klebe { position: absolute; height: 6.5mm; z-index: 3; opacity: .9 }
.notiz { position: absolute; padding: 4mm 4mm 5mm; font-size: 17pt; line-height: 1.05; box-shadow: 0 1mm 3mm rgb(27 31 59 / .14); z-index: 2 }
.mood-logo { position: absolute; z-index: 2; filter: drop-shadow(0 2mm 3mm rgb(27 31 59 / .2)) }
.chip-farbe { position: absolute; background: #fff; padding: 1.5mm; width: 38mm; display: grid; grid-template-columns: 10mm 1fr; grid-template-rows: auto auto; column-gap: 2.5mm; box-shadow: 0 1mm 3mm rgb(27 31 59 / .14); z-index: 2 }
.chip-farbe span { grid-row: span 2; height: 11mm; border-radius: 1mm }
.chip-farbe b { font-size: 14pt; line-height: 1 }
.chip-farbe i { font-style: normal; font-size: 7pt; color: #62667D; font-family: Consolas, monospace }
.mood-schrift { position: absolute; background: #1B1F3B; color: #fff; border-radius: 3mm; padding: 3mm 5mm; display: flex; gap: 4mm; align-items: center; font-size: 8.5pt; z-index: 2 }
.mood-schrift .aa { font-family: "Bricolage Grotesque"; font-weight: 800; font-size: 26pt; color: #FF7A45 }
.mood-kritzel { position: absolute; left: 0; top: 14mm; width: 297mm; height: 180mm; pointer-events: none; z-index: 4 }
.mood-worte { position: absolute; left: 216mm; top: 86mm; display: flex; flex-direction: column; font-size: 19pt; line-height: 1; transform: rotate(4deg); gap: 1mm }

/* Skizzen */
.skizzen-seite { display: grid; grid-template-columns: 1fr 62mm; gap: 6mm; flex: 1; min-height: 0 }
.skizzen { display: grid; grid-template-columns: repeat(2, 1fr); grid-template-rows: 1fr 1fr; gap: 3mm 8mm; background: #fff; border-radius: 4mm; padding: 5mm; background-image: linear-gradient(#EEF1F8 .25mm, transparent .25mm), linear-gradient(90deg, #EEF1F8 .25mm, transparent .25mm); background-size: 5mm 5mm }
.skizze { position: relative; display: grid; grid-template-columns: 46mm 1fr; grid-template-rows: auto 1fr; align-items: center; column-gap: 4mm; padding: 2mm 3mm }
.skizze svg { grid-row: span 2 }
.skizze b { align-self: end }
.skizze p { align-self: start }
.skizze svg { width: 46mm; height: auto }
.skizze b { font-size: 18pt; line-height: 1 }
.skizze p { font-size: 14pt; color: #62667D; line-height: 1.05; margin-top: 1mm }
.sk-nr { position: absolute; left: 0; top: -1mm; font-size: 22pt; color: #5B5BF7 }
.skizze.gewaehlt::before { content: ""; position: absolute; inset: 0 auto 0 -1mm; width: 54mm; border: .6mm solid #FF7A45; border-radius: 48% 52% 45% 55% / 52% 46% 54% 48%; transform: rotate(-2deg) }
.sk-kreis { position: absolute; right: 2mm; top: 1mm; background: #FF7A45; color: #fff; font-size: 13pt; padding: 0 2.5mm; border-radius: 2mm; transform: rotate(6deg) }
.scan-platz { border: .6mm dashed #B9B3A7; border-radius: 4mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 6mm; gap: 3mm; color: #62667D; font-size: 8pt }
.scan-platz .hand { font-size: 18pt; color: #1B1F3B; line-height: 1.05 }
.weg { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5mm; font-size: 8.4pt }
.weg div { border-top: .8mm solid #1B1F3B; padding-top: 2mm }
.weg b { font-family: "Bricolage Grotesque"; font-size: 10.5pt }

/* Konstruktion */
.konstruktion { display: flex; flex-direction: column; align-items: center; gap: 2mm }
.bild-text { font-size: 8pt; color: #62667D; text-align: center }
.bedeutung { display: grid; grid-template-columns: 7mm 1fr; gap: 3mm; align-items: start }
.bedeutung .punkt { width: 7mm; height: 7mm; border-radius: 50% }
.bedeutung b { font-family: "Bricolage Grotesque"; font-size: 12pt }

/* Varianten */
.variante { display: flex; flex-direction: column; gap: 1.5mm; font-size: 8.4pt }
.variante b { font-family: "Bricolage Grotesque"; font-size: 11pt; margin-top: 1mm }
.v-buehne { height: 44mm; border-radius: 4mm; display: flex; align-items: center; justify-content: center; box-shadow: inset 0 0 0 .3mm #E9E3D9 }
.pn .v-buehne { height: 38mm }
.pn { gap: 4mm 9mm }
.icons { display: flex; align-items: center; gap: 6mm }
.icons svg { filter: drop-shadow(0 1mm 1.5mm rgb(27 31 59 / .2)) }
.icon-reihe { display: flex; flex-direction: column; gap: 3mm; align-items: center }
.browser-tab { display: flex; gap: 1mm; align-items: end; width: 85%; border-bottom: 1.5mm solid #fff }
.browser-tab .tab { background: #fff; border-radius: 2.5mm 2.5mm 0 0; padding: 2.5mm 4mm; display: flex; gap: 2mm; align-items: center; font-size: 8pt; font-weight: 600 }
.browser-tab .tab.blass { background: transparent; color: #62667D }
.warum { background: #fff; border-left: 1.5mm solid #FF7A45; padding: 3mm 5mm; border-radius: 0 3mm 3mm 0 }

/* Schutzraum */
.schutz { position: relative; background: #fff; border-radius: 4mm; padding: 13mm 11mm; display: flex; justify-content: center }
.schutz-rahmen { outline: .4mm dashed #FF7A45; outline-offset: 6mm; background: repeating-linear-gradient(45deg, transparent 0 2mm, transparent 2mm 4mm) }
.x { position: absolute; font-family: "Caveat"; font-weight: 700; font-size: 15pt; color: #FF7A45 }
.x-o { top: 1mm; left: 50% } .x-u { bottom: 0; left: 50% } .x-l { left: 2.5mm; top: 42% } .x-r { right: 2.5mm; top: 42% }
.mindest { background: #fff; border-radius: 4mm; padding: 6mm 5mm; display: grid; gap: 4mm }
.mindest > div { display: grid; grid-template-columns: 36mm 1fr; align-items: center; gap: 3mm; font-size: 8pt; color: #62667D }
.m-logo { display: flex; justify-content: center }
.teil { background: #fff; border-radius: 4mm; padding: 3mm 4mm; display: grid; grid-template-columns: 36mm 1fr; align-items: center; gap: 3mm; font-size: 8pt }
.teil > div { display: flex; justify-content: center }
.teil.ok b { color: #11704A } .teil.nein b { color: #B42339 }
.nur-wort { font: 800 15pt "Bricolage Grotesque" }

/* Don'ts */
.dont { display: flex; flex-direction: column; gap: 2mm; font-size: 8.6pt; font-weight: 600 }
.dont-buehne { position: relative; height: 52mm; background: #fff; border-radius: 4mm; display: flex; align-items: center; justify-content: center; overflow: hidden }
.dont-x { position: absolute; right: 2.5mm; top: 2mm; width: 7mm; height: 7mm; border-radius: 50%; background: #C8324A; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 9pt }
.unruhig { padding: 4mm; background: repeating-linear-gradient(45deg, #FF7A45 0 3mm, #5B5BF7 3mm 6mm, #FFF0B8 6mm 9mm) }

/* Farben */
.fk { background: #fff; border-radius: 4mm; overflow: hidden; display: flex; flex-direction: column }
.fk-flaeche { height: 24mm; padding: 3mm 4mm; display: flex; align-items: end; font-family: "Bricolage Grotesque"; font-size: 13pt }
.fk.klein .fk-flaeche { height: 15mm; font-size: 9pt; padding: 2mm 2.5mm; box-shadow: inset 0 -.3mm 0 #E9E3D9 }
.fk dl { display: grid; grid-template-columns: auto 1fr; gap: .3mm 3mm; margin: 0; padding: 3mm 4mm 2mm; font-size: 8pt }
.fk.klein dl { padding: 2mm 2.5mm; font-size: 6.4pt; gap: 0 1.5mm }
.fk dt { color: #62667D; font-weight: 600 }
.fk dd { margin: 0; font-family: Consolas, monospace }
.fk-rolle { padding: 0 4mm; font-size: 8pt; font-weight: 700 }
.fk-wirkung { padding: 1mm 4mm 4mm; font-size: 8pt; color: #62667D }

/* Kontraste */
.kk { border-radius: 4mm; padding: 4mm; display: grid; gap: .5mm; min-height: 37mm; box-shadow: inset 0 0 0 .3mm rgb(27 31 59 / .08) }
.kk-aa { font-family: "Bricolage Grotesque"; font-weight: 800; font-size: 24pt; line-height: 1 }
.kk-name { font-weight: 700 }
.kk-wert { font-family: "Bricolage Grotesque"; font-weight: 800; font-size: 13pt }
.kk-urteil { font-size: 7.4pt; font-weight: 800; background: rgb(255 255 255 / .85); color: #1B1F3B; border-radius: 1.5mm; padding: .5mm 2mm; justify-self: start }
.kk-urteil.kk-nein { background: #C8324A; color: #fff }
.kk-wo { font-size: 7.4pt; opacity: .85 }
.verteilung { display: flex; height: 13mm; border-radius: 3mm; overflow: hidden; box-shadow: inset 0 0 0 .3mm #E9E3D9; font-size: 8pt; font-weight: 700; color: #fff }
.verteilung span:first-child { box-shadow: inset 0 0 0 .3mm #D9D2C5; border-radius: 3mm 0 0 3mm }
.verteilung span { display: flex; align-items: center; padding-left: 3mm; white-space: nowrap }

/* Schrift */
.schrift-karte { background: #fff; border-radius: 5mm; padding: 5mm; display: flex; flex-direction: column; gap: 2mm; font-size: 8.2pt }
.etikett { font-size: 7pt; font-weight: 800; text-transform: uppercase; letter-spacing: .12em; color: #5B5BF7 }
.probe { font-size: 50pt; line-height: 1 }
.abc { font-size: 8.4pt; line-height: 1.45; color: #1B1F3B }
.hand-probe { font-size: 15pt; color: #FF7A45; margin-top: 1mm }
.hierarchie { background: #fff; border-radius: 5mm; padding: 4mm 6mm; display: grid; gap: 1.5mm }
.hierarchie div { display: grid; grid-template-columns: 58mm 1fr; align-items: baseline }
.hierarchie span { font-size: 7.4pt; color: #62667D; font-weight: 600 }

/* Stilelemente */
.stil-karte { background: #fff; border-radius: 5mm; padding: 4.5mm; display: flex; flex-direction: column; gap: 2.5mm; font-size: 8pt; min-height: 58mm }
.stil-karte h4 { font-size: 11pt }
.stil-karte > p { color: #62667D; margin-top: auto }
.muster-flaeche { height: 30mm; border-radius: 3mm; background-color: #5B5BF7; background-image: radial-gradient(circle at 30% 35%, rgb(255 255 255 / .25) 0 3.4mm, transparent 3.5mm), radial-gradient(circle at 72% 70%, rgb(255 122 69 / .7) 0 2.6mm, transparent 2.7mm); background-size: 14mm 14mm }
.chips { display: flex; flex-wrap: wrap; gap: 2mm }
.fach { padding: 1.8mm 3.5mm; border-radius: 2mm; font-weight: 700; font-size: 9pt }
.knoepfe { display: flex; flex-wrap: wrap; gap: 2.5mm }
.knopf { padding: 2.2mm 4mm; border-radius: 3mm; font-weight: 800; font-size: 8pt }
.k-orange { background: #FF7A45; color: #1B1F3B; box-shadow: 0 1mm 0 #C9501F }
.k-indigo { background: #5B5BF7; color: #fff; box-shadow: 0 1mm 0 #3D3DC9 }
.k-hell { background: #F2EEE7; color: #1B1F3B; box-shadow: 0 1mm 0 #D9D2C5 }
.radien { display: flex; gap: 3mm; align-items: end }
.radien span { width: 19mm; height: 19mm; background: #E6E5FF; border: .4mm solid #5B5BF7; display: grid; place-items: center; font-weight: 800; color: #3D3DC9 }
.figuren { display: flex; gap: 1.5mm }
.figuren img { width: 18mm; height: 18mm; border-radius: 50%; object-fit: cover; object-position: top }
.icon-satz { display: flex; gap: 3.5mm }
.icon-satz svg { width: 11mm; height: 11mm }

/* Bildsprache */
.bild-raster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; align-content: start }
.bild { border-radius: 4mm; overflow: hidden; aspect-ratio: 1 }
.bild img { width: 100%; height: 100%; object-fit: cover }

/* Mockups */
.mock { gap: 6mm }
.tisch { position: relative; border-radius: 5mm; background: linear-gradient(160deg, #D9CFC1, #C9BCA9); overflow: hidden; display: flex; align-items: center; justify-content: center; min-height: 128mm }
.tisch-hell { background: linear-gradient(160deg, #E6E5FF, #CFCDF5) }
.mock-label { position: absolute; left: 4mm; bottom: 3mm; font-size: 7.4pt; font-weight: 700; color: #1B1F3B; background: rgb(255 255 255 / .8); padding: .8mm 2.5mm; border-radius: 1.5mm }
.vk { position: absolute; width: 85mm; height: 55mm; border-radius: 1.5mm; box-shadow: 0 3mm 7mm rgb(27 31 59 / .3), 0 .5mm 1mm rgb(27 31 59 / .2) }
.vk-vorne { background: #FAF7F2; left: 10mm; top: 14mm; transform: rotate(-6deg); padding: 6mm; display: flex; flex-direction: column; justify-content: space-between; z-index: 2 }
.vk-person { display: grid; font-size: 7pt; line-height: 1.3 } .vk-person b { font-family: "Bricolage Grotesque"; font-size: 10pt }
.vk-kontakt { display: grid; font-size: 6pt; color: #62667D; border-top: .3mm solid #E9E3D9; padding-top: 1.5mm }
.vk-hinten { background: #5B5BF7; right: 8mm; bottom: 16mm; transform: rotate(5deg); overflow: hidden }
.vk-signet { position: absolute; right: -14mm; top: -10mm; opacity: .98 }
.vk-hinten .hand { position: absolute; left: 6mm; bottom: 5mm; color: #fff; font-size: 17pt; line-height: 1 }
.shirt-wrap { position: relative; width: 112mm; filter: drop-shadow(0 3mm 5mm rgb(27 31 59 / .3)) }
.shirt { width: 100%; display: block }
.shirt-druck { position: absolute; left: 50%; top: 34%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 1mm }
.shirt-druck span { font: 800 13pt "Bricolage Grotesque"; color: #fff; letter-spacing: -.01em }
.shirt-druck em { font-style: normal; color: #FF7A45; font-size: 14pt; transform: rotate(-4deg); margin-top: -1mm }
.mock2 { display: grid; grid-template-columns: 1.25fr 1fr .72fr; grid-template-rows: minmax(0, 1fr); gap: 6mm; flex: 1; min-height: 0; margin-bottom: 4mm }
.mock2 > * { min-height: 0; overflow: hidden }
.laptop { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 5mm; background: linear-gradient(160deg, #E9E3D9, #D8CFC1); padding: 6mm 6mm 12mm }
.laptop-schirm { width: 100%; aspect-ratio: 16/10; background: #111; border-radius: 3mm 3mm 0 0; padding: 2.4mm; box-shadow: 0 2mm 6mm rgb(27 31 59 / .3); overflow: hidden; min-height: 0 }
.laptop-schirm img { width: 100%; height: 100%; min-height: 0; object-fit: cover; object-position: top; display: block; border-radius: .6mm }
.laptop-boden { width: 112%; height: 4mm; background: linear-gradient(#C9CCD6, #9EA2B1); border-radius: 0 0 4mm 4mm }
.handy-gruppe { position: relative; border-radius: 5mm; background: linear-gradient(160deg, #FFE3D6, #FFD0BC); display: flex; align-items: center; justify-content: center; gap: 4mm; padding: 6mm 4mm 12mm }
.handy, .homescreen { width: 40mm; aspect-ratio: 9/19.5; border-radius: 6mm; background: #111; padding: 1.6mm; box-shadow: 0 2mm 6mm rgb(27 31 59 / .3) }
.handy img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 4.6mm; display: block }
.homescreen { background: linear-gradient(170deg, #1B1F3B, #3D3DC9); padding: 8mm 3mm }
.hs-raster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3.2mm 2.2mm; justify-items: center }
.hs-app { width: 9mm; height: 9mm; border-radius: 2.2mm; position: relative; display: block }
.hs-unser { background: none; width: auto; height: auto; display: flex; flex-direction: column; align-items: center; gap: .6mm; grid-column: span 3; margin: 3mm 0 }
.hs-unser svg { width: 15mm; height: 15mm; filter: drop-shadow(0 1mm 2mm rgb(0 0 0 / .35)) }
.hs-unser i { font-style: normal; color: #fff; font-size: 6pt; font-weight: 700 }
.plakat { position: relative; border-radius: 5mm; background: #1B1F3B; overflow: hidden; box-shadow: 0 2mm 6mm rgb(27 31 59 / .3) }
.pl-muster { position: absolute; inset: 0; opacity: .12; background-image: radial-gradient(circle at 30% 35%, #fff 0 3.4mm, transparent 3.5mm), radial-gradient(circle at 72% 70%, #FF7A45 0 2.6mm, transparent 2.7mm); background-size: 14mm 14mm }
.pl-inhalt { position: relative; padding: 7mm 6mm 12mm; display: flex; flex-direction: column; gap: 4mm; color: #fff; height: 100% }
.plakat h3 { font-size: 21pt; line-height: 1; color: #fff }
.plakat h3 span { color: #FF7A45 }
.pl-figuren { display: flex; gap: 2mm }
.pl-figuren img { width: 22mm; height: 22mm; border-radius: 4mm; object-fit: cover; object-position: top }
.plakat p { font-size: 8pt; color: #C9CBE3 }
.pl-knopf { background: #FF7A45; color: #1B1F3B; font-weight: 800; font-size: 8pt; padding: 2mm 3mm; border-radius: 2.5mm; box-shadow: 0 1mm 0 #C9501F; align-self: start }

/* Begründung */
.begruendung .karte { display: flex; flex-direction: column; gap: 2.5mm; font-size: 10pt; line-height: 1.6; min-height: 100mm }
.b-icon { width: 10mm; height: 10mm; border-radius: 3mm; display: grid; place-items: center; font-weight: 800; font-family: "Bricolage Grotesque" }
.fazit { margin-top: auto; background: #fff; border-radius: 5mm; padding: 5mm 7mm; display: flex; gap: 10mm; align-items: center; font-size: 11pt }

/* Abgabe */
.dateien { width: 100%; border-collapse: collapse; margin: 2mm 0 3mm; font-size: 8.6pt }
.dateien th { text-align: left; color: #62667D; font-weight: 600; border-bottom: .4mm solid #1B1F3B; padding: 1.2mm 0 }
.dateien td { padding: 1.5mm 0; border-bottom: .3mm solid #E9E3D9 } .dateien td:first-child { font-weight: 800; width: 16mm }
ul.check { list-style: none; margin: 2mm 0 0; padding: 0; display: grid; gap: 1.6mm; font-size: 8.8pt }
ul.check li { display: flex; gap: 2.5mm; align-items: baseline }
ul.check li::before { content: "✓"; width: 4.5mm; height: 4.5mm; border-radius: 1.2mm; background: #17804D; color: #fff; display: grid; place-items: center; font-size: 7pt; font-weight: 800; flex: none }
ul.check i { font-style: normal; color: #62667D; margin-left: auto }
ul.check em { font-style: normal; color: #B42339; font-weight: 700 }
ul.check li.offen::before { content: ""; background: #fff; box-shadow: inset 0 0 0 .4mm #B42339 }
.bild-regeln { grid-column: 1 / -1; background: #fff; border-radius: 4mm; padding: 3.5mm 5mm; font-size: 8.6pt }
.bild-regeln .hand { font-size: 17pt; color: #FF7A45; display: block; line-height: 1 }
.platzierung { margin-top: auto; margin-bottom: 7mm }
.platzierung h3 { margin-bottom: 2.5mm }
.pl-reihe { display: grid; grid-template-columns: 34mm 50mm 34mm 1fr; gap: 6mm; align-items: end }
.pl-reihe > p { font-size: 9pt; align-self: center }
.mini { position: relative; background: #fff; border-radius: 1.5mm; box-shadow: 0 1mm 3mm rgb(27 31 59 / .12); padding: 3mm; display: flex; flex-direction: column; gap: 1.5mm }
.mini.brief { height: 44mm } .mini.folie { height: 28mm } .mini.poster { height: 44mm; background: #1B1F3B }
.mini i { display: block; height: 1.2mm; border-radius: .6mm; background: #E9E3D9 } .mini i.kurz { width: 60% }
.mini.poster i { background: #3a3f6b }
.mini strong { font: 800 8pt "Bricolage Grotesque" } .mini.poster strong { color: #fff; font-size: 10pt; margin-top: 3mm }
.mini-logo { margin-bottom: 2mm } .mini-logo.unten { margin-top: auto; margin-bottom: 0 }
.mini b { position: absolute; left: 0; bottom: -5.5mm; font-size: 7.4pt; color: #62667D; white-space: nowrap }
.online { margin-top: auto; margin-bottom: 4mm; background: #5B5BF7; color: #fff; border-radius: 5mm; padding: 5mm 7mm; display: flex; gap: 9mm; align-items: center }
.online div { display: grid; font-size: 8pt } .online b { font-family: "Bricolage Grotesque"; font-size: 11pt } .online span { opacity: .9 }
.online .hand { margin-left: auto; font-size: 22pt; transform: rotate(-4deg) }
`

const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Styleguide Nachhilfe CHS Villach</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&display=swap" rel="stylesheet">
<style>${css}</style></head><body>${RAU}${alleSeiten}</body></html>`

const htmlDatei = path.join(HIER, "styleguide.html")
fs.writeFileSync(htmlDatei, html)
const browser = await chromium.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" })
const page = await browser.newPage({ viewport: { width: 1123, height: 794 } })
await page.goto(pathToFileURL(htmlDatei).href, { waitUntil: "networkidle" })
await page.evaluate(() => document.fonts.ready)
const fehlend = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family))
if (fehlend.length) console.log("Schriften mit Fehler:", fehlend)
fs.mkdirSync(path.dirname(PDF), { recursive: true })
await page.pdf({ path: PDF, width: "297mm", height: "210mm", printBackground: true, preferCSSPageSize: true })
// Vorschaubilder jeder Seite zum Prüfen
const anzahl = await page.locator("section.seite").count()
fs.mkdirSync(path.join(HIER, "seiten"), { recursive: true })
for (let i = 0; i < anzahl; i++) {
  await page.locator("section.seite").nth(i).screenshot({ path: path.join(HIER, "seiten", `s${String(i + 1).padStart(2, "0")}.png`) })
}
console.log("PDF:", PDF, "Seiten:", anzahl)
browser.close().catch(() => {})
process.exit(0)
