"use client"

// Aktionen: alles, was im Prototyp etwas verändert. Jede Aktion schreibt in den Speicher und legt die
// passenden Benachrichtigungen an, damit die Gegenseite (in einer anderen „Ansicht als …“) sie sieht.
// Aktionen werden nur aus Klick- und Absende-Handlern aufgerufen, nie beim Zeichnen.

import { darfHandeln, dauer, kursSichtbarAb, nameFuer, neuigkeitEmpfaenger, personVon, vollerName } from "@/lib/abfragen"
import { einstellungenStandard, personId as idAusName } from "@/lib/beispiel"
import { isoTag, jetztZeit, stundenText, tageZwischen, datumKurz, datumZahlen, type ISODatum, type Uhrzeit } from "@/lib/dates"
import { euro, lizenzErgebnis, lizenzWechselPlanen, summeCent, type LizenzErgebnis } from "@/lib/finanzen-daten"
import { kursTabs } from "@/lib/funktionen"
import { alleTabs, tabSchule } from "@/lib/nav"
import { alleHochgeladen, blaetterAus, darfFreigeben, darfInAppUnterschreiben, darfTutorWerden, freigabeEmpfaenger, istTeamMitglied, passtZuLehrperson, teamMitglieder } from "@/lib/tutor-anmeldung"
import {
  DATENSCHUTZ_VERSION,
  type Neuigkeit,
  type Einwilligung,
  datenAnfrageArten,
  identitaetsPruefungen,
  SCHULE_ID,
  TESTPERSONEN,
  type AbsageGrund,
  type Benachrichtigung,
  type BenachrichtigungArt,
  type Bewerbung,
  type Daten,
  type DatenAnfrageArt,
  type FreieZeit,
  type IdentitaetsPruefung,
  type Kurs,
  type LizenzStufe,
  type MeldeEmpfaenger,
  type Nachricht,
  type Ort,
  type Person,
  type PlattformEinstellungen,
  type Privatsphaere,
  type Rolle,
  type SchulEinstellungen,
  type Schule,
  type TabBereich,
  type Termin,
  type TutorEntwurf,
  type TutorProfil,
} from "@/lib/modell"
import { aendere, baueDaten, entferne, fuegeHinzu, gespeichert, lizenzStufen, schreibe, type Gespeichert } from "@/lib/prototype-store"

let zaehler = 0
/** Neue Kennung (nur in Aktionen) */
function neueId(art: string) {
  zaehler += 1
  return `${art}-${Date.now().toString(36)}-${zaehler}`
}

/** Aktueller Bestand, wie ihn die Screens sehen */
function bestand() {
  return baueDaten(gespeichert(), isoTag(new Date()))
}

/**
 * Zeitstempel für jetzt, aber nie vor dem neuesten Eintrag daneben. Die Beispieldaten von „heute“ tragen
 * feste Uhrzeiten (z. B. 08:03): Wer früher am Tag etwas tut, soll trotzdem NACH ihnen einsortiert werden.
 */
function stempelNach(letzte: string) {
  const jetzt = jetztZeit()
  return letzte > jetzt ? letzte : jetzt
}

const neueste = (zeiten: string[]) => zeiten.reduce((max, z) => (z > max ? z : max), "")

export function melde(g: Gespeichert, an: string, art: BenachrichtigungArt, text: string, href: string): Gespeichert {
  const zeit = stempelNach(neueste(bestand().benachrichtigungen.filter((b) => b.an === an).map((b) => b.zeit)))
  const b: Benachrichtigung = { id: neueId("be"), an, art, text, href, zeit, gelesen: false }
  return fuegeHinzu(g, "benachrichtigungen", b)
}

/** Eintrag ins Protokoll der Verwaltung. `betrifft`: Personen, um die es geht (sie sehen den Eintrag in ihrer Auskunft). */
export function protokolliere(g: Gespeichert, wer: string, was: string, betrifft?: string[]): Gespeichert {
  return fuegeHinzu(g, "protokoll", { id: neueId("p"), wer, was, zeit: jetztZeit(), ...(betrifft?.length ? { betrifft } : {}) })
}

/**
 * Die Verwaltung benachrichtigen: die Schuladmins, solange die Schule welche hat. Hat der Plattform-Admin die
 * Schuladmins für die Schule ausgeschaltet, übernimmt er selbst (und bei Datenanfragen die SV, wenn sie das darf).
 */
function meldeVerwaltung(g: Gespeichert, art: BenachrichtigungArt, text: string, href: string): Gespeichert {
  const d = bestand()
  const v = d.plattform.verwaltung
  const aktiv = d.personen.filter((p) => p.status === "aktiv")
  const admins = v.schuladmin ? aktiv.filter((p) => p.rollen.includes("schuladmin")) : []
  let neu = admins.reduce((acc, a) => melde(acc, a.id, art, text, href), g)
  const daten = href.startsWith("/admin/datenanfragen")
  if (!admins.length) {
    for (const p of aktiv.filter((x) => x.rollen.includes("plattform"))) neu = melde(neu, p.id, art, text, daten ? "/plattform/datenanfragen" : "/plattform/personen")
  }
  if (daten && v.datenanfragenSv) {
    for (const p of aktiv.filter((x) => x.rollen.includes("sv") && !x.rollen.includes("plattform"))) neu = melde(neu, p.id, art, text, "/sv/datenanfragen")
  }
  return neu
}

// ---------------------------------------------------------------------------
// Allgemeines
// ---------------------------------------------------------------------------

/**
 * „Wer bist du?“ in der Begrüßung: Solange es keine Anmeldung mit dem Schulkonto gibt, trägt man hier Name und
 * Klasse selbst ein. Sie ersetzen Name und Klasse der Testperson (überall in der App, auch auf dem Tutor-Blatt).
 */
export function selbstAngeben(personId: string, e: { vorname: string; nachname: string; klasse?: string }) {
  const vorname = e.vorname.trim().replace(/\s+/g, " ")
  const nachname = e.nachname.trim().replace(/\s+/g, " ")
  if (!vorname || !nachname || !personVon(bestand(), personId)) return false
  schreibe((g) => ({
    ...aendere(g, "personen", personId, { vorname, nachname, ...(e.klasse ? { klasse: e.klasse } : {}) }),
    angegeben: [...new Set([...(g.angegeben ?? []), personId])],
  }))
  return true
}

export function begruessungGesehen() {
  schreibe((g) => ({ ...g, begruesst: true }))
}

export function benachrichtigungGelesen(id: string) {
  schreibe((g) => aendere(g, "benachrichtigungen", id, { gelesen: true }))
}

export function alleBenachrichtigungenGelesen(personId: string) {
  const offene = bestand().benachrichtigungen.filter((b) => b.an === personId && !b.gelesen)
  schreibe((g) => offene.reduce((acc, b) => aendere(acc, "benachrichtigungen", b.id, { gelesen: true }), g))
}

// ---------------------------------------------------------------------------
// Termine
// ---------------------------------------------------------------------------

export type Anfrage = { schuelerId: string; tutorId: string; fach: string; datum: ISODatum; von: Uhrzeit; bis: Uhrzeit; ort: Ort; thema?: string }

export function terminAnfragen(a: Anfrage) {
  const d = bestand()
  // Unter 14 ohne Zustimmung der Eltern oder gesperrtes Konto: keine Buchung, weder bei der Schülerin noch beim Tutor
  if (!darfHandeln(d, a.schuelerId) || !darfHandeln(d, a.tutorId)) return null
  const termin: Termin = {
    id: neueId("t"),
    ...a,
    thema: a.thema?.trim() || undefined,
    status: "angefragt",
    angefragtAm: jetztZeit(),
    rueckmeldungSchueler: "offen",
    rueckmeldungTutor: "offen",
  }
  schreibe((g) => melde(fuegeHinzu(g, "termine", termin), a.tutorId, "anfrage", `${nameFuer(d, a.schuelerId, a.tutorId)} möchte mit dir ${a.fach} üben.`, "/sessions"))
  return termin.id
}

export function terminBestaetigen(id: string, raum?: string) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  // Unter 14 ohne Zustimmung der Eltern oder gesperrtes Konto: auch als Tutorin oder Tutor keine neuen Termine
  if (!t || !darfHandeln(d, t.tutorId)) return
  schreibe((g) =>
    melde(
      aendere(g, "termine", id, { status: "bestaetigt", raum: raum?.trim() || t.raum, gegenvorschlag: undefined }),
      t.schuelerId,
      "bestaetigt",
      `${nameFuer(d, t.tutorId, t.schuelerId)} hat deinen Termin am ${datumKurz(t.datum)} bestätigt.`,
      "/buchungen"
    )
  )
}

export function terminAblehnen(id: string) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  if (!t) return
  schreibe((g) =>
    melde(aendere(g, "termine", id, { status: "abgelehnt" }), t.schuelerId, "abgelehnt", `${nameFuer(d, t.tutorId, t.schuelerId)} kann am ${datumKurz(t.datum)} leider nicht.`, "/buchungen")
  )
}

/** Tutor schlägt eine andere Zeit vor */
export function gegenvorschlagMachen(id: string, vorschlag: { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit }) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  if (!t || !darfHandeln(d, t.tutorId)) return
  schreibe((g) =>
    melde(
      aendere(g, "termine", id, { status: "gegenvorschlag", gegenvorschlag: vorschlag }),
      t.schuelerId,
      "gegenvorschlag",
      `${nameFuer(d, t.tutorId, t.schuelerId)} schlägt eine andere Zeit vor: ${datumKurz(vorschlag.datum)}, ${vorschlag.von}–${vorschlag.bis}.`,
      "/buchungen"
    )
  )
}

export function gegenvorschlagBeantworten(id: string, annehmen: boolean) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  if (!t?.gegenvorschlag) return
  // Annehmen ist eine Buchung: unter 14 erst mit Zustimmung der Eltern (Ablehnen geht immer)
  if (annehmen && !darfHandeln(d, t.schuelerId)) return
  const v = t.gegenvorschlag
  schreibe((g) =>
    melde(
      aendere(g, "termine", id, annehmen ? { status: "bestaetigt", datum: v.datum, von: v.von, bis: v.bis, gegenvorschlag: undefined } : { status: "abgelehnt", gegenvorschlag: undefined }),
      t.tutorId,
      annehmen ? "bestaetigt" : "abgelehnt",
      annehmen ? `${nameFuer(d, t.schuelerId, t.tutorId)} hat deinen Vorschlag angenommen: ${datumKurz(v.datum)}, ${v.von}–${v.bis}.` : `${nameFuer(d, t.schuelerId, t.tutorId)} kann zu deinem Vorschlag leider nicht.`,
      "/sessions"
    )
  )
}

/**
 * Liegt der Termin näher als die Absagefrist der Schule? Liest die Uhr: nur in Klick-Handlern aufrufen,
 * nie beim Zeichnen.
 */
