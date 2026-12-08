// Hilfe-Bot, Teil 2: Was der Bot weiß.
//
// Jede „Absicht“ ist ein Thema, zu dem Leute fragen: viele Beispiel-Formulierungen (so wie Schülerinnen und Schüler
// wirklich schreiben, auch mit Mundart und ohne Satzzeichen), Stichwörter, die stark für das Thema sprechen, und eine
// Antwort. Die Antwort ist eine Funktion: Sie liest, was gerade gilt (ab welcher Klasse, wer freigibt, ob Buchen in
// der App eingeschaltet ist, wie viele Tutoren es im gefragten Fach gibt) und antwortet dazu passend.
//
// Neue Themen: einfach unten anhängen. Das kleine Modell (modell.ts) lernt sie beim nächsten Öffnen von selbst.

import { tutorenListe } from "@/lib/abfragen"
import type { Daten } from "@/lib/modell"
import type { Ansicht } from "@/lib/nav"
import { OEFFENTLICH } from "@/lib/schloss"

// ---------------------------------------------------------------------------
// Typen
// ---------------------------------------------------------------------------

export type BotKontext = {
  d: Daten
  ansicht: Ansicht
  ich: string
  /** Ist dieser Menüpunkt für die aktuelle Rolle eingeschaltet? */
  tab: (href: string) => boolean
  istTutor: boolean
}

/** Was der Bot aus der Frage herausliest (zusätzlich zum Thema) */
export type Erkannt = {
  /** Fach, z. B. „Mathematik“ (auch aus „mathe“, „bwl“, „rewe“) */
  fach?: string
  /** Schulstufe, z. B. 2 aus „2. klasse“, „zweite“, „2bkmd“ */
  stufe?: number
}

export type BotLink = { href: string; text: string }

export type BotAntwort = {
  /** Absätze; **so** wird fett */
  text: string[]
  links?: BotLink[]
  /** Knopf „In Teams schreiben“ */
  teams?: { email: string; name: string; text: string }
  /** Weitere Fragen als antippbare Vorschläge */
  vorschlaege?: string[]
  /** Kennung des Themas (für Rückfragen wie „und wie lange dauert das?“) */
  thema?: string
  /** Wie sicher sich der Bot war (0 bis 1) */
  sicherheit?: number
  /** Ernste Antwort (Notfall): wird hervorgehoben */
  ernst?: boolean
}

export type Absicht = {
  id: string
  /** Überschrift für Vorschläge, z. B. „Tutor werden“ */
  thema: string
  /** So fragen Leute danach. Je mehr verschiedene, desto besser versteht der Bot. */
  beispiele: string[]
  /** Wörter, die sehr stark für dieses Thema sprechen (normalisiert, Stämme reichen) */
  stichwoerter?: string[]
  /** Für welche Rollen das Thema gedacht ist (passt es zur Rolle, zählt es etwas mehr) */
  fuer?: Ansicht[]
  /** Nur für diese Rollen überhaupt beantworten (sonst „dafür bist du nicht zuständig“) */
  nurFuer?: Ansicht[]
  antwort: (k: BotKontext, e: Erkannt) => BotAntwort
  /** Fragen, die danach oft kommen */
  weiter?: string[]
}

// ---------------------------------------------------------------------------
// Helfer
// ---------------------------------------------------------------------------

const buchenAn = (k: BotKontext) => k.tab("/buchungen")
const kontakt = (k: BotKontext) => k.d.plattform.kontakt
const vorname = (name: string) => name.split(" ")[0]
const SCHUELER: Ansicht[] = ["schueler", "tutor"]
const PRUEFEND: Ansicht[] = ["sv", "schuladmin", "plattform"]

/** Antwort mit Kontakt-Knopf zur Kontaktperson (stellt der Plattform-Admin unter Regeln & Benachrichtigungen ein) */
function mitKontakt(k: BotKontext, text: string[], nachricht = "Hallo, ich habe eine Frage zur Nachhilfe-Seite:"): BotAntwort {
  const c = kontakt(k)
  return { text, teams: { email: c.email, name: c.name, text: nachricht } }
}

function tutorenIm(k: BotKontext, fach: string) {
  return tutorenListe(k.d).filter((t) => t.profil.faecher.includes(fach) && t.person.id !== k.ich)
}

function zahlText(n: number, eins: string, mehr: string) {
  return n === 0 ? `keine ${mehr}` : n === 1 ? `eine ${eins}` : `${n} ${mehr}`
}

/** Satz zu „Wie macht man einen Termin aus?“ je nach Einstellung der Schule */
function terminWeg(k: BotKontext) {
  return buchenAn(k)
    ? "Auf jeder Tutor-Karte gibt es den Knopf **„Termin buchen“**: Fach, Tag und Uhrzeit wählen, die Person bestätigt dann."
    : "Den Termin macht ihr euch **selbst über Teams** aus: Auf jeder Tutor-Karte gibt es den Knopf **„In Teams schreiben“**, der öffnet gleich den Chat mit der richtigen Person."
}

// ---------------------------------------------------------------------------
// Fächer und Klassen erkennen (Synonyme, Abkürzungen)
// ---------------------------------------------------------------------------

/** Normalisierte Wörter → Fach (zusätzlich zu den Fächern der Schule selbst) */
export const FACH_WOERTER: Record<string, string> = {
  mathe: "Mathematik",
  math: "Mathematik",
  mathematik: "Mathematik",
  mat: "Mathematik",
  rechnen: "Mathematik",
  algebra: "Mathematik",
  geometrie: "Mathematik",
  deutsch: "Deutsch",
  dt: "Deutsch",
  rechtschreibung: "Deutsch",
  grammatik: "Deutsch",
  aufsatz: "Deutsch",
  englisch: "Englisch",
  english: "Englisch",
  engl: "Englisch",
  e: "Englisch",
  italienisch: "Italienisch",
  ital: "Italienisch",
  italiano: "Italienisch",
  it: "Italienisch",
  spanisch: "Spanisch",
  span: "Spanisch",
  espanol: "Spanisch",
  slowenisch: "Slowenisch",
  slow: "Slowenisch",
  slowenski: "Slowenisch",
  rechnungswesen: "Rechnungswesen",
  rewe: "Rechnungswesen",
  rw: "Rechnungswesen",
  buchhaltung: "Rechnungswesen",
  buchfuhrung: "Rechnungswesen",
  betriebswirtschaft: "Betriebswirtschaft",
  bwl: "Betriebswirtschaft",
  bw: "Betriebswirtschaft",
  wirtschaft: "Betriebswirtschaft",
  wirtschaftsinformatik: "Wirtschaftsinformatik",
  wi: "Wirtschaftsinformatik",
  winf: "Wirtschaftsinformatik",
  informatik: "Wirtschaftsinformatik",
  excel: "Wirtschaftsinformatik",
  programmieren: "Wirtschaftsinformatik",
  volkswirtschaft: "Volkswirtschaft",
  vwl: "Volkswirtschaft",
  recht: "Recht",
  jus: "Recht",
  naturwissenschaften: "Naturwissenschaften",
  nawi: "Naturwissenschaften",
  bio: "Naturwissenschaften",
  biologie: "Naturwissenschaften",
  chemie: "Naturwissenschaften",
  physik: "Naturwissenschaften",
}

const ORDNUNG: Record<string, number> = { erste: 1, ersten: 1, erst: 1, zweite: 2, zweiten: 2, zweit: 2, dritte: 3, dritten: 3, dritt: 3, vierte: 4, vierten: 4, viert: 4, funfte: 5, funften: 5, funft: 5 }

