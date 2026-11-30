// Fächer und Vorlagen für die Beispiel-Tutoren. Alle Personen sind ausgedacht.
// Der eigentliche Bestand (Personen, Termine, Nachrichten …) entsteht in `beispiel.ts`.

export type Wochentag = "Mo" | "Di" | "Mi" | "Do" | "Fr"

export type FreieZeit = { tag: Wochentag; von: string; bis: string }

export type Tutor = {
  id: string
  vorname: string
  nachname: string
  klasse: string
  faecher: string[]
  sprachen: string[]
  beschreibung: string
  freieZeiten: FreieZeit[]
  /** Seit wann die Person Tutor ist (für „Neueste zuerst") */
  tutorSeit: string
  /** Gegebene Stunden vor den Beispielterminen */
  stunden: number
}

export const faecher = [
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
] as const

export const wochentagLang: Record<Wochentag, string> = {
  Mo: "Montag",
  Di: "Dienstag",
  Mi: "Mittwoch",
  Do: "Donnerstag",
  Fr: "Freitag",
}

export const tutoren: Tutor[] = [
  {
    id: "jakob-wieser",
    vorname: "Jakob",
    nachname: "Wieser",
    klasse: "5AHW",
    faecher: ["Mathematik", "Wirtschaftsinformatik"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Ich erkläre lieber zweimal als einmal zu schnell. Am liebsten rechne ich mit dir alte Schularbeiten durch, bis die Abläufe sitzen.",
    freieZeiten: [
      { tag: "Mo", von: "14:00", bis: "16:00" },
      { tag: "Mi", von: "13:30", bis: "15:00" },
    ],
    tutorSeit: "2025-10-02",
    stunden: 31,
  },
  {
    id: "sophie-gruber",
    vorname: "Sophie",
    nachname: "Gruber",
    klasse: "4BKMD",
    faecher: ["Englisch", "Spanisch"],
    sprachen: ["Deutsch", "Englisch", "Spanisch"],
    beschreibung:
      "Ein Jahr Austausch in Sevilla hat mir gezeigt, dass Sprachen beim Reden hängen bleiben. Bei mir wird viel gesprochen und wenig auswendig gelernt.",
    freieZeiten: [
      { tag: "Di", von: "13:30", bis: "15:30" },
      { tag: "Do", von: "14:00", bis: "15:00" },
    ],
    tutorSeit: "2026-09-21",
    stunden: 9,
  },
  {
    id: "elias-kogler",
    vorname: "Elias",
    nachname: "Kogler",
    klasse: "5AKMD",
    faecher: ["Rechnungswesen", "Betriebswirtschaft"],
    sprachen: ["Deutsch"],
    beschreibung:
      "Buchungssätze, Bilanz, Kostenrechnung: Ich zeige dir, wie du Aufgaben Schritt für Schritt zerlegst, damit du sie bei der Schularbeit allein schaffst.",
    freieZeiten: [
      { tag: "Mo", von: "15:00", bis: "16:30" },
      { tag: "Fr", von: "12:30", bis: "14:00" },
    ],
    tutorSeit: "2025-11-14",
    stunden: 27,
  },
  {
    id: "hannah-pichler",
    vorname: "Hannah",
    nachname: "Pichler",
    klasse: "3AHW",
    faecher: ["Deutsch", "Englisch"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Ich helfe dir bei Textsorten, Kommasetzung und Aufbau. Bring einfach deinen letzten Text mit, dann schauen wir ihn gemeinsam durch.",
    freieZeiten: [{ tag: "Mi", von: "14:00", bis: "16:00" }],
    tutorSeit: "2026-10-08",
    stunden: 5,
  },
  {
    id: "noah-steiner",
    vorname: "Noah",
    nachname: "Steiner",
    klasse: "4AHK",
    faecher: ["Mathematik", "Naturwissenschaften"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Mathe ist für mich wie ein Rätsel. Wir suchen zusammen den Weg zur Lösung, statt nur Formeln abzuschreiben.",
    freieZeiten: [
      { tag: "Di", von: "14:00", bis: "15:30" },
      { tag: "Do", von: "13:30", bis: "15:00" },
    ],
    tutorSeit: "2026-03-03",
    stunden: 14,
  },
  {
    id: "marie-ogris",
    vorname: "Marie",
    nachname: "Ogris",
    klasse: "5AHW",
    faecher: ["Italienisch", "Deutsch"],
    sprachen: ["Deutsch", "Italienisch", "Slowenisch"],
    beschreibung:
      "Ich bin zweisprachig aufgewachsen und weiß, wo man beim Italienisch gern stolpert. Wir üben Grammatik mit kurzen Gesprächen aus dem Alltag.",
    freieZeiten: [
      { tag: "Mo", von: "13:30", bis: "15:00" },
      { tag: "Do", von: "15:00", bis: "16:30" },
    ],
    tutorSeit: "2025-09-29",
    stunden: 38,
  },
  {
    id: "luca-wernig",
    vorname: "Luca",
    nachname: "Wernig",
    klasse: "3BKMD",
    faecher: ["Wirtschaftsinformatik", "Mathematik"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Excel-Formeln, Datenbanken und ein bisschen Programmieren: Ich zeige dir Tricks, die dir bei der nächsten Übung Zeit sparen.",
    freieZeiten: [{ tag: "Fr", von: "12:30", bis: "14:30" }],
    tutorSeit: "2026-11-10",
    stunden: 2,
  },
  {
    id: "emma-sternig",
    vorname: "Emma",
    nachname: "Sternig",
    klasse: "4BKMD",
    faecher: ["Englisch", "Recht"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Vokabeln lerne ich mit dir in kleinen Portionen, Recht mit echten Fällen aus den Nachrichten. So bleibt mehr hängen.",
    freieZeiten: [
      { tag: "Mi", von: "13:30", bis: "14:30" },
      { tag: "Fr", von: "13:00", bis: "14:30" },
    ],
    tutorSeit: "2026-01-19",
    stunden: 18,
  },
  {
    id: "david-petschnig",
    vorname: "David",
    nachname: "Petschnig",
    klasse: "5AKMD",
    faecher: ["Volkswirtschaft", "Betriebswirtschaft", "Recht"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Ich bereite gerade selbst die Matura vor und fasse den Stoff gern in einfachen Skizzen zusammen. Die bekommst du nach der Stunde mit.",
    freieZeiten: [{ tag: "Di", von: "15:00", bis: "16:30" }],
    tutorSeit: "2025-12-01",
    stunden: 22,
  },
  {
    id: "laura-tschernitz",
    vorname: "Laura",
    nachname: "Tschernitz",
    klasse: "3AHK",
    faecher: ["Rechnungswesen", "Deutsch"],
    sprachen: ["Deutsch"],
    beschreibung:
      "Ich war selbst einmal unsicher in Rechnungswesen und weiß, welche Erklärung mir damals geholfen hat. Keine Frage ist zu klein.",
    freieZeiten: [
      { tag: "Mo", von: "12:30", bis: "13:30" },
      { tag: "Mi", von: "12:30", bis: "13:30" },
    ],
    tutorSeit: "2026-10-27",
    stunden: 3,
  },
  {
    id: "felix-hribernig",
    vorname: "Felix",
    nachname: "Hribernig",
    klasse: "4AHK",
    faecher: ["Italienisch", "Spanisch"],
    sprachen: ["Deutsch", "Italienisch", "Spanisch"],
    beschreibung:
      "Ich verbinde Grammatik mit Liedtexten und Serien. Wenn du magst, üben wir auch für mündliche Prüfungen.",
    freieZeiten: [{ tag: "Do", von: "14:00", bis: "16:00" }],
    tutorSeit: "2026-02-10",
    stunden: 12,
  },
  {
    id: "anna-sabitzer",
    vorname: "Anna",
    nachname: "Sabitzer",
    klasse: "3AHW",
    faecher: ["Mathematik", "Englisch"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Ich mag es, wenn es klick macht. Wir fangen bei dem an, was du schon kannst, und bauen darauf auf.",
    freieZeiten: [
      { tag: "Di", von: "13:30", bis: "15:00" },
      { tag: "Fr", von: "12:30", bis: "13:30" },
    ],
    tutorSeit: "2026-09-15",
    stunden: 7,
  },
  {
    id: "tobias-url",
    vorname: "Tobias",
    nachname: "Url",
    klasse: "5AHW",
    faecher: ["Rechnungswesen", "Wirtschaftsinformatik"],
    sprachen: ["Deutsch", "Englisch"],
    beschreibung:
      "Seit drei Jahren dabei. Ich kenne die typischen Schularbeitsaufgaben und habe zu fast jedem Kapitel eine Übungsmappe.",
    freieZeiten: [{ tag: "Mi", von: "15:00", bis: "16:00" }],
    tutorSeit: "2024-10-07",
    stunden: 41,
  },
  {
    id: "valentina-kropfitsch",
    vorname: "Valentina",
    nachname: "Kropfitsch",
    klasse: "4BKMD",
    faecher: ["Slowenisch", "Deutsch"],
    sprachen: ["Deutsch", "Slowenisch"],
    beschreibung:
      "Slowenisch ist meine zweite Muttersprache. Ich helfe dir beim Sprechen, bei Texten und bei der Vorbereitung auf Tests.",
    freieZeiten: [
      { tag: "Mo", von: "14:00", bis: "15:00" },
      { tag: "Do", von: "13:30", bis: "14:30" },
    ],
    tutorSeit: "2026-05-04",
    stunden: 10,
  },
]
