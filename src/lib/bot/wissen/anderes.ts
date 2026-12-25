// Hilfe-Bot, Wissen: Fragen am Rand und außerhalb der App.
//
// Schülerinnen und Schüler fragen einen Bot alles Mögliche: nach den Ferien, dem Stundenplan, dem Wetter, wie man
// lernt, oder sie schreiben, dass es ihnen nicht gut geht. Der Bot soll dann nicht raten und etwas Falsches zur App
// erzählen, sondern ehrlich sagen, was er weiß, und den richtigen Weg zeigen. Deshalb sind das eigene Themen: So lernt
// das kleine Netz, sie von den Fragen zur App zu unterscheiden.

import { istSchultag, plusTage, tageZwischen } from "@/lib/dates"
import { suchAntwort } from "@/lib/bot/wissen/finden"
import { datumSatz, istSchueler, naechsteFerien, siezt, tutorenLink } from "@/lib/bot/helfer"
import type { Absicht } from "@/lib/bot/typen"

const CHS = { href: "https://www.chs-villach.at/", text: "Website der CHS" }
const RAT = { href: "https://www.rataufdraht.at/", text: "Rat auf Draht (147)" }
const BERATUNG = { href: "https://www.chs-villach.at/service/beratung/", text: "Beratung an der CHS" }

