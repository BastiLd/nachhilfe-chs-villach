// Abfragen auf den Bestand: reine Funktionen ohne Speicher-Zugriff.
// Jeder Screen holt sich mit `useDaten()` den Bestand und fragt hier ab, was er braucht.
// So rechnen alle Screens gleich (Stunden, Zähler, „anstehend“), und nichts ist fest eingetippt.

import { stundenVorher, zertifikatArchiv } from "@/lib/beispiel"
import { kalenderwoche, minutenZwischen, montagVon, plusTage, schuljahrVon, schultag, type ISODatum, type Uhrzeit } from "@/lib/dates"
import { istUeberfaellig } from "@/lib/finanzen-daten"
import { absageGruende, datenAnfrageArten, DATENSCHUTZ_VERSION, identitaetsPruefungen, pruefungFuerPerson, SCHULE_ID, type Daten, type Kurs, type Nachricht, type Neuigkeit, type NeuigkeitGruppe, type Person, type Rolle, type Termin, type TutorProfil, type Unterhaltung } from "@/lib/modell"

// ---------------------------------------------------------------------------
// Personen und Namen
// ---------------------------------------------------------------------------

const personenIndex = new WeakMap<Daten, Map<string, Person>>()

export function personVon(d: Daten, id: string): Person | undefined {
  let index = personenIndex.get(d)
  if (!index) {
    index = new Map(d.personen.map((p) => [p.id, p]))
    personenIndex.set(d, index)
  }
  return index.get(id)
}

/** „Mag. Petra Url“ */
export function vollerName(p: Person | undefined) {
  if (!p) return "Unbekannt"
  return [p.titel, p.vorname, p.nachname].filter(Boolean).join(" ")
}

const hat = (p: Person | undefined, rolle: Rolle) => !!p && p.rollen.includes(rolle)

/**
 * Name, wie ihn eine andere Person sieht. Schüler ohne Tutor-Rolle erscheinen für Mitschüler
 * standardmäßig als „Vorname N.“ (Privatsphäre); Lehrpersonen und Verwaltung sehen den vollen Namen.
 */
export function nameFuer(d: Daten, id: string, betrachterId?: string) {
  const p = personVon(d, id)
  if (!p) return "Unbekannt"
  const betrachter = betrachterId ? personVon(d, betrachterId) : undefined
  // Voller Name: für sich selbst, für Lehrpersonen und Verwaltung, bei Erwachsenen und bei Tutorinnen und
  // Tutoren, die gerade in der Suche stehen (damit man sie findet). Wer pausiert, ist wieder abgekürzt.
  const voll = id === betrachterId || hat(betrachter, "lehrperson") || hat(betrachter, "schuladmin") || !hat(p, "schueler") || stehtInSuche(d, id)
  if (voll || !d.privatsphaere[id]?.nachnameKurz) return vollerName(p)
  return `${p.vorname} ${p.nachname.charAt(0)}.`
}

/** Steht diese Person gerade als Tutorin oder Tutor in der Suche (Rolle, aktives Profil, nicht pausiert, Eltern-Okay)? */
export function stehtInSuche(d: Daten, id: string) {
  const p = personVon(d, id)
  if (!p || !hat(p, "tutor") || p.status !== "aktiv") return false
  const profil = d.profile.find((x) => x.personId === id)
  return !!profil && !profil.pausiert && !elternOkOffen(d, id)
}

export function vornameVon(d: Daten, id: string) {
  return personVon(d, id)?.vorname ?? "Unbekannt"
}

export function klasseFuer(d: Daten, id: string, betrachterId?: string) {
  const p = personVon(d, id)
  if (!p?.klasse) return undefined
  if (id === betrachterId || d.privatsphaere[id]?.klasseZeigen !== false) return p.klasse
  const betrachter = betrachterId ? personVon(d, betrachterId) : undefined
  return hat(betrachter, "lehrperson") || hat(betrachter, "schuladmin") ? p.klasse : undefined
}

// ---------------------------------------------------------------------------
// Datenschutz: Kenntnisnahme und Zustimmung der Eltern
// ---------------------------------------------------------------------------

/** Hat diese Person die aktuelle Fassung der Datenschutz-Info bestätigt? */
export function kenntnisAktuell(d: Daten, personId: string) {
  return d.kenntnisnahme[personId]?.version === DATENSCHUTZ_VERSION
}

/**
 * Fehlt noch die Zustimmung der Erziehungsberechtigten? Gilt nur für Personen, die das Schulkonto als unter 14
 * kennzeichnet. An der CHS gibt es das nicht (alle sind 14 oder älter), und die App fragt auch nicht mehr nach dem
 * Alter: Die Regel ruht, bleibt aber für Schulen mit jüngeren Kindern. Solange die Zustimmung fehlt, kann man sich
 * umsehen, aber nicht buchen, schreiben, sich für Kurse anmelden oder sich als Tutor bewerben.
 */
export function elternOkOffen(d: Daten, personId: string) {
  const person = personVon(d, personId)
  if (!person || person.elternOk) return false
  return person.unter14 === true
}

/** Konto gesperrt (z. B. nach einer erledigten Löschung): Die Person kann nichts mehr tun und ist für andere nicht mehr da */
export function kontoGesperrt(d: Daten, personId: string) {
  const status = personVon(d, personId)?.status
  return status === "deaktiviert" || status === "pausiert"
}

/**
 * Darf diese Person gerade etwas Neues anstoßen (buchen, bestätigen, schreiben, sich anmelden, bewerben)?
 * Nein bei gesperrtem Konto und unter 14 ohne Zustimmung der Eltern. Ansehen und Absagen geht immer.
 */
