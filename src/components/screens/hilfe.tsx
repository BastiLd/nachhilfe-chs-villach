"use client"

// Hilfe je Rolle. Ganz oben: An wen man sich bei Problemen wendet (Kontakt über Teams, stellt der Plattform-Admin ein).
// Darunter der Hilfe-Bot, darunter Fragen und Antworten zu genau dieser App, mit Suche. Die Antworten richten sich
// danach, was an der Schule eingeschaltet ist (Termine über Teams oder Buchen in der App) und führen zum passenden Screen.
// Aufklappen geht mit <details>/<summary>, also auch ohne JavaScript und mit der Tastatur.

import { useId, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, ChevronDown, LifeBuoy, Mail, Phone, Route, Search, SearchX, Smartphone, Sparkles, X } from "lucide-react"

import { Hinweis, Leer } from "@/components/bausteine"
import { Erscheinen } from "@/components/erscheinen"
import { HilfeBot } from "@/components/hilfe/hilfe-bot"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { TeamsKnopf } from "@/components/teams-knopf"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TESTPERSONEN, type Daten } from "@/lib/modell"
import type { Ansicht } from "@/lib/nav"
import { lizenzStufen, setTourGesehen } from "@/lib/prototype-store"
import { passtZu } from "@/lib/suche"

type Frage = { id: string; frage: string; antwort: string[]; link: { href: string; text: string } }
type Gruppe = { titel: string; fragen: Frage[] }

// ---------------------------------------------------------------------------
// Die Fragen
// ---------------------------------------------------------------------------

function schuelerFragen(d: Daten): Gruppe[] {
  const r = d.einstellungen.regeln
  const tage = d.einstellungen.datenschutz.nachrichtenTage
  return [
    {
      titel: "Termine",
      fragen: [
        {
          id: "buchen",
          frage: "Wie buche ich einen Termin?",
          antwort: [
            "Öffne „Finde Tutoren“ und such dir jemanden für dein Fach aus. Auf der Karte tippst du auf „Session buchen“, wählst Fach, Tag und Uhrzeit und ob ihr euch online oder in der Schule trefft. Wenn du magst, schreibst du kurz dazu, worum es geht.",
            `Das ist zuerst eine Anfrage. Die Tutorin oder der Tutor bestätigt, lehnt ab oder schlägt eine andere Zeit vor. Du bekommst jedes Mal Bescheid über die Glocke oben. Gleichzeitig darfst du höchstens ${r.maxOffeneAnfragen} offene Anfragen haben.`,
          ],
          link: { href: "/tutoren", text: "Tutoren finden" },
        },
        {
          id: "absagen",
          frage: "Wie sage ich ab, und bis wann?",
          antwort: [
            `Unter „Meine Buchungen“ öffnest du den Termin und tippst auf „Absagen“. Du wählst einen Grund aus einer kurzen Liste. Mehr musst du nicht erklären, es gibt absichtlich kein Textfeld.`,
            `Rechtzeitig ist eine Absage bis ${r.absageFristStunden} Stunden vor dem Termin. Später zählt sie als kurzfristig. ${
              r.nachZweiMal === "gespraech" ? "Nach zwei kurzfristigen Absagen meldet sich die Verwaltung für ein kurzes Gespräch." : "Nach zwei kurzfristigen Absagen bekommst du einen freundlichen Hinweis von der Verwaltung."
            } Niemand wird ohne Vorwarnung gesperrt.`,
          ],
          link: { href: "/buchungen", text: "Meine Buchungen" },
        },
        {
          id: "gegenvorschlag",
          frage: "Was bedeutet „Neue Zeit vorgeschlagen“?",
          antwort: [
            "Die Tutorin oder der Tutor kann zu deiner Zeit nicht und schlägt eine andere vor. Unter „Meine Buchungen“ siehst du beide Zeiten nebeneinander.",
            "Nimmst du an, ist der Termin zur neuen Zeit bestätigt. Lehnst du ab, ist die Anfrage beendet, und du kannst eine neue stellen, auch bei jemand anderem.",
          ],
          link: { href: "/buchungen", text: "Vorschläge ansehen" },
        },
        {
          id: "stattgefunden",
          frage: "Warum fragt die App „Hat es stattgefunden?“",
          antwort: [
            "Nach jedem Termin beantwortet ihr beide diese Frage mit Ja oder Nein. Sagen beide Ja, ist der Termin abgeschlossen, und die Stunde zählt für das Zertifikat der Tutorin oder des Tutors.",
            "Sagt eine Person Ja und die andere Nein, schaut sich die Verwaltung den Fall an und fragt bei euch nach. Nur in so einem Fall sieht sie bei Online-Terminen, wie lange jede Person im Session-Raum war. Den Inhalt der Stunde sieht sie nie.",
          ],
          link: { href: "/buchungen", text: "Offene Rückmeldungen" },
        },
        {
          id: "kalender",
          frage: "Wo sehe ich alle meine Termine auf einmal?",
          antwort: ["Im Kalender stehen deine Nachhilfe-Termine, deine offenen Anfragen und die Förderkurse, für die du angemeldet bist. Ein Tipp auf einen Eintrag führt zur passenden Seite."],
          link: { href: "/kalender", text: "Zum Kalender" },
        },
      ],
    },
    {
      titel: "Förderkurse",
      fragen: [
        {
          id: "kurse",
          frage: "Wie melde ich mich für einen Förderkurs an, und was ist die Warteliste?",
          antwort: [
            "Unter „Kursangebote“ siehst du alle Förderkurse, die für deine Klasse gedacht sind. Lehrpersonen leiten sie, die Teilnahme kostet nichts. Mit „Anmelden“ bist du dabei.",
            "Ist der Kurs voll, kommst du auf die Warteliste. Meldet sich jemand ab, rückt die erste Person der Warteliste automatisch nach und bekommt Bescheid. Abmelden kannst du dich jederzeit an derselben Stelle.",
          ],
          link: { href: "/kurse", text: "Kursangebote" },
        },
      ],
    },
    {
      titel: "Nachrichten",
      fragen: [
        {
          id: "melden",
          frage: "Jemand schreibt mir etwas Unangenehmes. Was kann ich tun?",
          antwort: [
            "Du kannst die einzelne Nachricht melden: Tippe bei der Nachricht auf „Melden“ und wähle einen Grund. Die Verwaltung sieht dann genau diese eine Nachricht und kümmert sich darum. Den Rest eurer Unterhaltung sieht sie nicht.",
            "Du kannst die Person außerdem blockieren. Dann könnt ihr euch beide nicht mehr schreiben. Der bisherige Chat bleibt sichtbar, gemeinsame Termine bleiben bestehen, und du kannst die Blockierung jederzeit aufheben.",
          ],
          link: { href: "/nachrichten", text: "Zu den Nachrichten" },
        },
        {
          id: "mitlesen",
          frage: "Wer kann meine Nachrichten lesen, und wie lange bleiben sie?",
          antwort: [
            "Nur du und die Person, mit der du schreibst. Lehrpersonen und Verwaltung können keine Unterhaltungen öffnen.",
            `Nachrichten werden ${tage} Tage nach eurem letzten gemeinsamen Termin gelöscht, spätestens am Ende des Schuljahres. Bitte schreib trotzdem keine Gesundheits- oder Familienangaben hinein.`,
          ],
          link: { href: "/datenschutz#ds-nachrichten", text: "Datenschutz: Nachrichten" },
        },
      ],
    },
    {
      titel: "Tutor werden",
      fragen: [
        {
          id: "tutor-werden",
          frage: "Wie werde ich selbst Tutorin oder Tutor?",
          antwort: [
            "Unter „Tutor werden“ gibst du an, in welchen Fächern du helfen willst, in welchen Sprachen du erklären kannst und wann du Zeit hast. Dazu schreibst du ein paar Sätze über dich.",
            "Die Verwaltung schaut sich die Bewerbung an. Sie gibt dich frei, stellt eine Rückfrage oder lehnt mit einer Begründung ab. Nach der Freigabe erscheint dein Profil in der Suche, und du siehst zusätzlich den Tutor-Bereich.",
          ],
          link: { href: "/tutor-werden", text: "Tutor werden" },
        },
      ],
    },
    {
      titel: "Privatsphäre und Daten",
      fragen: [
        {
          id: "privatsphaere",
          frage: "Was sehen andere von mir?",
          antwort: [
            "Andere Schülerinnen und Schüler sehen deinen Vornamen, den ersten Buchstaben deines Nachnamens und deine Klasse. Beides kannst du unter „Profil & Privatsphäre“ ändern. Tutorinnen und Tutoren stehen mit vollem Namen in der Suche, damit man sie findet.",
            "Der grüne Online-Punkt und die Lesebestätigung sind aus, bis du sie einschaltest. Dort stellst du auch ein, wer dir schreiben darf.",
          ],
          link: { href: "/profil#privatsphaere", text: "Privatsphäre einstellen" },
        },
        {
          id: "daten",
          frage: "Wie sehe ich, was über mich gespeichert ist, und wie lasse ich es löschen?",
          antwort: [
            "Unter „Profil & Privatsphäre“ gibt es den Abschnitt „Meine Daten“. Dort siehst du alles sofort, kannst es als Datei herunterladen und eine Auskunft, eine Einschränkung oder die Löschung anfragen oder widersprechen.",
            "Die Schule muss innerhalb eines Monats antworten. Vor einer Löschung werden deine offenen Termine abgesagt.",
          ],
          link: { href: "/profil#daten", text: "Meine Daten" },
        },
        {
          id: "unter14",
          frage: "Warum fragt die App, ob ich schon 14 bin?",
          antwort: [
            "Bis die Schule festgelegt hat, worauf sich die App stützt, gilt: Unter 14 braucht es das Okay deiner Eltern (so sieht es das österreichische Datenschutzgesetz bei einer Einwilligung vor). Die App speichert nur „14 oder älter: ja oder nein“, kein Geburtsdatum.",
            "Bis die Zustimmung da ist, kannst du dich umsehen, aber noch nicht buchen, schreiben oder dich anmelden. Das Formular bekommst du von der Verwaltung.",
          ],
          link: { href: "/datenschutz#ds-unter-14", text: "Datenschutz: unter 14" },
        },
      ],
    },
  ]
}

