// Prüft die Beispieldaten auf Widersprüche, und zwar für mehrere Tage im Jahr (auch Ferien und Wochenende),
// weil alle Termine vom heutigen Tag aus gerechnet werden.
//
// Aufruf:   node scripts/daten-pruefen.cjs [JJJJ-MM-TT ...]
// Ohne Angabe laufen feste Probetage. Ende mit Fehlercode 1, wenn etwas nicht stimmt.
const path = require("path")
const fs = require("fs")
const Module = require("module")

const projekt = path.resolve(__dirname, "..")
const ts = require(path.join(projekt, "node_modules", "typescript"))

// "@/…" auf src/ legen und .ts beim Laden übersetzen
const resolve = Module._resolveFilename
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith("@/")) request = path.join(projekt, "src", request.slice(2))
  return resolve.call(this, request, ...rest)
}
require.extensions[".ts"] = (module, filename) => {
  const out = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  })
  module._compile(out.outputText, filename)
}

const B = require(path.join(projekt, "src", "lib", "beispiel.ts"))
const D = require(path.join(projekt, "src", "lib", "dates.ts"))
const F = require(path.join(projekt, "src", "lib", "finanzen-daten.ts"))
const W = require(path.join(projekt, "src", "lib", "data-design.ts"))

/** Finanzen: Rechnungen passen zu Schulen, Lizenzen, Werbepartnern, dem Schuljahr und zu beispiel.ts */
function finanzenPruefen(d, heute, probleme) {
  const S = new Map(d.schulen.map((s) => [s.id, s]))
  const partner = new Set(W.werbepartner.map((w) => w.id))
  const nummern = new Set()
  for (const r of d.rechnungen) {
    const was = `Rechnung ${r.id}`
    if (r.datum > heute) probleme.push(`${was}: Datum ${r.datum} liegt in der Zukunft`)
    if (r.faelligAm < r.datum) probleme.push(`${was}: fällig vor dem Rechnungsdatum`)
    if (r.status === "bezahlt" && (!r.bezahltAm || r.bezahltAm < r.datum || r.bezahltAm > heute)) probleme.push(`${was}: Zahltag ${r.bezahltAm} passt nicht`)
    if (r.status !== "bezahlt" && r.bezahltAm) probleme.push(`${was}: Zahltag, obwohl „${r.status}“`)
    if (!r.posten.length || r.posten.some((p) => p.menge <= 0 || p.cent <= 0 || !Number.isInteger(p.cent))) probleme.push(`${was}: Posten ohne gültigen Betrag`)
    if (!/^[RB]-\d{4}-\d{4}$/.test(r.nummer) || r.nummer.slice(2, 6) !== r.datum.slice(0, 4)) probleme.push(`${was}: Nummer „${r.nummer}“ passt nicht zum Datum`)
    if (nummern.has(r.nummer)) probleme.push(`Rechnungsnummer ${r.nummer} doppelt`)
    nummern.add(r.nummer)
    if (r.art === "kosten") {
      if (r.schuleId || r.partnerId || !F.KOSTEN[r.kostenart]) probleme.push(`${was}: Beleg mit Schule/Partner oder ohne Kostenart`)
      continue
    }
    if (r.art === "werbung") {
      if (!partner.has(r.partnerId)) probleme.push(`${was}: Werbepartner ${r.partnerId} fehlt`)
      if (!F.werbeMonat(r.datum)) probleme.push(`${was}: Werbung im Juli oder August`)
      for (const p of r.posten) {
        const s = S.get(p.schuleId)
        if (!s) probleme.push(`${was}: Schule ${p.schuleId} fehlt`)
        else if (!s.lizenz.startsWith("werbung") || s.unter14) probleme.push(`${was}: Werbung an ${s.name}, die keine Werbung hat`)
        else if (r.datum < s.seit) probleme.push(`${was}: Werbung an ${s.name} vor dem Start (${s.seit})`)
      }
      continue
    }
    const s = S.get(r.schuleId)
    if (!s) probleme.push(`${was}: Schule ${r.schuleId} fehlt`)
    else {
      if (r.art !== `lizenz-${s.lizenz}`) probleme.push(`${was}: ${r.art} passt nicht zur Lizenz „${s.lizenz}“ von ${s.name}`)
      if (r.datum < s.seit) probleme.push(`${was}: vor dem Start von ${s.name} (${s.seit})`)
    }
  }
  // Dieselben Werte wie in beispiel.ts (finanzen-daten.ts kann die Schulen dort nicht lesen)
  for (const [id, n] of Object.entries(F.BEISPIEL_SEIT)) if (S.get(id)?.seit !== D.schultag(heute, n)) probleme.push(`Finanzen: Start von ${id} passt nicht zu beispiel.ts`)
  for (const [id, bis] of Object.entries(F.beispielBezahltBis(heute))) if (S.get(id)?.bezahltBis !== bis) probleme.push(`Finanzen: „bezahlt bis“ von ${id} passt nicht zu beispiel.ts`)
  // Jährliche Lizenz: Für dieses Schuljahr bezahlt genau dann, wenn „bezahlt bis“ der Schule es abdeckt. „Bezahlt
  // bis“ liegt nie vor dem Start und passt zu den bezahlten Rechnungen (dieselbe Rechnung wie unter Finanzen).
  const jahr = D.schuljahrVon(heute)
  for (const s of d.schulen.filter((x) => x.lizenz === "jaehrlich")) {
    const r = d.rechnungen.find((x) => x.schuleId === s.id && x.art === "lizenz-jaehrlich" && x.zeitraum === jahr)
    const gedeckt = !!s.bezahltBis && s.bezahltBis >= F.lizenzLaeuftBis(jahr)
    if (!r) probleme.push(`Finanzen: ${s.name} hat keine Rechnung für ${jahr}`)
    else if (gedeckt !== (r.status === "bezahlt")) probleme.push(`Finanzen: ${s.name} ${jahr} ist „${r.status}“, „bezahlt bis“ sagt ${s.bezahltBis ?? "nichts"}`)
    if (s.bezahltBis && s.bezahltBis < s.seit) probleme.push(`Finanzen: ${s.name} „bezahlt bis“ ${s.bezahltBis} liegt vor dem Start (${s.seit})`)
    const ausRechnungen = F.bezahltBisAus(d.rechnungen, s.id, heute)
    if (s.bezahltBis && s.bezahltBis >= heute && ausRechnungen !== s.bezahltBis) probleme.push(`Finanzen: ${s.name} „bezahlt bis“ ${s.bezahltBis}, die Rechnungen sagen ${ausRechnungen ?? "nichts"}`)
  }
  // Werbung (Rechnungen an festen Monatsersten): Nichts wird rückwirkend bezahlt. Was gestern offen war, ist heute
  // frühestens heute bezahlt, und ein Zahltag ändert sich nicht von einem Tag auf den anderen. (Die Lizenzen hängen
  // am Start der Schule, der mit dem heutigen Tag mitwandert: Dort verschieben sich die Tage absichtlich.)
  const gestern = new Map(F.rechnungenBeispiel(D.plusTage(heute, -1)).map((r) => [r.id, r]))
  for (const r of d.rechnungen.filter((x) => x.status === "bezahlt" && x.art === "werbung")) {
    const vorher = gestern.get(r.id)
    if (!vorher) continue
    if (vorher.status === "offen" && r.bezahltAm < heute) probleme.push(`Rechnung ${r.id}: gestern offen, heute rückwirkend bezahlt am ${r.bezahltAm}`)
    if (vorher.status === "bezahlt" && vorher.bezahltAm !== r.bezahltAm) probleme.push(`Rechnung ${r.id}: Zahltag gestern ${vorher.bezahltAm}, heute ${r.bezahltAm}`)
  }
  for (const s of d.schulen.filter((x) => x.lizenz === "einmalig")) {
    if (!d.rechnungen.some((x) => x.schuleId === s.id && x.art === "lizenz-einmalig")) probleme.push(`Finanzen: ${s.name} hat keine Rechnung für die einmalige Lizenz`)
  }
  // Die Zahlung der HLW steht in der Benachrichtigung an den Plattform-Admin: derselbe Tag
  const hinweis = d.benachrichtigungen.find((b) => b.text.startsWith("HLW Kreuzberg") && b.text.includes("bezahlt"))
  const hlw = d.rechnungen.find((x) => x.schuleId === "hlw-kreuzberg" && x.art === "lizenz-einmalig")
  if (hinweis && hlw?.bezahltAm !== hinweis.zeit.slice(0, 10)) probleme.push(`Finanzen: HLW bezahlt am ${hlw?.bezahltAm}, die Benachrichtigung sagt ${hinweis.zeit.slice(0, 10)}`)
  // Die Werbe-Rechnungen der CHS gehören zu den Partnern ihrer Standard-Werbe-Bereiche (wie die Anzeige auf der Startseite)
  const chs = W.werbepartner.filter((w) => B.einstellungenStandard.werbeKategorien.includes(w.kategorie)).map((w) => w.id).sort().join()
  if (chs !== [...F.WERBEBUCHUNGEN_BEISPIEL["chs-villach"]].sort().join()) probleme.push(`Finanzen: Werbepartner der CHS (${F.WERBEBUCHUNGEN_BEISPIEL["chs-villach"]}) passen nicht zu den Werbe-Bereichen (${chs})`)
}

