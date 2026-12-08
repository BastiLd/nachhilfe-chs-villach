// Tutor-Anmeldung und Freigabe: reine Funktionen ohne Speicher-Zugriff.
//
// Der Weg: Angaben eintragen (wird laufend gespeichert) → speichern → je Lehrperson ein Blatt als PDF →
// ausdrucken, unterschreiben lassen → hochladen → senden → die SV (oder wer dafür eingestellt ist) gibt frei.
// Wer wann Bescheid bekommt und wer freigeben darf, stellt der Plattform-Admin ein (`d.plattform`).

import type { Bestaetigungsblatt, Bewerbung, Daten, MeldeEmpfaenger, Person } from "@/lib/modell"

// ---------------------------------------------------------------------------
// Wer darf Tutor werden?
// ---------------------------------------------------------------------------

/** Schulstufe aus dem Klassennamen: „3AKMD“ → 3. Beginnt die Klasse nicht mit einer Ziffer, ist sie unbekannt (null). */
export function stufeVon(klasse: string | undefined): number | null {
  const treffer = klasse?.trim().match(/^(\d)/)
  return treffer ? Number(treffer[1]) : null
}

/**
 * Darf diese Person Nachhilfe geben? Standard: ab der 3. Klasse. Ist die Klasse unbekannt, entscheidet erst die SV:
 * Dann ist die Anmeldung möglich, und die Freigabe sieht den Hinweis.
 */
export function darfTutorWerden(d: Daten, personId: string) {
  const person = d.personen.find((p) => p.id === personId)
  const stufe = stufeVon(person?.klasse)
  const ab = d.plattform.tutorAbStufe
  return { ok: stufe === null || stufe >= ab, stufe, ab, klasse: person?.klasse }
}

// ---------------------------------------------------------------------------
// Lehrpersonen und Blätter
// ---------------------------------------------------------------------------

const TITEL = new Set(["mag", "maga", "mmag", "prof", "dr", "ddr", "di", "dipl", "ing", "ba", "ma", "bed", "med", "msc", "bsc", "phd", "fr", "frau", "hr", "herr", "fl", "ol", "ostr", "str"])

/** Wörter eines Namens ohne Titel, klein und ohne Akzente: „Prof. Mag. Sarah Moritz“ → ["sarah", "moritz"] */
function namensTeile(name: string) {
  return name
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .split(/[^a-z]+/)
    .filter((w) => w && !TITEL.has(w))
}

/** Gleiche Lehrperson? Titel, Groß- und Kleinschreibung, Punkte und Umlaut-Schreibweise spielen keine Rolle. */
export function lehrerSchluessel(name: string) {
  return namensTeile(name).join(" ")
}

/**
 * Ein Blatt je Lehrperson: Fächer bei derselben Lehrperson stehen zusammen auf einem Blatt.
 * Die Reihenfolge folgt den Fächern. Wurde derselbe Name unterschiedlich eingetippt („sarah moritz“ und
 * „Prof. Sarah Moritz“), steht auf dem Blatt die ausführlichste Schreibweise.
 */
export function blaetterAus(faecher: string[], lehrpersonen: Record<string, string>, idBasis: string): Bestaetigungsblatt[] {
  const blaetter: (Bestaetigungsblatt & { schluessel: string })[] = []
  for (const fach of faecher) {
    const name = (lehrpersonen[fach] ?? "").trim().replace(/\s+/g, " ")
    // Ohne Namen bekommt das Fach ein eigenes Blatt (der Name wird dann von Hand eingetragen)
    const schluessel = lehrerSchluessel(name) || `ohne-${fach}`
    const vorhanden = blaetter.find((b) => b.schluessel === schluessel)
    if (vorhanden) {
      vorhanden.faecher.push(fach)
      if (name.length > vorhanden.lehrperson.length) vorhanden.lehrperson = name
    } else blaetter.push({ id: `${idBasis}-${blaetter.length + 1}`, lehrperson: name, faecher: [fach], schluessel })
  }
  return blaetter.map((b) => ({ id: b.id, lehrperson: b.lehrperson, faecher: b.faecher }))
}

