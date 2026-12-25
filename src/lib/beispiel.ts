// Erfundene Beispieldaten. Alle Personen sind ausgedacht.
// Jedes Datum ist ein Abstand in Schultagen zu heute (0 = heute bzw. der nächste Schultag, −1 = der Schultag
// davor). So sehen die Beispiele an jedem Tag aktuell aus und widersprechen sich nicht zwischen den Screens.

import { tutoren as tutorVorlagen } from "@/lib/data"
import { istSchultag, plusTage, schulBasis, schultag, wochentagNr, type ISODatum, type Uhrzeit } from "@/lib/dates"
import { BEISPIEL_SEIT, beispielBezahltBis, rechnungenBeispiel } from "@/lib/finanzen-daten"
import { BEISPIEL_FOTOS } from "@/lib/fotos-beispiel"
import { OEFFENTLICH } from "@/lib/schloss"
import { regelnSeiteStandard } from "@/lib/seite"
import {
  SCHULE_ID,
  TESTPERSONEN,
  type Benachrichtigung, type Neuigkeit,
  type Bestaetigungsblatt,
  type Bewerbung,
  type DatenAnfrage,
  type Klaerungsfall,
  type Kurs,
  type KursAnmeldung,
  type KursTermin,
  type Meldung,
  type Nachricht,
  type Person,
  type PlattformEinstellungen,
  type ProtokollEintrag,
  type Sammlungen,
  type SchulEinstellungen,
  type Schule,
  type Termin,
  type TutorProfil,
  type Unterhaltung,
} from "@/lib/modell"

export type Grunddaten = { [K in keyof Sammlungen]: Sammlungen[K][] }

/**
 * (Beispiel-Ereignisse liegen höchstens am Vorabend: Ein Eintrag „heute, 08:03“ läge um 6:50 Uhr in der Zukunft.)
 *
 * Tag für etwas, das schon geschehen ist (Nachricht, Benachrichtigung, Protokoll): wie `schultag()`, aber
 * nie nach heute. Am Wochenende und in den Ferien ist „Schultag 0“ nämlich der NÄCHSTE Schultag. Der passt
 * für Termine, aber eine Nachricht aus der Zukunft würde hinter allem Neuen einsortiert.
 */
function geschehen(heute: ISODatum, n: number): ISODatum {
  const tag = schultag(heute, n)
  return tag > heute ? heute : tag
}

/** „Timo Kraßnig“ → „timo-krassnig“ */
export function personId(name: string) {
  return name
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "")
}

// Klassen, wie sie an der CHS heißen: Jahrgang, Buchstabe, Schulzweig (HW Wirtschaft, KMD Medien, HK Kunst).
// Die Liste lässt sich unter Verwaltung → Einstellungen → Klassen ändern.
const klassenListe = [
  "1AHW", "1BHW", "2AHW", "2BHW", "3AHW", "3BHW", "4AHW", "4BHW", "5AHW", "5BHW", "5CHW",
  "1AKMD", "1BKMD", "2AKMD", "2BKMD", "3AKMD", "3BKMD", "4AKMD", "4BKMD", "5AKMD", "5BKMD",
  "1AHK", "2AHK", "3AHK", "4AHK", "5AHK",
]

// Weitere Schülerinnen und Schüler, damit Listen und Kurse nicht leer wirken
const weitere = [
  "Lukas Brunner",
  "Emilia Hofer",
  "Simon Jost",
  "Katharina Wolf",
  "Fabian Unterweger",
  "Julia Rauter",
  "Dominik Messner",
  "Leonie Trattnig",
  "Maximilian Kohl",
  "Sarah Egger",
  "Florian Pucher",
  "Johanna Lexer",
  "Raphael Zechner",
  "Magdalena Auer",
  "Tim Oberrauner",
  "Elena Rossi",
  "Matteo Zanier",
  "Lisa Winkler",
  "Daniel Hude",
  "Nora Fleiß",
  "Philipp Mertel",
  "Ana Kovač",
  "Marko Horvat",
  "Theresa Lindner",
  "Julian Pacher",
  "Miriam Santner",
  "Stefan Ortner",
  "Alina Demir",
  "Kilian Truppe",
  "Vanessa Schmid",
  "Samuel Glantschnig",
  "Chiara Bianchi",
  "Jan Novak",
  "Helena Waldner",
  "Oskar Petutschnig",
  "Zoe Maier",
  "Benedikt Kerschbaumer",
  "Amelie Fuchs",
  "Jakob Rader",
  "Ida Lang",
]

/**
 * Endung der erfundenen Schul-Adressen. Bewusst keine echte Endung: Ein Knopf „In Teams schreiben“ darf bei einer
 * erfundenen Person nie bei einem echten Menschen landen. Das Muster ist wie an der CHS: nachname.vorname@…
 */
export const BEISPIEL_DOMAIN = "edu.chs.example"

function schueler(name: string, klasse: string, mehr: Partial<Person> = {}): Person {
  const [vorname, ...rest] = name.split(" ")
  const nachname = rest.join(" ")
  return { id: personId(name), vorname, nachname, klasse, email: `${personId(nachname)}.${personId(vorname)}@${BEISPIEL_DOMAIN}`, rollen: ["schueler"], status: "aktiv", ...mehr }
}

function lehrperson(titel: string, name: string, mehr: Partial<Person> = {}): Person {
  const [vorname, ...rest] = name.split(" ")
  const nachname = rest.join(" ")
  return {
    id: personId(name),
    titel,
    vorname,
    nachname,
    email: `${vorname.charAt(0).toLowerCase()}.${personId(nachname)}@chs.example`,
    rollen: ["lehrperson"],
    status: "aktiv",
    ...mehr,
  }
}

function personen(): Person[] {
  // Wer ein Beispielfoto hat, zeigt es standardmäßig (die Figur nur ohne Foto)
  return personenOhneFoto().map((p) => (BEISPIEL_FOTOS[p.id] ? { ...p, foto: BEISPIEL_FOTOS[p.id] } : p))
}

function personenOhneFoto(): Person[] {
  return [
    schueler("Lena Moser", "4AHK", { rollen: ["schueler", "tutor"] }),
    ...tutorVorlagen.map((t) => schueler(`${t.vorname} ${t.nachname}`, t.klasse, { rollen: ["schueler", "tutor"] })),
    schueler("Paul Hafner", "2AHW"),
    schueler("Selina Wutte", "1BKMD"),
    schueler("Nina Ressmann", "1AHW"),
    schueler("Timo Kraßnig", "1AHW"),
    schueler("Mia Lassnig", "3BKMD"),
    schueler("Jonas Mikl", "3AHW"),
    schueler("Lara Pirker", "2BKMD"),
    schueler("Ben Moritz", "3BKMD"),
    schueler("Clara Gasser", "2AHW"),
    schueler("Max Ebner", "1AHW"),
    schueler("Emil Winkler", "1AHW"),
    schueler("Moritz Egger", "1BKMD", { status: "eingeladen" }),
    // Der einzige echte Mensch hier: der Entwickler und Plattform-Admin (3. Stellvertreter in der SV)
    schueler("Bastian Klaus", "2BKMD", { rollen: ["schueler", "sv", "plattform"], email: "klaus.bastian@edu.chs-villach.at" }),
    // Erfundene SV-Mitglieder (die echten trägt der Plattform-Admin selbst ein)
    schueler("Marlene Hauser", "4AHW", { rollen: ["schueler", "sv"] }),
    schueler("Elif Kaya", "3AKMD", { rollen: ["schueler", "sv"] }),
    ...weitere.map((name, i) => schueler(name, klassenListe[i % klassenListe.length])),
    lehrperson("Mag.", "Petra Url"),
    lehrperson("Mag.", "Dieter Lackner"),
    lehrperson("Prof.", "Sarah Moritz"),
    lehrperson("Prof.", "Giulia Ferri"),
    lehrperson("Mag.", "Andrea Kofler", { rollen: ["lehrperson", "schuladmin"] }),
    lehrperson("", "Markus Rainer", { titel: undefined, rollen: ["schuladmin"] }),
  ]
}