function tutorFragen(d: Daten): Gruppe {
  const r = d.einstellungen.regeln
  return {
    titel: "Für dich als Tutorin oder Tutor",
    fragen: [
      {
        id: "anfragen",
        frage: "Wie beantworte ich eine Anfrage?",
        antwort: [
          "Neue Anfragen stehen unter „Meine Sessions“ ganz oben. Du kannst bestätigen, ablehnen oder eine andere Zeit vorschlagen. Bei einem Termin in der Schule gibst du beim Bestätigen den Raum an.",
          "Antworte möglichst bald: Eine Anfrage, die bis zum Termin unbeantwortet bleibt, verfällt.",
        ],
        link: { href: "/sessions", text: "Meine Sessions" },
      },
      {
        id: "freie-zeiten",
        frage: "Wie ändere ich meine freien Zeiten oder Fächer?",
        antwort: [
          "Unter „Profil & Privatsphäre“ im Abschnitt „Tutor-Profil“. Du kannst Fächer, Sprachen, deinen Text, die freien Zeiten und den Ort (online, vor Ort) ändern. Rechts siehst du, wie deine Karte für andere aussieht.",
          "Schon bestätigte Termine bleiben, auch wenn du die Zeit danach aus dem Profil nimmst.",
        ],
        link: { href: "/profil#tutor-profil", text: "Tutor-Profil bearbeiten" },
      },
      {
        id: "pause",
        frage: "Ich brauche eine Pause, zum Beispiel vor Schularbeiten. Was mache ich?",
        antwort: [
          "Schalte im Tutor-Profil „Profil pausieren“ ein und speichere. Du stehst dann nicht in der Suche und bekommst keine neuen Anfragen. Bestehende Termine und deine Stunden bleiben.",
          "Willst du ganz aufhören, kannst du dort auch die Tutor-Rolle zurückgeben. Dann werden kommende Termine abgesagt, deine gegebenen Stunden bleiben für das Zertifikat.",
        ],
        link: { href: "/profil#tutor-profil", text: "Zum Tutor-Profil" },
      },
      {
        id: "zertifikat",
        frage: "Welche Stunden zählen für das Zertifikat?",
        antwort: [
          "Gezählt werden nur Termine, bei denen beide Seiten „Hat stattgefunden“ gemeldet haben, auf die Minute genau. Das Zertifikat gibt es je Schuljahr.",
          "Aus früheren Schuljahren bleibt nur die Summe der Stunden gespeichert, nicht die einzelnen Termine. Ob deine Stunden auf deiner Tutor-Karte stehen, entscheidest du unter „Privatsphäre“.",
        ],
        link: { href: "/zertifikat", text: "Zum Zertifikat" },
      },
      {
        id: "tutor-absagen",
        frage: "Was, wenn ich als Tutorin oder Tutor absagen muss?",
        antwort: [
          `Unter „Meine Sessions“ öffnest du den Termin und sagst mit einem Grund aus der Liste ab. Die Schülerin oder der Schüler bekommt sofort Bescheid. Rechtzeitig ist auch für dich: bis ${r.absageFristStunden} Stunden vorher.`,
          "Statt abzusagen kannst du im Chat einen neuen Termin vorschlagen.",
        ],
        link: { href: "/sessions", text: "Meine Sessions" },
      },
      {
        id: "meine-schueler",
        frage: "Was sehe ich von meinen Schülerinnen und Schülern?",
        antwort: ["Namen, Klasse, das Fach und eure gemeinsamen Termine. Mehr nicht: keine Noten, keine anderen Termine, keine Nachrichten mit anderen."],
        link: { href: "/meine-schueler", text: "Meine Schüler" },
      },
    ],
  }
}

