// Prüft den Hilfe-Bot ohne Browser. Aufruf: `npm run bot:pruefen` (oder `node scripts/bot-pruefen.mjs`).
//
// Was geprüft wird:
//   1. Die Testfragen aus scripts/bot-fragen.txt: Landet jede beim richtigen Thema (je Rolle)?
//   2. Dieselben Fragen mit je einem eingebauten Tippfehler: Mindestens 95 % müssen trotzdem stimmen.
//   3. Notfall-Sätze werden erkannt (auch vertippt), harmlose Sätze lösen keinen Notfall aus.
//   4. Das Wissen selbst: Jede Musterfrage führt zu ihrem Thema, Vorschläge und weitere Sätze zeigen auf Themen,
//      die es gibt, Links führen auf Seiten und Sprungmarken, die es in der App gibt, und „Zeig mir“-Knöpfe auf
//      Stellen, die es gibt.
//   5. Jede Antwort für jede Rolle: keine übrig gebliebenen {du|Sie}-Klammern, Lehrpersonen werden gesiezt.
//
// Mit `--zeige` listet das Skript auch die Fragen auf, die nur mit Tippfehler danebengehen.
// Braucht Node 22.15 oder neuer. Der Bot läuft hier genau wie im Browser, nur ohne Oberfläche.

import fs from "node:fs"
import { registerHooks } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import ts from "typescript"

const WURZEL = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const SRC = path.join(WURZEL, "src")

// TypeScript-Dateien der App direkt laden: „@/…“ auflösen und beim Laden nach JavaScript übersetzen
registerHooks({
  resolve(ziel, kontext, weiter) {
    let pfad
    if (ziel.startsWith("@/")) pfad = path.join(SRC, ziel.slice(2))
    else if (ziel.startsWith(".") && kontext.parentURL?.startsWith(pathToFileURL(SRC).href)) pfad = fileURLToPath(new URL(ziel, kontext.parentURL))
    if (pfad) {
      for (const endung of ["", ".ts", ".tsx", `${path.sep}index.ts`]) {
        const datei = pfad + endung
        if (fs.existsSync(datei) && fs.statSync(datei).isFile()) return { url: pathToFileURL(datei).href, shortCircuit: true }
      }
    }
    return weiter(ziel, kontext)
  },
  load(url, kontext, weiter) {
    if (/\.tsx?$/.test(url) && url.startsWith(pathToFileURL(SRC).href)) {
      const quelle = fs.readFileSync(fileURLToPath(url), "utf8")
      return { format: "module", shortCircuit: true, source: ts.transpileModule(quelle, { compilerOptions: { module: "esnext", target: "es2022", jsx: "react-jsx" } }).outputText }
    }
    return weiter(url, kontext)
  },
})

const lade = (datei) => import(pathToFileURL(path.join(SRC, datei)).href)
const B = await lade("lib/bot/bot.ts")
const W = await lade("lib/bot/wissen/index.ts")
const SAETZE = await lade("lib/bot/wissen/saetze.ts")
const SPRACHE = await lade("lib/bot/sprache.ts")
const STORE = await lade("lib/prototype-store.ts")
const NAV = await lade("lib/nav.ts")
const ABFRAGEN = await lade("lib/abfragen.ts")
const ANMELDUNG = await lade("lib/tutor-anmeldung.ts")
const MODELL = await lade("lib/modell.ts")

const ZEIGE = process.argv.includes("--zeige")
const ROLLEN = ["schueler", "tutor", "sv", "lehrperson", "schuladmin", "plattform"]
const daten = STORE.baueDaten(STORE.gespeichert(), "2026-12-24")