export const alleHochgeladen = (b: Pick<Bewerbung, "blaetter">) => b.blaetter.length > 0 && b.blaetter.every((x) => !!x.upload)

/** Passt ein eingetippter Name zu dieser Lehrperson? Der Nachname muss vorkommen; ein Vorname darf nicht widersprechen. */
export function passtZuLehrperson(eingabe: string, person: Pick<Person, "vorname" | "nachname">) {
  const teile = namensTeile(eingabe)
  const nach = namensTeile(person.nachname)
  if (!teile.length || !nach.every((n) => teile.includes(n))) return false
  const rest = teile.filter((t) => !nach.includes(t))
  if (!rest.length) return true
  const vor = namensTeile(person.vorname)
  // „P. Url“ oder „Petra Url“
  return rest.every((r) => vor.some((v) => v === r || (r.length === 1 && v.startsWith(r))))
}

const istLehrperson = (p: Person) => p.rollen.includes("lehrperson") && p.status !== "deaktiviert"

/** Das Konto der Lehrperson zu einem eingetippten Namen, aber nur, wenn genau eine passt (sonst ginge das Blatt vielleicht an die Falsche) */
export function lehrpersonZuName(d: Daten, name: string): Person | undefined {
  const passend = d.personen.filter((p) => istLehrperson(p) && passtZuLehrperson(name, p))
  return passend.length === 1 ? passend[0] : undefined
}

/** Klassenvorstand einer Klasse (eingetragen unter Plattform → Klassenlisten), falls es die Lehrperson noch gibt */
export function klassenvorstandVon(d: Daten, klasse: string | undefined): Person | undefined {
  const id = klasse ? d.einstellungen.klassenvorstaende[klasse] : undefined
  const p = id ? d.personen.find((x) => x.id === id) : undefined
  return p && istLehrperson(p) ? p : undefined
}

/** Wie weit ein einzelnes Blatt ist: in der App unterschrieben, auf Papier hochgeladen, von der Lehrperson abgelehnt, offen */
export function blattStand(blatt: Bestaetigungsblatt): "app" | "papier" | "abgelehnt" | "offen" {
  if (blatt.unterschrift) return "app"
  if (blatt.upload) return "papier"
  return blatt.abgelehnt ? "abgelehnt" : "offen"
}

/**
 * Darf diese Lehrperson das Blatt jetzt in ihrem Konto unterschreiben? Nur wenn der Plattform-Admin es erlaubt, die
 * Anmeldung noch bei den Blättern steht (oder die SV nachgefragt hat), das Blatt noch nicht unterschrieben ist und
 * der Name auf dem Blatt zu ihr passt. Hat sie vorher abgelehnt, darf sie es sich anders überlegen.
 */
export function darfInAppUnterschreiben(d: Daten, b: Bewerbung, blatt: Bestaetigungsblatt, lehrpersonId: string) {
  const l = d.personen.find((p) => p.id === lehrpersonId)
  return !!l && l.status === "aktiv" && istLehrperson(l) && d.plattform.unterschrift.inApp && (b.status === "blatt" || b.status === "rueckfrage") && !blatt.upload && passtZuLehrperson(blatt.lehrperson, l)
}

/** Blätter, auf denen diese Lehrperson genannt ist (laufende Anmeldungen und Freigegebene) */
export function blaetterFuerLehrperson(d: Daten, lehrpersonId: string) {
  const person = d.personen.find((p) => p.id === lehrpersonId)
  if (!person) return []
  return d.bewerbungen
    .filter((b) => b.status !== "abgelehnt")
    .flatMap((b) => b.blaetter.filter((blatt) => passtZuLehrperson(blatt.lehrperson, person)).map((blatt) => ({ bewerbung: b, blatt })))
    .sort((a, b) => b.bewerbung.angelegtAm.localeCompare(a.bewerbung.angelegtAm))
}

// ---------------------------------------------------------------------------
// Stufen
// ---------------------------------------------------------------------------

export const stufenName: Record<Bewerbung["status"], string> = {
  blatt: "Blatt erstellt",
  offen: "Wartet auf Freigabe",
  rueckfrage: "Rückfrage",
  freigegeben: "Freigegeben",
  abgelehnt: "Abgelehnt",
}

