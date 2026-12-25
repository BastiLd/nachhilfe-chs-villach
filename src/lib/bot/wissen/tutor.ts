// Hilfe-Bot, Wissen: Tutor werden (Anmeldung, Blatt, Unterschrift, Freigabe) und das Leben als Tutorin oder Tutor.
//
// Wo es geht, antwortet der Bot persönlich: Er sieht, wie weit die eigene Anmeldung ist, wie viele Unterschriften
// noch fehlen und ob man schon in der Übersicht steht. Alles kommt aus dem Bestand, nichts wird dafür gespeichert.

import { profilVon } from "@/lib/abfragen"
import { binKontakt, hatEntwurf, istSchueler, kontakt, meineStufe, meinStand, mitKontakt, nachKlassenvorstand, SCHUELER, siezt, teamsKontakt, tutorenLink, unterschreibtWer, werGibtFrei } from "@/lib/bot/helfer"
import type { Absicht, BotAntwort, BotKontext, Erkannt } from "@/lib/bot/typen"
import { blattStand } from "@/lib/tutor-anmeldung"

const ZUM_BEREICH = { href: "/tutor-werden", text: "Tutor werden" }
const MEIN_BEREICH = { href: "/tutor-werden", text: "Mein Tutor-Bereich" }
const TUTOR_PROFIL = { href: "/profil#tutor-profil", text: "Tutor-Profil bearbeiten" }

/** Die vier Schritte der Anmeldung, passend zu dem, was an dieser Schule eingestellt ist */
function schritte(k: BotKontext): string[] {
  const kv = nachKlassenvorstand(k)
  const inApp = k.d.plattform.unterschrift.inApp
  return [
    `Unter **Tutor werden** Fächer wählen${kv ? "" : ", je Fach die Lehrperson eintragen"}, Sprachen und freie Zeiten angeben und ein paar Sätze über sich schreiben. Jede Eingabe wird sofort gespeichert.`,
    `**„Speichern und Blatt erstellen“**: Es entsteht ein Bestätigungsblatt als PDF${kv ? " für den Klassenvorstand" : " (eines je Lehrperson)"}.`,
    inApp
      ? `Die Lehrperson **unterschreibt** gleich in der App, wenn sie dort ein Konto hat. Sonst: ausdrucken, unterschreiben lassen und ein Foto davon **hochladen**. Dann **„Senden“**.`
      : "Ausdrucken, **unterschreiben** lassen, ein Foto oder einen Scan davon **hochladen**, dann **„Senden“**.",
    `${werGibtFrei(k).replace(/^d/, "D")} prüft und gibt frei. Danach steht man in der Tutoren-Übersicht.`,
  ]
}

/** Antwort auf „Wie weit ist meine Anmeldung?“: persönlich, mit der Leiste der vier Schritte */
function standAntwort(k: BotKontext): BotAntwort {
  const profil = profilVon(k.d, k.ich)
  if (k.istTutor) {
    return profil?.pausiert
      ? { text: ["Du bist als Tutorin oder Tutor freigegeben, dein Profil ist aber gerade **pausiert**: Du stehst im Moment nicht in der Übersicht."], links: [MEIN_BEREICH], vorschlaege: ["#pausiert_warum"] }
      : { stimmung: "stolz", stand: { schritte: ["Angaben", "Blatt unterschreiben", "Senden", "Freigabe"], aktuell: 4 }, text: ["Du bist **freigegeben** und stehst in der Tutoren-Übersicht. 🎉"], links: [MEIN_BEREICH], vorschlaege: ["#profil_aendern", "#erklaer_tipps"] }
  }
  const s = meinStand(k)
  if (!s) {
    return hatEntwurf(k)
      ? { stand: { schritte: ["Angaben", "Blatt unterschreiben", "Senden", "Freigabe"], aktuell: 0 }, text: ["Du hast mit der Anmeldung **angefangen**, aber noch nicht gespeichert. Deine Eingaben sind noch da: einfach unter **Tutor werden** weitermachen."], links: [ZUM_BEREICH] }
      : { text: ["Du hast noch keine Anmeldung laufen. Den Stand siehst du später unter **Tutor werden**: Die Leiste oben zeigt den Schritt, und bei jeder Neuigkeit meldet sich die **Glocke**."], links: [ZUM_BEREICH], vorschlaege: ["#tutor_werden"] }
  }
  const b = s.anmeldung
  const offene = b.blaetter.filter((x) => blattStand(x) === "offen" || blattStand(x) === "abgelehnt")
  const text: Record<typeof b.status, string[]> = {
    blatt: s.fehlt
      ? [
          `Deine Blätter sind erstellt. Es ${s.fehlt === 1 ? "fehlt noch **eine Unterschrift**" : `fehlen noch **${s.fehlt} Unterschriften**`}${offene.length ? ` (${offene.map((x) => x.lehrperson).join(", ")})` : ""}.`,
          k.d.plattform.unterschrift.inApp ? "Unterschrieben wird in der App, oder auf Papier mit einem Foto davon. Danach **„Senden“**." : "Ausdrucken, unterschreiben lassen, Foto hochladen, dann **„Senden“**.",
        ]
      : [`${b.blaetter.length === 1 ? "Dein Blatt ist" : "Alle Blätter sind"} unterschrieben. Jetzt fehlt nur noch **„Senden“**.`],
    offen: [`Deine Anmeldung ist **gesendet** und wartet auf die Freigabe durch ${werGibtFrei(k)}.`, "Meist dauert das ein paar Schultage. Sobald sich etwas tut, meldet sich die **Glocke**."],
    rueckfrage: ["Zu deiner Anmeldung gibt es eine **Rückfrage**. Sie steht unter **Tutor werden**; im Feld „Deine Antwort“ schreibst du zurück."],
    freigegeben: ["Deine Anmeldung ist **freigegeben**. 🎉"],
    abgelehnt: ["Deine Anmeldung wurde leider **abgelehnt**. Die Begründung steht unter **Tutor werden**. Du kannst dich jederzeit neu anmelden, deine Angaben sind schon eingetragen."],
  }
  return {
    stand: s.stand,
    stimmung: b.status === "freigegeben" ? "stolz" : b.status === "abgelehnt" ? "ratlos" : "froh",
    text: text[b.status],
    links: [{ href: "/tutor-werden", text: "Meine Anmeldung" }],
    teams: b.status === "offen" ? teamsKontakt(k, "Hallo, wie ist der Stand meiner Tutor-Anmeldung? ") : undefined,
    vorschlaege: b.status === "blatt" ? ["#drucken", "#hochladen"] : b.status === "abgelehnt" ? ["#abgelehnt"] : b.status === "rueckfrage" ? ["#rueckfrage"] : [],
  }
}