export function istKurzfristig(datum: ISODatum, von: Uhrzeit, fristStunden: number) {
  const jetzt = jetztZeit()
  const minuten = (zeit: string) => Number(zeit.slice(0, 2)) * 60 + Number(zeit.slice(3, 5))
  const stunden = tageZwischen(jetzt.slice(0, 10), datum) * 24 + (minuten(von) - minuten(jetzt.slice(11, 16))) / 60
  return stunden < fristStunden
}

/**
 * Termin absagen oder eine noch offene Anfrage zurückziehen. „Kurzfristig“ wird nur bei bestätigten
 * Terminen vermerkt: Eine Anfrage zurückzuziehen ist nie ein Verstoß gegen die Absagefrist.
 */
export function terminAbsagen(id: string, von: "schueler" | "tutor", grund: AbsageGrund) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  if (!t) return
  const andere = von === "schueler" ? t.tutorId : t.schuelerId
  const ich = von === "schueler" ? t.schuelerId : t.tutorId
  const bestaetigt = t.status === "bestaetigt"
  const name = nameFuer(d, ich, andere)
  // Bei einem offenen Gegenvorschlag zählt der vorgeschlagene Tag
  const tag = datumKurz(t.gegenvorschlag?.datum ?? t.datum)
  const text = bestaetigt
    ? `${name} hat euren Termin am ${tag} abgesagt.`
    : von === "tutor"
      ? `${name} kann deine Anfrage für ${tag} leider nicht annehmen.`
      : `${name} hat die Anfrage für ${tag} zurückgezogen.`
  schreibe((g) =>
    melde(
      aendere(g, "termine", id, {
        status: "storniert",
        gegenvorschlag: undefined,
        absage: { von, grund, am: jetztZeit(), kurzfristig: bestaetigt && istKurzfristig(t.datum, t.von, d.einstellungen.regeln.absageFristStunden) },
      }),
      andere,
      "storniert",
      text,
      von === "schueler" ? "/sessions" : "/buchungen"
    )
  )
}

/** Raum eines Termins eintragen oder ändern. Die Schülerin oder der Schüler bekommt Bescheid. */
export function terminRaumSetzen(id: string, raum: string) {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  const ort = raum.trim()
  if (!t || !ort || ort === t.raum || !darfHandeln(d, t.tutorId)) return false
  const text = t.raum
    ? `${nameFuer(d, t.tutorId, t.schuelerId)} hat den Raum für euren Termin am ${datumKurz(t.datum)} geändert: ${ort} (vorher ${t.raum}).`
    : `${nameFuer(d, t.tutorId, t.schuelerId)} hat den Raum für euren Termin am ${datumKurz(t.datum)} eingetragen: ${ort}.`
  schreibe((g) => melde(aendere(g, "termine", id, { raum: ort }), t.schuelerId, "bestaetigt", text, "/buchungen"))
  return true
}

/**
 * Session-Raum verlassen: Gemerkt werden nur die Minuten im Raum, sonst nichts (kein Bild, kein Ton, kein Chat).
 * Die Verwaltung sieht sie ausschließlich in einem offenen Klärungsfall.
 */
export function raumZeitMerken(id: string, rolle: "schueler" | "tutor", minuten: number) {
  const t = bestand().termine.find((x) => x.id === id)
  if (!t || minuten <= 0) return
  const bisher = t.raumMinuten ?? { schueler: 0, tutor: 0 }
  schreibe((g) => aendere(g, "termine", id, { raumMinuten: { ...bisher, [rolle]: bisher[rolle] + Math.round(minuten) } }))
}

/** „Hat es stattgefunden?“ Beide Seiten melden; bei Widerspruch entscheidet die Verwaltung. */
export function rueckmeldungGeben(id: string, rolle: "schueler" | "tutor", wert: "ja" | "nein") {
  const d = bestand()
  const t = d.termine.find((x) => x.id === id)
  if (!t) return
  const schueler = rolle === "schueler" ? wert : t.rueckmeldungSchueler
  const tutor = rolle === "tutor" ? wert : t.rueckmeldungTutor
  schreibe((g) => {
    let neu = aendere(g, "termine", id, rolle === "schueler" ? { rueckmeldungSchueler: wert } : { rueckmeldungTutor: wert })
    if (schueler === "offen" || tutor === "offen") return neu
    if (schueler === "ja" && tutor === "ja") {
      neu = aendere(neu, "termine", id, { status: "abgeschlossen" })
      return melde(neu, t.tutorId, "abgeschlossen", `Termin mit ${nameFuer(d, t.schuelerId, t.tutorId)} abgeschlossen, ${stundenText(dauer(t))} Stunden gutgeschrieben.`, "/zertifikat")
    }
    if (schueler === "nein" && tutor === "nein") return aendere(neu, "termine", id, { status: "ausgefallen" })
    // Widerspruch: Die Verwaltung klärt
    if (d.faelle.some((f) => f.terminId === id)) return neu
    neu = fuegeHinzu(neu, "faelle", { id: neueId("f"), terminId: id, status: "offen" })
    return meldeVerwaltung(neu, "klaerung", `Widersprüchliche Rückmeldung zu einem ${t.fach}-Termin.`, "/admin/nicht-erschienen")
  })
}

export function fallKlaeren(fallId: string, entscheidung: "stattgefunden" | "ausgefallen", adminId: string) {
  const d = bestand()
  const fall = d.faelle.find((f) => f.id === fallId)
  const t = fall && d.termine.find((x) => x.id === fall.terminId)
  if (!fall || !t) return
  const text = entscheidung === "stattgefunden" ? "gilt als stattgefunden, die Stunde zählt." : "gilt als nicht stattgefunden."
  schreibe((g) => {
    let neu = aendere(g, "faelle", fallId, { status: "geklaert", entscheidung, entschiedenAm: jetztZeit() })
    neu = aendere(neu, "termine", t.id, { status: entscheidung === "stattgefunden" ? "abgeschlossen" : "ausgefallen" })
    neu = melde(neu, t.tutorId, "klaerung", `Die Verwaltung hat entschieden: Euer ${t.fach}-Termin am ${datumKurz(t.datum)} ${text}`, "/sessions")
    neu = melde(neu, t.schuelerId, "klaerung", `Die Verwaltung hat entschieden: Euer ${t.fach}-Termin am ${datumKurz(t.datum)} ${text}`, "/buchungen")
    return protokolliere(neu, adminId, `Klärungsfall ${t.fach} am ${datumKurz(t.datum)} entschieden: ${entscheidung === "stattgefunden" ? "stattgefunden" : "nicht stattgefunden"}`, [t.tutorId, t.schuelerId])
  })
}

/** Beide Seiten um eine kurze Schilderung bitten */
export function fallRueckfrage(fallId: string, adminId: string) {
  const d = bestand()
  const fall = d.faelle.find((f) => f.id === fallId)
  const t = fall && d.termine.find((x) => x.id === fall.terminId)
  if (!fall || !t) return
  const text = `Zu eurem ${t.fach}-Termin am ${datumKurz(t.datum)} gibt es zwei verschiedene Rückmeldungen. Schreib mir bitte kurz, wie es aus deiner Sicht war.`
  nachrichtSenden(unterhaltungMit(adminId, t.tutorId), adminId, text)
  nachrichtSenden(unterhaltungMit(adminId, t.schuelerId), adminId, text)
  schreibe((g) => aendere(g, "faelle", fallId, { rueckfrageAm: jetztZeit() }))
}

// ---------------------------------------------------------------------------
// Nachrichten
// ---------------------------------------------------------------------------

/**
 * Unterhaltung zwischen zwei Personen finden oder anlegen. `a` ist, wer sie beginnt: Bis die erste Nachricht
 * geschrieben ist, steht die leere Unterhaltung nur bei dieser Person in der Liste (siehe unterhaltungenVon).
 */
export function unterhaltungMit(a: string, b: string) {
  const d = bestand()
  const vorhanden = d.unterhaltungen.find((u) => u.teilnehmer.includes(a) && u.teilnehmer.includes(b))
  if (vorhanden) {
    // Beginnt die andere Seite einen noch leeren Chat auch, gehört er jetzt beiden: Er steht dann bei beiden in der Liste
    const leer = !d.nachrichten.some((n) => n.unterhaltungId === vorhanden.id)
    if (leer && vorhanden.begonnenVon && vorhanden.begonnenVon !== a) schreibe((g) => aendere(g, "unterhaltungen", vorhanden.id, { begonnenVon: undefined }))
    return vorhanden.id
  }
  const id = `u-${[a, b].sort().join("-")}`
  schreibe((g) => fuegeHinzu(g, "unterhaltungen", { id, teilnehmer: [a, b], gelesenBis: {}, begonnenVon: a }))
  return id
}

const nachrichtenPfad = (personId: string) => (personId === TESTPERSONEN.lehrperson ? "/lehrer/nachrichten" : personId === TESTPERSONEN.schuladmin ? "/admin/nachrichten" : "/nachrichten")

export function nachrichtSenden(unterhaltungId: string, von: string, text: string, extra: Pick<Nachricht, "vorschlag" | "datei"> = {}) {
  const d = bestand()
  const u = d.unterhaltungen.find((x) => x.id === unterhaltungId)
  const inhalt = text.trim()
  if (!u || (!inhalt && !extra.vorschlag && !extra.datei) || u.blockiertVon || !darfHandeln(d, von)) return
  const an = u.teilnehmer.find((t) => t !== von) ?? von
  const zeit = stempelNach(neueste(d.nachrichten.filter((x) => x.unterhaltungId === unterhaltungId).map((x) => x.zeit)))
  const n: Nachricht = { id: neueId("n"), unterhaltungId, von, zeit, text: inhalt, ...extra }
  schreibe((g) => {
    let neu = fuegeHinzu(g, "nachrichten", n)
    neu = aendere(neu, "unterhaltungen", unterhaltungId, { gelesenBis: { ...u.gelesenBis, [von]: zeit } })
    // Nur eine ungelesene Chat-Benachrichtigung je Absender
    const schonDa = d.benachrichtigungen.some((b) => b.an === an && b.art === "nachricht" && !b.gelesen && b.href.endsWith(`mit=${von}`))
    return schonDa ? neu : melde(neu, an, "nachricht", `${nameFuer(d, von, an)} hat dir geschrieben.`, `${nachrichtenPfad(an)}?mit=${von}`)
  })
}