export function darfHandeln(d: Daten, personId: string) {
  return !kontoGesperrt(d, personId) && !elternOkOffen(d, personId)
}

/** Gibt es für diese Person ein Zertifikat (Stunden in diesem oder einem früheren Schuljahr)? Auch ohne Tutor-Rolle. */
export function hatZertifikat(d: Daten, personId: string) {
  return zertifikate(d, personId).some((z) => z.minuten > 0)
}

// ---------------------------------------------------------------------------
// Tutoren
// ---------------------------------------------------------------------------

export function profilVon(d: Daten, personId: string): TutorProfil | undefined {
  return d.profile.find((p) => p.personId === personId)
}

/** Minuten eines Termins */
export const dauer = (t: { von: Uhrzeit; bis: Uhrzeit }) => minutenZwischen(t.von, t.bis)

/** Gegebene Nachhilfe eines Tutors in diesem Schuljahr (nur abgeschlossene Termine), in Minuten */
export function gegebeneMinuten(d: Daten, tutorId: string) {
  const jahr = schuljahrVon(d.heute)
  const aus = d.termine.filter((t) => t.tutorId === tutorId && t.status === "abgeschlossen" && schuljahrVon(t.datum) === jahr).reduce((s, t) => s + dauer(t), 0)
  // Die Stunden aus der Zeit davor sind Beispiele: Ohne Beispieldaten zählt nur, was wirklich stattgefunden hat
  return aus + (d.plattform.beispieldaten ? (stundenVorher[tutorId] ?? 0) : 0)
}

export type TutorEintrag = { person: Person; profil: TutorProfil; minuten: number }

/** Alle Tutoren, die man buchen kann (aktiv, nicht pausiert) */
const tutorenCache = new WeakMap<Daten, TutorEintrag[]>()

/** Alle buchbaren Tutorinnen und Tutoren. Je Bestand nur einmal gerechnet: Die Einträge bleiben dieselben Objekte. */
export function tutorenListe(d: Daten): TutorEintrag[] {
  let liste = tutorenCache.get(d)
  if (!liste) {
    liste = d.profile
      .map((profil) => ({ profil, person: personVon(d, profil.personId) }))
      // Unter 14 ohne Zustimmung der Eltern ist auch ein Tutor-Profil nicht öffentlich (wie pausiert)
      // Ein Profil ohne Fach (Rolle direkt vergeben, noch nicht ausgefüllt) steht noch nicht in der Übersicht
      .filter((e): e is { profil: TutorProfil & { id: string }; person: Person } => !!e.person && e.person.status === "aktiv" && e.person.rollen.includes("tutor") && !e.profil.pausiert && e.profil.faecher.length > 0 && !elternOkOffen(d, e.person.id))
      .map((e) => ({ ...e, minuten: gegebeneMinuten(d, e.person.id) }))
    tutorenCache.set(d, liste)
  }
  return liste
}

export function tutorenProFach(d: Daten, fach: string) {
  return tutorenListe(d).filter((t) => t.profil.faecher.includes(fach)).length
}

// ---------------------------------------------------------------------------
// Termine
// ---------------------------------------------------------------------------

const nachZeit = (a: Termin, b: Termin) => (a.datum + a.von).localeCompare(b.datum + b.von)

export function istVorbei(t: Termin, heute: ISODatum) {
  return t.datum < heute
}

export type TerminGruppe = "anstehend" | "rueckmeldung" | "vergangen" | "abgesagt"

/** Wohin ein Termin gehört: kommt noch, wartet auf „Hat es stattgefunden?“, ist vorbei oder wurde abgesagt */
export function terminGruppe(t: Termin, heute: ISODatum): TerminGruppe {
  if (t.status === "storniert" || t.status === "abgelehnt") return "abgesagt"
  if (t.status === "abgeschlossen" || t.status === "ausgefallen") return "vergangen"
  if (istVorbei(t, heute)) return t.status === "bestaetigt" ? "rueckmeldung" : "abgesagt" // unbeantwortete Anfrage ist verfallen
  return "anstehend"
}

/** Termine einer Person in einer Rolle, früheste zuerst */
export function termineAls(d: Daten, personId: string, rolle: "schueler" | "tutor") {
  return d.termine.filter((t) => (rolle === "schueler" ? t.schuelerId : t.tutorId) === personId).sort(nachZeit)
}

export function termineVon(d: Daten, personId: string) {
  return d.termine.filter((t) => t.schuelerId === personId || t.tutorId === personId).sort(nachZeit)
}

/** Meine Rolle in einem Termin */
export function rolleIn(t: Termin, personId: string): "schueler" | "tutor" {
  return t.tutorId === personId ? "tutor" : "schueler"
}

/** Die andere Person des Termins */
export function gegenueber(t: Termin, personId: string) {
  return t.tutorId === personId ? t.schuelerId : t.tutorId
}

/** Kommende Termine (bestätigt oder noch offen), früheste zuerst */
export function anstehende(d: Daten, personId: string, rollen: ("schueler" | "tutor")[] = ["schueler", "tutor"]) {
  return termineVon(d, personId).filter((t) => rollen.includes(rolleIn(t, personId)) && terminGruppe(t, d.heute) === "anstehend")
}

/** Offene Anfragen an mich als Tutor */
export function anfragenAn(d: Daten, tutorId: string) {
  return termineAls(d, tutorId, "tutor").filter((t) => t.status === "angefragt" && !istVorbei(t, d.heute))
}