function lehrerFragen(d: Daten): Gruppe[] {
  return [
    {
      titel: "Förderkurse",
      fragen: [
        {
          id: "kurs-anlegen",
          frage: "Wie lege ich einen Förderkurs an?",
          antwort: [
            "Unter „Förderkurs erstellen“ gibst du Titel, Fach, Raum, die Zahl der Plätze und die Termine an: einmalig, mehrere Termine oder wöchentlich. Eine Vorschau zeigt, wie Schülerinnen und Schüler den Kurs sehen.",
            `Du wählst, für welche Klassen der Kurs gedacht ist. Ohne Auswahl sehen ihn alle Klassen. Sichtbar wird ein Kurs ${d.einstellungen.regeln.kurseSichtbarTage} Tage vor dem ersten Termin, so hat es die Schule eingestellt.`,
          ],
          link: { href: "/lehrer/kurs-erstellen", text: "Förderkurs erstellen" },
        },
        {
          id: "kurs-termin-absagen",
          frage: "Wie sage ich einen einzelnen Termin oder den ganzen Kurs ab?",
          antwort: [
            "Unter „Meine Förderkurse“ klappst du den Kurs auf. Bei jedem Termin steht „Absagen“: Der Termin ist danach als „entfällt“ markiert. Ganz unten kannst du den ganzen Kurs absagen.",
            "Alle angemeldeten Schülerinnen und Schüler werden in der App automatisch verständigt. Du musst niemandem einzeln schreiben.",
          ],
          link: { href: "/lehrer/kurse", text: "Meine Förderkurse" },
        },
        {
          id: "warteliste",
          frage: "Was passiert, wenn mein Kurs voll ist?",
          antwort: [
            "Weitere Anmeldungen kommen auf die Warteliste. Meldet sich jemand ab, rückt die erste Person der Warteliste automatisch nach und wird verständigt.",
            "Hast du mehr Platz, erhöhst du die Zahl der Plätze im Kurs und lässt die Wartenden nachrücken.",
          ],
          link: { href: "/lehrer/kurse", text: "Anmeldungen ansehen" },
        },
        {
          id: "kurs-aendern",
          frage: "Kann ich Raum, Beschreibung oder Plätze nachträglich ändern?",
          antwort: ["Ja. Klapp den Kurs unter „Meine Förderkurse“ auf und ändere die Angaben. Die Änderung gilt sofort für alle, die den Kurs sehen."],
          link: { href: "/lehrer/kurse", text: "Meine Förderkurse" },
        },
      ],
    },
    {
      titel: "Nachrichten",
      fragen: [
        {
          id: "teilnehmer-anschreiben",
          frage: "Wie schreibe ich Teilnehmerinnen und Teilnehmern?",
          antwort: [
            "In der Karte deines Kurses gibt es „Nachricht an alle“: Damit schreibst du allen Angemeldeten auf einmal, zum Beispiel bei einem Raumwechsel. Einzelnen schreibst du unter „Nachrichten“.",
            "Sagst du einen Termin ab, brauchst du keine Nachricht: Das meldet die App von selbst.",
          ],
          link: { href: "/lehrer/nachrichten", text: "Zu den Nachrichten" },
        },
        {
          id: "lehrer-verwaltung",
          frage: "An wen wende ich mich bei Fragen zu Räumen oder zur App?",
          antwort: ["An die Verwaltung der Schule. Du erreichst sie direkt über die Nachrichten."],
          link: { href: `/lehrer/nachrichten?mit=${TESTPERSONEN.schuladmin}`, text: "Verwaltung anschreiben" },
        },
      ],
    },
    {
      titel: "Was ich sehe und was nicht",
      fragen: [
        {
          id: "lehrer-sicht",
          frage: "Welche Daten von Schülerinnen und Schülern sehe ich?",
          antwort: [
            "Du siehst, wer für deine eigenen Förderkurse angemeldet ist oder auf der Warteliste steht, mit Name und Klasse.",
            "Du siehst bewusst nicht, wer Nachhilfe nimmt oder gibt, keine Nachhilfe-Termine und keine Unterhaltungen anderer. So bleibt Nachhilfe etwas, das niemand vor Lehrpersonen rechtfertigen muss.",
          ],
          link: { href: "/datenschutz#ds-wer-sieht-was", text: "Datenschutz: Wer sieht was" },
        },
        {
          id: "lehrer-daten",
          frage: "Was ist über mich selbst gespeichert?",
          antwort: [
            "Dein Name, deine Schul-Adresse, deine Kurse und deine Nachrichten. Unter „Profil & Privatsphäre“ kannst du alles ansehen, als Datei herunterladen und Benachrichtigungen einstellen.",
          ],
          link: { href: "/profil#daten", text: "Meine Daten" },
        },
      ],
    },
  ]
}