export function unterhaltungGelesen(unterhaltungId: string, personId: string) {
  const d = bestand()
  const u = d.unterhaltungen.find((x) => x.id === unterhaltungId)
  if (!u) return
  const letzte = d.nachrichten.filter((n) => n.unterhaltungId === unterhaltungId).reduce((max, n) => (n.zeit > max ? n.zeit : max), "")
  if (!letzte || (u.gelesenBis[personId] ?? "") >= letzte) return
  const partner = u.teilnehmer.find((t) => t !== personId)
  schreibe((g) => {
    let neu = aendere(g, "unterhaltungen", unterhaltungId, { gelesenBis: { ...u.gelesenBis, [personId]: letzte } })
    for (const b of d.benachrichtigungen) {
      if (b.an === personId && b.art === "nachricht" && !b.gelesen && b.href.endsWith(`mit=${partner}`)) neu = aendere(neu, "benachrichtigungen", b.id, { gelesen: true })
    }
    return neu
  })
}

/** Terminvorschlag aus dem Chat annehmen (legt einen bestätigten Termin an) oder ablehnen */
export function vorschlagBeantworten(nachrichtId: string, personId: string, annehmen: boolean) {
  const d = bestand()
  const n = d.nachrichten.find((x) => x.id === nachrichtId)
  if (!n?.vorschlag || n.vorschlag.status !== "offen") return
  // Annehmen ergibt einen Termin: unter 14 erst mit Zustimmung der Eltern (gilt für beide Seiten)
  if (annehmen && (!darfHandeln(d, personId) || !darfHandeln(d, n.von))) return
  const v = n.vorschlag
  schreibe((g) => {
    let neu = aendere(g, "nachrichten", nachrichtId, { vorschlag: { ...v, status: annehmen ? "angenommen" : "abgelehnt" } })
    if (!annehmen) return neu
    // Wer von beiden Tutor ist: steht im Vorschlag. Fehlt die Angabe: die Person mit Tutor-Profil für das
    // Fach, sonst wer vorgeschlagen hat.
    const vonIstTutor = v.tutorId ? v.tutorId === n.von : d.profile.some((p) => p.personId === n.von && p.faecher.includes(v.fach))
    const tutorId = vonIstTutor ? n.von : personId
    const schuelerId = vonIstTutor ? personId : n.von
    const termin: Termin = {
      id: neueId("t"),
      schuelerId,
      tutorId,
      fach: v.fach,
      datum: v.datum,
      von: v.von,
      bis: v.bis,
      ort: v.ort,
      status: "bestaetigt",
      angefragtAm: jetztZeit(),
      rueckmeldungSchueler: "offen",
      rueckmeldungTutor: "offen",
    }
    neu = fuegeHinzu(neu, "termine", termin)
    return melde(neu, n.von, "bestaetigt", `${nameFuer(d, personId, n.von)} hat deinen Terminvorschlag angenommen.`, vonIstTutor ? "/sessions" : "/buchungen")
  })
}

export function nachrichtMelden(nachrichtId: string, von: string, grund: string) {
  const d = bestand()
  const n = d.nachrichten.find((x) => x.id === nachrichtId)
  if (!n) return
  schreibe((g) =>
    meldeVerwaltung(
      fuegeHinzu(g, "meldungen", { id: neueId("m"), nachrichtId, unterhaltungId: n.unterhaltungId, von, grund, am: jetztZeit(), status: "offen" }),
      "klaerung",
      "Eine Nachricht wurde gemeldet.",
      "/admin/nachrichten"
    )
  )
}

export function meldungErledigen(id: string, adminId: string) {
  const d = bestand()
  const m = d.meldungen.find((x) => x.id === id)
  const verfasser = m && d.nachrichten.find((n) => n.id === m.nachrichtId)?.von
  schreibe((g) => protokolliere(aendere(g, "meldungen", id, { status: "erledigt" }), adminId, "Gemeldete Nachricht geprüft und erledigt", verfasser ? [verfasser] : undefined))
}

export function blockieren(unterhaltungId: string, personId: string, an: boolean) {
  schreibe((g) => aendere(g, "unterhaltungen", unterhaltungId, { blockiertVon: an ? personId : undefined }))
}

// ---------------------------------------------------------------------------
// Förderkurse
// ---------------------------------------------------------------------------

/** Anmelden; ist der Kurs voll, kommt man auf die Warteliste. Gibt den neuen Status zurück. */
export function kursAnmelden(kursId: string, schuelerId: string) {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === kursId)
  if (!kurs || !darfHandeln(d, schuelerId) || d.anmeldungen.some((a) => a.kursId === kursId && a.schuelerId === schuelerId)) return null
  const belegt = d.anmeldungen.filter((a) => a.kursId === kursId && a.status === "angemeldet").length
  const status = belegt >= kurs.plaetze ? "warteliste" : "angemeldet"
  schreibe((g) =>
    melde(
      fuegeHinzu(g, "anmeldungen", { id: neueId("a"), kursId, schuelerId, status, am: jetztZeit() }),
      kurs.lehrpersonId,
      "kurs",
      `${nameFuer(d, schuelerId, kurs.lehrpersonId)} hat sich für „${kurs.titel}“ ${status === "angemeldet" ? "angemeldet" : "auf die Warteliste gesetzt"}.`,
      "/lehrer/kurse"
    )
  )
  return status
}

/** Abmelden; die erste Person der Warteliste rückt nach (nicht bei einem abgesagten Kurs) */
export function kursAbmelden(kursId: string, schuelerId: string) {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === kursId)
  const eigene = d.anmeldungen.find((a) => a.kursId === kursId && a.schuelerId === schuelerId)
  if (!kurs || !eigene) return
  // Nachrücken wie bei kursNachruecken: wer zuerst auf der Liste steht, aber nur mit Zustimmung der Eltern
  const nachruecker =
    kurs.status === "aktiv" && eigene.status === "angemeldet"
      ? d.anmeldungen.filter((a) => a.kursId === kursId && a.status === "warteliste" && darfHandeln(d, a.schuelerId)).sort((a, b) => a.am.localeCompare(b.am))[0]
      : undefined
  schreibe((g) => {
    let neu = entferne(g, "anmeldungen", eigene.id)
    if (nachruecker) {
      neu = aendere(neu, "anmeldungen", nachruecker.id, { status: "angemeldet" })
      neu = melde(neu, nachruecker.schuelerId, "kurs", `Ein Platz ist frei geworden: Du bist jetzt bei „${kurs.titel}“ dabei.`, "/kurse")
    }
    // Die Lehrperson erfährt Abmeldungen genauso wie Anmeldungen (bei einem abgesagten Kurs nicht mehr nötig)
    if (kurs.status === "aktiv") {
      const text = eigene.status === "angemeldet" ? "hat sich abgemeldet" : "hat die Warteliste verlassen"
      neu = melde(neu, kurs.lehrpersonId, "kurs", `${nameFuer(d, schuelerId, kurs.lehrpersonId)} ${text}: „${kurs.titel}“${nachruecker ? `. ${nameFuer(d, nachruecker.schuelerId, kurs.lehrpersonId)} ist nachgerückt` : ""}.`, "/lehrer/kurse")
    }
    return neu
  })
}

/**
 * Freie Plätze an die Warteliste geben, in der Reihenfolge der Anmeldung (z. B. nachdem die Lehrperson
 * die Zahl der Plätze erhöht hat). Gibt zurück, wer nachgerückt ist.
 */
export function kursNachruecken(kursId: string, ausgeloestVon?: string): string[] {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === kursId)
  if (!kurs || kurs.status !== "aktiv") return []
  const liste = d.anmeldungen.filter((a) => a.kursId === kursId)
  const frei = kurs.plaetze - liste.filter((a) => a.status === "angemeldet").length
  // Wem noch die Zustimmung der Eltern fehlt, behält den Platz auf der Warteliste und wird übersprungen
  const dran = liste
    .filter((a) => a.status === "warteliste" && darfHandeln(d, a.schuelerId))
    .sort((a, b) => a.am.localeCompare(b.am))
    .slice(0, Math.max(frei, 0))
  if (!dran.length) return []
  // Wer selbst auf „Platz nehmen“ gedrückt hat, braucht keine Benachrichtigung darüber; die Lehrperson schon
  schreibe((g) => {
    let neu = dran.reduce((acc, a) => {
      const mitPlatz = aendere(acc, "anmeldungen", a.id, { status: "angemeldet" })
      return a.schuelerId === ausgeloestVon ? mitPlatz : melde(mitPlatz, a.schuelerId, "kurs", `Ein Platz ist frei geworden: Du bist jetzt bei „${kurs.titel}“ dabei.`, "/kurse")
    }, g)
    if (ausgeloestVon && dran.some((a) => a.schuelerId === ausgeloestVon)) {
      neu = melde(neu, kurs.lehrpersonId, "kurs", `${nameFuer(d, ausgeloestVon, kurs.lehrpersonId)} hat einen freien Platz bei „${kurs.titel}“ genommen.`, "/lehrer/kurse")
    }
    return neu
  })
  return dran.map((a) => a.schuelerId)
}

/**
 * Förderkurs anlegen. `vonId` ist, wer ihn anlegt: Legt die Verwaltung einen Kurs für eine Lehrperson an,
 * bekommt diese Bescheid, und im Protokoll steht die Verwaltung.
 */
export function kursAnlegen(kurs: Omit<Kurs, "id" | "status">, vonId: string = kurs.lehrpersonId) {
  const d = bestand()
  const id = neueId("k")
  const klassenText = kurs.klassen.length ? kurs.klassen.join(", ") : "alle Klassen"
  schreibe((g) => {
    let neu = fuegeHinzu(g, "kurse", { ...kurs, id, status: "aktiv" })
    if (vonId !== kurs.lehrpersonId) neu = melde(neu, kurs.lehrpersonId, "kurs", `Die Verwaltung hat für dich den Förderkurs „${kurs.titel}“ angelegt.`, "/lehrer/kurse")
    // Die Testschülerin bekommt Bescheid, wenn der Kurs für ihre Klasse ist und sie ihn schon sehen kann
    const lena = personVon(d, TESTPERSONEN.schueler)
    if (lena && kursSichtbarAb(d, kurs) <= d.heute && (kurs.klassen.length === 0 || (lena.klasse && kurs.klassen.includes(lena.klasse)))) {
      neu = melde(neu, lena.id, "kurs", `Neuer Förderkurs für deine Klasse: ${kurs.titel}.`, "/kurse")
    }
    return protokolliere(neu, vonId, `Förderkurs „${kurs.titel}“ angelegt (${klassenText})`)
  })
  return id
}

/** Angaben eines Kurses ändern. Ein neuer Raum wird allen Angemeldeten gemeldet. */
/** Entscheidet die Verwaltung über einen Kurs (nicht die Lehrperson selbst), steht das im Protokoll */
function kursProtokoll(g: Gespeichert, kurs: Kurs, vonId: string | undefined, was: string) {
  return vonId && vonId !== kurs.lehrpersonId ? protokolliere(g, vonId, `Förderkurs „${kurs.titel}“: ${was}`, [kurs.lehrpersonId]) : g
}