export const ANDERES: Absicht[] = [
  {
    id: "ferien",
    gruppe: "Anderes",
    frage: "Wann sind die nächsten Ferien?",
    beispiele: [
      "wann sind ferien",
      "wann sind die nächsten ferien",
      "wie lange noch bis zu den ferien",
      "wann sind semesterferien",
      "ist morgen schule",
      "habe ich morgen frei",
      "wann sind osterferien",
      "wie viele tage noch bis weihnachten",
      "ist heute schulfrei",
      "wann beginnen die sommerferien",
      "wann sind herbstferien",
      "wann ist der nächste feiertag",
      "wie lange dauern die weihnachtsferien",
      "wann fängt die schule wieder an",
      "wann ist wieder schule",
      "bis wann sind ferien",
      "gibt es in den ferien nachhilfe",
    ],
    stichwoerter: ["ferien", "schulfrei", "feiertag", "semesterferien", "sommerferien", "osterferien", "weihnachtsferien", "herbstferien"],
    antwort: (k) => {
      const f = naechsteFerien(k.d.heute)
      if (!f) return { text: ["Das weiß ich gerade nicht. Die Ferien stehen im Kalender der Schule."], links: [CHS] }
      let wieder = plusTage(f.bis, 1)
      while (!istSchultag(wieder) && tageZwischen(f.bis, wieder) < 80) wieder = plusTage(wieder, 1)
      const lang = f.von !== f.bis
      return {
        stimmung: "froh",
        text: [
          f.tageBis === 0
            ? `Heute ist schulfrei: **${f.name}**. Wieder Schule ist am ${datumSatz(wieder)}.`
            : `Als Nächstes schulfrei: **${f.name}**, ${lang ? "ab" : "am"} ${datumSatz(f.von)} (${f.tageBis === 1 ? "morgen" : `in ${f.tageBis} Tagen`})${lang ? `. Wieder Schule ist am ${datumSatz(wieder)}` : ""}.`,
          "Das sind die Ferien und Feiertage für Kärnten. Schulautonome Tage kenne ich nicht: Die stehen im Kalender der Schule.",
          istSchueler(k) ? "Tipp: Nachhilfe für die Zeit danach am besten schon vorher ausmachen." : "",
        ].filter(Boolean),
        links: [CHS],
      }
    },
  },
  {
    id: "schule_allgemein",
    gruppe: "Anderes",
    frage: "Fragen zur Schule (Stundenplan, Sekretariat …)",
    versteckt: true,
    beispiele: [
      "wann fängt die schule an",
      "stundenplan",
      "supplierplan",
      "was gibt es heute in der mensa",
      "wann ist elternsprechtag",
      "wann hat das sekretariat offen",
      "wo ist der turnsaal",
      "wann ist die nächste schularbeit",
      "welche hausübung haben wir",
      "wann ist der schulball",
      "wer ist der direktor",
      "fällt morgen eine stunde aus",
      "wo sehe ich meine noten",
      "webuntis",
      "wann ist schulschluss",
      "wie viele fehlstunden habe ich",
      "wo ist das buffet",
      "wann ist die matura",
      "wie entschuldige ich mich krank",
      "schulordnung",
      "öffnungszeiten der bibliothek",
      "wann beginnt der unterricht",
      "wo bekomme ich einen spind",
      "welche zweige gibt es an der chs",
      "wann ist die nächste mathe schularbeit",
      "wann haben wir englisch test",
      "wie heißt der direktor",
    ],
    stichwoerter: ["stundenplan", "supplier", "mensa", "elternsprechtag", "sekretariat", "webuntis", "direktion", "buffet", "fehlstund", "schulball", "spind"],
    antwort: () => ({
      stimmung: "ratlos",
      text: [
        "Das weiß ich leider nicht: Ich kenne mich nur mit dieser Nachhilfe-Seite aus.",
        "Für Stundenplan, Supplierungen und Noten ist **WebUntis** da, für alles andere die **Website der CHS** oder das **Sekretariat**.",
      ],
      links: [CHS],
      vorschlaege: ["#hilfe_allgemein", "#ferien"],
    }),
  },
  {
    id: "allgemeinwissen",
    gruppe: "Anderes",
    frage: "Fragen, die nichts mit der App zu tun haben",
    versteckt: true,
    beispiele: [
      "wie wird das wetter",
      "wer ist der bundeskanzler",
      "welches handy soll ich kaufen",
      "was ist die hauptstadt von frankreich",
      "schreib mir ein gedicht",
      "wer gewinnt die champions league",
      "erzähl mir eine geschichte",
      "wie hoch ist der großglockner",
      "was ist der sinn des lebens",
      "welches spiel soll ich spielen",
      "wie koche ich nudeln",
      "wer ist der beste fußballer",
      "was läuft im kino",
      "empfiehl mir einen film",
      "wie werde ich reich",
      "wie viele einwohner hat villach",
      "was ist dein lieblingsessen rezept",
      "was ist bitcoin",
      "wer hat das internet erfunden",
      "welche musik hörst du",
      "wie spät ist es in new york",
      "was soll ich heute machen",
      "wo kann ich pizza bestellen",
      "wie bekomme ich mehr follower",
      "schreib mir eine bewerbung",
      "wie alt ist die erde",
      "wer wird weltmeister",
      "kannst du ein bild malen",
      "zeichne mir etwas",
      "wie funktioniert ein auto",
      "wer ist der klügste mensch der welt",
      "wer ist der reichste mensch der welt",
      "wie viele menschen leben auf der erde",
      "was ist das größte tier der welt",
      "wer hat die wm gewonnen",
      "kennst du einen guten film",
      "kennst du ein gutes buch",
      "was soll ich schauen",
      "welche serie empfiehlst du",
    ],
    stichwoerter: ["wetter", "bundeskanzler", "hauptstadt", "gedicht", "fussball", "kino", "film", "rezept", "kochen", "bitcoin", "kaufen", "pizza"],
    antwort: (k) => ({
      stimmung: "ratlos",
      text: ["Da muss ich passen: Ich bin kein Alleswisser wie ChatGPT, sondern kenne nur diese Nachhilfe-Seite. Die dafür richtig gut. 😄", "Wobei kann ich {dir|Ihnen} hier helfen?"],
      vorschlaege: siezt(k) ? ["#hilfe_allgemein", "#lehrer_aufgabe"] : ["#hilfe_allgemein", "#tutor_finden"],
    }),
  },
  {
    id: "lernen_tipps",
    gruppe: "Nachhilfe finden",
    frage: "Wie lerne ich am besten?",
    fuer: ["schueler"],
    beispiele: [
      "wie lerne ich am besten",
      "lerntipps",
      "ich kann mich nicht konzentrieren",
      "wie lerne ich für eine schularbeit",
      "ich vergesse alles wieder",
      "tipps zum lernen",
      "wie bereite ich mich auf einen test vor",
      "ich schiebe alles auf",
      "wie lerne ich vokabeln",
      "ich hab prüfungsangst",
      "wie teile ich mir das lernen ein",
      "ich weiß nicht wie ich lernen soll",
      "wie motiviere ich mich zum lernen",
      "ich bin so nervös vor schularbeiten",
    ],
    stichwoerter: ["lerntipp", "konzentrier", "prufungsangst", "vokabel", "aufschieb"],
    antwort: (k, e) => ({
      stimmung: "froh",
      text: ["Ein paar Dinge, die fast immer helfen:"],
      punkte: [
        "**Früh anfangen** und in kleinen Stücken lernen: lieber fünfmal 20 Minuten als einmal drei Stunden.",
        "**Selbst machen statt nur lesen:** Aufgaben rechnen, laut erklären, sich abfragen lassen.",
        "**Handy weg**, bis ein Stück geschafft ist. Danach eine echte Pause.",
        "Alte Schularbeiten und Tests üben: Die Art der Aufgaben wiederholt sich.",
        "Vor der Schularbeit genug schlafen. Nervös sein ist normal und geht nach den ersten Minuten vorbei.",
      ],
      danach: ["Und wenn es an einer Stelle hakt: Genau dafür gibt es die Tutorinnen und Tutoren."],
      links: tutorenLink(k, e.fach),
      vorschlaege: ["#tutor_finden", "#mitbringen"],
    }),
  },
  {
    id: "schlechte_note",
    gruppe: "Nachhilfe finden",
    frage: "Ich habe eine schlechte Note",
    fuer: ["schueler"],
    beispiele: [
      "ich hab einen fünfer geschrieben",
      "ich habe eine frühwarnung",
      "ich falle durch",
      "ich bleibe sitzen",
      "ich hab die schularbeit verhaut",
      "nachprüfung",
      "wiederholungsprüfung",
      "ich habe ein nicht genügend",
      "meine noten sind schlecht",
      "ich schaffe das jahr nicht",
      "ich habe angst durchzufallen",
      "schularbeit negativ",
      "ich hab einen fleck kassiert",
      "ich stehe zwischen vier und fünf",
      "ich brauche eine bessere note",
    ],
    stichwoerter: ["schlecht", "fruhwarnung", "nachprufung", "wiederholungsprufung", "durchfall", "sitzenbleib", "verhaut"],
    antwort: (k, e) => {
      if (e.fach) {
        const a = suchAntwort(k, e)
        return { ...a, stimmung: "herz", text: ["Kopf hoch, das lässt sich aufholen. Am besten gleich jemanden fragen:", ...a.text] }
      }
      return {
        stimmung: "herz",
        text: [
          "Kopf hoch: Eine schlechte Note ist ärgerlich, aber sie lässt sich aufholen. Das Wichtigste ist, **jetzt** anzufangen und nicht bis zur nächsten Schularbeit zu warten.",
          "{Such dir|Suchen Sie sich} jemanden, der das Fach gut erklärt. {Sag|Sagen Sie} mir das Fach, dann zeige ich, wer hilft.",
        ],
        links: tutorenLink(k),
        vorschlaege: ["#faecher_liste", "#lernen_tipps", "#mut"],
      }
    },
  },
  {
    id: "sorgen",
    gruppe: "Hilfe",
    frage: "Mir geht es nicht gut",
    versteckt: true,
    beispiele: [
      "mir geht es nicht gut",
      "ich bin traurig",
      "ich bin gestresst",
      "ich hab so viel stress",
      "die schule ist mir zu viel",
      "ich kann nicht mehr",
      "ich bin überfordert",
      "ich hab angst vor der schule",
      "ich fühle mich allein",
      "niemand mag mich",
      "ich hab probleme zu hause",
      "ich hab keine freunde",
      "mir ist alles zu viel",
      "ich bin verzweifelt",
      "ich hab liebeskummer",
      "ich hab keine lust mehr auf schule",
      "ich weine oft",
      "mit wem kann ich über probleme reden",
      "mir geht es schlecht",
      "mir geht es gerade nicht gut",
      "es geht mir schlecht",
      "mir gehts mies",
    ],
    stichwoerter: ["traurig", "stress", "uberfordert", "verzweifelt", "allein", "einsam", "liebeskummer", "keinelust"],
    antwort: (k) => ({
      stimmung: "herz",
      text: siezt(k)
        ? ["Das tut mir leid. Ich bin nur ein Bot für diese Seite, aber an der CHS gibt es ein Beratungsteam, das für Schülerinnen, Schüler und Lehrpersonen da ist."]
        : [
            "Das tut mir leid, und gut, dass du es sagst. Ich bin nur ein kleiner Bot, aber du musst damit nicht allein bleiben.",
            "Red mit jemandem, dem du vertraust: einer Freundin, den Eltern, einer Lehrperson oder dem **Beratungsteam der CHS**. Und bei **Rat auf Draht (147)** hört dir immer jemand zu: kostenlos, anonym, rund um die Uhr, auch im Chat.",
            "Wenn es der Schulstoff ist, der drückt: Da kann ich wirklich helfen.",
          ],
      links: siezt(k) ? [BERATUNG] : [RAT, BERATUNG],
      vorschlaege: siezt(k) ? [] : ["#tutor_finden", "#lernen_tipps"],
    }),
  },
]