/** Die laufende oder zuletzt entschiedene Anmeldung einer Person (die neueste zuerst angelegte gewinnt bei Gleichstand) */
export function letzteAnmeldung(d: Daten, personId: string): Bewerbung | undefined {
  return d.bewerbungen.filter((b) => b.personId === personId).sort((a, b) => a.angelegtAm.localeCompare(b.angelegtAm)).at(-1)
}

// ---------------------------------------------------------------------------
// Wer gibt frei, wer bekommt Bescheid?
// ---------------------------------------------------------------------------

const aktiv = (p: Person) => p.status === "aktiv"

/** Darf diese Person Tutor-Anmeldungen freigeben, ablehnen und Tutoren pausieren? */
export function darfFreigeben(d: Daten, personId: string) {
  const p = d.personen.find((x) => x.id === personId)
  if (!p || !aktiv(p)) return false
  if (p.rollen.includes("plattform")) return true
  const regel = d.plattform.freigabeDurch
  return (regel.sv && p.rollen.includes("sv")) || (regel.schuladmin && d.plattform.verwaltung.schuladmin && p.rollen.includes("schuladmin"))
}

/** Seite, auf der diese Person Anmeldungen bearbeitet */
export function freigabeSeite(p: Pick<Person, "rollen">) {
  return p.rollen.includes("plattform") ? "/plattform/freigaben" : p.rollen.includes("schuladmin") ? "/admin/bewerbungen" : "/sv"
}

/**
 * Wer zu einer Stufe Bescheid bekommt: jede Person nur einmal, mit dem Weg zu ihrer eigenen Freigabe-Seite.
 * Die Liste kommt aus den Einstellungen des Plattform-Admins (z. B. Stufe „Blatt erstellt“: nur er selbst).
 */
export function freigabeEmpfaenger(d: Daten, liste: MeldeEmpfaenger[]): { id: string; href: string }[] {
  const gewuenscht = new Set(liste)
  return d.personen
    .filter((p) => aktiv(p) && ((gewuenscht.has("plattform") && p.rollen.includes("plattform")) || (gewuenscht.has("sv") && p.rollen.includes("sv")) || (gewuenscht.has("schuladmin") && d.plattform.verwaltung.schuladmin && p.rollen.includes("schuladmin"))))
    .map((p) => ({ id: p.id, href: freigabeSeite(p) }))
}

export const empfaengerName: Record<MeldeEmpfaenger, string> = {
  plattform: "Plattform-Admin (du)",
  sv: "Schülervertretung",
  schuladmin: "Schuladmins",
}

// ---------------------------------------------------------------------------
// Team-Chat
// ---------------------------------------------------------------------------

/** Mitglieder des Team-Chats: der Plattform-Admin, die einzeln gewählten Personen und (wenn eingestellt) SV und Schuladmins */
export function teamMitglieder(d: Daten): Person[] {
  const chat = d.plattform.teamChat
  const einzeln = new Set(chat.mitglieder)
  return d.personen.filter(
    (p) => p.status !== "deaktiviert" && (p.rollen.includes("plattform") || einzeln.has(p.id) || (chat.ganzeSv && p.rollen.includes("sv")) || (chat.alleSchuladmins && p.rollen.includes("schuladmin")))
  )
}

export function istTeamMitglied(d: Daten, personId: string) {
  return d.plattform.teamChat.an && teamMitglieder(d).some((p) => p.id === personId)
}

// ---------------------------------------------------------------------------
// Microsoft Teams
// ---------------------------------------------------------------------------

/**
 * Link, der Teams öffnet und gleich den Chat mit dieser Person beginnt (am Handy die Teams-App, am Computer
 * die App oder Teams im Browser). Ohne Adresse öffnet sich nur Teams.
 */
export function teamsChatLink(email: string | undefined, text?: string) {
  if (!email) return "https://teams.microsoft.com/"
  const nachricht = text ? `&message=${encodeURIComponent(text)}` : ""
  return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}${nachricht}`
}

/** Ist das eine erfundene Adresse aus den Beispieldaten? Dann führt der Teams-Knopf zu niemandem. */
export const istBeispielAdresse = (email: string | undefined) => !!email && /\.example$/i.test(email)