export function kursAendern(id: string, teil: Partial<Kurs>, vonId?: string) {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === id)
  if (!kurs) return
  const raumNeu = teil.raum !== undefined && teil.raum !== kurs.raum
  const betroffene = raumNeu ? d.anmeldungen.filter((a) => a.kursId === id && a.status === "angemeldet") : []
  schreibe((g) =>
    kursProtokoll(
      betroffene.reduce((acc, a) => melde(acc, a.schuelerId, "kurs", `„${kurs.titel}“ findet ab jetzt hier statt: ${teil.raum}.`, "/kurse"), aendere(g, "kurse", id, teil)),
      kurs,
      vonId,
      "Angaben geändert"
    )
  )
}

/** Ganzen Kurs absagen: alle Angemeldeten werden verständigt */
export function kursAbsagen(id: string, vonId?: string) {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === id)
  if (!kurs) return
  const betroffene = d.anmeldungen.filter((a) => a.kursId === id)
  schreibe((g) =>
    kursProtokoll(
      betroffene.reduce((acc, a) => melde(acc, a.schuelerId, "kurs", `Der Förderkurs „${kurs.titel}“ wurde abgesagt.`, "/kurse"), aendere(g, "kurse", id, { status: "abgesagt" })),
      kurs,
      vonId,
      "ganzer Kurs abgesagt"
    )
  )
}

/** Einen einzelnen Termin eines Kurses absagen */
export function kursTerminAbsagen(id: string, datum: ISODatum, vonId?: string) {
  const d = bestand()
  const kurs = d.kurse.find((k) => k.id === id)
  if (!kurs) return
  const betroffene = d.anmeldungen.filter((a) => a.kursId === id && a.status === "angemeldet")
  const tag = datumKurz(datum).replace(/\.$/, "")
  schreibe((g) =>
    kursProtokoll(
      betroffene.reduce(
        (acc, a) => melde(acc, a.schuelerId, "kurs", `„${kurs.titel}“ entfällt am ${tag}.`, "/kurse"),
        aendere(g, "kurse", id, { termine: kurs.termine.map((t) => (t.datum === datum ? { ...t, abgesagt: true } : t)) })
      ),
      kurs,
      vonId,
      `Termin am ${tag} abgesagt`
    )
  )
}

// ---------------------------------------------------------------------------
// Tutor werden, Tutor-Profil
// ---------------------------------------------------------------------------

export type AnmeldungEingabe = { faecher: string[]; lehrpersonen: Record<string, string>; sprachen: string[]; beschreibung: string; freieZeiten: FreieZeit[] }

/** Angefangene Anmeldung festhalten (bei jeder Eingabe, ohne Benachrichtigung): Nach dem Schließen ist nichts verloren */
export function entwurfSpeichern(personId: string, entwurf: Omit<TutorEntwurf, "geaendertAm">) {
  schreibe((g) => ({ ...g, entwuerfe: { ...g.entwuerfe, [personId]: { ...entwurf, geaendertAm: jetztZeit() } } }))
}

export function entwurfLoeschen(personId: string) {
  schreibe((g) => ohneEntwurf(g, personId))
}

function ohneEntwurf(g: Gespeichert, personId: string): Gespeichert {
  if (!(personId in g.entwuerfe)) return g
  const entwuerfe = { ...g.entwuerfe }
  delete entwuerfe[personId]
  return { ...g, entwuerfe }
}

/** Alle benachrichtigen, die der Plattform-Admin für diese Stufe eingestellt hat (jede Person einmal, mit ihrer Freigabe-Seite) */
function meldeFreigabe(g: Gespeichert, d: Daten, liste: MeldeEmpfaenger[], text: string): Gespeichert {
  return freigabeEmpfaenger(d, liste).reduce((acc, e) => melde(acc, e.id, "bewerbung", text, e.href), g)
}

/** Hinweise zu einer Anmeldung wieder entfernen (sonst bliebe bei SV und Verwaltung ein Name stehen, der ins Leere führt) */
function ohneHinweise(g: Gespeichert, d: Daten, name: string): Gespeichert {
  const hinweise = d.benachrichtigungen.filter((n) => n.art === "bewerbung" && n.text.startsWith(name) && n.href !== "/tutor-werden")
  return hinweise.reduce((acc, n) => entferne(acc, "benachrichtigungen", n.id), g)
}

/**
 * Schritt „Speichern“: Angaben festhalten und je Lehrperson ein Blatt anlegen (Stufe „blatt“). Bescheid bekommt,
 * wen der Plattform-Admin dafür eingestellt hat (Standard: nur er selbst), dazu die genannten Lehrpersonen.
 */
export function anmeldungSpeichern(personId: string, e: AnmeldungEingabe): string | null {
  const d = bestand()
  const p = personVon(d, personId)
  if (!p || !darfHandeln(d, personId) || !darfTutorWerden(d, personId).ok || e.faecher.length === 0) return null
  const id = neueId("bw")
  const lehrpersonen = Object.fromEntries(e.faecher.map((f) => [f, (e.lehrpersonen[f] ?? "").trim().replace(/\s+/g, " ")]))
  const bewerbung: Bewerbung = {
    id,
    personId,
    faecher: e.faecher,
    sprachen: e.sprachen,
    beschreibung: e.beschreibung.trim(),
    freieZeiten: e.freieZeiten,
    lehrpersonen,
    blaetter: blaetterAus(e.faecher, lehrpersonen, id),
    angelegtAm: jetztZeit(),
    status: "blatt",
    verlauf: [],
  }
  const name = vollerName(p)
  const blaetter = bewerbung.blaetter.length === 1 ? "das Blatt" : `${bewerbung.blaetter.length} Blätter`
  schreibe((g) => {
    // Eine ältere Anmeldung, die noch bei den Blättern stand, wird ersetzt
    let neu = d.bewerbungen.filter((b) => b.personId === personId && b.status === "blatt").reduce((acc, b) => entferne(acc, "bewerbungen", b.id), ohneHinweise(g, d, name))
    neu = ohneEntwurf(fuegeHinzu(neu, "bewerbungen", bewerbung), personId)
    neu = meldeFreigabe(neu, d, d.plattform.melden.blatt, `${name} hat ${blaetter} für die Lehrperson erstellt (${e.faecher.join(", ")}). Jetzt fehlt noch die Unterschrift.`)
    for (const blatt of bewerbung.blaetter) {
      for (const l of d.personen.filter((x) => x.rollen.includes("lehrperson") && x.status === "aktiv" && passtZuLehrperson(blatt.lehrperson, x))) {
        const inApp = d.plattform.unterschrift.inApp ? " Sie können es gleich hier in der App unterschreiben." : ""
        neu = melde(neu, l.id, "bewerbung", `${name} hat Sie auf dem Bestätigungsblatt für ${blatt.faecher.join(" und ")} genannt.${inApp}`, "/lehrer")
      }
    }
    return neu
  })
  return id
}

/** Zurück zum Ausfüllen: Die Blätter verfallen, die Angaben stehen wieder im Entwurf (nur solange noch nichts gesendet ist) */
export function anmeldungAendern(id: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  if (!b || b.status !== "blatt") return
  const name = vollerName(personVon(d, b.personId))
  schreibe((g) => ({
    ...entferne(ohneHinweise(g, d, name), "bewerbungen", id),
    entwuerfe: {
      ...g.entwuerfe,
      [b.personId]: { schritt: 0, faecher: b.faecher, lehrpersonen: b.lehrpersonen, sprachen: b.sprachen, beschreibung: b.beschreibung, freieZeiten: b.freieZeiten, einverstanden: false, geaendertAm: jetztZeit() },
    },
  }))
}

/** Unterschriebenes Blatt hochladen oder ersetzen (Foto oder PDF als data:-Adresse; bleibt im Prototyp auf dem Gerät) */
export function blattHochladen(bewerbungId: string, blattId: string, upload: { name: string; art: "bild" | "pdf"; daten: string }) {
  const b = bestand().bewerbungen.find((x) => x.id === bewerbungId)
  if (!b || (b.status !== "blatt" && b.status !== "rueckfrage")) return
  // In der App unterschrieben: Dieses Blatt ist fertig und wird nicht durch ein Foto ersetzt
  if (b.blaetter.find((x) => x.id === blattId)?.unterschrift) return
  schreibe((g) => aendere(g, "bewerbungen", bewerbungId, { blaetter: b.blaetter.map((x) => (x.id === blattId ? { ...x, upload: { ...upload, am: jetztZeit() } } : x)) }))
}

export function blattUploadEntfernen(bewerbungId: string, blattId: string) {
  const b = bestand().bewerbungen.find((x) => x.id === bewerbungId)
  if (!b || (b.status !== "blatt" && b.status !== "rueckfrage")) return
  if (b.blaetter.find((x) => x.id === blattId)?.unterschrift) return
  schreibe((g) =>
    aendere(g, "bewerbungen", bewerbungId, {
      blaetter: b.blaetter.map((x) => {
        if (x.id !== blattId) return x
        const ohne = { ...x }
        delete ohne.upload
        return ohne
      }),
    })
  )
}

/**
 * Die Lehrperson unterschreibt das Blatt in ihrem Konto. Das unterschriebene PDF (im Browser erstellt, siehe
 * blatt-pdf.ts) gilt dann als hochgeladen: Die Schülerin oder der Schüler muss nichts mehr ausdrucken. `faecher` sind
 * die Fächer, die sie angekreuzt hat (mindestens eines).
 */
export function blattUnterschreiben(bewerbungId: string, blattId: string, lehrpersonId: string, faecher: string[], pdf: { name: string; daten: string }) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === bewerbungId)
  const blatt = b?.blaetter.find((x) => x.id === blattId)
  const l = personVon(d, lehrpersonId)
  if (!b || !blatt || !l || !darfInAppUnterschreiben(d, b, blatt, lehrpersonId)) return false
  const bestaetigt = blatt.faecher.filter((f) => faecher.includes(f))
  if (!bestaetigt.length) return false
  const offen = blatt.faecher.filter((f) => !bestaetigt.includes(f))
  const am = jetztZeit()
  const blaetter = b.blaetter.map((x) => {
    if (x.id !== blattId) return x
    const neu = { ...x, upload: { name: pdf.name, art: "pdf" as const, daten: pdf.daten, am }, unterschrift: { von: lehrpersonId, am, faecher: bestaetigt } }
    delete neu.abgelehnt
    return neu
  })
  const text = `${vollerName(l)} hat dein Blatt in der App unterschrieben (${bestaetigt.join(", ")}).${offen.length ? ` Nicht angekreuzt: ${offen.join(", ")}.` : ""}`
  schreibe((g) => melde(aendere(g, "bewerbungen", bewerbungId, { blaetter }), b.personId, "bewerbung", text, "/tutor-werden"))
  return true
}

