// Die drei Rechtsseiten als Text: Datenschutz, Cookies, Impressum.
// Bewusst ohne "use client": Der Text wird auf dem Server gezeichnet. Nur die kleinen Teile, die den
// Speicher im Browser lesen (Fristen der Schule, was auf dem Gerät liegt), kommen aus `rechtstext.tsx`.
//
// Grundsatz für alle Texte hier: Nichts über einen echten Betreiber erfinden. Was die Schule noch
// festlegen muss, steht in einem markierten Kasten („Vor dem Start festzulegen“ / „Noch zu klären“).
// Was HEUTE im Prototyp gilt, steht getrennt von dem, was für die echte App geplant ist.

import Link from "next/link"
import { Database, Download, EyeOff, IdCard, Megaphone, ShieldCheck, SlidersHorizontal, UserRoundCog } from "lucide-react"

import { Hinweis } from "@/components/bausteine"
import {
  Abschnitt,
  GeraeteSpeicher,
  Heute,
  HeuteSpaeter,
  MeineKenntnisnahme,
  NurPrototyp,
  Offen,
  Punkte,
  Rechtstext,
  SchulWert,
  SpeicherName,
  Tabelle,
  WerbungKapitel,
  WerbungStand,
  type Kapitel,
} from "@/components/screens/rechtstext"
import { Button } from "@/components/ui/button"
import { ECHT } from "@/lib/fassung"
import { DATENSCHUTZ_VERSION } from "@/lib/modell"

/**
 * Kapitel-Liste mit laufender Nummer; `ohne` nennt Einträge ohne Nummer (Zusammenfassung).
 * Jede Sprungmarke bekommt das Kürzel der Seite davor ("ds-werbung"): Seiten bleiben beim Wechseln im
 * Hintergrund bestehen, deshalb darf es dieselbe Marke nicht auf zwei Seiten geben.
 */
function nummeriere(seite: string, liste: [id: string, titel: string][], ohne: string[] = []): Kapitel[] {
  let nr = 0
  return liste.map(([id, titel]) => (ohne.includes(id) ? { id: `${seite}-${id}`, titel } : { id: `${seite}-${id}`, titel, nr: ++nr }))
}

function Stand() {
  return (
    <p className="px-1 text-small text-muted-foreground">
      Stand: <span className="font-bold text-foreground">{DATENSCHUTZ_VERSION}</span> · {ECHT ? "Nachhilfe" : "Design-Prototyp"} der Schülervertretung der CHS Villach
    </p>
  )
}

// ---------------------------------------------------------------------------
// Datenschutz
// ---------------------------------------------------------------------------

const dsKapitel = nummeriere(
  "ds",
  [
    ["kurz", "Das Wichtigste in fünf Punkten"],
    ["was", "Was ist das hier?"],
    ["verantwortlich", "Wer ist verantwortlich?"],
    ["daten", "Welche Daten wir verarbeiten"],
    ["grundlage", "Wozu und auf welcher Grundlage"],
    ["wer-sieht-was", "Wer sieht was"],
    ["teams", "Kontakt über Microsoft Teams"],
    ["tutor-blatt", "Tutor werden und das Blatt der Lehrperson"],
    ["statistik", "Anonyme Statistik"],
    ["session-raum", "Session-Raum (nur wenn eingeschaltet)"],
    ["nachrichten", "Nachrichten in der App (nur wenn eingeschaltet)"],
    ["werbung", "Werbung"],
    ["dauer", "Wie lange wir speichern"],
    ["unter-14", "Wenn du noch nicht 14 bist"],
    ["rechte", "Deine Rechte"],
    ["beschwerde", "Beschwerde"],
    ["speicher", "Cookies und Speicher im Browser"],
    ["sicherheit", "Sicherheit"],
    ["aenderungen", "Änderungen an diesem Text"],
  ],
  ["kurz"]
)

const ds = (id: string) => dsKapitel.find((k) => k.id === `ds-${id}`)!

const fuenfPunkte = [
  {
    icon: IdCard,
    farbe: "bg-lila text-marke-tief",
    titel: "Nur das Nötige",
    text: "Dein Name und deine Klasse kommen vom Schulkonto. Kein Geburtsdatum, keine Adresse, keine Telefonnummer, keine Noten.",
  },
  {
    icon: SlidersHorizontal,
    farbe: "bg-himmel text-[#1f5d99]",
    titel: "Du bestimmst, was andere sehen",
    text: "Freiwilliges wie Profilfoto, Tutor-Profil, Online-Status oder Lesebestätigung ist aus, bis du es einschaltest.",
  },
  {
    icon: EyeOff,
    farbe: "bg-minze text-gut-text",
    titel: "Niemand liest mit",
    text: "Ihr schreibt euch über Microsoft Teams. Die App speichert davon nichts und kann nichts davon lesen.",
  },
  {
    icon: Megaphone,
    farbe: "bg-pfirsich text-cta-tief",
    titel: "Kein Tracking",
    text: "Keine Cookies, keine fremden Statistik-Programme, keine Werbung. Gezählt wird nur anonym, damit wir die Seite verbessern können, und du kannst es ausschalten.",
  },
  {
    icon: Download,
    farbe: "bg-butter text-[#7a5a00]",
    titel: "Ansehen, mitnehmen, löschen",
    text: "Unter „Profil & Privatsphäre“ siehst du alles, was über dich gespeichert ist, und kannst es als Datei holen oder löschen lassen.",
  },
]