/** Vergangene bestätigte Termine, bei denen meine Rückmeldung fehlt */
export function rueckmeldungOffen(d: Daten, personId: string, rolle?: "schueler" | "tutor") {
  return termineVon(d, personId).filter((t) => {
    const r = rolleIn(t, personId)
    if (rolle && r !== rolle) return false
    return t.status === "bestaetigt" && istVorbei(t, d.heute) && (r === "tutor" ? t.rueckmeldungTutor : t.rueckmeldungSchueler) === "offen"
  })
}

/** Tutoren, bei denen ich schon war oder gebucht habe */
export function meineTutoren(d: Daten, schuelerId: string): TutorEintrag[] {
  const ids = new Set(termineAls(d, schuelerId, "schueler").filter((t) => t.status === "abgeschlossen" || t.status === "bestaetigt").map((t) => t.tutorId))
  return tutorenListe(d).filter((t) => ids.has(t.person.id))
}

export type SchuelerEintrag = { person: Person; faecher: string[]; termine: number; minuten: number; naechster?: Termin }

/** Schüler, die ich als Tutor betreue (mit Zahlen aus den Terminen) */
export function meineSchueler(d: Daten, tutorId: string): SchuelerEintrag[] {
  const nach = new Map<string, Termin[]>()
  for (const t of termineAls(d, tutorId, "tutor")) {
    if (t.status === "abgelehnt" || t.status === "storniert" || t.status === "angefragt") continue
    nach.set(t.schuelerId, [...(nach.get(t.schuelerId) ?? []), t])
  }
  return [...nach.entries()]
    .map(([id, liste]) => {
      const fertig = liste.filter((t) => t.status === "abgeschlossen")
      return {
        person: personVon(d, id)!,
        faecher: [...new Set(liste.map((t) => t.fach))],
        termine: fertig.length,
        minuten: fertig.reduce((s, t) => s + dauer(t), 0),
        naechster: liste.find((t) => t.status === "bestaetigt" && !istVorbei(t, d.heute)),
      }
    })
    .filter((e) => e.person)
    .sort((a, b) => b.minuten - a.minuten)
}

/** Ist dieser Zeitraum bei einer Person schon belegt (bestätigt oder angefragt)? */
/**
 * Hat die Person zu dieser Zeit schon etwas? Zählt laufende Termine (bei einem Gegenvorschlag auch die
 * vorgeschlagene Zeit) und Förderkurse, die sie hält oder für die sie angemeldet ist.
 */
export function istBelegt(d: Daten, personId: string, datum: ISODatum, von: Uhrzeit, bis: Uhrzeit, ausser?: string) {
  const trifft = (x: { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit }) => x.datum === datum && x.von < bis && von < x.bis
  const beiTermin = termineVon(d, personId).some(
    (t) => t.id !== ausser && (t.status === "bestaetigt" || t.status === "angefragt" || t.status === "gegenvorschlag") && (trifft(t) || (t.gegenvorschlag ? trifft(t.gegenvorschlag) : false))
  )
  if (beiTermin) return true
  return d.kurse.some(
    (k) =>
      k.status === "aktiv" &&
      (k.lehrpersonId === personId || d.anmeldungen.some((a) => a.kursId === k.id && a.schuelerId === personId && a.status === "angemeldet")) &&
      k.termine.some((t) => !t.abgesagt && trifft(t))
  )
}

// ---------------------------------------------------------------------------
// Zertifikat
// ---------------------------------------------------------------------------

export type ZertifikatDaten = { schuljahr: string; minuten: number; termine: number; faecher: string[]; laeuft: boolean }

export function zertifikate(d: Daten, tutorId: string): ZertifikatDaten[] {
  const jahr = schuljahrVon(d.heute)
  const fertig = d.termine.filter((t) => t.tutorId === tutorId && t.status === "abgeschlossen" && schuljahrVon(t.datum) === jahr)
  const aktuell: ZertifikatDaten = {
    schuljahr: jahr,
    minuten: fertig.reduce((s, t) => s + dauer(t), 0),
    termine: fertig.length,
    faecher: [...new Set(fertig.map((t) => t.fach))],
    laeuft: true,
  }
  return [aktuell, ...(d.plattform.beispieldaten ? (zertifikatArchiv[tutorId] ?? []) : []).map((z) => ({ ...z, laeuft: false }))]
}

// ---------------------------------------------------------------------------
// Nachrichten
// ---------------------------------------------------------------------------

export type ChatEintrag = { unterhaltung: Unterhaltung; partnerId: string; letzte?: Nachricht; ungelesen: number }

export function nachrichtenIn(d: Daten, unterhaltungId: string) {
  return d.nachrichten.filter((n) => n.unterhaltungId === unterhaltungId).sort((a, b) => a.zeit.localeCompare(b.zeit))
}

/**
 * Meine Unterhaltungen, die neueste zuerst. Gerade begonnene (noch ohne Nachricht) stehen ganz oben,
 * aber nur bei der Person, die sie begonnen hat: Die andere Seite sieht keinen leeren Chat.
 */
export function unterhaltungenVon(d: Daten, personId: string): ChatEintrag[] {
  return d.unterhaltungen
    .filter((u) => u.teilnehmer.includes(personId))
    .filter((u) => u.begonnenVon === undefined || u.begonnenVon === personId || d.nachrichten.some((n) => n.unterhaltungId === u.id))
    .map((u) => {
      const liste = nachrichtenIn(d, u.id)
      const gelesen = u.gelesenBis[personId] ?? ""
      return {
        unterhaltung: u,
        partnerId: u.teilnehmer.find((t) => t !== personId) ?? personId,
        letzte: liste.at(-1),
        ungelesen: liste.filter((n) => n.von !== personId && n.zeit > gelesen).length,
      }
    })
    .sort((a, b) => (b.letzte?.zeit ?? "9").localeCompare(a.letzte?.zeit ?? "9"))
}