/** Die Lehrperson unterschreibt das Blatt nicht. Der kurze Grund geht an die Schülerin oder den Schüler. */
export function blattNichtUnterschreiben(bewerbungId: string, blattId: string, lehrpersonId: string, grund: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === bewerbungId)
  const blatt = b?.blaetter.find((x) => x.id === blattId)
  const l = personVon(d, lehrpersonId)
  const sauber = grund.trim()
  if (!b || !blatt || !l || !sauber || !darfInAppUnterschreiben(d, b, blatt, lehrpersonId)) return false
  const blaetter = b.blaetter.map((x) => (x.id === blattId ? { ...x, abgelehnt: { von: lehrpersonId, am: jetztZeit(), grund: sauber } } : x))
  schreibe((g) => melde(aendere(g, "bewerbungen", bewerbungId, { blaetter }), b.personId, "bewerbung", `${vollerName(l)} hat dein Blatt nicht unterschrieben: ${sauber}`, "/tutor-werden"))
  return true
}

/** Schritt „Senden“: Erst wenn jedes Blatt hochgeladen ist. Jetzt bekommen alle Bescheid, die freigeben. */
export function anmeldungSenden(id: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  if (!b || b.status !== "blatt" || !alleHochgeladen(b) || !darfHandeln(d, b.personId)) return false
  // Wer Nachhilfe geben will, braucht ein echtes Profilbild (die Schülervertretung sieht es sich bei der Freigabe an)
  if (!personVon(d, b.personId)?.foto) return false
  const name = vollerName(personVon(d, b.personId))
  const was = b.blaetter.length === 1 ? "das unterschriebene Blatt" : "die unterschriebenen Blätter"
  schreibe((g) => meldeFreigabe(aendere(g, "bewerbungen", id, { status: "offen", eingereichtAm: jetztZeit() }), d, d.plattform.melden.eingereicht, `${name} hat ${was} gesendet. Bitte ansehen und freigeben.`))
  return true
}

/**
 * Eigene Anmeldung zurückziehen: Sie verschwindet ganz, samt Blättern und den Hinweisen dazu. Eine freigegebene bleibt.
 */
export function bewerbungZurueckziehen(id: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  if (!b || b.status === "freigegeben") return
  const name = vollerName(personVon(d, b.personId))
  schreibe((g) => entferne(ohneHinweise(g, d, name), "bewerbungen", id))
}

export function bewerbungFreigeben(id: string, vonId: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  const p = b && personVon(d, b.personId)
  if (!b || !p || !darfFreigeben(d, vonId) || (b.status !== "offen" && b.status !== "rueckfrage")) return
  const profil: TutorProfil & { id: string } = {
    id: p.id,
    personId: p.id,
    faecher: b.faecher,
    sprachen: b.sprachen,
    beschreibung: b.beschreibung,
    freieZeiten: b.freieZeiten,
    lehrpersonen: b.lehrpersonen,
    online: true,
    vorOrt: true,
    pausiert: false,
    tutorSeit: isoTag(new Date()),
  }
  schreibe((g) => {
    let neu = aendere(g, "bewerbungen", id, { status: "freigegeben", entschiedenAm: jetztZeit(), entschiedenVon: vonId })
    neu = aendere(neu, "personen", p.id, { rollen: [...new Set<Rolle>([...p.rollen, "tutor"])] })
    neu = d.profile.some((x) => x.personId === p.id) ? aendere(neu, "profile", p.id, { ...profil, pausiert: false, sperre: undefined }) : fuegeHinzu(neu, "profile", profil)
    neu = melde(neu, p.id, "bewerbung", "Du bist jetzt Tutorin oder Tutor. Du stehst ab sofort in der Tutoren-Übersicht.", "/tutor-werden")
    // Die Testschülerin sieht ab jetzt den Tutor-Bereich
    if (p.id === TESTPERSONEN.schueler) neu = { ...neu, nurSchueler: false }
    return protokolliere(neu, vonId, `Tutor-Anmeldung von ${vollerName(p)} freigegeben`, [p.id])
  })
}

export function bewerbungAblehnen(id: string, begruendung: string, vonId: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  if (!b || !darfFreigeben(d, vonId) || !begruendung.trim()) return
  schreibe((g) => {
    let neu = aendere(g, "bewerbungen", id, { status: "abgelehnt", begruendung: begruendung.trim(), entschiedenAm: jetztZeit(), entschiedenVon: vonId })
    neu = melde(neu, b.personId, "bewerbung", "Deine Tutor-Anmeldung wurde diesmal nicht angenommen. Die Begründung findest du bei „Tutor werden“.", "/tutor-werden")
    return protokolliere(neu, vonId, `Tutor-Anmeldung von ${vollerName(personVon(d, b.personId))} abgelehnt`, [b.personId])
  })
}

/** Rückfrage (von der SV, der Verwaltung oder dem Plattform-Admin) oder Antwort der Person, die sich angemeldet hat */
export function bewerbungNachricht(id: string, von: string, text: string) {
  const d = bestand()
  const b = d.bewerbungen.find((x) => x.id === id)
  const inhalt = text.trim()
  if (!b || !inhalt) return
  const vonPruefung = von !== b.personId
  if (vonPruefung ? !darfFreigeben(d, von) : !darfHandeln(d, von)) return
  schreibe((g) => {
    const neu = aendere(g, "bewerbungen", id, { status: vonPruefung ? "rueckfrage" : "offen", verlauf: [...b.verlauf, { von, text: inhalt, zeit: jetztZeit() }] })
    return vonPruefung
      ? melde(neu, b.personId, "bewerbung", "Es gibt eine Rückfrage zu deiner Tutor-Anmeldung.", "/tutor-werden")
      : meldeFreigabe(neu, d, d.plattform.melden.eingereicht, `${vollerName(personVon(d, b.personId))} hat auf die Rückfrage geantwortet.`)
  })
}

/**
 * Tutorin oder Tutor pausieren (SV, Verwaltung oder Plattform-Admin): nur mit Begründung. Die Person steht dann nicht
 * mehr in der Übersicht und kann die Pause nicht selbst beenden. Sie liest die Begründung bei „Tutor werden“.
 */
export function tutorPausieren(personId: string, grund: string, vonId: string) {
  const d = bestand()
  const p = personVon(d, personId)
  const text = grund.trim()
  if (!p || !text || !darfFreigeben(d, vonId) || !d.profile.some((x) => x.personId === personId)) return
  schreibe((g) => {
    let neu = aendere(g, "profile", personId, { pausiert: true, sperre: { von: vonId, grund: text, am: jetztZeit() } })
    neu = melde(neu, personId, "system", "Dein Tutor-Profil wurde pausiert. Den Grund findest du bei „Tutor werden“.", "/tutor-werden")
    return protokolliere(neu, vonId, `Tutor-Profil von ${vollerName(p)} pausiert: ${text}`, [personId])
  })
}

export function tutorFortsetzen(personId: string, vonId: string) {
  const d = bestand()
  const p = personVon(d, personId)
  if (!p || !darfFreigeben(d, vonId)) return
  schreibe((g) => {
    let neu = aendere(g, "profile", personId, { pausiert: false, sperre: undefined })
    neu = melde(neu, personId, "system", "Dein Tutor-Profil ist wieder sichtbar.", "/tutor-werden")
    return protokolliere(neu, vonId, `Pause des Tutor-Profils von ${vollerName(p)} beendet`, [personId])
  })
}

export function profilSpeichern(personId: string, teil: Partial<TutorProfil>) {
  // Von der SV pausiert: Die Pause lässt sich nicht selbst beenden
  const gesperrt = !!bestand().profile.find((x) => x.personId === personId)?.sperre
  schreibe((g) => aendere(g, "profile", personId, gesperrt ? { ...teil, pausiert: true } : teil))
}

const laufend = (t: Termin) => t.status === "bestaetigt" || t.status === "angefragt" || t.status === "gegenvorschlag"

/**
 * Gemeinsamer Teil, wenn jemand keine Nachhilfe mehr gibt: Rolle weg, Profil pausiert, kommende Termine
 * abgesagt (die Schülerinnen und Schüler bekommen Bescheid). Gegebene Stunden bleiben erhalten.
 */
function tutorRolleBeenden(g: Gespeichert, d: Daten, p: Person): Gespeichert {
  const kommende = d.termine.filter((t) => t.tutorId === p.id && t.datum >= d.heute && laufend(t))
  let neu = aendere(g, "personen", p.id, { rollen: p.rollen.filter((r) => r !== "tutor") })
  if (d.profile.some((x) => x.personId === p.id)) neu = aendere(neu, "profile", p.id, { pausiert: true })
  for (const t of kommende) {
    neu = aendere(neu, "termine", t.id, { status: "storniert", gegenvorschlag: undefined, absage: { von: "tutor", grund: "sonstiges", am: jetztZeit(), kurzfristig: false } })
    const tag = datumKurz(t.gegenvorschlag?.datum ?? t.datum)
    const was = t.status === "bestaetigt" ? `Euer Termin am ${tag} entfällt.` : `Deine Anfrage für ${tag} ist damit beendet.`
    neu = melde(neu, t.schuelerId, "storniert", `${nameFuer(d, p.id, t.schuelerId)} gibt keine Nachhilfe mehr. ${was}`, "/buchungen")
  }
  // Die Testschülerin sieht dann wieder nur den Schüler-Bereich
  if (p.id === TESTPERSONEN.schueler) neu = { ...neu, nurSchueler: true }
  return neu
}

/** Tutor-Rolle selbst zurückgeben: kommende Termine werden abgesagt, gegebene Stunden bleiben */
export function tutorRolleZurueckgeben(personId: string) {
  const d = bestand()
  const p = personVon(d, personId)
  if (!p) return
  schreibe((g) => meldeVerwaltung(tutorRolleBeenden(g, d, p), "system", `${vollerName(p)} hat die Tutor-Rolle zurückgegeben.`, "/admin/nutzer"))
}

/** Die Verwaltung beendet die Tutor-Rolle: wie oben, dazu ein Bescheid an die Person und ein Eintrag im Protokoll */
export function tutorRolleEntziehen(personId: string, adminId: string) {
  const d = bestand()
  const p = personVon(d, personId)
  if (!p || !p.rollen.includes("tutor")) return
  schreibe((g) => {
    const neu = melde(tutorRolleBeenden(g, d, p), p.id, "system", "Die Verwaltung hat deine Tutor-Rolle beendet. Deine gegebenen Stunden bleiben erhalten.", "/profil")
    return protokolliere(neu, adminId, `Tutor-Rolle von ${vollerName(p)} beendet`, [p.id])
  })
}

// ---------------------------------------------------------------------------
// Verwaltung: Nutzer und Einstellungen
// ---------------------------------------------------------------------------

