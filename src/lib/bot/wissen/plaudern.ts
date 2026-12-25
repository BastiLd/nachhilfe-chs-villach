// Hilfe-Bot, Wissen: Begrüßung, Dank, Geplauder und „Was kannst du?“.

import { personVon } from "@/lib/abfragen"
import { binKontakt, istSchueler, kontakt, mitKontakt, prueft, siezt } from "@/lib/bot/helfer"
import type { Absicht, BotKontext } from "@/lib/bot/typen"

/** Womit die meisten in dieser Rolle anfangen (als Vorschläge nach der Begrüßung) */
export function einstieg(k: BotKontext): string[] {
  if (k.ansicht === "lehrperson") return ["#lehrer_aufgabe", "#lehrer_unterschreiben", "#lehrer_sieht_nachhilfe"]
  if (k.ansicht === "plattform") return ["#plattform_tabs", "#plattform_rollen", "#bot_einstellen"]
  if (k.ansicht === "schuladmin") return ["#schuladmin_einstellen", "#nutzer_verwalten", "#datenanfragen"]
  if (k.ansicht === "sv") return ["#sv_freigeben", "#sv_pausieren", "#sv_benachrichtigung"]
  if (k.istTutor) return ["#profil_aendern", "#pause_machen", "#erklaer_tipps"]
  return ["#tutor_finden", "#tutor_werden", "#kosten"]
}

const WITZE = [
  "Warum hat das Mathebuch so traurig geschaut? Es hatte zu viele Probleme. (Dagegen hilft übrigens Nachhilfe.)",
  "Lehrer: „Wer kann mir sagen, was ein Bruch ist?“ Schüler: „Wenn man die Matheschularbeit sieht und das Herz bricht.“",
  "Was ist grün und klopft an die Tür? Ein Klopfsalat.",
  "Treffen sich zwei Magnete. Sagt der eine: „Was soll ich heute bloß anziehen?“",
  "Was macht ein Pirat am Computer? Er drückt die Enter-Taste.",
  "Warum können Geister so schlecht lügen? Weil man sie leicht durchschaut.",
  "„Herr Lehrer, kann man für etwas bestraft werden, das man nicht gemacht hat?“ „Natürlich nicht.“ „Gut. Ich habe meine Hausübung nicht gemacht.“",
]
let witzNr = 0