export function ungelesenGesamt(d: Daten, personId: string) {
  return unterhaltungenVon(d, personId).reduce((s, c) => s + c.ungelesen, 0)
}

/** Darf `von` eine neue Unterhaltung mit `an` beginnen? (Privatsphäre-Einstellung der angeschriebenen Person) */
export function darfSchreiben(d: Daten, von: string, an: string) {
  const ziel = personVon(d, an)
  const absender = personVon(d, von)
  if (!ziel || !absender || von === an) return false
  if (d.unterhaltungen.some((u) => u.teilnehmer.includes(von) && u.teilnehmer.includes(an))) return true
  // Lehrpersonen und Verwaltung sind immer erreichbar und dürfen dienstlich schreiben
  if (!ziel.rollen.includes("schueler") || !absender.rollen.includes("schueler")) return true
  const regel = d.privatsphaere[an]?.werDarfSchreiben ?? "termin"
  if (regel === "niemand") return false
  if (regel === "schule") return true
  // Tutoren müssen für Anfragen erreichbar sein; sonst nur Personen mit gemeinsamem Termin
  if (ziel.rollen.includes("tutor")) return true
  return d.termine.some((t) => (t.schuelerId === von && t.tutorId === an) || (t.schuelerId === an && t.tutorId === von))
}

// ---------------------------------------------------------------------------
// Förderkurse
// ---------------------------------------------------------------------------

export function kursBelegung(d: Daten, kursId: string) {
  const liste = d.anmeldungen.filter((a) => a.kursId === kursId)
  return { angemeldet: liste.filter((a) => a.status === "angemeldet").length, warteliste: liste.filter((a) => a.status === "warteliste").length }
}

export function naechsterKursTermin(k: Kurs, heute: ISODatum) {
  return k.termine.find((t) => t.datum >= heute && !t.abgesagt)
}

/** Kurse, die eine Schülerin oder ein Schüler sehen darf (eigene Klasse oder alle Klassen), noch nicht vorbei */
/**
 * Ab wann Schülerinnen und Schüler einen Kurs sehen: so viele Tage vor dem ersten Termin, wie die Schule
 * unter „Regeln“ eingestellt hat. Läuft der Kurs schon, ist er sichtbar.
 */
export function kursSichtbarAb(d: Daten, k: Pick<Kurs, "termine">): ISODatum {
  return kursSichtbarTag(k, d.einstellungen.regeln.kurseSichtbarTage) ?? d.heute
}

/** Dasselbe als Rechnung ohne Bestand (für das Kurs-Formular): Ohne Termin gibt es keinen Tag. */
export function kursSichtbarTag(k: Pick<Kurs, "termine">, tageVorher: number): ISODatum | undefined {
  const erster = k.termine.map((t) => t.datum).sort()[0]
  return erster ? plusTage(erster, -tageVorher) : undefined
}

const fuerKlasse = (d: Daten, k: Kurs, personId: string) => {
  const klasse = personVon(d, personId)?.klasse
  return k.klassen.length === 0 || (!!klasse && k.klassen.includes(klasse))
}

/**
 * Kurse für die Klasse dieser Person, die es schon gibt, die sie aber noch nicht sieht: nur die Tage,
 * ab denen sie erscheinen (aufsteigend). Titel und Lehrperson bleiben bis dahin verborgen.
 */
export function kurseGeplantFuer(d: Daten, personId: string): ISODatum[] {
  return d.kurse
    .filter(
      (k) =>
        k.status === "aktiv" &&
        fuerKlasse(d, k, personId) &&
        k.termine.some((t) => t.datum >= d.heute) &&
        kursSichtbarAb(d, k) > d.heute &&
        !d.anmeldungen.some((a) => a.kursId === k.id && a.schuelerId === personId)
    )
    .map((k) => kursSichtbarAb(d, k))
    .sort()
}

/** Kurse, die diese Person sehen kann: für ihre Klasse, noch nicht vorbei, schon sichtbar (oder sie ist angemeldet) */
export function kurseFuerSchueler(d: Daten, personId: string) {
  return d.kurse.filter(
    (k) =>
      k.status === "aktiv" &&
      fuerKlasse(d, k, personId) &&
      k.termine.some((t) => t.datum >= d.heute) &&
      (kursSichtbarAb(d, k) <= d.heute || d.anmeldungen.some((a) => a.kursId === k.id && a.schuelerId === personId))
  )
}

export function meineAnmeldung(d: Daten, kursId: string, personId: string) {
  return d.anmeldungen.find((a) => a.kursId === kursId && a.schuelerId === personId)
}

// ---------------------------------------------------------------------------
// Kalender
// ---------------------------------------------------------------------------

export type KalenderEintrag = {
  id: string
  datum: ISODatum
  von: Uhrzeit
  bis: Uhrzeit
  titel: string
  fach: string
  art: "termin" | "unterricht" | "kurs" | "anfrage"
  ort: string
  href: string
}