function adminFragen(d: Daten): Gruppe[] {
  return [
    {
      titel: "Tägliche Aufgaben",
      fragen: [
        {
          id: "bewerbungen",
          frage: "Wie bearbeite ich eine Tutor-Bewerbung?",
          antwort: [
            "Unter „Bewerbungen“ siehst du Fächer, Sprachen, freie Zeiten und den Text der Person. Du kannst freigeben, eine Rückfrage stellen oder mit einer Begründung ablehnen.",
            "Nach der Freigabe ist das Profil sofort in der Suche. Die Begründung einer Ablehnung liest die Person selbst: Schreib sie freundlich und ohne Angaben zu Gesundheit oder Familie.",
          ],
          link: { href: "/admin/bewerbungen", text: "Zu den Bewerbungen" },
        },
        {
          id: "klaerung",
          frage: "Was ist ein Klärungsfall, und wie entscheide ich ihn?",
          antwort: [
            "Nach jedem Termin melden beide Seiten, ob er stattgefunden hat. Widersprechen sich die Antworten, entsteht unter „Nicht erschienen“ ein Klärungsfall.",
            "Du kannst bei beiden nachfragen. Bei Online-Terminen siehst du in diesem Fall, und nur dann, wie lange jede Person im Session-Raum war. Deine Entscheidung (stattgefunden oder nicht) bekommen beide mitgeteilt, und sie steht im Protokoll.",
          ],
          link: { href: "/admin/nicht-erschienen", text: "Zu den Klärungsfällen" },
        },
        {
          id: "gemeldet",
          frage: "Was mache ich mit einer gemeldeten Nachricht?",
          antwort: [
            "Unter „Nachrichten“ siehst du die gemeldete Nachricht, den Grund und wer gemeldet hat. Mehr von der Unterhaltung siehst du nicht.",
            "Sprich mit den Beteiligten und markiere die Meldung danach als erledigt. Auch das steht im Protokoll.",
          ],
          link: { href: "/admin/nachrichten", text: "Gemeldete Nachrichten" },
        },
        {
          id: "nutzer",
          frage: "Wie lade ich jemanden ein oder sperre ein Konto?",
          antwort: [
            "Unter „Nutzer“ lädst du Schülerinnen, Schüler und Lehrpersonen ein, änderst Rollen und deaktivierst Konten. Ein deaktiviertes Konto verschwindet aus der Suche.",
            "Der Prototyp verschickt keine E-Mails: Eine Einladung erscheint in der Liste als „eingeladen“.",
          ],
          link: { href: "/admin/nutzer", text: "Zu den Nutzern" },
        },
      ],
    },
    {
      titel: "Datenschutz",
      fragen: [
        {
          id: "datenanfragen",
          frage: "Wie beantworte ich eine Datenanfrage, und welche Frist gilt?",
          antwort: [
            "Unter „Datenanfragen“ stehen Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch und die Zustimmungen der Eltern. Jede Anfrage braucht innerhalb eines Monats eine Antwort (Art. 12 Abs. 3 DSGVO). Die App zeigt, wie viele Tage noch bleiben.",
            "Prüf zuerst, ob die Anfrage wirklich von der Person kommt. Bei einer Auskunft siehst du eine Übersicht ohne den Wortlaut von Nachrichten. Bei einer Löschung zeigt die App vorher, was gelöscht wird und was bleibt. Offene Termine werden dabei abgesagt. Wie du die Identität geprüft hast, hältst du mit einem Klick fest: Das steht im Protokoll, nicht in der Notiz an die Person.",
          ],
          link: { href: "/admin/datenanfragen", text: "Zu den Datenanfragen" },
        },
        {
          id: "eltern",
          frage: "Ein Kind ist noch nicht 14. Was ist zu tun?",
          antwort: [
            "Die App legt automatisch eine Anfrage „Zustimmung der Eltern“ an. Gib dem Kind das Formular mit. Liegt es unterschrieben im Sekretariat, bestätigst du die Zustimmung unter „Datenanfragen“.",
            "Bis dahin kann sich das Kind umsehen, aber nicht buchen, schreiben oder sich anmelden.",
          ],
          link: { href: "/admin/datenanfragen", text: "Zustimmungen ansehen" },
        },
        {
          id: "admin-nicht",
          frage: "Was sieht die Verwaltung bewusst nicht?",
          antwort: [
            "Keine Unterhaltungen (nur einzelne gemeldete Nachrichten). Keine Zeiten im Session-Raum, außer in einem offenen Klärungsfall. Keine Gründe für Absagen: Den Grund sehen nur die beiden Beteiligten, weil er auf Gesundheit oder Familie hinweisen kann.",
            "Das ist Absicht. Nachhilfe funktioniert nur, wenn Schülerinnen und Schüler der App vertrauen. Alles, was du entscheidest, steht dafür nachvollziehbar im Protokoll.",
          ],
          link: { href: "/datenschutz#ds-wer-sieht-was", text: "Datenschutz: Wer sieht was" },
        },
      ],
    },
    {
      titel: "Einstellungen",
      fragen: [
        {
          id: "einstellungen",
          frage: "Was kann ich für unsere Schule einstellen?",
          antwort: [
            `Fächer und Klassen, die Regeln (zum Beispiel die Absagefrist, derzeit ${d.einstellungen.regeln.absageFristStunden} Stunden) und die Module, die für die Schule eingeblendet sind, lassen sich einzeln ein- und ausschalten.`,
            `Dazu kommen Datenschutz-Regeln: nach wie vielen Tagen Nachrichten gelöscht werden (derzeit ${d.einstellungen.datenschutz.nachrichtenTage}) und ob der Online-Status erlaubt ist. Jede Änderung steht im Protokoll.`,
          ],
          link: { href: "/admin/einstellungen", text: "Zu den Einstellungen" },
        },
        {
          id: "absagen-uebersicht",
          frage: "Wo sehe ich, wer oft kurzfristig absagt?",
          antwort: [
            "Unter „Absagen“ stehen alle abgesagten Termine: wer abgesagt hat und ob es rechtzeitig oder kurzfristig war. Den Grund siehst du mit Absicht nicht. So erkennst du Muster und kannst das Gespräch suchen, bevor es Ärger gibt.",
          ],
          link: { href: "/admin/stornierungen", text: "Zu den Absagen" },
        },
      ],
    },
  ]
}