/**
 * Regeln der Lizenz-Rechnungen (lizenzWechselPlanen), unabhängig vom Tag des Laufs: Sommer, Schuljahreswechsel,
 * Storno. Beispiel: Wer im Juli werbefrei wird, zahlt fürs kommende Schuljahr, nicht für die Ferien.
 */
function regelnPruefen() {
  const probleme = []
  const neueSchule = "test-schule"
  const anfrage = (am, zeitraum) => ({ id: "an-1", nummer: "", art: "lizenz-jaehrlich", schuleId: neueSchule, datum: am, faelligAm: D.plusTage(am, 30), status: "angefragt", zeitraum, posten: [{ text: F.lizenzPostenText("lizenz-jaehrlich", zeitraum), menge: 1, cent: F.LIZENZ_CENT.jaehrlich }] })
  // Im Juli: Rechnung fürs kommende Schuljahr
  const sommer = F.lizenzWechselPlanen([], neueSchule, "jaehrlich", "2027-07-15", "neu-1")
  if (sommer.neu?.zeitraum !== "2027/28" || !sommer.neu.posten[0].text.includes("30.09.2028")) probleme.push(`Regel Sommer: jährliche Lizenz im Juli für ${sommer.neu?.zeitraum} statt 2027/28`)
  // Anfrage am 31.08., umgestellt am 01.09.: wird zur Rechnung (nicht storniert)
  for (const [am, umgestellt] of [
    ["2027-08-31", "2027-09-01"],
    ["2027-06-30", "2027-07-01"],
  ]) {
    const a = anfrage(am, F.lizenzJahr(am))
    const plan = F.lizenzWechselPlanen([a], neueSchule, "jaehrlich", umgestellt, "neu-2")
    const teil = plan.aendern.find((x) => x.id === a.id)?.teil
    if (teil?.status !== "offen" || teil.zeitraum !== F.lizenzJahr(umgestellt) || plan.neu) probleme.push(`Regel Anfrage ${am} → ${umgestellt}: ${teil?.status ?? "unverändert"} für ${teil?.zeitraum ?? "?"} (${teil?.vermerk ?? ""})`)
  }
  // Zurück zu Werbung: offene Lizenz-Rechnung wird storniert, und das Ergebnis nennt sie
  const offen = { ...anfrage("2026-11-02", "2026/27"), id: "re-1", nummer: "R-2026-0101", status: "offen" }
  const zurueck = F.lizenzWechselPlanen([offen], neueSchule, "werbung-wenig", "2026-11-29", "neu-3")
  const ergebnis = F.lizenzErgebnis(zurueck, [offen])
  if (ergebnis.storniert.length !== 1 || ergebnis.storniert[0].nummer !== "R-2026-0101") probleme.push("Regel Storno: offene Rechnung nicht als storniert gemeldet")
  return probleme
}

