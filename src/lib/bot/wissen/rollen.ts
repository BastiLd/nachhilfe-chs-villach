// Hilfe-Bot, Wissen: Schülervertretung, Lehrpersonen, Verwaltung und Plattform-Admin.

import { adminOffen, tutorenListe } from "@/lib/abfragen"
import { beantwortetDatenanfragen, binKontakt, freigabenSeite, kontakt, mitKontakt, nachKlassenvorstand, PRUEFEND, prueft, siezt, tutorenLink, VERWALTUNG, werGibtFrei, zahlText } from "@/lib/bot/helfer"
import type { Absicht, BotKontext } from "@/lib/bot/typen"
import { blaetterFuerLehrperson, blattStand, empfaengerName } from "@/lib/tutor-anmeldung"

/** Wie viele Anmeldungen gerade auf eine Entscheidung warten */
function wartend(k: BotKontext) {
  const n = adminOffen(k.d).bewerbungen
  return n ? `Gerade ${n === 1 ? "wartet **eine Anmeldung**" : `warten **${n} Anmeldungen**`} auf eine Entscheidung.` : "Gerade wartet keine Anmeldung."
}

/** Wer bei einer Stufe Bescheid bekommt, als Text */
const empfaenger = (liste: (keyof typeof empfaengerName)[], k: BotKontext) =>
  liste.length ? liste.map((e) => (e === "plattform" ? (binKontakt(k) ? "du selbst" : "der Plattform-Admin") : e === "sv" ? "die Schülervertretung" : "die Schuladmins")).join(", ") : "niemand"

const REGELN = { href: "/plattform/regeln", text: "Regeln & Benachrichtigungen" }