/** Fach und Schulstufe aus einer normalisierten Frage holen */
export function erkenne(normal: string, faecher: string[]): Erkannt {
  const aus: Erkannt = {}
  const woerter = normal.split(" ")
  const schule = new Map(faecher.map((f) => [f.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u"), f]))
  for (const w of woerter) {
    const fach = schule.get(w) ?? FACH_WOERTER[w]
    // „e“ und „it“ nur als Fach, wenn ausdrücklich nach Nachhilfe in etwas gefragt wird (sonst zu oft falsch)
    if (fach && (w.length > 2 || /\b(in|fuer|nachhilfe)\s+(e|it)\b/.test(normal)) && faecher.includes(fach)) {
      aus.fach = fach
      break
    }
  }
  // „2 klasse“, „klasse 2“, „zweite klasse“, „2bkmd“, „bin in der 3“
  const ziffer = normal.match(/\b([1-5])\s*(?:klasse|kl|jahrgang|jg)\b|\bklasse\s*([1-5])\b|\b([1-5])[a-d](?:hw|hk|kmd|k|s)?\b/)
  if (ziffer) aus.stufe = Number(ziffer[1] ?? ziffer[2] ?? ziffer[3])
  else {
    const wort = woerter.find((w) => ORDNUNG[w] && /klasse|jahrgang/.test(normal))
    if (wort) aus.stufe = ORDNUNG[wort]
    else {
      const nur = normal.match(/\b(?:bin|in der|in)\s+(?:der\s+)?([1-5])\b/)
      if (nur && /klasse|tutor|nachhilfe|alt/.test(normal)) aus.stufe = Number(nur[1])
    }
  }
  return aus
}

// ---------------------------------------------------------------------------
// Die Themen
// ---------------------------------------------------------------------------

export const ABSICHTEN: Absicht[] = [
  // ======================= Smalltalk =======================
  {
    id: "hallo",
    thema: "Begrüßung",
    beispiele: ["hallo", "hi", "hey", "servus", "griasdi", "guten morgen", "hallo bot", "hey du", "moin", "seas", "guten tag", "hallo ist da wer", "hi wie gehts", "yo"],
    stichwoerter: ["hallo"],
    antwort: (k) => ({
      text: [`Hallo${k.ansicht === "lehrperson" ? "" : "!"} Ich bin der Hilfe-Bot der Nachhilfe-Seite. Frag mich einfach, was du wissen willst, gern auch so, wie du redest.`],
      vorschlaege:
        k.ansicht === "lehrperson"
          ? ["Was muss ich als Lehrperson tun?", "Wie sage ich es meinen Klassen?"]
          : PRUEFEND.includes(k.ansicht)
            ? ["Wie gebe ich eine Anmeldung frei?", "Wie pausiere ich jemanden?"]
            : ["Wie finde ich Nachhilfe?", "Wie werde ich Tutor?", "Kostet das was?"],
    }),
  },
  {
    id: "wie_gehts",
    thema: "Smalltalk",
    beispiele: ["wie geht es dir", "wie gehts", "alles gut bei dir", "was geht", "wie läufts", "bist du gut drauf", "wie geht es dir heute"],
    antwort: () => ({ text: ["Mir geht's gut, danke! Ich bin ein Bot, mir wird nie langweilig. Und wobei kann ich dir helfen?"], vorschlaege: ["Wie finde ich Nachhilfe?", "Wie werde ich Tutor?"] }),
  },
  {
    id: "danke",
    thema: "Smalltalk",
    beispiele: ["danke", "danke dir", "vielen dank", "danke schön", "dankeschön", "super danke", "danke das hat geholfen", "merci", "thx", "voll lieb danke", "ok danke", "perfekt danke"],
    stichwoerter: ["danke"],
    antwort: () => ({ text: ["Gern geschehen! Wenn noch etwas ist, frag einfach."] }),
  },
  {
    id: "tschuess",
    thema: "Smalltalk",
    beispiele: ["tschüss", "bye", "bis bald", "baba", "ciao", "pfiat di", "bis später", "schönen tag noch", "ich geh jetzt"],
    stichwoerter: ["tschuess"],
    antwort: () => ({ text: ["Tschüss und viel Erfolg! Du findest mich jederzeit unter „Hilfe“ oder unten rechts."] }),
  },
  {
    id: "ok",
    thema: "Smalltalk",
    beispiele: ["ok", "okay", "alles klar", "verstanden", "passt", "gut", "aha", "ach so", "achso", "jo passt", "cool"],
    antwort: () => ({ text: ["Alles klar! Frag ruhig weiter, wenn noch etwas unklar ist."] }),
  },
  {
    id: "wer_bist_du",
    thema: "Über den Bot",
    beispiele: [
      "wer bist du",
      "was bist du",
      "bist du ein mensch",
      "bist du ein bot",
      "bist du chatgpt",
      "bist du eine ki",
      "wie funktionierst du",
      "wer hat dich programmiert",
      "bist du echt",
      "liest jemand mit",
      "speicherst du meine fragen",
    ],
    stichwoerter: ["bot", "ki"],
    antwort: (k) => ({
      text: [
        "Ich bin ein kleiner Hilfe-Bot, der **direkt in deinem Browser** läuft. Ich bin kein Mensch und keine große KI wie ChatGPT: Ich kenne nur diese Nachhilfe-Seite, die aber ziemlich gut.",
        "Beim ersten Öffnen lerne ich kurz aus vielen Beispielsätzen (auch mit Tippfehlern und Mundart). Deine Fragen gehen an **keinen Server** und werden nicht gespeichert.",
        `Wenn ich etwas nicht weiß, frag ${kontakt(k).name} in Teams.`,
      ],
    }),
  },
  {
    id: "lob",
    thema: "Smalltalk",
    beispiele: ["du bist toll", "cooler bot", "nice", "super app", "voll gut", "geile seite", "die app ist cool", "gut gemacht", "du bist hilfreich", "mega"],
    antwort: (k) => ({ text: [`Danke, das freut mich! Gemacht hat die Seite ${kontakt(k).name} für die Schülervertretung. Erzähl gern weiter, dass es sie gibt.`] }),
  },
  {
    id: "beleidigung",
    thema: "Smalltalk",
    beispiele: ["du bist dumm", "scheiß bot", "du bist nutzlos", "blöder bot", "du verstehst gar nichts", "halt die klappe", "du bist schlecht", "nervig"],
    antwort: (k) =>
      mitKontakt(
        k,
        ["Tut mir leid, wenn ich dich gerade nicht verstanden habe. Versuch es mit anderen Worten, zum Beispiel „Wie werde ich Tutor?“.", `Oder schreib direkt ${kontakt(k).name} in Teams, ein Mensch hilft dir sicher weiter.`],
        "Hallo, der Bot konnte mir nicht helfen. Meine Frage:"
      ),
  },
  {
    id: "witz",
    thema: "Smalltalk",
    beispiele: ["erzähl einen witz", "sag was lustiges", "mach einen witz", "kennst du einen witz", "mir ist langweilig"],
    antwort: () => {
      const witze = [
        "Warum hat das Mathebuch so traurig geschaut? Es hatte zu viele Probleme. (Dagegen hilft übrigens Nachhilfe.)",
        "Lehrer: „Wer kann mir sagen, was ein Bruch ist?“ Schüler: „Wenn man die Matheschularbeit sieht und das Herz bricht.“",
        "Was ist grün und klopft an die Tür? Ein Klopfsalat.",
      ]
      return { text: [witze[Math.floor(Math.random() * witze.length)]] }
    },
  },
  {
    id: "hilfe_allgemein",
    thema: "Was kann ich fragen?",
    beispiele: ["hilfe", "ich brauche hilfe", "was kannst du", "was kann ich dich fragen", "wobei hilfst du", "keine ahnung was ich machen soll", "ich kenn mich nicht aus", "ich check gar nichts", "wie funktioniert das alles", "erklär mir alles"],
    antwort: (k) => ({
      text: [
        "Ich helfe dir bei allem rund um diese Seite. Ein paar Beispiele:",
        k.ansicht === "lehrperson"
          ? "• Was Sie als Lehrperson tun müssen\n• Wie die Unterschrift funktioniert\n• Wie Sie Ihre Klassen informieren"
          : PRUEFEND.includes(k.ansicht)
            ? "• Anmeldungen freigeben, nachfragen, ablehnen\n• Tutoren pausieren (mit Begründung)\n• Was du wo einstellen kannst"
            : "• Nachhilfe finden und die Person in Teams anschreiben\n• Tutor werden: Blatt, Unterschrift, Hochladen\n• Profil, Privatsphäre und deine Daten",
      ],
      links: [{ href: "/willkommen", text: "Einführung noch einmal ansehen" }],
      vorschlaege: k.ansicht === "lehrperson" ? ["Was muss ich als Lehrperson tun?"] : ["Wie finde ich Nachhilfe?", "Wie werde ich Tutor?", "Wer sieht meine Daten?"],
    }),
  },

  // ======================= Die App =======================
  {
    id: "was_ist_app",
    thema: "Die App",
    beispiele: ["was ist das hier", "wofür ist die app", "was kann die seite", "worum geht es", "was ist nachhilfe chs", "wozu gibt es das", "was macht man hier", "was ist das für eine website", "erklär die app"],
    stichwoerter: ["app"],
    antwort: (k) => ({
      text: [
        "Hier helfen **Schülerinnen und Schüler der CHS einander**: Wer in einem Fach gut ist (ab der " + k.d.plattform.tutorAbStufe + ". Klasse), gibt Jüngeren Nachhilfe.",
        "Du siehst in der Übersicht, wer in welchem Fach hilft und wann die Person Zeit hat. " + terminWeg(k),
      ],
      links: [{ href: "/tutoren", text: "Zur Tutoren-Übersicht" }],
      vorschlaege: ["Kostet das was?", "Wie werde ich Tutor?"],
    }),
  },
  {
    id: "wer_gemacht",
    thema: "Die App",
    beispiele: ["wer hat die app gemacht", "von wem ist die seite", "wer steckt dahinter", "wer hat das programmiert", "ist das von der schule", "wer betreibt das", "ist das offiziell"],
    antwort: (k) =>
      mitKontakt(k, [
        `Die Seite ist ein Projekt der **Schülervertretung der CHS Villach**. Entwickelt hat sie ${kontakt(k).name} (${kontakt(k).klasse}).`,
        "Ideen und Fehler gern direkt in Teams melden.",
      ]),
  },
  {
    id: "kosten",
    thema: "Die App",
    beispiele: ["kostet das was", "ist nachhilfe gratis", "muss ich zahlen", "ist das kostenlos", "was kostet nachhilfe", "darf ich geld verlangen", "bekomme ich geld als tutor", "wird man bezahlt", "wie viel kostet eine stunde"],
    stichwoerter: ["kosten", "kostenlos", "geld", "bezahlen"],
    antwort: () => ({
      text: [
        "Die Nachhilfe hier ist **kostenlos**. Schülerinnen und Schüler helfen einander freiwillig.",
        "Als Tutorin oder Tutor bekommst du kein Geld, dafür lernst du den Stoff selbst noch einmal richtig gut, und es macht sich gut im Lebenslauf.",
      ],
      vorschlaege: ["Wie werde ich Tutor?", "Wie finde ich Nachhilfe?"],
    }),
  },
  {
    id: "app_installieren",
    thema: "Die App",
    beispiele: [
      "app installieren",
      "gibt es eine app",
      "auf den startbildschirm",
      "wie bekomme ich die app aufs handy",
      "app store",
      "play store",
      "download",
      "als app speichern",
      "icon am handy",
      "wie installiere ich das",
      "app herunterladen",
    ],
    stichwoerter: ["installier", "startbildschirm", "download", "herunterlad"],
    antwort: () => ({
      text: [
        "Du kannst die Seite **wie eine App** auf deinen Startbildschirm legen, ganz ohne App Store. Am iPhone über „Teilen“ → „Zum Home-Bildschirm“, am Android-Handy über das Menü (⋮) → „App installieren“.",
        "Musst du aber nicht: Im Browser geht alles genauso.",
      ],
      links: [{ href: "/app-installieren", text: "Schritt für Schritt mit Bildern" }],
    }),
  },
  {
    id: "einfuehrung",
    thema: "Die App",
    beispiele: ["einführung nochmal", "tour", "erklär mir die app nochmal", "onboarding", "begrüßung nochmal ansehen", "anleitung", "tutorial", "rundgang", "wie war das am anfang"],
    stichwoerter: ["einfuhrung", "tour", "tutorial", "anleitung", "rundgang"],
    antwort: () => ({
      text: ["Die Einführung kannst du jederzeit noch einmal ansehen, auch Teile davon überspringen. Du findest sie auch oben rechts im Konto-Menü."],
      links: [{ href: "/willkommen", text: "Einführung starten" }],
    }),
  },
  {
    id: "dunkelmodus",
    thema: "Die App",
    beispiele: ["dunkelmodus", "dark mode", "farben ändern", "seite ist zu hell", "schwarzer hintergrund", "nachtmodus einschalten", "design ändern"],
    stichwoerter: ["dunkelmodus", "hell", "dunkel"],
    antwort: () => ({ text: ["Oben rechts auf dein Bild tippen → **Darstellung**: Hell, Dunkel oder „Wie am Gerät“."] }),
  },
  {
    id: "benachrichtigungen",
    thema: "Die App",
    beispiele: ["glocke", "benachrichtigungen", "wo sehe ich neuigkeiten", "bekomme ich eine email", "werde ich benachrichtigt", "wie erfahre ich ob ich angenommen bin", "rote zahl", "push nachricht"],
    stichwoerter: ["glocke", "benachrichtig"],
    antwort: () => ({
      text: [
        "Neuigkeiten stehen bei der **Glocke** oben rechts. Eine rote Zahl zeigt, wie viele neu sind. Im Menü zeigen rote Zahlen, wo etwas zu tun ist.",
        "E-Mails oder Push-Nachrichten schickt der Prototyp noch nicht.",
      ],
    }),
  },
  {
    id: "anmelden_konto",
    thema: "Konto",
    beispiele: ["wie melde ich mich an", "login", "passwort vergessen", "konto erstellen", "wie registriere ich mich", "brauche ich einen account", "einloggen geht nicht", "mit welchem konto"],
    stichwoerter: ["anmeld", "passwort", "konto"],
    antwort: () => ({
      text: [
        "Angemeldet wirst du mit deinem **Schulkonto** (dasselbe wie für Teams). Ein eigenes Passwort für diese Seite gibt es nicht.",
        "Passwort vergessen? Das setzt die Schul-IT oder das Sekretariat zurück. Im Prototyp gibt es noch keine Anmeldung, du bist als Testperson unterwegs.",
      ],
    }),
  },
  {
    id: "problem_melden",
    thema: "Hilfe",
    beispiele: [
      "etwas funktioniert nicht",
      "bug melden",
      "fehler gefunden",
      "die seite hängt",
      "die app ist kaputt",
      "knopf geht nicht",
      "seite lädt nicht",
      "es kommt eine fehlermeldung",
      "weißer bildschirm",
      "das geht nicht",
      "funktioniert nicht",
      "problem",
    ],
    stichwoerter: ["kaputt", "problem", "bug"],
    antwort: (k) =>
      mitKontakt(
        k,
        [
          "Oh, das sollte nicht sein. Probier zuerst: Seite **neu laden**. Hilft das nicht, schreib bitte kurz, **was du gemacht hast** und **was passiert ist** (ein Screenshot hilft sehr).",
          `${kontakt(k).name} (${kontakt(k).klasse}) kümmert sich darum.`,
        ],
        `Hallo ${kontakt(k).name.split(" ")[0]}, auf der Nachhilfe-Seite funktioniert etwas nicht: `
      ),
  },
  {
    id: "kontakt_person",
    thema: "Hilfe",
    beispiele: ["wen kann ich fragen", "kontakt", "wer ist zuständig", "an wen wende ich mich", "mit wem kann ich reden", "ich will mit einem menschen reden", "bastian", "wie erreiche ich euch", "support"],
    stichwoerter: ["kontakt", "zustandig", "support", "mensch"],
    antwort: (k) => mitKontakt(k, [`Bei Fragen oder Problemen: **${kontakt(k).name}** (${kontakt(k).klasse}), am einfachsten über Teams. Der Knopf unten öffnet gleich den Chat.`]),
  },

  // ======================= Nachhilfe finden =======================
  {
    id: "tutor_finden",
    thema: "Nachhilfe finden",
    beispiele: [
      "wie finde ich einen tutor",
      "ich brauche nachhilfe",
      "wer kann mir helfen",
      "nachhilfe suchen",
      "wo finde ich nachhilfe",
      "ich suche jemanden der mir hilft",
      "ich bin schlecht in der schule",
      "ich verstehe den stoff nicht",
      "ich hab bald eine schularbeit",
      "brauch hilfe für den test",
      "wo sind die tutoren",
    ],
    stichwoerter: ["nachhilfe", "tutor", "find", "such"],
    fuer: SCHUELER,
    antwort: (k, e) => {
      if (e.fach) return fachAntwort(k, e.fach)
      return {
        text: ["Unter **Tutoren** siehst du alle, die gerade Nachhilfe geben: Fächer, Klasse und wann sie Zeit haben. Oben kannst du nach Fach filtern.", terminWeg(k)],
        links: [{ href: "/tutoren", text: "Zu den Tutoren" }],
        vorschlaege: ["Gibt es jemanden für Mathe?", "Wie schreibe ich einem Tutor?"],
      }
    },
  },
  {
    id: "tutor_fach",
    thema: "Nachhilfe finden",
    beispiele: [
      "gibt es jemanden für mathe",
      "nachhilfe in englisch",
      "wer hilft in deutsch",
      "ich bin schlecht in mathe",
      "brauche hilfe in rechnungswesen",
      "wer kann bwl",
      "tutor für italienisch",
      "gibt es spanisch nachhilfe",
      "wer erklärt mir mathe",
      "ich check rewe nicht",
      "mathe nachhilfe",
    ],
    fuer: SCHUELER,
    antwort: (k, e) => {
      if (e.fach) return fachAntwort(k, e.fach)
      return faecherAntwort(k)
    },
  },
  {
    id: "faecher_liste",
    thema: "Nachhilfe finden",
    beispiele: ["welche fächer gibt es", "welche fächer kann man wählen", "in welchen fächern gibt es nachhilfe", "fächerliste", "welches fach", "gibt es physik"],
    stichwoerter: ["fach"],
    antwort: (k, e) => (e.fach ? fachAntwort(k, e.fach) : faecherAntwort(k)),
  },
  {
    id: "tutor_anzahl",
    thema: "Nachhilfe finden",
    beispiele: ["wie viele tutoren gibt es", "wie viele helfen mit", "wie viele nachhilfelehrer", "anzahl tutoren", "sind viele dabei"],
    antwort: (k, e) => {
      if (e.fach) return fachAntwort(k, e.fach)
      const n = tutorenListe(k.d).length
      return { text: [`Gerade stehen **${n}** Tutorinnen und Tutoren in der Übersicht.`], links: [{ href: "/tutoren", text: "Alle ansehen" }] }
    },
  },
  {
    id: "kontakt_tutor",
    thema: "Nachhilfe finden",
    beispiele: [
      "wie schreibe ich einem tutor",
      "wie kontaktiere ich jemanden",
      "in teams schreiben",
      "wie erreiche ich den tutor",
      "wie frage ich ob jemand zeit hat",
      "teams knopf",
      "nachricht an tutor",
      "wie melde ich mich bei der person",
      "anschreiben",
    ],
    stichwoerter: ["schreib", "kontaktier", "teams", "anschreib"],
    fuer: SCHUELER,
    antwort: (k) => ({
      text: [
        k.tab("/nachrichten")
          ? "Auf jeder Tutor-Karte gibt es den Knopf **„Nachricht“**. Du kannst die Person aber auch in Teams anschreiben."
          : "Auf jeder Tutor-Karte gibt es den Knopf **„In Teams schreiben“**. Er öffnet Teams und hat die richtige Person schon ausgewählt, sogar mit einem ersten Satz.",
        "Schreib kurz, **in welchem Fach** du Hilfe brauchst und **wann** du Zeit hast. Dann macht ihr euch einen Termin aus.",
      ],
      links: [{ href: "/tutoren", text: "Zu den Tutoren" }],
      vorschlaege: ["Teams öffnet sich nicht", "Der Tutor antwortet nicht"],
    }),
  },
  {
    id: "teams_geht_nicht",
    thema: "Nachhilfe finden",
    beispiele: ["teams öffnet sich nicht", "teams knopf geht nicht", "ich habe kein teams", "teams installieren", "teams am handy", "teams fragt nach anmeldung", "falsches konto in teams", "teams im browser"],
    stichwoerter: ["teams"],
    antwort: () => ({
      text: [
        "Der Knopf öffnet Teams im Browser oder in der App. Wichtig: in Teams mit deinem **Schulkonto** angemeldet sein.",
        "Am Handy am besten die **Microsoft-Teams-App** installieren (gratis im App Store oder Play Store). Fragt der Browser „Teams öffnen?“, tipp auf **Öffnen**.",
        "Klappt es trotzdem nicht: In Teams oben auf **Chat** → **Neuer Chat** und den Namen der Person eintippen.",
      ],
    }),
  },
  {
    id: "termin_ausmachen",
    thema: "Nachhilfe finden",
    beispiele: ["wie buche ich einen termin", "termin ausmachen", "wie vereinbare ich eine stunde", "wann treffen wir uns", "termin vereinbaren", "session buchen", "wie läuft eine nachhilfestunde ab", "wie oft", "wie lange dauert eine stunde"],
    stichwoerter: ["termin", "buch", "session"],
    fuer: SCHUELER,
    antwort: (k) => ({
      text: [terminWeg(k), "Wie oft und wie lange, entscheidet ihr selbst. Eine Stunde pro Woche ist ein guter Anfang."],
      links: [{ href: buchenAn(k) ? "/buchungen" : "/tutoren", text: buchenAn(k) ? "Meine Buchungen" : "Zu den Tutoren" }],
    }),
  },
  {
    id: "wo_nachhilfe",
    thema: "Nachhilfe finden",
    beispiele: ["wo findet die nachhilfe statt", "wo ist die nachhilfe", "wo trifft man sich", "online oder in der schule", "welcher raum", "treffen wir uns in der schule", "geht das online", "über teams lernen", "in der bibliothek", "wo findet das statt", "an welchem ort"],
    stichwoerter: ["raum", "online", "vorort", "wo"],
    antwort: () => ({
      text: [
        "Das macht ihr euch aus: **in der Schule** (zum Beispiel in der Bibliothek oder einer freien Klasse nach dem Unterricht) oder **online** über einen Teams-Anruf.",
        "Auf den Tutor-Karten steht, ob jemand lieber vor Ort, online oder beides macht.",
      ],
    }),
  },
  {
    id: "tutor_antwortet_nicht",
    thema: "Nachhilfe finden",
    beispiele: ["tutor antwortet nicht", "keine antwort bekommen", "niemand meldet sich", "wie lange muss ich warten", "er hat nicht zurückgeschrieben", "sie liest meine nachricht nicht"],
    stichwoerter: ["antwort"],
    fuer: SCHUELER,
    antwort: (k) => ({
      text: [
        "Gib der Person ein, zwei Schultage Zeit, Tutoren sind auch nur Schüler mit Schularbeiten. 😉",
        "Meldet sich niemand, schreib einfach jemand anderem im selben Fach. Passiert das öfter mit derselben Person, sag gern der Schülervertretung Bescheid.",
      ],
      links: [{ href: "/tutoren", text: "Andere Tutoren ansehen" }],
      teams: { email: kontakt(k).email, name: kontakt(k).name, text: "Hallo, ein Tutor antwortet seit Tagen nicht:" },
    }),
  },
  {
    id: "absagen",
    thema: "Nachhilfe finden",
    beispiele: ["wie sage ich ab", "ich kann nicht kommen", "termin absagen", "verschieben", "ich bin krank", "absage", "ich schaffe es nicht"],
    stichwoerter: ["absag", "verschieb"],
    antwort: (k) => ({
      text: [
        buchenAn(k)
          ? "Unter **Meine Buchungen** den Termin öffnen → „Absagen“. Bitte so früh wie möglich, damit die andere Person planen kann."
          : "Sag der anderen Person **so früh wie möglich in Teams** Bescheid und schlag gleich einen neuen Termin vor. Das ist fair und spart Wartezeit.",
      ],
    }),
  },
  {
    id: "hausuebung_machen",
    thema: "Nachhilfe finden",
    beispiele: ["kannst du meine hausübung machen", "löse die aufgabe", "rechne das für mich", "schreib meinen aufsatz", "was ist die lösung", "sag mir die antwort für den test", "hilf mir bei mathe aufgabe"],
    stichwoerter: ["hausuebung", "losung", "aufgab"],
    antwort: (k, e) => ({
      text: [
        "Hausübungen mache ich nicht, ich kenne mich nur mit dieser Seite aus. 😅 Aber genau dafür gibt es die Tutorinnen und Tutoren: Sie erklären dir den Stoff, bis du es selbst kannst.",
      ],
      links: [{ href: e.fach ? `/tutoren?fach=${encodeURIComponent(e.fach)}` : "/tutoren", text: e.fach ? `Tutoren für ${e.fach}` : "Tutor finden" }],
    }),
  },
  {
    id: "problem_mit_person",
    thema: "Hilfe",
    beispiele: [
      "tutor war gemein",
      "problem mit meinem tutor",
      "streit mit schüler",
      "jemand belästigt mich",
      "er schreibt mir komische sachen",
      "ich fühle mich unwohl",
      "jemand beleidigt mich",
      "tutor ist nicht gekommen",
      "jemand nervt mich in teams",
      "mobbing",
    ],
    stichwoerter: ["gemein", "belastig", "streit", "unwohl", "beleidig", "mobbing"],
    antwort: (k) => ({
      ...mitKontakt(
        k,
        [
          "Danke, dass du es sagst. Das muss sich niemand gefallen lassen.",
          `Schreib bitte der **Schülervertretung** oder direkt ${kontakt(k).name}. Die Person kann dann pausiert werden, bis alles geklärt ist. In Teams kannst du Leute auch **blockieren** (beim Namen auf „…“).`,
          "Sprich auch mit einer Lehrperson, der du vertraust. Wenn es dir nicht gut geht: **Rat auf Draht 147**, kostenlos, anonym, rund um die Uhr.",
        ],
        "Hallo, ich habe ein Problem mit einer Person auf der Nachhilfe-Seite:"
      ),
      ernst: true,
    }),
  },

  // ======================= Tutor werden =======================
  {
    id: "tutor_werden",
    thema: "Tutor werden",
    beispiele: [
      "wie werde ich tutor",
      "ich möchte nachhilfe geben",
      "ich will unterrichten",
      "anmelden als tutor",
      "kann ich helfen",
      "ich bin gut in mathe und will helfen",
      "wie kann ich nachhilfe geben",
      "tutor werden",
      "ich möchte unterrichten",
      "wie bewerbe ich mich",
      "bewerbung als tutor",
      "selber nachhilfe geben",
    ],
    stichwoerter: ["unterricht", "bewerb", "werd", "geb"],
    fuer: SCHUELER,
    antwort: (k, e) => {
      const ab = k.d.plattform.tutorAbStufe
      if (k.istTutor) return { text: ["Du gibst schon Nachhilfe! Fächer, Text und Zeiten änderst du in deinem Tutor-Bereich."], links: [{ href: "/tutor-werden", text: "Mein Tutor-Bereich" }] }
      const zuJung = e.stufe !== undefined && e.stufe < ab
      return {
        text: [
          zuJung ? `Tutor werden geht ab der **${ab}. Klasse**. Du bist in der ${e.stufe}., also noch ein bisschen Geduld!` : `So geht's (ab der **${ab}. Klasse**):`,
          ...(zuJung
            ? []
            : [
                "1. Unter **Tutor werden** Fächer wählen, je Fach deine Lehrperson eintragen, ein paar Sätze über dich schreiben. Alles wird automatisch gespeichert.",
                "2. **Speichern** → du bekommst ein Blatt als PDF (eins je Lehrperson).",
                k.d.plattform.unterschrift.inApp
                  ? "3. Die Lehrperson **unterschreibt** gleich in der App (oder auf dem ausgedruckten Blatt, dann ein Foto davon **hochladen**). Dann **Senden**."
                  : "3. Ausdrucken, von der Lehrperson **unterschreiben** lassen, Foto davon **hochladen**, **Senden**.",
                "4. Die **Schülervertretung** prüft und gibt dich frei. Dann stehst du in der Übersicht.",
              ]),
        ],
        links: zuJung ? [{ href: "/tutoren", text: "Bis dahin: Tutoren ansehen" }] : [{ href: "/tutor-werden", text: "Jetzt Tutor werden" }],
        vorschlaege: zuJung ? [] : ["Was ist das Blatt?", "Ich habe keinen Drucker", "Wie lange dauert die Freigabe?"],
      }
    },
  },
  {
    id: "tutor_ab_klasse",
    thema: "Tutor werden",
    beispiele: [
      "ab welcher klasse",
      "darf ich in der 2 klasse tutor werden",
      "wie alt muss man sein",
      "ich bin in der ersten klasse kann ich tutor werden",
      "ab wann darf man nachhilfe geben",
      "bin 2. klasse geht das",
      "erste klasse tutor",
      "mindestalter",
      "ab welchem jahrgang",
    ],
    stichwoerter: ["klasse", "alt", "jahrgang", "ab"],
    antwort: (k, e) => {
      const ab = k.d.plattform.tutorAbStufe
      const text =
        e.stufe === undefined
          ? `Tutor werden kannst du **ab der ${ab}. Klasse**.`
          : e.stufe >= ab
            ? `Ja! Du bist in der ${e.stufe}. Klasse, Tutor werden geht ab der **${ab}.** Leg los!`
            : `Noch nicht: Tutor werden geht **ab der ${ab}. Klasse**, du bist in der ${e.stufe}. Bis dahin findest du in der Übersicht Hilfe für dich selbst.`
      return { text: [text], links: [{ href: e.stufe !== undefined && e.stufe < ab ? "/tutoren" : "/tutor-werden", text: e.stufe !== undefined && e.stufe < ab ? "Tutoren ansehen" : "Tutor werden" }] }
    },
  },
  {
    id: "tutor_voraussetzungen",
    thema: "Tutor werden",
    beispiele: ["was brauche ich um tutor zu werden", "muss ich sehr gut sein", "welche noten brauche ich", "voraussetzungen", "bin ich gut genug", "brauche ich einen einser", "was muss ich können"],
    stichwoerter: ["voraussetz", "not", "gut genug"],
    antwort: (k) => ({
      text: [
        `Du musst mindestens in der **${k.d.plattform.tutorAbStufe}. Klasse** sein, und deine **Lehrperson** im Fach muss mit ihrer Unterschrift bestätigen, dass du es gut genug kannst. Eine bestimmte Note ist nicht vorgeschrieben.`,
        "Wichtig ist auch: Geduld, Freude am Erklären und dass du zuverlässig bist.",
      ],
      links: [{ href: "/tutor-werden", text: "Tutor werden" }],
    }),
  },
  {
    id: "blatt_was",
    thema: "Tutor werden",
    beispiele: ["was ist das blatt", "wofür ist das pdf", "bestätigungsblatt", "warum brauche ich eine unterschrift", "was steht auf dem zettel", "wozu der zettel", "was ist das formular"],
    stichwoerter: ["blatt", "unterschrift"],
    antwort: () => ({
      text: [
        "Auf dem **Bestätigungsblatt** stehen dein Name, deine Klasse und die Fächer. Deine Lehrperson kreuzt das Fach an und **unterschreibt**, dass du es gut genug kannst, um anderen zu helfen.",
        "So weiß die Schülervertretung, dass die Nachhilfe auch wirklich hilft.",
      ],
      vorschlaege: ["Wo finde ich das PDF?", "Ich habe mehrere Lehrer"],
    }),
  },
  {
    id: "blatt_wo",
    thema: "Tutor werden",
    beispiele: ["wo finde ich das pdf", "wo ist das blatt", "pdf herunterladen", "wo bekomme ich den zettel", "blatt nochmal herunterladen", "pdf öffnet nicht", "pdf weg"],
    stichwoerter: ["blatt", "pdf"],
    fuer: SCHUELER,
    antwort: () => ({
      text: [
        "Das Blatt entsteht, sobald du unter **Tutor werden** auf **„Speichern und Blatt erstellen“** drückst. Danach steht bei jedem Blatt **„PDF herunterladen“** und **„Öffnen und drucken“**.",
        "Du kannst es jederzeit noch einmal herunterladen, bis du die Anmeldung sendest.",
      ],
      links: [{ href: "/tutor-werden", text: "Zu meinen Blättern" }],
    }),
  },
  {
    id: "blatt_mehrere",
    thema: "Tutor werden",
    beispiele: [
      "mehrere lehrer",
      "gleiche lehrperson für zwei fächer",
      "wie viele blätter brauche ich",
      "brauche ich für jedes fach ein blatt",
      "zwei fächer gleicher lehrer",
      "gleicher lehrer für mathe und deutsch",
      "selbe lehrerin in zwei fächern",
      "ein lehrer für mehrere fächer",
      "verschiedene lehrer pro fach",
      "ich habe zwei verschiedene lehrer",
      "ein zettel für alles",
    ],
    stichwoerter: ["mehrer", "gleich", "jedes fach"],
    antwort: () => ({
      text: [
        "Du bekommst **ein Blatt je Lehrperson**. Unterrichtet dich dieselbe Lehrperson in mehreren Fächern (z. B. Mathe und Rechnungswesen), stehen beide Fächer **auf einem Blatt**, dann reicht eine Unterschrift.",
        "Beim Eintragen gibt es dafür den Knopf „Dieselbe wie in …“. Groß- und Kleinschreibung oder ein „Mag.“ davor sind egal.",
      ],
    }),
  },
  {
    id: "drucken",
    thema: "Tutor werden",
    beispiele: ["wie drucke ich", "ich habe keinen drucker", "wo kann ich drucken", "drucker geht nicht", "kann ich das blatt am handy zeigen", "muss ich ausdrucken", "drucken in der schule"],
    stichwoerter: ["druck"],
    antwort: (k) => ({
      text: [
        ...(k.d.plattform.unterschrift.inApp
          ? ["Oft musst du gar nicht drucken: Hat deine Lehrperson ein Konto in der App, bekommt sie das Blatt dort und kann gleich in der App unterschreiben. Unter **Tutor werden** steht bei jedem Blatt, ob es auch in der App angekommen ist."]
          : []),
        "Kein Drucker daheim? Kein Problem: **In der Schule** kannst du drucken (frag im Sekretariat, in der Bibliothek oder deine Klassenvorständin bzw. deinen Klassenvorstand).",
        "Zur Not: Schick das PDF jemandem mit Drucker oder frag die Schülervertretung.",
      ],
    }),
  },
  {
    id: "lehrperson_unterschrift",
    thema: "Tutor werden",
    beispiele: [
      "lehrer will nicht unterschreiben",
      "lehrperson nicht da",
      "lehrer ist krank",
      "wer muss unterschreiben",
      "welcher lehrer muss unterschreiben",
      "mein lehrer ist neu",
      "anderer lehrer darf unterschreiben",
      "lehrer sagt nein",
    ],
    stichwoerter: ["unterschrift", "lehrperson"],
    antwort: (k) =>
      mitKontakt(k, [
        "Unterschreiben soll die Lehrperson, die dich **im Moment in diesem Fach** unterrichtet.",
        "Ist sie länger nicht da, darf auch eine andere Lehrperson aus dem Fach unterschreiben. Trag dann deren Namen ein (unter „Angaben ändern“).",
        "Sagt die Lehrperson Nein, nimm das ernst: Vielleicht klappt es im nächsten Semester. Bei Fragen hilft die SV.",
      ]),
  },
  {
    id: "angaben_aendern",
    thema: "Tutor werden",
    beispiele: ["falschen lehrer eingetragen", "angaben ändern", "fach ändern", "tippfehler im namen", "anderes fach wählen", "ich hab mich vertippt", "nochmal bearbeiten", "lehrer ändern"],
    stichwoerter: ["andern", "bearbeit", "vertipp"],
    antwort: (k) =>
      k.istTutor
        ? { text: ["Als Tutorin oder Tutor änderst du Fächer, Text und Zeiten unter **Profil & Privatsphäre** → **Tutor-Profil**."], links: [{ href: "/profil#tutor-profil", text: "Tutor-Profil bearbeiten" }] }
        : {
      text: [
        "Solange du noch **nicht gesendet** hast: Unter **Tutor werden** auf **„Angaben ändern“**. Deine Eingaben bleiben, die Blätter werden danach neu erstellt (schon Hochgeladenes musst du dann neu hochladen).",
        "Schon gesendet? Dann „Anmeldung zurückziehen“ und neu anmelden, oder bei einer Rückfrage der SV einfach in der Antwort schreiben.",
      ],
      links: [{ href: "/tutor-werden", text: "Tutor werden" }],
    },
  },
  {
    id: "hochladen",
    thema: "Tutor werden",
    beispiele: ["wie lade ich hoch", "wie fotografiere ich das blatt", "upload", "unterschriebenes blatt hochladen", "foto vom zettel", "scan hochladen", "wo lade ich das hoch", "wie schicke ich das blatt"],
    stichwoerter: ["hochlad", "foto", "scan"],
    antwort: () => ({
      text: [
        "Unter **Tutor werden** bei jedem Blatt auf **„Unterschrieben hochladen“**. Am Handy kannst du direkt ein **Foto** machen.",
        "Tipps: Blatt flach auf den Tisch, gutes Licht, ganzes Blatt im Bild, Unterschrift gut lesbar. Ein PDF vom Scanner geht auch.",
      ],
      links: [{ href: "/tutor-werden", text: "Zum Hochladen" }],
    }),
  },
  {
    id: "upload_problem",
    thema: "Tutor werden",
    beispiele: ["hochladen geht nicht", "datei zu groß", "foto unscharf", "falsches format", "heic geht nicht", "pdf zu groß", "upload fehler", "das bild wird nicht angenommen", "speicher voll"],
    stichwoerter: ["hochlad", "gross", "format"],
    antwort: (k) =>
      mitKontakt(k, [
        "Erlaubt sind **Fotos (JPG, PNG)** und **PDFs bis 1,2 MB**. Fotos werden automatisch verkleinert.",
        "Geht ein iPhone-Foto (HEIC) nicht: In den iPhone-Einstellungen → Kamera → Formate → **„Maximale Kompatibilität“**, oder einfach einen Screenshot vom Foto hochladen.",
        "Klappt es trotzdem nicht, schreib kurz in Teams, was passiert.",
      ]),
  },
  {
    id: "senden_grau",
    thema: "Tutor werden",
    beispiele: ["senden geht nicht", "senden knopf grau", "kann nicht senden", "senden ist ausgegraut", "wo ist senden", "abschicken geht nicht", "wie schicke ich die anmeldung ab"],
    stichwoerter: ["send", "abschick"],
    antwort: () => ({
      text: ["**Senden** geht erst, wenn **jedes Blatt** unterschrieben ist: in der App oder als Foto oder PDF hochgeladen. Neben jedem Blatt steht, ob es noch fehlt („Unterschrift fehlt noch“)."],
      links: [{ href: "/tutor-werden", text: "Zu meinen Blättern" }],
    }),
  },
  {
    id: "gespeichert",
    thema: "Tutor werden",
    beispiele: ["wird das gespeichert", "habe die app geschlossen", "sind meine angaben weg", "später weitermachen", "muss ich alles nochmal eintippen", "zwischenspeichern", "was wenn ich die seite schließe"],
    stichwoerter: ["gespeichert", "speicher", "weitermach"],
    antwort: () => ({
      text: ["Ja, keine Sorge: Alles, was du bei „Tutor werden“ eintippst, wird **sofort automatisch gespeichert**. Schließ die App ruhig und mach später weiter (im Prototyp auf demselben Gerät und im selben Browser)."],
    }),
  },
  {
    id: "status_anmeldung",
    thema: "Tutor werden",
    beispiele: [
      "wie lange dauert die freigabe",
      "wann werde ich freigegeben",
      "wo sehe ich ob ich angenommen bin",
      "status meiner anmeldung",
      "wurde ich schon angenommen",
      "warte schon lange",
      "wie lange dauert das",
      "bin ich schon tutor",
    ],
    stichwoerter: ["freigab", "angenomm", "status", "dauer"],
    antwort: (k) => ({
      text: [
        "Den Stand siehst du unter **Tutor werden** (die Leiste oben zeigt den Schritt). Sobald es etwas Neues gibt, kommt eine Nachricht bei der **Glocke**.",
        "Meist geht die Freigabe in ein paar Schultagen. Dauert es länger als eine Woche, frag gern nach.",
      ],
      links: [{ href: "/tutor-werden", text: "Meine Anmeldung" }],
      teams: { email: kontakt(k).email, name: kontakt(k).name, text: "Hallo, wie ist der Stand meiner Tutor-Anmeldung?" },
    }),
  },
  {
    id: "rueckfrage",
    thema: "Tutor werden",
    beispiele: ["rückfrage beantworten", "sv hat nachgefragt", "es gibt eine rückfrage", "wo antworte ich", "frage von der schülervertretung"],
    stichwoerter: ["ruckfrag", "nachgefragt"],
    antwort: () => ({ text: ["Die Rückfrage steht unter **Tutor werden**. Darunter ist ein Feld „Deine Antwort“, einfach reinschreiben und senden."], links: [{ href: "/tutor-werden", text: "Zur Rückfrage" }] }),
  },
  {
    id: "abgelehnt",
    thema: "Tutor werden",
    beispiele: ["ich wurde abgelehnt", "warum abgelehnt", "nochmal bewerben", "anmeldung abgelehnt was jetzt", "kann ich es nochmal versuchen", "absage bekommen"],
    stichwoerter: ["abgelehnt"],
    antwort: () => ({
      text: [
        "Schade! Die **Begründung** steht unter **Tutor werden**. Oft ist es nur ein Foto, das unscharf war, oder eine fehlende Unterschrift.",
        "Du kannst dich **jederzeit neu anmelden**, deine Angaben von vorher sind schon eingetragen.",
      ],
      links: [{ href: "/tutor-werden", text: "Begründung lesen" }],
    }),
  },
  {
    id: "zurueckziehen",
    thema: "Tutor werden",
    beispiele: ["anmeldung zurückziehen", "will doch nicht tutor sein", "bewerbung löschen", "anmeldung abbrechen", "ich habe es mir anders überlegt", "anmeldung stornieren"],
    stichwoerter: ["zuruckzieh", "abbrech"],
    antwort: () => ({ text: ["Unter **Tutor werden** gibt es **„Anmeldung zurückziehen“**. Dann wird alles gelöscht, auch die hochgeladenen Blätter. Neu anmelden geht jederzeit."] }),
  },
  {
    id: "wer_gibt_frei",
    thema: "Tutor werden",
    beispiele: ["wer gibt frei", "wer entscheidet", "wer entscheidet ob ich tutor werde", "wer prüft meine anmeldung", "wer sieht mein blatt", "wer bestätigt mich", "wer nimmt mich an", "wer schaut sich das an"],
    stichwoerter: ["entscheid", "freigeb"],
    antwort: (k) => {
      const f = k.d.plattform.freigabeDurch
      const wer = [f.sv ? "die **Schülervertretung**" : null, f.schuladmin ? "die **Schuladmins**" : null, `${kontakt(k).name}`].filter(Boolean).join(", ")
      return { text: [`Freigeben kann ${wer}. Nur diese Personen sehen auch deine hochgeladenen Blätter.`] }
    },
  },

  // ======================= Als Tutor =======================
  {
    id: "profil_aendern",
    thema: "Als Tutor",
    beispiele: ["fächer ändern", "zeiten ändern", "beschreibung ändern", "tutor profil bearbeiten", "freie zeiten anpassen", "neues fach hinzufügen", "text über mich ändern"],
    stichwoerter: ["profil", "zeit", "andern"],
    fuer: ["tutor"],
    antwort: () => ({ text: ["Unter **Profil & Privatsphäre** → **Tutor-Profil**: Fächer, Text, Sprachen und freie Zeiten. Änderungen gelten sofort."], links: [{ href: "/profil#tutor-profil", text: "Tutor-Profil bearbeiten" }] }),
  },
  {
    id: "pause_machen",
    thema: "Als Tutor",
    beispiele: ["pause machen", "keine zeit mehr", "vor der matura pausieren", "nicht mehr tutor sein", "aufhören als tutor", "kurz pausieren", "urlaub", "tutor rolle zurückgeben"],
    stichwoerter: ["paus", "aufhor"],
    fuer: ["tutor"],
    antwort: () => ({
      text: [
        "Kein Problem! Unter **Profil & Privatsphäre** → Tutor-Profil kannst du **pausieren**: Dann stehst du nicht mehr in der Übersicht, bis du die Pause beendest.",
        "Ganz aufhören geht dort auch („Tutor-Rolle zurückgeben“).",
      ],
      links: [{ href: "/profil#tutor-profil", text: "Zum Tutor-Profil" }],
    }),
  },
  {
    id: "pausiert_warum",
    thema: "Als Tutor",
    beispiele: ["warum bin ich pausiert", "mein profil ist pausiert", "pausiert von der sv", "ich stehe nicht mehr in der liste", "warum sieht mich keiner", "gesperrt als tutor"],
    stichwoerter: ["pausiert", "gesperrt"],
    antwort: (k) =>
      mitKontakt(
        k,
        ["Wurdest du von der SV pausiert, steht der **Grund** unter **Tutor werden** bzw. „Mein Tutor-Bereich“. Die Pause kann nur die SV beenden.", "Möchtest du etwas dazu sagen, schreib bitte in Teams."],
        "Hallo, mein Tutor-Profil wurde pausiert. Können wir kurz reden?"
      ),
  },
  {
    id: "zertifikat",
    thema: "Als Tutor",
    beispiele: ["bekomme ich eine bestätigung", "zertifikat", "stunden zählen", "nachweis für bewerbung", "bestätigung für den lebenslauf", "urkunde"],
    stichwoerter: ["zertifikat", "nachweis", "bestatig"],
    antwort: (k) =>
      k.tab("/zertifikat")
        ? { text: ["Unter **Zertifikat** siehst du deine gegebenen Stunden und kannst eine Bestätigung ausdrucken."], links: [{ href: "/zertifikat", text: "Zum Zertifikat" }] }
        : mitKontakt(k, ["Ein Zertifikat in der App gibt es gerade nicht, weil die Termine privat über Teams laufen. Frag die Schülervertretung, wenn du eine Bestätigung brauchst."]),
  },
  {
    id: "erklaer_tipps",
    thema: "Als Tutor",
    beispiele: ["tipps für nachhilfe", "wie erkläre ich gut", "erste stunde", "wie bereite ich mich vor", "was mache ich in der ersten stunde", "wie gebe ich gute nachhilfe", "ich bin nervös"],
    stichwoerter: ["tipp", "erklar", "vorbereit"],
    antwort: () => ({
      text: [
        "Ein paar Tipps aus der Praxis:",
        "• Frag zuerst, **was genau** unklar ist und wann die nächste Schularbeit ist.\n• Lass die Person **selbst rechnen oder schreiben**, du hilfst nur nach.\n• Lieber ein Beispiel mehr als zu schnell weiter.\n• Lob, wenn etwas klappt.\n• Am Ende kurz zusammenfassen und eine kleine Übung mitgeben.",
      ],
    }),
  },

  // ======================= Profil, Datenschutz =======================
  {
    id: "was_sehen_andere",
    thema: "Profil & Daten",
    beispiele: ["was sehen andere von mir", "ist mein name sichtbar", "wer sieht mich", "sieht man meine klasse", "kann jeder mein profil sehen", "bin ich öffentlich", "wer sieht meine daten"],
    stichwoerter: ["sicht", "sieht", "sehen"],
    antwort: () => ({
      text: [
        "Als Schülerin oder Schüler sieht dich niemand in einer Liste. Als **Tutorin oder Tutor** stehst du in der Übersicht **deiner Schule** (sonst nirgends): Name, Klasse, Fächer, dein Text und deine freien Zeiten.",
        "Unter **Profil & Privatsphäre** stellst du ein, was andere sehen.",
      ],
      links: [{ href: "/profil", text: "Profil & Privatsphäre" }],
    }),
  },
  {
    id: "foto",
    thema: "Profil & Daten",
    beispiele: ["profilfoto ändern", "bild hochladen", "foto löschen", "profilbild", "avatar ändern", "figur ändern", "mein bild"],
    stichwoerter: ["foto", "bild", "avatar"],
    antwort: () => ({ text: ["Unter **Profil & Privatsphäre** → **Profilfoto** kannst du ein Foto hochladen, zuschneiden oder wieder entfernen. Ohne Foto zeigt die App eine gezeichnete Figur."], links: [{ href: "/profil", text: "Zum Profil" }] }),
  },
  {
    id: "daten_loeschen",
    thema: "Profil & Daten",
    beispiele: ["daten löschen", "konto löschen", "was ist über mich gespeichert", "dsgvo", "daten herunterladen", "auskunft", "account löschen", "alles löschen"],
    stichwoerter: ["losch", "dsgvo", "gespeichert", "auskunft"],
    antwort: () => ({
      text: ["Unter **Profil & Privatsphäre** → **Meine Daten** siehst du alles, was gespeichert ist, kannst es als Datei herunterladen und eine **Löschung** anfragen."],
      links: [
        { href: "/profil", text: "Meine Daten" },
        { href: "/datenschutz", text: "Datenschutz-Info" },
      ],
    }),
  },
  {
    id: "cookies_tracking",
    thema: "Profil & Daten",
    beispiele: ["cookies", "tracking", "werden meine daten verkauft", "spioniert die app", "werbung tracking", "google analytics", "wer verdient an meinen daten"],
    stichwoerter: ["cooki", "track", "verkauf"],
    antwort: () => ({ text: ["Keine Tracking-Cookies, keine Statistik-Dienste, keine Weitergabe an Werbung. Die Seite lädt nichts von fremden Servern."], links: [{ href: "/cookies", text: "Was im Browser gespeichert ist" }] }),
  },
  {
    id: "unter14",
    thema: "Profil & Daten",
    beispiele: ["ich bin unter 14", "eltern zustimmung", "fragt die app nach dem alter", "müssen meine eltern zustimmen", "bin 13", "einverständnis der eltern", "wie alt muss ich sein"],
    stichwoerter: ["eltern", "14", "alter"],
    antwort: () => ({
      text: ["Die App fragt **nicht nach deinem Alter** und speichert kein Geburtsdatum. An der CHS darfst du selbst über deine Daten entscheiden, deine Eltern müssen nichts unterschreiben."],
      links: [{ href: "/datenschutz#ds-alter", text: "Datenschutz: Dein Alter" }],
    }),
  },
  {
    id: "konto_pausiert",
    thema: "Konto",
    beispiele: ["mein konto ist pausiert", "ich kann nichts mehr machen", "konto gesperrt", "warum bin ich gesperrt", "zugang gesperrt"],
    stichwoerter: ["gesperrt", "pausiert"],
    antwort: (k) => mitKontakt(k, ["Ist dein Konto pausiert, siehst du beim Öffnen einen Hinweis mit dem **Grund**. Beenden kann die Pause nur der Plattform-Admin.", "Schreib in Teams, dann klärt ihr das."], "Hallo, mein Konto auf der Nachhilfe-Seite ist pausiert:"),
  },

  // ======================= Rollen =======================
  {
    id: "sv_was",
    thema: "Schülervertretung",
    beispiele: ["was ist die sv", "wer ist in der sv", "schülervertretung", "was macht die sv", "wer sind die schulsprecher"],
    stichwoerter: ["sv"],
    antwort: () => ({
      text: ["Die **Schülervertretung (SV)** vertritt alle Schülerinnen und Schüler der CHS. Bei der Nachhilfe prüft sie die Tutor-Anmeldungen und gibt sie frei."],
      links: [{ href: "https://www.chs-villach.at/chs-team/schuelervertretung/", text: "Die SV auf der Seite der CHS" }],
    }),
  },
  {
    id: "sv_freigeben",
    thema: "Freigaben",
    beispiele: ["wie gebe ich frei", "anmeldung prüfen", "was muss ich als sv machen", "freigabe", "tutor annehmen", "wie lehne ich ab", "rückfrage stellen", "blatt prüfen"],
    stichwoerter: ["freigab", "pruf", "annehm", "ablehn"],
    fuer: PRUEFEND,
    antwort: (k) => {
      const seite = k.ansicht === "plattform" ? "/plattform/freigaben" : k.ansicht === "schuladmin" ? "/admin/bewerbungen" : "/sv"
      return {
        text: [
          "Unter **Freigaben** stehen alle Anmeldungen, bei denen die unterschriebenen Blätter gesendet sind.",
          "• Blatt antippen und prüfen: richtiger Name, Fach angekreuzt, Unterschrift da.\n• Passt alles: **Freigeben**. Die Person steht dann in der Übersicht.\n• Unklar: **Rückfrage** (z. B. „Foto unscharf“).\n• Passt nicht: **Ablehnen** mit einem der freundlichen Sätze.",
        ],
        links: [{ href: seite, text: "Zu den Freigaben" }],
      }
    },
  },
  {
    id: "sv_pausieren",
    thema: "Freigaben",
    beispiele: ["tutor pausieren", "wie pausiere ich jemanden", "wie pausier ich einen tutor", "jemanden sperren", "begründung pausieren", "tutor vorübergehend rausnehmen", "pause beenden", "jemanden aus der liste nehmen", "tutor sperren wegen streit"],
    stichwoerter: ["paus", "sperr"],
    fuer: PRUEFEND,
    antwort: (k) => ({
      text: ["Unter **Freigaben** → „Tutorinnen und Tutoren“ bei der Person auf **Pausieren**. Eine **Begründung ist Pflicht** (die Person liest sie). „Pause beenden“ macht sie wieder sichtbar."],
      links: [{ href: k.ansicht === "plattform" ? "/plattform/freigaben" : k.ansicht === "schuladmin" ? "/admin/bewerbungen" : "/sv", text: "Zu den Freigaben" }],
    }),
  },
  {
    id: "lehrer_aufgabe",
    thema: "Lehrpersonen",
    beispiele: ["was muss ich als lehrer tun", "was ist meine aufgabe", "schüler will unterschrift", "soll ich das unterschreiben", "was unterschreibe ich da", "was bedeutet meine unterschrift", "bin ich verantwortlich"],
    stichwoerter: ["lehrperson", "unterschrift", "aufgab"],
    fuer: ["lehrperson"],
    antwort: (k) => ({
      text: [
        "Sie müssen nur eines tun: Nennt Sie jemand auf dem **Bestätigungsblatt**, die passenden Fächer **ankreuzen und unterschreiben**, sofern die Leistungen reichen.",
        "Damit bestätigen Sie nur, dass die Person fachlich gut genug ist. Für die Nachhilfe selbst sind Sie nicht verantwortlich, die organisieren die Schüler selbst.",
        k.d.plattform.unterschrift.inApp
          ? "Auf Ihrer Startseite sehen Sie, wer Sie genannt hat. Dort unterschreiben Sie gleich in der App („Ansehen und unterschreiben“), oder Sie unterschreiben das ausgedruckte Blatt."
          : "Auf Ihrer Startseite sehen Sie, wer Sie auf einem Blatt genannt hat.",
      ],
      links: [{ href: "/lehrer", text: "Zu meiner Startseite" }],
    }),
  },
  {
    id: "werbung_machen",
    thema: "Weitersagen",
    beispiele: [
      "wie sage ich es meiner klasse",
      "werbung machen",
      "klasse informieren",
      "wie mache ich die app bekannt",
      "kann ich das teilen",
      "auf instagram posten",
      "tiktok",
      "link schicken",
      "in die klassengruppe schicken",
      "wie erfahren andere davon",
    ],
    stichwoerter: ["teil", "werb", "instagram", "tiktok", "bekannt"],
    antwort: (k) => ({
      text: [
        "Danke fürs Weitersagen! Am besten funktioniert **Mundpropaganda**: Erzähl es in der Klasse, schick den Link oder den **QR-Code** in eure Gruppen, teil es auf **Instagram** oder **TikTok**.",
        k.ansicht === "lehrperson" ? "Ein Satz in der Stunde reicht schon: „Wer Hilfe braucht oder ab der 3. Klasse selbst helfen will: nachhilfe der SV, Link im Teams-Kanal.“" : "Die SV postet auch auf ihrem Instagram-Kanal.",
      ],
      links: k.ansicht === "plattform" ? [{ href: "/plattform/qr", text: "QR-Code und Texte zum Teilen" }] : [{ href: k.d.plattform.qr.link, text: "Link zur Seite" }],
    }),
  },
  {
    id: "plattform_tabs",
    thema: "Plattform",
    beispiele: ["tabs einstellen", "menü ändern", "buchen einschalten", "nachrichten einschalten", "kalender einblenden", "wie blende ich den kalender ein", "menüpunkte ausblenden", "tab ausblenden", "was sieht welche rolle", "funktion ausschalten", "chat für schüler einschalten", "förderkurse einblenden"],
    stichwoerter: ["tab", "menu", "blend", "einschalt"],
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    antwort: () => ({
      text: ["Unter **Menüs & Tabs**: Schule und Rolle wählen, dann jeden Menüpunkt ein- oder ausschalten. Rechts siehst du live, wie das Menü aussieht. „Auf Standard zurück“ macht alles rückgängig."],
      links: [{ href: "/plattform/tabs", text: "Menüs & Tabs" }],
    }),
  },
  {
    id: "plattform_rollen",
    thema: "Plattform",
    beispiele: ["rollen vergeben", "sv mitglied hinzufügen", "schuladmin ernennen", "jemanden zum tutor machen", "rolle wegnehmen", "lehrer hinzufügen", "person pausieren"],
    stichwoerter: ["roll", "ernenn", "hinzufug"],
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    antwort: () => ({
      text: ["Unter **Personen & Rollen**: bei der Person auf „…“ und Rollen ein- oder ausschalten (Schüler, Tutor, SV, Lehrperson, Schuladmin). Dort kannst du Konten auch mit Begründung pausieren."],
      links: [
        { href: "/plattform/personen", text: "Personen & Rollen" },
        { href: "/plattform/schuladmins", text: "Schuladmins anderer Schulen" },
      ],
    }),
  },
  {
    id: "qrcode",
    thema: "Weitersagen",
    beispiele: ["qr code", "qr code erstellen", "qr code ändern", "qr code designen", "plakat qr", "wo ist der qr code", "qr code scannen"],
    stichwoerter: ["qrcode"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: ["Unter **QR-Code & Teilen** gibst du den Link ein, wählst ein Design (oder stöberst im Marktplatz) und lädst den Code herunter."], links: [{ href: "/plattform/qr", text: "QR-Code gestalten" }] }
        : { text: ["Den QR-Code findest du auf den Plakaten der SV und in den Klassengruppen. Einfach mit der Kamera scannen."], links: [{ href: k.d.plattform.qr.link, text: "Link zur Seite" }] },
  },
  {
    id: "beispieldaten",
    thema: "Plattform",
    beispiele: ["beispieldaten ausschalten", "testdaten löschen", "erfundene personen weg", "echte daten", "app leer machen"],
    stichwoerter: ["beispiel", "testdat"],
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    antwort: () => ({ text: ["Unter **Regeln & Benachrichtigungen** → **Beispieldaten**. Ausschalten lässt nur die Testpersonen übrig."], links: [{ href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }] }),
  },
  {
    id: "nachrichten_app",
    thema: "Nachrichten",
    beispiele: ["gibt es einen chat", "kann ich in der app schreiben", "nachrichten", "chat in der app", "team chat", "wo sind meine nachrichten", "chat mit der sv"],
    stichwoerter: ["chat", "nachricht"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: ["Geschrieben wird standardmäßig **über Teams**. Den Team-Chat (für SV und wen du willst) schaltest du unter **Nachrichten** ein, den Chat für Schüler unter **Menüs & Tabs**."], links: [{ href: "/plattform/nachrichten", text: "Team-Chat" }] }
        : k.tab("/nachrichten")
          ? { text: ["Unter **Nachrichten** findest du deine Chats."], links: [{ href: "/nachrichten", text: "Nachrichten" }] }
          : { text: ["Geschrieben wird **über Teams**, nicht in dieser App. Auf jeder Tutor-Karte öffnet „In Teams schreiben“ gleich den richtigen Chat."], links: [{ href: "/tutoren", text: "Zu den Tutoren" }] },
  },
  {
    id: "kalender",
    thema: "Nachrichten",
    beispiele: ["kalender", "wo sehe ich meine termine", "meine termine", "terminübersicht", "wann ist meine nächste stunde"],
    stichwoerter: ["kalend"],
    antwort: (k) =>
      k.tab("/kalender")
        ? { text: ["Unter **Kalender** siehst du alle deine Termine einer Woche."], links: [{ href: "/kalender", text: "Kalender" }] }
        : { text: ["Termine macht ihr euch über Teams aus, deshalb gibt es hier keinen Kalender. Tipp: Trag den Termin in deinen **Teams- oder Handy-Kalender** ein."] },
  },
  {
    id: "neuigkeiten",
    thema: "Die App",
    beispiele: ["neuigkeiten", "was gibt es neues", "wo stehen die neuigkeiten", "news", "ankündigungen", "infos von der sv", "was bedeutet die glocke", "wo sehe ich wichtige infos", "habe eine benachrichtigung bekommen", "neuigkeit senden", "wie schicke ich eine nachricht an alle", "info an alle schicken"],
    stichwoerter: ["neuigkeit", "news", "ankundigung", "neues", "glocke", "benachrichtigung"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: ["Unter **Neuigkeiten senden** schreibst du eine Neuigkeit an alle oder an einzelne Rollen, auch mit Bildern. Alle bekommen einen Hinweis bei der **Glocke** oben rechts."], links: [{ href: "/plattform/neuigkeiten", text: "Neuigkeiten senden" }] }
        : { text: ["Neuerungen und wichtige Infos der Schülervertretung stehen unter **Neuigkeiten**. Kommt etwas Neues, siehst du es auch bei der **Glocke** oben rechts."], links: [{ href: "/neuigkeiten", text: "Neuigkeiten" }] },
  },
  {
    id: "foerderkurse",
    thema: "Nachrichten",
    beispiele: ["förderkurse", "kurse", "gibt es förderkurse", "lehrer nachhilfe", "kurs anmelden"],
    stichwoerter: ["forderkurs", "kurs"],
    antwort: (k) =>
      k.tab("/kurse") ? { text: ["Unter **Kursangebote** siehst du die Förderkurse der Lehrpersonen und kannst dich anmelden."], links: [{ href: "/kurse", text: "Kursangebote" }] } : { text: ["Förderkurse der Lehrpersonen gibt es nicht über diese Seite. Frag dazu deine Lehrperson oder im Sekretariat."] },
  },
  {
    id: "prototyp",
    thema: "Die App",
    beispiele: ["ist das echt", "sind das echte personen", "prototyp", "testpersonen", "warum steht da design prototyp", "kann ich das schon benutzen", "wann geht die app online"],
    stichwoerter: ["prototyp", "echt", "test"],
    antwort: (k) =>
      mitKontakt(k, [
        "Das hier ist ein **Prototyp**: Alle Personen sind erfunden (außer dem Plattform-Admin), und alles bleibt nur auf deinem Gerät.",
        "Die echte Version mit Anmeldung über das Schulkonto kommt als nächster Schritt.",
      ]),
  },
  {
    id: "ansicht_als",
    thema: "Plattform",
    beispiele: ["ansicht wechseln", "als schüler ansehen", "rolle wechseln", "wie sieht es für lehrer aus", "testperson wechseln"],
    stichwoerter: ["ansicht", "wechsel"],
    antwort: () => ({
      text: [
        `Oben rechts mit **„Ansicht als …“** wechselst du die Rolle (${OEFFENTLICH ? "Schüler, SV, Lehrperson" : "Schüler, Tutor, SV, Lehrperson, Schuladmin, Plattform"}). Jede Rolle hat eine Testperson.`,
      ],
    }),
  },
]

// ---------------------------------------------------------------------------
// Antworten zu Fächern (mit echten Zahlen aus der Übersicht)
// ---------------------------------------------------------------------------

function fachAntwort(k: BotKontext, fach: string): BotAntwort {
  const liste = tutorenIm(k, fach)
  const namen = liste.slice(0, 3).map((t) => `${t.person.vorname} (${t.person.klasse ?? "?"})`)
  return {
    text: [
      liste.length
        ? `In **${fach}** gibt es gerade ${zahlText(liste.length, "Tutorin oder einen Tutor", "Tutorinnen und Tutoren")}${namen.length ? `, zum Beispiel ${namen.join(", ")}` : ""}.`
        : `In **${fach}** ist gerade leider niemand eingetragen. Schau bald wieder vorbei, oder frag in deiner Klasse, wer gut in ${fach} ist und Tutor werden möchte.`,
      liste.length ? terminWeg(k) : "",
    ].filter(Boolean),
    links: [{ href: `/tutoren?fach=${encodeURIComponent(fach)}`, text: `Tutoren für ${fach}` }],
    vorschlaege: liste.length ? ["Wie schreibe ich einem Tutor?"] : ["Wie werde ich Tutor?"],
  }
}

function faecherAntwort(k: BotKontext): BotAntwort {
  const alle = tutorenListe(k.d)
  const mit = k.d.einstellungen.faecher.map((f) => ({ f, n: alle.filter((t) => t.profil.faecher.includes(f)).length })).filter((x) => x.n > 0)
  return {
    text: [
      `Nachhilfe gibt es gerade in: ${mit.map((x) => `**${x.f}** (${x.n})`).join(", ") || "noch keinem Fach"}.`,
      "Sag mir ein Fach, dann zeig ich dir, wer hilft, zum Beispiel „Mathe“.",
    ],
    links: [{ href: "/tutoren", text: "Alle Tutoren" }],
  }
}

/** Die Themen nach Kennung */
export const ABSICHT_NACH_ID = new Map(ABSICHTEN.map((a) => [a.id, a]))

/** Kurze Fragen zu jedem Thema für „Meintest du …?“ (das erste Beispiel als Frage) */
export function vorschlagText(a: Absicht) {
  const b = a.beispiele[0]
  return b.charAt(0).toUpperCase() + b.slice(1) + (/[?!.]$/.test(b) ? "" : "?")
}

export { vorname }