function plattformFragen(): Gruppe[] {
  const stufen = Object.values(lizenzStufen)
    .map((s) => `${s.name} (${s.preis})`)
    .join(", ")
  return [
    {
      titel: "Schulen",
      fragen: [
        {
          id: "schule-anlegen",
          frage: "Wie lege ich eine neue Schule an?",
          antwort: [
            "Unter „Schulen“ tippst du auf „Schule hinzufügen“ und gibst Name, Ort und eine Farbe an. Wichtig ist das Häkchen „Schule für Kinder unter 14“ (zum Beispiel eine Mittelschule): Es legt fest, dass es an dieser Schule nie Werbung gibt. An allen anderen Schulen sieht ohnehin niemand unter 14 eine Anzeige.",
            "Danach lädst du mindestens eine Person als Schuladmin ein. Alles Weitere (Fächer, Klassen, Regeln) stellt die Schule selbst ein.",
          ],
          link: { href: "/plattform", text: "Zu den Schulen" },
        },
        {
          id: "schuladmins",
          frage: "Wie lade ich Schuladmins ein, und wer darf das sein?",
          antwort: [
            "Unter „Schuladmins“ wählst du die Schule und gibst Name und Schul-E-Mail-Adresse an. Schuladmins sind erwachsene Mitarbeiterinnen und Mitarbeiter der Schule, keine Schülerinnen oder Schüler.",
            "Der Prototyp verschickt keine E-Mails: Die Einladung steht in der Liste als „eingeladen“. Du kannst sie dort auch wieder entfernen.",
          ],
          link: { href: "/plattform/schuladmins", text: "Zu den Schuladmins" },
        },
        {
          id: "notiz",
          frage: "Wofür ist die Notiz bei einer Schule?",
          antwort: ["Für Organisatorisches, zum Beispiel „Pilotschule“ oder „Rechnung geht an das Sekretariat“. Bitte keine Angaben über einzelne Personen hineinschreiben."],
          link: { href: "/plattform", text: "Zu den Schulen" },
        },
      ],
    },
    {
      titel: "Werbung und Lizenzen",
      fragen: [
        {
          id: "lizenzen",
          frage: "Welche Lizenzstufen gibt es?",
          antwort: [
            `Fünf Stufen: ${stufen}.`,
            "Mit Werbung erscheinen eine oder zwei Anzeigen auf der Startseite. Jede Schule kann jederzeit auf eine werbefreie Stufe wechseln. Die Preise sind ein Vorschlag und im Prototyp nur zur Veranschaulichung da.",
          ],
          link: { href: "/plattform/werbung", text: "Werbung & Lizenzen" },
        },
        {
          id: "unter-14",
          frage: "Warum gibt es an Schulen für Kinder unter 14 keine Werbung?",
          antwort: [
            "Kinder können Werbung schlechter von Inhalt unterscheiden und brauchen besonderen Schutz. Deshalb ist Werbung an diesen Schulen fest ausgeschaltet. Das lässt sich in der App auch nicht umgehen: Die Stufen mit Werbung sind dort gesperrt.",
            "Solche Schulen bekommen eine werbefreie Stufe oder werden freigestellt.",
          ],
          link: { href: "/plattform/werbung", text: "Werbung & Lizenzen" },
        },
        {
          id: "werbepartner",
          frage: "Was erfahren Werbepartner über die Schülerinnen und Schüler?",
          antwort: [
            "Nichts. Anzeigen passen zum Ort (eine Schul-App), nicht zur Person. Es gibt kein Tracking, keine Profile und keinen Klick-Verlauf. Jede Schule legt fest, aus welchen Bereichen Anzeigen kommen dürfen.",
            "Die Werbepartner im Prototyp sind erfunden.",
          ],
          link: { href: "/datenschutz#ds-werbung", text: "Datenschutz: Werbung" },
        },
      ],
    },
    {
      titel: "Was die Plattform nie sieht",
      fragen: [
        {
          id: "plattform-sicht",
          frage: "Welche Daten anderer Schulen sehe ich?",
          antwort: [
            "Nur Zahlen je Schule: wie viele Nutzer, wie viele Tutorinnen und Tutoren, wie viele Termine im Monat. Dazu die Lizenz und die Schuladmins mit ihrer Schul-Adresse.",
            "Du siehst nie einzelne Schülerinnen und Schüler anderer Schulen, keine Termine und keine Nachrichten.",
          ],
          link: { href: "/datenschutz#ds-wer-sieht-was", text: "Datenschutz: Wer sieht was" },
        },
        {
          id: "ansicht-als",
          frage: "Was macht „Ansicht als …“?",
          antwort: [
            "Damit siehst du die App so, wie eine Schülerin, eine Lehrperson oder die Verwaltung sie sieht. Das geht nur mit erfundenen Testpersonen. In ein echtes Konto kann sich niemand hineinschalten, auch der Plattform-Admin nicht.",
          ],
          link: { href: "/plattform", text: "Zu den Schulen" },
        },
        {
          id: "plattform-daten",
          frage: "Wo stelle ich meine eigenen Daten ein?",
          antwort: ["Unter „Profil & Privatsphäre“. Dort kannst du auch alles löschen, was der Prototyp auf diesem Gerät gespeichert hat."],
          link: { href: "/profil#daten", text: "Meine Daten" },
        },
      ],
    },
  ]
}

function gruppenFuer(ansicht: Ansicht, d: Daten, tab: (href: string) => boolean): Gruppe[] {
  if (ansicht === "plattform") return [tutorAnmeldungFragen(d, "pruefen"), ...plattformFragen()]
  if (ansicht === "schuladmin") return [tutorAnmeldungFragen(d, "pruefen"), ...adminFragen(d)]
  if (ansicht === "sv") return [tutorAnmeldungFragen(d, "pruefen")]
  if (ansicht === "lehrperson") return tab("/lehrer/kurse") ? [lehrerBlattFragen(d), ...lehrerFragen(d)] : [lehrerBlattFragen(d)]
  // Ohne Buchen in der App: Termine laufen über Teams, Förderkurse und Chat sind aus
  const schueler = tab("/buchungen")
    ? schuelerFragen(d).map((g) => (g.titel === "Tutor werden" ? tutorAnmeldungFragen(d, "selbst") : g))
    : [teamsFragen(d), tutorAnmeldungFragen(d, "selbst"), ...schuelerFragen(d).filter((g) => g.titel === "Privatsphäre und Daten")]
  if (ansicht !== "tutor") return schueler
  // Als Tutorin gibt es „Tutor werden“ nicht mehr, dafür die Tutor-Fragen ganz oben
  return [tutorFragen(d), ...schueler.filter((g) => g.titel !== "Tutor werden")]
}

// ---------------------------------------------------------------------------
// Neue Fragen: Nachhilfe über Teams, Tutor-Anmeldung mit Blatt, Lehrpersonen
// ---------------------------------------------------------------------------