/** Alles, was bei einer Person im Kalender steht: Nachhilfe, eigene Stunden als Tutor, Förderkurse */
export function kalenderEintraege(d: Daten, personId: string): KalenderEintrag[] {
  const aus: KalenderEintrag[] = []
  for (const t of termineVon(d, personId)) {
    if (t.status !== "bestaetigt" && t.status !== "angefragt" && t.status !== "abgeschlossen" && t.status !== "gegenvorschlag") continue
    const tutor = rolleIn(t, personId) === "tutor"
    const andere = vornameVon(d, gegenueber(t, personId))
    const offen = t.status === "angefragt" || t.status === "gegenvorschlag"
    // Bei einem Gegenvorschlag zählt die vorgeschlagene Zeit (die alte ist damit vom Tisch)
    const zeit = t.status === "gegenvorschlag" && t.gegenvorschlag ? t.gegenvorschlag : t
    aus.push({
      id: t.id,
      datum: zeit.datum,
      von: zeit.von,
      bis: zeit.bis,
      fach: t.fach,
      // Solange nichts bestätigt ist, steht das auch so da
      titel:
        t.status === "gegenvorschlag"
          ? tutor
            ? `Dein Zeitvorschlag an ${andere}`
            : `Zeitvorschlag von ${andere}`
          : offen
            ? tutor
              ? `Anfrage von ${andere}`
              : `Anfrage an ${andere}`
            : tutor
              ? `Du unterrichtest ${andere}`
              : `${t.fach} bei ${andere}`,
      art: offen ? "anfrage" : tutor ? "unterricht" : "termin",
      ort: t.ort === "online" ? "Online" : (t.raum ?? "Vor Ort, Raum folgt"),
      href: tutor ? "/sessions" : "/buchungen",
    })
  }
  const kurse = d.kurse.filter((k) => k.status === "aktiv" && (k.lehrpersonId === personId || d.anmeldungen.some((a) => a.kursId === k.id && a.schuelerId === personId && a.status === "angemeldet")))
  for (const k of kurse) {
    for (const t of k.termine) {
      if (t.abgesagt) continue
      aus.push({
        id: `${k.id}-${t.datum}`,
        datum: t.datum,
        von: t.von,
        bis: t.bis,
        fach: k.fach,
        titel: k.titel,
        art: "kurs",
        ort: k.raum,
        href: k.lehrpersonId === personId ? "/lehrer/kurse" : "/kurse",
      })
    }
  }
  return aus.sort((a, b) => (a.datum + a.von).localeCompare(b.datum + b.von))
}

// ---------------------------------------------------------------------------
// Benachrichtigungen und Zähler
// ---------------------------------------------------------------------------

/** Benachrichtigungen einer Person, die neueste zuerst (bei gleicher Uhrzeit die später angelegte) */
/**
 * Text einer Benachrichtigung so, wie diese Person Namen sehen darf. Ein Text wird beim Anlegen geschrieben;
 * ändert sich später, wie jemand heißen darf (z. B. nach dem Ende der Tutor-Rolle „Jakob W.“), gilt hier die
 * Regel von jetzt (dieselbe wie überall sonst, siehe nameFuer).
 */
export function benachrichtigungText(d: Daten, text: string, ich: string) {
  let aus = text
  for (const p of d.personen) {
    const voll = `${p.vorname} ${p.nachname}`
    if (!aus.includes(voll)) continue
    const sichtbar = nameFuer(d, p.id, ich)
    if (sichtbar !== vollerName(p)) aus = aus.split(voll).join(sichtbar)
  }
  return aus
}

export function benachrichtigungenVon(d: Daten, personId: string) {
  return d.benachrichtigungen
    .filter((b) => b.an === personId)
    .reverse()
    .sort((a, b) => b.zeit.localeCompare(a.zeit))
}

/** Was in der Verwaltung auf eine Entscheidung wartet */
export function adminOffen(d: Daten) {
  return {
    bewerbungen: d.bewerbungen.filter((b) => b.status === "offen" || b.status === "rueckfrage").length,
    /** Stufe 1: Blätter erstellt, aber noch nicht unterschrieben gesendet (nur zur Information) */
    blaetter: d.bewerbungen.filter((b) => b.status === "blatt").length,
    faelle: d.faelle.filter((f) => f.status === "offen").length,
    datenAnfragen: d.datenAnfragen.filter((a) => a.status === "offen").length,
    meldungen: d.meldungen.filter((m) => m.status === "offen").length,
  }
}

/** Rote Zähler im Menü, je Adresse. Immer aus dem Bestand gerechnet. */
export function zaehler(d: Daten, personId: string): Record<string, number> {
  const offen = adminOffen(d)
  const ungelesen = ungelesenGesamt(d, personId)
  return {
    "/sessions": anfragenAn(d, personId).length + rueckmeldungOffen(d, personId, "tutor").length,
    "/buchungen": rueckmeldungOffen(d, personId, "schueler").length + termineAls(d, personId, "schueler").filter((t) => t.status === "gegenvorschlag" && !istVorbei(t, d.heute)).length,
    "/nachrichten": ungelesen,
    "/lehrer/nachrichten": ungelesen,
    "/admin/nachrichten": ungelesen + offen.meldungen,
    "/admin/bewerbungen": offen.bewerbungen,
    "/sv": offen.bewerbungen,
    "/plattform/freigaben": offen.bewerbungen,
    "/admin/nicht-erschienen": offen.faelle,
    "/neuigkeiten": neuigkeitenUngelesen(d, personId).length,
    "/admin/datenanfragen": offen.datenAnfragen,
    "/sv/datenanfragen": offen.datenAnfragen,
    "/plattform/datenanfragen": offen.datenAnfragen,
    // Finanzen: bei der Schule ihre offenen Rechnungen, bei der Plattform überfällige Rechnungen und Anfragen
    "/admin/finanzen": d.rechnungen.filter((r) => r.schuleId === SCHULE_ID && r.status === "offen").length,
    "/plattform/finanzen": d.rechnungen.filter((r) => r.status === "angefragt" || istUeberfaellig(r, d.heute)).length,
  }
}