export function nutzerEinladen(eingabe: { vorname: string; nachname: string; klasse?: string; rolle: "schueler" | "lehrperson"; email?: string }, adminId: string) {
  const name = `${eingabe.vorname.trim()} ${eingabe.nachname.trim()}`
  const d = bestand()
  let id = idAusName(name)
  if (!id) return null
  if (personVon(d, id)) id = `${id}-${d.personen.length}`
  const person: Person = {
    id,
    vorname: eingabe.vorname.trim(),
    nachname: eingabe.nachname.trim(),
    klasse: eingabe.rolle === "schueler" ? eingabe.klasse : undefined,
    email: eingabe.rolle === "lehrperson" ? eingabe.email?.trim() : undefined,
    rollen: [eingabe.rolle],
    status: "eingeladen",
  }
  schreibe((g) => protokolliere(fuegeHinzu(g, "personen", person), adminId, `${name} eingeladen (${eingabe.rolle === "schueler" ? "Schüler" : "Lehrperson"})`, [id]))
  return id
}

/**
 * Rollen einer Person festlegen. Fällt dabei die Tutor-Rolle weg, wird auch das Profil pausiert und
 * kommende Nachhilfe-Termine werden abgesagt (wie bei `tutorRolleEntziehen`), damit niemand vergeblich wartet.
 */
export function nutzerRollen(id: string, rollen: Rolle[], adminId: string) {
  const d = bestand()
  const p = personVon(d, id)
  if (!p) return
  const tutorWeg = p.rollen.includes("tutor") && !rollen.includes("tutor")
  schreibe((g) => {
    let neu = g
    if (tutorWeg) {
      neu = tutorRolleBeenden(neu, d, p)
      neu = melde(neu, p.id, "system", "Die Verwaltung hat deine Tutor-Rolle beendet. Deine gegebenen Stunden bleiben erhalten.", "/profil")
    }
    // Tutor-Rolle direkt vergeben (ohne Anmeldung): Dann gibt es ein leeres Profil, das die Person selbst ausfüllt
    if (rollen.includes("tutor") && !d.profile.some((x) => x.personId === id)) {
      neu = fuegeHinzu(neu, "profile", { id, personId: id, faecher: [], sprachen: ["Deutsch"], beschreibung: "", freieZeiten: [], online: true, vorOrt: true, pausiert: false, tutorSeit: isoTag(new Date()) })
      neu = melde(neu, id, "system", "Du bist jetzt Tutorin oder Tutor. Trag in deinem Profil noch Fächer und freie Zeiten ein.", "/profil")
    }
    if (id === TESTPERSONEN.schueler && rollen.includes("tutor")) neu = { ...neu, nurSchueler: false }
    return protokolliere(aendere(neu, "personen", id, { rollen }), adminId, `Rollen von ${vollerName(p)} geändert`, [id])
  })
}

export function nutzerStatus(id: string, status: Person["status"], adminId: string) {
  const d = bestand()
  const text = status === "deaktiviert" ? "deaktiviert" : status === "aktiv" ? "aktiviert" : status === "pausiert" ? "pausiert" : "erneut eingeladen"
  schreibe((g) => protokolliere(aendere(g, "personen", id, { status }), adminId, `Konto von ${vollerName(personVon(d, id))} ${text}`, [id]))
}

/**
 * Die Verwaltung entfernt ein unpassendes Profilfoto. Danach zeigt die App wieder die Figur der Person.
 * Die Person erfährt es über die Glocke, das Protokoll hält fest, wer es war.
 */
export function profilfotoEntfernenDurchVerwaltung(id: string, adminId: string) {
  const p = personVon(bestand(), id)
  if (!p?.foto) return
  schreibe((g) => {
    const neu = melde(aendere(g, "personen", id, { foto: undefined }), id, "daten", "Die Verwaltung hat dein Profilfoto entfernt. Du kannst jederzeit ein anderes hochladen.", "/profil")
    return protokolliere(neu, adminId, `Profilfoto von ${vollerName(p)} entfernt`, [id])
  })
}

const einstellungsName: Record<keyof SchulEinstellungen, string> = {
  faecher: "Fächer",
  klassen: "Klassen",
  klassenvorstaende: "Klassenvorstände",
  regeln: "Regeln",
  module: "Module",
  aussehen: "Erscheinungsbild",
  werbeKategorien: "Werbe-Bereiche",
  datenschutz: "Datenschutz und Fristen",
}

/**
 * Bei Regeln, Modulen und Datenschutz nur speichern, was vom Standard abweicht. Die Screens geben immer den
 * ganzen Bereich mit; ohne diesen Schritt bliebe jeder damalige Standard für immer im Browser hängen (so war es
 * mit „Profilfotos aus“, bevor Fotos Standard wurden). Fehlende Werte ergänzt baueDaten aus dem Standard.
 */
function nurAbweichend<T extends object>(wert: T, standard: T) {
  const basis = standard as Record<string, unknown>
  return Object.fromEntries(Object.entries(wert).filter(([schluessel, w]) => w !== basis[schluessel])) as T
}

export function einstellungenSpeichern(teil: Partial<SchulEinstellungen>, adminId?: string) {
  const bereiche = (Object.keys(teil) as (keyof SchulEinstellungen)[]).map((k) => einstellungsName[k]).join(", ")
  const sauber: Partial<SchulEinstellungen> = { ...teil }
  if (teil.regeln) sauber.regeln = nurAbweichend(teil.regeln, einstellungenStandard.regeln)
  if (teil.module) sauber.module = nurAbweichend(teil.module, einstellungenStandard.module)
  if (teil.datenschutz) sauber.datenschutz = nurAbweichend(teil.datenschutz, einstellungenStandard.datenschutz)
  schreibe((g) => {
    const neu = { ...g, einstellungen: { ...g.einstellungen, ...sauber } }
    return adminId ? protokolliere(neu, adminId, `Einstellungen geändert: ${bereiche}`) : neu
  })
}

// ---------------------------------------------------------------------------
// Plattform
// ---------------------------------------------------------------------------

export function schuleAnlegen(eingabe: { name: string; ort: string; unter14: boolean; farbe: Schule["farbe"] }) {
  const id = idAusName(eingabe.name) || neueId("schule")
  const schule: Schule = { id, ...eingabe, name: eingabe.name.trim(), ort: eingabe.ort.trim(), seit: isoTag(new Date()), lizenz: eingabe.unter14 ? "freigestellt" : "werbung-wenig", notiz: "", zahlen: { nutzer: 0, tutoren: 0, sessionsMonat: 0 }, admins: [] }
  schreibe((g) => fuegeHinzu(g, "schulen", schule))
  return id
}

/**
 * Lizenz einer Schule ändern. Werbefrei kostet: Dann entsteht eine offene Rechnung (oder eine Anfrage der Schule
 * wird zur Rechnung), und „bezahlt bis“ steht erst da, wenn bezahlt ist. Unbezahltes, das nicht mehr passt, wird
 * storniert. Die Regeln dazu stehen in `lizenzWechselPlanen` (finanzen-daten.ts).
 */
export function lizenzSetzen(schuleId: string, stufe: LizenzStufe): LizenzErgebnis | null {
  const d = bestand()
  const schule = d.schulen.find((s) => s.id === schuleId)
  if (!schule) return null
  const plan = lizenzWechselPlanen(d.rechnungen, schuleId, stufe, isoTag(new Date()), neueId("re"))
  // Für die Rückmeldung im Hinweis und die Meldung an die Schule: neue, schon offene oder stornierte Rechnungen
  const ergebnis = lizenzErgebnis(plan, d.rechnungen)
  schreibe((g) => {
    let neu = aendere(g, "schulen", schuleId, { lizenz: stufe, bezahltBis: plan.bezahltBis })
    for (const a of plan.aendern) neu = aendere(neu, "rechnungen", a.id, a.teil)
    if (plan.neu) neu = fuegeHinzu(neu, "rechnungen", plan.neu)
    // Die eigene Schule erfährt den Wechsel in der Verwaltung (nur sie hat im Prototyp echte Schuladmins)
    if (schuleId !== SCHULE_ID || stufe === schule.lizenz) return neu
    const s = lizenzStufen[stufe]
    // Eine stornierte Rechnung steht auch in der Meldung (wie im Hinweis der Plattform): Sonst wundert sich die Schule
    // über die Rechnung, die sie schon weitergegeben hat
    const weg = ergebnis.storniert
    const storno = weg.length
      ? ` ${weg.length === 1 ? "Die offene Rechnung" : "Die offenen Rechnungen"} ${weg.map((r) => `${r.nummer} über ${euro(r.cent)}`).join(" und ")} ${weg.length === 1 ? "ist" : "sind"} storniert.`
      : ""
    const text = plan.offen
      ? `Eure Lizenz ist jetzt „${s.name}“. Die Rechnung ${plan.offen.nummer} über ${euro(summeCent(plan.offen))} ist bis ${datumZahlen(plan.offen.faelligAm)} zu zahlen.${storno}`
      : `Eure Lizenz ist jetzt „${s.name}“ (${s.preis}).${storno}`
    return meldeVerwaltung(neu, "system", text, "/admin/finanzen")
  })
  return ergebnis
}

export function schulNotiz(schuleId: string, notiz: string) {
  schreibe((g) => aendere(g, "schulen", schuleId, { notiz }))
}

export function schuladminEinladen(schuleId: string, name: string, email: string) {
  const d = bestand()
  const schule = d.schulen.find((s) => s.id === schuleId)
  if (!schule || !name.trim() || !email.trim()) return
  schreibe((g) =>
    aendere(g, "schulen", schuleId, { admins: [...schule.admins, { id: neueId("sa"), name: name.trim(), email: email.trim(), seit: isoTag(new Date()), status: "eingeladen" }] })
  )
}

export function schuladminEntfernen(schuleId: string, adminId: string) {
  const d = bestand()
  const schule = d.schulen.find((s) => s.id === schuleId)
  if (!schule) return
  schreibe((g) => aendere(g, "schulen", schuleId, { admins: schule.admins.filter((a) => a.id !== adminId) }))
}

// ---------------------------------------------------------------------------
// Datenschutz
// ---------------------------------------------------------------------------

export function privatsphaereSpeichern(personId: string, teil: Partial<Privatsphaere>) {
  schreibe((g) => ({ ...g, privatsphaere: { ...g.privatsphaere, [personId]: { ...g.privatsphaere[personId], ...teil } } }))
}

/** Datenschutz-Info gelesen und eingewilligt (Name und Klasse zeigen; freiwillig: Profilbild, anonyme Statistik), samt Angabe „schon 14?“ */
export function kenntnisnahmeSetzen(personId: string, ab14: boolean, einwilligung: Einwilligung = { foto: false, statistik: false }) {
  schreibe((g) => {
    let neu: Gespeichert = { ...g, kenntnisnahme: { ...g.kenntnisnahme, [personId]: { version: DATENSCHUTZ_VERSION, am: jetztZeit(), ab14, einwilligung } } }
    // Unter 14: Die Zustimmung der Erziehungsberechtigten wird über die Verwaltung eingeholt
    const offen = bestand().datenAnfragen.some((a) => a.personId === personId && a.art === "eltern" && a.status === "offen")
    if (!ab14 && !offen) {
      neu = fuegeHinzu(neu, "datenAnfragen", { id: neueId("da"), personId, art: "eltern", am: jetztZeit(), status: "offen" })
      neu = meldeVerwaltung(neu, "daten", "Zustimmung der Erziehungsberechtigten offen.", "/admin/datenanfragen")
    }
    return neu
  })
}

