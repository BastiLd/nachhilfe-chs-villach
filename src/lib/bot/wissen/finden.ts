// Hilfe-Bot, Wissen: Nachhilfe finden (wer hilft wann, anschreiben, Termin, Ablauf).
//
// Die Antworten zu Fächern, Wochentagen, Sprachen und einzelnen Personen kommen aus der Übersicht selbst: Der Bot
// nennt, wer wirklich eingetragen ist, und zeigt dieselben Namen und Zeiten wie die Tutor-Karten.

import { personVon, tutorenListe } from "@/lib/abfragen"
import { ANDERE_FAECHER } from "@/lib/bot/erkennen"
import { alsKarte, aufzaehlung, buchenAn, chatAn, istSchueler, karten, KARTEN, kontakt, mitKontakt, SCHUELER, tagName, teamsKontakt, terminWeg, tutorenLink, tutorenMit, zahlText, type TutorFilter } from "@/lib/bot/helfer"
import type { Absicht, BotAntwort, BotKontext, Erkannt } from "@/lib/bot/typen"

// ---------------------------------------------------------------------------
// Antworten aus der Übersicht
// ---------------------------------------------------------------------------

/** „in **Mathematik** am **Dienstag**, online“ */
function filterText(f: TutorFilter) {
  return [f.fach ? `in **${f.fach}**` : "", f.tag ? `am **${tagName(f.tag)}**` : "", f.sprache ? `auf **${f.sprache}**` : "", f.ort ? (f.ort === "online" ? "**online**" : "**in der Schule**") : ""].filter(Boolean).join(" ")
}

/** Wer passt zu dem, was in der Frage stand (Fach, Tag, Sprache, Ort)? Mit Karten der Personen. */
export function suchAntwort(k: BotKontext, e: Erkannt): BotAntwort {
  const f: TutorFilter = { fach: e.fach, tag: e.tag, sprache: e.sprache, ort: e.ort }
  const liste = tutorenMit(k, f)
  const was = filterText(f)
  if (liste.length) {
    const mehr = liste.length - Math.min(liste.length, KARTEN)
    return {
      stimmung: "froh",
      text: [`${was ? `${was.charAt(0).toUpperCase()}${was.slice(1)}` : "In der Übersicht"} ${liste.length === 1 ? "hilft gerade **eine** Person" : `helfen gerade **${liste.length}**`}${mehr ? `, hier die ersten ${KARTEN}` : ""}:`],
      personen: karten(k, liste, f),
      danach: [terminWeg(k)],
      links: tutorenLink(k, e.fach, mehr ? `Alle ${liste.length} ansehen` : e.fach ? `Tutoren für ${e.fach}` : "Zur Übersicht"),
      vorschlaege: istSchueler(k) ? ["#kontakt_tutor", "#mitbringen"] : [],
    }
  }
  // Niemand passt: sagen, woran es liegt, und das Nächstbeste zeigen
  const ohneTag = f.tag || f.ort || f.sprache ? tutorenMit(k, { fach: f.fach }) : []
  if (f.fach && ohneTag.length) {
    return {
      text: [`${was.charAt(0).toUpperCase()}${was.slice(1)} ist gerade niemand eingetragen. In **${f.fach}** gibt es aber ${zahlText(ohneTag.length, "Person", "Personen")}:`],
      personen: karten(k, ohneTag, { fach: f.fach }),
      danach: ["Die Zeiten auf den Karten sind nur ein Anhaltspunkt: Fragen kostet nichts, oft geht auch ein anderer Tag."],
      links: tutorenLink(k, f.fach),
    }
  }
  const alle = tutorenListe(k.d).length
  return {
    stimmung: "ratlos",
    text: [
      `${was ? `${was.charAt(0).toUpperCase()}${was.slice(1)}` : "In der Übersicht"} ist gerade leider niemand eingetragen.`,
      istSchueler(k)
        ? f.fach
          ? `Schau bald wieder vorbei, oder frag in deiner Klasse, wer gut in ${f.fach} ist und Tutorin oder Tutor werden möchte.`
          : alle
            ? "Schau dir an, wer sonst hilft: Oft findet sich trotzdem ein Termin."
            : "Sobald die ersten Anmeldungen freigegeben sind, stehen sie in der Übersicht."
        : "Sobald jemand freigegeben ist, steht die Person in der Übersicht.",
    ],
    links: tutorenLink(k, undefined, "Zur Übersicht"),
    vorschlaege: istSchueler(k) ? ["#faecher_liste", "#tutor_werden"] : ["#faecher_liste"],
  }
}

