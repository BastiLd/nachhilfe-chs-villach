// Hilfe-Bot, Wissen: die App selbst (was sie ist, Konto, Darstellung, Menü, Probleme, Kontakt).

import { tutorenListe, vollerName } from "@/lib/abfragen"
import { binKontakt, chatAn, istSchueler, kontakt, kontaktName, mitKontakt, siezt, teamsKontakt, terminWeg, tutorenLink, VERWALTUNG } from "@/lib/bot/helfer"
import type { Absicht, BotAktion, BotKontext } from "@/lib/bot/typen"

/** Wo das Konto-Menü ist (oben rechts das eigene Bild) */
const KONTO_MENUE: BotAktion = { art: "zeigen", ziel: ['[aria-label="Konto-Menü öffnen"]'], text: "{Zeig|Zeigen Sie} mir das Konto-Menü" }
const GLOCKE: BotAktion = { art: "zeigen", ziel: ['[data-tour="glocke"]'], text: "{Zeig|Zeigen Sie} mir die Glocke" }

/** Wer die Seite gebaut hat: der Plattform-Admin (sonst die Kontaktperson) */
function entwickler(k: BotKontext) {
  const p = k.d.personen.find((x) => x.rollen.includes("plattform"))
  return p ? `${vollerName(p)}${p.klasse ? ` (${p.klasse})` : ""}` : kontaktName(k)
}