/** Eine freiwillige Einwilligung später ändern (Profil & Privatsphäre) */
export function einwilligungSetzen(personId: string, teil: Partial<Einwilligung>) {
  schreibe((g) => {
    const k = g.kenntnisnahme[personId]
    if (!k) return g
    return { ...g, kenntnisnahme: { ...g.kenntnisnahme, [personId]: { ...k, einwilligung: { foto: false, statistik: false, ...k.einwilligung, ...teil } } } }
  })
}

export function kenntnisnahmeZuruecknehmen(personId: string) {
  schreibe((g) => {
    const rest = { ...g.kenntnisnahme }
    delete rest[personId]
    return { ...g, kenntnisnahme: rest }
  })
}

export function datenAnfrageStellen(personId: string, art: DatenAnfrageArt) {
  const d = bestand()
  if (d.datenAnfragen.some((a) => a.personId === personId && a.art === art && a.status === "offen")) return
  schreibe((g) =>
    meldeVerwaltung(fuegeHinzu(g, "datenAnfragen", { id: neueId("da"), personId, art, am: jetztZeit(), status: "offen" }), "daten", `Neue Datenanfrage: ${datenAnfrageArten[art]}.`, "/admin/datenanfragen")
  )
}

/**
 * Alles beenden, was für ein Konto noch läuft: kommende Termine absagen (als Schüler und als Tutor),
 * Kursplätze freigeben (Wartende rücken nach). Wird vor dem Löschen eines Kontos aufgerufen.
 */
function kontoAbwickeln(personId: string) {
  const d = bestand()
  for (const t of d.termine.filter((t) => (t.schuelerId === personId || t.tutorId === personId) && t.datum >= d.heute && laufend(t))) {
    terminAbsagen(t.id, t.schuelerId === personId ? "schueler" : "tutor", "sonstiges")
  }
  for (const a of d.anmeldungen.filter((a) => a.schuelerId === personId)) kursAbmelden(a.kursId, personId)
}

// Was die Person in der Glocke liest, wenn die Verwaltung geantwortet hat: je Art ein eigener, verständlicher Satz
const antwortErledigt: Record<DatenAnfrageArt, string> = {
  auskunft: "Deine Auskunft ist fertig. Die Antwort der Verwaltung steht bei „Meine Daten“.",
  berichtigung: "Deine Berichtigung ist erledigt. Die Antwort der Verwaltung steht bei „Meine Daten“.",
  loeschung: "Dein Konto ist auf deinen Wunsch gesperrt. Endgültig gelöscht wird es nach 30 Tagen.",
  einschraenkung: "Die Verwaltung hat eingetragen, dass deine Daten vorerst nicht weiter verwendet werden. Mehr dazu steht bei „Meine Daten“.",
  widerspruch: "Die Verwaltung hat deinen Widerspruch anerkannt. Wie es weitergeht, steht bei „Meine Daten“.",
  eltern: "Die Zustimmung deiner Eltern ist eingetragen. Du kannst jetzt buchen, schreiben und dich für Kurse anmelden.",
}

const antwortAbgelehnt: Record<DatenAnfrageArt, string> = {
  auskunft: "Deine Anfrage auf Auskunft wurde abgelehnt. Die Begründung steht bei „Meine Daten“.",
  berichtigung: "Deine Anfrage auf Berichtigung wurde abgelehnt. Die Begründung steht bei „Meine Daten“.",
  loeschung: "Deine Anfrage auf Löschung wurde abgelehnt. Die Begründung steht bei „Meine Daten“.",
  einschraenkung: "Deine Anfrage auf Einschränkung wurde abgelehnt. Die Begründung steht bei „Meine Daten“.",
  widerspruch: "Dein Widerspruch wurde abgelehnt. Die Begründung steht bei „Meine Daten“.",
  eltern: "Die Zustimmung deiner Eltern wurde nicht eingetragen. Du kannst dich weiter umsehen. Buchen, Schreiben und Anmelden bleiben gesperrt.",
}

/** Eintrag im Protokoll der Verwaltung, je Art in ganzen Wörtern */
function protokollZurAnfrage(art: DatenAnfrageArt, name: string, erledigt: boolean) {
  const abgelehnt: Record<DatenAnfrageArt, string> = {
    auskunft: `Auskunft an ${name} abgelehnt`,
    berichtigung: `Berichtigung für ${name} abgelehnt`,
    loeschung: `Löschung des Kontos von ${name} abgelehnt`,
    einschraenkung: `Einschränkung der Verarbeitung für ${name} abgelehnt`,
    widerspruch: `Widerspruch von ${name} abgelehnt`,
    eltern: `Zustimmung der Eltern für ${name} als abgelehnt eingetragen`,
  }
  if (!erledigt) return abgelehnt[art]
  const text: Record<DatenAnfrageArt, string> = {
    auskunft: `Auskunft an ${name} erteilt`,
    berichtigung: `Berichtigung für ${name} erledigt`,
    loeschung: `Konto von ${name} auf Anfrage gelöscht`,
    einschraenkung: `Einschränkung der Verarbeitung für ${name} eingetragen`,
    widerspruch: `Widerspruch von ${name} anerkannt`,
    eltern: `Zustimmung der Eltern für ${name} eingetragen`,
  }
  return text[art]
}

/**
 * Wird eine offene Anfrage „Zustimmung der Eltern“ noch gebraucht? Nicht mehr, wenn die Zustimmung schon
 * vorliegt oder die Person die Altersfrage inzwischen mit „14 oder älter“ beantwortet hat (und das
 * Schulkonto nichts anderes sagt). Eine zurückgenommene Kenntnisnahme zählt NICHT: Dann ist die Frage
 * offen, nicht beantwortet. Steht hier, damit Anzeige und Aktion dieselbe Regel verwenden.
 */
export function elternAnfrageHinfaellig(d: Daten, personId: string) {
  const p = personVon(d, personId)
  if (!p) return false
  return p.elternOk === true || (p.unter14 !== true && d.kenntnisnahme[personId]?.ab14 === true)
}

/**
 * Antwort der Verwaltung auf eine Datenanfrage. `notiz` liest die Person; `pruefung` hält fest, wie die
 * Identität geprüft wurde (steht im Protokoll, die Person sieht davon nur eine neutrale Zeile).
 *
 * Was der Prototyp wirklich tut: Bei „eltern“ wird die Person freigeschaltet, bei „loeschung“ das Konto
 * abgewickelt und gesperrt. Bei Auskunft, Berichtigung, Einschränkung und Widerspruch wird nur die Antwort
 * vermerkt. Die echte App müsste bei einer Einschränkung das Konto markieren (Daten bleiben, werden aber
 * nicht mehr verwendet) und nach einem anerkannten Widerspruch die Verarbeitung beenden.
 */
export function datenAnfrageErledigen(id: string, status: "erledigt" | "abgelehnt", adminId: string, notiz?: string, pruefung?: IdentitaetsPruefung) {
  const a = bestand().datenAnfragen.find((x) => x.id === id)
  if (!a || a.status !== "offen") return
  // Löschung: erst alles Laufende beenden, damit niemand auf einen Termin oder Kursplatz wartet
  if (status === "erledigt" && a.art === "loeschung") kontoAbwickeln(a.personId)
  const d = bestand()
  const p = personVon(d, a.personId)
  if (!p) return
  const erledigt = status === "erledigt"
  // Zustimmung der Eltern, die niemand mehr braucht (liegt schon vor, oder die Altersfrage wurde inzwischen
  // mit „14 oder älter“ beantwortet): Das ist keine Ablehnung, und so soll es auch nicht klingen.
  const hinfaellig = !erledigt && a.art === "eltern" && elternAnfrageHinfaellig(d, p.id)
  schreibe((g) => {
    let neu = aendere(g, "datenAnfragen", id, { status, erledigtAm: jetztZeit(), notiz: notiz?.trim() || a.notiz, pruefung: pruefung ?? a.pruefung })
    if (erledigt && a.art === "eltern") neu = aendere(neu, "personen", p.id, { elternOk: true })
    if (erledigt && a.art === "loeschung") {
      // Konto sperren, Tutor-Profil aus der Suche nehmen und alles Eigene aus dem Speicher entfernen
      // (Profilfoto, gestaltete Figur, Privatsphäre-Einstellungen, Kenntnisnahme). Die Beispieldaten selbst sind
      // Teil des Programms. `foto: undefined` wird als null gespeichert und bleibt so auch nach dem Neuladen weg.
      if (p.rollen.includes("tutor")) neu = tutorRolleBeenden(neu, d, p)
      neu = aendere(neu, "personen", p.id, { status: "deaktiviert", foto: undefined })
      const ohne = <T,>(liste: Record<string, T>) => Object.fromEntries(Object.entries(liste).filter(([personId]) => personId !== p.id))
      neu = { ...neu, avatare: ohne(neu.avatare), eigeneKleidung: ohne(neu.eigeneKleidung), privatsphaere: ohne(neu.privatsphaere), kenntnisnahme: ohne(neu.kenntnisnahme) }
    }
    const name = vollerName(p)
    const anPerson = hinfaellig ? "Die Anfrage zur Zustimmung deiner Eltern wurde geschlossen: Sie wird nicht mehr gebraucht." : erledigt ? antwortErledigt[a.art] : antwortAbgelehnt[a.art]
    neu = melde(neu, p.id, "daten", anPerson, "/profil#daten")
    const geprueft = pruefung && a.art !== "eltern" ? ` · Identität geprüft: ${identitaetsPruefungen[pruefung]}` : pruefung === "formular" ? " · Formular liegt vor" : ""
    return protokolliere(neu, adminId, hinfaellig ? `Anfrage „Zustimmung der Eltern“ für ${name} geschlossen (nicht mehr nötig)` : `${protokollZurAnfrage(a.art, name, erledigt)}${geprueft}`, [p.id])
  })
}

/** SCHULE_ID wird von Screens gebraucht, die die eigene Schule bearbeiten */
export { SCHULE_ID }

// ---------------------------------------------------------------------------
// Plattform-Admin: Menüs, Regeln, Personen, Team-Chat
// ---------------------------------------------------------------------------