/** „Darf ich mit meiner Klasse Tutor werden?“ */
function abKlasse(k: BotKontext, e: Erkannt): BotAntwort {
  const ab = k.d.plattform.tutorAbStufe
  // Steht keine Klasse in der Frage, zählt die eigene (bei Schülerinnen und Schülern)
  const stufe = e.stufe ?? (k.ansicht === "schueler" ? meineStufe(k) : undefined)
  const eigene = e.stufe === undefined && stufe !== undefined
  // Der Plattform-Admin stellt die Grenze selbst ein
  if (k.ansicht === "plattform" && e.stufe === undefined) {
    return { text: [`Tutorin oder Tutor werden kann man gerade **ab der ${ab}. Klasse**. Ändern kannst du das unter **Regeln & Benachrichtigungen** → „Ab welcher Klasse?“.`], links: [{ href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }], vorschlaege: ["#freigabe_regeln"] }
  }
  if (stufe === undefined || siezt(k)) return { text: [`Tutorin oder Tutor werden kann man **ab der ${ab}. Klasse**.`], links: siezt(k) ? [] : [ZUM_BEREICH], vorschlaege: ["#tutor_voraussetzungen"] }
  return stufe >= ab
    ? { stimmung: "froh", text: [eigene ? `Ja! Du bist in der ${stufe}. Klasse, und Tutor werden kann man ab der **${ab}. Klasse**. Leg los!` : `Ja! Mit der ${stufe}. Klasse geht das: Tutor werden kann man ab der **${ab}. Klasse**.`], links: [ZUM_BEREICH], vorschlaege: ["#tutor_werden", "#tutor_voraussetzungen"] }
    : {
        text: [`Noch nicht: Tutor werden geht **ab der ${ab}. Klasse**, ${eigene ? "du bist" : "das wäre"} in der ${stufe}. Bis dahin findest du in der Übersicht Hilfe für dich selbst.`],
        links: tutorenLink(k, undefined, "Tutoren ansehen"),
        vorschlaege: ["#tutor_finden"],
      }
}