function teamsFragen(d: Daten): Gruppe {
  const k = d.plattform.kontakt
  return {
    titel: "Nachhilfe finden",
    fragen: [
      {
        id: "finden",
        frage: "Wie finde ich jemanden, der mir hilft?",
        antwort: [
          "Unter „Tutoren“ stehen alle, die gerade Nachhilfe geben: mit Fächern, Klasse und den Zeiten, zu denen sie können. Oben filterst du nach Fach.",
          "Die Nachhilfe ist kostenlos. Schülerinnen und Schüler helfen einander freiwillig.",
        ],
        link: { href: "/tutoren", text: "Zu den Tutoren" },
      },
      {
        id: "teams",
        frage: "Wie schreibe ich einer Tutorin oder einem Tutor?",
        antwort: [
          "Auf jeder Karte gibt es den Knopf „In Teams schreiben“. Er öffnet Microsoft Teams und hat die richtige Person schon ausgewählt. Am Handy geht das am besten mit der Teams-App.",
          "Schreib kurz, in welchem Fach du Hilfe brauchst und wann du Zeit hast. Den Termin macht ihr euch dann selbst aus.",
        ],
        link: { href: "/tutoren", text: "Tutoren ansehen" },
      },
      {
        id: "wo",
        frage: "Wo und wie lange findet die Nachhilfe statt?",
        antwort: ["Das macht ihr euch aus: in der Schule (zum Beispiel in der Bibliothek nach dem Unterricht) oder online über einen Teams-Anruf. Eine Stunde pro Woche ist ein guter Anfang."],
        link: { href: "/tutoren", text: "Wer hat wann Zeit?" },
      },
      {
        id: "problem",
        frage: "Es gibt ein Problem mit einer Person. Was kann ich tun?",
        antwort: [
          `Schreib der Schülervertretung oder direkt ${k.name} (${k.klasse}) in Teams. Die Person kann pausiert werden, bis alles geklärt ist. In Teams kannst du jemanden auch blockieren.`,
          "Sprich auch mit einer Lehrperson, der du vertraust. Wenn es dir nicht gut geht: Rat auf Draht, Telefon 147.",
        ],
        link: { href: "/hilfe#kontakt", text: "Kontakt" },
      },
    ],
  }
}

function tutorAnmeldungFragen(d: Daten, wer: "selbst" | "pruefen"): Gruppe {
  const ab = d.plattform.tutorAbStufe
  const fragen: Frage[] =
    wer === "selbst"
      ? [
          {
            id: "tutor-werden",
            frage: "Wie werde ich selbst Tutorin oder Tutor?",
            antwort: [
              `Ab der ${ab}. Klasse: Unter „Tutor werden“ wählst du deine Fächer, trägst je Fach deine Lehrperson ein und schreibst ein paar Sätze über dich. Alles wird sofort gespeichert, du kannst also jederzeit aufhören und später weitermachen.`,
              "Mit „Speichern“ bekommst du für jede Lehrperson ein Blatt als PDF. Hat deine Lehrperson ein Konto in der App, kann sie gleich dort unterschreiben. Sonst: ausdrucken, unterschreiben lassen, ein Foto davon hochladen. Dann „Senden“, und die Schülervertretung gibt dich frei.",
            ],
            link: { href: "/tutor-werden", text: "Tutor werden" },
          },
          {
            id: "blatt-mehrere",
            frage: "Ich habe in zwei Fächern dieselbe Lehrperson. Brauche ich zwei Blätter?",
            antwort: ["Nein. Stehen mehrere Fächer bei derselben Lehrperson, kommen sie auf ein gemeinsames Blatt. Du bekommst also so viele Blätter, wie du verschiedene Lehrpersonen hast."],
            link: { href: "/tutor-werden", text: "Zu meinen Blättern" },
          },
          {
            id: "drucker",
            frage: "Ich habe keinen Drucker. Was jetzt?",
            antwort: ["Drucken kannst du in der Schule (frag im Sekretariat oder in der Bibliothek). Die Lehrperson unterschreibt auf Papier, danach machst du einfach ein Foto mit dem Handy."],
            link: { href: "/tutor-werden", text: "PDF herunterladen" },
          },
          {
            id: "hochladen",
            frage: "Wie lade ich das unterschriebene Blatt hoch?",
            antwort: [
              "Bei jedem Blatt auf „Unterschrieben hochladen“. Am Handy kannst du direkt ein Foto machen: Blatt flach hinlegen, gutes Licht, ganzes Blatt im Bild. Ein PDF vom Scanner geht auch (bis 1,2 MB).",
              "„Senden“ geht, sobald für jedes Blatt etwas hochgeladen ist.",
            ],
            link: { href: "/tutor-werden", text: "Zum Hochladen" },
          },
          {
            id: "dauer",
            frage: "Wie lange dauert die Freigabe?",
            antwort: ["Meist ein paar Schultage. Du bekommst Bescheid bei der Glocke. Hat die Schülervertretung eine Rückfrage, steht sie bei „Tutor werden“, und du kannst gleich dort antworten."],
            link: { href: "/tutor-werden", text: "Meine Anmeldung" },
          },
        ]
      : [
          {
            id: "pruefen",
            frage: "Wie prüfe ich eine Tutor-Anmeldung?",
            antwort: [
              "Unter „Freigaben“ stehen alle Anmeldungen, bei denen die unterschriebenen Blätter gesendet sind. Tippe auf ein Blatt, um es groß zu sehen: Stimmen Name und Fach, und ist die Unterschrift da?",
              `Dann „Freigeben“. Ist etwas unklar, „Rückfrage“. Passt es nicht, „Ablehnen“ mit einem der vorbereiteten Sätze. Nachhilfe geben darf man ab der ${ab}. Klasse; jüngere Anmeldungen sind markiert.`,
            ],
            link: { href: "/sv", text: "Zu den Freigaben" },
          },
          {
            id: "pausieren",
            frage: "Wie pausiere ich eine Tutorin oder einen Tutor?",
            antwort: ["Unter „Freigaben“ → „Tutorinnen und Tutoren“ bei der Person auf „Pausieren“. Eine Begründung ist Pflicht, die Person liest sie. Mit „Pause beenden“ ist sie wieder sichtbar."],
            link: { href: "/sv", text: "Zu den Freigaben" },
          },
          {
            id: "stufen",
            frage: "Warum sehe ich manche Anmeldungen erst später?",
            antwort: [
              "Eine Anmeldung hat zwei Stufen: Zuerst erstellt jemand die Blätter (noch nichts zu tun), dann lädt die Person die unterschriebenen Blätter hoch und sendet. Wer in welcher Stufe Bescheid bekommt, stellt der Plattform-Admin ein. Standard: In der ersten Stufe nur er, in der zweiten alle, die freigeben.",
            ],
            link: { href: "/sv", text: "Zu den Freigaben" },
          },
        ]
  return { titel: wer === "selbst" ? "Tutor werden" : "Tutor-Anmeldungen prüfen", fragen }
}