export function DatenschutzText() {
  return (
    <Rechtstext kapitel={dsKapitel}>
      <Stand />
      <Abschnitt {...ds("kurz")}>
        <ol className="grid grid-cols-1 gap-3">
          {fuenfPunkte.map((p, i) => (
            <li key={p.titel} className="flex gap-3.5">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground ${p.farbe}`}>
                <p.icon className="size-5" aria-hidden="true" />
              </span>
              <span className="grid grid-cols-1 gap-0.5">
                <span className="font-bold">
                  {i + 1}. {p.titel}
                </span>
                <span className="text-muted-foreground">{p.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <NurPrototyp>
          <Hinweis art="achtung" titel="Das hier ist noch ein Prototyp">
            <p>
              Alle Personen und Daten in dieser App sind erfunden. Dieser Text beschreibt, wie die echte App geplant ist. Wo die Schule noch etwas entscheiden muss, steht ein gelber Kasten.
              Was heute schon gilt, steht in einem grünen Kasten.
            </p>
          </Hinweis>
        </NurPrototyp>
      </Abschnitt>

      <Abschnitt {...ds("was")}>
        <p>
          „Nachhilfe“ ist eine App der Schülervertretung der CHS Villach. Schülerinnen und Schüler finden darin Tutorinnen und Tutoren aus der eigenen Schule und schreiben ihnen über
          Microsoft Teams. Wer selbst helfen will, meldet sich als Tutorin oder Tutor an; die Lehrperson bestätigt das mit ihrer Unterschrift, die Schülervertretung gibt frei.
        </p>
        <HeuteSpaeter
          heute={
            <>
              <p>Du siehst einen Design-Prototyp. Alle Namen, Termine und Nachrichten sind ausgedacht. Es gibt keine Anmeldung und keine Datenbank.</p>
              <p>
                Was du anklickst oder eintippst, bleibt im Speicher deines Browsers auf diesem Gerät. Der Server liefert nur die Seiten aus. Er erfährt dabei, welche Seite du aufrufst (wie
                jeder Webserver), aber nichts von dem, was du eintippst oder einstellst.
              </p>
              <p>
                Genau nachsehen und alles löschen kannst du unter <Link href="/cookies">Cookies und Speicher</Link>.
              </p>
            </>
          }
          spaeter={
            <>
              <p>Du meldest dich mit deinem Schulkonto an. Deine Daten liegen dann auf einem Server, damit du sie auf jedem Gerät hast.</p>
              <p>Dieser Text wird vor dem Start fertig gemacht, von der Schule geprüft und dir beim ersten Anmelden gezeigt.</p>
            </>
          }
        />
      </Abschnitt>

      <Abschnitt {...ds("verantwortlich")}>
        <Heute>
          <p>
            Heute verarbeitet niemand Daten von dir auf einem Server. Der Prototyp wurde von Bastian Klaus für die Schülervertretung der CHS Villach entwickelt. Mehr dazu steht im{" "}
            <Link href="/impressum">Impressum</Link>.
          </p>
        </Heute>
        <p>
          Sobald echte Daten verarbeitet werden, muss hier stehen, wer dafür verantwortlich ist und wen du fragen kannst. Das steht noch nicht fest. Wir erfinden hier nichts, sondern
          schreiben auf, was fehlt:
        </p>
        <Offen wer="Direktion, gemeinsam mit der Schul-IT und der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Wer ist die verantwortliche Stelle (Name, Anschrift, Kontakt)?</li>
            <li>Wer ist die oder der Datenschutzbeauftragte, und wie erreichst du sie oder ihn?</li>
            <li>Wer betreibt den Server, in welchem Land steht er, und welcher Vertrag regelt das?</li>
            <li>
              An welche Adresse schickst du Fragen zum Datenschutz? Im Prototyp steht dafür der Platzhalter <SchulWert was="kontakt" /> (eine erfundene Adresse, dort kommt nichts an).
            </li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("daten")}>
        <p>Die App braucht wenig. Diese Tabelle zeigt, was die echte App speichern soll, wozu, und wer es zu sehen bekommt.</p>
        <Tabelle
          titel="Daten, Zweck und Sichtbarkeit in der echten App"
          kopf={["Daten", "Wozu", "Wer sieht es"]}
          zeilen={[
            [
              "Name und Klasse",
              "Damit klar ist, mit wem man lernt. Beides kommt vom Schulkonto, du tippst es nicht ein.",
              "Mitschülerinnen und Mitschüler sehen dich als „Lena M.“ (einstellbar) und deine Klasse (abschaltbar). Tutorinnen und Tutoren stehen mit vollem Namen in der Suche. Lehrpersonen und Verwaltung sehen den vollen Namen.",
            ],
            ["Rolle (Schüler, Tutor, Lehrperson, Verwaltung)", "Damit du die richtigen Seiten siehst.", "Die Verwaltung. Im Chat sehen andere, ob du Schülerin, Tutorin, Lehrperson oder Verwaltung bist, damit klar ist, mit wem sie schreiben."],
            [
              "E-Mail-Adresse des Schulkontos",
              "Damit „In Teams schreiben“ den Chat mit der richtigen Person öffnet. Sie kommt vom Schulkonto, du tippst sie nicht ein.",
              "Bei Tutorinnen und Tutoren alle, die auf „In Teams schreiben“ tippen (die Adresse steckt im Link zu Teams). Sonst nur Verwaltung, Schülervertretung und Plattform-Admin.",
            ],
            ["„14 oder älter: ja oder nein“", "Damit klar ist, ob deine Eltern zustimmen müssen. Kein Geburtsdatum.", "Die Verwaltung."],
            [
              "Tutor-Profil: Fächer, Sprachen, Beschreibung, freie Zeiten",
              "Damit dich andere finden und buchen können. Freiwillig: Du legst es selbst an und kannst es pausieren oder zurückgeben.",
              "Alle angemeldeten Personen deiner Schule.",
            ],
            [
              "Profilfoto (für Tutorinnen und Tutoren Pflicht, sonst empfohlen)",
              "Damit man dich wiedererkennt und weiß, wen man zur Nachhilfe trifft. Lädst du eins hoch, erscheint es überall statt deiner Figur. Wer Nachhilfe gibt, braucht ein echtes Foto von sich: Die Schülervertretung sieht es sich bei der Freigabe an und kann ein Tutor-Profil pausieren, bis eines da ist. Alle anderen können es jederzeit entfernen oder ausblenden.",
              "Alle angemeldeten Personen deiner Schule, überall, wo dein Name steht.",
            ],
            ["Avatar (gezeichnete Figur)", "Damit man dich auch ohne Foto wiedererkennt. Sie erscheint, solange du kein Foto hast oder die Schule Fotos ausschaltet.", "Alle angemeldeten Personen deiner Schule."],
            [
              "Termine: Fach, Tag, Uhrzeit, Ort, Status, auf Wunsch ein Thema",
              "Buchen, erinnern, und die Stunden für das Zertifikat zählen.",
              "Du und die andere Person des Termins. Die Verwaltung für Organisation und Streitfälle.",
            ],
            [
              "Grund einer Absage",
              "Damit die andere Person Bescheid weiß. Du wählst aus einer festen Liste, es gibt kein Textfeld.",
              "Nur die andere Person des Termins. Die Verwaltung sieht den Grund nicht, nur ob rechtzeitig oder kurzfristig abgesagt wurde.",
            ],
            ["Rückmeldung „Hat es stattgefunden?“", "Damit nur echte Stunden gezählt werden.", "Du und die andere Person. Die Verwaltung nur, wenn sich eure Antworten widersprechen."],
            ["Nachrichten", "Damit ihr euch absprechen könnt.", "Nur die zwei Personen der Unterhaltung. Eine gemeldete Nachricht zusätzlich die Verwaltung (nur diese eine)."],
            ["Anmeldungen zu Förderkursen (nur wenn die Schule Förderkurse einblendet; an der CHS derzeit aus)", "Plätze vergeben und die Warteliste führen.", "Die Lehrperson des Kurses und die Verwaltung."],
            [
              "Anmeldung als Tutorin oder Tutor: Fächer, dein Text über dich, die Lehrperson je Fach",
              "Damit du freigegeben werden kannst.",
              "Solange das Blatt noch fehlt: nur du, der Plattform-Admin und die Lehrperson, die du auf dem Blatt nennst (nur ihr Blatt). Nach dem Senden: wer freigibt (Schülervertretung und Verwaltung, die Schule kann das ändern).",
            ],
            [
              "Unterschriebenes Blatt der Lehrperson (Foto oder PDF)",
              "Als Nachweis, dass deine Lehrperson einverstanden ist.",
              "Du, und wer freigibt. Die Lehrperson sieht nur die Blätter, die auf ihren Namen ausgestellt sind.",
            ],
            [
              "Pause mit Begründung (Tutor-Profil oder Konto)",
              "Damit du weißt, warum etwas pausiert ist und an wen du dich wenden kannst.",
              "Du, und wer pausieren darf (Schülervertretung, Verwaltung, Plattform-Admin).",
            ],
            ["Deine Privatsphäre-Einstellungen", "Damit deine Wahl auf jedem Gerät gilt.", "Nur du. Auch bei einer Auskunft sieht die Verwaltung sie nicht."],
            [
              "Deine Einwilligungen: Name und Klasse zeigen (nötig), Profilbild zeigen, anonyme Statistik (beide freiwillig), mit Datum",
              "Damit die App nur tut, was du erlaubt hast, und die Schule das nachweisen kann.",
              "Du und die Verwaltung.",
            ],
            [
              "Anonyme Zähler (nur mit deiner Zustimmung): je Tag, wie oft eine Seite geöffnet oder ein Knopf gedrückt wurde",
              "Damit die Schülervertretung sieht, was gebraucht wird und wo Tutoren fehlen.",
              "Der Plattform-Admin, als Summen. Es steht nicht dabei, von wem ein Klick kam.",
            ],
            [
              "Zeiten im Session-Raum (betreten, verlassen)",
              "Nur um einen Streit zu klären, ob ein Online-Termin stattgefunden hat.",
              "Du selbst unter „Meine Daten“ (nur deine eigene Zeit). Die Verwaltung nur in einem offenen Klärungsfall.",
            ],
            [
              "Neuigkeiten der Schülervertretung (Text und Bilder, die der Plattform-Admin an alle schickt)",
              "Damit alle Neuerungen und wichtige Infos zur App bekommen.",
              "Alle Angemeldeten deiner Schule, oder nur die Rollen, an die sie geht. Ob du eine Neuigkeit schon gelesen hast, siehst nur du.",
            ],
            ["Benachrichtigungen (die Glocke)", "Damit du mitbekommst, was sich bei deinen Terminen, Kursen und Anfragen tut.", "Nur du."],
            [
              "Meldungen und Blockierungen",
              "Damit die Verwaltung eine gemeldete Nachricht prüfen kann und damit eine Blockierung hält.",
              "Meldung: du und die Verwaltung. Blockierung: nur du. Die andere Person merkt nur, dass sie dir nicht mehr schreiben kann.",
            ],
            [
              "Datenanfragen: Art, Zeitpunkt, Antwort der Verwaltung und wie geprüft wurde, dass die Anfrage von dir kommt",
              "Damit du eine Antwort bekommst und die Schule nachweisen kann, dass sie rechtzeitig geantwortet hat.",
              "Du und die Verwaltung. Du liest dabei nur, dass geprüft wurde. Auf welchem Weg, steht bei der Verwaltung.",
            ],
            ["Protokoll der Verwaltung", "Damit nachvollziehbar ist, wer in der Verwaltung was entschieden hat.", "Die Verwaltung."],
          ]}
        />
        <h3>Was die App nicht speichert</h3>
        <p>
          Kein Geburtsdatum, keine Adresse, keine Telefonnummer, keine Noten, keine Angaben zu Gesundheit, Religion oder Familie, kein Standort, keine Kontakte aus deinem Handy. Bitte
          schreib solche Dinge auch nicht in Textfelder.
        </p>
        <Heute>
          <p>
            Im Prototyp liegt nur das im Browser, was du selbst änderst: gewählte Ansicht, umgestaltete Avatare (samt der eigenen Kleidung, die sich die App vor einem Outfit merkt),
            hochgeladene Profilfotos (verkleinert auf 256 × 256 Pixel), Privatsphäre-Einstellungen, neue Termine, Nachrichten und Anmeldungen, die Kenntnisnahme dieser Info und das
            Farbschema. Die genaue Liste steht unter <Link href="/cookies">Cookies und Speicher</Link>.
          </p>
        </Heute>
        <Offen wer="Schul-IT und Datenschutzbeauftragte">
          <Punkte>
            <li>Welche Angaben liefert das Schulkonto bei der Anmeldung genau (Name, Klasse, sonst noch etwas)?</li>
            <li>Welche technischen Daten schreibt der Server mit (zum Beispiel IP-Adresse und Zeitpunkt), wozu, und wie lange?</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("grundlage")}>
        <p>
          Die Daten dienen nur einem Zweck: Nachhilfe an deiner Schule organisieren. Sie werden nicht für Noten verwendet, nicht um Personen zu bewerten und nicht für
          Werbe-Profile.
        </p>
        <Offen art="klaeren" titel="Auf welche Regel im Gesetz stützt sich die App?" wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <p>Es gibt zwei Möglichkeiten, und die Schule muss vor dem Start eine wählen:</p>
          <Punkte>
            <li>
              <b>Einwilligung:</b> Du (oder unter 14 deine Eltern) stimmst ausdrücklich zu. Dann kannst du die Zustimmung jederzeit zurücknehmen (Art. 7 Abs. 3 DSGVO).
            </li>
            <li>
              <b>Aufgabe der Schule:</b> Die Schule bietet die Nachhilfe als Teil ihrer Arbeit an. Dann brauchst du nicht zuzustimmen, kannst aber widersprechen (Art. 21 DSGVO).
            </li>
          </Punkte>
          <p>Davon hängt ab, was der Dialog beim ersten Start bedeutet. Heute ist er nur eine Kenntnisnahme: Du bestätigst, dass du die Info gelesen hast, mehr nicht.</p>
        </Offen>
        <h3>Freiwilliges schaltest du einzeln ein</h3>
        <p>Egal, wie die Schule entscheidet: Diese Dinge sind immer freiwillig. Sie sind aus, bis du sie einschaltest, und Ausschalten hat keine Nachteile.</p>
        <Punkte>
          <li>
            <b>Tutor-Profil:</b> gibt es nur, wenn du dich als Tutorin oder Tutor bewirbst. Du kannst es pausieren oder die Rolle zurückgeben.
          </li>
          <li>
            <b>Profilfoto:</b> Lädst du eins hoch, zeigt die App überall dein Foto statt deiner Figur. Entfernst du es, ist sofort wieder die Figur da. Die Schule kann
            Fotos für alle ausschalten (im Prototyp eingestellt: <SchulWert was="fotos" />
            ) und ein unpassendes Foto entfernen; dann bekommst du Bescheid. Wer noch nicht 14 ist, kann ein Foto erst mit dem Okay der Eltern hochladen.
          </li>
          <li>
            <b>Online-Status:</b> der grüne Punkt neben deinem Namen. Zusätzlich muss die Schule ihn zulassen (im Prototyp eingestellt: <SchulWert was="onlineStatus" />
            ).
          </li>
          <li>
            <b>Lesebestätigung:</b> ob andere sehen, dass du ihre Nachricht gelesen hast.
          </li>
          <li>
            <b>Gegebene Stunden auf der Tutor-Karte.</b> E-Mails verschickt die App zum Start keine: Hinweise kommen nur über die Glocke in der App.
          </li>
        </Punkte>
        <Heute>
          <p>
            Ein Profilfoto lädst du unter „Profil &amp; Privatsphäre“ oder „Dein Look“ hoch. Der Prototyp schneidet es quadratisch zu, verkleinert es auf 256 × 256 Pixel und
            speichert es nur in deinem Browser. Es geht an keinen Server: Zu sehen ist es nur auf diesem Gerät, dort aber auch in den anderen Ansichten (zum Beispiel als
            Schuladmin). Als Schuladmin kannst du es unter „Nutzer“ entfernen, so wie die Verwaltung ein unpassendes Foto entfernt.
          </p>
        </Heute>
        <Offen wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Sollen Profilfotos an der Schule erlaubt sein? (Im Prototyp sind sie erlaubt, die Verwaltung kann sie unter „Einstellungen“ ausschalten.)</li>
            <li>
              Die Foto-Pflicht für Tutorinnen und Tutoren als Regel der Schule bestätigen. Eine Pflicht kann sich nicht auf eine freiwillige Einwilligung stützen (Art. 7 Abs. 4 DSGVO):
              Die Schule müsste sie als Bedingung für die Tutor-Rolle festlegen.
            </li>
            <li>
              Gibt die Verwaltung neue Fotos vorher frei? Im Prototyp ist ein Foto sofort sichtbar. Ein unpassendes Foto kann die Verwaltung unter „Nutzer“ nachträglich
              entfernen: Die Person bekommt Bescheid, und das Protokoll hält fest, wer es war.
            </li>
            <li>Welche Regeln gelten für Fotos, zum Beispiel: nur das eigene Gesicht, keine anderen Personen darauf?</li>
          </Punkte>
        </Offen>
        <div>
          <Button asChild variant="outline">
            <Link href="/profil#privatsphaere">
              <UserRoundCog />
              Privatsphäre einstellen
            </Link>
          </Button>
        </div>
      </Abschnitt>

      <Abschnitt {...ds("wer-sieht-was")}>
        <p>Jede Rolle sieht nur, was sie für ihre Aufgabe braucht.</p>
        <Tabelle
          titel="Was jede Rolle sieht und was nicht"
          kopf={["Rolle", "Sieht", "Sieht nicht"]}
          zeilen={[
            [
              "Schülerinnen und Schüler",
              "Die Tutor-Profile der Schule, die eigenen Termine, Nachrichten und Kurse. Von anderen: den gekürzten Namen, die Klasse (wenn nicht ausgeblendet) und das Profilfoto (wenn jemand eins hochgeladen hat, sonst die Figur).",
              "Termine und Nachrichten anderer. Wer bei wem Nachhilfe nimmt.",
            ],
            [
              "Tutorinnen und Tutoren",
              "Zusätzlich: Anfragen an sie und ihre eigenen Schülerinnen und Schüler (Name, Klasse, Fach, gemeinsame Termine).",
              "Andere Termine dieser Personen, Noten, Termine anderer Tutorinnen und Tutoren.",
            ],
            [
              "Lehrpersonen",
              "Die Blätter, die auf ihren Namen ausgestellt sind (Name, Klasse, Fach). Sind Förderkurse eingeschaltet: ihre eigenen Kurse mit Anmeldungen und Warteliste.",
              "Nachhilfe-Termine, Nachrichten anderer, und wer überhaupt Nachhilfe nimmt.",
            ],
            [
              "Schülervertretung (SV-Mitglieder)",
              "Anmeldungen als Tutorin oder Tutor samt unterschriebenem Blatt, die Tutor-Profile der Schule, und den Team-Chat der Schülervertretung (wenn eingeschaltet). Jede Freigabe, Ablehnung und Pause steht mit Namen im Verlauf.",
              "Termine und Nachrichten anderer, Datenanfragen, und wer bei wem Nachhilfe nimmt.",
            ],
            [
              "Schuladmin (Verwaltung)",
              "Zum Start gibt es keine Schuladmins: Ihre Aufgaben (Konten, Datenanfragen, Zustimmung der Eltern) übernimmt der Plattform-Admin. Vergibt die Schule die Rolle später, sind Schuladmins erwachsene Mitarbeiterinnen und Mitarbeiter der Schule, und jede Entscheidung steht im Protokoll.",
              "Unterhaltungen, und wer mit wem schreibt. Den Grund einer Absage und das Thema eines Termins. Zeiten im Session-Raum, außer in einem offenen Klärungsfall.",
            ],
            [
              "Plattform-Admin",
              "Die Konten mit Name, Klasse, Rolle und Schul-Adresse, die Tutor-Anmeldungen samt Blatt, alle Pausen, Datenanfragen und die anonyme Statistik (nur Summen). Der Plattform-Admin ist selbst Schüler der CHS und Mitglied der Schülervertretung. Er vergibt die Rollen (zum Beispiel SV-Mitglied).",
              "Unterhaltungen und alles, was in Teams geschrieben wird. Wer bei wem Nachhilfe nimmt. „Ansicht als …“ zeigt nur erfundene Testpersonen, nie ein echtes Konto.",
            ],
          ]}
        />
        <Hinweis art="datenschutz" titel="Unterhaltungen bleiben privat">
          <p>
            Weder Lehrpersonen noch Verwaltung noch Plattform-Admin können Unterhaltungen öffnen. Meldest du eine Nachricht, sieht die Verwaltung genau diese eine Nachricht, deinen Grund
            und wer gemeldet hat.
          </p>
        </Hinweis>
      </Abschnitt>

      <Abschnitt {...ds("teams")}>
        <p>
          Absprachen, Termine und das Lernen selbst laufen an der CHS über <b>Microsoft Teams</b>, das ihr von der Schule ohnehin habt. Die App zeigt nur, wer in welchem Fach hilft, und
          öffnet mit „In Teams schreiben“ den Chat mit der richtigen Person.
        </p>
        <Punkte>
          <li>
            <b>Die App liest nichts mit:</b> Was ihr in Teams schreibt, kommt nie in der App an. Sie weiß auch nicht, ob du geschrieben hast oder ob jemand geantwortet hat.
          </li>
          <li>
            <b>Was beim Antippen passiert:</b> Dein Gerät öffnet einen Link zu Teams. Darin stehen die Schul-Adresse der anderen Person und ein kurzer Vorschlag für die erste Nachricht
            (zum Beispiel das Fach). Abgeschickt wird erst, wenn du in Teams selbst auf Senden tippst.
          </li>
          <li>
            <b>Für Teams gilt nicht dieser Text,</b> sondern die Regeln der Schule für Microsoft 365. Dort entscheidet die Schule, was gespeichert wird und wie lange.
          </li>
          <li>
            <b>Melden:</b> Benimmt sich jemand in Teams daneben, sag es einer Lehrperson, der Schülervertretung oder der Direktion. Die App kann einen Teams-Chat nicht prüfen.
          </li>
        </Punkte>
        <Heute>
          <p>
            Die Beispielpersonen im Prototyp haben erfundene Adressen. Tippst du bei ihnen auf „In Teams schreiben“, öffnet sich Teams deshalb nicht, sondern nur ein Hinweis. Bei echten
            Schul-Adressen öffnet sich Teams.
          </p>
        </Heute>
        <Offen wer="Direktion und Schul-IT">
          <Punkte>
            <li>Darf die App die Schul-Adresse aus dem Schulkonto übernehmen, und wer darf sie in der App sehen?</li>
            <li>Sollen Schülerinnen und Schüler einander in Teams überhaupt direkt anschreiben können (Einstellung im Schul-Teams)?</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("tutor-blatt")}>
        <p>Wer Tutorin oder Tutor werden will, braucht das Einverständnis der Lehrperson im jeweiligen Fach. So läuft das, und das wird dabei gespeichert:</p>
        <ol className="grid list-decimal grid-cols-1 gap-1.5 pl-5 marker:font-bold marker:text-marke">
          <li>
            <b>Ausfüllen:</b> Du wählst Fächer, schreibst etwas über dich und nennst je Fach deine Lehrperson. Dein Entwurf wird laufend gespeichert, damit nichts verloren geht.
          </li>
          <li>
            <b>Blatt:</b> Die App erzeugt je Lehrperson ein Blatt (PDF) mit deinem Namen, deiner Klasse und den Fächern. Das PDF entsteht auf deinem Gerät.
          </li>
          <li>
            <b>Unterschrift:</b> Hat deine Lehrperson ein Konto in der App, sieht sie das Blatt dort und unterschreibt mit Finger oder Maus. Sonst druckst du das Blatt aus und lässt es unterschreiben. Auf dem Blatt stehen keine Noten, die Lehrperson kreuzt nur an, ob sie einverstanden ist.
          </li>
          <li>
            <b>Hochladen und senden:</b> Ein in der App unterschriebenes Blatt liegt gleich bei deiner Anmeldung. Ein Blatt auf Papier lädst du als Foto oder PDF hoch. Erst mit „Senden“ sehen es die Personen, die freigeben.
          </li>
          <li>
            <b>Freigabe:</b> Die Schülervertretung oder die Verwaltung gibt dich frei, fragt nach oder lehnt ab. Eine Ablehnung geht nur mit Begründung, und die liest du bei „Tutor
            werden“. Wer entschieden hat, steht im Verlauf der Schülervertretung und im Protokoll der Verwaltung.
          </li>
        </ol>
        <Punkte>
          <li>
            <b>Fotos werden verkleinert,</b> bevor sie gespeichert werden. Achte darauf, dass nur das Blatt im Bild ist.
          </li>
          <li>
            <b>Zurückziehen</b> kannst du deine Anmeldung jederzeit. Dann sind auch die Blätter weg.
          </li>
          <li>
            <b>Pausen:</b> Wird dein Tutor-Profil pausiert, steht eine Begründung dabei. Ohne Begründung lässt die App keine Pause zu.
          </li>
        </Punkte>
        <Heute>
          <p>Im Prototyp bleiben Entwurf, Blätter und hochgeladene Bilder nur in deinem Browser. Niemand bekommt sie wirklich.</p>
        </Heute>
        <Offen wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Wie lange das unterschriebene Blatt aufbewahrt wird (Vorschlag: nach der Freigabe löschen, es bleibt nur „bestätigt von … am …“).</li>
            <li>Ob Mitglieder der Schülervertretung die Blätter sehen dürfen oder nur das Ergebnis.</li>
            <li>Ob die Unterschrift auch digital gegeben werden kann (zum Beispiel durch die Lehrperson direkt in der App).</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("statistik")}>
        <p>
          Die Schülervertretung möchte wissen, ob die App hilft: Welche Seiten werden gebraucht, welche Fächer sind gefragt, wo fehlen Tutorinnen und Tutoren? Dafür gibt es eine
          eigene, sehr sparsame Zählung. <b>Sie hilft uns, die Seite zu verbessern.</b> Darum ist „Anonyme Statistik“ beim Start schon angehakt. Du kannst das Häkchen wegnehmen und die
          Zählung jederzeit unter „Profil &amp; Privatsphäre“ ausschalten. Nachteile hast du dadurch keine.
        </p>
        <Tabelle
          titel="Was gezählt wird und was nie"
          kopf={["Gezählt wird", "Nie erfasst wird"]}
          zeilen={[
            ["Der Tag (kein Zeitpunkt)", "Wer du bist: kein Name, keine Klasse, keine Kennung, keine IP-Adresse"],
            ["Die geöffnete Seite, nur die Adresse ohne Anhang (zum Beispiel „/tutoren“)", "Suchbegriffe, Eingaben, Texte und alles, was du in Teams schreibst"],
            ["Bestimmte Knöpfe mit festem Namen: „In Teams schreiben“, ein angetipptes Fach, „Hilfe-Bot geöffnet“", "Welche Person du angeschrieben oder angesehen hast"],
            ["Ob Handy oder Computer, und in welchem Bereich (Schüler, SV, Lehrperson …)", "Die Reihenfolge deiner Klicks oder wie lange du bleibst"],
          ]}
        />
        <Punkte>
          <li>
            <b>Nur Summen:</b> Gespeichert wird je Tag eine Zahl, zum Beispiel „Mathematik: 12-mal angetippt“. Aus einer Summe lässt sich nicht zurückrechnen, wer geklickt hat.
          </li>
          <li>
            <b>Kein fremder Dienst:</b> Es läuft kein Programm einer anderen Firma mit, und es wird kein Cookie gesetzt.
          </li>
          <li>
            <b>Höchstens 120 Tage:</b> Ältere Tage werden gelöscht.
          </li>
          <li>
            <b>Nur der Plattform-Admin sieht die Zahlen,</b> und nur als Summen.
          </li>
          <li>
            <b>Ausschalten gilt sofort:</b> Ab dann wird von dir nichts mehr gezählt.
          </li>
          <li>
            <b>Rechtsgrundlage:</b> In der echten App zählt der Server nur Summen, ohne etwas auf deinem Gerät zu speichern und ohne Bezug zu dir. Das stützt sich auf das Interesse, das
            Angebot zu verbessern (Art. 6 Abs. 1 lit. e oder f DSGVO), und du kannst jederzeit widersprechen, indem du die Zählung ausschaltest (Art. 21 DSGVO).
          </li>
        </Punkte>
        <Heute>
          <p>
            Im Prototyp liegen die Zähler nur im Browser deines Geräts (eigener Eintrag, siehe <Link href="/cookies">Cookies und Speicher</Link>). Die Zahlen auf der Statistik-Seite des
            Plattform-Admins sind erfundene Beispielzahlen.
          </p>
        </Heute>
        <Offen wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Ob die Schule diese Zählung will. Sie lässt sich ganz weglassen, die App funktioniert ohne sie.</li>
            <li>
              Ob die Zählung vorangehakt bleiben darf. In der Vorschau liegen die Zähler im Browser des Geräts; dafür verlangt § 165 Abs. 3 Telekommunikationsgesetz 2021 streng genommen
              ein Häkchen, das man selbst setzt. In der echten App zählt der Server, dort wird nichts auf dem Gerät gespeichert.
            </li>
            <li>Ob bei sehr kleinen Zahlen (zum Beispiel ein einziger Klick an einem Tag) erst ab einer Mindestzahl angezeigt wird.</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("session-raum")}>
        <Hinweis art="info" titel="An der CHS derzeit ausgeschaltet">
          <p>Termine und Online-Stunden laufen über Teams. Dieses Kapitel gilt nur, wenn die Schule Buchungen und den Session-Raum einschaltet.</p>
        </Hinweis>
        <p>Online-Termine finden im Session-Raum statt: Video, ein Chat für die Stunde, ein Whiteboard und Dateien, die ihr euch zeigt.</p>
        <Punkte>
          <li>
            <b>Es wird nichts aufgezeichnet:</b> kein Bild, kein Ton, kein Bildschirm.
          </li>
          <li>
            <b>Kamera und Mikrofon sind beim Betreten aus</b>, außer du stellst es unter „Profil & Privatsphäre“ anders ein.
          </li>
          <li>
            <b>Chat, Dateien und Whiteboard des Raums</b> sind sofort weg, wenn die Session endet.
          </li>
          <li>
            <b>Gespeichert wird nur</b>, wann jede Person den Raum betreten und verlassen hat. Diese Zeiten sieht die Verwaltung nur in einem offenen Klärungsfall, also wenn ihr euch
            nicht einig seid, ob der Termin stattgefunden hat. Nach 14 Tagen werden sie gelöscht.
          </li>
        </Punkte>
        <Heute>
          <p>
            Im Prototyp gibt es keine echte Video-Verbindung: Der Session-Raum ist eine Vorschau, es wird nichts übertragen und nichts aufgezeichnet. Probierst du dort „Teilen“ aus
            (Bildschirm zeigen), siehst nur du selbst die Vorschau auf deinem Gerät.
          </p>
          <p>
            Die Raumzeiten in den Beispieldaten sind erfunden. Betrittst du den Raum bei einem Termin von heute, merkt sich der Prototyp beim Verlassen, wie viele Minuten du dort warst (nur
            in deinem Browser).
          </p>
          <p>
            Die Frist von 14 Tagen gilt schon heute: Ältere Raumzeiten lässt die App überall weg, auch unter „Meine Daten“ und in einem Klärungsfall. Das passiert an einer einzigen
            Stelle, bevor irgendeine Seite die Daten bekommt.
          </p>
        </Heute>
        <Offen wer="Schul-IT, mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Welche Technik überträgt das Video, und läuft es über einen eigenen Server oder über einen fremden Dienst?</li>
            <li>In welchem Land steht dieser Server, und was speichert er selbst?</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("nachrichten")}>
        <Hinweis art="info" titel="An der CHS derzeit ausgeschaltet">
          <p>Ihr schreibt euch über Teams (siehe „Kontakt über Microsoft Teams“). Dieses Kapitel gilt nur, wenn die Schule den Chat in der App einschaltet.</p>
        </Hinweis>
        <Punkte>
          <li>
            <b>Wer mitlesen kann:</b> nur die zwei Personen der Unterhaltung.
          </li>
          <li>
            <b>Wer dir schreiben darf,</b> stellst du selbst ein: nur Personen, mit denen du einen Termin hast (so ist es am Anfang), alle an deiner Schule, oder niemand. Tutorinnen und
            Tutoren bleiben für Anfragen erreichbar. Lehrpersonen und Verwaltung dürfen dir schreiben, wenn es um Kurse oder Organisatorisches geht.
          </li>
          <li>
            <b>Melden:</b> Du kannst eine einzelne Nachricht melden. Die Verwaltung sieht dann nur diese Nachricht, nicht den Rest der Unterhaltung.
          </li>
          <li>
            <b>Blockieren:</b> Du kannst eine Person blockieren. Dann könnt ihr euch beide nicht mehr schreiben. Der bisherige Chat bleibt sichtbar, und du kannst die Blockierung jederzeit aufheben.
          </li>
          <li>
            <b>Löschen:</b> Nachrichten werden <SchulWert was="nachrichtenTage" /> Tage nach eurem letzten gemeinsamen Termin gelöscht, spätestens am Ende des Schuljahres. Die Zahl der
            Tage legt die Schule fest.
          </li>
        </Punkte>
        <Hinweis art="datenschutz">
          <p>Bitte schreib keine Gesundheits- oder Familienangaben in Nachrichten, weder über dich noch über andere.</p>
        </Hinweis>
        <Heute>
          <p>Nachrichten, die du im Prototyp schreibst, liegen nur in deinem Browser. Niemand bekommt sie, und es antwortet auch niemand. Die Löschfrist gilt auch im Prototyp: Ältere Nachrichten ohne gemeinsamen Termin in dieser Zeit verschwinden von selbst.</p>
        </Heute>
      </Abschnitt>

      <Abschnitt {...ds("werbung")}>
        <WerbungKapitel>
        <Offen art="klaeren" titel="Gibt es überhaupt Werbung?" wer="Direktion, gemeinsam mit der Schülervertretung">
          <p>
            Das ist offen. Werbung wäre ein Weg, die App ohne Kosten für die Schule zu betreiben. Die Schule kann stattdessen eine werbefreie Lizenz wählen. Ebenfalls offen: ob gezählt
            wird, wie oft eine Anzeige insgesamt gezeigt wurde (ohne Bezug zu einer Person).
          </p>
        </Offen>
        <p>Falls es Werbung gibt, gelten diese Regeln. Sie sind im Prototyp schon so gebaut:</p>
        <Punkte>
          <li>
            <b>Nur passend zum Ort, nicht zu dir:</b> Alle an der Schule sehen dieselben Anzeigen, zum Beispiel für Schulbedarf. Es gibt kein Tracking und keine Profile.
          </li>
          <li>
            <b>Nur auf der Startseite</b>, nie in Nachrichten, im Session-Raum oder im Kalender.
          </li>
          <li>
            <b>Nie an Schulen für Kinder unter 14</b> (zum Beispiel Mittelschulen; das wird beim Anlegen der Schule festgelegt). Dort ist Werbung fest ausgeschaltet. Auch an allen anderen Schulen sieht keine Anzeige, wer unter 14 ist oder die Altersfrage
            noch nicht beantwortet hat.
          </li>
          <li>
            <b>Die Schule entscheidet,</b> aus welchen Bereichen Anzeigen kommen dürfen.
          </li>
          <li>
            <b>Werbepartner bekommen keine Daten:</b> keine Namen, keine Klassen, keinen Klick-Verlauf. Anzeigen liegen auf dem eigenen Server, dein Browser lädt nichts von fremden
            Adressen nach.
          </li>
        </Punkte>
        <WerbungStand />
        </WerbungKapitel>
      </Abschnitt>

      <Abschnitt {...ds("dauer")}>
        <p>
          So kurz wie möglich. Die Fristen in dieser Tabelle sind ein <b>Vorschlag, die Schule legt sie fest</b>.
        </p>
        <Tabelle
          titel="Vorgeschlagene Speicherdauer"
          kopf={["Was", "Wie lange (Vorschlag)"]}
          zeilen={[
            [
              "Nachrichten",
              // Der key ist nötig, weil die Zelle als Teil einer Liste an den Rahmen übergeben wird
              <span key="nachrichten">
                <SchulWert was="nachrichtenTage" /> Tage nach dem letzten gemeinsamen Termin, spätestens bis zum Ende des Schuljahres
              </span>,
            ],
            ["Chat, Dateien und Whiteboard im Session-Raum", "Sofort nach der Session gelöscht"],
            ["Zeiten im Session-Raum", "14 Tage"],
            ["Einzelne Termine", "Bis zum Ende des Schuljahres. Danach bleibt nur die Summe der Stunden für das Zertifikat."],
            ["Abgelehnte und abgesagte Anfragen", "30 Tage"],
            ["Klärungsfälle", "30 Tage nach der Entscheidung"],
            ["Abgelehnte Tutor-Anmeldungen", "30 Tage"],
            ["Unterschriebenes Blatt der Lehrperson", "Bis zur Entscheidung über die Freigabe, danach gelöscht. Es bleibt nur „bestätigt von … am …“."],
            ["Entwurf deiner Tutor-Anmeldung", "Bis du sendest oder den Entwurf verwirfst, längstens bis zum Ende des Schuljahres"],
            ["Begründung einer Pause", "Bis die Pause endet, danach 30 Tage"],
            ["Profilfoto", "Bis du es entfernst, die Verwaltung es als unpassend entfernt oder dein Konto gelöscht wird"],
            ["Dein Konto, wenn du die Schule verlässt", "Sofort gesperrt, nach 30 Tagen gelöscht"],
          ]}
        />
        <Heute>
          <p>
            Im Prototyp gelten zwei Fristen von selbst: Zeiten im Session-Raum fallen nach 14 Tagen weg, und Nachrichten nach der Frist der Schule (ohne gemeinsamen Termin in dieser Zeit). Alles andere bleibt in deinem Browser, bis du es unter{" "}
            <Link href="/cookies">Cookies und Speicher</Link> löschst.
          </p>
        </Heute>
        <Offen wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Alle Fristen der Tabelle bestätigen oder ändern.</li>
            <li>Wie lange das Protokoll der Verwaltung und erledigte Datenanfragen aufbewahrt werden.</li>
            <li>Wie lange Sicherungskopien des Servers bestehen.</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("unter-14")}>
        <p>
          Stützt sich die App auf eine Einwilligung, gilt in Österreich: Ab 14 entscheidest du selbst (§ 4 Abs. 4 Datenschutzgesetz), bist du jünger, müssen deine Eltern zustimmen.
          Welche Grundlage gilt, legt die Schule noch fest (siehe „Wozu und auf welcher Grundlage“). Bis dahin gilt im Prototyp vorsichtshalber: unter 14 nur mit dem Okay deiner Eltern. So
          läuft das:
        </p>
        <ol className="grid list-decimal grid-cols-1 gap-1.5 pl-5 marker:font-bold marker:text-marke">
          <li>Beim ersten Start fragt die App: „Bist du schon 14 Jahre alt?“ Gespeichert wird nur ja oder nein, kein Geburtsdatum.</li>
          <li>Antwortest du „Noch nicht“, kannst du dich in Ruhe umsehen. Termine buchen, Nachrichten schreiben, dich für Kurse anmelden und dich als Tutorin oder Tutor anmelden geht noch nicht.</li>
          <li>Die Verwaltung bekommt Bescheid und gibt dir ein Formular für deine Eltern mit.</li>
          <li>Liegt das unterschriebene Formular im Sekretariat, schaltet die Verwaltung dich frei.</li>
        </ol>
        <p>Deine Eltern können ihre Zustimmung jederzeit zurücknehmen (Art. 7 Abs. 3 DSGVO). </p>
        <Heute>
          <p>
            Die Sperre sitzt im Prototyp an zwei Stellen: Die Knöpfe sind gesperrt, und zusätzlich lehnt die App die Aktion selbst ab (buchen, schreiben, anmelden, bewerben), falls doch
            jemand an einem Knopf vorbeikommt. In der echten App prüft das der Server.
          </p>
          <p>Die Verwaltung im Prototyp ist eine Testperson: Wechsle auf die Ansicht „Schuladmin“ und öffne „Datenanfragen“, um die Zustimmung einzutragen oder abzulehnen.</p>
        </Heute>
        <Offen wer="Direktion und Schul-IT">
          <Punkte>
            <li>Kommt die Altersangabe von dir selbst (wie im Prototyp) oder vom Schulkonto?</li>
            <li>Wie sieht das Formular für die Eltern aus, und wo wird es aufbewahrt?</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("rechte")}>
        <p>Diese Rechte hast du nach der Datenschutz-Grundverordnung (DSGVO). Die Schule muss dir innerhalb eines Monats antworten (Art. 12 Abs. 3).</p>
        <dl className="grid grid-cols-1 gap-2.5">
          {[
            ["Auskunft", "Art. 15", "Du darfst wissen, was über dich gespeichert ist. In der App siehst du das sofort selbst."],
            ["Berichtigung", "Art. 16", "Stimmt etwas nicht, wird es korrigiert. Name und Klasse kommen vom Schulkonto und werden dort geändert."],
            ["Löschung", "Art. 17", "Du kannst verlangen, dass deine Daten gelöscht werden."],
            ["Einschränkung", "Art. 18", "Du kannst verlangen, dass deine Daten vorerst nicht weiter verwendet werden, zum Beispiel solange etwas geprüft wird."],
            ["Mitnehmen", "Art. 20", "Du bekommst deine Daten als Datei, die auch ein anderes Programm lesen kann (Datenübertragbarkeit). Das Recht gilt, wenn sich die App auf eine Einwilligung stützt; die Datei bekommst du in der App aber in jedem Fall."],
            ["Widerspruch", "Art. 21", "Du kannst sagen: Ich will das nicht. Dann muss die Schule prüfen, ob sie deine Daten weiter verwenden darf."],
            ["Widerruf", "Art. 7 Abs. 3", "Hast du in etwas eingewilligt, kannst du das jederzeit zurücknehmen. Ab dann gilt es nicht mehr."],
          ].map(([recht, artikel, text]) => (
            <div key={recht} className="grid grid-cols-1 gap-0.5 rounded-tile bg-vertieft/70 p-3.5">
              <dt className="flex flex-wrap items-baseline gap-x-2 font-bold">
                {recht}
                <span className="text-small font-semibold text-muted-foreground">{artikel} DSGVO</span>
              </dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <p>
          Das alles geht direkt in der App unter „Meine Daten“: Ansehen und Mitnehmen sofort, Auskunft, Berichtigung, Einschränkung, Widerspruch und Löschung als Anfrage an die
          Verwaltung. Du musst dafür nichts eintippen. Nur beim Widerspruch fragt die Verwaltung nach deinem Grund, weil das Gesetz ihn verlangt (Art. 21). Lehnt die Verwaltung eine Anfrage ab, muss sie dir den Grund schreiben. Eine Zustimmung deiner Eltern nehmen
          deine Eltern im Sekretariat zurück.
        </p>
        <Heute>
          <p>
            Im Prototyp landet jede Anfrage bei der Testperson der Verwaltung (Ansicht „Schuladmin“, „Datenanfragen“). Eine Löschung sperrt das Konto der Testperson wirklich, sagt ihre
            kommenden Termine ab und gibt Kursplätze frei.
          </p>
          <p>
            Bei Einschränkung und Widerspruch wird nur die Antwort der Verwaltung vermerkt, an den Daten ändert sich nichts. In der echten App ruht das Konto bei einer Einschränkung (Daten
            bleiben, werden aber nicht verwendet), und nach einem anerkannten Widerspruch endet die Verarbeitung.
          </p>
        </Heute>
        <Offen art="klaeren" titel="Wann gilt der Widerspruch?" wer="Direktion mit der oder dem Datenschutzbeauftragten">
          <p>
            Das Recht auf Widerspruch (Art. 21) gibt es, wenn sich die App auf die Aufgabe der Schule stützt und nicht auf eine Einwilligung. Welche Grundlage gilt, ist noch offen (siehe
            Abschnitt {ds("grundlage").nr}). Stützt sich die App auf eine Einwilligung, nimmst du stattdessen die Einwilligung zurück.
          </p>
        </Offen>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/profil#daten">
              <Database />
              Meine Daten ansehen
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/profil#privatsphaere">
              <UserRoundCog />
              Privatsphäre einstellen
            </Link>
          </Button>
        </div>
      </Abschnitt>

      <Abschnitt {...ds("beschwerde")}>
        <p>Findest du, dass mit deinen Daten etwas falsch läuft, sprich zuerst mit der Schule. Du kannst dich aber auch jederzeit direkt bei der Datenschutzbehörde beschweren:</p>
        <address className="grid grid-cols-1 gap-0.5 rounded-tile bg-vertieft/70 p-4 not-italic">
          <span className="font-bold">Österreichische Datenschutzbehörde</span>
          <span>Barichgasse 40–42, 1030 Wien</span>
          <span>E-Mail: dsb@dsb.gv.at</span>
          <span>Web: www.dsb.gv.at</span>
        </address>
      </Abschnitt>

      <Abschnitt {...ds("speicher")}>
        <p>
          Die App setzt keine Cookies. Sie legt nur zwei Einträge im Speicher deines Browsers ab: dein Farbschema und (im Prototyp) deine Änderungen. Beides ist technisch nötig, damit die
          App funktioniert. Dazu kommt ein dritter Eintrag für die anonyme Statistik, solange du sie nicht ausschaltest. Es gibt keine Werbe-Cookies und keine fremden Dienste. Beim Öffnen einer Seite lesen zwei winzige Skripte diese Einträge einmal aus, damit
          nichts Falsches aufblitzt: eines das Farbschema, eines deine Änderungen. Sie speichern nichts und schicken nichts weg.
        </p>
        <div>
          <Button asChild variant="outline">
            <Link href="/cookies">
              <ShieldCheck />
              Cookies und Speicher im Detail
            </Link>
          </Button>
        </div>
      </Abschnitt>

      <Abschnitt {...ds("sicherheit")}>
        <p>Diese Grundsätze sind im Prototyp schon angelegt und bleiben:</p>
        <Punkte>
          <li>Jede Rolle bekommt nur ihre eigenen Seiten und Daten. (Im Prototyp kannst du zum Ausprobieren zwischen Testpersonen wechseln.)</li>
          <li>Entscheidungen der Verwaltung stehen in einem Protokoll, das sich nicht ändern lässt.</li>
          <li>Die App lädt nichts von fremden Servern: keine Schriften, keine Skripte, keine Bilder, keine Statistik.</li>
          <li>Suchmaschinen sollen die App nicht aufnehmen, sie ist nur für die Schule gedacht.</li>
        </Punkte>
        <Offen wer="Schul-IT, mit der oder dem Datenschutzbeauftragten">
          <Punkte>
            <li>Anmeldung: über welches Schulkonto, und mit welchem Schutz (zum Beispiel einem zweiten Schritt für die Verwaltung)?</li>
            <li>Verschlüsselte Übertragung und verschlüsselte Speicherung auf dem Server.</li>
            <li>Wer außer der App selbst Zugriff auf die Datenbank hat, und wie das mitgeschrieben wird.</li>
            <li>Sicherungskopien: wo sie liegen und wann sie gelöscht werden.</li>
            <li>Was passiert, wenn doch einmal Daten in falsche Hände geraten, und wer dann wen verständigt.</li>
            <li>Ob vor dem Start eine Datenschutz-Folgenabschätzung nötig ist.</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...ds("aenderungen")}>
        <p>
          Dieser Text hat eine Fassung: <b>{DATENSCHUTZ_VERSION}</b>. Ändert sich etwas Wichtiges, bekommt er eine neue Fassung. Die App zeigt dir die Info dann noch einmal und bittet dich
          wieder um eine Kenntnisnahme. So bekommst du Änderungen sicher mit.
        </p>
        <MeineKenntnisnahme />
      </Abschnitt>

      <Stand />
    </Rechtstext>
  )
}

// ---------------------------------------------------------------------------
// Cookies und Speicher
// ---------------------------------------------------------------------------

const cookieKapitel = nummeriere("ck", [
  ["kurz", "Kurz gesagt: keine Cookies"],
  ["einfach", "Einfach erklärt"],
  ["speicher", "Was im Browser-Speicher liegt"],
  ["jetzt", "Was gerade auf diesem Gerät liegt"],
  ["nicht", "Was es hier nicht gibt"],
  ["banner", "Wonach die App dich fragt, und wonach nicht"],
  ["spaeter", "Was sich mit der echten App ändert"],
])

const ck = (id: string) => cookieKapitel.find((k) => k.id === `ck-${id}`)!

export function CookiesText() {
  return (
    <Rechtstext kapitel={cookieKapitel}>
      <Stand />
      <Abschnitt {...ck("kurz")}>
        <p>
          Diese App setzt <b>kein einziges Cookie</b>. Sie merkt sich ein paar Dinge im Speicher deines Browsers (das nennt sich „Local Storage“): dein Farbschema, weil es noch keinen
          Server gibt, deine Änderungen im Prototyp, und solange du die anonyme Statistik nicht ausgeschaltet hast, anonyme Zähler. Alles bleibt auf deinem Gerät und wird nirgendwohin geschickt.
        </p>
      </Abschnitt>

      <Abschnitt {...ck("einfach")}>
        <Punkte>
          <li>
            <b>Was ist ein Cookie?</b> Ein kleiner Zettel, den eine Website in deinem Browser ablegt und den dein Browser bei jedem Aufruf automatisch wieder mitschickt. Viele Seiten
            erkennen dich damit wieder, auch für Werbung.
          </li>
          <li>
            <b>Was macht diese App stattdessen?</b> Sie legt Notizen in einer Schublade deines Browsers ab („Local Storage“). Der Unterschied: Diese Notizen werden <b>nicht</b>{" "}
            automatisch mitgeschickt. Sie bleiben auf deinem Gerät, nur die App selbst liest sie.
          </li>
          <li>
            <b>Wozu?</b> Damit die App so aussieht, wie du sie eingestellt hast, und damit im Prototyp deine Eingaben nach dem Neuladen noch da sind (zum Beispiel deine angefangene
            Tutor-Anmeldung).
          </li>
          <li>
            <b>Wie werde ich es los?</b> Im Konto-Menü oben rechts über „Abmelden“, oder weiter unten auf dieser Seite mit „Alles auf diesem Gerät löschen“. Danach ist alles wie beim
            ersten Öffnen.
          </li>
          <li>
            <b>Erkennt mich jemand wieder?</b> Nein. Es gibt keine Werbe-Cookies, keine fremden Dienste und keine Kennung, mit der man dir über mehrere Seiten folgen könnte.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt {...ck("speicher")}>
        <p>Es gibt zwei Einträge, und einen dritten für die anonyme Statistik (nur solange sie bei dir eingeschaltet ist):</p>
        <Tabelle
          titel="Einträge im Browser-Speicher"
          kopf={["Eintrag", "Was drinsteht", "Wozu"]}
          zeilen={[
            [
              <code key="t" className="rounded-[6px] bg-vertieft px-1.5 py-0.5 font-mono text-[0.8125rem]">
                theme
              </code>,
              "Dein Farbschema: hell, dunkel oder wie dein Gerät.",
              "Damit die App beim nächsten Öffnen so aussieht, wie du sie eingestellt hast. Entsteht erst, wenn du im Konto-Menü oben rechts unter „Darstellung“ etwas auswählst.",
            ],
            [
              <SpeicherName key="s" />,
              "Alles, was du im Prototyp änderst. Die Teile stehen in der Liste darunter.",
              "Ersetzt im Prototyp den Server: Ohne diesen Eintrag wäre nach jedem Neuladen alles wieder weg.",
            ],
            [
              <code key="st" className="rounded-[6px] bg-vertieft px-1.5 py-0.5 font-mono text-[0.8125rem]">
                nachhilfe-statistik-v1
              </code>,
              "Anonyme Zähler: je Tag, wie oft eine Seite geöffnet oder ein bestimmter Knopf gedrückt wurde. Kein Name, keine Kennung.",
              "Nur solange „Anonyme Statistik“ bei dir eingeschaltet ist. Entsteht erst mit dem ersten gezählten Klick, reicht höchstens 120 Tage zurück. Schaltest du sie aus, wird nichts mehr gezählt.",
            ],
          ]}
        />
        <h3>Die Teile des zweiten Eintrags</h3>
        <Punkte>
          <li>
            <b>Gewählte Ansicht:</b> ob du die App als Schülerin mit oder ohne Tutor-Bereich ansiehst, und welche Rolle zuletzt offen war.
          </li>
          <li>
            <b>Begrüßung gesehen:</b> damit die Begrüßung nur einmal kommt.
          </li>
          <li>
            <b>Avatare:</b> Figuren, die du umgestaltet hast. Ziehst du ein fertiges Outfit an, merkt sich die App dazu die eigene Kleidung von davor, damit „Ohne Outfit“ sie
            zurückholen kann.
          </li>
          <li>
            <b>Profilfotos:</b> Fotos, die du hochgeladen hast, zugeschnitten und verkleinert auf 256 × 256 Pixel (meist 15 bis 40 KB je Foto). Entfernst du ein Foto, ist es
            auch hier weg.
          </li>
          <li>
            <b>Deine Einwilligung:</b> welche Fassung der Datenschutz-Info du wann bestätigt hast, „14 oder älter: ja oder nein“, und ob du Profilbild und anonyme Statistik erlaubt hast.
          </li>
          <li>
            <b>Privatsphäre-Einstellungen:</b> was du unter „Profil & Privatsphäre“ umgestellt hast.
          </li>
          <li>
            <b>Alle Änderungen und neuen Einträge im Prototyp:</b> Termine, Nachrichten, Anmeldungen, Bewerbungen, Benachrichtigungen, Datenanfragen und so weiter.
          </li>
          <li>
            <b>Schul-Einstellungen:</b> was in der Ansicht „Schuladmin“ geändert wurde.
          </li>
        </Punkte>
        <p>Die Beispieldaten selbst (die erfundenen Personen und Termine) liegen nicht im Speicher. Sie sind Teil des Programms.</p>
        <h3>Wer diese Einträge liest</h3>
        <p>
          Nur die App selbst, in deinem Browser. Damit beim Öffnen nichts Falsches aufblitzt (zum Beispiel die Beispieldaten, obwohl du schon etwas geändert hast), liest ein winziges Skript
          den zweiten Eintrag einmal aus, noch bevor die Seite erscheint. Es schaut nur nach, ob es den Eintrag gibt und ob du die Begrüßung schon gesehen hast. Genauso liest ein zweites
          winziges Skript dein Farbschema, damit die Seite nicht kurz hell aufleuchtet. Beide schreiben nichts, setzen kein Cookie und schicken nichts an den Server.
        </p>
        <p>
          Der Prototyp räumt außerdem eine Frist selbst auf: Minuten im Session-Raum, die älter als 14 Tage sind, lässt die App beim Lesen weg, auch wenn sie noch im Eintrag stehen.
        </p>
      </Abschnitt>

      <Abschnitt {...ck("jetzt")}>
        <p>Diese Übersicht liest dein Browser in diesem Moment aus. Sie zeigt nur, was wirklich da ist.</p>
        <GeraeteSpeicher />
      </Abschnitt>

      <Abschnitt {...ck("nicht")}>
        <Punkte>
          <li>
            <b>Kein Tracking:</b> Niemand folgt dir durch die App. Die anonyme Zählung (abschaltbar) kennt keine Personen, siehe{" "}
            <Link href="/datenschutz#ds-statistik">Anonyme Statistik</Link>.
          </li>
          <li>
            <b>Keine Werbung, keine Werbe-Cookies.</b>
          </li>
          <li>
            <b>Keine fremden Dienste:</b> Die App lädt nichts von anderen Adressen nach, keine Skripte, keine Bilder, keine eingebetteten Videos.
          </li>
          <li>
            <b>Schriften vom eigenen Server:</b> Die beiden Schriften der App wurden beim Bauen einmal heruntergeladen und liegen seither bei der App. Dein Browser fragt dafür nie bei
            Google oder einem anderen Anbieter an.
          </li>
        </Punkte>
      </Abschnitt>

      <Abschnitt {...ck("banner")}>
        <p>
          Eine Zustimmung braucht es für alles, was technisch nicht nötig ist. Was unbedingt nötig ist, damit ein Dienst funktioniert, den du selbst aufrufst, darf ohne Zustimmung auf
          deinem Gerät gespeichert werden (§ 165 Abs. 3 Telekommunikationsgesetz 2021). Erklärt werden muss es trotzdem. Das tut diese Seite.
        </p>
        <Tabelle
          titel="Nötig oder freiwillig"
          kopf={["Was", "Braucht es deine Zustimmung?"]}
          zeilen={[
            ["Farbschema und deine Eingaben im Prototyp", "Nein, technisch nötig"],
            ["Name und Klasse in der App zeigen", "Die App fragt beim Start danach. Ohne das kann sie nicht funktionieren."],
            ["Profilbild zeigen", "Ja. Beim Start wählbar, später jederzeit änderbar. Nur wer Nachhilfe geben will, muss ein echtes Foto zeigen."],
            ["Anonyme Statistik", "Beim Start angehakt, weil sie uns hilft, die Seite zu verbessern. Abwählbar, später jederzeit änderbar."],
          ]}
        />
        <p>
          Beim ersten Start fragt die App deshalb einmal nach, mit „Nur das Nötige“ und „Alle akzeptieren“ als gleich großen Knöpfen. Ändern kannst du deine Wahl unter{" "}
          <Link href="/profil">Profil &amp; Privatsphäre</Link>.
        </p>
        <Hinweis art="info" titel="Was es weiterhin nicht gibt">
          <p>Werbung mit Wiedererkennung, eingebettete Videos fremder Seiten oder Statistik-Programme anderer Firmen. Käme so etwas dazu, bräuchte es vorher eine eigene Zustimmung.</p>
        </Hinweis>
      </Abschnitt>

      <Abschnitt {...ck("spaeter")}>
        <HeuteSpaeter
          heute={<p>Kein Cookie, zwei Einträge im Browser-Speicher (ein dritter für die anonyme Statistik), keine Anmeldung.</p>}
          spaeter={
            <>
              <p>
                Mit der Anmeldung über das Schulkonto kommt <b>ein Cookie</b> dazu: das Sitzungs-Cookie. Es enthält nur eine zufällige Kennung, damit du angemeldet bleibst, und ist
                technisch nötig.
              </p>
              <p>
                Deine Änderungen liegen dann auf dem Server statt im Browser. Der zweite Eintrag im Browser-Speicher fällt weg, das Farbschema bleibt. Auch die anonyme Statistik zählt dann
                der Server (nur Summen): Der dritte Eintrag fällt ebenfalls weg.
              </p>
            </>
          }
        />
        <Offen wer="Schul-IT">
          <Punkte>
            <li>Name und Laufzeit des Sitzungs-Cookies, und wann man automatisch abgemeldet wird.</li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Stand />
    </Rechtstext>
  )
}

// ---------------------------------------------------------------------------
// Impressum
// ---------------------------------------------------------------------------

const impressumKapitel = nummeriere("im", [
  ["projekt", "Was das hier ist"],
  ["offenlegung", "Offenlegung"],
  ["fehlt", "Was vor dem Start ergänzt wird"],
  ["daten", "Erfundene Namen und Adressen"],
  ["inhalte", "Inhalte und Urheberrecht"],
])

const im = (id: string) => impressumKapitel.find((k) => k.id === `im-${id}`)!

export function ImpressumText() {
  return (
    <Rechtstext kapitel={impressumKapitel}>
      <Stand />
      <Abschnitt {...im("projekt")}>
        <dl className="grid grid-cols-1 gap-2.5 @lg:grid-cols-2">
          {[
            ["Projekt", "„Nachhilfe“: Schülerinnen und Schüler helfen einander"],
            ["Von wem", "Ein Projekt der Schülervertretung der CHS Villach"],
            ["Entwickelt von", "Bastian Klaus"],
            ["Stand", "Design-Prototyp zum Ansehen, keine Anmeldung, keine echten Daten"],
            ["Kontakt", "Bastian Klaus, 2BKMD, über Microsoft Teams (Adresse auf der Hilfe-Seite)"],
            ["Kosten", "Kostenlos, ohne Gewinnabsicht"],
          ].map(([name, wert]) => (
            <div key={name} className="grid grid-cols-1 gap-0.5 rounded-tile bg-vertieft/70 p-3.5">
              <dt className="text-label text-muted-foreground uppercase">{name}</dt>
              <dd className="font-bold">{wert}</dd>
            </div>
          ))}
        </dl>
        <p>
          Der Prototyp zeigt, wie die App aussehen und sich anfühlen soll. Man kann ihn im Internet ansehen, es gibt aber keine Anmeldung, und es werden keine Daten echter Personen
          verarbeitet.
        </p>
      </Abschnitt>

      <Abschnitt {...im("offenlegung")}>
        <p>Angaben nach § 25 Mediengesetz für diese kleine Website:</p>
        <dl className="grid grid-cols-1 gap-2.5">
          {[
            ["Medieninhaber und Herausgeber", "Bastian Klaus, Arnoldstein, Schüler der CHS Villach, für die Schülervertretung der CHS Villach"],
            ["Grundlegende Richtung", "Information über das kostenlose Nachhilfe-Angebot von Schülerinnen und Schülern für Schülerinnen und Schüler der CHS Villach"],
            ["Die Schule", "Die App ist ein Projekt der Schülervertretung und kein offizielles Angebot der Schule, solange die Direktion sie nicht übernimmt"],
          ].map(([name, wert]) => (
            <div key={name} className="grid grid-cols-1 gap-0.5 rounded-tile bg-vertieft/70 p-3.5">
              <dt className="text-label text-muted-foreground uppercase">{name}</dt>
              <dd className="font-bold">{wert}</dd>
            </div>
          ))}
        </dl>
<p>Der Medieninhaber ist minderjährig. Seine Erziehungsberechtigten haben zugestimmt. Übernimmt die Schule die App, steht hier stattdessen die Schule mit ihrer Anschrift.</p>
      </Abschnitt>

      <Abschnitt {...im("fehlt")}>
        <p>
          Geht die App an der Schule in Betrieb, braucht sie ein vollständiges Impressum und eine Offenlegung (§ 25 Mediengesetz, § 5 E-Commerce-Gesetz). Diese Angaben stehen noch nicht
          fest. Wir tragen hier keine erfundene Adresse ein:
        </p>
        <Offen wer="Direktion, gemeinsam mit der Schülervertretung">
          <Punkte>
            <li>
              <b>Medieninhaber und Betreiber:</b> Name und Anschrift (zum Beispiel die Schule oder ihr Träger).
            </li>
            <li>
              <b>Kontakt:</b> eine E-Mail-Adresse und eine Telefonnummer, über die man schnell jemanden erreicht.
            </li>
            <li>
              <b>Vertretung:</b> wer nach außen für den Betreiber spricht.
            </li>
            <li>
              <b>Grundlegende Richtung:</b> ein Satz, wozu die App da ist (zum Beispiel: „Organisation von Nachhilfe an der Schule“).
            </li>
            <li>
              <b>Aufsicht:</b> welche Behörde zuständig ist, falls das für den Betreiber gilt.
            </li>
          </Punkte>
        </Offen>
      </Abschnitt>

      <Abschnitt {...im("daten")}>
        <p>
          Die Personen im Prototyp sind ausgedacht: Schülerinnen und Schüler, Lehrpersonen, Verwaltung, und alles Weitere. Übereinstimmungen mit echten Menschen,
          Schulen oder Firmen wären Zufall. Die einzige Ausnahme: Die Testperson „Plattform-Admin“ trägt den Namen des Entwicklers, Bastian Klaus.
        </p>
        <p>
          Die E-Mail-Adressen enden auf <code className="rounded-[6px] bg-vertieft px-1.5 py-0.5 font-mono text-[0.8125rem]">.example</code>. Diese Endung ist für Beispiele reserviert: Solche
          Adressen gibt es nicht, dort kommt nichts an.
        </p>
      </Abschnitt>

      <Abschnitt {...im("inhalte")}>
        <p>
          Die Figuren und Texte wurden für dieses Projekt gemacht. Die Figuren stammen aus keinem Spiel, keinem Film und von keiner Marke. Die Symbole kommen aus der freien Sammlung „Lucide“.
          Die Schriften (Open Sans, Plus Jakarta Sans und Bricolage Grotesque) sind frei lizenziert und liegen auf dem eigenen Server. Das Logo der CHS Villach gehört der Schule; es
          erscheint nur in den QR-Codes, die auf dieses Schulprojekt hinweisen. Welche freien Programme in der App stecken und unter welchen Lizenzen, steht unter{" "}
          <Link href="/lizenzen">Verwendete Programme</Link>.
        </p>
        <p>
          Wie mit Daten umgegangen wird, steht unter <Link href="/datenschutz">Datenschutz</Link> und <Link href="/cookies">Cookies und Speicher</Link>.
        </p>
      </Abschnitt>

      <Stand />
    </Rechtstext>
  )
}