// ---------------------------------------------------------------------------
// Kennzahlen der Verwaltung
// ---------------------------------------------------------------------------

/**
 * Alle Termine nach Status (für den Ring). Zählt wie die Seite „Sessions“: Jeder Termin steht in genau
 * einer Gruppe, die Summe ist also dieselbe. Anfragen, deren Tag vorbei ist, gelten als verfallen (abgesagt).
 */
export function statusVerteilung(d: Daten) {
  const zahl = (f: (t: Termin) => boolean) => d.termine.filter(f).length
  const offen = (t: Termin) => t.status === "angefragt" || t.status === "gegenvorschlag"
  const verfallen = (t: Termin) => offen(t) && (t.gegenvorschlag?.datum ?? t.datum) < d.heute
  // Reihenfolge = Farben im Ring: angefragt orange, bestätigt grün, abgesagt rot, wie bei den Status-Schildern
  return [
    { key: "abgeschlossen", label: "Abgeschlossen", wert: zahl((t) => t.status === "abgeschlossen") },
    { key: "angefragt", label: "Angefragt", wert: zahl((t) => offen(t) && !verfallen(t)) },
    { key: "geplant", label: "Bestätigt", wert: zahl((t) => t.status === "bestaetigt") },
    { key: "storniert", label: "Abgesagt oder ausgefallen", wert: zahl((t) => t.status === "storniert" || t.status === "abgelehnt" || t.status === "ausgefallen" || verfallen(t)) },
  ]
}

/** Anteil abgesagter Termine an allen Terminen, die schon stattfinden sollten */
export function stornoQuote(d: Daten) {
  const faellig = d.termine.filter((t) => t.datum <= d.heute && t.status !== "angefragt" && t.status !== "abgelehnt")
  const abgesagt = faellig.filter((t) => t.status === "storniert").length
  return { abgesagt, faellig: faellig.length, quote: faellig.length ? abgesagt / faellig.length : 0 }
}

/** Termine pro Woche (bestätigt oder abgeschlossen): die letzten `zurueck` Wochen bis zur laufenden */
export function terminProWoche(d: Daten, zurueck = 5) {
  const montag = montagVon(schultag(d.heute, 0))
  return Array.from({ length: zurueck + 1 }, (_, i) => {
    const start = plusTage(montag, (i - zurueck) * 7)
    const ende = plusTage(start, 6)
    return {
      label: `KW ${kalenderwoche(start)}`,
      wert: d.termine.filter((t) => t.datum >= start && t.datum <= ende && (t.status === "bestaetigt" || t.status === "abgeschlossen")).length,
    }
  })
}

export function nutzerZahlen(d: Daten) {
  const aktiv = d.personen.filter((p) => p.status !== "deaktiviert")
  const mit = (r: Rolle) => aktiv.filter((p) => p.rollen.includes(r)).length
  const woche = schultag(d.heute, -5)
  const aktiveTutoren = new Set(d.termine.filter((t) => t.datum >= woche && t.datum <= plusTage(d.heute, 7) && (t.status === "bestaetigt" || t.status === "abgeschlossen")).map((t) => t.tutorId))
  return { gesamt: aktiv.length, schueler: mit("schueler"), tutoren: mit("tutor"), lehrpersonen: mit("lehrperson"), admins: mit("schuladmin"), aktiveTutoren: aktiveTutoren.size }
}

export function eigeneSchule(d: Daten) {
  return d.schulen.find((s) => s.id === SCHULE_ID)!
}

// ---------------------------------------------------------------------------
// Datenschutz: Was ist über eine Person gespeichert?
// ---------------------------------------------------------------------------

/**
 * Alles, was zu einer Person gespeichert ist (Auskunft nach Art. 15 und „Daten mitnehmen“ nach Art. 20 DSGVO).
 * Eine Auskunft muss vollständig sein, deshalb steht hier wirklich alles: Konto samt Schul-Adresse und
 * Zustimmung der Eltern, Tutor-Profil, Figur, Profilfoto, Einstellungen, Kenntnisnahme, Termine mit der eigenen
 * Rückmeldung, der eigenen Absage und der eigenen Zeit im Session-Raum, Klärungsfälle zu den eigenen
 * Terminen, Förderkurse (besucht und geleitet), eigene Nachrichten, eigene Meldungen, Blockierungen,
 * Benachrichtigungen, Bewerbungen, Datenanfragen und (bei der Verwaltung) die eigenen Einträge im Protokoll.
 * Die Datei zum Mitnehmen enthält genau dasselbe. Nur die eigene Kleidung der Figur von vor einem Outfit
 * liegt nicht im Bestand, sondern direkt im Browser: Die fügt `datenPaket()` in profil.tsx hinzu.
 *
 * `fuer = "verwaltung"` lässt alles weg, was die Verwaltung nicht sehen darf, und zwar schon hier in den
 * Daten und nicht erst in der Anzeige: Wortlaut und Zeitpunkt von Nachrichten, mit wem jemand schreibt,
 * Themen, den Grund einer Absage, die Zeit im Session-Raum, die Privatsphäre-Einstellungen, wen jemand
 * blockiert hat und die Texte der Benachrichtigungen (daraus ginge hervor, wer mit wem schreibt). Diese
 * Listen sind dann leer; es bleiben nur die Zahlen unter `zahlen`.
 */