function lehrerBlattFragen(d: Daten): Gruppe {
  const k = d.plattform.kontakt
  return {
    titel: "Unterschrift und Nachhilfe",
    fragen: [
      {
        id: "unterschrift",
        frage: "Eine Schülerin bringt mir ein Blatt zum Unterschreiben. Was bestätige ich?",
        antwort: [
          "Nur, dass die Person in den angekreuzten Fächern gut genug ist, um Jüngeren zu helfen. Kreuzen Sie die passenden Fächer an und unterschreiben Sie.",
          "Für die Nachhilfe selbst sind Sie nicht verantwortlich. Die Schülerinnen und Schüler organisieren sie selbst über Teams.",
        ],
        link: { href: "/lehrer", text: "Zur Startseite" },
      },
      {
        id: "genannt",
        frage: "Wo sehe ich, wer mich auf einem Blatt genannt hat?",
        antwort: ["Auf Ihrer Startseite. Ist dort ein Blatt hochgeladen, das Sie nicht unterschrieben haben, geben Sie bitte kurz Bescheid."],
        link: { href: "/lehrer", text: "Zur Startseite" },
      },
      {
        id: "klassen",
        frage: "Wie kann ich helfen, dass mehr Schülerinnen und Schüler davon erfahren?",
        antwort: [`Ein Satz in der Stunde reicht: Wer Hilfe braucht, findet sie auf der Nachhilfe-Seite der SV. Wer ab der ${d.plattform.tutorAbStufe}. Klasse selbst helfen möchte, kann sich dort anmelden. Bei Fragen: ${k.name} über Teams.`],
        link: { href: "/lehrer/tutoren", text: "Tutoren-Übersicht" },
      },
    ],
  }
}

const ansichtText: Record<Ansicht, string> = {
  schueler: "Schülerinnen und Schüler",
  sv: "Mitglied der Schülervertretung",
  tutor: "Tutorinnen und Tutoren",
  lehrperson: "Lehrpersonen",
  schuladmin: "die Verwaltung",
  plattform: "den Plattform-Admin",
}

// ---------------------------------------------------------------------------
// Der Screen
// ---------------------------------------------------------------------------