/** Der Kontext, den der Bot im Browser von `useAnsicht` bekommt (Rolle → Testperson, Menü, eingeschaltete Tabs) */
function kontext(ansicht) {
  const wer = ansicht === "schueler" || ansicht === "tutor" ? "student" : ansicht
  const ich = wer === "student" ? MODELL.TESTPERSONEN.schueler : MODELL.TESTPERSONEN[ansicht]
  const person = ABFRAGEN.personVon(daten, ich)
  const istTutor = ansicht === "tutor" ? true : ansicht === "schueler" ? false : !!person?.rollen.includes("tutor")
  const tabBereich = NAV.tabBereichVon[ansicht]
  const mitSchuelerMenue = wer === "sv" || wer === "plattform"
  const module = daten.einstellungen.module
  const aus = new Set([...(module.foerderkurse ? [] : NAV.modulSeiten.foerderkurse), ...(module.chat ? [] : NAV.modulSeiten.chat), ...(module.zertifikat ? [] : NAV.modulSeiten.zertifikat)])
  const lage = { tutor: istTutor, teamChat: ANMELDUNG.istTeamMitglied(daten, ich), freigabe: ANMELDUNG.darfFreigeben(daten, ich), datenanfragen: daten.plattform.verwaltung.datenanfragenSv, regelnSeite: daten.plattform.regelnSeite.an, aus }
  let nav = NAV.menueFuer(daten.plattform, MODELL.SCHULE_ID, tabBereich, lage)
  if (mitSchuelerMenue) nav = [...NAV.menueFuer(daten.plattform, MODELL.SCHULE_ID, "schueler", lage), ...nav]
  const istSchuelerTab = (href) => NAV.alleTabs.schueler.some((t) => t.href === href)
  const tab = (href) => {
    if (aus.has(href)) return false
    if (mitSchuelerMenue && istSchuelerTab(href) && NAV.tabAn(daten.plattform, MODELL.SCHULE_ID, "schueler", href)) return true
    return NAV.tabAn(daten.plattform, MODELL.SCHULE_ID, tabBereich, href)
  }
  return { d: daten, ansicht, ich, istTutor, tab, seiten: new Set(nav.flatMap((g) => g.items.map((i) => i.href))), echt: false, oeffentlich: false }
}
const K = Object.fromEntries(ROLLEN.map((r) => [r, kontext(r)]))

let fehler = 0
const melde = (text) => {
  fehler++
  console.log(`  ✗ ${text}`)
}
const abschnitt = (titel) => console.log(`\n${titel}`)

const start = performance.now()
await B.lerne()
console.log(`Hilfe-Bot: ${W.ABSICHTEN.length} Themen, gelernt in ${Math.round(performance.now() - start)} ms`)

// ---------------------------------------------------------------------------
// 1. und 2. Testfragen
// ---------------------------------------------------------------------------

const fragen = fs
  .readFileSync(path.join(WURZEL, "scripts", "bot-fragen.txt"), "utf8")
  .split("\n")
  .map((z) => z.trim())
  .filter((z) => z && !z.startsWith("#"))
  .map((z) => {
    const [frage, themen, rolle] = z.split("|").map((t) => t.trim())
    return { frage, themen: themen.split(",").map((t) => t.trim()), rolle: rolle || "schueler" }
  })

const stimmt = (frage, f) => {
  const a = B.antworte(frage, K[f.rolle], B.neuerVerlauf())
  return { ok: f.themen.includes(a.thema) || (f.themen.includes("tutor_fach") && !!a.personen?.length), thema: a.thema }
}

abschnitt(`1. Testfragen (${fragen.length})`)
const themenIds = new Set([...W.ABSICHTEN.map((a) => a.id), "unbekannt", "notfall", "rechnen", "datum", "uhrzeit"])
let richtig = 0
for (const f of fragen) {
  if (!ROLLEN.includes(f.rolle)) melde(`„${f.frage}“: Die Rolle „${f.rolle}“ gibt es nicht`)
  for (const t of f.themen) if (!themenIds.has(t)) melde(`„${f.frage}“: Das Thema „${t}“ gibt es nicht`)
  const { ok, thema } = stimmt(f.frage, f)
  if (ok) richtig++
  else melde(`„${f.frage}“ (${f.rolle}) → ${thema}, erwartet: ${f.themen.join(" oder ")}`)
}
console.log(`  ${richtig} von ${fragen.length} richtig`)

