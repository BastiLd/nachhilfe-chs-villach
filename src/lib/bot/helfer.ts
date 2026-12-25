// Hilfe-Bot: kleine Helfer, mit denen die Antworten im Ordner wissen/ gebaut werden.
//
// Alles hier liest nur den Bestand (`k.d`) und was für die Rolle gilt. So sagt der Bot nie etwas, das in dieser
// Schule gerade nicht stimmt: Ist Buchen in der App aus, erklärt er den Weg über Teams; ist ein Menüpunkt
// ausgeblendet, verlinkt er ihn nicht.

import { klasseFuer, nameFuer, personVon, tutorenListe, type TutorEintrag } from "@/lib/abfragen"
import { datumOhneTag, plusTage, schulfrei, tageZwischen, wochentagLang, wochentagNr, type ISODatum } from "@/lib/dates"
import type { Wochentag } from "@/lib/modell"
import type { Ansicht } from "@/lib/nav"
import { blattStand, darfFreigeben, letzteAnmeldung } from "@/lib/tutor-anmeldung"
import type { Absicht, BotAntwort, BotKontext, BotLink, BotPerson, BotStand } from "@/lib/bot/typen"

// ---------------------------------------------------------------------------
// Rollen
// ---------------------------------------------------------------------------

export const SCHUELER: Ansicht[] = ["schueler", "tutor"]
export const PRUEFEND: Ansicht[] = ["sv", "schuladmin", "plattform"]
export const VERWALTUNG: Ansicht[] = ["schuladmin", "plattform"]

/** Lehrpersonen werden gesiezt, alle anderen geduzt */
export const siezt = (k: BotKontext) => k.ansicht === "lehrperson"

/** SV-Mitglieder und der Plattform-Admin sind selbst Schülerinnen und Schüler der Schule */
export const istSchueler = (k: BotKontext) => k.ansicht === "schueler" || k.ansicht === "tutor" || k.ansicht === "sv" || k.ansicht === "plattform"

/** Darf diese Person Anmeldungen freigeben, ablehnen und pausieren? (So, wie es der Plattform-Admin eingestellt hat.) */
export const prueft = (k: BotKontext) => PRUEFEND.includes(k.ansicht) && darfFreigeben(k.d, k.ich)

/** Darf diese Person Datenanfragen beantworten? */
export const beantwortetDatenanfragen = (k: BotKontext) => k.ansicht === "plattform" || k.ansicht === "schuladmin" || (k.ansicht === "sv" && k.d.plattform.verwaltung.datenanfragenSv)

/** Ist das Thema für diese Person gedacht? Ohne Angabe: für alle. */
export function fuerMich(a: Pick<Absicht, "fuer">, k: BotKontext) {
  if (!a.fuer) return true
  return a.fuer.some((r) => (r === "schueler" ? istSchueler(k) : r === "tutor" ? k.istTutor : r === k.ansicht))
}

// ---------------------------------------------------------------------------
// Anrede: {du-Form|Sie-Form}
// ---------------------------------------------------------------------------

const FORMEN = /\{([^{}|]*)\|([^{}|]*)\}/g

/** Setzt {du-Form|Sie-Form} um: Lehrpersonen bekommen die zweite Form, alle anderen die erste */
export function anrede(text: string, sie: boolean) {
  return text.replace(FORMEN, (_, du: string, s: string) => (sie ? s : du))
}

// ---------------------------------------------------------------------------
// Kontakt und Wege
// ---------------------------------------------------------------------------

export const kontakt = (k: BotKontext) => k.d.plattform.kontakt
export const vorname = (name: string) => name.split(" ")[0]

/** Bin ich selbst die Kontaktperson? Dann schickt der Bot niemanden zu ihr. */
export const binKontakt = (k: BotKontext) => k.ansicht === "plattform"

/** Knopf „In Teams schreiben“ zur Kontaktperson (nicht, wenn man sie selbst ist) */
export function teamsKontakt(k: BotKontext, nachricht = "Hallo, ich habe eine Frage zur Nachhilfe-Seite: "): BotAntwort["teams"] {
  if (binKontakt(k)) return undefined
  const c = kontakt(k)
  return { email: c.email, name: c.name, text: nachricht }
}

/** Antwort mit Kontakt-Knopf zur Kontaktperson (stellt der Plattform-Admin unter Regeln & Benachrichtigungen ein) */
export function mitKontakt(k: BotKontext, antwort: BotAntwort | string[], nachricht?: string): BotAntwort {
  const a = Array.isArray(antwort) ? { text: antwort } : antwort
  return { ...a, teams: teamsKontakt(k, nachricht) }
}