export function HilfeScreen() {
  const { ansicht, daten: d, tab } = useAnsicht()
  const [suche, setSuche] = useState("")
  const suchId = useId()
  const gruppen = gruppenFuer(ansicht, d, tab)
  // Umlaute in jeder Schreibweise (z. B. „loeschen“ findet „löschen“)
  const passt = (f: Frage) => passtZu(`${f.frage} ${f.antwort.join(" ")} ${f.link.text}`, suche)
  const treffer = gruppen.map((g) => ({ ...g, fragen: g.fragen.filter(passt) })).filter((g) => g.fragen.length > 0)
  const anzahl = treffer.reduce((s, g) => s + g.fragen.length, 0)
  const gesamt = gruppen.reduce((s, g) => s + g.fragen.length, 0)

  // Zwei Spalten erst, wenn der Inhalt selbst breit genug ist (mit offener Seitenleiste ist er bei 1024 px schmal)
  return (
    <div className="@container grid grid-cols-1 gap-gross">
    <ProblemeKarte />
    {d.plattform.bot.an ? (
      <section aria-labelledby="bot-titel" className="grid grid-cols-1 gap-3">
        <div className="grid grid-cols-1 gap-0.5">
          <h2 id="bot-titel" className="font-heading text-h2">
            Frag den Hilfe-Bot
          </h2>
          <p className="text-small text-muted-foreground">Er kennt die ganze Seite und versteht auch Tippfehler und Umgangssprache. Er läuft nur in deinem Browser.</p>
        </div>
        <HilfeBot />
      </section>
    ) : null}
    <NochmalAnsehen />
    <div className="grid grid-cols-1 gap-gross @3xl:grid-cols-[minmax(0,1fr)_20rem] @3xl:items-start">
      <div className="grid min-w-0 grid-cols-1 gap-klein">
        <h2 className="font-heading text-h2">Häufige Fragen</h2>
        <div className="grid grid-cols-1 gap-2">
          <label htmlFor={suchId} className="text-label text-muted-foreground uppercase">
            Fragen durchsuchen
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id={suchId}
              type="search"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
              placeholder="zum Beispiel: absagen, Warteliste, löschen"
              autoComplete="off"
              className="h-12 rounded-tile pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden"
            />
            {suche ? (
              <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1" aria-label="Suche leeren" onClick={() => setSuche("")}>
                <X />
              </Button>
            ) : null}
          </div>
          <p className="text-small text-muted-foreground" role="status">
            {suche.trim() === "" ? `${gesamt} Fragen für ${ansichtText[ansicht]}.` : anzahl === 0 ? "Keine passende Frage gefunden." : `${anzahl} von ${gesamt} Fragen ${anzahl === 1 ? "passt" : "passen"}.`}
          </p>
        </div>

        {anzahl === 0 ? (
          <Leer icon={SearchX} titel="Dazu steht hier noch nichts" text="Versuch es mit einem anderen Wort, oder frag direkt nach. Rechts steht, an wen du dich wenden kannst.">
            <Button type="button" variant="outline" onClick={() => setSuche("")}>
              Alle Fragen zeigen
            </Button>
          </Leer>
        ) : (
          treffer.map((g, i) => (
            <Erscheinen as="section" key={g.titel} aria-labelledby={`${suchId}-gruppe-${i}`} className="grid grid-cols-1 gap-2.5">
              <h2 id={`${suchId}-gruppe-${i}`} className="px-1 font-heading text-h3">
                {g.titel}
              </h2>
              <ul className="grid grid-cols-1 gap-2.5">
                {g.fragen.map((f) => (
                  <li key={f.id}>
                    <details className="group rounded-card bg-card shadow-weich ring-1 ring-linie/70 transition-shadow open:shadow-schwebend/50">
                      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 font-bold outline-none transition-colors hover:bg-vertieft/45 focus-visible:ring-3 focus-visible:ring-ring/50 md:px-5 [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">{f.frage}</span>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-vertieft text-muted-foreground transition-colors group-open:bg-marke-hell group-open:text-marke-tief [summary:hover_&]:text-foreground">
                          <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
                        </span>
                      </summary>
                      <div className="grid grid-cols-1 gap-3 px-4 pb-4 md:px-5 md:pb-5">
                        <div className="grid max-w-[68ch] grid-cols-1 gap-2 leading-[1.6] text-foreground/90">
                          {f.antwort.map((absatz) => (
                            <p key={absatz}>{absatz}</p>
                          ))}
                        </div>
                        <Button asChild variant="secondary" className="w-fit">
                          <Link href={f.link.href}>
                            {f.link.text}
                            <ArrowRight />
                          </Link>
                        </Button>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </Erscheinen>
          ))
        )}
      </div>

      <KontaktKarte />
    </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Kontakt
// ---------------------------------------------------------------------------

/** Einführung, kurze Führung und die Anleitung zum Installieren: jederzeit noch einmal */
function NochmalAnsehen() {
  const router = useRouter()
  const { bereich } = useAnsicht()
  const karten = [
    { icon: Sparkles, titel: "Einführung", text: "Die Begrüßung in sechs Schritten, zum Durchblättern.", knopf: "Noch einmal ansehen", href: "/willkommen" },
    ...(bereich === "student" ? [{ icon: Route, titel: "Kurze Führung", text: "Zeigt dir die wichtigsten Stellen direkt in der App.", knopf: "Führung starten", href: null }] : []),
    { icon: Smartphone, titel: "Als App", text: "Die Seite auf den Startbildschirm legen, mit Bildern.", knopf: "Anleitung öffnen", href: "/app-installieren" },
  ]
  return (
    // Spalten nach der Breite des Inhalts, nicht des Fensters: Neben der Seitenleiste (Tablet) passten die Knöpfe sonst nicht in die Karten
    <div className="@container">
    <section aria-label="Einführung und Anleitungen" className="grid grid-cols-1 gap-klein @xl:grid-cols-2 @4xl:grid-cols-3">
      {karten.map((k) => (
        <div key={k.titel} className="flex items-start gap-3 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-marke-hell text-marke-tief">
            <k.icon className="size-5" aria-hidden="true" />
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-2">
            <div>
              <h2 className="font-heading text-h3">{k.titel}</h2>
              <p className="text-small text-muted-foreground">{k.text}</p>
            </div>
            {k.href ? (
              <Button asChild variant="outline" size="sm" className="justify-self-start">
                <Link href={k.href}>{k.knopf}</Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="justify-self-start"
                onClick={() => {
                  setTourGesehen(false)
                  router.push("/")
                }}
              >
                {k.knopf}
              </Button>
            )}
          </div>
        </div>
      ))}
    </section>
    </div>
  )
}

/** Ganz oben: An wen man sich bei Problemen wendet (Plattform-Admin, über Teams) */
function ProblemeKarte() {
  const { daten: d, ansicht } = useAnsicht()
  const k = d.plattform.kontakt
  const sie = ansicht === "lehrperson"
  return (
    // Nebeneinander erst, wenn die Karte selbst breit genug ist (am Tablet neben der Seitenleiste ist sie schmal)
    <section id="kontakt" aria-labelledby="kontakt-titel" className="@container scroll-mt-24 overflow-hidden rounded-card bg-card shadow-weich ring-2 ring-marke/30">
      <div className="flex flex-col gap-4 p-5 @xl:flex-row @xl:items-center md:p-6">
        <PersonAvatar id="bastian-klaus" size="xl" className="@max-xl:hidden" />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
          <p className="flex items-center gap-1.5 text-label text-marke uppercase dark:text-marke-tief">
            <LifeBuoy className="size-4" aria-hidden="true" />
            Probleme oder Fragen?
          </p>
          <h2 id="kontakt-titel" className="font-heading text-h2">
            {sie ? `Schreiben Sie ${k.name}` : `Schreib ${k.name}`}
          </h2>
          <p className="text-muted-foreground">
            {k.name} ({k.klasse}) ist in der Schülervertretung und kümmert sich um diese Seite. Am schnellsten {sie ? "erreichen Sie ihn" : "erreichst du ihn"} über <b>Microsoft Teams</b>: Der Knopf öffnet
            gleich den Chat.
          </p>
        </div>
        <TeamsKnopf email={k.email} name={k.name} text={sie ? "Guten Tag, ich habe eine Frage zur Nachhilfe-Seite:" : `Hallo ${k.name.split(" ")[0]}, ich habe eine Frage zur Nachhilfe-Seite:`} size="lg" className="shrink-0" />
      </div>
    </section>
  )
}

function KontaktKarte() {
  const { bereich, daten: d } = useAnsicht()
  const kontakt = d.einstellungen.datenschutz.kontakt

  return (
    <aside aria-label="Datenschutz und Notfall" className="grid grid-cols-1 gap-klein @3xl:sticky @3xl:top-24">
      <section className="grid grid-cols-1 gap-2 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70">
        <h2 className="flex items-center gap-2 font-heading text-h3">
          <Mail className="size-5 text-marke" aria-hidden="true" />
          Fragen zum Datenschutz
        </h2>
        <p className="text-small font-bold wrap-anywhere">{kontakt}</p>
        <p className="text-small text-muted-foreground">Im Prototyp eine erfundene Adresse. Die echte legt die Schule vor dem Start fest.</p>
        <Link href="/datenschutz" className="-mb-2 inline-flex min-h-10 w-fit items-center rounded-[8px] text-small font-bold text-marke-tief underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          Datenschutz-Info lesen
        </Link>
      </section>

      <Hinweis art="achtung" titel="Diese App ist nicht für dringende Probleme da">
        {bereich === "student" ? (
          <>
            <p>Nachrichten hier liest niemand sofort. Wenn es dir nicht gut geht oder etwas Schlimmes passiert ist: Sprich mit einer Lehrperson, der du vertraust.</p>
            <p className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                Oder ruf <b>Rat auf Draht</b> an: Telefon <b>147</b>. Das ist die Notrufnummer für Kinder und Jugendliche in Österreich, kostenlos, anonym und rund um die Uhr erreichbar.
              </span>
            </p>
          </>
        ) : (
          <p>
            Nachrichten hier liest niemand sofort. Wenn es einer Schülerin oder einem Schüler nicht gut geht, gelten die üblichen Wege der Schule. Kinder und Jugendliche erreichen{" "}
            <b>Rat auf Draht</b> unter der Telefonnummer <b>147</b>, kostenlos, anonym und rund um die Uhr.
          </p>
        )}
      </Hinweis>
    </aside>
  )
}