/** In welchen Fächern es gerade Nachhilfe gibt (mit Zahl) */
export function faecherAntwort(k: BotKontext): BotAntwort {
  const alle = tutorenListe(k.d)
  const mit = k.d.einstellungen.faecher.map((f) => ({ f, n: alle.filter((t) => t.profil.faecher.includes(f)).length })).filter((x) => x.n > 0)
  const ohne = k.d.einstellungen.faecher.filter((f) => !mit.some((x) => x.f === f))
  return {
    text: [
      mit.length ? `Nachhilfe gibt es gerade in: ${mit.map((x) => `**${x.f}** (${x.n})`).join(", ")}.` : "Gerade ist noch in keinem Fach jemand eingetragen.",
      mit.length && ohne.length ? `Noch niemand hilft in: ${ohne.join(", ")}.` : "",
      mit.length ? "{Nenn|Nennen Sie} mir ein Fach, dann zeige ich, wer hilft, zum Beispiel „Mathe“." : "",
    ].filter(Boolean),
    links: tutorenLink(k, undefined, "Alle Tutoren"),
    vorschlaege: mit.length ? [`Wer hilft in ${mit[0].f}?`] : istSchueler(k) ? ["#tutor_werden"] : [],
  }
}

/** Ein Fach, das die Schule nicht als Nachhilfe-Fach führt („Geschichte“) */
export function fremdesFach(k: BotKontext, name: string): BotAntwort {
  return {
    text: [`**${name}** gibt es hier nicht als Nachhilfe-Fach. Welche Fächer angeboten werden, legt die Schule fest.`, k.d.einstellungen.faecher.length ? `Angeboten werden: ${k.d.einstellungen.faecher.join(", ")}.` : ""].filter(Boolean),
    links: tutorenLink(k, undefined, "Zur Übersicht"),
    vorschlaege: ["#idee"],
  }
}

/** Steht in der Frage ein Schulfach, das es hier nicht gibt? */
export function fremdesFachIn(normal: string, k: BotKontext) {
  const wort = normal.split(" ").find((w) => ANDERE_FAECHER[w])
  if (!wort) return undefined
  const name = ANDERE_FAECHER[wort]
  return k.d.einstellungen.faecher.includes(name) ? undefined : name
}

// ---------------------------------------------------------------------------
// Themen
// ---------------------------------------------------------------------------