export const PLAUDERN: Absicht[] = [
  {
    id: "hallo",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Hallo!",
    beispiele: ["hallo", "hi", "hey", "servus", "griasdi", "guten morgen", "hallo bot", "hey du", "moin", "seas", "guten tag", "hallo ist da wer", "yo", "grüß gott", "hallöchen", "na du", "jemand da", "bist du da", "guten abend", "huhu"],
    stichwoerter: ["hallo"],
    antwort: (k) => {
      const name = personVon(k.d, k.ich)?.vorname
      return {
        stimmung: "froh",
        text: [siezt(k) ? "Grüß Gott! Ich bin der Hilfe-Bot der Nachhilfe-Seite. Schreiben Sie einfach, was Sie wissen möchten." : `Hallo${name ? ` ${name}` : ""}! Ich bin der Hilfe-Bot der Nachhilfe-Seite. Frag mich einfach, was du wissen willst, gern auch so, wie du redest.`],
        vorschlaege: einstieg(k),
      }
    },
  },
  {
    id: "wie_gehts",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Wie geht es dir?",
    beispiele: ["wie geht es dir", "wie gehts", "alles gut bei dir", "was geht", "wie läufts", "bist du gut drauf", "wie geht es dir heute", "alles klar bei dir", "na wie gehts", "was machst du so", "was machst du gerade", "wie war dein tag"],
    antwort: (k) => ({
      stimmung: "froh",
      text: ["Mir geht es gut, danke! Ich bin ein Bot, mir wird nie langweilig. Und wobei kann ich {dir|Ihnen} helfen?"],
      vorschlaege: einstieg(k).slice(0, 2),
    }),
  },
  {
    id: "danke",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Danke!",
    beispiele: [
      "danke",
      "danke dir",
      "vielen dank",
      "danke schön",
      "dankeschön",
      "super danke",
      "danke das hat geholfen",
      "merci",
      "thx",
      "voll lieb danke",
      "ok danke",
      "perfekt danke",
      "danke für die hilfe",
      "das hat mir geholfen",
      "jetzt hab ichs verstanden danke",
      "besten dank",
      "danke passt",
      "top danke",
      "hat geklappt",
      "danke hat super geklappt",
      "hat funktioniert danke",
      "jetzt geht es danke",
      "danke dir das hat geholfen",
    ],
    stichwoerter: ["danke"],
    antwort: () => ({ stimmung: "herz", text: ["Gern geschehen! Wenn noch etwas ist, {frag|fragen Sie} einfach."] }),
  },
  {
    id: "tschuess",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Tschüss!",
    beispiele: ["tschüss", "bye", "bis bald", "baba", "ciao", "pfiat di", "bis später", "schönen tag noch", "ich geh jetzt", "auf wiedersehen", "bis dann", "gute nacht", "muss los", "ich bin dann weg", "man sieht sich"],
    stichwoerter: ["tschuess"],
    antwort: () => ({ stimmung: "zwinker", text: ["{Tschüss und viel Erfolg! Du findest|Auf Wiedersehen! Sie finden} mich jederzeit unter „Hilfe“."] }),
  },
  {
    id: "ok",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Alles klar",
    beispiele: ["ok", "okay", "alles klar", "verstanden", "passt", "gut", "aha", "ach so", "achso", "jo passt", "cool", "ja", "gut zu wissen", "na gut", "in ordnung", "mhm", "top", "perfekt", "super", "verstehe", "klingt gut"],
    antwort: () => ({ stimmung: "froh", text: ["Alles klar! {Frag|Fragen Sie} ruhig weiter, wenn noch etwas unklar ist."] }),
  },
  {
    id: "nein",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Das hilft mir nicht",
    beispiele: [
      "nein",
      "nö",
      "das hilft mir nicht",
      "das war nicht meine frage",
      "das meinte ich nicht",
      "falsch",
      "nicht wirklich",
      "das stimmt nicht",
      "falsche antwort",
      "das hab ich nicht gefragt",
      "nein das meine ich nicht",
      "du hast mich falsch verstanden",
      "das beantwortet meine frage nicht",
      "hä",
      "was",
      "versteh ich nicht",
      "ich verstehe deine antwort nicht",
      "das bringt mir nichts",
    ],
    antwort: (k) =>
      mitKontakt(
        k,
        {
          stimmung: "ratlos",
          text: [
            "Dann habe ich {dich|Sie} wohl falsch verstanden, tut mir leid. {Schreib|Schreiben Sie} es bitte noch einmal mit anderen Worten, am besten in einem ganzen Satz.",
            binKontakt(k) ? "" : `Oder {frag|fragen Sie} direkt einen Menschen: ${kontakt(k).name} hilft in Teams weiter.`,
          ].filter(Boolean),
          vorschlaege: ["#hilfe_allgemein"],
        },
        "Hallo, der Hilfe-Bot konnte mir nicht helfen. Meine Frage: "
      ),
  },
  {
    id: "wer_bist_du",
    gruppe: "Plaudern",
    frage: "{Wer bist du?|Was ist der Hilfe-Bot?}",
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
      "wie heißt du",
      "hast du einen namen",
      "rede ich mit einem menschen",
      "bist du künstliche intelligenz",
      "ist das ein chatbot",
      "werden meine nachrichten an dich gespeichert",
      "wer liest was ich hier schreibe",
      "was ist der hilfe bot",
      "bist du a mensch",
      "sitzt da wer dahinter",
      "wie schlau bist du",
      "bist du ein echter mensch",
      "sitzt da ein mensch",
      "schreibt da ein mensch",
    ],
    stichwoerter: ["bot", "ki", "chatgpt", "roboter"],
    antwort: (k) => ({
      stimmung: "zwinker",
      text: [
        "Ich bin der Hilfe-Bot, ein kleines Programm, das **direkt in {deinem|Ihrem} Browser** läuft. Ich bin kein Mensch und keine große KI wie ChatGPT: Ich kenne nur diese Nachhilfe-Seite, die aber ziemlich gut.",
        "Beim ersten Öffnen lerne ich kurz aus vielen Beispielsätzen, auch mit Tippfehlern und Mundart. {Deine|Ihre} Fragen gehen an **keinen Server**, niemand liest mit, und es wird nichts gespeichert: Schließt man die Seite, ist das Gespräch weg.",
        binKontakt(k) ? "" : `Wenn ich etwas nicht weiß, hilft ${kontakt(k).name} in Teams weiter.`,
      ].filter(Boolean),
      vorschlaege: ["#hilfe_allgemein"],
    }),
  },
  {
    id: "lob",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Die App ist cool",
    beispiele: [
      "du bist toll",
      "cooler bot",
      "nice",
      "super app",
      "voll gut",
      "geile seite",
      "die app ist cool",
      "gut gemacht",
      "du bist hilfreich",
      "mega",
      "du bist der beste",
      "richtig gut gemacht",
      "die seite gefällt mir",
      "schaut gut aus",
      "hammer",
      "stark",
      "lieb von dir",
      "du bist schlau",
      "bester bot",
      "ich mag dich",
      "du bist super",
      "gut gemacht bot",
      "das hast du gut erklärt",
      "gute erklärung",
      "jetzt habe ich es verstanden",
      "das war hilfreich",
      "du hast mir geholfen",
    ],
    antwort: (k) => ({
      stimmung: "stolz",
      text: [binKontakt(k) ? "Danke, das freut mich! Du hast mich ja auch gebaut. 😉" : `Danke, das freut mich! Gemacht hat die Seite ${kontakt(k).name} für die Schülervertretung. {Erzähl|Erzählen Sie} gern weiter, dass es sie gibt.`],
      vorschlaege: ["#werbung_machen"],
    }),
  },
  {
    id: "beleidigung",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Du verstehst mich nicht",
    beispiele: ["du bist dumm", "scheiß bot", "du bist nutzlos", "blöder bot", "du verstehst gar nichts", "halt die klappe", "du bist schlecht", "nervig", "du nervst", "dummer bot", "so ein schmarrn", "du kannst ja gar nichts", "idiot", "du bist unnötig", "scheiß app", "die app ist mist", "trottel", "depp"],
    antwort: (k) =>
      mitKontakt(
        k,
        {
          stimmung: "ratlos",
          text: [
            "Tut mir leid, wenn ich gerade nicht weiterhelfen konnte. Ich bin nur ein kleiner Bot und kenne mich nur mit dieser Seite aus.",
            binKontakt(k) ? "Versuch es mit anderen Worten, zum Beispiel „Wie blende ich den Kalender ein?“." : `{Versuch|Versuchen Sie} es mit anderen Worten, oder {schreib|schreiben Sie} direkt ${kontakt(k).name} in Teams: Ein Mensch hilft sicher weiter.`,
          ],
          vorschlaege: ["#hilfe_allgemein"],
        },
        "Hallo, der Hilfe-Bot konnte mir nicht helfen. Meine Frage: "
      ),
  },
  {
    id: "witz",
    gruppe: "Plaudern",
    frage: "{Erzähl|Erzählen Sie} einen Witz",
    beispiele: ["erzähl einen witz", "sag was lustiges", "mach einen witz", "kennst du einen witz", "mir ist langweilig", "noch einen witz", "bring mich zum lachen", "witz bitte", "erzähl mir was lustiges", "kennst du witze", "langweilig"],
    stichwoerter: ["witz", "langweilig", "lustig"],
    antwort: () => ({ stimmung: "zwinker", text: [WITZE[witzNr++ % WITZE.length]], vorschlaege: ["Noch einen Witz"] }),
  },
  {
    id: "spass",
    gruppe: "Plaudern",
    plaudern: true,
    frage: "Magst du mich?",
    beispiele: [
      "ich liebe dich",
      "magst du mich",
      "willst du mein freund sein",
      "hast du eine freundin",
      "wie alt bist du",
      "was ist dein lieblingsfach",
      "hast du hunger",
      "kannst du singen",
      "wo wohnst du",
      "hast du gefühle",
      "bist du verliebt",
      "willst du mit mir gehen",
      "was ist deine lieblingsfarbe",
      "schläfst du auch",
      "hast du geschwister",
      "was isst du gern",
      "gehst du auch in die schule",
      "bist du ein bub oder ein mädchen",
      "was machst du in deiner freizeit",
    ],
    antwort: (k) => ({
      stimmung: "herz",
      text: [
        istSchueler(k)
          ? "Das ist lieb! Ich bin nur ein kleiner Bot: Ich wohne in deinem Browser, bin so alt wie diese Seite, esse nichts und schlafe nie. Mein Lieblingsfach ist natürlich Nachhilfe. 😄"
          : "Ich bin nur ein kleiner Bot: Ich wohne im Browser, bin so alt wie diese Seite und mein Lieblingsfach ist natürlich Nachhilfe.",
        "Wobei kann ich {dir|Ihnen} helfen?",
      ],
      vorschlaege: einstieg(k).slice(0, 2),
    }),
  },
  {
    id: "hilfe_allgemein",
    gruppe: "Hilfe",
    frage: "Was kann der Bot?",
    beispiele: [
      "hilfe",
      "ich brauche hilfe",
      "was kannst du",
      "was kann ich dich fragen",
      "wobei hilfst du",
      "keine ahnung was ich machen soll",
      "ich kenn mich nicht aus",
      "ich check gar nichts",
      "wie funktioniert das alles",
      "erklär mir alles",
      "was kann der bot",
      "welche fragen kann ich stellen",
      "womit kennst du dich aus",
      "was weißt du alles",
      "kannst du mir helfen",
      "ich brauch mal hilfe",
      "wie benutze ich dich",
      "wofür bist du da",
      "ich weiß nicht weiter",
      "themen",
    ],
    antwort: (k) => ({
      stimmung: "froh",
      text: ["Ich helfe bei allem rund um diese Seite. Zum Beispiel:"],
      punkte:
        k.ansicht === "lehrperson"
          ? ["Was Sie als Lehrperson tun müssen und wie die Unterschrift funktioniert", "Was Sie sehen und was nicht", "Wie Sie Ihre Klassen informieren"]
          : k.ansicht === "plattform"
            ? ["Menüs und Tabs, Rollen, Regeln und Benachrichtigungen", "Freigaben, Pausen, Datenanfragen", "QR-Code, Neuigkeiten, Statistik, Klassenlisten"]
            : k.ansicht === "schuladmin"
              ? ["Fächer, Klassen, Module und Erscheinungsbild einstellen", "Nutzer und Datenanfragen", prueft(k) ? "Anmeldungen freigeben und Tutoren pausieren" : "Wer was sieht"]
              : k.ansicht === "sv"
                ? ["Anmeldungen freigeben, nachfragen, ablehnen", "Tutoren pausieren (mit Begründung)", "Alles, was du auch als Schülerin oder Schüler fragen kannst"]
                : k.istTutor
                  ? ["Dein Tutor-Profil: Fächer, Zeiten, Pause", "Tipps für gute Nachhilfe", "Profil, Privatsphäre und deine Daten"]
                  : ["Nachhilfe finden: wer hilft in welchem Fach und wann", "Tutor werden: Blatt, Unterschrift, Hochladen, Freigabe", "Profil, Privatsphäre und deine Daten"],
      danach: ["{Schreib|Schreiben Sie} einfach los, auch mit Tippfehlern, oder {tipp|tippen Sie} unten auf **Themen**."],
      vorschlaege: einstieg(k),
    }),
  },
]