export const ROLLEN: Absicht[] = [
  // ======================= Schülervertretung und Freigaben =======================
  {
    id: "sv_was",
    gruppe: "Hilfe",
    frage: "Was ist die Schülervertretung?",
    beispiele: ["was ist die sv", "wer ist in der sv", "schülervertretung", "was macht die sv", "wer sind die schulsprecher", "wofür ist die schülervertretung zuständig", "wer ist schulsprecher", "was bedeutet sv", "wie erreiche ich die sv", "wer gehört zur schülervertretung"],
    stichwoerter: ["sv"],
    antwort: (k) => ({
      text: [
        `Die **Schülervertretung (SV)** vertritt alle Schülerinnen und Schüler der CHS. Bei der Nachhilfe ${k.d.plattform.freigabeDurch.sv ? "prüft sie die Tutor-Anmeldungen und gibt sie frei" : "steht sie hinter dem Projekt"}.`,
        k.ansicht === "sv" ? "Du bist selbst Mitglied: Deine Aufgaben stehen unter **Freigaben**." : "",
      ].filter(Boolean),
      links: [...(k.ansicht === "sv" ? [{ href: "/sv", text: "Zu den Freigaben" }] : []), { href: "https://www.chs-villach.at/chs-team/schuelervertretung/", text: "Die SV auf der Seite der CHS" }],
      vorschlaege: k.ansicht === "sv" ? ["#sv_freigeben"] : ["#sv_werden", "#wer_gemacht"],
    }),
  },
  {
    id: "sv_werden",
    gruppe: "Hilfe",
    frage: "Wie komme ich in die Schülervertretung?",
    beispiele: ["wie komme ich in die sv", "kann ich bei der sv mitmachen", "ich will in die schülervertretung", "wie wird man sv mitglied", "wie werde ich schulsprecher", "sv mitglied werden", "kann ich bei den freigaben helfen", "wer wählt die sv"],
    stichwoerter: ["sv", "mitglied", "wahl"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: ["Die Rolle „SV“ vergibst du unter **Personen & Rollen**: bei der Person auf „…“ und die Rolle einschalten."], links: [{ href: "/plattform/personen", text: "Personen & Rollen" }] }
        : mitKontakt(k, {
            text: [
              "Die Schülervertretung wird an der Schule **gewählt** (Schulsprecherin oder Schulsprecher und ihr Team). In der App vergibt der Plattform-Admin die Rolle „SV“.",
              `Wer mithelfen möchte, fragt am besten direkt bei der SV oder bei ${kontakt(k).name} nach.`,
            ],
          }),
  },
  {
    id: "wer_verwaltet",
    gruppe: "Hilfe",
    frage: "Wer verwaltet die Seite?",
    beispiele: [
      "wer verwaltet die seite",
      "wer ist admin",
      "wer ist der admin",
      "wie werde ich admin",
      "kann ich admin werden",
      "wie komme ich in den admin bereich",
      "wo ist der admin bereich",
      "was ist der plattform admin",
      "wer ist der plattform admin",
      "welche rollen gibt es",
      "wer hat hier das sagen",
      "wer darf hier was",
      "gibt es einen admin",
      "wer hat admin rechte",
    ],
    stichwoerter: ["verwalt", "rollen"],
    antwort: (k) => {
      const schuladmins = k.d.plattform.verwaltung.schuladmin
      const rollen = [
        `**Schülervertretung (SV):** ${k.d.plattform.freigabeDurch.sv ? "prüft neue Tutor-Anmeldungen und gibt sie frei" : "steht hinter dem Projekt"}`,
        `**Lehrpersonen:** ${nachKlassenvorstand(k) ? "Der Klassenvorstand unterschreibt" : "Die Lehrperson im Fach unterschreibt"} das Blatt zur Anmeldung`,
        `**Schuladmins:** Mitarbeiterinnen und Mitarbeiter der Schule für Fächer, Klassen und Datenschutz${schuladmins ? "" : " (zum Start noch nicht vergeben)"}`,
        "**Plattform-Admin:** kümmert sich um Technik und Menüs und vergibt die Rollen",
      ]
      if (k.ansicht === "plattform")
        return {
          text: ["Du selbst: Als **Plattform-Admin** stellst du Menüs, Regeln und Benachrichtigungen ein und vergibst die Rollen. Daneben gibt es:"],
          punkte: rollen.slice(0, 3),
          links: [{ href: "/plattform/personen", text: "Personen & Rollen" }],
          vorschlaege: ["#plattform_rollen", "#plattform_tabs"],
        }
      if (k.ansicht === "schuladmin")
        return {
          text: ["Du gehörst selbst dazu: Als **Schuladmin** stellst du ein, wie die App an eurer Schule läuft. Insgesamt kümmern sich vier Rollen um die Seite:"],
          punkte: rollen,
          links: [{ href: "/admin/einstellungen", text: "Zu den Einstellungen" }],
          vorschlaege: ["#schuladmin_einstellen", "#nutzer_verwalten"],
        }
      return mitKontakt(k, {
        text: ["Um die Seite kümmern sich mehrere Rollen:"],
        punkte: rollen,
        danach: [
          siezt(k)
            ? "Die Rollen vergibt der Plattform-Admin, selbst einschalten kann man sie nicht."
            : k.ansicht === "sv"
              ? "Du gehörst als SV-Mitglied dazu. Die Rollen vergibt der Plattform-Admin, selbst einschalten kann man sie nicht."
              : `**Admin werden** kann man nicht selbst: Die Rollen vergibt der Plattform-Admin. Wer mithelfen möchte, ${k.istTutor ? "macht" : "wird Tutorin oder Tutor oder macht"} bei der Schülervertretung mit.`,
          k.echt ? "" : "In dieser Vorschau {kannst du|können Sie} oben rechts mit **„Ansicht als …“** ansehen, wie die App für andere Rollen aussieht.",
        ].filter(Boolean),
        vorschlaege: [...(k.echt ? [] : ["#ansicht_als"]), ...(siezt(k) || k.ansicht === "sv" ? [] : ["#sv_werden", ...(k.istTutor ? [] : ["#tutor_werden"])]), "#wer_gemacht"],
      })
    },
  },
  {
    id: "sv_freigeben",
    gruppe: "Freigaben",
    frage: "Wie gebe ich eine Anmeldung frei?",
    fuer: PRUEFEND,
    beispiele: [
      "wie gebe ich frei",
      "anmeldung prüfen",
      "was muss ich als sv machen",
      "freigabe",
      "tutor annehmen",
      "wie lehne ich ab",
      "rückfrage stellen",
      "blatt prüfen",
      "wie gebe ich eine anmeldung frei",
      "worauf muss ich beim prüfen achten",
      "wo sind die anmeldungen",
      "wie stelle ich eine rückfrage",
      "anmeldung ablehnen",
      "was prüfe ich am blatt",
      "meine aufgaben als sv mitglied",
      "wie viele anmeldungen sind offen",
      "die unterschrift fehlt auf dem blatt",
      "was tun wenn die unterschrift fehlt",
      "blatt ohne unterschrift",
      "das foto vom blatt ist unscharf",
      "wo sehe ich neue anmeldungen",
      "neue anmeldungen ansehen",
      "wo finde ich die bewerbungen",
      "woran erkenne ich ob ein blatt passt",
      "wann ist ein blatt in ordnung",
      "wie prüfe ich ein blatt",
    ],
    stichwoerter: ["freigab", "pruf", "annehm", "ablehn"],
    antwort: (k) =>
      prueft(k)
        ? {
            text: ["Unter **Freigaben** stehen alle Anmeldungen, bei denen die unterschriebenen Blätter gesendet sind.", wartend(k)],
            schritte: [
              "Blatt antippen und prüfen: richtiger Name, Fach angekreuzt, Unterschrift da und lesbar.",
              "Passt alles: **Freigeben**. Die Person steht dann in der Übersicht und bekommt Bescheid.",
              "Unklar: **Rückfrage** stellen (zum Beispiel „Foto unscharf“). Die Person antwortet bei ihrer Anmeldung.",
              "Passt es nicht: **Ablehnen** mit einem der freundlichen Sätze als Begründung. Neu anmelden geht jederzeit.",
            ],
            links: [{ href: freigabenSeite(k), text: "Zu den Freigaben" }],
            vorschlaege: ["#sv_pausieren", "#sv_benachrichtigung"],
          }
        : { text: [`Anmeldungen prüft und entscheidet ${werGibtFrei(k)}. Dort wird das Blatt angesehen und dann freigegeben, nachgefragt oder mit Begründung abgelehnt.`], vorschlaege: ["#wer_gibt_frei", "#status_anmeldung"] },
  },
  {
    id: "sv_pausieren",
    gruppe: "Freigaben",
    frage: "Wie pausiere ich eine Tutorin oder einen Tutor?",
    fuer: PRUEFEND,
    beispiele: [
      "tutor pausieren",
      "wie pausiere ich jemanden",
      "wie pausier ich einen tutor",
      "begründung pausieren",
      "tutor vorübergehend rausnehmen",
      "pause beenden",
      "jemanden aus der liste nehmen",
      "tutor sperren wegen streit",
      "wie nehme ich einen tutor raus",
      "tutor wieder freischalten",
      "pause von jemandem aufheben",
      "tutoren verwalten",
      "tutor entfernen",
    ],
    stichwoerter: ["paus", "sperr", "rausnehm", "entfern"],
    antwort: (k) =>
      prueft(k)
        ? {
            text: [
              "Unter **Freigaben** bei den Tutorinnen und Tutoren auf **Pausieren**. Eine **Begründung ist Pflicht**: Die Person liest sie, und sie steht im Protokoll. Selbst beenden kann sie diese Pause nicht.",
              "**„Pause beenden“** macht die Person wieder sichtbar.",
            ],
            links: [{ href: k.ansicht === "sv" && k.tab("/sv/tutoren") ? "/sv/tutoren" : freigabenSeite(k), text: k.ansicht === "sv" && k.tab("/sv/tutoren") ? "Tutoren verwalten" : "Zu den Freigaben" }],
            vorschlaege: ["#sv_freigeben"],
          }
        : { text: [`Pausieren darf nur, wer Anmeldungen freigibt: ${werGibtFrei(k)}. Gibt es ein Problem mit einer Person, bitte dort melden.`], vorschlaege: ["#problem_mit_person"] },
  },
  {
    id: "sv_benachrichtigung",
    gruppe: "Freigaben",
    frage: "Wer bekommt welche Benachrichtigung?",
    fuer: PRUEFEND,
    beispiele: [
      "wer bekommt welche benachrichtigung",
      "wann werde ich über neue anmeldungen informiert",
      "wer bekommt bescheid bei einer anmeldung",
      "wie erfahre ich von neuen anmeldungen",
      "benachrichtigung bei neuer bewerbung",
      "wer wird verständigt",
      "wer bekommt wann bescheid",
      "benachrichtigungen für die sv einstellen",
      "stufe blatt erstellt",
    ],
    stichwoerter: ["bescheid", "verstandigt", "benachrichtig"],
    antwort: (k) => ({
      text: ["Bei Tutor-Anmeldungen gibt es zwei Stufen, jeweils mit einem Hinweis bei der **Glocke** und einem roten Zähler im Menü:"],
      punkte: [`**Blatt erstellt:** Bescheid bekommt ${empfaenger(k.d.plattform.melden.blatt, k)}.`, `**Unterschrieben gesendet:** Bescheid bekommt ${empfaenger(k.d.plattform.melden.eingereicht, k)}.`],
      danach: [k.ansicht === "plattform" ? "Einstellen lässt sich das unter **Regeln & Benachrichtigungen** → „Wer bekommt wann Bescheid?“." : "Wer Bescheid bekommt, legt der Plattform-Admin fest."],
      links: k.ansicht === "plattform" ? [REGELN] : [{ href: freigabenSeite(k), text: "Zu den Freigaben" }],
    }),
  },
  {
    id: "datenanfragen",
    gruppe: "Verwaltung",
    frage: "Wie beantworte ich eine Datenanfrage?",
    fuer: PRUEFEND,
    beispiele: [
      "datenanfrage beantworten",
      "jemand will seine daten gelöscht haben",
      "löschung bearbeiten",
      "auskunft erteilen",
      "wo sind die datenanfragen",
      "dsgvo anfrage bearbeiten",
      "wie lange habe ich zeit für eine datenanfrage",
      "berichtigung bearbeiten",
      "frist für datenanfragen",
      "eine person möchte auskunft",
      "eine schülerin möchte auskunft über ihre daten",
      "ein schüler will seine daten löschen lassen",
      "jemand verlangt auskunft",
      "eine person will dass ihre daten gelöscht werden",
    ],
    stichwoerter: ["datenanfrag", "frist"],
    antwort: (k) => {
      const seite = k.ansicht === "plattform" ? "/plattform/datenanfragen" : k.ansicht === "schuladmin" ? "/admin/datenanfragen" : "/sv/datenanfragen"
      const n = adminOffen(k.d).datenAnfragen
      return beantwortetDatenanfragen(k)
        ? {
            text: [
              "Unter **Datenanfragen** stehen Auskunft, Berichtigung, Einschränkung, Widerspruch und Löschung. Jede Anfrage braucht **innerhalb eines Monats** eine Antwort; die Liste zeigt, wie viele Tage bleiben.",
              n ? `Gerade ${n === 1 ? "ist **eine Anfrage** offen" : `sind **${n} Anfragen** offen`}.` : "Gerade ist keine Anfrage offen.",
            ],
            links: [{ href: seite, text: "Zu den Datenanfragen" }],
          }
        : { text: ["Datenanfragen (Auskunft, Berichtigung, Löschung) beantwortet die Verwaltung der Schule oder der Plattform-Admin, innerhalb eines Monats."], vorschlaege: ["#daten_loeschen"] }
    },
  },
  {
    id: "nutzer_verwalten",
    gruppe: "Verwaltung",
    frage: "Wie verwalte ich die Nutzer der Schule?",
    fuer: ["schuladmin"],
    beispiele: [
      "nutzer einladen",
      "konto deaktivieren",
      "nutzer verwalten",
      "wo sehe ich alle konten",
      "jemanden einladen",
      "profilfoto entfernen lassen",
      "unpassendes foto löschen",
      "nutzer suchen",
      "lehrperson hinzufügen als schuladmin",
      "tutor rolle entziehen",
      "wie deaktiviere ich ein konto",
      "konto sperren",
      "jemanden sperren",
      "ein konto wieder aktivieren",
    ],
    stichwoerter: ["nutzer", "einlad", "deaktivier"],
    antwort: (k) =>
      k.ansicht === "schuladmin"
        ? { text: ["Unter **Nutzer** stehen alle Konten der Schule: suchen, einladen, Rollen und Status ändern, die Tutor-Rolle entziehen und ein unpassendes Profilfoto entfernen."], links: [{ href: "/admin/nutzer", text: "Zu den Nutzern" }], vorschlaege: ["#datenanfragen"] }
        : k.ansicht === "plattform"
          ? { text: ["Konten und Rollen verwaltest du unter **Personen & Rollen**."], links: [{ href: "/plattform/personen", text: "Personen & Rollen" }], vorschlaege: ["#plattform_rollen"] }
          : { text: ["Konten verwaltet die Verwaltung der Schule oder der Plattform-Admin."], vorschlaege: ["#kontakt_person"] },
  },

  // ======================= Lehrpersonen =======================
  {
    id: "lehrer_aufgabe",
    gruppe: "Lehrpersonen",
    frage: "Was muss ich als Lehrperson tun?",
    fuer: ["lehrperson"],
    beispiele: [
      "was muss ich als lehrer tun",
      "was ist meine aufgabe",
      "schüler will unterschrift",
      "soll ich das unterschreiben",
      "was unterschreibe ich da",
      "was bedeutet meine unterschrift",
      "bin ich verantwortlich",
      "was muss ich als lehrperson tun",
      "wofür hafte ich mit der unterschrift",
      "muss ich die nachhilfe beaufsichtigen",
      "was erwartet man von mir",
      "habe ich als lehrer mehr arbeit",
      "muss ich etwas kontrollieren",
      "was ist meine rolle als lehrperson",
      "hafte ich dafür",
      "hafte ich für die nachhilfe",
      "trage ich die verantwortung",
      "bin ich haftbar",
      "was genau bestätige ich mit meiner unterschrift",
      "was bestätige ich da",
      "wofür steht meine unterschrift",
    ],
    stichwoerter: ["lehrperson", "aufgab", "verantwort", "haft"],
    antwort: (k) => {
      const offen = k.ansicht === "lehrperson" ? blaetterFuerLehrperson(k.d, k.ich).filter((x) => blattStand(x.blatt) === "offen" && x.bewerbung.status !== "freigegeben").length : 0
      return siezt(k)
        ? {
            text: [
              "Nur eines: Nennt Sie jemand auf dem **Bestätigungsblatt**, kreuzen Sie die passenden Fächer an und **unterschreiben**, sofern die Leistungen reichen.",
              "Damit bestätigen Sie nur, dass die Person fachlich gut genug ist. Für die Nachhilfe selbst sind Sie nicht verantwortlich: Die organisieren die Schülerinnen und Schüler selbst.",
              offen ? `Gerade ${offen === 1 ? "wartet **ein Blatt**" : `warten **${offen} Blätter**`} auf Ihre Unterschrift.` : "Auf Ihrer Startseite sehen Sie, wer Sie auf einem Blatt genannt hat.",
            ],
            links: [{ href: "/lehrer", text: "Zu meiner Startseite" }],
            vorschlaege: ["#lehrer_unterschreiben", "#lehrer_ablehnen", "#werbung_machen"],
          }
        : {
            text: [
              `Lehrpersonen haben nur eine Aufgabe: Wer Tutorin oder Tutor werden will, braucht die Unterschrift ${nachKlassenvorstand(k) ? "des Klassenvorstands" : "der Lehrperson im Fach"}. Sie bestätigt damit, dass das Fach gut genug sitzt.`,
              "Für die Nachhilfe selbst sind Lehrpersonen nicht verantwortlich, und sie sehen nicht, wer Nachhilfe nimmt.",
            ],
            vorschlaege: ["#blatt_was", "#lehrer_sieht_nachhilfe"],
          }
    },
  },
  {
    id: "lehrer_unterschreiben",
    gruppe: "Lehrpersonen",
    frage: "Wie unterschreibe ich ein Blatt?",
    fuer: ["lehrperson"],
    beispiele: [
      "wie unterschreibe ich in der app",
      "wo finde ich die blätter",
      "wie unterschreibe ich ein blatt",
      "wo unterschreibe ich",
      "ansehen und unterschreiben",
      "ich finde das blatt meiner schülerin nicht",
      "kann ich auch auf papier unterschreiben",
      "wie bestätige ich einen schüler",
      "wer hat mich genannt",
      "welche schüler brauchen meine unterschrift",
      "unterschrift mit dem finger",
      "wo sehe ich offene blätter",
    ],
    stichwoerter: ["unterschrift", "blatt", "genannt"],
    antwort: (k) => {
      const inApp = k.d.plattform.unterschrift.inApp
      return siezt(k)
        ? {
            text: [
              "Auf Ihrer **Startseite** steht, wer Sie auf einem Blatt genannt hat. Offene Blätter stehen oben.",
              inApp
                ? "Mit **„Ansehen und unterschreiben“** öffnen Sie das Blatt, kreuzen die Fächer an und unterschreiben mit dem Finger oder der Maus."
                : "Die Schülerin oder der Schüler bringt Ihnen das ausgedruckte Blatt. Sie kreuzen die Fächer an und unterschreiben.",
              inApp ? "Auf Papier geht es weiterhin: Dann lädt die Schülerin oder der Schüler ein Foto des unterschriebenen Blatts hoch. Das gilt ohne weiteren Schritt als bestätigt." : "Das Foto davon wird in der App hochgeladen. Auf Ihrer Startseite sehen Sie es danach als bestätigt.",
            ],
            links: [{ href: "/lehrer", text: "Zu meiner Startseite" }],
            vorschlaege: ["#lehrer_ablehnen", "#lehrer_aufgabe"],
          }
        : { text: [inApp ? "Lehrpersonen mit einem Konto sehen das Blatt auf ihrer Startseite und unterschreiben dort („Ansehen und unterschreiben“). Auf Papier geht es auch." : "Lehrpersonen unterschreiben das ausgedruckte Blatt. Ein Foto davon wird dann hochgeladen."], vorschlaege: ["#unterschrift_app", "#lehrperson_unterschrift"] }
    },
  },
  {
    id: "lehrer_ablehnen",
    gruppe: "Lehrpersonen",
    frage: "Was, wenn ich nicht unterschreiben möchte?",
    fuer: ["lehrperson"],
    beispiele: [
      "ich möchte nicht unterschreiben",
      "schüler ist nicht gut genug",
      "kann ich die unterschrift verweigern",
      "nicht unterschreiben",
      "wie lehne ich ein blatt ab",
      "die leistungen reichen nicht",
      "ich habe aus versehen abgelehnt",
      "unterschrift zurücknehmen",
      "ich habe das blatt nie unterschrieben",
      "da steht meine unterschrift aber die ist nicht von mir",
      "muss ich unterschreiben",
      "ich habe versehentlich abgelehnt",
      "ablehnung rückgängig machen",
    ],
    stichwoerter: ["verweiger", "ablehn", "gefalscht"],
    antwort: (k) =>
      siezt(k)
        ? mitKontakt(k, {
            text: [
              "Sie müssen nicht unterschreiben. Reichen die Leistungen noch nicht, wählen Sie beim Blatt **„Nicht unterschreiben“** und nennen kurz den Grund. Die Schülerin oder der Schüler liest ihn und kann es später noch einmal versuchen.",
              "Überlegen Sie es sich anders, geht das mit **„Doch unterschreiben“**.",
              "Sehen Sie auf Ihrer Startseite ein Blatt als bestätigt, das Sie nie unterschrieben haben, melden Sie das bitte gleich.",
            ],
            links: [{ href: "/lehrer", text: "Zu meiner Startseite" }],
          })
        : { text: ["Eine Lehrperson muss nicht unterschreiben. Lehnt sie ab, steht der Grund unter **Tutor werden**, und man kann eine andere Lehrperson eintragen oder es später noch einmal versuchen."], vorschlaege: ["#lehrperson_unterschrift"] },
  },
  {
    id: "lehrer_konto",
    gruppe: "Lehrpersonen",
    frage: "Wie bekommen Lehrpersonen ein Konto?",
    beispiele: ["wie bekomme ich ein konto als lehrperson", "können sich lehrer anmelden", "haben lehrer auch einen zugang", "wie kommt meine lehrerin in die app", "lehrer hat kein konto", "zugang für lehrpersonen", "muss sich mein lehrer registrieren"],
    stichwoerter: ["zugang", "lehrperson", "konto"],
    antwort: (k) => ({
      text: [
        "Lehrpersonen melden sich wie alle mit dem **Schulkonto** an. Die Rolle „Lehrperson“ vergibt die Verwaltung beziehungsweise der Plattform-Admin.",
        k.d.plattform.unterschrift.inApp ? "Ein Konto ist für die Unterschrift nicht nötig: Auf Papier geht es immer." : "Für die Unterschrift braucht es kein Konto: Sie kommt auf das ausgedruckte Blatt.",
      ],
      links: k.ansicht === "plattform" ? [{ href: "/plattform/personen", text: "Personen & Rollen" }] : [],
    }),
  },
  {
    id: "werbung_machen",
    gruppe: "Hilfe",
    frage: "Wie mache ich die Nachhilfe bekannt?",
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
      "wie sage ich es meinen klassen",
      "wie kann ich das weitersagen",
      "link zur seite",
      "wie teile ich die seite",
      "plakat aufhängen",
      "wie bewerbe ich die nachhilfe",
      "wie kann ich das projekt in meiner klasse vorstellen",
      "nachhilfe in der klasse vorstellen",
      "wie erzähle ich meinen schülern davon",
    ],
    stichwoerter: ["teil", "werb", "instagram", "tiktok", "bekannt", "weitersag", "plakat"],
    antwort: (k) => ({
      stimmung: "froh",
      text: [
        siezt(k)
          ? `Danke! Ein Satz in der Stunde reicht schon: „Wer Hilfe braucht oder ab der ${k.d.plattform.tutorAbStufe}. Klasse selbst helfen will: Nachhilfe der Schülervertretung, der Link steht im Teams-Kanal.“`
          : "Danke fürs Weitersagen! Am besten funktioniert **Mundpropaganda**: in der Klasse erzählen, den Link oder den **QR-Code** in die Klassengruppe schicken, auf Instagram oder TikTok teilen.",
        siezt(k) ? "Den Link und den QR-Code können Sie in Ihre Klassen-Teams stellen." : "",
      ].filter(Boolean),
      links: k.ansicht === "plattform" ? [{ href: "/plattform/qr", text: "QR-Code und Texte zum Teilen" }] : k.d.plattform.qr.link ? [{ href: k.d.plattform.qr.link, text: "Link zur Seite" }] : [],
      vorschlaege: ["#qrcode"],
    }),
  },
  {
    id: "qrcode",
    gruppe: "Hilfe",
    frage: "Wo ist der QR-Code?",
    beispiele: ["qr code", "qr code erstellen", "qr code ändern", "qr code designen", "plakat qr", "wo ist der qr code", "qr code scannen", "qr code herunterladen", "qr code für die klasse", "code zum scannen"],
    stichwoerter: ["qrcode", "scann"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: ["Unter **QR-Code & Teilen** gibst du den Link ein, wählst ein Design (oder stöberst im Marktplatz), passt Farben und Formen an und lädst den Code herunter. Dort stehen auch fertige Texte zum Weiterschicken."], links: [{ href: "/plattform/qr", text: "QR-Code gestalten" }] }
        : { text: ["Den QR-Code gibt es auf den Plakaten der Schülervertretung und in den Klassengruppen: einfach mit der Handy-Kamera scannen."], links: k.d.plattform.qr.link ? [{ href: k.d.plattform.qr.link, text: "Link zur Seite" }] : [] },
  },

  // ======================= Plattform-Admin =======================
  {
    id: "plattform_tabs",
    gruppe: "Plattform",
    frage: "Wie blende ich Menüpunkte ein und aus?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: [
      "tabs einstellen",
      "menü ändern",
      "buchen einschalten",
      "nachrichten einschalten",
      "kalender einblenden",
      "wie blende ich den kalender ein",
      "menüpunkte ausblenden",
      "tab ausblenden",
      "was sieht welche rolle",
      "funktion ausschalten",
      "chat für schüler einschalten",
      "förderkurse einblenden",
      "termine in der app buchen einschalten",
      "zertifikat einschalten",
      "seite für schüler verstecken",
      "menü der lehrpersonen ändern",
    ],
    stichwoerter: ["tab", "menupunkt", "einblend", "einschalt", "ausblend"],
    antwort: () => ({
      text: ["Unter **Menüs & Tabs**: Schule und Rolle wählen, dann jeden Menüpunkt ein- oder ausschalten. Daneben siehst du live, wie das Menü aussieht. „Auf Standard zurück“ macht alles rückgängig.", "Ausgeschaltet heißt immer: Der Weg läuft über Teams (zum Beispiel Termine und Nachrichten)."],
      links: [{ href: "/plattform/tabs", text: "Menüs & Tabs" }],
    }),
  },
  {
    id: "plattform_rollen",
    gruppe: "Plattform",
    frage: "Wie vergebe ich Rollen?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: [
      "rollen vergeben",
      "sv mitglied hinzufügen",
      "schuladmin ernennen",
      "jemanden zum tutor machen",
      "rolle wegnehmen",
      "lehrer hinzufügen",
      "person pausieren",
      "wie vergebe ich rollen",
      "jemanden zur lehrperson machen",
      "konto pausieren mit begründung",
      "person einladen",
      "wer hat welche rolle",
      "rolle entziehen",
      "wie ernenne ich ein neues sv mitglied",
      "neues sv mitglied hinzufügen",
      "jemanden in die sv aufnehmen",
      "wie mache ich jemanden zum sv mitglied",
    ],
    stichwoerter: ["roll", "ernenn", "hinzufug", "vergeb"],
    antwort: () => ({
      text: ["Unter **Personen & Rollen**: bei der Person auf „…“ und Rollen ein- oder ausschalten (Schüler, Tutor, SV, Lehrperson, Schuladmin). Dort lädst du auch Personen ein und pausierst Konten, immer mit Begründung."],
      links: [{ href: "/plattform/personen", text: "Personen & Rollen" }],
    }),
  },
  {
    id: "freigabe_regeln",
    gruppe: "Plattform",
    frage: "Wo stelle ich die Regeln für Anmeldungen ein?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: [
      "wer darf freigeben einstellen",
      "ab welcher klasse einstellen",
      "unterschrift in der app erlauben",
      "klassenvorstand soll unterschreiben",
      "mindestklasse für tutoren ändern",
      "sv darf nicht mehr freigeben",
      "schuladmins dürfen freigeben",
      "regeln für die anmeldung",
      "wer unterschreibt das blatt einstellen",
      "freigabe regeln ändern",
      "in app unterschreiben einschalten",
      "wie stelle ich ein dass der klassenvorstand unterschreibt",
      "klassenvorstand statt fachlehrer",
      "wer soll das blatt unterschreiben einstellen",
    ],
    stichwoerter: ["regel", "erlaub", "mindestklasse"],
    antwort: (k) => ({
      text: ["Unter **Regeln & Benachrichtigungen**:"],
      punkte: [
        `**Wer gibt Tutoren frei?** Gerade: ${[k.d.plattform.freigabeDurch.sv ? "Schülervertretung" : "", k.d.plattform.freigabeDurch.schuladmin ? "Schuladmins" : ""].filter(Boolean).join(" und ") || "nur du"}.`,
        `**Ab welcher Klasse?** Gerade: ab der ${k.d.plattform.tutorAbStufe}. Klasse.`,
        `**Wer unterschreibt das Blatt?** Gerade: ${nachKlassenvorstand(k) ? "der Klassenvorstand" : "die Lehrperson im Fach"}${k.d.plattform.unterschrift.inApp ? ", auch in der App" : ", nur auf Papier"}.`,
        "**Wer bekommt wann Bescheid?** und die **Verwaltung der Schule**",
      ],
      links: [REGELN],
    }),
  },
  {
    id: "bot_einstellen",
    gruppe: "Plattform",
    frage: "Wie schalte ich den Hilfe-Bot ein oder aus?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: ["bot ausschalten", "griff einschalten", "hilfe bot einstellen", "bot auf jeder seite", "wie schalte ich den bot aus", "bot am rand anzeigen", "hilfe bot verstecken", "wo stelle ich den bot ein", "bot knopf einschalten"],
    stichwoerter: ["bot", "griff"],
    antwort: (k) => ({
      text: [
        "Unter **Regeln & Benachrichtigungen** → **Hilfe-Bot** gibt es zwei Schalter:",
        `**Bot auf der Hilfe-Seite** (gerade ${k.d.plattform.bot.an ? "an" : "aus"}) und **Griff auf jeder Seite** (gerade ${k.d.plattform.bot.knopf ? "an" : "aus"}): ein schmaler Griff am rechten Rand, der den Bot als Fenster öffnet.`,
      ],
      links: [REGELN],
    }),
  },
  {
    id: "kontakt_aendern",
    gruppe: "Plattform",
    frage: "Wie ändere ich die Kontaktperson?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: ["kontaktperson ändern", "kontakt bei problemen einstellen", "andere ansprechperson eintragen", "wer steht auf der hilfe seite", "kontakt adresse ändern", "teams adresse für hilfe ändern"],
    stichwoerter: ["kontaktperson", "ansprechperson"],
    antwort: () => ({
      text: ["Unter **Regeln & Benachrichtigungen** → **Kontakt bei Problemen**: Name, Klasse und Schul-Adresse. Die Person steht dann oben auf der Hilfe-Seite, auf der Startseite und auf jedem Bestätigungsblatt."],
      links: [REGELN],
    }),
  },
  {
    id: "beispieldaten",
    gruppe: "Plattform",
    frage: "Wie schalte ich die Beispieldaten aus?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: ["beispieldaten ausschalten", "testdaten löschen", "erfundene personen weg", "echte daten", "app leer machen", "beispiel schulen ausblenden", "erfundene tutoren entfernen", "beispielpersonen einschalten"],
    stichwoerter: ["beispiel", "testdat", "erfunden"],
    antwort: () => ({ text: ["Unter **Regeln & Benachrichtigungen** → **Beispieldaten**: „Beispiel-Personen an der CHS“ und „Beispiel-Schulen“. Ausgeschaltet bleiben nur die Testpersonen übrig."], links: [REGELN] }),
  },
  {
    id: "neuigkeit_senden",
    gruppe: "Plattform",
    frage: "Wie schicke ich eine Neuigkeit an alle?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: ["neuigkeit senden", "wie schicke ich eine nachricht an alle", "info an alle schicken", "ankündigung schreiben", "neuigkeit mit bild", "an alle schüler schreiben", "rundnachricht", "neuigkeit nur an lehrpersonen", "als wichtig markieren", "neuigkeit löschen"],
    stichwoerter: ["neuigkeit", "ankundig", "rundnachricht"],
    antwort: () => ({
      text: ["Unter **Neuigkeiten senden** schreibst du eine Neuigkeit an alle oder an einzelne Rollen, auch mit Bildern. Wer sie bekommt, sieht einen Hinweis bei der Glocke.", "„Als wichtig markieren“ hebt sie zusätzlich auf der Startseite hervor: bitte sparsam."],
      links: [{ href: "/plattform/neuigkeiten", text: "Neuigkeiten senden" }],
    }),
  },
  {
    id: "team_chat",
    gruppe: "Plattform",
    frage: "Was ist der Team-Chat?",
    beispiele: ["team chat einschalten", "was ist der team chat", "chat mit der sv", "wer ist im team chat", "team chat mitglieder", "chat für die schülervertretung", "wo ist der team chat", "interner chat"],
    stichwoerter: ["teamchat"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? { text: [`Der Team-Chat ist ein eigener Chat für dich, die SV und wen du dazunimmst. Er ist gerade **${k.d.plattform.teamChat.an ? "eingeschaltet" : "aus"}**. Unter **Nachrichten** schaltest du ihn ein und wählst die Mitglieder.`], links: [{ href: "/plattform/nachrichten", text: "Zum Team-Chat" }] }
        : k.tab("/team-chat") && k.seiten?.has("/team-chat")
          ? { text: ["Der **Team-Chat** ist der interne Chat des Teams hinter der Nachhilfe. Du bist Mitglied."], links: [{ href: "/team-chat", text: "Zum Team-Chat" }] }
          : { text: ["Der Team-Chat ist ein interner Chat für die Schülervertretung und das Team hinter der Nachhilfe. Wer dabei ist, legt der Plattform-Admin fest. Sonst wird über Teams geschrieben."] },
  },
  {
    id: "klassenlisten",
    gruppe: "Plattform",
    frage: "Wo finde ich die Klassenlisten?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: [
      "klassenlisten",
      "wer ist in welcher klasse",
      "klassenliste drucken",
      "liste einer klasse",
      "alle klassen ausdrucken",
      "wo sehe ich die klassen",
      "klassenvorstand eintragen",
      "schüler einer klasse anzeigen",
      "wo sehe ich wer in der 3a ist",
      "wer geht in die 2b",
      "schüler der 4a",
      "liste der 1c",
    ],
    stichwoerter: ["klassenlist", "klassenvorstand"],
    antwort: () => ({
      text: ["Unter **Klassenlisten** steht, wer in welche Klasse geht, mit Klassenvorstand. Eine einzelne oder alle Klassen lassen sich ausdrucken. Die Klassen selbst legt die Verwaltung unter Einstellungen an."],
      links: [{ href: "/plattform/klassen", text: "Klassenlisten" }],
    }),
  },
  {
    id: "statistik",
    gruppe: "Plattform",
    frage: "Was zeigt die Statistik?",
    fuer: ["plattform"],
    beispiele: [
      "statistik",
      "wie viele nutzen die app",
      "welche fächer sind gefragt",
      "auswertung",
      "was wird gezählt",
      "nutzungszahlen",
      "wie oft wird die seite benutzt",
      "eigene auswertung anlegen",
      "wo hakt die anmeldung",
      "anonyme statistik",
      "welche fächer werden am meisten gesucht",
      "welches fach ist am beliebtesten",
      "wie viele besucher hat die seite",
      "wie viele leute nutzen die app",
      "aufrufe der seite",
    ],
    stichwoerter: ["statistik", "auswert", "nutzungszahl", "gezahlt"],
    antwort: (k) =>
      k.ansicht === "plattform"
        ? {
            text: ["Unter **Statistik** siehst du anonym, was genutzt wird, welche Fächer gefragt sind und wo Anmeldungen hängen bleiben. Kacheln lassen sich ausblenden, eigene Auswertungen anlegen und alles ausdrucken.", "Gezählt wird nie, **wer** etwas getan hat."],
            links: [{ href: "/plattform/statistik", text: "Zur Statistik" }],
          }
        : { text: ["Die App zählt nur anonym, was genutzt wird (zum Beispiel, wie oft ein Fach angetippt wurde), aber nie, wer es getan hat. Die Summen sieht nur der Plattform-Admin."], links: [{ href: "/datenschutz#ds-statistik", text: "Datenschutz: Anonyme Statistik" }] },
  },
  {
    id: "regeln_seite",
    gruppe: "Plattform",
    frage: "Wie bearbeite ich die Seite „So läuft’s“?",
    fuer: ["plattform"],
    nurFuer: ["plattform"],
    beispiele: ["regeln seite bearbeiten", "so läufts schreiben", "regeln seite einschalten", "eigene seite gestalten", "seite mit den regeln ändern", "regeln seite ausblenden", "text der regeln ändern"],
    stichwoerter: ["regelnseite"],
    antwort: (k) => ({
      text: [`Unter **Regeln-Seite** schreibst und gestaltest du die Seite „So läuft’s bei uns“ und blendest sie ein oder aus. Gerade ist sie **${k.d.plattform.regelnSeite.an ? "eingeschaltet" : "aus"}**.`],
      links: [{ href: "/plattform/regeln-seite", text: "Regeln-Seite" }],
    }),
  },
  {
    id: "anzahl_offen",
    gruppe: "Verwaltung",
    frage: "Was ist gerade zu tun?",
    fuer: [...VERWALTUNG, "sv"],
    beispiele: [
      "was ist zu tun",
      "was steht an",
      "gibt es was neues für mich",
      "was muss ich heute erledigen",
      "offene aufgaben",
      "was ist offen",
      "habe ich etwas zu erledigen",
      "überblick",
      "gibt es neue anmeldungen",
      "wie viele anmeldungen warten",
      "was steht heute an",
    ],
    stichwoerter: ["erledig", "aufgabe", "uberblick"],
    antwort: (k) => {
      const freigabe = prueft(k)
      const anfragen = beantwortetDatenanfragen(k)
      if (!freigabe && !anfragen) return { text: ["Was sich für {dich|Sie} tut, steht bei der **Glocke** oben rechts. Rote Zahlen im Menü zeigen, wo etwas zu tun ist."], vorschlaege: ["#benachrichtigungen"] }
      const o = adminOffen(k.d)
      const punkte = [
        ...(freigabe ? [`**Anmeldungen:** ${o.bewerbungen ? zahlText(o.bewerbungen, "wartet auf eine Entscheidung", "warten auf eine Entscheidung") : "keine offen"}`] : []),
        ...(anfragen ? [`**Datenanfragen:** ${o.datenAnfragen ? `${o.datenAnfragen} offen` : "keine offen"}`] : []),
        `**In der Übersicht:** ${zahlText(tutorenListe(k.d).length, "Tutorin oder ein Tutor", "Tutorinnen und Tutoren")}`,
      ]
      return { text: ["Der Stand im Moment:"], punkte, links: [...(freigabe ? [{ href: freigabenSeite(k), text: "Zu den Freigaben" }] : []), ...tutorenLink(k)], vorschlaege: freigabe ? ["#sv_freigeben"] : ["#datenanfragen"] }
    },
  },
]