/** „Bastian Klaus (4AK)“ */
export const kontaktName = (k: BotKontext) => `${kontakt(k).name} (${kontakt(k).klasse})`

export const buchenAn = (k: BotKontext) => k.tab("/buchungen")
export const chatAn = (k: BotKontext) => k.tab(k.ansicht === "lehrperson" ? "/lehrer/nachrichten" : k.ansicht === "schuladmin" ? "/admin/nachrichten" : "/nachrichten")

/** Übersicht der Tutorinnen und Tutoren für diese Rolle (Lehrpersonen haben eine eigene, Schuladmins keine) */
export function tutorenLink(k: BotKontext, fach?: string, text?: string): BotLink[] {
  const basis = k.ansicht === "lehrperson" ? "/lehrer/tutoren" : k.ansicht === "schuladmin" ? null : "/tutoren"
  if (!basis) return []
  return [{ href: fach ? `${basis}?fach=${encodeURIComponent(fach)}` : basis, text: text ?? (fach ? `Tutoren für ${fach}` : "Zu den Tutoren") }]
}

/** Seite, auf der diese Rolle Anmeldungen freigibt */
export const freigabenSeite = (k: BotKontext) => (k.ansicht === "plattform" ? "/plattform/freigaben" : k.ansicht === "schuladmin" ? "/admin/bewerbungen" : "/sv")

/** Wer an dieser Schule freigibt, als Text: „die **Schülervertretung**“ */
export function werGibtFrei(k: BotKontext) {
  const f = k.d.plattform.freigabeDurch
  const wer = [f.sv ? "die **Schülervertretung**" : null, f.schuladmin && k.d.plattform.verwaltung.schuladmin ? "die **Schuladmins**" : null].filter(Boolean)
  return wer.length ? wer.join(" und ") : `**${kontakt(k).name}**`
}

/** Satz zu „Wie macht man einen Termin aus?“ je nach Einstellung der Schule */
export function terminWeg(k: BotKontext) {
  return buchenAn(k)
    ? "Auf jeder Tutor-Karte gibt es den Knopf **„Termin buchen“**: Fach, Tag und Uhrzeit wählen, die Person bestätigt dann."
    : "Den Termin macht man sich **selbst über Teams** aus: Auf jeder Tutor-Karte gibt es den Knopf **„In Teams schreiben“**, der öffnet gleich den Chat mit der richtigen Person."
}

/** Wer das Blatt unterschreibt: die Lehrperson im Fach oder der Klassenvorstand */
export const nachKlassenvorstand = (k: BotKontext) => k.d.plattform.unterschrift.durch === "klassenvorstand"
export const unterschreibtWer = (k: BotKontext) => (nachKlassenvorstand(k) ? "{dein Klassenvorstand|der Klassenvorstand}" : "{deine Lehrperson im Fach|die Lehrperson im Fach}")

// ---------------------------------------------------------------------------
// Zahlen und Listen
// ---------------------------------------------------------------------------

export function zahlText(n: number, eins: string, mehr: string) {
  return n === 0 ? `keine ${mehr}` : n === 1 ? `eine ${eins}` : `${n} ${mehr}`
}

/** „A, B und C“ */
export function aufzaehlung(teile: string[], und = "und") {
  if (teile.length <= 1) return teile.join("")
  return `${teile.slice(0, -1).join(", ")} ${und} ${teile.at(-1)}`
}