export function meineDaten(d: Daten, personId: string, fuer: "person" | "verwaltung" = "person") {
  const mitInhalt = fuer === "person"
  const p = personVon(d, personId)
  const brauchtEltern = p?.unter14 === true
  const andere = (u: Unterhaltung) => u.teilnehmer.find((t) => t !== personId) ?? personId
  // Dieselben Unterhaltungen wie in der eigenen Liste: Ein leerer Chat, den jemand anderer begonnen hat, zählt nicht
  const chats = unterhaltungenVon(d, personId).map((c) => ({ unterhaltung: c.unterhaltung, eigene: nachrichtenIn(d, c.unterhaltung.id).filter((n) => n.von === personId) }))
  const blockiert = d.unterhaltungen.filter((u) => u.blockiertVon === personId)
  const glocke = benachrichtigungenVon(d, personId)
  const termine = termineVon(d, personId)
  const terminIds = new Set(termine.map((t) => t.id))
  return {
    hinweis: "Design-Prototyp: Alle Angaben sind Beispieldaten und liegen nur in diesem Browser.",
    erstelltAm: d.heute,
    fuer,
    person: p
      ? {
          name: vollerName(p),
          klasse: p.klasse ?? null,
          schulAdresse: p.email ?? null,
          rollen: p.rollen,
          status: p.status,
          zustimmungEltern: brauchtEltern ? (p.elternOk ? "liegt vor" : "fehlt noch") : "nicht nötig",
        }
      : null,
    tutorProfil: profilVon(d, personId) ?? null,
    avatar: d.avatare[personId] ?? "Beispiel-Avatar (nicht geändert)",
    // Profilfoto: ob es eins gibt, woher, und ob andere es gerade sehen (die Schule kann Fotos ausschalten).
    // Das Bild selbst nur für die Person (zum Mitnehmen); die Verwaltung erfährt hier nur, DASS es eins gibt.
    profilfoto: {
      vorhanden: !!p?.foto,
      herkunft: !p?.foto ? null : p.foto.startsWith("data:") ? "selbst hochgeladen" : "Beispielfoto",
      sichtbar: !!p?.foto && d.einstellungen.datenschutz.fotosErlaubt && p.status !== "deaktiviert" && !elternOkOffen(d, personId),
      bild: mitInhalt ? (p?.foto ?? null) : null,
    },
    privatsphaere: mitInhalt ? (d.privatsphaere[personId] ?? null) : null,
    kenntnisnahmeDatenschutz: d.kenntnisnahme[personId] ?? null,
    /** Zahlen, die beide Fassungen haben (für die Verwaltung das Einzige zu Nachrichten, Glocke und Blockierungen) */
    zahlen: {
      termine: termine.length,
      unterhaltungen: chats.length,
      eigeneNachrichten: chats.reduce((s, c) => s + c.eigene.length, 0),
      benachrichtigungen: glocke.length,
      blockiertePersonen: blockiert.length,
    },
    termine: termine.map((t) => {
      const rolle = rolleIn(t, personId)
      // Nur die eigene Absage: Die der anderen Person gehört zu deren Daten
      const absage = t.absage && t.absage.von === rolle ? t.absage : undefined
      return {
        datum: t.datum,
        zeit: `${t.von}–${t.bis}`,
        fach: t.fach,
        rolle: rolle === "tutor" ? "Tutor" : "Schüler",
        mit: nameFuer(d, gegenueber(t, personId), personId),
        ort: t.ort,
        raum: t.raum ?? null,
        status: t.status,
        thema: mitInhalt ? (t.thema ?? null) : null,
        meineRueckmeldung: rolle === "tutor" ? t.rueckmeldungTutor : t.rueckmeldungSchueler,
        meineAbsage: absage ? { grund: mitInhalt ? absageGruende[absage.grund] : null, am: absage.am, kurzfristig: absage.kurzfristig } : null,
        // Älter als 14 Tage gibt es die Minuten gar nicht mehr (siehe baueDaten im Speicher)
        minutenImSessionRaum: mitInhalt && t.raumMinuten ? t.raumMinuten[rolle === "tutor" ? "tutor" : "schueler"] : null,
      }
    }),
    klaerungsfaelle: d.faelle
      .filter((f) => terminIds.has(f.terminId))
      .map((f) => {
        const t = termine.find((x) => x.id === f.terminId)!
        return {
          termin: `${t.fach} am ${t.datum}, ${t.von}–${t.bis}`,
          status: f.status === "offen" ? "offen" : "geklärt",
          entscheidung: f.entscheidung === "stattgefunden" ? "hat stattgefunden" : f.entscheidung === "ausgefallen" ? "hat nicht stattgefunden" : null,
          rueckfrageAm: f.rueckfrageAm ?? null,
          entschiedenAm: f.entschiedenAm ?? null,
        }
      }),
    foerderkurse: d.anmeldungen.filter((a) => a.schuelerId === personId).map((a) => ({ kurs: d.kurse.find((k) => k.id === a.kursId)?.titel ?? a.kursId, status: a.status, seit: a.am })),
    geleiteteFoerderkurse: d.kurse.filter((k) => k.lehrpersonId === personId).map((k) => ({ titel: k.titel, fach: k.fach, raum: k.raum, plaetze: k.plaetze, termine: k.termine.length, status: k.status })),
    // Nur die eigenen Nachrichten: Die der anderen Person gehören zu deren Daten
    nachrichten: mitInhalt
      ? chats.map((c) => ({
          mit: nameFuer(d, andere(c.unterhaltung), personId),
          eigeneNachrichten: c.eigene.map((n) => ({ zeit: n.zeit, text: n.text, datei: n.datei ?? null })),
        }))
      : [],
    gemeldeteNachrichten: d.meldungen.filter((m) => m.von === personId).map((m) => ({ am: m.am, grund: m.grund, status: m.status })),
    blockiertePersonen: mitInhalt ? blockiert.map((u) => nameFuer(d, andere(u), personId)) : [],
    benachrichtigungen: mitInhalt ? glocke.map((b) => ({ zeit: b.zeit, text: b.text, gelesen: b.gelesen })) : [],
    bewerbungen: d.bewerbungen
      .filter((b) => b.personId === personId)
      .map((b) => ({
        angelegtAm: b.angelegtAm,
        eingereichtAm: b.eingereichtAm ?? null,
        status: b.status,
        faecher: b.faecher,
        // Welche Lehrperson für welches Fach genannt ist und ob das unterschriebene Blatt schon hochgeladen wurde
        blaetter: b.blaetter.map((x) => ({ lehrperson: x.lehrperson, faecher: x.faecher, hochgeladenAm: x.upload?.am ?? null, datei: x.upload?.name ?? null })),
        sprachen: b.sprachen,
        beschreibung: b.beschreibung,
        freieZeiten: b.freieZeiten.map((z) => `${z.tag} ${z.von}–${z.bis}`),
        // Wer geschrieben hat, in Worten statt als interne Kennung
        verlauf: b.verlauf.map((v) => ({ von: v.von === personId ? "du" : "Schülervertretung oder Verwaltung", text: v.text, zeit: v.zeit })),
        begruendung: b.begruendung ?? null,
        entschiedenAm: b.entschiedenAm ?? null,
      })),
    datenAnfragen: d.datenAnfragen
      .filter((a) => a.personId === personId)
      .map((a) => ({
        art: a.art,
        name: datenAnfrageArten[a.art],
        am: a.am,
        status: a.status,
        notiz: a.notiz ?? null,
        // Die Person liest nur, DASS geprüft wurde; wie genau, steht bei der Verwaltung
        pruefung: !a.pruefung ? null : mitInhalt ? pruefungFuerPerson(a.art) : identitaetsPruefungen[a.pruefung],
        erledigtAm: a.erledigtAm ?? null,
      })),
    // Eigene Einträge und alle, die mich betreffen (Entscheidungen der Verwaltung über mich)
    protokollEintraege: d.protokoll
      .filter((e) => e.wer === personId || e.betrifft?.includes(personId))
      .map((e) => ({ zeit: e.zeit, von: e.wer === personId ? "du" : "Verwaltung", was: e.was })),
    // Meldungen zu meinen Nachrichten: Datum, Grund, Stand. Wer gemeldet hat, bleibt geschützt (Art. 15 Abs. 4 DSGVO)
    meldungenZuMeinenNachrichten: mitInhalt
      ? d.meldungen
          .filter((m) => d.nachrichten.find((n) => n.id === m.nachrichtId)?.von === personId)
          .map((m) => ({ am: m.am, grund: m.grund, status: m.status === "offen" ? "wird geprüft" : "erledigt" }))
      : [],
  }
}