export const APP: Absicht[] = [
  {
    id: "was_ist_app",
    gruppe: "Die App",
    frage: "Was ist diese Seite?",
    beispiele: [
      "was ist das hier",
      "wofür ist die app",
      "was kann die seite",
      "worum geht es",
      "was ist nachhilfe chs",
      "wozu gibt es das",
      "was macht man hier",
      "was ist das für eine website",
      "erklär die app",
      "worum gehts hier eigentlich",
      "wie funktioniert die nachhilfe hier",
      "was ist schüler helfen schülern",
      "was ist der sinn von dem ganzen",
      "wie läuft das ab",
      "kurz erklärt was ist das",
      "wie funktioniert das hier",
      "wie funktioniert die seite",
      "wie läuft das hier ab",
      "was kann man hier machen",
      "wie geht das hier",
      "wie läuft das mit der nachhilfe",
      "wie funktioniert das mit der nachhilfe",
      "kann mir jemand erklären wie das hier geht",
      "wofür ist die seite gut",
      "wozu ist die app gut",
      "was bringt mir die seite",
    ],
    stichwoerter: ["app"],
    antwort: (k) => ({
      text: [
        `Hier helfen **Schülerinnen und Schüler der CHS einander**: Wer in einem Fach gut ist (ab der ${k.d.plattform.tutorAbStufe}. Klasse), gibt anderen Nachhilfe. Freiwillig und kostenlos.`,
        `In der Übersicht steht, wer in welchem Fach hilft und wann die Person Zeit hat. ${terminWeg(k)}`,
      ],
      links: tutorenLink(k, undefined, "Zur Tutoren-Übersicht"),
      vorschlaege: siezt(k) ? ["#lehrer_aufgabe", "#kosten"] : ["#kosten", "#tutor_werden", "#wer_gemacht"],
    }),
  },
  {
    id: "wer_gemacht",
    gruppe: "Die App",
    frage: "Wer hat die Seite gemacht?",
    beispiele: [
      "wer hat die app gemacht",
      "von wem ist die seite",
      "wer steckt dahinter",
      "wer hat das programmiert",
      "ist das von der schule",
      "wer betreibt das",
      "ist das offiziell",
      "wer hat sich das ausgedacht",
      "wem gehört die seite",
      "wer ist der entwickler",
      "ist das ein schulprojekt",
      "gehört das zur chs",
      "wer hat die seite programmiert",
      "wer hat das gebaut",
      "von wem ist die app",
      "von wem stammt die seite",
      "von wem ist das",
      "wer steckt hinter der seite",
      "wer betreibt die seite",
    ],
    stichwoerter: ["programmiert", "entwickler", "offiziell"],
    antwort: (k) =>
      mitKontakt(k, {
        stimmung: "stolz",
        text: [
          `Die Seite ist ein Projekt der **Schülervertretung der CHS Villach**. Entwickelt hat sie ${binKontakt(k) ? "du selbst" : entwickler(k)}.`,
          binKontakt(k) ? "" : "Ideen und Fehler gern direkt in Teams melden.",
        ].filter(Boolean),
        vorschlaege: ["#sv_was", "#idee"],
      }),
  },
  {
    id: "kosten",
    gruppe: "Die App",
    frage: "Kostet das was?",
    beispiele: [
      "kostet das was",
      "ist nachhilfe gratis",
      "muss ich zahlen",
      "ist das kostenlos",
      "was kostet nachhilfe",
      "darf ich geld verlangen",
      "bekomme ich geld als tutor",
      "wird man bezahlt",
      "wie viel kostet eine stunde",
      "wie teuer ist das",
      "verdient man als tutor etwas",
      "muss man dafür was zahlen",
      "ist das wirklich umsonst",
      "kriegt der tutor geld",
      "was verlangt ein tutor",
      "preis pro stunde",
      "gibt es eine bezahlung",
      "kann ich mir das leisten",
      "kostet das was für meine eltern",
      "müssen meine eltern zahlen",
      "müssen meine eltern etwas bezahlen",
      "bekommen tutoren geld",
    ],
    stichwoerter: ["kosten", "kostenlos", "geld", "bezahlen", "verdien"],
    antwort: (k) => ({
      stimmung: "froh",
      text: [
        "Die Nachhilfe hier ist **kostenlos**. Schülerinnen und Schüler helfen einander freiwillig, niemand verlangt Geld.",
        siezt(k)
          ? "Tutorinnen und Tutoren bekommen kein Geld. Sie wiederholen dabei selbst den Stoff, und es macht sich gut im Lebenslauf."
          : "Als Tutorin oder Tutor bekommst du kein Geld. Dafür lernst du den Stoff selbst noch einmal richtig gut, und es macht sich gut im Lebenslauf.",
      ],
      vorschlaege: siezt(k) ? ["#was_ist_app"] : ["#tutor_finden", "#tutor_vorteile"],
    }),
  },
  {
    id: "app_installieren",
    gruppe: "Die App",
    frage: "Wie bekomme ich die Seite als App aufs Handy?",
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
      "kann man das als app haben",
      "zum home bildschirm hinzufügen",
      "wo lade ich die app runter",
      "gibts das im app store",
      "verknüpfung am handy",
      "symbol auf dem startbildschirm",
    ],
    stichwoerter: ["installier", "startbildschirm", "download", "appstore", "playstore"],
    antwort: () => ({
      text: [
        "Die Seite lässt sich **wie eine App** auf den Startbildschirm legen, ganz ohne App Store. Am iPhone über „Teilen“ → „Zum Home-Bildschirm“, am Android-Handy über das Menü (⋮) → „App installieren“.",
        "Nötig ist das nicht: Im Browser geht alles genauso.",
      ],
      links: [{ href: "/app-installieren", text: "Schritt für Schritt mit Bildern" }],
    }),
  },
  {
    id: "einfuehrung",
    gruppe: "Die App",
    frage: "Wo ist die Einführung?",
    beispiele: [
      "einführung nochmal",
      "tour",
      "erklär mir die app nochmal",
      "onboarding",
      "begrüßung nochmal ansehen",
      "anleitung",
      "tutorial",
      "rundgang",
      "wie war das am anfang",
      "einführung noch einmal ansehen",
      "wo ist die einführung",
      "gibt es eine anleitung",
      "führung durch die app",
      "den film vom anfang nochmal",
      "kann ich die begrüßung wiederholen",
    ],
    stichwoerter: ["einfuhrung", "tour", "tutorial", "anleitung", "rundgang", "onboarding"],
    antwort: () => ({
      text: ["Die Einführung lässt sich jederzeit noch einmal ansehen. Sie steht auch oben rechts im Konto-Menü ({dein|Ihr} Bild antippen)."],
      links: [{ href: "/willkommen", text: "Einführung starten" }],
      aktionen: [KONTO_MENUE],
    }),
  },
  {
    id: "darstellung",
    gruppe: "Die App",
    frage: "Wie schalte ich den Dunkelmodus ein?",
    beispiele: [
      "dunkelmodus",
      "dark mode",
      "seite ist zu hell",
      "schwarzer hintergrund",
      "nachtmodus einschalten",
      "wie schalte ich den dunkelmodus ein",
      "hell oder dunkel",
      "heller modus",
      "die seite blendet",
      "dunkles design",
      "wieder hell machen",
      "dunkelmodus ausschalten",
      "wie am gerät",
      "es ist zu dunkel",
      "kann man das dunkel machen",
      "weißer hintergrund",
      "light mode",
    ],
    stichwoerter: ["dunkelmodus", "hellmodus", "dunkel"],
    antwort: () => ({
      text: ["Oben rechts auf {dein|Ihr} Bild tippen → **Darstellung**: Hell, Dunkel oder „Wie am Gerät“. Oder gleich hier:"],
      aktionen: [
        { art: "darstellung", wert: "dark", text: "Dunkel einschalten" },
        { art: "darstellung", wert: "light", text: "Hell einschalten" },
        { art: "darstellung", wert: "system", text: "Wie am Gerät" },
      ],
    }),
  },
  {
    id: "erscheinungsbild",
    gruppe: "Die App",
    frage: "Kann man Farben und Design der App ändern?",
    beispiele: [
      "farben ändern",
      "design ändern",
      "andere farbe",
      "farbe der app ändern",
      "erscheinungsbild",
      "kann man das design ändern",
      "andere schriftart",
      "hauptfarbe ändern",
      "akzentfarbe",
      "runde ecken",
      "wie ändere ich das aussehen der app",
      "eigenes design für die schule",
      "vorlagen für das design",
      "schulfarben einstellen",
      "die farben gefallen mir nicht",
    ],
    stichwoerter: ["farb", "design", "erscheinungsbild", "aussehen", "schriftart"],
    antwort: (k) =>
      k.ansicht === "schuladmin"
        ? {
            text: [
              "Unter **Einstellungen** → **Erscheinungsbild**: Hauptfarbe, Akzentfarbe und Rundung, mit Vorschau in Hell und Dunkel. Die App prüft dabei selbst, ob die Schrift lesbar bleibt.",
              "Im Bereich **Experte** gibt es fertige Vorlagen, Schrift, Schatten, Form der Knöpfe und die Dekoration. Gespeichert wird erst mit „Übernehmen“.",
            ],
            links: [{ href: "/admin/einstellungen", text: "Zu den Einstellungen" }],
            vorschlaege: ["#dekoration"],
          }
        : {
            text: [
              "**Hell oder Dunkel** {wählst du|wählen Sie} selbst: oben rechts auf {dein|Ihr} Bild → **Darstellung**.",
              k.ansicht === "plattform"
                ? "Farben, Schrift, Rundung und Dekoration der ganzen App gehören zur Schule: in der Ansicht als Schuladmin unter **Einstellungen** → **Erscheinungsbild**."
                : "Farben, Schrift und Dekoration der ganzen App legt die Schule fest, damit sie für alle gleich aussieht.",
            ],
            aktionen: [
              { art: "darstellung", wert: "dark", text: "Dunkel einschalten" },
              { art: "darstellung", wert: "light", text: "Hell einschalten" },
            ],
            vorschlaege: istSchueler(k) ? ["#look"] : [],
          },
  },
  {
    id: "dekoration",
    gruppe: "Die App",
    frage: "Was ist die Dekoration oben auf der Seite?",
    beispiele: [
      "warum schneit es",
      "was ist die girlande",
      "dekoration ausschalten",
      "weihnachtsdeko",
      "schneeflocken",
      "was hängt da oben",
      "herbst deko",
      "halloween deko",
      "kürbisse auf der seite",
      "dekoration einschalten",
      "winter design",
      "blätter fallen auf der seite",
      "jahreszeiten dekoration",
      "deko für frühling",
      "sommer dekoration",
      "die lichterkette oben",
      "kann man die deko wegmachen",
      "warum ist da oben schnee",
      "wie schalte ich den schnee aus",
      "schnee ausschalten",
      "deko ausschalten",
      "schneeflocken abstellen",
      "wie bekomme ich die deko weg",
      "wo kommen die schneeflocken her",
    ],
    stichwoerter: ["deko", "dekoration", "girlande", "schnee", "halloween", "weihnacht"],
    antwort: (k) => ({
      stimmung: "froh",
      text: [
        "Das ist die **Dekoration** zur Jahreszeit, zum Beispiel für Winter, Frühling, Sommer, Herbst oder Halloween. Sie hängt ganz oben an der Kopfzeile und liegt nie über Inhalten.",
        k.ansicht === "schuladmin"
          ? "Du stellst sie unter **Einstellungen** → **Erscheinungsbild** → **Experte** → **Dekoration** ein, oder wählst dort „keine“."
          : k.ansicht === "plattform"
            ? "Eingestellt wird sie bei der Schule: in der Ansicht als Schuladmin unter **Einstellungen** → **Erscheinungsbild** → **Experte** → **Dekoration**."
            : "Ein- und ausschalten kann sie nur die Verwaltung der Schule. Ist am Gerät „Weniger Bewegung“ eingestellt, hängt sie still.",
      ],
      links: k.ansicht === "schuladmin" ? [{ href: "/admin/einstellungen", text: "Zu den Einstellungen" }] : [],
      vorschlaege: ["#bewegung"],
    }),
  },
  {
    id: "bewegung",
    gruppe: "Die App",
    frage: "Kann man die Animationen ausschalten?",
    beispiele: [
      "animationen ausschalten",
      "weniger bewegung",
      "es wackelt alles",
      "die animationen stören",
      "bewegung reduzieren",
      "mir wird schwindlig",
      "zu viele animationen",
      "kann man die effekte abschalten",
      "alles bewegt sich",
      "animationen aus",
      "ruhiger modus",
      "die seite zappelt",
      "ohne animationen",
    ],
    stichwoerter: ["animation", "bewegung", "effekt", "wackel"],
    antwort: () => ({
      text: ["Ja. Die App richtet sich nach der Einstellung **„Weniger Bewegung“** am Gerät: Dann gleitet, wackelt und fliegt nichts mehr, alles wechselt ruhig."],
      punkte: [
        "**iPhone und iPad:** Einstellungen → Bedienungshilfen → Bewegung → „Bewegung reduzieren“",
        "**Android:** Einstellungen → Bedienungshilfen → „Animationen entfernen“",
        "**Windows:** Einstellungen → Barrierefreiheit → Visuelle Effekte → Animationseffekte aus",
        "**Mac:** Systemeinstellungen → Bedienungshilfen → Anzeige → „Bewegung reduzieren“",
      ],
    }),
  },
  {
    id: "schrift",
    gruppe: "Die App",
    frage: "Wie mache ich die Schrift größer?",
    beispiele: [
      "schrift größer",
      "schrift zu klein",
      "ich kann das nicht lesen",
      "text vergrößern",
      "zoomen",
      "alles ist so klein",
      "größere buchstaben",
      "schriftgröße ändern",
      "wie mache ich die schrift größer",
      "seite vergrößern",
      "kann man das größer machen",
      "zu kleine schrift am handy",
      "ich kann den text schlecht lesen",
      "der text ist schwer zu lesen",
      "zu klein zum lesen",
    ],
    stichwoerter: ["schrift", "zoom", "vergrosser", "lesen"],
    antwort: () => ({
      text: ["Die Seite wächst mit, wenn man sie vergrößert:"],
      punkte: ["**Am Computer:** Strg und + drücken (am Mac ⌘ und +), mit Strg und 0 zurück", "**Am Handy:** mit zwei Fingern aufziehen, oder in den Einstellungen des Geräts die Schrift größer stellen"],
    }),
  },
  {
    id: "benachrichtigungen",
    gruppe: "Die App",
    frage: "Wo sehe ich Benachrichtigungen?",
    beispiele: [
      "glocke",
      "benachrichtigungen",
      "bekomme ich eine email",
      "werde ich benachrichtigt",
      "wie erfahre ich ob ich angenommen bin",
      "rote zahl",
      "push nachricht",
      "was bedeutet die glocke",
      "habe eine benachrichtigung bekommen",
      "wo sehe ich benachrichtigungen",
      "was bedeutet die rote zahl im menü",
      "kommt eine mail wenn sich was tut",
      "wie werde ich informiert",
      "roter punkt oben",
      "schickt die app emails",
      "mitteilungen einschalten",
    ],
    stichwoerter: ["glocke", "benachrichtig", "push", "email", "mitteilung"],
    antwort: () => ({
      text: [
        "Was sich für {dich|Sie} tut, steht bei der **Glocke** oben rechts. Eine rote Zahl zeigt, wie viel neu ist. Rote Zahlen im Menü zeigen, wo etwas zu tun ist.",
        "E-Mails und Push-Nachrichten verschickt die App derzeit nicht.",
      ],
      aktionen: [GLOCKE],
      vorschlaege: ["#neuigkeiten"],
    }),
  },
  {
    id: "neuigkeiten",
    gruppe: "Die App",
    frage: "Wo stehen die Neuigkeiten?",
    beispiele: ["neuigkeiten", "was gibt es neues", "wo stehen die neuigkeiten", "news", "ankündigungen", "infos von der sv", "wo sehe ich wichtige infos", "was ist neu in der app", "neuerungen", "gibt es updates", "aktuelles", "wo lese ich die infos der schülervertretung"],
    stichwoerter: ["neuigkeit", "news", "ankundigung", "neuerung", "aktuell"],
    antwort: (k) =>
      k.tab("/neuigkeiten")
        ? {
            text: ["Neuerungen und wichtige Infos stehen unter **Neuigkeiten**. Kommt etwas Neues, zeigt es auch die **Glocke** oben rechts."],
            links: [{ href: "/neuigkeiten", text: "Zu den Neuigkeiten" }],
            vorschlaege: k.ansicht === "plattform" ? ["#neuigkeit_senden"] : [],
          }
        : { text: ["Die Seite „Neuigkeiten“ ist an dieser Schule gerade ausgeblendet. Wichtiges steht bei der **Glocke** oben rechts."], aktionen: [GLOCKE] },
  },
  {
    id: "menue",
    gruppe: "Die App",
    frage: "Wo finde ich das Menü?",
    beispiele: [
      "wo ist das menü",
      "wo finde ich das menü",
      "wie komme ich zu den anderen seiten",
      "wo ist mehr",
      "was ist der mehr knopf",
      "navigation",
      "wo finde ich alle seiten",
      "wie komme ich zurück zur startseite",
      "wo ist die leiste",
      "menü am handy",
      "seitenleiste einklappen",
      "wie komme ich zur startseite",
      "ich finde die seite nicht",
      "wo ist was",
    ],
    stichwoerter: ["menu", "navigation", "leiste", "startseite"],
    antwort: () => ({
      text: [
        "**Am Computer** steht das Menü links. **Am Handy** ist es die Leiste unten: Der Knopf **„Mehr“** zeigt alle Seiten.",
        "Oben rechts sind die **Glocke** und das **Konto-Menü** ({dein|Ihr} Bild): Profil, Hilfe, Darstellung und Abmelden.",
      ],
      aktionen: [KONTO_MENUE],
    }),
  },
  {
    id: "anmelden_konto",
    gruppe: "Die App",
    frage: "Wie melde ich mich an?",
    beispiele: [
      "wie melde ich mich an",
      "login",
      "passwort vergessen",
      "konto erstellen",
      "wie registriere ich mich",
      "brauche ich einen account",
      "einloggen geht nicht",
      "mit welchem konto",
      "ich kann mich nicht anmelden",
      "wo ist der login",
      "brauche ich ein passwort",
      "anmelden mit schulkonto",
      "mit welcher email melde ich mich an",
      "muss ich mich registrieren",
      "passwort zurücksetzen",
      "kann ich mich mit meiner privaten email anmelden",
      "mit microsoft anmelden",
      "muss man sich für nachhilfe anmelden",
      "muss ich mich registrieren um nachhilfe zu bekommen",
      "muss ich mich irgendwo anmelden",
    ],
    stichwoerter: ["anmeld", "passwort", "konto", "schulkonto"],
    antwort: (k) => ({
      text: [
        "Angemeldet wird mit dem **Schulkonto** (dasselbe wie für Teams). Ein eigenes Passwort für diese Seite gibt es nicht, eine private Adresse geht nicht.",
        "Passwort vergessen? Das setzt die Schul-IT oder das Sekretariat zurück.",
        k.echt ? "" : "In dieser Vorschau gibt es noch keine Anmeldung: Man ist als Testperson unterwegs.",
      ].filter(Boolean),
      vorschlaege: ["#abmelden", k.echt ? "#nur_chs" : "#prototyp"],
    }),
  },
  {
    id: "abmelden",
    gruppe: "Die App",
    frage: "Wie melde ich mich ab?",
    beispiele: [
      "wie melde ich mich ab",
      "abmelden",
      "ausloggen",
      "logout",
      "wo ist abmelden",
      "ich will mich ausloggen",
      "wie komme ich raus",
      "konto wechseln",
      "auf einem fremden handy abmelden",
      "gerät gehört nicht mir",
      "wie logge ich mich aus",
      "abmelden geht nicht",
      "alles auf diesem gerät löschen",
    ],
    stichwoerter: ["abmeld"],
    antwort: (k) => ({
      text: [
        "Oben rechts auf {dein|Ihr} Bild tippen → **Abmelden** (ganz unten im Konto-Menü).",
        k.echt
          ? "Auf einem geteilten Gerät immer abmelden, bevor es jemand anderer nimmt."
          : k.oeffentlich && VERWALTUNG.includes(k.ansicht)
            ? "„Abmelden“ schließt Schuladmin und Plattform-Admin auf diesem Gerät wieder, alles andere bleibt. Auf einem geteilten Gerät lässt sich dort auch alles entfernen, was die Vorschau gespeichert hat („Alles auf diesem Gerät löschen“)."
            : "In dieser Vorschau gibt es noch keine Anmeldung. Dort lässt sich stattdessen alles entfernen, was die Vorschau auf dem Gerät gespeichert hat („Alles auf diesem Gerät löschen“).",
      ],
      aktionen: [KONTO_MENUE],
    }),
  },
  {
    id: "problem_melden",
    gruppe: "Hilfe",
    frage: "Etwas funktioniert nicht",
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
      "die seite ist leer",
      "es passiert nichts wenn ich klicke",
      "die app stürzt ab",
      "alles ist verschoben",
      "da stimmt was nicht",
      "ich komme nicht weiter",
      "die seite spinnt",
      "es lädt ewig",
      "bei mir wird nichts angezeigt",
      "die seite bleibt leer",
      "ich sehe nichts",
      "es lädt nicht",
      "die seite ist weiß",
    ],
    stichwoerter: ["kaputt", "problem", "absturz", "fehlermeldung"],
    antwort: (k) =>
      mitKontakt(
        k,
        {
          stimmung: "ratlos",
          text: ["Oh, das sollte nicht sein. Das hilft meistens:"],
          schritte: [
            "Die Seite **neu laden** (am Handy ganz oben nach unten ziehen, am Computer F5).",
            "Hilft das nicht: Browser ganz schließen und neu öffnen.",
            binKontakt(k) ? "Bleibt es dabei: aufschreiben, was man gemacht hat und was passiert ist." : `Bleibt es dabei: kurz aufschreiben, **was {du gemacht hast|Sie gemacht haben}** und **was passiert ist**. Ein Screenshot hilft sehr.`,
          ],
          danach: binKontakt(k) ? [] : [`${kontaktName(k)} kümmert sich darum.`],
          vorschlaege: ["#aktualisieren"],
        },
        `Hallo ${kontakt(k).name.split(" ")[0]}, auf der Nachhilfe-Seite funktioniert etwas nicht: `
      ),
  },
  {
    id: "aktualisieren",
    gruppe: "Die App",
    frage: "Wie lade ich die App neu?",
    beispiele: [
      "wie aktualisiere ich die app",
      "neue version",
      "app neu laden",
      "update machen",
      "nach unten ziehen",
      "seite neu laden am handy",
      "ich sehe die neue version nicht",
      "wie bekomme ich das update",
      "aktualisieren",
      "muss ich die app updaten",
      "wie lade ich neu",
      "es wird noch die alte seite angezeigt",
    ],
    stichwoerter: ["aktualisier", "update", "version", "neuladen"],
    antwort: () => ({
      text: ["Die App holt sich neue Versionen von selbst, sobald sie neu geladen wird:"],
      punkte: ["**Am Handy:** ganz oben nach unten ziehen, bis der Kreis voll ist, dann loslassen. Die App sagt, ob es etwas Neues gibt.", "**Am Computer:** F5 drücken (am Mac ⌘ und R)."],
    }),
  },
  {
    id: "kontakt_person",
    gruppe: "Hilfe",
    frage: "Wen kann ich fragen?",
    beispiele: [
      "wen kann ich fragen",
      "kontakt",
      "wer ist zuständig",
      "an wen wende ich mich",
      "mit wem kann ich reden",
      "ich will mit einem menschen reden",
      "wie erreiche ich euch",
      "support",
      "wer hilft mir weiter",
      "gibt es eine ansprechperson",
      "kann ich mit jemandem sprechen",
      "an wen kann ich mich wenden",
      "wer ist der ansprechpartner",
      "ich brauche einen echten menschen",
      "wem schreibe ich bei fragen",
      "wem kann ich bei problemen schreiben",
      "an wen schreibe ich wenn etwas nicht geht",
      "wer hilft bei problemen mit der seite",
    ],
    stichwoerter: ["kontakt", "zustandig", "support", "ansprech"],
    antwort: (k) =>
      binKontakt(k)
        ? { text: ["Die Kontaktperson bist du selbst. Wer oben auf der Hilfe-Seite steht, stellst du unter **Regeln & Benachrichtigungen** → **Kontakt** ein."], links: [{ href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }] }
        : mitKontakt(k, { text: [`Bei Fragen oder Problemen: **${kontakt(k).name}** (${kontakt(k).klasse}), am einfachsten über Teams. Der Knopf unten öffnet gleich den Chat.`] }),
  },
  {
    id: "idee",
    gruppe: "Hilfe",
    frage: "Ich habe eine Idee für die App",
    beispiele: [
      "ich habe eine idee",
      "verbesserungsvorschlag",
      "ich habe einen vorschlag",
      "kann man eine funktion wünschen",
      "feedback geben",
      "mir fehlt eine funktion",
      "wunsch für die app",
      "das könnte man besser machen",
      "feature wunsch",
      "ich hätte da eine idee",
      "wo kann ich feedback geben",
      "rückmeldung zur app",
      "kritik an der app",
    ],
    stichwoerter: ["idee", "vorschlag", "feedback", "wunsch", "verbesser"],
    antwort: (k) =>
      binKontakt(k)
        ? { text: ["Ideen landen bei dir. 😉 Sammeln lassen sie sich gut im Team-Chat oder mit einer Neuigkeit an alle."], links: [{ href: "/plattform/neuigkeiten", text: "Neuigkeiten senden" }] }
        : {
            stimmung: "froh",
            text: [`Sehr gern! Ideen und Wünsche gehen direkt an ${kontakt(k).name}: am einfachsten kurz in Teams schreiben, was {dir|Ihnen} fehlt oder was besser sein könnte.`],
            teams: teamsKontakt(k, "Hallo, ich habe eine Idee für die Nachhilfe-Seite: "),
          },
  },
  {
    id: "prototyp",
    gruppe: "Die App",
    frage: "Ist das schon die echte App?",
    beispiele: [
      "ist das echt",
      "sind das echte personen",
      "prototyp",
      "testpersonen",
      "warum steht da design prototyp",
      "kann ich das schon benutzen",
      "wann geht die app online",
      "ist das schon die echte app",
      "sind die tutoren echt",
      "sind das erfundene namen",
      "ist das nur eine vorschau",
      "wann startet das richtig",
      "ab wann kann man das verwenden",
      "ist das eine testversion",
      "gibt es diese leute wirklich",
      "ist die app schon fertig",
      "ist das die fertige version",
      "ist das noch ein test",
      "ist das schon die richtige app",
    ],
    stichwoerter: ["prototyp", "vorschau", "testversion", "erfunden"],
    antwort: (k) =>
      k.echt
        ? { text: ["Ja, das ist die echte App der Schülervertretung. Angemeldet wird mit dem Schulkonto, und alle Personen hier sind echt."] }
        : mitKontakt(k, {
            text: [
              k.oeffentlich
                ? "Das hier ist eine **Vorschau**: Es gibt noch keine echten Konten, und alles bleibt nur auf diesem Gerät."
                : "Das hier ist ein **Prototyp**: Die Personen sind erfunden (außer dem Plattform-Admin), und alles bleibt nur auf diesem Gerät.",
              "Die echte Version mit Anmeldung über das Schulkonto kommt als nächster Schritt.",
            ],
            vorschlaege: ["#ansicht_als"],
          }),
  },
  {
    id: "ansicht_als",
    gruppe: "Die App",
    frage: "Wie wechsle ich die Ansicht?",
    beispiele: ["ansicht wechseln", "als schüler ansehen", "rolle wechseln", "wie sieht es für lehrer aus", "testperson wechseln", "ansicht als", "wie sehe ich die seite als sv", "andere rolle ausprobieren", "zur lehrer ansicht", "wie komme ich in die schüler ansicht", "rollen umschalten"],
    stichwoerter: ["ansicht", "testperson"],
    antwort: (k) =>
      k.echt
        ? { text: ["In der echten App sieht jede Person genau ihre eigene Rolle. Wer mehrere Rollen hat (zum Beispiel Schülerin und SV-Mitglied), findet beide Bereiche im Menü."] }
        : {
            text: [`Oben rechts mit **„Ansicht als …“** {wechselst du|wechseln Sie} die Rolle (${k.oeffentlich ? "Schüler, SV, Lehrperson" : "Schüler, Tutor, SV, Lehrperson, Schuladmin, Plattform"}). Jede Rolle hat eine Testperson.`],
            aktionen: [{ art: "zeigen", ziel: ['[aria-label^="Ansicht als"]', '[aria-label="Konto-Menü öffnen"]'], text: "{Zeig|Zeigen Sie} mir, wo" }],
          },
  },
  {
    id: "nachrichten_app",
    gruppe: "Die App",
    frage: "Gibt es einen Chat in der App?",
    beispiele: ["gibt es einen chat", "kann ich in der app schreiben", "nachrichten", "chat in der app", "wo sind meine nachrichten", "kann man hier chatten", "wo schreibe ich nachrichten", "gibt es eine chatfunktion", "direktnachricht", "wo ist der chat", "privat schreiben"],
    stichwoerter: ["chat", "nachricht"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? {
            text: ["Geschrieben wird standardmäßig **über Teams**. Den Team-Chat (für SV und wen du willst) schaltest du unter **Nachrichten** ein, den Chat für Schülerinnen und Schüler unter **Menüs & Tabs**."],
            links: [
              { href: "/plattform/nachrichten", text: "Team-Chat" },
              { href: "/plattform/tabs", text: "Menüs & Tabs" },
            ],
          }
        : chatAn(k)
          ? { text: ["Unter **Nachrichten** {findest du deine|finden Sie Ihre} Unterhaltungen."], links: [{ href: k.ansicht === "lehrperson" ? "/lehrer/nachrichten" : k.ansicht === "schuladmin" ? "/admin/nachrichten" : "/nachrichten", text: "Zu den Nachrichten" }] }
          : { text: ["Geschrieben wird **über Teams**, nicht in dieser App. Auf jeder Tutor-Karte öffnet „In Teams schreiben“ gleich den richtigen Chat."], links: tutorenLink(k), vorschlaege: ["#kontakt_tutor"] },
  },
  {
    id: "kalender",
    gruppe: "Die App",
    frage: "Gibt es einen Kalender?",
    beispiele: ["kalender", "wo sehe ich meine termine", "meine termine", "terminübersicht", "wann ist meine nächste stunde", "gibt es einen kalender", "wo steht wann ich nachhilfe habe", "übersicht meiner stunden", "termine eintragen", "stundenplan für nachhilfe"],
    stichwoerter: ["kalend"],
    antwort: (k) =>
      k.tab("/kalender")
        ? { text: ["Unter **Kalender** stehen alle eigenen Termine einer Woche."], links: [{ href: "/kalender", text: "Zum Kalender" }] }
        : {
            text: [
              "Termine macht man sich hier über Teams aus, deshalb gibt es keinen Kalender in der App. Tipp: den Termin gleich in den **Teams- oder Handy-Kalender** eintragen.",
              k.ansicht === "plattform" ? "Einblenden kannst du den Kalender unter **Menüs & Tabs**." : "",
            ].filter(Boolean),
            links: k.ansicht === "plattform" ? [{ href: "/plattform/tabs", text: "Menüs & Tabs" }] : [],
          },
  },
  {
    id: "foerderkurse",
    gruppe: "Die App",
    frage: "Gibt es Förderkurse?",
    beispiele: ["förderkurse", "kurse", "gibt es förderkurse", "lehrer nachhilfe", "kurs anmelden", "kursangebote", "nachhilfe von lehrern", "gibt es kurse von lehrern", "förderunterricht", "wo melde ich mich für einen kurs an", "förderkurs erstellen", "eigenen kurs anbieten"],
    stichwoerter: ["forderkurs", "kurs", "forderunterricht"],
    antwort: (k) =>
      k.ansicht === "lehrperson"
        ? k.tab("/lehrer/kurse")
          ? {
              text: ["Unter **Meine Förderkurse** betreuen Sie Ihre Kurse, unter **Förderkurs erstellen** legen Sie einen neuen an."],
              links: [
                { href: "/lehrer/kurse", text: "Meine Förderkurse" },
                { href: "/lehrer/kurs-erstellen", text: "Förderkurs erstellen" },
              ],
            }
          : { text: ["Förderkurse sind an dieser Schule in der App gerade ausgeschaltet. Hier geht es nur um Nachhilfe von Schülerinnen und Schülern."] }
        : k.tab("/kurse")
          ? { text: ["Unter **Kursangebote** stehen die Förderkurse der Lehrpersonen, dort meldet man sich auch an."], links: [{ href: "/kurse", text: "Zu den Kursangeboten" }] }
          : { text: ["Förderkurse der Lehrpersonen laufen nicht über diese Seite. Dazu weiß {deine|die} Lehrperson oder das Sekretariat mehr.", "Hier findet man Nachhilfe von Schülerinnen und Schülern."], links: tutorenLink(k) },
  },
  {
    id: "offline",
    gruppe: "Die App",
    frage: "Geht die App ohne Internet?",
    beispiele: ["geht das ohne internet", "offline nutzen", "funktioniert die app offline", "kein internet", "brauche ich wlan", "braucht das viel datenvolumen", "schlechter empfang in der schule", "geht es ohne wlan", "verbraucht die app daten", "ohne netz"],
    stichwoerter: ["offline", "internet", "datenvolumen"],
    antwort: () => ({
      text: [
        "Zum Öffnen braucht die Seite **Internet**, aber nur wenig: Sie lädt keine Videos und nichts von fremden Servern. Teams braucht ebenfalls Internet.",
        "Ich selbst, der Hilfe-Bot, rechne im Browser: Ist die Seite einmal offen, antworte ich auch bei schlechtem Empfang.",
      ],
    }),
  },
  {
    id: "geraete",
    gruppe: "Die App",
    frage: "Auf welchen Geräten läuft die App?",
    beispiele: [
      "geht das am handy",
      "welcher browser",
      "funktioniert das am ipad",
      "geht das am pc",
      "läuft das auf android",
      "welche geräte",
      "kann ich das am laptop benutzen",
      "geht das mit safari",
      "brauche ich chrome",
      "funktioniert es auf dem tablet",
      "geht es auch am computer",
      "muss ich was installieren",
      "kann ich das am handy nutzen",
      "funktioniert die seite am handy",
      "kann ich die seite am handy verwenden",
    ],
    stichwoerter: ["browser", "gerat", "tablet", "ipad", "safari", "chrome", "firefox"],
    antwort: () => ({
      text: ["Die Seite läuft in jedem aktuellen Browser: am **Handy**, **Tablet** und **Computer** (Safari, Chrome, Firefox, Edge). Installieren muss man nichts."],
      vorschlaege: ["#app_installieren"],
    }),
  },
  {
    id: "sprache_app",
    gruppe: "Die App",
    frage: "Gibt es die App auf Englisch?",
    beispiele: ["gibt es die app auf englisch", "sprache ändern", "english version", "andere sprache", "kann man die sprache umstellen", "app in english", "do you speak english", "sprache der app", "ist die seite auch auf englisch", "ich verstehe kein deutsch", "sprache einstellen"],
    stichwoerter: ["sprache"],
    antwort: () => ({
      text: ["Die App gibt es derzeit nur auf **Deutsch**. Englisch ist geplant: Im Konto-Menü steht es bei „Sprache“ schon mit dem Hinweis „folgt“.", "Mit mir {kannst du|können Sie} trotzdem locker schreiben: Ich verstehe auch Mundart und ein bisschen Englisch."],
      vorschlaege: ["#sprachen"],
    }),
  },
  {
    id: "regeln",
    gruppe: "Die App",
    frage: "Welche Regeln gelten bei der Nachhilfe?",
    beispiele: [
      "welche regeln gibt es",
      "regeln",
      "so läufts",
      "was ist erlaubt",
      "was darf man nicht",
      "gibt es regeln für die nachhilfe",
      "verhaltensregeln",
      "wo stehen die regeln",
      "was passiert wenn sich jemand nicht benimmt",
      "spielregeln",
      "woran muss ich mich halten",
      "nutzungsbedingungen",
    ],
    stichwoerter: ["regel", "erlaubt", "nutzungsbeding"],
    antwort: (k) =>
      k.d.plattform.regelnSeite.an && k.tab("/regeln")
        ? { text: ["Die Regeln der Nachhilfe stehen auf der Seite **„So läuft’s“**."], links: [{ href: "/regeln", text: "So läuft’s" }] }
        : {
            text: ["Kurz gesagt:"],
            punkte: [
              "Nachhilfe ist **freiwillig und kostenlos**.",
              "**Zuverlässig sein:** Termine einhalten und früh absagen, wenn etwas dazwischenkommt.",
              "**Respektvoll bleiben**, auch im Chat. Wer sich nicht daran hält, kann pausiert werden.",
              "Erklären statt vorsagen: Hausübungen macht jede und jeder selbst.",
            ],
            vorschlaege: ["#problem_mit_person", k.ansicht === "plattform" ? "#regeln_seite" : "#absagen"],
          },
  },
  {
    id: "nur_chs",
    gruppe: "Die App",
    frage: "Gibt es das auch an anderen Schulen?",
    beispiele: [
      "gibt es das auch an anderen schulen",
      "ich bin nicht von der chs",
      "kann ich von einer anderen schule mitmachen",
      "nur für die chs",
      "andere schule",
      "mein freund geht in eine andere schule",
      "geht das auch für die hak",
      "kann jeder mitmachen",
      "ist das nur für unsere schule",
      "dürfen auch leute von außen",
      "für welche schule ist das",
    ],
    stichwoerter: ["schule", "chs", "andere schule"],
    antwort: (k) => ({
      text: [`Die Seite ist für die **CHS Villach** gemacht: Anmelden kann man sich nur mit einem Schulkonto der CHS (${k.d.plattform.schulDomain ? `Adresse mit ${k.d.plattform.schulDomain.startsWith("@") ? "" : "@"}${k.d.plattform.schulDomain}` : "der Schul-Adresse"}).`, "Tutorinnen und Tutoren stehen nur in der Übersicht der eigenen Schule."],
    }),
  },
  {
    id: "rechtsklick",
    gruppe: "Die App",
    frage: "Was kann das Rechtsklick-Menü?",
    beispiele: ["rechtsklick", "rechtsklick menü", "wo ist das normale menü vom browser", "rechte maustaste", "kontextmenü", "wie komme ich zum browser menü", "untersuchen geht nicht mehr", "warum sieht das rechtsklick menü anders aus"],
    stichwoerter: ["rechtsklick", "maustaste", "kontextmenu"],
    antwort: () => ({
      text: [
        "Ein **Rechtsklick** öffnet ein eigenes Menü der App: Zurück, Neu laden, Drucken, Kopieren, schnell zu einer Seite gehen, Hell oder Dunkel.",
        "Das gewohnte Menü des Browsers kommt mit **Umschalt + Rechtsklick**. Am Handy bleibt langes Drücken, wie das Handy es macht.",
      ],
    }),
  },
  {
    id: "barrierefrei",
    gruppe: "Die App",
    frage: "Ist die App barrierefrei?",
    beispiele: ["ist die app barrierefrei", "screenreader", "mit tastatur bedienen", "barrierefreiheit", "vorlesen lassen", "kontrast", "für sehbehinderte", "tastatur navigation", "ohne maus bedienen", "voiceover"],
    stichwoerter: ["barrierefrei", "screenreader", "tastatur", "kontrast", "vorlesen"],
    antwort: () => ({
      text: ["Darauf wurde geachtet:"],
      punkte: [
        "Alles lässt sich mit der **Tastatur** bedienen (Tabulator, Eingabe, Escape), mit dem Sprung „Zum Inhalt“ am Anfang jeder Seite.",
        "Knöpfe und Bilder haben Namen für **Screenreader**.",
        "Farben werden auf **Kontrast** geprüft, in Hell und Dunkel.",
        "Die Einstellung **„Weniger Bewegung“** des Geräts wird beachtet.",
      ],
      danach: ["Wo etwas nicht passt, bitte melden: Das wird behoben."],
      vorschlaege: ["#bewegung", "#schrift"],
    }),
  },
  {
    id: "tutor_anzahl",
    gruppe: "Nachhilfe finden",
    frage: "Wie viele Tutoren gibt es?",
    beispiele: ["wie viele tutoren gibt es", "wie viele helfen mit", "wie viele nachhilfelehrer", "anzahl tutoren", "sind viele dabei", "wie viele machen mit", "wie viele leute geben nachhilfe", "wie groß ist das angebot", "wie viele tutoren habt ihr"],
    stichwoerter: ["anzahl"],
    antwort: (k) => {
      const alle = tutorenListe(k.d)
      const faecher = new Set(alle.flatMap((t) => t.profil.faecher))
      return {
        text: [alle.length ? `Gerade ${alle.length === 1 ? "steht **eine** Person" : `stehen **${alle.length}** Tutorinnen und Tutoren`} in der Übersicht, für ${faecher.size === 1 ? "ein Fach" : `${faecher.size} Fächer`}.` : "Gerade steht noch niemand in der Übersicht. Das ändert sich, sobald die ersten Anmeldungen freigegeben sind."],
        links: tutorenLink(k, undefined, "Alle ansehen"),
        vorschlaege: istSchueler(k) ? ["#faecher_liste", alle.length ? "#tutor_finden" : "#tutor_werden"] : ["#faecher_liste"],
      }
    },
  },
  {
    id: "schuladmin_einstellen",
    gruppe: "Verwaltung",
    frage: "Was kann ich als Schuladmin einstellen?",
    fuer: VERWALTUNG,
    beispiele: [
      "was kann ich einstellen",
      "einstellungen der schule",
      "was kann der schuladmin",
      "wo stelle ich die schule ein",
      "module ausschalten",
      "klassen anlegen",
      "was mache ich als schuladmin",
      "aufgaben schuladmin",
      "verwaltung der schule",
      "regeln für buchungen einstellen",
      "fotos erlauben",
      "profilfotos verbieten",
      "wie füge ich ein fach hinzu",
      "neues fach anlegen",
      "fach hinzufügen",
      "klasse hinzufügen",
      "fächer der schule bearbeiten",
      "wo stelle ich die löschfrist ein",
      "löschfrist für nachrichten",
      "profilfotos erlauben",
      "online status erlauben",
      "module einschalten",
    ],
    stichwoerter: ["einstell", "schuladmin", "modul"],
    antwort: (k) =>
      k.ansicht === "schuladmin"
        ? {
            text: ["Unter **Einstellungen** legst du fest, wie die App an eurer Schule läuft:"],
            punkte: [
              "**Fächer** und **Klassen**",
              "**Regeln** für Buchungen (Fristen, offene Anfragen)",
              "**Module:** Förderkurse, Online-Nachhilfe, Zertifikat, Chat",
              "**Datenschutz:** Löschfrist für Nachrichten, Online-Status, Profilfotos, Kontakt",
              "**Erscheinungsbild:** Farben, Schrift, Dekoration",
            ],
            links: [
              { href: "/admin/einstellungen", text: "Zu den Einstellungen" },
              { href: "/admin/nutzer", text: "Nutzer" },
            ],
            vorschlaege: ["#nutzer_verwalten", "#datenanfragen", "#erscheinungsbild"],
          }
        : {
            text: [
              "Schuladmins sind erwachsene Mitarbeiterinnen und Mitarbeiter der Schule. Sie stellen Fächer, Klassen, Module, Datenschutz und das Erscheinungsbild ein und beantworten Datenanfragen.",
              k.d.plattform.verwaltung.schuladmin ? "An dieser Schule ist die Rolle vergeben." : k.ansicht === "plattform" ? "Zum Start gibt es keine Schuladmins: Ihre Aufgaben übernimmst du als Plattform-Admin." : "Zum Start gibt es keine Schuladmins: Ihre Aufgaben übernimmt der Plattform-Admin.",
            ],
            links: [{ href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }],
            vorschlaege: ["#plattform_rollen"],
          },
  },
]
