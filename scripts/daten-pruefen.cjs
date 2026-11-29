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

const probetage = ["2026-11-28", "2026-12-01", "2026-12-07", "2026-12-21", "2026-12-30", "2027-01-07", "2027-02-10", "2027-03-25", "2027-05-14", "2027-06-30", "2027-08-01", "2027-09-15", "2026-10-30"]
const tage = process.argv.length > 2 ? process.argv.slice(2) : probetage

let gesamt = 0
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