// ---------------------------------------------------------------------------
// Neuigkeiten des Plattform-Admins
// ---------------------------------------------------------------------------

export const neuigkeitGruppen: Record<NeuigkeitGruppe, string> = { schueler: "Schüler und Tutoren", sv: "Schülervertretung", lehrperson: "Lehrpersonen", schuladmin: "Schuladmins" }

/** Bekommt diese Person die Neuigkeit? Leere Liste = alle. Der Plattform-Admin sieht immer alle. */
export function bekommtNeuigkeit(p: Person, n: Pick<Neuigkeit, "an">) {
  if (p.rollen.includes("plattform") || n.an.length === 0) return true
  return n.an.some((g) => (g === "schueler" ? p.rollen.includes("schueler") || p.rollen.includes("tutor") : p.rollen.includes(g)))
}

/** Alle Neuigkeiten, die diese Person sieht, neueste zuerst */
export function neuigkeitenFuer(d: Daten, personId: string): Neuigkeit[] {
  const p = personVon(d, personId)
  if (!p) return []
  return d.neuigkeiten.filter((n) => bekommtNeuigkeit(p, n)).sort((a, b) => b.am.localeCompare(a.am))
}

/** Wer eine Neuigkeit bekommt (aktive Konten), für „An 312 Personen senden“ */
export function neuigkeitEmpfaenger(d: Daten, n: Pick<Neuigkeit, "an">): Person[] {
  return d.personen.filter((p) => p.status === "aktiv" && bekommtNeuigkeit(p, n))
}

/** Kennungen der Neuigkeiten, die diese Person noch nicht gelesen hat (aus den Hinweisen bei der Glocke) */
export function neuigkeitenUngelesen(d: Daten, personId: string): string[] {
  return d.benachrichtigungen.filter((b) => b.an === personId && b.art === "neuigkeit" && !b.gelesen).map((b) => b.href.split("#")[1] ?? "")
}

/** „An alle“ oder die gewählten Gruppen als Text */
export function neuigkeitAnText(n: Pick<Neuigkeit, "an">) {
  return n.an.length === 0 ? "Alle" : n.an.map((g) => neuigkeitGruppen[g]).join(", ")
}