const TAG_NAME: Record<Wochentag, string> = { Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag" }
export const tagName = (t: Wochentag) => TAG_NAME[t]

// ---------------------------------------------------------------------------
// Tutorinnen und Tutoren
// ---------------------------------------------------------------------------

/** Alle aus der Übersicht außer einem selbst */
export const andereTutoren = (k: BotKontext) => tutorenListe(k.d).filter((t) => t.person.id !== k.ich)

export type TutorFilter = { fach?: string; tag?: Wochentag; sprache?: string; ort?: "online" | "vor-ort" }

export function tutorenMit(k: BotKontext, f: TutorFilter) {
  return andereTutoren(k).filter(
    (t) =>
      (!f.fach || t.profil.faecher.includes(f.fach)) &&
      (!f.tag || t.profil.freieZeiten.some((z) => z.tag === f.tag)) &&
      (!f.sprache || t.profil.sprachen.includes(f.sprache)) &&
      (!f.ort || (f.ort === "online" ? t.profil.online && k.d.einstellungen.module.online : t.profil.vorOrt))
  )
}

/** Eine Person als Karte für die Antwort: Name und Klasse so, wie man sie auch in der Übersicht sieht */
export function alsKarte(k: BotKontext, t: TutorEintrag, f: TutorFilter = {}): BotPerson {
  const zeiten = t.profil.freieZeiten.filter((z) => !f.tag || z.tag === f.tag).map((z) => `${z.tag} ${z.von}–${z.bis}`)
  const sucht = istSchueler(k)
  return {
    id: t.person.id,
    name: nameFuer(k.d, t.person.id, k.ich),
    vorname: t.person.vorname,
    klasse: klasseFuer(k.d, t.person.id, k.ich),
    faecher: t.profil.faecher,
    zeiten,
    email: sucht ? t.person.email : undefined,
    teamsText: `Hallo ${t.person.vorname}, ich habe dich auf der Nachhilfe-Seite gefunden. Hast du Zeit für Nachhilfe${f.fach ? ` in ${f.fach}` : ""}?`,
    buchen: sucht && buchenAn(k) ? `/tutoren?${f.fach ? `fach=${encodeURIComponent(f.fach)}&` : ""}buchen=${encodeURIComponent(t.person.id)}` : undefined,
  }
}

/** Höchstens so viele Karten zeigt eine Antwort; der Rest steht hinter dem Link zur Übersicht */
export const KARTEN = 3

/** Die Besten zuerst: wer an mehr Tagen Zeit hat, steht vorn (bei Gleichstand nach Vorname, damit es jedes Mal gleich ist) */
export function karten(k: BotKontext, liste: TutorEintrag[], f: TutorFilter = {}) {
  return [...liste]
    .sort((a, b) => b.profil.freieZeiten.length - a.profil.freieZeiten.length || a.person.vorname.localeCompare(b.person.vorname, "de"))
    .slice(0, KARTEN)
    .map((t) => alsKarte(k, t, f))
}

// ---------------------------------------------------------------------------
// Die eigene Tutor-Anmeldung
// ---------------------------------------------------------------------------

export const STAND_SCHRITTE = ["Angaben", "Blatt unterschreiben", "Senden", "Freigabe"]

/** Wo die eigene Anmeldung gerade steht (für die Leiste in der Antwort), oder undefined ohne Anmeldung */
export function meinStand(k: BotKontext): { stand: BotStand; anmeldung: NonNullable<ReturnType<typeof letzteAnmeldung>>; fehlt: number } | undefined {
  const b = letzteAnmeldung(k.d, k.ich)
  if (!b) return undefined
  const fehlt = b.blaetter.filter((x) => blattStand(x) === "offen" || blattStand(x) === "abgelehnt").length
  const aktuell = b.status === "blatt" ? (fehlt ? 1 : 2) : b.status === "freigegeben" ? 4 : 3
  return { anmeldung: b, fehlt, stand: { schritte: STAND_SCHRITTE, aktuell, haengt: b.status === "rueckfrage" || b.status === "abgelehnt" } }
}

/** Hat die Person eine angefangene, noch nicht gespeicherte Anmeldung (Entwurf)? */
export const hatEntwurf = (k: BotKontext) => !!k.d.entwuerfe[k.ich] && !letzteAnmeldung(k.d, k.ich)

/** Schulstufe der Person selbst aus ihrer Klasse („3AK“ → 3) */
export function meineStufe(k: BotKontext): number | undefined {
  const treffer = personVon(k.d, k.ich)?.klasse?.trim().match(/^(\d)/)
  return treffer ? Number(treffer[1]) : undefined
}

// ---------------------------------------------------------------------------
// Ferien
// ---------------------------------------------------------------------------

/** Die nächste schulfreie Zeit ab heute: Name, erster und letzter Tag. Heute selbst zählt mit. */
export function naechsteFerien(heute: ISODatum): { name: string; von: ISODatum; bis: ISODatum; tageBis: number } | undefined {
  for (let n = 0; n < 220; n++) {
    const tag = plusTage(heute, n)
    const name = schulfrei(tag)
    if (!name) continue
    // Einzelne Feiertage überspringen, wenn bald richtige Ferien kommen? Nein: Auch ein freier Tag ist eine gute Nachricht.
    let bis = tag
    while (schulfrei(plusTage(bis, 1)) === name) bis = plusTage(bis, 1)
    // Wochenenden vor und nach den Ferien gehören gefühlt dazu
    while (wochentagNr(plusTage(bis, 1)) >= 6) bis = plusTage(bis, 1)
    return { name, von: tag, bis, tageBis: tageZwischen(heute, tag) }
  }
  return undefined
}

export const datumSatz = (iso: ISODatum) => `${wochentagLang(iso)}, ${datumOhneTag(iso)}`