const probetage = [
  "2026-11-28",
  "2026-11-30",
  "2026-12-01",
  "2026-12-07",
  "2026-12-21",
  "2026-12-30",
  "2027-01-04",
  "2027-01-07",
  "2027-02-10",
  "2027-03-25",
  "2027-05-14",
  "2027-06-30",
  "2027-07-15",
  "2027-08-01",
  "2027-09-01",
  "2027-09-15",
  "2027-12-01",
  "2028-03-01",
  "2026-10-30",
]
const tage = process.argv.length > 2 ? process.argv.slice(2) : probetage

let gesamt = 0
const regelProbleme = regelnPruefen()
console.log(`Regeln der Lizenz-Rechnungen → ${regelProbleme.length ? `${regelProbleme.length} Probleme` : "stimmig"}`)
for (const x of regelProbleme) console.log("   -", x)
gesamt += regelProbleme.length
for (const heute of tage) {
  const d = B.beispielDaten(heute)
  const P = new Map(d.personen.map((p) => [p.id, p]))
  const probleme = []
  const frei = (iso) => !D.istSchultag(iso)
  const warum = (iso) => D.schulfrei(iso) ?? "Wochenende"

  for (const t of d.termine) {
    if (frei(t.datum)) probleme.push(`Termin ${t.id} an schulfreiem Tag ${t.datum} (${warum(t.datum)})`)
    if (!P.has(t.schuelerId) || !P.has(t.tutorId)) probleme.push(`Termin ${t.id}: Person fehlt`)
    if (t.schuelerId === t.tutorId) probleme.push(`Termin ${t.id}: Schüler und Tutor sind dieselbe Person`)
    if (t.von >= t.bis) probleme.push(`Termin ${t.id}: Zeit ${t.von}–${t.bis}`)
    const profil = d.profile.find((x) => x.personId === t.tutorId)
    if (!profil) probleme.push(`Termin ${t.id}: ${t.tutorId} hat kein Tutor-Profil`)
    else if (!profil.faecher.includes(t.fach)) probleme.push(`Termin ${t.id}: ${t.tutorId} gibt kein ${t.fach}`)
    const vorbei = t.datum < heute
    if (vorbei && t.status === "angefragt") probleme.push(`Termin ${t.id}: liegt in der Vergangenheit, ist aber noch „angefragt“`)
    if (!vorbei && (t.status === "abgeschlossen" || t.status === "ausgefallen")) probleme.push(`Termin ${t.id}: liegt nicht in der Vergangenheit, ist aber schon „${t.status}“`)
  }

  // Niemand hat zwei laufende Termine zur selben Zeit
  const laufend = d.termine.filter((t) => ["bestaetigt", "angefragt", "gegenvorschlag"].includes(t.status))
  for (let i = 0; i < laufend.length; i++) {
    for (let j = i + 1; j < laufend.length; j++) {
      const a = laufend[i]
      const b = laufend[j]
      if (a.datum !== b.datum || a.von >= b.bis || b.von >= a.bis) continue
      const beide = [a.schuelerId, a.tutorId].filter((x) => [b.schuelerId, b.tutorId].includes(x))
      if (beide.length) probleme.push(`Überschneidung ${a.id} / ${b.id} bei ${beide.join(", ")} am ${a.datum}`)
    }
  }

  for (const k of d.kurse) {
    if (!P.has(k.lehrpersonId)) probleme.push(`Kurs ${k.id}: Lehrperson fehlt`)
    for (const t of k.termine) if (frei(t.datum)) probleme.push(`Kurs ${k.id} an schulfreiem Tag ${t.datum} (${warum(t.datum)})`)
    const kursTage = k.termine.map((t) => t.datum)
    if (new Set(kursTage).size !== kursTage.length) probleme.push(`Kurs ${k.id}: Termin doppelt`)
    const an = d.anmeldungen.filter((a) => a.kursId === k.id)
    const dabei = an.filter((a) => a.status === "angemeldet")
    if (dabei.length > k.plaetze) probleme.push(`Kurs ${k.id}: ${dabei.length} angemeldet bei ${k.plaetze} Plätzen`)
    if (an.some((a) => a.status === "warteliste") && dabei.length < k.plaetze) probleme.push(`Kurs ${k.id}: Warteliste trotz freier Plätze`)
    if (new Set(an.map((a) => a.schuelerId)).size !== an.length) probleme.push(`Kurs ${k.id}: Person doppelt angemeldet`)
    for (const a of an) {
      const p = P.get(a.schuelerId)
      if (!p) probleme.push(`Anmeldung ${a.id}: Person fehlt`)
      else {
        if (k.klassen.length && !k.klassen.includes(p.klasse)) probleme.push(`Anmeldung ${a.id}: Klasse ${p.klasse} passt nicht zu ${k.klassen.join("/")}`)
        if (p.unter14 && !p.elternOk) probleme.push(`Anmeldung ${a.id}: unter 14 ohne Zustimmung der Eltern`)
      }
    }
  }

  for (const u of d.unterhaltungen) for (const id of u.teilnehmer) if (!P.has(id)) probleme.push(`Unterhaltung ${u.id}: ${id} fehlt`)
  for (const n of d.nachrichten) {
    if (!d.unterhaltungen.some((u) => u.id === n.unterhaltungId && u.teilnehmer.includes(n.von))) probleme.push(`Nachricht ${n.id}: Absender gehört nicht zur Unterhaltung`)
    if (n.zeit.slice(0, 10) > heute && n.zeit.slice(0, 10) > D.schulBasis(heute)) probleme.push(`Nachricht ${n.id}: liegt in der Zukunft (${n.zeit})`)
  }
  for (const b of d.benachrichtigungen) if (!P.has(b.an)) probleme.push(`Benachrichtigung ${b.id}: Empfänger fehlt`)
  for (const b of d.bewerbungen) if (!P.has(b.personId)) probleme.push(`Bewerbung ${b.id}: Person fehlt`)
  for (const a of d.datenAnfragen ?? []) if (!P.has(a.personId)) probleme.push(`Datenanfrage ${a.id}: Person fehlt`)
  finanzenPruefen(d, heute, probleme)

  // Jede Kennung nur einmal je Sammlung
  for (const [name, liste] of Object.entries(d)) {
    if (!Array.isArray(liste) || !liste.length || typeof liste[0] !== "object" || liste[0] === null || !("id" in liste[0])) continue
    const gesehen = new Set()
    for (const x of liste) {
      if (gesehen.has(x.id)) probleme.push(`${name}: Kennung ${x.id} doppelt`)
      gesehen.add(x.id)
    }
  }

  console.log(`${heute} (Schultag: ${D.schulBasis(heute)}): ${d.termine.length} Termine, ${d.kurse.length} Kurse, ${d.anmeldungen.length} Anmeldungen → ${probleme.length ? `${probleme.length} Probleme` : "stimmig"}`)
  for (const x of probleme.slice(0, 8)) console.log("   -", x)
  gesamt += probleme.length
}
console.log(gesamt ? `\n${gesamt} Probleme gefunden` : "\nAlles stimmig")
process.exit(gesamt ? 1 : 0)