function profile(heute: ISODatum): (TutorProfil & { id: string })[] {
  const lena: TutorProfil = {
    personId: "lena-moser",
    faecher: ["Mathematik", "Rechnungswesen"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung: "Ich rechne gern Schritt für Schritt vor und lasse dich dann selbst probieren. Bring deine Hausübung oder die letzte Schularbeit mit.",
    freieZeiten: [
      { tag: "Mo", von: "14:00", bis: "16:00" },
      { tag: "Mi", von: "15:00", bis: "16:30" },
      { tag: "Do", von: "13:30", bis: "15:00" },
    ],
    online: true,
    vorOrt: true,
    pausiert: false,
    tutorSeit: schultag(heute, -52),
  }
  return [
    { ...lena, id: lena.personId },
    ...tutorVorlagen.map((t) => ({
      id: t.id,
      personId: t.id,
      faecher: t.faecher,
      sprachen: t.sprachen,
      beschreibung: t.beschreibung,
      freieZeiten: t.freieZeiten,
      online: true,
      vorOrt: true,
      pausiert: false,
      tutorSeit: t.tutorSeit,
    })),
  ]
}

/** Gegebene Stunden der Beispiel-Tutoren aus der Zeit vor den Beispielterminen (in Minuten) */
export const stundenVorher: Record<string, number> = Object.fromEntries(tutorVorlagen.map((t) => [t.id, t.stunden * 60]))

function termine(heute: ISODatum): Termin[] {
  const tag = (n: number) => schultag(heute, n)
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  type Kurz = Partial<Termin> & Pick<Termin, "id" | "schuelerId" | "tutorId" | "fach" | "status">
  const t = (n: number, von: Uhrzeit, bis: Uhrzeit, ort: Termin["ort"], k: Kurz): Termin => {
    const fertig = k.status === "abgeschlossen"
    return {
      datum: tag(n),
      von,
      bis,
      ort,
      angefragtAm: zeit(n - 3, "16:10"),
      rueckmeldungSchueler: fertig ? "ja" : "offen",
      rueckmeldungTutor: fertig ? "ja" : "offen",
      ...k,
    }
  }
  const L = "lena-moser"
  return [
    // --- Lena als Schülerin ---
    // Am heutigen Schultag, damit der Session-Raum an Schultagen über die Oberfläche erreichbar ist
    t(0, "14:00", "15:00", "online", { id: "b-jakob-1", schuelerId: L, tutorId: "jakob-wieser", fach: "Mathematik", status: "bestaetigt", thema: "Kapitel 4: Quadratische Gleichungen" }),
    t(2, "13:30", "14:30", "vor-ort", { id: "b-sophie-1", schuelerId: L, tutorId: "sophie-gruber", fach: "Englisch", status: "bestaetigt", raum: "Bibliothek" }),
    t(4, "15:00", "16:00", "vor-ort", { id: "b-marie-1", schuelerId: L, tutorId: "marie-ogris", fach: "Italienisch", status: "angefragt", thema: "Vorbereitung auf die mündliche Prüfung", angefragtAm: zeit(-1, "17:20") }),
    t(-1, "14:00", "15:00", "online", { id: "b-jakob-0", schuelerId: L, tutorId: "jakob-wieser", fach: "Mathematik", status: "bestaetigt", rueckmeldungTutor: "ja", raumMinuten: { schueler: 57, tutor: 59 } }),
    t(-2, "15:00", "16:00", "vor-ort", { id: "b-elias-1", schuelerId: L, tutorId: "elias-kogler", fach: "Rechnungswesen", status: "storniert", raum: "Raum 1.08", absage: { von: "tutor", grund: "verhindert", am: zeit(-2, "08:05"), kurzfristig: true } }),
    t(-4, "14:00", "15:00", "online", { id: "b-jakob-a", schuelerId: L, tutorId: "jakob-wieser", fach: "Mathematik", status: "abgeschlossen" }),
    t(-6, "13:30", "14:30", "vor-ort", { id: "b-sophie-a", schuelerId: L, tutorId: "sophie-gruber", fach: "Englisch", status: "abgeschlossen", raum: "Bibliothek" }),
    t(-8, "14:00", "15:00", "online", { id: "b-felix-a", schuelerId: L, tutorId: "felix-hribernig", fach: "Spanisch", status: "abgelehnt" }),

    // --- Lena als Tutorin ---
    t(1, "15:30", "16:30", "vor-ort", { id: "s-paul-1", schuelerId: "paul-hafner", tutorId: L, fach: "Rechnungswesen", status: "angefragt", thema: "Ich verstehe die Abschreibung nicht. Hast du Zeit?", angefragtAm: zeit(-1, "20:40") }),
    t(3, "13:30", "14:30", "online", { id: "s-nina-1", schuelerId: "nina-ressmann", tutorId: L, fach: "Mathematik", status: "angefragt", thema: "Schularbeit nächste Woche, ich brauche Hilfe bei Prozenten.", angefragtAm: zeit(-1, "18:15") }),
    t(2, "15:00", "16:15", "online", { id: "s-selina-1", schuelerId: "selina-wutte", tutorId: L, fach: "Mathematik", status: "bestaetigt" }),
    t(3, "15:00", "16:00", "vor-ort", { id: "s-paul-2", schuelerId: "paul-hafner", tutorId: L, fach: "Rechnungswesen", status: "bestaetigt", raum: "Raum 2.14" }),
    t(-3, "14:00", "15:30", "online", { id: "s-selina-0", schuelerId: "selina-wutte", tutorId: L, fach: "Mathematik", status: "bestaetigt", rueckmeldungSchueler: "ja", raumMinuten: { schueler: 88, tutor: 90 } }),
    t(-5, "14:00", "15:30", "online", { id: "s-selina-a", schuelerId: "selina-wutte", tutorId: L, fach: "Mathematik", status: "abgeschlossen" }),
    t(-9, "14:00", "15:30", "online", { id: "s-selina-b", schuelerId: "selina-wutte", tutorId: L, fach: "Mathematik", status: "abgeschlossen" }),
    t(-13, "14:00", "15:00", "online", { id: "s-selina-c", schuelerId: "selina-wutte", tutorId: L, fach: "Mathematik", status: "abgeschlossen" }),
    t(-6, "15:00", "16:00", "vor-ort", { id: "s-paul-a", schuelerId: "paul-hafner", tutorId: L, fach: "Rechnungswesen", status: "abgeschlossen", raum: "Raum 2.14" }),
    t(-11, "15:00", "16:00", "vor-ort", { id: "s-paul-b", schuelerId: "paul-hafner", tutorId: L, fach: "Rechnungswesen", status: "abgeschlossen", raum: "Raum 2.14" }),
    t(-7, "13:30", "15:00", "vor-ort", { id: "s-timo-a", schuelerId: "timo-krassnig", tutorId: L, fach: "Mathematik", status: "abgeschlossen", raum: "Bibliothek" }),
    t(-12, "13:30", "15:00", "vor-ort", { id: "s-timo-b", schuelerId: "timo-krassnig", tutorId: L, fach: "Mathematik", status: "abgeschlossen", raum: "Bibliothek" }),
    t(-14, "13:30", "14:30", "online", { id: "s-nina-a", schuelerId: "nina-ressmann", tutorId: L, fach: "Mathematik", status: "abgeschlossen" }),

    // --- Andere Termine der Schule (für die Verwaltung) ---
    t(-2, "14:00", "15:00", "online", { id: "k-noah-timo", schuelerId: "timo-krassnig", tutorId: "noah-steiner", fach: "Mathematik", status: "bestaetigt", rueckmeldungTutor: "ja", rueckmeldungSchueler: "nein", raumMinuten: { schueler: 0, tutor: 58 } }),
    t(-3, "13:30", "14:30", "vor-ort", { id: "k-emma-lara", schuelerId: "lara-pirker", tutorId: "emma-sternig", fach: "Englisch", status: "bestaetigt", raum: "Bibliothek", rueckmeldungTutor: "nein", rueckmeldungSchueler: "ja" }),
    t(-3, "14:00", "15:00", "vor-ort", { id: "st-anna-ben", schuelerId: "ben-moritz", tutorId: "anna-sabitzer", fach: "Mathematik", status: "storniert", raum: "Raum 2.11", absage: { von: "schueler", grund: "schule", am: zeit(-5, "12:30"), kurzfristig: false } }),
    t(-5, "14:00", "15:00", "online", { id: "st-felix-clara", schuelerId: "clara-gasser", tutorId: "felix-hribernig", fach: "Spanisch", status: "storniert", absage: { von: "tutor", grund: "verhindert", am: zeit(-7, "19:00"), kurzfristig: false } }),
    t(-6, "14:00", "15:00", "vor-ort", { id: "st-hannah-max", schuelerId: "max-ebner", tutorId: "hannah-pichler", fach: "Deutsch", status: "storniert", raum: "Raum 1.04", absage: { von: "schueler", grund: "sonstiges", am: zeit(-6, "09:45"), kurzfristig: true } }),
    t(-8, "13:30", "14:30", "vor-ort", { id: "st-emma-lara", schuelerId: "lara-pirker", tutorId: "emma-sternig", fach: "Englisch", status: "storniert", raum: "Bibliothek", absage: { von: "schueler", grund: "verhindert", am: zeit(-10, "15:20"), kurzfristig: false } }),
    t(0, "15:00", "16:00", "vor-ort", { id: "x-tobias-jonas", schuelerId: "jonas-mikl", tutorId: "tobias-url", fach: "Rechnungswesen", status: "bestaetigt", raum: "Raum 1.08" }),
    t(0, "13:30", "15:00", "online", { id: "x-marie-clara", schuelerId: "clara-gasser", tutorId: "marie-ogris", fach: "Italienisch", status: "bestaetigt" }),
    t(2, "14:00", "15:00", "vor-ort", { id: "x-jakob-paul", schuelerId: "paul-hafner", tutorId: "jakob-wieser", fach: "Mathematik", status: "bestaetigt", raum: "Raum 3.02" }),
    t(1, "15:00", "16:30", "vor-ort", { id: "x-david-mia", schuelerId: "mia-lassnig", tutorId: "david-petschnig", fach: "Recht", status: "angefragt" }),
    t(-1, "14:00", "15:00", "vor-ort", { id: "x-jakob-selina", schuelerId: "selina-wutte", tutorId: "jakob-wieser", fach: "Mathematik", status: "abgeschlossen", raum: "Raum 3.02" }),
    t(-4, "14:00", "15:00", "vor-ort", { id: "x-valentina-max", schuelerId: "max-ebner", tutorId: "valentina-kropfitsch", fach: "Deutsch", status: "abgeschlossen", raum: "Raum 1.04" }),
    t(-7, "12:30", "14:00", "online", { id: "x-luca-ben", schuelerId: "ben-moritz", tutorId: "luca-wernig", fach: "Wirtschaftsinformatik", status: "abgeschlossen" }),
    t(-9, "12:30", "13:30", "vor-ort", { id: "x-laura-clara", schuelerId: "clara-gasser", tutorId: "laura-tschernitz", fach: "Rechnungswesen", status: "abgeschlossen", raum: "Raum 1.08" }),
    t(-10, "15:00", "16:30", "vor-ort", { id: "x-elias-jonas", schuelerId: "jonas-mikl", tutorId: "elias-kogler", fach: "Betriebswirtschaft", status: "abgeschlossen", raum: "Raum 2.11" }),
    t(-12, "14:00", "15:00", "vor-ort", { id: "x-hannah-mia", schuelerId: "mia-lassnig", tutorId: "hannah-pichler", fach: "Deutsch", status: "abgeschlossen", raum: "Raum 1.04" }),
  ]
}

function faelle(): Klaerungsfall[] {
  return [
    { id: "f-noah-timo", terminId: "k-noah-timo", status: "offen" },
    { id: "f-emma-lara", terminId: "k-emma-lara", status: "offen" },
  ]
}

function chats(heute: ISODatum): { unterhaltungen: Unterhaltung[]; nachrichten: Nachricht[] } {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  const unterhaltungen: Unterhaltung[] = []
  const nachrichten: Nachricht[] = []
  let nr = 0
  const chat = (a: string, b: string, gelesenA: string, liste: [von: string, zeit: string, text: string][]) => {
    const id = `u-${[a, b].sort().join("-")}`
    unterhaltungen.push({ id, teilnehmer: [a, b], gelesenBis: { [a]: gelesenA, [b]: liste.at(-1)?.[1] ?? gelesenA } })
    for (const [von, z, text] of liste) nachrichten.push({ id: `n-${++nr}`, unterhaltungId: id, von, zeit: z, text })
  }
  const L = "lena-moser"
  chat(L, "jakob-wieser", zeit(-1, "20:50"), [
    [L, zeit(-1, "17:10"), "Hi Jakob! Können wir beim nächsten Mal noch einmal quadratische Gleichungen üben?"],
    ["jakob-wieser", zeit(-1, "17:18"), "Klar! Online wie letztes Mal?"],
    [L, zeit(-1, "17:21"), "Online wäre super, ich hab danach Training."],
    ["jakob-wieser", zeit(-1, "21:02"), "Perfekt. Bring die Schularbeit mit."],
    ["jakob-wieser", zeit(-1, "21:03"), "Den Session-Raum findest du am Tag des Termins bei deinen Buchungen."],
  ])
  chat(L, "paul-hafner", zeit(-1, "20:45"), [
    [L, zeit(-2, "16:40"), "Schau dir bis zum nächsten Mal noch einmal die lineare Abschreibung an."],
    ["paul-hafner", zeit(-2, "16:52"), "Danke, die Abschreibung check ich jetzt!"],
  ])
  chat(L, "sophie-gruber", zeit(-3, "15:00"), [["sophie-gruber", zeit(-3, "12:10"), "Treffen wir uns wieder in der Bibliothek?"]])
  chat(L, "selina-wutte", zeit(-4, "18:00"), [["selina-wutte", zeit(-4, "14:30"), "Ich hab eine 2 auf die Schularbeit!!"]])
  // Lehrperson
  chat("petra-url", "andrea-kofler", zeit(-1, "09:00"), [
    ["petra-url", zeit(-2, "10:15"), "Ist Raum 3.02 am Dienstagnachmittag fix für Mathe-Fit eingetragen?"],
    ["andrea-kofler", zeit(-2, "11:02"), "Ja, bis Ende des Semesters."],
    ["andrea-kofler", zeit(-1, "20:30"), "Der Beamer in 3.02 wird morgen getauscht, bitte kurz testen."],
  ])
  chat("petra-url", "nora-fleiss", zeit(-1, "13:00"), [
    ["nora-fleiss", zeit(-1, "12:40"), "Kann ich bei Mathe-Fit noch dazukommen, obwohl ich die erste Stunde verpasst habe?"],
    ["petra-url", zeit(-1, "13:05"), "Natürlich. Ich lege dir das Blatt von letzter Woche hin."],
  ])
  // Schuladmin
  chat("andrea-kofler", "mia-lassnig", zeit(-1, "15:00"), [
    ["andrea-kofler", zeit(-1, "14:10"), "Danke für deine Bewerbung als Tutorin, Mia. Wir melden uns diese Woche."],
    ["mia-lassnig", zeit(-1, "14:25"), "Danke! Ich freu mich."],
  ])
  chat("andrea-kofler", "tobias-url", zeit(-4, "10:00"), [
    ["tobias-url", zeit(-4, "09:30"), "Ich möchte ab Jänner eine Pause als Tutor machen, wegen der Matura."],
    ["andrea-kofler", zeit(-4, "09:48"), "Verstehe ich gut. Du kannst dein Profil selbst pausieren, deine Stunden bleiben erhalten."],
  ])
  return { unterhaltungen, nachrichten }
}

/**
 * Wöchentliche Termine an einem Wochentag (1 = Mo … 5 = Fr): ab dem nächsten solchen Tag, `zurueck` Wochen
 * früher beginnend. Fällt ein Termin auf einen schulfreien Tag (Feiertag, Ferien), entfällt diese Woche.
 */
function wochentage(heute: ISODatum, wochentag: number, anzahl: number, von: Uhrzeit, bis: Uhrzeit, zurueck = 0): KursTermin[] {
  let tag = schulBasis(heute)
  while (wochentagNr(tag) !== wochentag) tag = plusTage(tag, 1)
  tag = plusTage(tag, -7 * zurueck)
  const termine: KursTermin[] = []
  while (termine.length < anzahl) {
    if (istSchultag(tag)) termine.push({ datum: tag, von, bis })
    tag = plusTage(tag, 7)
  }
  return termine
}

function kurse(heute: ISODatum): { kurse: Kurs[]; anmeldungen: KursAnmeldung[] } {
  const liste: Kurs[] = [
    {
      id: "k-mathe-fit",
      lehrpersonId: "petra-url",
      titel: "Mathe-Fit vor der Schularbeit",
      fach: "Mathematik",
      beschreibung: "Wir rechnen typische Schularbeitsaufgaben der 4. Klassen. Bring Taschenrechner und Formelheft mit.",
      raum: "Raum 3.02",
      plaetze: 12,
      klassen: ["4AHK", "4BKMD"],
      rhythmus: "woechentlich",
      termine: wochentage(heute, 2, 4, "14:00", "15:30", 1),
      status: "aktiv",
    },
    {
      id: "k-mathe-werkstatt",
      lehrpersonId: "petra-url",
      titel: "Mathe-Werkstatt für die 1. und 2. Klassen",
      fach: "Mathematik",
      beschreibung: "Bruchrechnen, Prozente, Gleichungen: in kleinen Gruppen und ohne Zeitdruck.",
      raum: "Raum 3.02",
      plaetze: 10,
      klassen: ["1AHW", "1BKMD", "2AHW", "2BKMD", "2AHK"],
      rhythmus: "woechentlich",
      termine: wochentage(heute, 4, 5, "14:00", "15:00", 1),
      status: "aktiv",
    },
    {
      id: "k-buchhaltung",
      lehrpersonId: "dieter-lackner",
      titel: "Buchhaltung Schritt für Schritt",
      fach: "Rechnungswesen",
      beschreibung: "Vom Beleg zum Buchungssatz. Vier Termine, die aufeinander aufbauen.",
      raum: "Raum 1.08",
      plaetze: 8,
      klassen: ["2AHW", "3AHW", "4AHK"],
      rhythmus: "mehrere",
      termine: wochentage(heute, 4, 4, "13:30", "15:00"),
      status: "aktiv",
    },
    {
      id: "k-speaking",
      lehrpersonId: "sarah-moritz",
      titel: "Speaking Club",
      fach: "Englisch",
      beschreibung: "Eine Stunde nur reden: Alltag, Filme, Nachrichten. Fehler sind erlaubt.",
      raum: "Bibliothek",
      plaetze: 10,
      klassen: [],
      rhythmus: "woechentlich",
      termine: wochentage(heute, 3, 5, "13:30", "14:20", 1),
      status: "aktiv",
    },
    {
      id: "k-italienisch",
      lehrpersonId: "giulia-ferri",
      titel: "Italienisch für die Matura",
      fach: "Italienisch",
      beschreibung: "Mündliche Prüfung üben: Monolog, Dialog, typische Themen.",
      raum: "Raum 2.11",
      plaetze: 8,
      klassen: ["4AHK", "5AHW"],
      rhythmus: "mehrere",
      termine: wochentage(heute, 1, 6, "15:00", "16:30"),
      status: "aktiv",
    },
  ]
  const zeit = `${schultag(heute, -6)}T13:00`
  const anmeldungen: KursAnmeldung[] = []
  // Wer sich anmelden kann: aktive Schülerinnen und Schüler (unter 14 nur mit Zustimmung der Eltern)
  const moeglich = personen().filter((p) => p.rollen.includes("schueler") && p.status === "aktiv" && !(p.unter14 && !p.elternOk))
  const klasseVon = new Map(moeglich.map((p) => [p.id, p.klasse]))
  /**
   * Trägt die genannten Personen ein, aber nur, wenn ihre Klasse zum Kurs passt. Wer nicht passt, wird
   * durch jemanden aus einer passenden Klasse ersetzt (immer dieselben, der Reihe nach).
   */
  const melde = (kursId: string, namen: string[], warteliste: string[] = []) => {
    const kurs = liste.find((k) => k.id === kursId)!
    const passt = (id: string) => klasseVon.has(id) && (kurs.klassen.length === 0 || kurs.klassen.includes(klasseVon.get(id) ?? ""))
    const waehle = (wunsch: string[], vergeben: string[]) => {
      const fest = wunsch.map(personId).filter(passt)
      const frei = moeglich.map((p) => p.id).filter((id) => passt(id) && id !== "lena-moser" && !fest.includes(id) && !vergeben.includes(id))
      // Je Kurs an einer anderen Stelle der Liste beginnen, damit nicht überall dieselben Namen stehen
      const start = frei.length ? (kursId.length * 7) % frei.length : 0
      const ersatz = [...frei.slice(start), ...frei.slice(0, start)]
      return [...fest, ...ersatz.slice(0, wunsch.length - fest.length)]
    }
    const dabei = waehle(namen, warteliste.map(personId))
    const wartend = waehle(warteliste, dabei)
    dabei.forEach((id) => anmeldungen.push({ id: `a-${kursId}-${id}`, kursId, schuelerId: id, status: "angemeldet", am: zeit }))
    wartend.forEach((id) => anmeldungen.push({ id: `a-${kursId}-${id}`, kursId, schuelerId: id, status: "warteliste", am: zeit }))
  }
  melde("k-mathe-fit", ["Noah Steiner", "Felix Hribernig", "Sophie Gruber", "Emma Sternig", "Leonie Trattnig", "Maximilian Kohl", "Nora Fleiß", "Philipp Mertel", "Kilian Truppe"])
  melde("k-mathe-werkstatt", ["Selina Wutte", "Nina Ressmann", "Timo Kraßnig", "Max Ebner", "Lukas Brunner", "Emilia Hofer"])
  melde("k-buchhaltung", ["Paul Hafner", "Clara Gasser", "Jonas Mikl", "Anna Sabitzer", "Simon Jost", "Julia Rauter", "Raphael Zechner", "Lisa Winkler"], ["Miriam Santner"])
  melde("k-speaking", ["Lena Moser", "Hannah Pichler", "Ben Moritz", "Elena Rossi"])
  melde("k-italienisch", ["Marie Ogris", "Jakob Wieser", "Tobias Url", "Sarah Egger", "Daniel Hude", "Alina Demir"])
  return { kurse: liste, anmeldungen }
}

/**
 * Bild eines „unterschriebenen Blatts“ für die Beispiele (gezeichnet, kein echtes Dokument): So sieht man in der
 * Freigabe, wie ein hochgeladenes Blatt erscheint, ohne dass irgendwo eine echte Unterschrift liegt.
 */
export function beispielBlattBild(name: string, klasse: string, faecher: string[], lehrperson: string) {
  const sicher = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  const zeilen = faecher
    .map(
      (f, i) =>
        `<rect x="60" y="${232 + i * 34}" width="18" height="18" fill="none" stroke="#32435d" stroke-width="2"/>` +
        `<path d="M63 ${241 + i * 34}l5 6 9-12" fill="none" stroke="#008c9d" stroke-width="3"/>` +
        `<text x="92" y="${247 + i * 34}" font-size="18">${sicher(f)}</text>`
    )
    .join("")
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 848" font-family="Arial, sans-serif" fill="#26323f">` +
    `<rect width="600" height="848" fill="#fdfdfb"/>` +
    `<g transform="translate(60 52)"><rect width="16" height="16" fill="#f59d15" transform="rotate(45 8 8)"/><rect x="24" width="16" height="16" fill="#e74131" transform="rotate(45 32 8)"/>` +
    `<rect x="12" y="12" width="16" height="16" fill="#32435d" transform="rotate(45 20 20)"/><rect x="36" y="12" width="16" height="16" fill="#008c9d" transform="rotate(45 44 20)"/></g>` +
    `<text x="130" y="72" font-size="22" font-weight="700">Nachhilfe CHS Villach</text>` +
    `<text x="60" y="128" font-size="26" font-weight="700">Bestätigung der Lehrperson</text>` +
    `<text x="60" y="170" font-size="17">${sicher(name)} · Klasse ${sicher(klasse)}</text>` +
    `<text x="60" y="210" font-size="15" fill="#5e6875">möchte Nachhilfe geben in:</text>${zeilen}` +
    `<text x="60" y="${290 + faecher.length * 34}" font-size="15" fill="#5e6875">Ich bestätige, dass die Leistungen dafür ausreichen.</text>` +
    `<line x1="60" y1="640" x2="320" y2="640" stroke="#26323f" stroke-width="1.5"/>` +
    `<text x="60" y="662" font-size="13" fill="#5e6875">Unterschrift ${sicher(lehrperson)}</text>` +
    `<path d="M72 628c18-30 30-34 34-12s12 20 26-6 22-20 26 2 14 16 30-8 30-10 40 10 28 6 56-8" fill="none" stroke="#1d3f8f" stroke-width="2.5" stroke-linecap="round"/>` +
    `<text x="380" y="640" font-size="15">Villach, im November</text>` +
    `<rect x="60" y="730" width="480" height="58" rx="8" fill="#fce3bd"/>` +
    `<text x="76" y="764" font-size="14">Beispiel-Blatt im Prototyp: keine echte Unterschrift</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function bewerbungen(heute: ISODatum): Bewerbung[] {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  const blatt = (id: string, wer: [name: string, klasse: string], lehrperson: string, faecher: string[], hochgeladenAm?: string): Bestaetigungsblatt => ({
    id,
    lehrperson,
    faecher,
    ...(hochgeladenAm ? { upload: { name: `blatt-${id}.jpg`, art: "bild" as const, daten: beispielBlattBild(wer[0], wer[1], faecher, lehrperson), am: hochgeladenAm } } : {}),
  })
  return [
    {
      // Stufe 1: Blatt erstellt, noch nichts hochgeladen. Davon erfährt standardmäßig nur der Plattform-Admin.
      id: "bw-mia",
      personId: "mia-lassnig",
      faecher: ["Deutsch", "Englisch"],
      sprachen: ["Deutsch", "Englisch"],
      beschreibung: "Ich lese viel auf Englisch und helfe meiner Schwester schon lange bei Aufsätzen. Ich erkläre gern geduldig.",
      freieZeiten: [
        { tag: "Mo", von: "13:30", bis: "15:00" },
        { tag: "Do", von: "14:00", bis: "15:30" },
      ],
      lehrpersonen: { Deutsch: "Prof. Sarah Moritz", Englisch: "Prof. Sarah Moritz" },
      blaetter: [blatt("bw-mia-1", ["Mia Lassnig", "3BKMD"], "Prof. Sarah Moritz", ["Deutsch", "Englisch"])],
      angelegtAm: zeit(-1, "13:40"),
      status: "blatt",
      verlauf: [],
    },
    {
      // Stufe 2: zwei Lehrpersonen, also zwei Blätter, beide unterschrieben hochgeladen. Wartet auf die SV.
      id: "bw-jonas",
      personId: "jonas-mikl",
      faecher: ["Mathematik", "Wirtschaftsinformatik"],
      sprachen: ["Deutsch", "Englisch"],
      beschreibung: "Mathe und Excel sind meine Lieblingsfächer. Letztes Jahr war ich beim Mathe-Wettbewerb dabei.",
      freieZeiten: [
        { tag: "Di", von: "14:00", bis: "16:00" },
        { tag: "Fr", von: "12:30", bis: "13:30" },
      ],
      lehrpersonen: { Mathematik: "Mag. Petra Url", Wirtschaftsinformatik: "Mag. Dieter Lackner" },
      blaetter: [
        blatt("bw-jonas-1", ["Jonas Mikl", "3AHW"], "Mag. Petra Url", ["Mathematik"], zeit(-1, "15:05")),
        blatt("bw-jonas-2", ["Jonas Mikl", "3AHW"], "Mag. Dieter Lackner", ["Wirtschaftsinformatik"], zeit(-1, "15:06")),
      ],
      angelegtAm: zeit(-4, "10:05"),
      eingereichtAm: zeit(-1, "15:10"),
      status: "offen",
      verlauf: [],
    },
    {
      id: "bw-ben",
      personId: "ben-moritz",
      faecher: ["Mathematik"],
      sprachen: ["Deutsch"],
      beschreibung: "Ich habe in Mathe seit zwei Jahren einen Einser und erkläre meinen Sitznachbarn oft die Hausübung.",
      freieZeiten: [{ tag: "Mi", von: "14:00", bis: "15:30" }],
      lehrpersonen: { Mathematik: "Mag. Petra Url" },
      blaetter: [blatt("bw-ben-1", ["Ben Moritz", "3BKMD"], "Mag. Petra Url", ["Mathematik"], zeit(-2, "12:20"))],
      angelegtAm: zeit(-5, "09:30"),
      eingereichtAm: zeit(-2, "12:25"),
      status: "offen",
      verlauf: [],
    },
  ]
}

/**
 * Gezeichnetes Bild für die Beispiel-Neuigkeit (kein Foto, liegt im Programm): die zwei Sprechblasen des Logos auf
 * Karopapier, darum Rauten in den Farben der CHS. Bewusst ohne Schrift: In einem Bild gäbe es die der App nicht.
 */
function beispielBanner() {
  const raute = (x: number, y: number, s: number, farbe: string) => `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s / 8}" fill="${farbe}" transform="rotate(45 ${x} ${y})"/>`
  const rauten: [number, number, number, string][] = [
    [120, 96, 62, "#e74131"],
    [214, 330, 40, "#008c9d"],
    [84, 262, 30, "#f59d15"],
    [858, 118, 48, "#008c9d"],
    [812, 330, 70, "#f59d15"],
    [902, 262, 28, "#f4f6f8"],
    [560, 62, 26, "#e74131"],
    [366, 372, 24, "#f4f6f8"],
  ]
  const blase = (x: number, y: number, b: number, h: number, spitze: string, farbe: string) =>
    [`translate(${x + 11} ${y + 12})" fill="#16202e" stroke="#16202e`, `translate(${x} ${y})" fill="${farbe}" stroke="#16202e`]
      .map((art) => `<g transform="${art}" stroke-width="9" stroke-linejoin="round"><path d="${spitze}"/><rect width="${b}" height="${h}" rx="46"/></g>`)
      .join("") + `<path transform="translate(${x} ${y})" d="${spitze}" fill="${farbe}"/>`
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 420"><defs><pattern id="k" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/></pattern></defs>` +
    `<rect width="960" height="420" fill="#32435d"/><rect width="960" height="420" fill="url(#k)"/>` +
    rauten.map((r) => raute(...r)).join("") +
    blase(270, 74, 246, 178, "M52 150 36 226 122 160z", "#ffffff") +
    `<path d="M357 146c0-22 16-36 38-36s38 14 38 34c0 28-36 28-36 54" fill="none" stroke="#007987" stroke-width="19" stroke-linecap="round"/><circle cx="396" cy="222" r="12" fill="#007987"/>` +
    blase(478, 138, 220, 164, "M168 140 186 212 104 148z", "#f59d15") +
    `<path d="M588 176v54" stroke="#22303f" stroke-width="21" stroke-linecap="round"/><circle cx="588" cy="262" r="13" fill="#22303f"/></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/** Zwei Beispiel-Neuigkeiten des Plattform-Admins, damit die Seite nicht leer ist */
function neuigkeiten(heute: ISODatum): Neuigkeit[] {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  return [
    {
      id: "nk-1",
      titel: "Die Nachhilfe-App ist da",
      text: "Ab jetzt findest du hier alle, die an der CHS Nachhilfe geben: mit Fach, Klasse und den Zeiten, zu denen sie können.\n\nSo geht's: Tutor aussuchen, auf „In Teams schreiben“ tippen, Termin ausmachen. Die Nachhilfe kostet nichts.\n\nFragen oder etwas funktioniert nicht? Schreib mir einfach in Teams.\n\nBastian, für eure Schülervertretung",
      bilder: [{ daten: beispielBanner(), alt: "Zwei Sprechblasen mit Fragezeichen und Rufzeichen, darum Rauten in den Farben der CHS" }],
      von: "bastian-klaus",
      am: zeit(-8, "12:10"),
      an: [],
      wichtig: false,
    },
    {
      id: "nk-2",
      titel: "Mathe-Tutoren gesucht",
      text: "Mathematik wird gerade am häufigsten angefragt, und wir haben dafür noch zu wenige Tutorinnen und Tutoren.\n\nDu bist in der 3. Klasse oder höher und gut in Mathe? Dann melde dich unter „Tutor werden“ an. Das dauert ein paar Minuten, du brauchst nur die Unterschrift deiner Lehrperson.",
      bilder: [],
      von: "bastian-klaus",
      am: zeit(-1, "13:30"),
      an: ["schueler"],
      wichtig: true,
    },
  ]
}

function benachrichtigungen(heute: ISODatum): Benachrichtigung[] {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  const L = "lena-moser"
  return [
    { id: "be-1", an: L, art: "anfrage", text: "Paul H. möchte mit dir Rechnungswesen üben.", href: "/sessions", zeit: zeit(-1, "20:40"), gelesen: false },
    { id: "be-2", an: L, art: "nachricht", text: "Jakob Wieser hat dir geschrieben.", href: "/nachrichten?mit=jakob-wieser", zeit: zeit(-1, "21:03"), gelesen: false },
    { id: "be-3", an: L, art: "anfrage", text: "Nina R. möchte mit dir Mathematik üben.", href: "/sessions", zeit: zeit(-1, "18:15"), gelesen: false },
    { id: "be-4", an: L, art: "bestaetigt", text: "Jakob Wieser hat deinen Mathe-Termin bestätigt.", href: "/buchungen", zeit: zeit(-2, "19:20"), gelesen: true },
    { id: "be-5", an: L, art: "storniert", text: "Elias Kogler hat euren Termin abgesagt.", href: "/buchungen", zeit: zeit(-2, "08:05"), gelesen: true },
    { id: "be-6", an: L, art: "kurs", text: "Neuer Förderkurs für deine Klasse: Mathe-Fit vor der Schularbeit.", href: "/kurse", zeit: zeit(-4, "12:00"), gelesen: true },
    { id: "be-7", an: L, art: "abgeschlossen", text: "Termin mit Selina W. abgeschlossen, 1,5 Stunden gutgeschrieben.", href: "/zertifikat", zeit: zeit(-5, "16:05"), gelesen: true },
    { id: "be-p0", an: "petra-url", art: "bewerbung", text: "Jonas Mikl hat Sie auf dem Bestätigungsblatt für Mathematik genannt.", href: "/lehrer", zeit: zeit(-4, "10:05"), gelesen: false },
    { id: "be-p1", an: "petra-url", art: "kurs", text: "Nora Fleiß hat sich für „Mathe-Fit vor der Schularbeit“ angemeldet.", href: "/lehrer/kurse", zeit: zeit(-1, "12:35"), gelesen: false },
    { id: "be-p2", an: "petra-url", art: "nachricht", text: "Andrea Kofler hat dir geschrieben.", href: "/lehrer/nachrichten?mit=andrea-kofler", zeit: zeit(-1, "20:30"), gelesen: false },
    { id: "be-p3", an: "petra-url", art: "kurs", text: "Mathe-Werkstatt: noch 4 Plätze frei.", href: "/lehrer/kurse", zeit: zeit(-3, "09:00"), gelesen: true },
    { id: "be-a1", an: "andrea-kofler", art: "bewerbung", text: "Jonas Mikl hat die unterschriebenen Blätter gesendet. Bitte ansehen und freigeben.", href: "/admin/bewerbungen", zeit: zeit(-1, "15:10"), gelesen: false },
    { id: "be-a2", an: "andrea-kofler", art: "klaerung", text: "Widersprüchliche Rückmeldung zu einem Mathe-Termin.", href: "/admin/nicht-erschienen", zeit: zeit(-1, "15:10"), gelesen: false },
    { id: "be-a3", an: "andrea-kofler", art: "daten", text: "Neue Datenanfrage: Auskunft.", href: "/admin/datenanfragen", zeit: zeit(-2, "11:00"), gelesen: false },
    { id: "be-a4", an: "andrea-kofler", art: "bewerbung", text: "Ben Moritz hat das unterschriebene Blatt gesendet. Bitte ansehen und freigeben.", href: "/admin/bewerbungen", zeit: zeit(-2, "12:25"), gelesen: true },
    { id: "be-n1", an: L, art: "neuigkeit", text: "Wichtig: Mathe-Tutoren gesucht", href: "/neuigkeiten#nk-2", zeit: zeit(-1, "13:30"), gelesen: false },
    { id: "be-n2", an: "marlene-hauser", art: "neuigkeit", text: "Wichtig: Mathe-Tutoren gesucht", href: "/neuigkeiten#nk-2", zeit: zeit(-1, "13:30"), gelesen: false },
    { id: "be-n3", an: L, art: "neuigkeit", text: "Neuigkeit: Die Nachhilfe-App ist da", href: "/neuigkeiten#nk-1", zeit: zeit(-8, "12:10"), gelesen: true },
    { id: "be-n4", an: "petra-url", art: "neuigkeit", text: "Neuigkeit: Die Nachhilfe-App ist da", href: "/neuigkeiten#nk-1", zeit: zeit(-8, "12:10"), gelesen: false },
    { id: "be-s1", an: "marlene-hauser", art: "bewerbung", text: "Jonas Mikl hat die unterschriebenen Blätter gesendet. Bitte ansehen und freigeben.", href: "/sv", zeit: zeit(-1, "15:10"), gelesen: false },
    { id: "be-s2", an: "marlene-hauser", art: "bewerbung", text: "Ben Moritz hat das unterschriebene Blatt gesendet. Bitte ansehen und freigeben.", href: "/sv", zeit: zeit(-2, "12:25"), gelesen: false },
    { id: "be-e1", an: "elif-kaya", art: "bewerbung", text: "Jonas Mikl hat die unterschriebenen Blätter gesendet. Bitte ansehen und freigeben.", href: "/sv", zeit: zeit(-1, "15:10"), gelesen: false },
    { id: "be-b0", an: "bastian-klaus", art: "bewerbung", text: "Mia Lassnig hat die Blätter für die Lehrperson erstellt (Deutsch, Englisch). Jetzt fehlt noch die Unterschrift.", href: "/plattform/freigaben", zeit: zeit(-1, "13:40"), gelesen: false },
    { id: "be-b3", an: "bastian-klaus", art: "bewerbung", text: "Jonas Mikl hat die unterschriebenen Blätter gesendet. Bitte ansehen und freigeben.", href: "/plattform/freigaben", zeit: zeit(-1, "15:10"), gelesen: false },
    { id: "be-b1", an: "bastian-klaus", art: "system", text: "HLW Kreuzberg hat die Lizenz „Werbefrei, einmalig“ bezahlt.", href: "/plattform/werbung", zeit: zeit(-1, "21:10"), gelesen: false },
    { id: "be-b2", an: "bastian-klaus", art: "system", text: "Schuladmin eingeladen: Johannes Wieser (MS Seebach).", href: "/plattform/schuladmins", zeit: zeit(-1, "16:00"), gelesen: true },
  ]
}

function schulen(heute: ISODatum): Schule[] {
  // Seit wann die Schulen dabei sind und bis wann bezahlt ist: dieselben Werte wie bei den Rechnungen (finanzen-daten.ts)
  const seit = (id: string) => schultag(heute, BEISPIEL_SEIT[id])
  return [
    {
      id: SCHULE_ID,
      name: "CHS Villach",
      ort: "Villach",
      farbe: "lila",
      unter14: false,
      seit: seit(SCHULE_ID),
      lizenz: "werbung-wenig",
      notiz: "Pilotschule der Schülervertretung",
      zahlen: { nutzer: 0, tutoren: 0, sessionsMonat: 0 }, // wird aus den Beispieldaten berechnet
      admins: [
        { id: "andrea-kofler", name: "Andrea Kofler", email: "a.kofler@chs.example", seit: seit(SCHULE_ID), status: "aktiv" },
        { id: "markus-rainer", name: "Markus Rainer", email: "m.rainer@chs.example", seit: schultag(heute, -40), status: "aktiv" },
      ],
    },
    {
      id: "bg-lindenweg",
      name: "BG/BRG Lindenweg",
      ort: "Klagenfurt",
      farbe: "himmel",
      unter14: true,
      seit: seit("bg-lindenweg"),
      lizenz: "jaehrlich",
      bezahltBis: beispielBezahltBis(heute)["bg-lindenweg"],
      notiz: "",
      zahlen: { nutzer: 655, tutoren: 31, sessionsMonat: 140 },
      admins: [{ id: "sa-strauss", name: "Michael Strauß", email: "m.strauss@lindenweg.example", seit: seit("bg-lindenweg"), status: "aktiv" }],
    },
    {
      id: "htl-drauufer",
      name: "HTL Drauufer",
      ort: "Spittal",
      farbe: "pfirsich",
      unter14: false,
      seit: seit("htl-drauufer"),
      lizenz: "werbung-normal",
      notiz: "",
      zahlen: { nutzer: 389, tutoren: 17, sessionsMonat: 54 },
      admins: [{ id: "sa-ebner", name: "Karin Ebner", email: "k.ebner@drauufer.example", seit: seit("htl-drauufer"), status: "aktiv" }],
    },
    {
      id: "ms-seebach",
      name: "MS Seebach",
      ort: "Villach",
      farbe: "minze",
      unter14: true,
      seit: seit("ms-seebach"),
      lizenz: "freigestellt",
      notiz: "Partnerschule der SV, ohne Kosten",
      zahlen: { nutzer: 204, tutoren: 9, sessionsMonat: 22 },
      admins: [{ id: "sa-wieser", name: "Johannes Wieser", email: "j.wieser@seebach.example", seit: schultag(heute, -1), status: "eingeladen" }],
    },
    {
      id: "hlw-kreuzberg",
      name: "HLW Kreuzberg",
      ort: "Wolfsberg",
      farbe: "rosa",
      unter14: false,
      seit: seit("hlw-kreuzberg"),
      lizenz: "einmalig",
      notiz: "",
      zahlen: { nutzer: 298, tutoren: 12, sessionsMonat: 41 },
      admins: [{ id: "sa-pirker", name: "Sabine Pirker", email: "s.pirker@kreuzberg.example", seit: seit("hlw-kreuzberg"), status: "aktiv" }],
    },
  ]
}

function datenAnfragen(heute: ISODatum): DatenAnfrage[] {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  return [
    { id: "da-1", personId: "tobias-url", art: "auskunft", am: zeit(-2, "11:00"), status: "offen" },
    // Wie die Identität geprüft wurde, steht im eigenen Feld `pruefung` und nicht in der Notiz, die die Person liest
    { id: "da-3", personId: "ida-lang", art: "berichtigung", am: zeit(-12, "09:15"), status: "erledigt", erledigtAm: zeit(-10, "10:00"), notiz: "Klasse im Schulkonto korrigiert.", pruefung: "schulkonto" },
    // Art. 18 DSGVO: Clara möchte, dass ihre Daten ruhen, bis etwas geklärt ist
    { id: "da-4", personId: "clara-gasser", art: "einschraenkung", am: zeit(-1, "13:40"), status: "offen" },
  ]
}

function protokoll(heute: ISODatum): ProtokollEintrag[] {
  const zeit = (n: number, uhr: Uhrzeit) => `${geschehen(heute, n)}T${uhr}`
  return [
    // Gleicher Wortlaut wie bei datenAnfrageErledigen (gehört zur Beispiel-Anfrage da-3)
    { id: "p-1", wer: "andrea-kofler", was: "Berichtigung für Ida Lang erledigt · Identität geprüft: über das Schulkonto angemeldet", zeit: zeit(-10, "10:00"), betrifft: ["ida-lang"] },
    { id: "p-2", wer: "markus-rainer", was: "Schülerkonto Moritz Egger eingeladen", zeit: zeit(-6, "08:45"), betrifft: ["moritz-egger"] },
    { id: "p-3", wer: "andrea-kofler", was: "Tutor-Bewerbung von Luca Wernig freigegeben", zeit: zeit(-12, "14:20"), betrifft: ["luca-wernig"] },
  ]
}

export const einstellungenStandard: SchulEinstellungen = {
  faecher: [
    "Mathematik",
    "Deutsch",
    "Englisch",
    "Italienisch",
    "Spanisch",
    "Slowenisch",
    "Rechnungswesen",
    "Betriebswirtschaft",
    "Wirtschaftsinformatik",
    "Volkswirtschaft",
    "Recht",
    "Naturwissenschaften",
  ],
  klassen: klassenListe,
  // Beispiel: Die Test-Lehrperson ist Klassenvorstand der 4AHK (die Klasse der Test-Schülerin)
  klassenvorstaende: { "4AHK": "petra-url" },
  regeln: { absageFristStunden: 24, kurseSichtbarTage: 7, nachZweiMal: "hinweis", maxOffeneAnfragen: 5 },
  module: { foerderkurse: true, online: true, zertifikat: true, chat: true },
  aussehen: { hauptfarbe: "#007987", akzentfarbe: "#F59D15", radius: 10 },
  werbeKategorien: ["Schulbedarf", "Bücher", "Sport & Freizeit"],
  // Profilfotos sind Standard (freiwillig für jede Person); die Schule kann sie unter Datenschutz ausschalten
  datenschutz: { nachrichtenTage: 30, onlineStatusErlaubt: true, fotosErlaubt: true, kontakt: "datenschutz@chs.example" },
}

/**
 * Was der Plattform-Admin einstellt, solange er nichts geändert hat. Die Adresse im Kontakt ist echt (der Entwickler
 * hat sie dafür angegeben): Der Knopf „In Teams schreiben“ auf der Hilfe-Seite öffnet damit den Chat mit ihm.
 */
export const plattformStandard: PlattformEinstellungen = {
  tutorAbStufe: 3,
  freigabeDurch: { sv: true, schuladmin: true },
  // Es unterschreibt die Lehrperson, die das Fach unterrichtet, auf Papier oder gleich in ihrem Konto
  unterschrift: { durch: "fach", inApp: true },
  // Stufe 1 (Blätter erstellt): nur der Plattform-Admin. Stufe 2 (unterschrieben gesendet): alle, die freigeben.
  melden: { blatt: ["plattform"], eingereicht: ["plattform", "sv", "schuladmin"] },
  tabs: {},
  // Öffentliche Vorschau (GitHub Pages): ohne erfundene Personen und Schulen, so wie am ersten Tag.
  // Der Plattform-Admin kann sie dort für sich unter Regeln & Benachrichtigungen einschalten.
  beispieldaten: !OEFFENTLICH,
  beispielSchulen: !OEFFENTLICH,
  kontakt: { name: "Bastian Klaus", klasse: "2BKMD", email: "klaus.bastian@edu.chs-villach.at" },
  schulDomain: "edu.chs-villach.at",
  teamChat: { an: false, name: "SV-Team", mitglieder: [], ganzeSv: true, alleSchuladmins: false },
  bot: { an: true, knopf: false },
  qr: { link: "https://bastild.github.io/nachhilfe-chs-villach/", design: "chs-klassik", anpassung: {}, favoriten: [] },
  // Zum Start gibt es keine Schuladmins: Der Plattform-Admin vergibt alle Rollen und beantwortet Datenanfragen selbst
  verwaltung: { schuladmin: false, datenanfragenSv: false },
  eigeneWerbung: false,
  regelnSeite: regelnSeiteStandard,
  statistik: { aus: [], eigene: [] },
}

/** Frühere Schuljahre: Es bleibt nur die Summe (einzelne Termine werden am Ende des Schuljahres gelöscht) */
export const zertifikatArchiv: Record<string, { schuljahr: string; minuten: number; termine: number; faecher: string[] }[]> = {
  "lena-moser": [{ schuljahr: "2025/26", minuten: 14 * 60 + 30, termine: 11, faecher: ["Mathematik", "Rechnungswesen"] }],
}

const cache = new Map<ISODatum, Grunddaten>()

/** Alle Beispieldaten für einen bestimmten Tag (wird je Tag nur einmal berechnet) */
export function beispielDaten(heute: ISODatum): Grunddaten {
  const bekannt = cache.get(heute)
  if (bekannt) return bekannt
  const { unterhaltungen, nachrichten } = chats(heute)
  const k = kurse(heute)
  const meldungen: Meldung[] = []
  const daten: Grunddaten = {
    personen: personen(),
    profile: profile(heute),
    termine: termine(heute),
    faelle: faelle(),
    unterhaltungen,
    nachrichten,
    meldungen,
    kurse: k.kurse,
    anmeldungen: k.anmeldungen,
    bewerbungen: bewerbungen(heute),
    teamNachrichten: [],
    neuigkeiten: neuigkeiten(heute),
    benachrichtigungen: benachrichtigungen(heute),
    schulen: schulen(heute),
    datenAnfragen: datenAnfragen(heute),
    protokoll: protokoll(heute),
    rechnungen: rechnungenBeispiel(heute),
  }
  cache.clear()
  cache.set(heute, daten)
  return daten
}

/**
 * Ohne Beispieldaten (Plattform → Regeln & Benachrichtigungen): Es bleiben nur die Testpersonen, als die man die
 * App ansieht, und die Schulen. Die Testschülerin ist dann eine gewöhnliche Schülerin ohne Tutor-Rolle.
 * Die Beispiel-Rechnungen gehören zu den Beispiel-Schulen: Sind die auch aus, ist die App ganz leer.
 */
export function leereDaten(heute: ISODatum, mitRechnungen = true): Grunddaten {
  const alle = beispielDaten(heute)
  const test = new Set<string>(Object.values(TESTPERSONEN))
  return {
    personen: alle.personen.filter((p) => test.has(p.id)).map((p) => (p.id === TESTPERSONEN.schueler ? { ...p, rollen: ["schueler"] } : p)),
    profile: [],
    termine: [],
    faelle: [],
    unterhaltungen: [],
    nachrichten: [],
    meldungen: [],
    kurse: [],
    anmeldungen: [],
    bewerbungen: [],
    teamNachrichten: [],
    neuigkeiten: [],
    benachrichtigungen: [],
    schulen: alle.schulen.map((s) => (s.id === SCHULE_ID ? { ...s, admins: s.admins.filter((a) => test.has(a.id)) } : s)),
    datenAnfragen: [],
    protokoll: [],
    rechnungen: mitRechnungen ? alle.rechnungen : [],
  }
}