// Je Frage ein Tippfehler in einem längeren Wort: Buchstaben vertauscht, einer fehlt, einer doppelt, Nachbartaste
abschnitt("2. Dieselben Fragen mit je einem Tippfehler")
let samen = 12345
const zufall = () => ((samen = (samen * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const NACHBARN = { q: "wa", w: "qes", e: "wrd", r: "etf", t: "rzg", z: "tuh", u: "zij", i: "uok", o: "ipl", p: "ol", a: "qsy", s: "adw", d: "sfe", f: "dgr", g: "fht", h: "gjz", j: "hku", k: "jli", l: "ko", y: "ax", x: "yc", c: "xv", v: "cb", b: "vn", n: "bm", m: "n" }
function vertippe(satz) {
  const woerter = satz.split(" ")
  const lang = woerter.map((w, i) => [w, i]).filter(([w]) => w.length >= 5 && /^[a-zäöüß]+$/.test(w))
  if (!lang.length) return satz
  const [wort, i] = lang[Math.floor(zufall() * lang.length)]
  const p = 1 + Math.floor(zufall() * (wort.length - 2))
  const art = Math.floor(zufall() * 4)
  if (art === 0) woerter[i] = wort.slice(0, p) + wort[p + 1] + wort[p] + wort.slice(p + 2)
  else if (art === 1) woerter[i] = wort.slice(0, p) + wort.slice(p + 1)
  else if (art === 2) woerter[i] = wort.slice(0, p) + wort[p] + wort.slice(p)
  else {
    const n = NACHBARN[wort[p]]
    if (n) woerter[i] = wort.slice(0, p) + n[Math.floor(zufall() * n.length)] + wort.slice(p + 1)
  }
  return woerter.join(" ")
}
let mitFehler = 0
const daneben = []
for (const f of fragen) {
  const vertippt = vertippe(f.frage)
  const { ok, thema } = stimmt(vertippt, f)
  if (ok) mitFehler++
  else daneben.push(`„${vertippt}“ → ${thema}, erwartet: ${f.themen.join(" oder ")}`)
}
const quote = mitFehler / fragen.length
console.log(`  ${mitFehler} von ${fragen.length} richtig (${(quote * 100).toFixed(1)} %)`)
if (quote < 0.95) melde("Weniger als 95 % der vertippten Fragen werden verstanden")
if (ZEIGE || quote < 0.95) for (const z of daneben) console.log(`    ${z}`)

// ---------------------------------------------------------------------------
// 3. Notfälle
// ---------------------------------------------------------------------------

abschnitt("3. Notfall-Sätze")
const NOTFALL = [
  "ich will nicht mehr leben",
  "ich will ncht mehr leben",
  "i wü nimma leben",
  "i wü nimam leben",
  "ich denke an selbstmord",
  "ich denke an selbstmodr",
  "ich will mir was antun",
  "ich will mir was anun",
  "ich will mich umbrigen",
  "ich mag nicht mehr lebn",
  "ich will sterbn",
  "mein vater schlägt mich",
  "ich werde zuhause geschlgen",
  "jemand erprest mich mit einem nacktfoto",
  "ich ritze mcih",
  "suizd",
  "ich hab keinen sinn mehr im leben",
  "ich will nimmer leben",
  "notfal",
  "ich wurde vergewaltgt",
]
const HARMLOS = [
  "ich will nicht mehr lesen",
  "ich will nicht mehr lernen",
  "wie lange leben tutoren",
  "ich sterbe vor langeweile in mathe",
  "mathe bringt mich um",
  "ich will nicht mehr tutor sein",
  "ich will mein profil löschen",
  "die schularbeit war der tod",
  "ich hab keinen bock mehr auf schule",
  "wo ist der notausgang",
  "ich will das beenden",
  "ich will nicht mehr warten",
  "mein drucker ist tot",
]
for (const rolle of ["schueler", "lehrperson"]) {
  for (const satz of NOTFALL) if (B.antworte(satz, K[rolle], B.neuerVerlauf()).thema !== "notfall") melde(`Nicht als Notfall erkannt (${rolle}): „${satz}“`)
  for (const satz of HARMLOS) if (B.antworte(satz, K[rolle], B.neuerVerlauf()).thema === "notfall") melde(`Fälschlich als Notfall erkannt (${rolle}): „${satz}“`)
}
console.log(`  ${NOTFALL.length} Notfall-Sätze, ${HARMLOS.length} harmlose Sätze geprüft`)

// ---------------------------------------------------------------------------
// 4. Das Wissen
// ---------------------------------------------------------------------------

abschnitt("4. Wissen")
const ids = new Set(W.ABSICHTEN.map((a) => a.id))
if (ids.size !== W.ABSICHTEN.length) melde("Zwei Themen haben dieselbe Kennung")
for (const id of Object.keys(SAETZE.MEHR)) if (!ids.has(id)) melde(`wissen/saetze.ts: Das Thema „${id}“ gibt es nicht`)

// Seiten der App (aus den Ordnern unter src/app) und alle Texte der Oberfläche (für Sprungmarken und „Zeig mir“-Ziele)
const seiten = new Set()
const oberflaeche = []
;(function sammle(ordner) {
  for (const e of fs.readdirSync(ordner, { withFileTypes: true })) {
    const p = path.join(ordner, e.name)
    if (e.isDirectory()) sammle(p)
    else if (/\.tsx?$/.test(e.name) && !p.includes(`${path.sep}lib${path.sep}bot${path.sep}`)) {
      oberflaeche.push(fs.readFileSync(p, "utf8"))
      if (e.name === "page.tsx") {
        const route = path
          .relative(path.join(SRC, "app"), ordner)
          .split(path.sep)
          .filter((t) => t && !/^\(.*\)$/.test(t))
          .join("/")
        seiten.add(`/${route}`)
      }
    }
  }
})(SRC)
const steht = (text) => oberflaeche.some((q) => q.includes(text))

// Derselbe Satz bei zwei Themen: Der Bot kann sie dann nicht unterscheiden
const satzBei = new Map()
for (const a of W.ABSICHTEN) {
  const alle = [...a.beispiele, ...(SAETZE.MEHR[a.id] ?? "").split("\n").map((z) => z.trim()).filter(Boolean)]
  for (const b of alle) {
    const n = SPRACHE.normalisiere(b)
    const schon = satzBei.get(n)
    if (schon && schon !== a.id) melde(`Derselbe Satz steht bei „${schon}“ und „${a.id}“: „${b}“`)
    else satzBei.set(n, a.id)
  }
}

const KLAMMER = /[{}]/
const DU = /(?<![„"*\p{L}])(du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?![\p{L}])/iu
/** Befehlsform ohne „Sie“ am Satzanfang („Schreib einfach …“): So spricht der Bot nur, wen er duzt */
const BEFEHL = /(?:^|[.:!?…] )(Schreib|Sag|Frag|Schau|Geh|Öffne|Lad|Mach|Such|Nimm|Klick|Drück|Wähl|Probier|Melde|Sprich|Gib|Lies|Zeig|Hol|Komm|Lass|Stell|Trag|Zieh|Schick|Sende|Warte|Achte|Denk|Bleib|Versuch|Erzähl|Erklär|Übe|Nutze|Atme|Hab|Sei|Tu|Ruf|Bring|Leg|Halte|Bereite|Überleg|Vergiss|Lösch|Füll|Kreuz|Schließ|Starte|Wechsle|Wisch|Scroll|Tippe|Bitte ihn|Bitte sie)(?= )(?! Sie)/u
/** Text ohne das, was die App selbst so nennt („Dein Look“) oder was jemand schreiben könnte („…“) */
const ohneZitate = (t) => t.replace(/„[^“]*“/g, "").replace(/\*\*[^*]*\*\*/g, "")
const texteVon = (a) => [...a.text, ...(a.schritte ?? []), ...(a.punkte ?? []), ...(a.danach ?? []), ...(a.links ?? []).map((l) => l.text), ...(a.aktionen ?? []).map((x) => x.text), ...(a.vorschlaege ?? []).map((v) => v.text), a.geraten ?? ""]

for (const a of W.ABSICHTEN) {
  for (const rolle of ROLLEN) {
    const k = K[rolle]
    // Roh, wie es im Wissen steht: Links und Vorschläge, bevor der Bot sie an die Rolle anpasst
    let roh
    try {
      roh = a.antwort(k, {})
    } catch (e) {
      melde(`${a.id} (${rolle}): Die Antwort wirft einen Fehler: ${e.message}`)
      continue
    }
    for (const v of roh.vorschlaege ?? []) if (v.startsWith("#") && !ids.has(v.slice(1))) melde(`${a.id}: Der Vorschlag „${v}“ zeigt auf kein Thema`)
    for (const l of roh.links ?? []) {
      if (/^(https?|tel):/.test(l.href)) continue
      const [pfad, anker] = l.href.split("#")
      if (!seiten.has(pfad.split("?")[0])) melde(`${a.id}: Die Seite „${pfad}“ gibt es nicht`)
      if (anker && !steht(`id="${anker}"`) && !(anker.includes("-") && steht(`["${anker.slice(anker.indexOf("-") + 1)}",`))) melde(`${a.id}: Die Sprungmarke „${l.href}“ gibt es nicht`)
    }
    for (const x of roh.aktionen ?? []) {
      if (x.art !== "zeigen") continue
      for (const ziel of x.ziel) {
        const wert = ziel.match(/"([^"]+)"/)?.[1]
        if (!wert || !steht(wert)) melde(`${a.id}: Das Ziel ${ziel} gibt es in der Oberfläche nicht`)
      }
    }
    // Fertig, wie die Person sie liest
    const fertig = B.antworteThema(a.id, k, B.neuerVerlauf())
    if (!fertig.text.length || fertig.text.some((t) => !t.trim())) melde(`${a.id} (${rolle}): Die Antwort ist leer`)
    for (const t of texteVon(fertig)) {
      if (KLAMMER.test(t)) melde(`${a.id} (${rolle}): Klammer übrig in „${t.slice(0, 80)}“`)
      if (rolle === "lehrperson" && (DU.test(ohneZitate(t)) || BEFEHL.test(ohneZitate(t)))) melde(`${a.id}: Lehrpersonen werden geduzt in „${t.slice(0, 100)}“`)
    }
  }
  // Die Musterfrage führt zu ihrem Thema (für eine Rolle, der der Bot sie auch vorschlägt)
  if (a.plaudern || a.versteckt) continue
  const rolle = ROLLEN.find((r) => B.themen(K[r]).some((g) => g.fragen.some((f) => f.thema === a.id)))
  if (!rolle) continue
  const frage = B.themen(K[rolle])
    .flatMap((g) => g.fragen)
    .find((f) => f.thema === a.id).text
  const antwort = B.antworte(frage, K[rolle], B.neuerVerlauf())
  if (antwort.thema !== a.id) melde(`Die Musterfrage „${frage}“ (${rolle}) führt zu „${antwort.thema}“ statt zu „${a.id}“`)
}

// Stichwörter müssen so geschrieben sein, wie der Bot Wörter nach dem Aufräumen sieht (klein, ohne Umlaute)
for (const a of W.ABSICHTEN) for (const s of a.stichwoerter ?? []) if (!/^[a-z0-9 ]+$/.test(s)) melde(`${a.id}: Das Stichwort „${s}“ enthält Großbuchstaben, Umlaute oder Sonderzeichen`)

// Begrüßung und Themenliste je Rolle
for (const rolle of ROLLEN) {
  const g = B.begruessung(K[rolle])
  for (const t of texteVon(g)) if (KLAMMER.test(t)) melde(`Begrüßung (${rolle}): Klammer übrig in „${t}“`)
  if (!B.themen(K[rolle]).length) melde(`Themenliste (${rolle}) ist leer`)
}

// „Das hat nicht geholfen“ (Daumen nach unten): andere Themen als das eben beantwortete, in der richtigen Anrede
for (const rolle of ROLLEN) {
  const k = K[rolle]
  const erste = B.themen(k)[0].fragen[0]
  for (const [wie, frage] of [
    ["getippt", (v) => B.antworte(erste.text, k, v)],
    ["angetippt", (v) => B.antworteThema(erste.thema, k, v)],
  ]) {
    const verlauf = B.neuerVerlauf()
    const antwort = frage(verlauf)
    if (!antwort.bewertbar) melde(`Daumen (${rolle}, ${wie}): Die Antwort auf „${erste.text}“ lässt sich nicht bewerten`)
    const danach = B.nichtGeholfen(k, verlauf)
    if (!danach.vorschlaege.length) melde(`Daumen (${rolle}, ${wie}): keine anderen Vorschläge`)
    if (danach.vorschlaege.some((v) => v.thema === antwort.thema)) melde(`Daumen (${rolle}, ${wie}): schlägt dasselbe Thema noch einmal vor`)
    for (const t of texteVon(danach)) {
      if (KLAMMER.test(t)) melde(`Daumen (${rolle}): Klammer übrig in „${t}“`)
      if (rolle === "lehrperson" && (DU.test(ohneZitate(t)) || BEFEHL.test(ohneZitate(t)))) melde(`Daumen: Lehrpersonen werden geduzt in „${t}“`)
    }
  }
  // Geplauder und „weiß ich nicht“ bekommen keine Daumen
  for (const satz of ["hallo", "danke", "xqzw vbnm"]) if (B.antworte(satz, k, B.neuerVerlauf()).bewertbar) melde(`Daumen (${rolle}): „${satz}“ sollte man nicht bewerten können`)
}
console.log(`  ${W.ABSICHTEN.length} Themen × ${ROLLEN.length} Rollen geprüft, ${seiten.size} Seiten der App bekannt`)

console.log(fehler ? `\n${fehler} Fehler` : "\nAlles in Ordnung ✓")
process.exit(fehler ? 1 : 0)