export const FINDEN: Absicht[] = [
  {
    id: "tutor_finden",
    gruppe: "Nachhilfe finden",
    frage: "Wie finde ich Nachhilfe?",
    fuer: SCHUELER,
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
      "hab morgen test und versteh nix",
      "ich finde keinen tutor",
      "wie komme ich zu nachhilfe",
      "ich brauche dringend hilfe beim lernen",
      "wer gibt nachhilfe",
      "ich komme in der schule nicht mit",
      "ich will besser werden",
      "wie suche ich nach einem tutor",
      "zeig mir die tutoren",
      "ich steh auf einem fleck",
      "wo kann ich nachhilfe nehmen",
      "tutor suchen",
    ],
    stichwoerter: ["nachhilfe", "tutor", "find", "such"],
    antwort: (k, e) => {
      if (e.fach || e.tag || e.sprache) return suchAntwort(k, e)
      return {
        text: ["Unter **Tutoren** stehen alle, die gerade Nachhilfe geben: Fächer, Klasse und wann sie Zeit haben. Oben lässt sich nach Fach filtern und nach Namen suchen.", terminWeg(k)],
        links: tutorenLink(k),
        vorschlaege: ["#faecher_liste", "#kontakt_tutor", "#kosten"],
      }
    },
  },
  {
    id: "tutor_fach",
    gruppe: "Nachhilfe finden",
    frage: "Wer hilft in einem bestimmten Fach?",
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
      "wo krieg ich hilfe in mathe her",
      "ich steh in englisch auf einem fünfer",
      "gibts wen der gut in rewe ist",
      "kann mir wer bei der italienisch schularbeit helfen",
      "wer ist gut in deutsch",
      "ich kapier nix in bwl",
      "suche nachhilfe für rechnungswesen",
      "ich brauche einen tutor für wirtschaftsinformatik",
      "wer gibt mathe nachhilfe",
      "in mathe komme ich nicht mit",
      "hilfe bei englisch",
      "bei wem kann ich mathe lernen",
      "mit wem kann ich englisch üben",
      "ich suche wen für mathe",
      "gibt es nachhilfe für rw",
      "wer kann mir italienisch beibringen",
      "bei wem lerne ich am besten mathe",
      "von wem kann ich englisch lernen",
      "wer lernt mit mir für englisch",
    ],
    antwort: (k, e) => (e.fach || e.tag || e.sprache || e.ort ? suchAntwort(k, e) : faecherAntwort(k)),
  },
  {
    id: "faecher_liste",
    gruppe: "Nachhilfe finden",
    frage: "In welchen Fächern gibt es Nachhilfe?",
    beispiele: [
      "welche fächer gibt es",
      "welche fächer kann man wählen",
      "in welchen fächern gibt es nachhilfe",
      "fächerliste",
      "welches fach",
      "welche gegenstände werden angeboten",
      "für welche fächer gibt es tutoren",
      "was wird alles angeboten",
      "liste der fächer",
      "gibt es alle fächer",
      "in was kann man nachhilfe bekommen",
      "wie suche ich nach einem bestimmten fach",
      "nach fach filtern",
    ],
    stichwoerter: ["fach", "gegenstand"],
    antwort: (k, e) => (e.fach ? suchAntwort(k, e) : faecherAntwort(k)),
  },
  {
    id: "zeit_tag",
    gruppe: "Nachhilfe finden",
    frage: "Wer hat an einem bestimmten Tag Zeit?",
    beispiele: [
      "wer hat am dienstag zeit",
      "wer hat heute zeit",
      "wer kann morgen",
      "nachhilfe am montag",
      "wer hat am mittwoch nachmittag zeit",
      "gibt es wen der donnerstag kann",
      "tutor für freitag",
      "wer hat diese woche noch zeit",
      "wann haben die tutoren zeit",
      "wer ist am montag frei",
      "ich hab nur am dienstag zeit",
      "wer kann heute nachmittag helfen",
      "welche tage gibt es nachhilfe",
      "an welchen tagen",
      "freie zeiten der tutoren",
    ],
    stichwoerter: ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "heute", "wochentag"],
    antwort: (k, e) =>
      e.tag || e.fach
        ? suchAntwort(k, e)
        : {
            text: ["Auf jeder Tutor-Karte stehen die **freien Zeiten** der Person (Montag bis Freitag). {Nenn|Nennen Sie} mir einen Tag, dann zeige ich, wer Zeit hat, zum Beispiel „Wer hat am Dienstag Zeit?“."],
            links: tutorenLink(k),
            vorschlaege: ["Wer hat am Montag Zeit?", "Wer hat am Mittwoch Zeit?"],
          },
  },
  {
    id: "tutor_person",
    gruppe: "Nachhilfe finden",
    frage: "Wann hat eine bestimmte Tutorin Zeit?",
    versteckt: true,
    beispiele: ["wann hat die tutorin zeit", "was unterrichtet er", "welche fächer macht sie", "in welcher klasse ist der tutor", "erzähl mir was über den tutor", "wer ist das", "kennst du die person", "wann kann sie", "infos zu einem tutor", "was kann der tutor"],
    antwort: (k, e) => {
      const t = e.tutor ? tutorenListe(k.d).find((x) => x.person.id === e.tutor) : undefined
      if (!t) return { text: ["Über wen {möchtest du|möchten Sie} etwas wissen? {Nenn|Nennen Sie} mir den Vornamen einer Tutorin oder eines Tutors aus der Übersicht."], links: tutorenLink(k) }
      const zeiten = t.profil.freieZeiten
      return {
        text: [
          `**${t.person.vorname}** hilft in ${aufzaehlung(t.profil.faecher.map((f) => `**${f}**`))}${zeiten.length ? ` und hat ${zeiten.length === 1 ? "eine freie Zeit" : `${zeiten.length} freie Zeiten`} eingetragen:` : "."}`,
        ],
        personen: [alsKarte(k, t, { fach: e.fach && t.profil.faecher.includes(e.fach) ? e.fach : undefined })],
        danach: [terminWeg(k)],
        links: tutorenLink(k),
      }
    },
  },
  {
    id: "sprachen",
    gruppe: "Nachhilfe finden",
    frage: "Gibt es Nachhilfe in anderen Sprachen?",
    beispiele: [
      "gibt es nachhilfe auf englisch",
      "tutor der türkisch spricht",
      "wer spricht bosnisch",
      "nachhilfe in meiner muttersprache",
      "kann mir jemand auf kroatisch erklären",
      "welche sprachen sprechen die tutoren",
      "ich kann nicht so gut deutsch",
      "erklärt jemand auf slowenisch",
      "gibt es wen der arabisch kann",
      "nachhilfe auf serbisch",
      "in welcher sprache wird erklärt",
      "spricht jemand italienisch",
      "ich verstehe deutsch nicht so gut",
      "in welchen sprachen gibt es tutoren",
      "welche sprachen können die tutoren",
    ],
    stichwoerter: ["sprache", "muttersprache", "spricht", "sprechen"],
    antwort: (k, e) => {
      if (e.sprache) return suchAntwort(k, e)
      const zahl = new Map<string, number>()
      for (const t of tutorenListe(k.d)) for (const s of t.profil.sprachen) zahl.set(s, (zahl.get(s) ?? 0) + 1)
      const liste = [...zahl].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de"))
      return {
        text: [
          "Auf jeder Tutor-Karte steht, in welchen **Sprachen** die Person erklären kann.",
          liste.length ? `Gerade eingetragen: ${liste.map(([s, n]) => `${s} (${n})`).join(", ")}.` : "",
          "{Nenn|Nennen Sie} mir eine Sprache, dann zeige ich, wer passt, zum Beispiel „Wer spricht Englisch?“.",
        ].filter(Boolean),
        links: tutorenLink(k),
      }
    },
  },
  {
    id: "kontakt_tutor",
    gruppe: "Nachhilfe finden",
    frage: "Wie schreibe ich einer Tutorin oder einem Tutor?",
    fuer: SCHUELER,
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
      "wie schreibe ich den tutor an",
      "was soll ich dem tutor schreiben",
      "wie nehme ich kontakt auf",
      "kann ich den tutor einfach anschreiben",
      "wie spreche ich einen tutor an",
      "was schreibe ich in die erste nachricht",
      "ich hab einen tutor gefunden und jetzt",
    ],
    stichwoerter: ["anschreib", "kontaktier", "teams"],
    antwort: (k) => ({
      text: [
        chatAn(k)
          ? "Auf jeder Tutor-Karte gibt es den Knopf **„Nachricht“**. Du kannst die Person aber auch in Teams anschreiben."
          : "Auf jeder Tutor-Karte gibt es den Knopf **„In Teams schreiben“**. Er öffnet Teams, hat die richtige Person schon ausgewählt und schlägt sogar den ersten Satz vor.",
        "{Schreib|Schreiben Sie} kurz, **in welchem Fach** {du Hilfe brauchst|Sie Hilfe brauchen}, **worum es geht** (zum Beispiel die nächste Schularbeit) und **wann** {du Zeit hast|Sie Zeit haben}. Dann {macht ihr euch|machen Sie sich} einen Termin aus.",
      ],
      links: tutorenLink(k),
      vorschlaege: ["#teams_geht_nicht", "#tutor_antwortet_nicht", "#mut"],
    }),
  },
  {
    id: "teams_geht_nicht",
    gruppe: "Nachhilfe finden",
    frage: "Teams öffnet sich nicht",
    beispiele: [
      "teams öffnet sich nicht",
      "teams knopf geht nicht",
      "ich habe kein teams",
      "teams installieren",
      "teams am handy",
      "teams fragt nach anmeldung",
      "falsches konto in teams",
      "teams im browser",
      "der teams link funktioniert nicht",
      "teams zeigt die person nicht",
      "ich finde die person in teams nicht",
      "brauche ich die teams app",
      "es kommt nur eine weiße seite bei teams",
      "wie bekomme ich teams",
      "der knopf in teams schreiben geht nicht",
      "in teams schreiben funktioniert nicht",
      "der teams knopf macht nichts",
      "wenn ich auf teams drücke passiert nichts",
    ],
    stichwoerter: ["teams"],
    antwort: () => ({
      text: ["Der Knopf öffnet Teams im Browser oder in der App. Das hilft, wenn es hakt:"],
      schritte: [
        "In Teams mit dem **Schulkonto** angemeldet sein (nicht mit einem privaten Konto).",
        "Am Handy die **Microsoft-Teams-App** installieren (gratis im App Store oder Play Store). Fragt der Browser „Teams öffnen?“, auf **Öffnen** tippen.",
        "Klappt es trotzdem nicht: in Teams auf **Chat** → **Neuer Chat** und den Namen der Person eintippen.",
      ],
      vorschlaege: ["#kontakt_tutor"],
    }),
  },
  {
    id: "termin_ausmachen",
    gruppe: "Nachhilfe finden",
    frage: "Wie mache ich einen Termin aus?",
    fuer: SCHUELER,
    beispiele: [
      "wie buche ich einen termin",
      "termin ausmachen",
      "wie vereinbare ich eine stunde",
      "wann treffen wir uns",
      "termin vereinbaren",
      "session buchen",
      "wie komme ich zu einem termin",
      "kann ich direkt buchen",
      "stunde ausmachen",
      "wie bekomme ich einen termin",
      "termin buchen",
      "wo trage ich mich ein",
      "wie mache ich mir was aus",
    ],
    stichwoerter: ["termin", "buch", "session", "vereinbar"],
    antwort: (k) => ({
      text: [terminWeg(k), "Wie oft und wie lange, entscheidet ihr selbst. Eine Stunde pro Woche ist ein guter Anfang."],
      links: buchenAn(k) ? [{ href: "/buchungen", text: "Meine Buchungen" }] : tutorenLink(k),
      vorschlaege: ["#wo_nachhilfe", "#dauer", "#absagen"],
    }),
  },
  {
    id: "dauer",
    gruppe: "Nachhilfe finden",
    frage: "Wie lange und wie oft ist Nachhilfe?",
    beispiele: [
      "wie lange dauert eine stunde",
      "wie oft kann ich nachhilfe nehmen",
      "wie oft",
      "wie lange dauert nachhilfe",
      "wie viele stunden pro woche",
      "einmal pro woche",
      "wie viele termine darf ich haben",
      "kann ich jede woche kommen",
      "wie lang ist eine einheit",
      "reicht eine stunde",
      "wie oft soll ich hingehen",
      "gibt es eine grenze",
      "nur einmal oder regelmäßig",
    ],
    stichwoerter: ["wielange", "wieoft", "dauer", "regelmassig", "woche"],
    antwort: (k) => ({
      text: [
        buchenAn(k) ? "Eine Nachhilfe-Stunde in der App dauert **60 Minuten**." : "Das macht ihr euch selbst aus. Üblich ist **eine Stunde**, vor einer Schularbeit auch einmal länger.",
        "Wie oft, hängt davon ab, was {du brauchst|gebraucht wird}: einmal vor dem Test oder regelmäßig **einmal pro Woche**. Eine Obergrenze gibt es nicht, solange es für beide passt.",
      ],
      vorschlaege: ["#termin_ausmachen", "#mitbringen"],
    }),
  },
  {
    id: "wo_nachhilfe",
    gruppe: "Nachhilfe finden",
    frage: "Wo findet die Nachhilfe statt?",
    beispiele: [
      "wo findet die nachhilfe statt",
      "wo ist die nachhilfe",
      "wo trifft man sich",
      "online oder in der schule",
      "welcher raum",
      "treffen wir uns in der schule",
      "geht das online",
      "über teams lernen",
      "in der bibliothek",
      "wo findet das statt",
      "an welchem ort",
      "kann man nachhilfe auch von zu hause machen",
      "nachhilfe per video",
      "muss ich in die schule kommen",
      "wo lernen wir",
      "gibt es einen raum dafür",
      "wo treffe ich mich mit dem tutor",
      "wo treffen wir uns",
      "treffpunkt für die nachhilfe",
    ],
    stichwoerter: ["raum", "online", "vorort", "ort", "bibliothek"],
    antwort: (k, e) => {
      if (e.fach && e.ort) return suchAntwort(k, e)
      const online = k.d.einstellungen.module.online
      return {
        text: [
          online
            ? "Das macht ihr euch aus: **in der Schule** (zum Beispiel in der Bibliothek oder in einer freien Klasse nach dem Unterricht) oder **online** über einen Teams-Anruf."
            : "Die Nachhilfe findet **in der Schule** statt, zum Beispiel in der Bibliothek oder in einer freien Klasse nach dem Unterricht. Den genauen Ort macht ihr euch aus.",
          online ? "Auf den Tutor-Karten steht, ob jemand vor Ort, online oder beides anbietet." : "",
        ].filter(Boolean),
        links: tutorenLink(k),
        vorschlaege: online ? ["Wer gibt online Nachhilfe?"] : [],
      }
    },
  },
  {
    id: "tutor_antwortet_nicht",
    gruppe: "Nachhilfe finden",
    frage: "Die Tutorin oder der Tutor antwortet nicht",
    fuer: SCHUELER,
    beispiele: [
      "tutor antwortet nicht",
      "keine antwort bekommen",
      "niemand meldet sich",
      "wie lange muss ich warten",
      "er hat nicht zurückgeschrieben",
      "sie liest meine nachricht nicht",
      "der tutor meldet sich nicht",
      "ich warte seit tagen auf antwort",
      "keiner schreibt zurück",
      "tutor ignoriert mich",
      "hab geschrieben aber nix kommt",
      "bekomme keine rückmeldung",
    ],
    stichwoerter: ["antwort", "ruckmeld", "ignorier"],
    antwort: (k) => ({
      text: [
        "{Gib|Geben Sie} der Person ein, zwei Schultage Zeit: Tutorinnen und Tutoren haben auch Schularbeiten. 😉",
        "Meldet sich niemand, schreib einfach jemand anderem im selben Fach. Passiert das öfter mit derselben Person, sag gern der Schülervertretung Bescheid.",
      ],
      links: tutorenLink(k, undefined, "Andere Tutoren ansehen"),
      teams: teamsKontakt(k, "Hallo, eine Tutorin oder ein Tutor antwortet seit Tagen nicht: "),
    }),
  },
  {
    id: "absagen",
    gruppe: "Nachhilfe finden",
    frage: "Wie sage ich einen Termin ab?",
    beispiele: [
      "wie sage ich ab",
      "ich kann nicht kommen",
      "termin absagen",
      "verschieben",
      "ich bin krank",
      "absage",
      "ich schaffe es nicht",
      "termin verschieben",
      "ich muss absagen",
      "was wenn ich nicht kann",
      "mir ist was dazwischengekommen",
      "kann ich den termin verlegen",
      "ich hab den termin vergessen",
      "ich komme zu spät",
      "ich kann morgen doch nicht",
      "ich schaffe es nicht zum termin",
      "mir ist etwas dazwischengekommen",
      "ich kann heute nicht zur nachhilfe",
    ],
    stichwoerter: ["absag", "verschieb", "krank", "verleg"],
    antwort: (k) => ({
      text: [
        buchenAn(k)
          ? "Unter **Meine Buchungen** den Termin öffnen → „Absagen“. Bitte so früh wie möglich, damit die andere Person planen kann."
          : "{Sag|Sagen Sie} der anderen Person **so früh wie möglich in Teams** Bescheid und {schlag|schlagen Sie} gleich einen neuen Termin vor. Das ist fair und spart Wartezeit.",
        "Einmal vergessen kann passieren: kurz entschuldigen und einen neuen Termin ausmachen.",
      ],
      links: buchenAn(k) ? [{ href: "/buchungen", text: "Meine Buchungen" }] : [],
    }),
  },
  {
    id: "tutor_wechseln",
    gruppe: "Nachhilfe finden",
    frage: "Kann ich die Tutorin oder den Tutor wechseln?",
    fuer: SCHUELER,
    beispiele: [
      "kann ich den tutor wechseln",
      "ich will einen anderen tutor",
      "mit dem tutor komme ich nicht klar",
      "der tutor erklärt schlecht",
      "ich verstehe den tutor nicht",
      "tutor passt nicht zu mir",
      "anderen tutor nehmen",
      "ich bin unzufrieden mit meinem tutor",
      "darf ich wechseln",
      "wie wechsle ich den tutor",
      "die nachhilfe bringt nichts",
      "es hilft mir nicht",
    ],
    stichwoerter: ["wechsel", "unzufrieden"],
    antwort: (k) => ({
      text: [
        "Ja, jederzeit. {Du bist|Sie sind} an niemanden gebunden: {Schreib|Schreiben Sie} einfach einer anderen Person im selben Fach.",
        "Fair ist es, der bisherigen Tutorin oder dem bisherigen Tutor kurz Bescheid zu geben. Manchmal hilft auch ein Satz wie „Kannst du es mir anders erklären?“.",
      ],
      links: tutorenLink(k, undefined, "Andere Tutoren ansehen"),
      vorschlaege: ["#mehrere_tutoren", "#problem_mit_person"],
    }),
  },
  {
    id: "mehrere_tutoren",
    gruppe: "Nachhilfe finden",
    frage: "Darf ich mehrere Tutoren haben?",
    fuer: SCHUELER,
    beispiele: [
      "darf ich mehrere tutoren haben",
      "kann ich in zwei fächern nachhilfe nehmen",
      "zwei tutoren gleichzeitig",
      "nachhilfe in mehreren fächern",
      "für jedes fach einen anderen tutor",
      "kann ich mehrere leute anschreiben",
      "darf ich bei zwei tutoren sein",
      "mehr als einen tutor",
      "nachhilfe in mathe und englisch",
    ],
    stichwoerter: ["mehrer", "gleichzeitig"],
    antwort: (k) => ({
      text: ["Ja. {Du kannst|Sie können} in jedem Fach jemand anderen fragen, und auch mehrere Personen gleichzeitig anschreiben. {Sag|Sagen Sie} nur ab, wenn {du dich|Sie sich} für jemanden entschieden {hast|haben}."],
      links: tutorenLink(k),
      vorschlaege: ["#faecher_liste"],
    }),
  },
  {
    id: "gruppe",
    gruppe: "Nachhilfe finden",
    frage: "Können wir zu zweit zur Nachhilfe kommen?",
    fuer: SCHUELER,
    beispiele: ["können wir zu zweit kommen", "nachhilfe mit freundin", "gruppen nachhilfe", "darf mein freund mitkommen", "zu dritt lernen", "gemeinsam mit einer freundin nachhilfe", "nachhilfe in der gruppe", "kann ich wen mitnehmen", "wir sind zwei", "lerngruppe"],
    stichwoerter: ["gruppe", "freund", "mitkomm", "mitnehm"],
    antwort: () => ({
      text: ["Das geht, wenn die Tutorin oder der Tutor einverstanden ist. {Frag|Fragen Sie} am besten gleich in der ersten Nachricht: „Wir wären zu zweit, passt das?“", "Zu zweit oder zu dritt klappt meist gut. In größeren Gruppen kommt die einzelne Person schnell zu kurz."],
      vorschlaege: ["#kontakt_tutor"],
    }),
  },
  {
    id: "mitbringen",
    gruppe: "Nachhilfe finden",
    frage: "Was soll ich zur ersten Stunde mitbringen?",
    fuer: SCHUELER,
    beispiele: [
      "was muss ich mitbringen",
      "wie bereite ich mich auf die nachhilfe vor",
      "was brauche ich für die erste stunde",
      "was soll ich mitnehmen",
      "was passiert in der ersten stunde",
      "wie läuft die erste nachhilfe ab",
      "muss ich was vorbereiten",
      "soll ich das buch mitbringen",
      "was erwartet mich bei der nachhilfe",
      "wie läuft das dann ab",
    ],
    stichwoerter: ["mitbring", "vorbereit", "mitnehm"],
    antwort: (k) => ({
      text: ["Damit die Stunde etwas bringt:"],
      punkte: [
        "**Heft, Buch und die letzten Aufgaben** mitbringen, am besten auch den Stoff für die nächste Schularbeit.",
        "Vorher überlegen, **was genau** unklar ist. „Alles“ ist schwer zu erklären, „Bruchrechnen ab Seite 40“ geht gut.",
        "**Selbst mitrechnen und fragen**, bis es sitzt. Niemand findet eine Frage dumm.",
        "Pünktlich sein, und absagen, wenn etwas dazwischenkommt.",
      ],
      vorschlaege: k.istTutor ? ["#erklaer_tipps", "#absagen"] : ["#absagen", "#dauer"],
    }),
  },
  {
    id: "tutor_qualitaet",
    gruppe: "Nachhilfe finden",
    frage: "Woher weiß ich, dass die Tutoren gut sind?",
    beispiele: [
      "woher weiß ich ob der tutor gut ist",
      "sind die tutoren geprüft",
      "können die das überhaupt",
      "wer kontrolliert die tutoren",
      "sind die tutoren gut",
      "wie gut sind die tutoren",
      "gibt es bewertungen",
      "kann ich den tutor bewerten",
      "sterne vergeben",
      "erfahrungen mit den tutoren",
      "sind das profis",
      "der tutor erklärt nicht gut",
      "ich verstehe die erklärungen vom tutor nicht",
      "was ist wenn der tutor es nicht kann",
    ],
    stichwoerter: ["gepruft", "bewert", "kontrollier", "qualitat", "stern"],
    antwort: (k) => ({
      text: [
        `Jede Tutorin und jeder Tutor ist **bestätigt**: Die Lehrperson hat unterschrieben, dass das Fach gut genug sitzt, und danach hat ${k.d.plattform.freigabeDurch.sv ? "die Schülervertretung" : "die Verwaltung"} die Anmeldung geprüft und freigegeben.`,
        "Bewertungen oder Sterne gibt es absichtlich nicht: Hier wird niemand benotet. Passt es einmal nicht, kann man jederzeit wechseln.",
      ],
      vorschlaege: istSchueler(k) ? ["#tutor_wechseln", "#tutor_voraussetzungen"] : ["#tutor_voraussetzungen"],
    }),
  },
  {
    id: "mut",
    gruppe: "Nachhilfe finden",
    frage: "Ist es peinlich, Nachhilfe zu nehmen?",
    fuer: SCHUELER,
    beispiele: [
      "ist es peinlich nachhilfe zu nehmen",
      "ich trau mich nicht zu fragen",
      "ich schäme mich",
      "was denken die anderen",
      "ich will nicht dass es jemand weiß",
      "ich hab angst mich zu blamieren",
      "ist das uncool",
      "bin ich dumm wenn ich nachhilfe brauche",
      "ich trau mich nicht den tutor anzuschreiben",
      "lachen die mich aus",
      "erfährt meine klasse davon",
      "ich bin zu schüchtern",
    ],
    stichwoerter: ["peinlich", "trau", "scham", "schuchtern", "blamier", "angst"],
    antwort: () => ({
      stimmung: "herz",
      text: [
        "Gar nicht. Nachhilfe nehmen heißt: {Du kümmerst dich|Sie kümmern sich} darum, dass es besser wird, und das ist stark. Die Tutorinnen und Tutoren waren selbst einmal an derselben Stelle und helfen gern.",
        "Und es bleibt **privat**: Niemand sieht in einer Liste, wer Nachhilfe nimmt, auch Lehrpersonen nicht. Ihr schreibt in Teams nur miteinander.",
        "Eine kurze erste Nachricht reicht: „Hallo, ich brauche Hilfe in Mathe. Hast du nächste Woche Zeit?“",
      ],
      vorschlaege: ["#kontakt_tutor", "#lehrer_sieht_nachhilfe"],
    }),
  },
  {
    id: "fachfrage",
    gruppe: "Nachhilfe finden",
    frage: "Kannst du meine Hausübung machen?",
    versteckt: true,
    beispiele: [
      "kannst du meine hausübung machen",
      "löse die aufgabe",
      "rechne das für mich",
      "schreib meinen aufsatz",
      "was ist die lösung",
      "sag mir die antwort für den test",
      "hilf mir bei mathe aufgabe",
      "erklär mir bruchrechnen",
      "was ist der satz des pythagoras",
      "wie rechne ich prozent",
      "was ist ein adjektiv",
      "übersetze das auf englisch",
      "erklär mir die buchungssätze",
      "wie löse ich diese gleichung",
      "kannst du mir mathe erklären",
      "mach meine hausaufgaben",
      "schreib mir eine zusammenfassung",
      "wie konjugiert man das verb",
      "was heißt das auf italienisch",
      "erklär mir die photosynthese",
    ],
    stichwoerter: ["hausuebung", "losung", "aufgab", "aufsatz", "ubersetz", "gleichung"],
    antwort: (k, e) => ({
      stimmung: "zwinker",
      text: [
        "Hausübungen und Fachfragen kann ich nicht lösen: Ich kenne mich nur mit dieser Seite aus. 😅",
        istSchueler(k) ? "Aber genau dafür gibt es die Tutorinnen und Tutoren. Sie erklären dir den Stoff, bis du es selbst kannst." : "Genau dafür gibt es die Tutorinnen und Tutoren: Sie erklären den Stoff, bis man es selbst kann.",
      ],
      links: tutorenLink(k, e.fach, e.fach ? `Tutoren für ${e.fach}` : "Tutor finden"),
      vorschlaege: e.fach ? [] : ["#faecher_liste"],
    }),
  },
  {
    id: "problem_mit_person",
    gruppe: "Hilfe",
    frage: "Ich habe ein Problem mit einer Person",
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
      "ich werde ausgelacht",
      "der tutor macht sich über mich lustig",
      "jemand schickt mir unangenehme nachrichten",
      "wie melde ich jemanden",
      "person melden",
      "ich will jemanden blockieren",
      "der tutor verlangt geld",
      "der tutor ist unzuverlässig",
      "ich werde gemobbt",
      "jemand mobbt mich",
      "die anderen sind gemein zu mir",
      "der tutor war gemein zu mir",
      "ich wurde beleidigt",
    ],
    stichwoerter: ["gemein", "belastig", "streit", "unwohl", "beleidig", "mobbing", "blockier", "unangenehm"],
    antwort: (k) => ({
      ...mitKontakt(
        k,
        {
          text: [
            "Danke, dass {du es sagst|Sie es sagen}. Das muss sich niemand gefallen lassen.",
            k.ansicht === "plattform"
              ? "Du kannst die Person unter **Freigaben** oder **Personen & Rollen** mit Begründung pausieren, bis alles geklärt ist."
              : `{Schreib|Schreiben Sie} bitte der **Schülervertretung** oder direkt ${kontakt(k).name}. Die Person kann dann pausiert werden, bis alles geklärt ist. In Teams lassen sich Leute auch **blockieren** (beim Namen auf „…“).`,
            vertrauensSatz(k),
          ].filter(Boolean),
        },
        "Hallo, ich habe ein Problem mit einer Person auf der Nachhilfe-Seite: "
      ),
      ernst: true,
      stimmung: "ernst",
      links: k.ansicht === "plattform" ? [{ href: "/plattform/personen", text: "Personen & Rollen" }] : [],
    }),
  },
  {
    id: "wer_ist_tutor",
    gruppe: "Nachhilfe finden",
    frage: "Wer sind die Tutorinnen und Tutoren?",
    beispiele: ["wer sind die tutoren", "was ist ein tutor", "sind das lehrer", "sind die tutoren schüler", "wer gibt hier nachhilfe", "sind das ältere schüler", "was bedeutet tutor", "wer unterrichtet mich", "aus welchen klassen sind die tutoren"],
    stichwoerter: ["tutor"],
    antwort: (k) => {
      const n = tutorenListe(k.d).length
      return {
        text: [
          `Tutorinnen und Tutoren sind **Schülerinnen und Schüler der CHS** ab der ${k.d.plattform.tutorAbStufe}. Klasse, die in einem Fach gut sind und anderen freiwillig helfen. Keine Lehrpersonen.`,
          n ? `Gerade ${n === 1 ? "steht eine Person" : `stehen ${n}`} in der Übersicht.` : "",
        ].filter(Boolean),
        links: tutorenLink(k),
        vorschlaege: ["#tutor_qualitaet", istSchueler(k) ? "#tutor_werden" : "#faecher_liste"],
      }
    },
  },
]

/** Der Zusatz mit Rat auf Draht: für junge Menschen, nicht für Lehrpersonen */
function vertrauensSatz(k: BotKontext) {
  if (k.ansicht === "lehrperson") return "Betrifft es eine Schülerin oder einen Schüler, hilft auch das Beratungsteam der CHS weiter."
  const ich = personVon(k.d, k.ich)
  return `Sprich auch mit einer Lehrperson, der du vertraust${ich?.klasse ? ", zum Beispiel deinem Klassenvorstand" : ""}. Wenn es dir nicht gut geht: **Rat auf Draht 147**, kostenlos, anonym, rund um die Uhr.`
}