export const TUTOR: Absicht[] = [
  // ======================= Tutor werden =======================
  {
    id: "tutor_werden",
    gruppe: "Tutor werden",
    frage: "Wie werde ich Tutor?",
    fuer: SCHUELER,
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
      "ich will anderen helfen",
      "wie meld ich mich als nachhilfelehrer an",
      "welche schritte gibt es bis ich tutor bin",
      "ich will auch tutor sein",
      "wie kann ich mitmachen",
      "wie läuft die anmeldung als tutor",
      "ich würde gern nachhilfe anbieten",
      "wo melde ich mich als tutor an",
      "wie wird man tutor",
      "ich möchte mich als tutor bewerben",
      "ich bin gut in rechnungswesen und möchte helfen",
      "ich kann gut erklären und will tutor sein",
      "ich möchte mein wissen weitergeben",
    ],
    stichwoerter: ["unterricht", "bewerb", "mitmach", "anbiet"],
    antwort: (k, e) => {
      const ab = k.d.plattform.tutorAbStufe
      if (siezt(k)) return { text: [`Schülerinnen und Schüler ab der **${ab}. Klasse** melden sich in der App selbst an. So läuft es ab:`], schritte: schritte(k), vorschlaege: ["#lehrer_aufgabe", "#lehrer_unterschreiben"] }
      if (k.istTutor) return { stimmung: "stolz", text: ["Du gibst schon Nachhilfe! Fächer, Text und Zeiten änderst du in deinem Tutor-Profil."], links: [TUTOR_PROFIL, MEIN_BEREICH], vorschlaege: ["#profil_aendern", "#pause_machen"] }
      const stufe = e.stufe ?? (k.ansicht === "schueler" ? meineStufe(k) : undefined)
      if (stufe !== undefined && stufe < ab) return abKlasse(k, e)
      const s = meinStand(k)
      if (s && s.anmeldung.status !== "abgelehnt") return { ...standAntwort(k), text: ["Du bist schon mittendrin:", ...standAntwort(k).text] }
      return {
        text: [`So geht es (ab der **${ab}. Klasse**):`],
        schritte: schritte(k),
        danach: hatEntwurf(k) ? ["Du hast schon angefangen: Deine Eingaben sind noch da."] : [],
        links: [{ href: "/tutor-werden", text: hatEntwurf(k) ? "Weitermachen" : "Jetzt Tutor werden" }],
        vorschlaege: ["#blatt_was", "#drucken", "#status_anmeldung"],
      }
    },
  },
  {
    id: "tutor_ab_klasse",
    gruppe: "Tutor werden",
    frage: "Ab welcher Klasse darf man Tutor werden?",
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
      "darf ich als erstklässler tutor sein",
      "ich geh in die 4. klasse darf ich helfen",
      "bin ich zu jung",
      "ab welcher klasse kann man tutor werden",
      "dürfen zweitklässler nachhilfe geben",
      "muss man in der oberstufe sein",
      "ich bin erst in der dritten",
      "ab welchem alter",
      "ab wann darf man tutor werden",
      "ab wann kann ich tutor werden",
      "wie alt muss man als tutor sein",
      "ab wann darf ich nachhilfe geben",
      "darf ich mit 14 tutor werden",
      "wie alt muss ich sein um nachhilfe zu geben",
      "ab welchem alter darf man tutor sein",
      "darf ich mit 15 schon nachhilfe geben",
    ],
    stichwoerter: ["klasse", "wiealt", "jahrgang", "abwann", "mindestalter", "jung"],
    antwort: abKlasse,
  },
  {
    id: "tutor_voraussetzungen",
    gruppe: "Tutor werden",
    frage: "Was brauche ich, um Tutor zu werden?",
    beispiele: [
      "was brauche ich um tutor zu werden",
      "muss ich sehr gut sein",
      "welche noten brauche ich",
      "voraussetzungen",
      "bin ich gut genug",
      "brauche ich einen einser",
      "was muss ich können",
      "reicht ein zweier",
      "welche bedingungen gibt es",
      "muss ich einen bestimmten notenschnitt haben",
      "kann ich mit einem dreier tutor werden",
      "was wird verlangt",
      "anforderungen an tutoren",
    ],
    stichwoerter: ["voraussetz", "note", "einser", "anforder", "beding"],
    antwort: (k) => ({
      text: [
        `Man muss mindestens in der **${k.d.plattform.tutorAbStufe}. Klasse** sein, und ${unterschreibtWer(k)} muss mit einer Unterschrift bestätigen, dass man das Fach gut genug kann. Eine bestimmte Note ist nicht vorgeschrieben.`,
        "Genauso wichtig: Geduld, Freude am Erklären und Zuverlässigkeit.",
      ],
      links: siezt(k) ? [] : [ZUM_BEREICH],
      vorschlaege: siezt(k) ? ["#lehrer_aufgabe"] : ["#tutor_werden", "#tutor_aufwand"],
    }),
  },
  {
    id: "tutor_vorteile",
    gruppe: "Tutor werden",
    frage: "Was bringt es mir, Tutor zu sein?",
    fuer: SCHUELER,
    beispiele: [
      "was bringt mir das wenn ich tutor bin",
      "warum sollte ich tutor werden",
      "was habe ich davon",
      "vorteile als tutor",
      "lohnt sich das",
      "was bekomme ich dafür",
      "wieso soll ich nachhilfe geben",
      "gibt es eine belohnung",
      "was springt für mich raus",
      "bringt das was für den lebenslauf",
      "warum tutor werden",
    ],
    stichwoerter: ["vorteil", "lohn", "belohn", "lebenslauf"],
    antwort: (k) => ({
      stimmung: "froh",
      text: ["Geld gibt es keines, aber einiges andere:"],
      punkte: [
        "Wer erklärt, **versteht den Stoff selbst am besten**. Das hilft bei der eigenen Matura.",
        "Es macht sich gut im **Lebenslauf** und bei Bewerbungen (Verantwortung, soziales Engagement).",
        "{Du lernst|Sie lernen} erklären, zuhören und Geduld haben: Das braucht man in jedem Beruf.",
        "Und es fühlt sich gut an, wenn jemand dank {dir|Ihnen} die Schularbeit schafft.",
      ],
      links: k.istTutor ? [] : [ZUM_BEREICH],
      vorschlaege: ["#zertifikat", "#tutor_aufwand"],
    }),
  },
  {
    id: "tutor_aufwand",
    gruppe: "Tutor werden",
    frage: "Wie viel Zeit kostet es, Tutor zu sein?",
    beispiele: [
      "wie viel zeit kostet das",
      "muss ich jede woche nachhilfe geben",
      "wie viel aufwand ist das",
      "bin ich verpflichtet",
      "was muss ich als tutor machen",
      "wie viele stunden muss ich geben",
      "kann ich selbst entscheiden wann",
      "was sind meine pflichten als tutor",
      "muss ich jeden nehmen",
      "darf ich schüler ablehnen",
      "wie viele schüler muss ich nehmen",
      "ich habe wenig zeit kann ich trotzdem tutor sein",
      "wie viele fächer darf ich anbieten",
      "kann ich nur ein fach machen",
    ],
    stichwoerter: ["aufwand", "pflicht", "verpflicht", "ablehn"],
    antwort: (k) => ({
      text: [
        siezt(k) ? "Das bestimmen die Tutorinnen und Tutoren selbst:" : "Das bestimmst du selbst:",
        "Man trägt nur die **Zeiten** ein, zu denen man wirklich kann, und wählt **ein Fach oder mehrere**. Schon eine Stunde pro Woche hilft.",
        "Niemand ist verpflichtet, jede Anfrage anzunehmen. Wichtig ist nur: zusagen, was man halten kann, und rechtzeitig absagen. Vor Schularbeiten oder der Matura kann man eine **Pause** einlegen.",
      ],
      vorschlaege: siezt(k) ? [] : ["#pause_machen", "#tutor_werden"],
    }),
  },
  {
    id: "beschreibung_text",
    gruppe: "Tutor werden",
    frage: "Was soll ich über mich schreiben?",
    fuer: SCHUELER,
    beispiele: [
      "was soll ich über mich schreiben",
      "text über mich",
      "was schreibe ich in die beschreibung",
      "wie lang muss der text sein",
      "mir fällt nichts ein für den text",
      "beispiel für die beschreibung",
      "was kommt in das feld über mich",
      "mindestens 40 zeichen",
      "wie stelle ich mich vor",
      "vorstellungstext",
    ],
    stichwoerter: ["beschreib", "vorstell", "zeichen"],
    antwort: () => ({
      text: ["Ein paar ehrliche Sätze reichen (mindestens 40, höchstens 400 Zeichen). Gut ist:"],
      punkte: ["**Worin {du gut bist|Sie gut sind}** und was {du gern erklärst|Sie gern erklären}", "**Wie {du erklärst|Sie erklären}** (mit Beispielen, Schritt für Schritt, mit Skizzen …)", "Für wen es passt, zum Beispiel „1. und 2. Klasse“"],
      danach: ["Beispiel: „Ich bin in der 4AK und erkläre Mathe gern mit vielen Beispielen. Am liebsten üben wir alte Schularbeiten, bis es sitzt.“"],
    }),
  },
  {
    id: "blatt_was",
    gruppe: "Tutor werden",
    frage: "Was ist das Bestätigungsblatt?",
    beispiele: [
      "was ist das blatt",
      "wofür ist das pdf",
      "bestätigungsblatt",
      "warum brauche ich eine unterschrift",
      "was steht auf dem zettel",
      "wozu der zettel",
      "was ist das formular",
      "wofür brauche ich die unterschrift",
      "was bestätigt die lehrperson",
      "wieso muss der lehrer unterschreiben",
      "was ist das für ein blatt",
      "wozu dient die bestätigung",
      "was ist dieses blatt",
      "was ist das für ein blatt das ich ausdrucken soll",
      "wozu muss ich das blatt drucken",
      "was hat es mit dem blatt auf sich",
    ],
    stichwoerter: ["blatt", "unterschrift", "bestatigungsblatt"],
    antwort: (k) => ({
      text: [
        `Auf dem **Bestätigungsblatt** stehen Name, Klasse und die Fächer. ${nachKlassenvorstand(k) ? "Der Klassenvorstand" : "Die Lehrperson"} kreuzt die Fächer an und **unterschreibt**, dass die Person sie gut genug kann, um anderen zu helfen.`,
        "So weiß die Schülervertretung, dass die Nachhilfe auch wirklich hilft. Mehr bedeutet die Unterschrift nicht.",
      ],
      vorschlaege: siezt(k) ? ["#lehrer_unterschreiben"] : ["#blatt_wo", "#blatt_mehrere", "#wer_sieht_blatt"],
    }),
  },
  {
    id: "blatt_wo",
    gruppe: "Tutor werden",
    frage: "Wo finde ich mein Blatt?",
    fuer: SCHUELER,
    beispiele: [
      "wo finde ich das pdf",
      "wo ist das blatt",
      "pdf herunterladen",
      "wo bekomme ich den zettel",
      "blatt nochmal herunterladen",
      "pdf öffnet nicht",
      "pdf weg",
      "wo ist der zettel zum ausdrucken",
      "wie komme ich zum blatt",
      "ich finde mein blatt nicht mehr",
      "blatt neu erstellen",
      "wo lade ich das formular herunter",
    ],
    stichwoerter: ["blatt", "herunterlad"],
    antwort: () => ({
      text: [
        "Das Blatt entsteht, sobald {du|Sie} unter **Tutor werden** auf **„Speichern und Blatt erstellen“** {drückst|drücken}. Danach steht bei jedem Blatt **„PDF herunterladen“** und **„Öffnen und drucken“**.",
        "{Du kannst|Sie können} es jederzeit noch einmal herunterladen, bis {du die Anmeldung sendest|Sie die Anmeldung senden}.",
      ],
      links: [{ href: "/tutor-werden", text: "Zu meinen Blättern" }],
      vorschlaege: ["#drucken", "#hochladen"],
    }),
  },
  {
    id: "blatt_mehrere",
    gruppe: "Tutor werden",
    frage: "Brauche ich für jedes Fach ein eigenes Blatt?",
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
      "hab in mathe und rewe den selben prof",
      "muss jeder lehrer extra unterschreiben",
      "dieselbe wie in",
    ],
    stichwoerter: ["mehrer", "gleich", "selb", "jedes fach"],
    antwort: (k) =>
      nachKlassenvorstand(k)
        ? { text: ["An dieser Schule unterschreibt der **Klassenvorstand** für alle Fächer: Es gibt also nur **ein Blatt**, egal wie viele Fächer man wählt."] }
        : {
            text: [
              "Es gibt **ein Blatt je Lehrperson**. Unterrichtet dieselbe Lehrperson mehrere Fächer (zum Beispiel Mathe und Rechnungswesen), stehen beide Fächer **auf einem Blatt**, und eine Unterschrift reicht.",
              "Beim Eintragen gibt es dafür „Dieselbe wie in …“. Groß- und Kleinschreibung oder ein „Mag.“ davor sind egal.",
            ],
          },
  },
  {
    id: "drucken",
    gruppe: "Tutor werden",
    frage: "Ich habe keinen Drucker",
    beispiele: [
      "wie drucke ich",
      "ich habe keinen drucker",
      "wo kann ich drucken",
      "drucker geht nicht",
      "kann ich das blatt am handy zeigen",
      "muss ich ausdrucken",
      "drucken in der schule",
      "hab daheim keinen drucker",
      "geht es auch ohne ausdrucken",
      "kann ich das digital machen",
      "ohne papier",
      "wo drucke ich das aus",
      "bestätigungsblatt ausdrucken",
      "bestätigungsblatt drucken",
      "wo drucke ich das bestätigungsblatt",
    ],
    stichwoerter: ["druck"],
    antwort: (k) => ({
      text: [
        ...(k.d.plattform.unterschrift.inApp
          ? ["Oft muss man gar nicht drucken: Hat die Lehrperson ein Konto in der App, bekommt sie das Blatt dort und unterschreibt gleich in der App. Unter **Tutor werden** steht bei jedem Blatt, ob es auch in der App angekommen ist."]
          : []),
        "Kein Drucker daheim? **In der Schule** kann man drucken: im Sekretariat, in der Bibliothek oder über den Klassenvorstand fragen.",
        "Zur Not das PDF jemandem mit Drucker schicken oder die Schülervertretung fragen.",
      ],
      vorschlaege: k.d.plattform.unterschrift.inApp ? ["#unterschrift_app"] : ["#hochladen"],
    }),
  },
  {
    id: "unterschrift_app",
    gruppe: "Tutor werden",
    frage: "Kann die Lehrperson in der App unterschreiben?",
    beispiele: [
      "kann der lehrer in der app unterschreiben",
      "digital unterschreiben",
      "unterschrift in der app",
      "online unterschreiben",
      "muss die unterschrift auf papier sein",
      "geht die unterschrift auch am handy",
      "elektronische unterschrift",
      "lehrer unterschreibt in der app",
      "ist das blatt beim lehrer angekommen",
      "woher weiß mein lehrer davon",
      "sieht mein lehrer das blatt",
      "muss ich dem lehrer bescheid sagen",
      "kann der lehrer am handy unterschreiben",
      "kann die lehrperson mit dem finger unterschreiben",
    ],
    stichwoerter: ["digital", "elektronisch", "angekommen", "handy", "finger"],
    antwort: (k) =>
      k.d.plattform.unterschrift.inApp
        ? {
            text: [
              "Ja. Hat die Lehrperson ein Konto in der App, erscheint das Blatt auf ihrer Startseite, und sie unterschreibt dort mit dem Finger oder der Maus.",
              siezt(k) ? "Auf Papier geht es weiterhin: Dann lädt die Schülerin oder der Schüler ein Foto des unterschriebenen Blatts hoch." : "Sag ihr trotzdem kurz Bescheid, damit sie hineinschaut. Auf Papier geht es weiterhin: ausdrucken, unterschreiben lassen, Foto hochladen.",
            ],
            vorschlaege: siezt(k) ? ["#lehrer_unterschreiben"] : ["#status_anmeldung"],
          }
        : { text: ["Im Moment wird **auf Papier** unterschrieben: Blatt ausdrucken, unterschreiben lassen und ein Foto oder einen Scan davon hochladen."], vorschlaege: ["#drucken", "#hochladen"] },
  },
  {
    id: "lehrperson_unterschrift",
    gruppe: "Tutor werden",
    frage: "Wer muss unterschreiben?",
    beispiele: [
      "lehrer will nicht unterschreiben",
      "lehrperson nicht da",
      "lehrer ist krank",
      "wer muss unterschreiben",
      "welcher lehrer muss unterschreiben",
      "mein lehrer ist neu",
      "anderer lehrer darf unterschreiben",
      "lehrer sagt nein",
      "mein lehrer weigert sich zu unterschreiben",
      "professor ist im krankenstand wer unterschreibt",
      "darf auch der klassenvorstand unterschreiben",
      "die lehrerin kennt mich noch nicht",
      "lehrer hat abgelehnt",
      "von wem brauche ich die unterschrift",
    ],
    stichwoerter: ["unterschrift", "lehrperson", "weiger", "krankenstand"],
    antwort: (k) =>
      mitKontakt(k, {
        text: [
          nachKlassenvorstand(k) ? "An dieser Schule unterschreibt der **Klassenvorstand**, für alle Fächer auf einem Blatt." : "Unterschreiben soll die Lehrperson, die das Fach **im Moment** unterrichtet.",
          "Ist sie länger nicht da, darf auch eine andere Lehrperson aus dem Fach unterschreiben: Ihr Name wird dann unter „Angaben ändern“ eingetragen.",
          "Sagt die Lehrperson Nein, sollte man das ernst nehmen und nachfragen, was noch fehlt. Vielleicht klappt es im nächsten Semester.",
        ],
        vorschlaege: ["#angaben_aendern", "#blatt_mehrere"],
      }),
  },
  {
    id: "angaben_aendern",
    gruppe: "Tutor werden",
    frage: "Wie ändere ich meine Angaben?",
    fuer: SCHUELER,
    beispiele: [
      "falschen lehrer eingetragen",
      "angaben ändern",
      "fach ändern",
      "tippfehler im namen",
      "anderes fach wählen",
      "ich hab mich vertippt",
      "nochmal bearbeiten",
      "lehrer ändern",
      "ich habe das falsche fach gewählt",
      "wie korrigiere ich meine anmeldung",
      "name der lehrperson falsch geschrieben",
      "kann ich noch etwas ändern",
    ],
    stichwoerter: ["ander", "bearbeit", "vertipp", "korrigier"],
    antwort: (k) =>
      k.istTutor
        ? { text: ["Als Tutorin oder Tutor änderst du Fächer, Text und Zeiten unter **Profil & Privatsphäre** → **Tutor-Profil**."], links: [TUTOR_PROFIL] }
        : {
            text: [
              "Solange {du|Sie} noch **nicht gesendet** {hast|haben}: unter **Tutor werden** auf **„Angaben ändern“**. {Deine|Ihre} Eingaben bleiben, die Blätter werden danach neu erstellt (schon Hochgeladenes {musst du|müssen Sie} dann neu hochladen).",
              "Schon gesendet? Dann „Anmeldung zurückziehen“ und neu anmelden, oder bei einer Rückfrage einfach in der Antwort schreiben.",
            ],
            links: [ZUM_BEREICH],
          },
  },
  {
    id: "hochladen",
    gruppe: "Tutor werden",
    frage: "Wie lade ich das unterschriebene Blatt hoch?",
    fuer: SCHUELER,
    beispiele: [
      "wie lade ich hoch",
      "wie fotografiere ich das blatt",
      "upload",
      "unterschriebenes blatt hochladen",
      "foto vom zettel",
      "scan hochladen",
      "wo lade ich das hoch",
      "wie schicke ich das blatt",
      "foto vom blatt machen",
      "wie gebe ich das unterschriebene blatt ab",
      "muss ich das blatt abgeben",
      "wohin mit dem unterschriebenen zettel",
    ],
    stichwoerter: ["hochlad", "foto", "scan", "abgeb"],
    antwort: () => ({
      text: ["Unter **Tutor werden** bei jedem Blatt auf **„Unterschrieben hochladen“**. Am Handy lässt sich direkt ein **Foto** machen."],
      punkte: ["Blatt flach auf den Tisch, gutes Licht", "Das ganze Blatt im Bild, Unterschrift gut lesbar", "Ein PDF vom Scanner geht auch"],
      danach: ["Das Papier selbst muss man nirgends abgeben."],
      links: [{ href: "/tutor-werden", text: "Zum Hochladen" }],
      vorschlaege: ["#upload_problem", "#senden_grau"],
    }),
  },
  {
    id: "upload_problem",
    gruppe: "Tutor werden",
    frage: "Das Hochladen klappt nicht",
    beispiele: [
      "hochladen geht nicht",
      "datei zu groß",
      "foto unscharf",
      "falsches format",
      "heic geht nicht",
      "pdf zu groß",
      "upload fehler",
      "das bild wird nicht angenommen",
      "speicher voll",
      "das foto vom blatt wird nicht hochgeladen",
      "wie groß darf die datei sein",
      "welche dateien kann ich hochladen",
      "welches format muss das foto haben",
      "das hochladen bricht ab",
      "das hochladen funktioniert nicht",
      "ich kann nichts hochladen",
    ],
    stichwoerter: ["hochlad", "gross", "format", "datei", "heic"],
    antwort: (k) =>
      mitKontakt(k, {
        text: ["Erlaubt sind **Fotos** (JPG, PNG, WEBP, HEIC) und **PDFs bis 1,2 MB**. Fotos werden automatisch verkleinert."],
        punkte: [
          "PDF zu groß? Lieber ein Foto vom Blatt machen, das geht immer.",
          "iPhone-Foto wird nicht angenommen? In den iPhone-Einstellungen → Kamera → Formate → **„Maximale Kompatibilität“**, oder einen Screenshot des Fotos hochladen.",
          "Unscharf? Näher ans Fenster, Handy ruhig halten, Blatt flach hinlegen.",
        ],
        danach: binKontakt(k) ? [] : ["Klappt es trotzdem nicht, kurz in Teams schreiben, was passiert."],
      }),
  },
  {
    id: "senden_grau",
    gruppe: "Tutor werden",
    frage: "Warum kann ich nicht senden?",
    fuer: SCHUELER,
    beispiele: ["senden geht nicht", "senden knopf grau", "kann nicht senden", "senden ist ausgegraut", "wo ist senden", "abschicken geht nicht", "wie schicke ich die anmeldung ab", "der senden button ist grau", "ich kann die anmeldung nicht abschicken", "warum ist senden gesperrt", "absenden funktioniert nicht"],
    stichwoerter: ["send", "abschick", "absend", "ausgegraut"],
    antwort: (k) => {
      const s = meinStand(k)
      return {
        text: [
          "**Senden** geht erst, wenn **jedes Blatt** unterschrieben ist: in der App oder als Foto oder PDF hochgeladen. Neben jedem Blatt steht, ob es noch fehlt („Unterschrift fehlt noch“).",
          s?.anmeldung.status === "blatt" ? (s.fehlt ? `Bei dir ${s.fehlt === 1 ? "fehlt noch **eine** Unterschrift" : `fehlen noch **${s.fehlt}** Unterschriften`}.` : "Bei dir ist alles unterschrieben: „Senden“ sollte jetzt gehen.") : "",
        ].filter(Boolean),
        stand: s?.anmeldung.status === "blatt" ? s.stand : undefined,
        links: [{ href: "/tutor-werden", text: "Zu meinen Blättern" }],
      }
    },
  },
  {
    id: "gespeichert",
    gruppe: "Tutor werden",
    frage: "Bleiben meine Eingaben gespeichert?",
    fuer: SCHUELER,
    beispiele: [
      "wird das gespeichert",
      "habe die app geschlossen",
      "sind meine angaben weg",
      "später weitermachen",
      "muss ich alles nochmal eintippen",
      "zwischenspeichern",
      "was wenn ich die seite schließe",
      "kann ich die anmeldung unterbrechen",
      "bleiben meine eingaben erhalten",
      "ich hab die seite zugemacht ist alles weg",
      "kann ich morgen weitermachen",
    ],
    stichwoerter: ["gespeichert", "weitermach", "zwischenspeicher", "unterbrech"],
    antwort: (k) => ({
      stimmung: "froh",
      text: [`Ja, keine Sorge: Alles, was {du|Sie} bei „Tutor werden“ {eintippst|eintippen}, wird **sofort automatisch gespeichert**. {Schließ|Schließen Sie} die App ruhig und {mach|machen Sie} später weiter${k.echt ? "" : " (in dieser Vorschau auf demselben Gerät und im selben Browser)"}.`],
      links: [ZUM_BEREICH],
    }),
  },
  {
    id: "status_anmeldung",
    gruppe: "Tutor werden",
    frage: "Wie weit ist meine Anmeldung?",
    beispiele: [
      "wie lange dauert die freigabe",
      "wann werde ich freigegeben",
      "wo sehe ich ob ich angenommen bin",
      "status meiner anmeldung",
      "wurde ich schon angenommen",
      "warte schon lange",
      "wie lange dauert das",
      "bin ich schon tutor",
      "wie lang dauert es bis ich angenommen werde",
      "wie weit ist meine anmeldung",
      "was fehlt noch bei meiner anmeldung",
      "wie ist der stand",
      "hat die sv meine anmeldung schon gesehen",
      "wann bekomme ich bescheid",
      "ich warte auf die freigabe",
      "was ist der nächste schritt",
      "wie weit ist meine bewerbung",
      "stand meiner bewerbung",
      "was ist mit meiner bewerbung",
      "wurde meine bewerbung schon angeschaut",
    ],
    stichwoerter: ["freigab", "angenomm", "status", "stand", "bescheid"],
    antwort: (k) =>
      k.ansicht === "schueler" || k.ansicht === "tutor" || ((k.ansicht === "sv" || k.ansicht === "plattform") && (k.istTutor || !!meinStand(k)))
        ? standAntwort(k)
        : {
            text: [
              "Den Stand sieht die Schülerin oder der Schüler unter **Tutor werden**: Eine Leiste zeigt den Schritt, und bei jeder Neuigkeit meldet sich die Glocke.",
              `Nach dem Senden prüft ${werGibtFrei(k)} die Anmeldung, meist innerhalb weniger Schultage.`,
            ],
            vorschlaege: istSchueler(k) ? ["#sv_freigeben"] : ["#lehrer_aufgabe"],
          },
  },
  {
    id: "rueckfrage",
    gruppe: "Tutor werden",
    frage: "Wie beantworte ich eine Rückfrage?",
    fuer: SCHUELER,
    beispiele: ["rückfrage beantworten", "sv hat nachgefragt", "es gibt eine rückfrage", "wo antworte ich", "frage von der schülervertretung", "die sv will etwas wissen", "ich habe eine rückfrage bekommen", "wie antworte ich der sv", "was bedeutet rückfrage", "status rückfrage"],
    stichwoerter: ["ruckfrag", "nachgefragt"],
    antwort: () => ({
      text: ["Die Rückfrage steht unter **Tutor werden**. Darunter ist das Feld **„Deine Antwort“**: hineinschreiben und senden. Fehlt nur ein besseres Foto, {lädst du|laden Sie} es dort gleich neu hoch."],
      links: [{ href: "/tutor-werden", text: "Zur Rückfrage" }],
    }),
  },
  {
    id: "abgelehnt",
    gruppe: "Tutor werden",
    frage: "Meine Anmeldung wurde abgelehnt",
    fuer: SCHUELER,
    beispiele: ["ich wurde abgelehnt", "warum abgelehnt", "nochmal bewerben", "anmeldung abgelehnt was jetzt", "kann ich es nochmal versuchen", "absage bekommen", "meine bewerbung wurde nicht angenommen", "warum wurde ich nicht genommen", "darf ich mich neu anmelden", "zweiter versuch"],
    stichwoerter: ["abgelehnt"],
    antwort: () => ({
      stimmung: "herz",
      text: [
        "Schade! Die **Begründung** steht unter **Tutor werden**. Oft ist es nur ein unscharfes Foto oder eine fehlende Unterschrift.",
        "{Du kannst dich|Sie können sich} **jederzeit neu anmelden**, {deine|Ihre} Angaben von vorher sind schon eingetragen.",
      ],
      links: [{ href: "/tutor-werden", text: "Begründung lesen" }],
    }),
  },
  {
    id: "zurueckziehen",
    gruppe: "Tutor werden",
    frage: "Wie ziehe ich meine Anmeldung zurück?",
    fuer: SCHUELER,
    beispiele: [
      "anmeldung zurückziehen",
      "will doch nicht tutor sein",
      "bewerbung löschen",
      "anmeldung abbrechen",
      "ich habe es mir anders überlegt",
      "anmeldung stornieren",
      "wie ziehe ich meine anmeldung zurück",
      "ich will mich doch nicht bewerben",
      "kann ich die anmeldung rückgängig machen",
      "meine anmeldung löschen",
      "ich will doch kein tutor werden",
      "ich möchte doch nicht tutor werden",
    ],
    stichwoerter: ["zurueckzieh", "abbrech", "stornier"],
    antwort: () => ({
      text: ["Unter **Tutor werden** gibt es **„Anmeldung zurückziehen“**. Dann wird alles gelöscht, auch die hochgeladenen Blätter. Neu anmelden geht jederzeit."],
      links: [ZUM_BEREICH],
    }),
  },
  {
    id: "wer_gibt_frei",
    gruppe: "Tutor werden",
    frage: "Wer gibt Anmeldungen frei?",
    beispiele: ["wer gibt frei", "wer entscheidet", "wer entscheidet ob ich tutor werde", "wer prüft meine anmeldung", "wer bestätigt mich", "wer nimmt mich an", "wer schaut sich das an", "wer kontrolliert die anmeldungen", "von wem werde ich freigegeben", "wer ist für die freigabe zuständig"],
    stichwoerter: ["entscheid", "freigeb", "kontrollier"],
    antwort: (k) => ({
      text: [`Freigeben darf ${werGibtFrei(k)}${binKontakt(k) ? " und du als Plattform-Admin" : `, außerdem ${kontakt(k).name} als Plattform-Admin`}. Jede Freigabe, Ablehnung und Pause steht mit Namen im Verlauf.`],
      links: k.ansicht === "plattform" ? [{ href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }] : [],
      vorschlaege: ["#wer_sieht_blatt", k.ansicht === "plattform" ? "#freigabe_regeln" : "#status_anmeldung"],
    }),
  },

  // ======================= Als Tutor =======================
  {
    id: "profil_aendern",
    gruppe: "Als Tutor",
    frage: "Wie ändere ich meine Fächer und Zeiten?",
    fuer: ["tutor"],
    beispiele: [
      "fächer ändern",
      "zeiten ändern",
      "beschreibung ändern",
      "tutor profil bearbeiten",
      "freie zeiten anpassen",
      "neues fach hinzufügen",
      "text über mich ändern",
      "wie ändere ich meine zeiten",
      "ich will ein weiteres fach anbieten",
      "meine verfügbarkeit ändern",
      "andere uhrzeiten eintragen",
      "ein fach entfernen",
      "wie sehe ich meine tutor karte",
      "online nachhilfe anbieten",
      "wie ändere ich wann ich zeit habe",
      "meine zeiten ändern",
      "ich habe jetzt an anderen tagen zeit",
      "meine fächer ändern",
      "neue freie zeit eintragen",
    ],
    stichwoerter: ["profil", "zeit", "verfugbar", "uhrzeit"],
    antwort: (k) =>
      k.istTutor
        ? {
            text: ["Unter **Profil & Privatsphäre** → **Tutor-Profil**: Fächer, Sprachen, Text, freie Zeiten und ob du vor Ort oder online hilfst. Rechts siehst du eine Vorschau deiner Karte, Änderungen gelten sofort."],
            links: [TUTOR_PROFIL],
            vorschlaege: ["#pause_machen"],
          }
        : { text: ["Das Tutor-Profil gibt es erst nach der Freigabe als Tutorin oder Tutor. Vorher lassen sich die Angaben unter **Tutor werden** ändern."], links: istSchueler(k) ? [ZUM_BEREICH] : [], vorschlaege: ["#angaben_aendern"] },
  },
  {
    id: "pause_machen",
    gruppe: "Als Tutor",
    frage: "Wie mache ich eine Pause als Tutor?",
    fuer: ["tutor"],
    beispiele: [
      "pause machen",
      "keine zeit mehr",
      "vor der matura pausieren",
      "nicht mehr tutor sein",
      "aufhören als tutor",
      "kurz pausieren",
      "urlaub",
      "tutor rolle zurückgeben",
      "ich brauche eine pause",
      "ich will keine nachhilfe mehr geben",
      "profil pausieren",
      "wie höre ich als tutor auf",
      "ich schaffe es gerade nicht",
      "ich will nicht mehr in der liste stehen",
      "pause beenden als tutor",
      "ich brauche eine auszeit",
      "ich brauche eine auszeit vom tutor sein",
      "kurz keine nachhilfe geben",
    ],
    stichwoerter: ["paus", "aufhor", "urlaub", "zuruckgeb"],
    antwort: (k) =>
      k.istTutor
        ? {
            stimmung: "herz",
            text: [
              "Kein Problem! Unter **Profil & Privatsphäre** → **Tutor-Profil** gibt es **„Profil pausieren“**: Dann stehst du nicht mehr in der Übersicht, bis du die Pause selbst beendest.",
              "Ganz aufhören geht dort auch: **„Tutor-Rolle zurückgeben“**.",
            ],
            links: [{ href: "/profil#tutor-profil", text: "Zum Tutor-Profil" }],
          }
        : { text: ["Eine Pause können Tutorinnen und Tutoren selbst einlegen: unter **Profil & Privatsphäre** → **Tutor-Profil** → „Profil pausieren“. Dort lässt sich die Rolle auch zurückgeben."], vorschlaege: k.ansicht === "sv" || k.ansicht === "plattform" ? ["#sv_pausieren"] : [] },
  },
  {
    id: "pausiert_warum",
    gruppe: "Als Tutor",
    frage: "Warum ist mein Tutor-Profil pausiert?",
    fuer: ["tutor"],
    beispiele: [
      "warum bin ich pausiert",
      "mein profil ist pausiert",
      "pausiert von der sv",
      "ich stehe nicht mehr in der liste",
      "warum sieht mich keiner",
      "gesperrt als tutor",
      "warum finde ich mich nicht in der übersicht",
      "mein tutor profil ist weg",
      "wurde ich rausgenommen",
      "ich bin nicht mehr sichtbar",
      "mein profil ist verschwunden",
      "mein profil ist weg",
      "ich sehe mein profil nicht mehr in der liste",
      "ich bin aus der übersicht verschwunden",
    ],
    stichwoerter: ["pausiert", "gesperrt", "sichtbar"],
    antwort: (k) =>
      mitKontakt(
        k,
        {
          text: [
            "Wurde das Profil von der Schülervertretung pausiert, steht der **Grund** unter **Mein Tutor-Bereich**. Diese Pause kann nur die SV wieder beenden.",
            "{Hast du|Haben Sie} selbst pausiert, {beendest du|beenden Sie} die Pause unter **Profil & Privatsphäre** → **Tutor-Profil**.",
          ],
          links: [MEIN_BEREICH],
        },
        "Hallo, mein Tutor-Profil wurde pausiert. Können wir kurz reden? "
      ),
  },
  {
    id: "zertifikat",
    gruppe: "Als Tutor",
    frage: "Bekomme ich eine Bestätigung für die Nachhilfe?",
    beispiele: ["bekomme ich eine bestätigung", "zertifikat", "stunden zählen", "nachweis für bewerbung", "bestätigung für den lebenslauf", "urkunde", "gibt es ein zeugnis dafür", "nachweis über die nachhilfe", "bekomme ich etwas schriftliches", "wie viele stunden habe ich gegeben"],
    stichwoerter: ["zertifikat", "nachweis", "bestatig", "urkunde"],
    antwort: (k) =>
      k.tab("/zertifikat")
        ? { text: ["Unter **Zertifikat** stehen die gegebenen Stunden, und die Bestätigung lässt sich dort ausdrucken."], links: [{ href: "/zertifikat", text: "Zum Zertifikat" }] }
        : mitKontakt(k, { text: ["Ein Zertifikat in der App gibt es gerade nicht, weil die Termine privat über Teams laufen und nicht gezählt werden.", binKontakt(k) ? "Einschalten lässt es sich unter **Menüs & Tabs**, zusammen mit dem Buchen in der App." : "Wer eine Bestätigung braucht, fragt am besten die Schülervertretung."] }),
  },
  {
    id: "erklaer_tipps",
    gruppe: "Als Tutor",
    frage: "Tipps für gute Nachhilfe",
    beispiele: [
      "tipps für nachhilfe",
      "wie erkläre ich gut",
      "erste stunde",
      "was mache ich in der ersten stunde",
      "wie gebe ich gute nachhilfe",
      "ich bin nervös",
      "tipps für die erste stunde",
      "mein schüler versteht es nicht",
      "wie bereite ich eine stunde vor",
      "was tun wenn der schüler nicht mitmacht",
      "wie motiviere ich meinen schüler",
      "ich weiß nicht wie ich anfangen soll",
      "ich kann das selber nicht gut erklären",
      "wie erkläre ich am besten",
      "tipps zum erklären",
      "wie läuft die erste stunde als tutor ab",
      "wie bereite ich mich als tutor vor",
      "wie bereite ich eine nachhilfestunde vor",
      "wie bereite ich mich auf die stunde vor",
      "was mache ich in der ersten stunde mit dem schüler",
    ],
    stichwoerter: ["tipp", "erklar", "motivier", "nervos"],
    antwort: () => ({
      stimmung: "froh",
      text: ["Ein paar Tipps aus der Praxis:"],
      punkte: [
        "Zuerst fragen, **was genau** unklar ist und wann die nächste Schularbeit ist.",
        "Die andere Person **selbst rechnen oder schreiben** lassen und nur nachhelfen.",
        "Lieber ein Beispiel mehr als zu schnell weiter.",
        "**Loben**, wenn etwas klappt.",
        "Am Ende kurz zusammenfassen und eine kleine Übung mitgeben.",
      ],
      danach: ["Nervös sein ist normal. Nach zehn Minuten ist es vorbei. Und „Das weiß ich gerade nicht, ich schau nach“ ist völlig in Ordnung."],
    }),
  },
  {
    id: "keine_anfragen",
    gruppe: "Als Tutor",
    frage: "Warum meldet sich niemand bei mir?",
    fuer: ["tutor"],
    beispiele: [
      "niemand schreibt mir",
      "wie bekomme ich schüler",
      "ich bekomme keine anfragen",
      "keiner will nachhilfe von mir",
      "warum meldet sich niemand",
      "wie finde ich schüler",
      "jemand hat mir geschrieben was jetzt",
      "wie melden sich die schüler bei mir",
      "ich habe noch keinen schüler",
      "wie werde ich öfter gefunden",
    ],
    stichwoerter: ["anfrag", "niemand", "keiner"],
    antwort: () => ({
      text: ["Wer Hilfe braucht, findet {dich|Sie} in der Übersicht und schreibt {dir|Ihnen} in Teams. Damit das öfter passiert:"],
      punkte: [
        "**Mehr freie Zeiten** eintragen, auch an verschiedenen Tagen.",
        "Einen **Text** schreiben, der zeigt, wie {du erklärst|Sie erklären}, und ein Profilfoto oder eine Figur wählen.",
        "In jüngeren Klassen erzählen, dass {du hilfst|Sie helfen}. Vor Schularbeiten kommen die meisten Anfragen.",
      ],
      danach: ["Schreibt {dir|Ihnen} jemand: kurz antworten, Termin und Ort ausmachen, fertig."],
      links: [TUTOR_PROFIL],
      vorschlaege: ["#erklaer_tipps", "#werbung_machen"],
    }),
  },
  {
    id: "schueler_kommt_nicht",
    gruppe: "Als Tutor",
    frage: "Mein Schüler ist nicht gekommen",
    fuer: ["tutor"],
    beispiele: ["schüler ist nicht gekommen", "schüler sagt immer ab", "mein schüler taucht nicht auf", "der schüler meldet sich nicht mehr", "schüler kommt ständig zu spät", "ich wurde versetzt", "niemand ist zur nachhilfe erschienen", "was tun wenn der schüler nicht kommt"],
    stichwoerter: ["erschien", "versetzt", "taucht"],
    antwort: (k) => ({
      text: [
        "Ärgerlich. {Schreib|Schreiben Sie} der Person kurz in Teams und {frag|fragen Sie}, was los war: Oft ist es ein Missverständnis oder etwas dazwischengekommen.",
        "Passiert es öfter, {musst du|müssen Sie} niemanden weiter betreuen. {Sag|Sagen Sie} einfach freundlich ab. Bei echtem Ärger hilft die Schülervertretung.",
      ],
      teams: teamsKontakt(k, "Hallo, eine Schülerin oder ein Schüler erscheint wiederholt nicht zur Nachhilfe: "),
      vorschlaege: ["#problem_mit_person"],
    }),
  },
]