/** Einstellungen des Plattform-Admins speichern (immer ganze Unter-Bereiche übergeben, z. B. das ganze `melden`) */
export function plattformSpeichern(teil: Partial<PlattformEinstellungen>) {
  schreibe((g) => ({ ...g, plattform: { ...g.plattform, ...teil } }))
}

/**
 * Regeln-Seite: einen gelöschten Baustein wieder an seinen Platz setzen („Rückgängig“ in der Meldung). Arbeitet mit
 * dem Stand von jetzt, nicht mit dem vom Löschen: Was inzwischen geändert wurde, bleibt erhalten.
 */
export function regelnBausteinZurueck(block: PlattformEinstellungen["regelnSeite"]["bloecke"][number], platz: number) {
  const seite = bestand().plattform.regelnSeite
  if (seite.bloecke.some((b) => b.id === block.id)) return
  const bloecke = [...seite.bloecke]
  bloecke.splice(Math.min(platz, bloecke.length), 0, block)
  plattformSpeichern({ regelnSeite: { ...seite, bloecke } })
}

/** Förderkurse für eine Schule mit einem Griff ein- oder ausblenden: alle Menüpunkte, die dazugehören (Schüler, Lehrpersonen, Schuladmins) */
export function foerderkurseSetzen(schuleId: string, an: boolean) {
  for (const [bereich, href] of kursTabs) tabSetzen(schuleId, bereich, href, an)
}

/** Einen Menüpunkt für eine Schule und einen Bereich ein- oder ausblenden. Gespeichert wird nur, was vom Standard abweicht. */
export function tabSetzen(schuleId: string, bereich: TabBereich, href: string, an: boolean) {
  const def = alleTabs[bereich].find((t) => t.href === href)
  if (!def || def.fest) return
  const schule = tabSchule(bereich, schuleId)
  schreibe((g) => {
    const alle = { ...(g.plattform.tabs ?? {}) }
    const jeBereich = { ...(alle[schule] ?? {}) }
    const eintraege = { ...(jeBereich[bereich] ?? {}) }
    if (an === def.standard) delete eintraege[href]
    else eintraege[href] = an
    if (Object.keys(eintraege).length) jeBereich[bereich] = eintraege
    else delete jeBereich[bereich]
    if (Object.keys(jeBereich).length) alle[schule] = jeBereich
    else delete alle[schule]
    return { ...g, plattform: { ...g.plattform, tabs: alle } }
  })
}

/** Menü zurück auf den Standard: für einen Bereich einer Schule oder (ohne Bereich) für die ganze Schule */
export function tabsZuruecksetzen(schuleId: string, bereich?: TabBereich) {
  schreibe((g) => {
    const alle = { ...(g.plattform.tabs ?? {}) }
    for (const schule of bereich ? [tabSchule(bereich, schuleId)] : [schuleId, ...(schuleId === SCHULE_ID ? ["*"] : [])]) {
      if (!alle[schule]) continue
      if (!bereich) delete alle[schule]
      else {
        const jeBereich = { ...alle[schule] }
        delete jeBereich[bereich]
        if (Object.keys(jeBereich).length) alle[schule] = jeBereich
        else delete alle[schule]
      }
    }
    return { ...g, plattform: { ...g.plattform, tabs: alle } }
  })
}

/** Das Menü einer Schule auf eine andere übertragen (alle Bereiche außer dem des Plattform-Admins) */
export function tabsUebernehmen(vonSchule: string, nachSchule: string) {
  schreibe((g) => {
    const alle = { ...(g.plattform.tabs ?? {}) }
    if (alle[vonSchule]) alle[nachSchule] = JSON.parse(JSON.stringify(alle[vonSchule]))
    else delete alle[nachSchule]
    return { ...g, plattform: { ...g.plattform, tabs: alle } }
  })
}

/**
 * Beispieldaten der eigenen Schule ein- oder ausschalten. Dabei wird alles verworfen, was im Prototyp an einzelnen
 * Einträgen geändert oder neu angelegt wurde (es bezöge sich sonst auf Personen, die es dann nicht mehr gibt).
 * Einstellungen, Menüs und der Stand der Begrüßung bleiben.
 */
export function beispieldatenSetzen(an: boolean) {
  schreibe((g) => {
    // Was man bei „Wer bist du?“ selbst eingetragen hat (Name, Klasse der Testpersonen), bleibt: Die Testpersonen gibt es in beiden Fassungen
    const selbst = Object.fromEntries(Object.entries(g.aenderungen.personen ?? {}).filter(([id]) => g.angegeben?.includes(id)))
    return { ...g, aenderungen: Object.keys(selbst).length ? { personen: selbst } : {}, neu: {}, geloescht: {}, entwuerfe: {}, nurSchueler: false, plattform: { ...g.plattform, beispieldaten: an } }
  })
}

/**
 * Konto pausieren (nur Plattform-Admin): immer mit Begründung. Die Person kann nichts mehr tun und ist für andere
 * nicht zu sehen, bis die Pause endet. Sie liest die Begründung auf dem Sperr-Bildschirm.
 */
export function personPausieren(id: string, grund: string, vonId: string) {
  const d = bestand()
  const p = personVon(d, id)
  const text = grund.trim()
  if (!p || !text || p.rollen.includes("plattform")) return
  schreibe((g) => protokolliere(aendere(g, "personen", id, { status: "pausiert", pause: { von: vonId, grund: text, am: jetztZeit() } }), vonId, `Konto von ${vollerName(p)} pausiert: ${text}`, [id]))
}

export function personFortsetzen(id: string, vonId: string) {
  const d = bestand()
  const p = personVon(d, id)
  if (!p || p.status !== "pausiert") return
  schreibe((g) => {
    const neu = melde(aendere(g, "personen", id, { status: "aktiv", pause: undefined }), id, "system", "Dein Konto ist wieder freigeschaltet.", "/profil")
    return protokolliere(neu, vonId, `Pause des Kontos von ${vollerName(p)} beendet`, [id])
  })
}

/** Nachricht in den Team-Chat. Die anderen Mitglieder bekommen (höchstens) einen ungelesenen Hinweis. */
export function teamNachrichtSenden(von: string, text: string) {
  const d = bestand()
  const inhalt = text.trim()
  if (!inhalt || !istTeamMitglied(d, von)) return
  const zeit = stempelNach(neueste(d.teamNachrichten.map((n) => n.zeit)))
  schreibe((g) => {
    let neu = fuegeHinzu(g, "teamNachrichten", { id: neueId("tn"), von, zeit, text: inhalt })
    for (const m of teamMitglieder(d)) {
      if (m.id === von) continue
      const href = m.rollen.includes("plattform") ? "/plattform/nachrichten" : "/team-chat"
      if (d.benachrichtigungen.some((b) => b.an === m.id && b.art === "team" && !b.gelesen)) continue
      neu = melde(neu, m.id, "team", `Neue Nachricht im Team-Chat „${d.plattform.teamChat.name}“.`, href)
    }
    return neu
  })
}

export function teamNachrichtLoeschen(id: string) {
  schreibe((g) => entferne(g, "teamNachrichten", id))
}

// ---------------------------------------------------------------------------
// Neuigkeiten des Plattform-Admins
// ---------------------------------------------------------------------------

export type NeuigkeitEingabe = Pick<Neuigkeit, "titel" | "text" | "bilder" | "an" | "wichtig">

const neuigkeitHref = (id: string) => `/neuigkeiten#${id}`
const neuigkeitHinweis = (n: Pick<Neuigkeit, "titel" | "wichtig">) => `${n.wichtig ? "Wichtig" : "Neuigkeit"}: ${n.titel}`

/**
 * Neuigkeit an alle (oder an die gewählten Rollen) senden: Sie steht ab sofort unter „Neuigkeiten“, und jede
 * Empfängerin und jeder Empfänger bekommt einen Hinweis bei der Glocke. Nur der Plattform-Admin darf senden.
 * Gibt die Zahl der Benachrichtigten zurück, oder null, wenn nichts gesendet wurde.
 */
export function neuigkeitSenden(vonId: string, e: NeuigkeitEingabe): number | null {
  const d = bestand()
  const titel = e.titel.trim()
  const text = e.text.trim()
  if (!personVon(d, vonId)?.rollen.includes("plattform") || !titel || !text) return null
  const n: Neuigkeit = { id: neueId("nk"), titel, text, bilder: e.bilder.slice(0, 3), von: vonId, am: jetztZeit(), an: e.an, wichtig: e.wichtig }
  const empfaenger = neuigkeitEmpfaenger(d, n).filter((p) => p.id !== vonId)
  schreibe((g) => empfaenger.reduce((acc, p) => melde(acc, p.id, "neuigkeit", neuigkeitHinweis(n), neuigkeitHref(n.id)), fuegeHinzu(g, "neuigkeiten", n)))
  return empfaenger.length
}

/** Text, Bilder oder „wichtig“ nachträglich ändern (es wird nicht noch einmal benachrichtigt; der Hinweis bei der Glocke bekommt den neuen Titel) */
export function neuigkeitAendern(id: string, vonId: string, e: Pick<NeuigkeitEingabe, "titel" | "text" | "bilder" | "wichtig">) {
  const d = bestand()
  const alt = d.neuigkeiten.find((n) => n.id === id)
  const titel = e.titel.trim()
  const text = e.text.trim()
  if (!alt || !personVon(d, vonId)?.rollen.includes("plattform") || !titel || !text) return false
  const hinweise = d.benachrichtigungen.filter((b) => b.art === "neuigkeit" && b.href === neuigkeitHref(id))
  schreibe((g) => hinweise.reduce((acc, b) => aendere(acc, "benachrichtigungen", b.id, { text: neuigkeitHinweis({ titel, wichtig: e.wichtig }) }), aendere(g, "neuigkeiten", id, { titel, text, bilder: e.bilder.slice(0, 3), wichtig: e.wichtig, geaendertAm: jetztZeit() })))
  return true
}

/** Neuigkeit löschen, samt den Hinweisen bei der Glocke (sonst führten sie ins Leere) */
export function neuigkeitLoeschen(id: string, vonId: string) {
  const d = bestand()
  if (!personVon(d, vonId)?.rollen.includes("plattform")) return
  const hinweise = d.benachrichtigungen.filter((b) => b.art === "neuigkeit" && b.href === neuigkeitHref(id))
  schreibe((g) => hinweise.reduce((acc, b) => entferne(acc, "benachrichtigungen", b.id), entferne(g, "neuigkeiten", id)))
}

/** Alle Neuigkeiten-Hinweise einer Person als gelesen markieren (beim Öffnen der Seite „Neuigkeiten“) */
export function neuigkeitenGelesen(personId: string) {
  const offene = bestand().benachrichtigungen.filter((b) => b.an === personId && b.art === "neuigkeit" && !b.gelesen)
  if (!offene.length) return
  schreibe((g) => offene.reduce((acc, b) => aendere(acc, "benachrichtigungen", b.id, { gelesen: true }), g))
}
