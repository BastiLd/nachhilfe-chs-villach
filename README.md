# Nachhilfe CHS Villach – Design-Prototyp

Klickbarer Prototyp der schulinternen Nachhilfe-App der Schülervertretung. Alle Personen und Daten sind erfunden (nur der Kontakt für Probleme ist echt). Es gibt keine Datenbank und keine Anmeldung: Was man anklickt, bleibt im Browser auf dem eigenen Gerät.
Grundlage ist der Bauplan „Schulinterne Nachhilfe-App (CHS Villach)“, Abschnitt „Design-System“.

**Die Idee in einem Satz:** Die App zeigt, wer in welchem Fach hilft und wann. Schreiben, Termine ausmachen und lernen läuft danach privat über Microsoft Teams („In Teams schreiben“ öffnet den Chat mit der richtigen Person).

> `Design-Prototyp-Screens.pdf` zeigt die Screens vor dem Umbau auf Teams (Stand 29. November 2026). Die neuen Seiten (Schülervertretung, Plattform, QR-Codes, Hilfe-Bot, neue Begrüßung) fehlen darin noch.
> `styleguide/` enthält den Styleguide (Corporate Design Manual) mit Logo, Farben, Schrift, Moodboard und Mockups sowie alle Logo-Dateien (SVG, PDF, PNG).
> `Figuren-Vorher-Nachher.png` zeigt die Figuren vor und nach dem Neuzeichnen.
> `Sicherung-vor-Umbau-2026-11-28.zip` enthält den Stand vor dem Umbau (`src`, `public`, README, `package.json`, `next.config.ts`), falls etwas von früher gebraucht wird.

## Drei Fassungen

| Fassung | Start | Was sie zeigt |
|---|---|---|
| Entwicklung | `npm run dev` (Port 3000) | Alles offen, mit Beispieldaten und Testpersonen |
| Vorschau (GitHub Pages) | wird bei jedem Hochladen auf `main` gebaut | Ohne Beispieldaten, Admin-Bereiche hinter Passwort |
| Echte App | `npm run dev:echt` (Port 3001), `npm run build:echt` | Ohne Prototyp-Band, „Ansicht als …“, Testpersonen und geheimen Zugang. Bis es den Server mit der Anmeldung über das Schulkonto gibt, zeigt sie nur die Anmeldeseite und die offenen Seiten (Datenschutz, Cookies, Impressum, Verwendete Programme, Regeln) |

Was die Fassungen unterscheidet, steht an einer Stelle: `src/lib/fassung.ts` (`ECHT`), `src/components/shell/echt-tor.tsx`. Der Weg zur echten App mit allen Entscheidungen steht in `Checkliste-Start.md`, die Entwürfe für die Schule liegen in `unterlagen/`.

## Starten

Voraussetzung: Node.js 20 oder neuer.

```powershell
npm install
npm run dev
```

Dann <http://localhost:3000> im Browser öffnen. Beim allerersten Besuch kommt die Begrüßung, danach die Startseite.

### Online auf GitHub Pages

Der Ablauf `.github/workflows/pages.yml` baut die App bei jedem Hochladen auf `main` als statische Seite und stellt sie auf GitHub Pages. Einmalig einschalten: im Repository **Settings → Pages → Source: „GitHub Actions“**. Danach liegt sie unter `https://<name>.github.io/<repository>/`.

**Die GitHub-Seite ist eine öffentliche Vorschau** (zum Herzeigen, z. B. für die SV):

- **Keine Testdaten:** Es gibt nur die Testpersonen und die CHS, keine erfundenen Tutoren, Termine, Schulen, Rechnungen oder Anzeigen. Der Plattform-Admin kann die Beispieldaten für sich unter Regeln & Benachrichtigungen einschalten (nur auf seinem Gerät).
- **„Ansicht als …“** zeigt allen nur Schüler, SV-Mitglied und Lehrperson („Schüler & Tutor“ erst, wenn die Test-Schülerin freigegeben ist). Schuladmin- und Plattform-Seiten sehen für alle anderen aus wie eine Adresse, die es nicht gibt (404).
- **Geheimer Weg zum Plattform-Admin:** auf der Startseite ganz unten dreimal schnell hintereinander auf „Bastian Klaus“ tippen, Passwort eingeben (das Feld sagt nicht, wofür). Danach ist man Plattform-Admin, angemeldet, und unter „Ansicht als …“ steht zusätzlich Schuladmin. Der Plattform-Admin steht dort nie zur Wahl: Wer in eine andere Rolle wechselt, kommt nur wieder über den geheimen Weg zurück, jedes Mal mit Passwort. Konto-Menü → „Abmelden“ beendet die Anmeldung auf dem Gerät.
- **Passwort:** liegt als Geheimnis `OBERADMIN_PASSWORT` im Repository (Settings → Secrets and variables → Actions) und gilt auf allen Geräten. Beim Bauen wird daraus nur ein Prüfwert (PBKDF2 und SHA-256, `src/lib/schloss.ts`), das Passwort selbst steht nirgends in der Seite. Setzen oder ändern, danach neu bauen lassen (ein neues Passwort meldet alle alten Anmeldungen ab):

  ```powershell
  gh secret set OBERADMIN_PASSWORT --repo BastiLd/nachhilfe-chs-villach
  ```

  ```powershell
  gh workflow run pages.yml --repo BastiLd/nachhilfe-chs-villach
  ```

  Ohne Geheimnis baut die Seite trotzdem, dann kommt niemand hinein (der Ablauf warnt).
- **Grenze:** GitHub Pages hat keinen Server. Das Schloss arbeitet im Browser: gegen Ausprobieren und gegen Einträge im Browser-Speicher hält es, wer die Seite aber mit Entwickler-Werkzeugen umbaut, käme vorbei. Und jedes Gerät hat seinen eigenen Stand: Was der Plattform-Admin einstellt, sehen die anderen nicht.

Beim Entwickeln (`npm run dev`) ist alles offen wie bisher, mit Beispieldaten. Die öffentliche Vorschau lokal ausprobieren (Next zeigt dabei unten rechts „1 Insight“ zu gesperrten Seiten; das gibt es nur beim Entwickeln, nicht auf GitHub Pages):

```powershell
$env:OEFFENTLICH = "1"; $env:OBERADMIN_PASSWORT = "test"; npm run dev
```

Selbst ausprobieren (PowerShell):

```powershell
$env:PAGES_BASIS = "/nachhilfe-chs-villach"; npx next build; npm run pages; Remove-Item Env:PAGES_BASIS
```

Das Ergebnis liegt in `out/`. Ohne `PAGES_BASIS` baut `next build` wie gewohnt. Im statischen Export sind `cacheComponents` und Partial Prerendering aus (geht dort nicht), das heutige Datum steht beim Bauen in der Seite und wird im Browser mit der Uhr abgeglichen (`src/lib/heute-statisch.ts`). `scripts/pages-nachbereiten.cjs` legt die Vorab-Lade-Dateien so ab, wie der Browser sie anfragt, und schreibt `.nojekyll`.

## Was drin ist

**Standard-Menü für Schülerinnen und Schüler:** Startseite, Tutoren, Tutor werden, Profil & Privatsphäre, Hilfe. Alles Weitere (Nachrichten, Kursangebote, Kalender, Buchungen, Dein Look …) ist ausgeblendet und lässt sich vom Plattform-Admin je Rolle wieder einschalten (`/plattform/tabs`).

| Bereich | Adressen |
|---|---|
| Begrüßung | `/willkommen` (6 Schritte: Willkommen, Wer bist du?, So geht's, Selbst helfen, Als App, Deine Daten; jeder überspringbar, `?schritt=2` springt direkt). Sie beginnt mit einem kurzen Vorspann: Zum Satz „Lernen klappt besser zusammen.“ fließen zwei Seifenblasen zu einer zusammen, die zur Glaskugel mit dem Logo wird. Jeder Schritt hat etwas zum Anfassen: der Ausweis am Haken, der beim Tippen den Namen bekommt und pendelt; ein Handy, in dem ein kurzer Film aus echten App-Bildern läuft (zum Durchtippen wie Stories); der Stempel, den man selbst aufs Blatt drückt, und ein Hut zum Hochwerfen; eine Kiste mit App-Symbolen, die man werfen kann (Physik-Engine Matter.js, am Android-Handy rutschen sie beim Neigen); ein Schloss, das zuschnappt; zum Abschluss Konfetti und ein Papierflieger. Im Hintergrund aller Schritte schweben Seifenblasen (WebGL, `src/components/willkommen/glas-maschine.ts`): Sie weichen der Maus aus und zerplatzen beim Antippen. Ohne WebGL bleiben gemalte Glanzpunkte, bei „Weniger Bewegung“ steht alles ruhig. Danach zeigt eine kurze Führung die wichtigsten Stellen in der App |
| Schüler (Standard) | `/` (Startseite), `/tutoren` (`?fach=…`), `/tutor-werden`, `/profil`, `/hilfe`, `/app-installieren` |
| Schüler (einschaltbar) | `/meine-tutoren`, `/buchungen`, `/kurse`, `/kalender`, `/nachrichten`, `/session-raum`, `/look`; für Tutoren `/meine-schueler`, `/sessions`, `/zertifikat` |
| Schülervertretung | Alle Schüler-Seiten (SV-Mitglieder und der Plattform-Admin nutzen die App auch ganz normal als Schüler), dazu `/sv` (Tutor-Anmeldungen freigeben), `/sv/tutoren` (Tutoren pausieren und fortsetzen), `/sv/datenanfragen` (nur wenn erlaubt), `/team-chat` (wenn eingeschaltet) |
| Lehrperson | `/lehrer` (nur das Nötigste: Blätter auf den eigenen Namen, Tutoren der eigenen Fächer), `/lehrer/tutoren`; einschaltbar `/lehrer/kurse`, `/lehrer/kurs-erstellen`, `/lehrer/nachrichten` |
| Schuladmin | `/admin`, `/admin/bewerbungen`, `/admin/nutzer`, `/admin/datenanfragen`, `/admin/einstellungen`; einschaltbar `/admin/sessions`, `/admin/foerderkurse`, `/admin/nicht-erschienen`, `/admin/stornierungen`, `/admin/finanzen`, `/admin/nachrichten` |
| Plattform-Admin | `/plattform` (Übersicht), `/plattform/freigaben`, `/plattform/personen` (Rollen geben und nehmen, pausieren), `/plattform/tabs` (Menüpunkte je Rolle), `/plattform/regeln` (ab welcher Klasse, wer freigibt, wer benachrichtigt wird, Beispieldaten), `/plattform/neuigkeiten` (Neuigkeiten an alle senden, mit Bildern), `/plattform/nachrichten`, `/plattform/datenanfragen`, `/plattform/statistik` (anonyme Zahlen, eigene Auswertungen), `/plattform/regeln-seite` (Regeln-Seite schreiben und gestalten), `/plattform/qr` (QR-Codes); versteckt, bis er sie unter Menüs & Tabs selbst einblendet: `/plattform/schuladmins`, `/plattform/werbung`, `/plattform/finanzen` |
| Alle Rollen | `/neuigkeiten` (was der Plattform-Admin an alle schickt), `/regeln` („So läuft’s bei uns“, erst wenn der Plattform-Admin sie einschaltet), `/profil` (Profil & Privatsphäre), `/hilfe`, `/datenschutz`, `/cookies`, `/impressum`, `/lizenzen` (verwendete Programme) |
| Nur zum Prüfen | `/figuren` (alle Figuren-Teile nebeneinander, dazu Hereinlaufen, Gang und Winken live; nicht verlinkt) |

- **„Ansicht als …“** oben rechts wechselt zwischen den Rollen. Jede Rolle hat eine Testperson: Lena Moser (Schülerin und Tutorin), Marlene Hauser (Schülervertretung), Petra Url (Lehrperson), Andrea Kofler (Schuladmin), Bastian Klaus (Plattform-Admin). Auf der GitHub-Seite nur Schüler, SV und Lehrperson (siehe oben, „Online auf GitHub Pages“).
- **Tutor werden:** ab der 3. Klasse (einstellbar). Fächer wählen, über sich schreiben, je Fach die Lehrperson nennen; alles wird laufend gespeichert, auch wenn man die App schließt. „Speichern“ erzeugt je Lehrperson ein Blatt als PDF (dieselbe Lehrperson in mehreren Fächern = ein Blatt). Ausdrucken, unterschreiben lassen, Foto oder PDF hochladen, senden. Freigegeben wird von der Schülervertretung oder der Verwaltung; pausieren geht nur mit Begründung.
- **Neuigkeiten:** Der Plattform-Admin schreibt unter „Neuigkeiten senden“ Neuerungen und wichtige Infos an alle oder an einzelne Rollen, mit bis zu drei Bildern (werden verkleinert). Wer sie bekommt, sieht einen Hinweis bei der Glocke oben rechts, beim Öffnen der App eine kleine Meldung, und die neuesten stehen auf der Startseite. „Wichtig“ hebt eine Neuigkeit hervor. Bearbeiten und Löschen gehen auch nach dem Senden.
- **Regeln-Seite mit Editor:** Unter Plattform → Regeln-Seite schreibt der Plattform-Admin die Seite „So läuft’s bei uns“. Standard: ein Text mit Formatier-Knöpfen. Erweitert: neun Bausteine (Überschrift, Text, Liste, Hinweis, Knopf, Zahlen-Kacheln, Bild, Zitat, Trenner) zum Verschieben, jeder mit Hintergrund, Ausrichtung, Breite und Bewegung (Erscheinen beim Scrollen, Mitwandern, Reaktion auf die Maus). Listen gibt es mit Haken, mit Nummern oder als bunte Karten. Rechts die Vorschau als Handy oder Computer. Die Seite ist aus, bis „Seite zeigen“ an ist (`src/lib/seite.ts`, `src/components/seite/ansicht.tsx`, `src/components/plattform/seiten-editor.tsx`).
- **Werbung, Lizenzen, Finanzen und weitere Schulen sind versteckt:** Die drei Menüpunkte des Plattform-Admins sind standardmäßig aus. Solange „Werbung & Lizenzen“ aus ist, gibt es nirgends Anzeigen, Werbe-Einstellungen oder ein Werbe-Kapitel (`werbungAn`, `schulenAn` in `src/lib/funktionen.ts`). Zum Start gibt es auch keine Schuladmins: Der Plattform-Admin vergibt alle Rollen.
- **Keine E-Mails:** Hinweise kommen nur über die Glocke (`appConfig.emails` in `src/lib/config.ts`).
- **Förderkurse sind standardmäßig ganz aus:** kein Menüpunkt, nichts in Hilfe, Glocke oder Einstellungen. Einblenden mit einem Schalter unter Plattform → Menüs & Tabs → „Ganze Funktionen“ (`kursTabs`, `kurseAn` in `src/lib/funktionen.ts`). Hinweise bei der Glocke, die zu einer ausgeblendeten Seite führen würden, erscheinen nicht (`glocke()`).
- **In Teams schreiben:** öffnet Teams mit der Schul-Adresse der Person und einem Vorschlag für die erste Nachricht. Die Beispielpersonen haben erfundene Adressen (`…@edu.chs.example`), dort erscheint nur ein Hinweis.
- **Hilfe:** Ganz oben steht, an wen man sich bei Problemen wendet (über Teams). Darunter der Hilfe-Bot. Unter Plattform → Regeln & Benachrichtigungen lässt er sich zusätzlich als schmaler Griff am rechten Rand jeder Seite einschalten (Standard: aus). Er läuft ganz im Browser (kein Server, keine fremde KI): Er versteht Umgangssprache, Mundart, Tippfehler und Umlaute in jeder Schreibweise und sagt ehrlich, wenn er etwas nicht weiß. Er kennt rund 145 Themen je nach Rolle (Du für Schülerinnen und Schüler, Sie für Lehrpersonen), zeigt Tutorinnen und Tutoren als Karten, den Stand der eigenen Anmeldung als Leiste und schlägt beim Tippen passende Fragen vor. Die Themen lassen sich auch nach Bereichen durchstöbern. Das Gespräch bleibt nur, solange die Seite offen ist. `npm run bot:pruefen` prüft ihn ohne Browser (900 Testfragen in `scripts/bot-fragen.txt`, dieselben mit Tippfehlern, Notfall-Sätze, Links und Anrede); neue Testfragen einfach dort anhängen.
- **QR-Codes:** Link eingeben, die fünf besten Designs stehen direkt darunter, im Marktplatz gibt es 235 weitere. Farben, Formen und Rahmen lassen sich anpassen. Jeder Code wird im Browser probe-gescannt; als PNG, SVG oder fertiges Plakat (PDF) speichern.
- **Als App installieren:** `/app-installieren` erkennt iPhone, Android und Computer und zeigt die Schritte für genau dieses Gerät. Für das iPhone zeigt sie echte Screenshots mit einem Ring auf der Stelle zum Antippen (fremde Apps auf dem Home-Bildschirm sind unscharf gemacht). Für Android stammen die Bilder aus dem Emulator von Android Studio. Für den Computer zeichnet die App das Browser-Fenster selbst, darin liegt ein echtes Bild der Startseite. Neue Bilder kommen nach `public/anleitung/` (siehe `LIESMICH.txt`).
- **Alles hängt zusammen:** Eine Anfrage von Lena erscheint bei der Tutorin, eine Meldung landet bei der Verwaltung, eine Kursanmeldung bei der Lehrperson. Rote Zähler im Menü und die Glocke zeigen, was offen ist.
- **Termine sind immer aktuell:** Die Beispieldaten werden vom heutigen Tag aus gerechnet. Es gibt keine fest eingetragenen Daten, die veralten. Termine liegen nur auf Schultagen: Wochenenden, Feiertage und die Kärntner Schulferien werden übersprungen (`schulfrei()` in `src/lib/dates.ts`).
- **Zurücksetzen:** Konto-Menü → „Abmelden“ oder `/cookies` → „Alles auf diesem Gerät löschen“. Danach ist alles wie beim ersten Öffnen.
- **Handy:** Jede Rolle hat ihr Menü (Knopf oben links). Schüler haben zusätzlich die untere Leiste mit „Tutor finden“ als Hauptknopf in einer blickdichten Fassung.
- **Einstellungen der Schule wirken überall:** Hauptfarbe, Akzentfarbe und Rundung (Verwaltung → Einstellungen → Erscheinungsbild) gelten für die ganze App, auch eigene Farben (mit Lesbarkeits-Prüfung und Knopf zum passend Abdunkeln oder Aufhellen). Hinter „Experten-Einstellungen“ liegt alles Weitere: Vorlagen (CHS Villach als Standard, CHS-Zweige mit den Farben der vier Schulzweige, Klassik, Halloween, Winter, Frühling, Sommer, Herbst, Hoher Kontrast; die Schriftfarbe einer Vorlage nur, wenn man will), Farben im Detail mit automatisch passendem Dunkelmodus, Schrift der Überschriften, Schatten, flache oder 3D-Knöpfe, eine Saison-Girlande über der Kopfzeile, die Lesbarkeits-Prüfung und „Design teilen“ (als JSON exportieren und importieren). Der Plattform-Bereich und die Begrüßung bleiben im Standard-Aussehen. Zum Ausprobieren stehen im Band „Design-Prototyp“ oben auf jeder Seite drei Schalter: Design (springt durch alle Vorlagen), Beispiele und Hell/Dunkel. Alle Umschalter der App nennen und zeigen, was der nächste Klick tut („Als Tabelle anzeigen“, danach „Als Diagramm anzeigen“). Ein ausgeschaltetes Modul (Förderkurse, Chat, Zertifikat) verschwindet auch aus den Menüs.
- **Profilfotos sind Standard:** Wer ein Foto hochlädt (`/profil` oder `/look`, mit Zuschneiden), erscheint überall mit Foto. Nur solange jemand noch kein Foto hat, zeigt die App die gezeichnete Figur. Die Beispielpersonen haben noch keine Fotos (Anleitung in `src/lib/fotos-beispiel.ts`).
- **Finanzen:** Der Plattform-Admin sieht Einnahmen, Ausgaben, Rechnungen, Werbeplätze und Kosten über alle Schulen (nur Zahlen, keine einzelnen Schülerinnen und Schüler). Die Schule sieht nur ihre eigene Lizenz, ihre Rechnungen, den Vergleich „werbefrei jährlich oder einmalig“ und den geschätzten Wert der Nachhilfe für die Familien. „Werbefrei anfragen“ landet beim Plattform-Admin und wird dort zur Rechnung; ein Lizenzwechsel unter „Werbung & Lizenzen“ legt Rechnungen an oder storniert sie. Alle Beträge und Preise sind erfunden.
- **Umlaute:** Jede Suche findet „Müller“ auch mit „mueller“ oder „muller“ und „Kraßnig“ mit „krassnig“ (`src/lib/suche.ts`). Listen werden nach deutschem Alphabet sortiert.

## Datenschutz

Datenschutz ist in die App eingebaut, nicht nur beschrieben:

| Was | Wo |
|---|---|
| Einwilligung beim ersten Start: Name und Klasse zeigen (nötig), Profilbild (für Tutoren Pflicht) und anonyme Statistik (vorangehakt, weil sie hilft, die Seite zu verbessern; abwählbar und später änderbar); beide Knöpfe gleich groß | Begrüßung Schritt 6, `/profil` |
| Anonyme Statistik, abschaltbar: Summen je Tag, keine Personen, keine Cookies, höchstens 120 Tage. In der echten App zählt der Server, auf dem Gerät wird dafür nichts gespeichert | `src/lib/statistik.ts`, `/datenschutz` → „Anonyme Statistik“ |
| Keine Frage nach dem Alter, kein Geburtsdatum (an der CHS sind alle alt genug, um selbst zuzustimmen). Die Regeln für Schulen mit Kindern unter 14 (Okay der Eltern über die Verwaltung) bleiben im Code und ruhen | `/datenschutz` → „Dein Alter“, `src/lib/abfragen.ts` (`elternOkOffen`) |
| Kontakt über Teams: Die App öffnet nur einen Link, sie liest und speichert nichts von dem, was in Teams geschrieben wird | `/datenschutz` → „Kontakt über Microsoft Teams“ |
| Unterschriebenes Blatt: sehen nur die Person selbst, wer freigibt, und die Lehrperson für ihre eigenen Blätter; Fotos werden vor dem Speichern verkleinert | `/tutor-werden`, `/sv`, `/lehrer` |
| Pausen nur mit Begründung, die betroffene Person liest den Grund | `/sv/tutoren`, `/plattform/personen` |
| Privatsphäre-Schalter, alle mit sparsamem Startwert (gekürzter Name, wer schreiben darf, Online-Status, Lesebestätigung …) | `/profil` |
| Profilfoto freiwillig, jederzeit entfernbar; die Schule kann Fotos ganz ausschalten und ein unpassendes Foto entfernen; nach einer Löschung ist auch das Foto weg | `/profil`, `/look`, Verwaltung → Einstellungen → Datenschutz, `/admin/nutzer` |
| Eigene Daten ansehen, als Datei mitnehmen, Auskunft, Berichtigung und Löschung anfragen | `/profil` → „Meine Daten“ |
| Anfragen mit Monatsfrist für die Verwaltung; Nachrichten zeigt das Datenpaket der Verwaltung nur als Zahl | `/admin/datenanfragen` |
| Nach einer Löschung ist das Konto sofort gesperrt (die App lässt nichts mehr zu), Termine sind abgesagt, Kursplätze frei; endgültig weg nach 30 Tagen | `src/components/shell/konto-sperre.tsx` |
| Chat-Nachrichten verfallen nach der Frist, die die Schule einstellt; Zeiten im Session-Raum nach 14 Tagen | Verwaltung → Einstellungen → Datenschutz |
| Verwaltung und Lehrpersonen lesen keine Chats. Sichtbar wird nur eine einzeln gemeldete Nachricht | `/admin/nachrichten` |
| Absagen nur mit festem Grund aus einer Liste (kein Freitext, keine Gesundheitsangaben) | Absage-Dialoge |
| Zeiten im Session-Raum sieht die Verwaltung nur in einem offenen Klärungsfall | `/admin/nicht-erschienen` |
| Keine Cookies, kein Tracking, keine fremden Server (Schriften liegen bei der App), `noindex` | `/cookies` zeigt live, was im Browser liegt |
| Rechtstexte: Was die Schule noch entscheiden muss, steht in gelben Kästen. Nichts über einen Betreiber ist erfunden | `/datenschutz`, `/cookies`, `/impressum` |

Die Fristen und Texte sind Vorschläge. Vor einem echten Start müssen Direktion, Schul-IT und Datenschutzbeauftragte sie festlegen (die Liste steht in den gelben Kästen).

## Aufbau

| Was | Datei |
|---|---|
| Datenmodell (Personen, Termine, Chats, Kurse, Datenanfragen …) | `src/lib/modell.ts` |
| Beispieldaten, vom heutigen Tag aus gerechnet | `src/lib/beispiel.ts` |
| Speicher im Browser: Beispieldaten + nur die eigenen Änderungen (`localStorage`) | `src/lib/prototype-store.ts` |
| Öffentliche Vorschau (GitHub Pages): Schloss mit Passwort-Prüfwert, gesperrte Bereiche als 404, geheimer Weg im Fuß der Startseite | `src/lib/schloss.ts`, `src/components/shell/sperre.tsx`, `src/components/shell/geheimer-zugang.tsx`, `next.config.ts` |
| Lesen: „wer sieht was“, Listen, Zähler (reine Funktionen) | `src/lib/abfragen.ts` |
| Schreiben: jede Handlung der App (anfragen, absagen, melden, freigeben …) | `src/lib/aktionen.ts` |
| Datum und Zeit (Schultage, Ferien, Wochen, „in 2 Tagen“) | `src/lib/dates.ts`, `src/lib/heute-server.ts` |
| Menüs und Rollen; welche Menüpunkte je Rolle an sind (`alleTabs`, `tabAn`) | `src/lib/nav.ts`, `src/components/shell/use-ansicht.ts` |
| Tutor-Anmeldung in Stufen, Blätter je Lehrperson, Teams-Link | `src/lib/tutor-anmeldung.ts`, `src/components/screens/tutor-werden.tsx`, `src/components/screens/freigaben.tsx`, `src/components/teams-knopf.tsx` |
| Blatt als PDF (im Browser erzeugt), Upload mit Verkleinern | `src/lib/blatt-pdf.ts`, `src/lib/blatt-upload.ts` |
| Plattform-Bereich: Übersicht, Menüpunkte, Regeln, Personen, Team-Chat, QR-Studio, Statistik, Neuigkeiten senden | `src/components/plattform/` |
| Neuigkeiten: Karte, Startseiten-Kasten und Meldung beim Öffnen; Leseseite | `src/components/neuigkeiten/`; `src/components/screens/neuigkeiten.tsx` |
| Hilfe-Bot: Sprache (Umlaute, Mundart, Tippfehler), Wissen (Themen und Antworten in `wissen/`, weitere Beispielsätze in `wissen/saetze.ts`), Lernverfahren, Antwort-Logik; Oberfläche (Griff und Rahmen, das Gespräch wird erst bei Bedarf geladen); Selbsttest und Wörterliste | `src/lib/bot/`; `src/components/hilfe/`; `scripts/bot-pruefen.mjs`, `scripts/bot-fragen.txt`, `scripts/bot-woerter.mjs` |
| QR-Codes: 235 Designs, Probe-Scan, Plakat | `src/lib/qr.ts`, `src/lib/qr-plakat.ts` |
| Begrüßung, kurze Führung, Anleitung „Als App installieren“ | `src/components/screens/willkommen.tsx`, `src/components/willkommen/`, `src/components/shell/tour.tsx`, `src/components/installieren/anleitung.tsx` |
| Hülle: Seitenleiste, Kopfzeile, Handy-Leiste, Prototyp-Band, Datenschutz-Dialog, Erstbesuch, Erscheinungsbild der Schule | `src/components/shell/` |
| Eigenes Rechtsklick-Menü statt des grauen Menüs des Browsers (Zurück, Neu laden, Drucken, Links, Bilder, Text und Felder; dazu Eigenes der App: Gehe zu, Ansicht als, Hell/Dunkel, Tabelle kopieren, Link zum Abschnitt). Umschalt + Rechtsklick öffnet weiter das Menü des Browsers, langes Drücken am Handy bleibt beim Handy | `src/components/shell/kontext-menue.tsx` |
| Auswahl „Ansicht als“ (wer welche Rolle wählen darf), gemeinsam für Kopfzeile und Rechtsklick-Menü | `src/components/shell/use-ansicht-wahl.ts` |
| Suche mit Umlauten in jeder Schreibweise, deutsche Sortierung | `src/lib/suche.ts` |
| Klassen zusammenführen (`cn`): Hier sind die eigenen Tokens angemeldet. Kommt ein Token dazu, gehört es auch dorthin | `src/lib/utils.ts` |
| Screens | `src/components/screens/`, `src/components/home/`, `src/components/tutors/` |
| Finanzen: Rechnungen, Preise (Vorschläge) und Beispiele | `src/lib/finanzen-daten.ts` (Beträge in Cent) |
| Finanzen: Rechnen und Aktionen; Screens; Diagramme, Rechnungsblatt, Liste | `src/lib/finanzen.ts`; `src/components/screens/finanzen-plattform.tsx`, `finanzen-schule.tsx`; `src/components/finanzen/` |
| Erscheinungsbild: Farbrechnung (Kontrast, OKLCH), 18 Vorlagen (Designs), Export/Import; Oberfläche der Einstellungen | `src/lib/design-vorlagen.ts`; `src/components/erscheinungsbild/` |
| Profilfotos: Anzeigen, Speichern, Entfernen; Bild mit Ersatz-Figur, Zuschneiden, Bereich „Profilfoto“ | `src/lib/fotos.ts`, `src/lib/fotos-beispiel.ts`; `src/components/avatar/foto-bild.tsx`, `foto-zuschnitt.tsx`, `foto-bereich.tsx` |
| Effekte der Begrüßung (Glas-Ebene mit Vorspann, Ausweis am Haken, Handy-Film, Stempel, App-Kiste, Konfetti, Papierflieger, gleitende Schritt-Punkte) | `src/components/willkommen/` |
| Bilder für den Handy-Film und für „Als App installieren“ am Computer neu aufnehmen (wenn sich Tutoren-Übersicht oder Startseite deutlich ändern) | App starten, dann `node scripts/willkommen-film.mjs`; die Bilder liegen in `public/willkommen/` und `public/anleitung/computer-seite.webp` |
| Bewegung in der ganzen App: Seiten blenden von oben nach unten ein (`welle.ts`), Einträge rücken weich nach (`nachruecken.ts`), Knöpfe geben nach und wackeln (`knopf-physik.ts`), Karten mit `data-neigung` kippen zur Maus, das Licht dabei liegt hinter dem Inhalt (`neigung.ts`), Markierungen gleiten zum Gewählten (`gleit-marke.tsx`), Hinweisblase statt `title` (`tipps.tsx`, Attribut `data-tipp`), Hell/Dunkel als Kreis (`kreis-wechsel.ts`), Konfetti und Papierflieger (`jubel.ts`, `abflug.tsx`), ein Licht wandert auf Karten mit der Maus (`licht.ts`), ein Klick ins Leere wirft einen Ring (`klick-welle.ts`), Sprünge auf der Seite gleiten und das Ziel leuchtet auf (`sprung.ts`), Figuren atmen (`atem.ts`, ein langsamer Takt für alle) | `src/components/bewegung/`; einmal eingebaut in `bewegung.tsx` (Root-Layout) |
| Alles reagiert auf die Maus: Karten heben ihren Schatten, Karten in Listen heben sich ein Stück, Zeilen tönen sich, Felder leuchten am Rand, Symbole und Bilder machen einen kleinen Satz | `src/app/globals.css` (Abschnitt „Alles reagiert auf die Maus“) |
| Sprungmarken einer Seite, die oben stehen bleiben und den Abschnitt markieren, in dem man gerade ist (Profil, Rechtstexte) | `src/hooks/use-aktiver-abschnitt.ts`, `AbschnittsMarken` in `src/components/screens/profil.tsx`; der weiche Rand einer Zeile zum Wischen: `src/hooks/use-roll-rand.ts` |
| Kleine Bewegungen aus CSS (Symbole federn beim Zeigen und Drücken, Häkchen springen auf, Zahlen zählen hoch, die Glocke läutet) und die Federkurven `ease-feder`, `ease-feder-weich`, `ease-feder-wackel`, `ease-feder-satt` | `src/app/globals.css` (Abschnitte „Echte Federn“ und „Kleine Bewegungen“), `src/components/dashboard/hochzaehlen.tsx` |
| Diagramme der Statistik (Flächen, Balken und Ring, mit Anzeige beim Darüberfahren und Tabelle zum Umschalten) | `src/components/plattform/diagramme.tsx` |
| Wiederverwendbare Bausteine (Schalter, Hinweis, Rückfrage, Leer-Zustand, Karte mit Symbol, farbige Symbol-Kachel …) | `src/components/bausteine.tsx`, `src/components/ds.tsx` |
| Figuren als Bild: `SchildFigur` hält ein Schild mit einem Symbol (leere Seiten, Karten, Fehlerseite), `Gucker` schaut über die Kante einer Karte (Startseite, Anmeldeseite) | `src/components/schild-figur.tsx` |
| Karte mit Figur, Text und Knopf (`LageKarte`: „Alles erledigt“, „6 Aufgaben warten“), Ansprechperson bei Problemen (`KontaktKarte`) | `src/components/lage-karte.tsx` |
| Fenster: Kopf mit Symbol (`FensterTitel`) oder mit der Person, um die es geht (`FensterKopf`), grauer Fuß mit den Knöpfen (`DialogFooter`) | `src/components/bausteine.tsx`, `src/components/fenster-kopf.tsx`, `src/components/ui/dialog.tsx` |
| Zeichen je Fach, Symbol je Art von Benachrichtigung, Klassen nach Jahrgang, Kennzahlen in einer Reihe (`StatReihe`) | `src/components/fach-zeichen.tsx`, `benachrichtigung-symbol.tsx`, `stufen-reihen.tsx`, `dashboard/stat-tile.tsx` |
| Startseite: Fächer als Schlüsselanhänger mit den Figuren darüber, „So geht's“ als gezeichnete Szenen (für Lehrpersonen eigene) | `src/components/home/faecher-band.tsx`, `subject-chains.tsx`, `szenen.tsx`, `szenen-lehrer.tsx` |
| Design-Tokens | `src/app/globals.css` |
| Logo (zwei Sprechblasen: eine fragt, eine antwortet) und Spruch „Schüler-helfen-Schülern“ als Schaukel; `node scripts/logo-icons.cjs` erzeugt die App-Symbole neu | `src/components/app-logo.tsx`, `src/components/spruch.tsx`, `src/app/icon.svg` |
| Web-App-Manifest (feste Datei mit relativen Adressen, passt unter jeder Unteradresse) | `public/manifest.webmanifest` |

Seiten mit Hülle liegen in `src/app/(app)/`, die Begrüßung ohne Hülle in `src/app/(pur)/`.

**Warum nichts aufblitzt:** Der Server kennt nur die Beispieldaten, der eigene Stand liegt im Browser. Ein kleines Skript im `<head>` (`START_SKRIPT` in `src/lib/start-skript.ts`; die Datei hat bewusst kein „use client“, sonst muss der Browser beim Einlesen der Seite darauf warten und baut sie manchmal neu auf) stellt vor dem ersten Zeichnen fest, ob es ein Erstbesuch ist oder ob gespeicherte Änderungen da sind. Der Seiteninhalt erscheint dann erst, wenn der Browser den Stand eingelesen hat. Hat die Schule ein eigenes Aussehen gespeichert, setzt das Skript `data-aussehen` und verdeckt die Hülle kurz, bis die Schulfarben gelten (nicht im Plattform-Bereich und in der Begrüßung, die bleiben im Standard-Aussehen). Das Skript liest nur, es speichert nichts.

**Beispieldaten prüfen:** Dieser Lauf rechnet die Beispieldaten für mehrere Tage im Jahr (auch Ferien und Wochenende) und meldet Widersprüche, zum Beispiel einen Termin an einem schulfreien Tag oder eine Kursanmeldung aus der falschen Klasse:

```powershell
node scripts/daten-pruefen.cjs
```

### Figuren

| Was | Datei |
|---|---|
| Teile, Farben, Namen, feste Looks der Beispielpersonen | `src/lib/avatar.ts` |
| Geometrie: Kopf, Haaransatz, Arme, Hände, Beine, Schuhe; Gang als reine Rechnung je Takt (`gangPose`) | `src/lib/avatar-form.ts` |
| Zeichnung (SVG) und Bewegung, Gang-Motor (setzt die Formen in jedem Bild direkt, ohne neu zu zeichnen) | `src/components/avatar/avatar-figure.tsx` |
| Figur läuft herein: echte Seitschritte (ein Fuß am Boden bleibt stehen), leicht in Laufrichtung gedreht, dreht sich am Ziel zu dir und winkt; die Strecke wird beim Start gemessen, reicht die Zeit nicht für den ganzen Weg, startet die Figur näher und blendet sich ein (Begrüßung und „Dein Look“) | `src/components/avatar/herein-laufen.tsx` |
| Editor „Dein Look“ | `src/components/avatar/look-editor.tsx` |
| Avatar mit Hintergrund: Foto, sonst Figur | `src/components/person-avatar.tsx` |

Nach Änderungen an der Figur lohnt ein genauer Blick. Dieses Werkzeug zeichnet viele Varianten in ein Bild, ohne dass der Server laufen muss:

```powershell
node scripts/figuren-bild.cjs frisuren frisuren.png --mass=2 --spalten=8
```

Sätze: `personen-figur`, `personen-ganz` (winkend), `personen-buste`, `personen-kopf`, `zufall`, `frisuren`, `gesichter`, `augen`, `brillen`, `huete`, `oberteile`, `hosen`, `outfits`, `vorschau`, `klein`, `haende` (Nahaufnahmen der Hände), `gehen` (Filmstreifen des Gangs, `--phasen`, `--richtung`), `laufweg` (Daumenkino des Hereinlaufens, `--weg`, `--dauer`, `--bilder`; misst auch, ob ein Fuß rutscht), `heben` (Arm hebt sich zum Winken). Mit `--mass=6` und `--max=2` sieht man einzelne Figuren sehr groß. Live ansehen: `/figuren` → Hereinlaufen („Nochmal“), Gang, Hand heben und Winken.

## Design-System

Alle Werte stehen einmal in `src/app/globals.css` als CSS-Variablen und als Tailwind-Klassen:

| Was | Klassen (Beispiele) |
|---|---|
| CHS-Farben | Aus dem Schul-Logo: Orange `#F59D15` (Kunst), Rot `#E74131` (Medien), Türkis `#008C9D` (Wirtschaft), Dunkelblau `#32435D` (Mode) (`--chs-orange`, `--chs-rot`, `--chs-tuerkis`, `--chs-blau`). Das frühere Indigo-Aussehen gibt es weiter als Vorlage „Klassik“ |
| Grundfarben | Tinte `#22303F` (`text-tinte`) · Papier `#F3F4F6` (`bg-papier`) · Karte `#FFFFFF` · Seitenleiste `#2B3C54`; die genauen Werte aller Abstufungen stehen in `src/app/globals.css` |
| Marke | Türkis `#007987` (`bg-marke`, etwas dunkler als im Logo, damit weiße Schrift darauf lesbar ist) |
| Akzent | Orange `#F59D15` (`bg-cta`, für den Hauptknopf); Schrift darauf in Tinte |
| Pastell | Minze `#C7EEDD` · Pfirsich `#FCE3BD` · Lila `#DCDCF8` · Himmel `#D5ECF7` · Butter `#FFF0B8` · Rosa `#FAD6D2` (`bg-minze` … `bg-rosa`, für Fächer, Figuren und Symbol-Kacheln); Symbole und Schrift darauf im selben Farbton `text-auf-minze` … `text-auf-rosa` (mind. 4,5 : 1, hell und dunkel) |
| Status | Gut `#22A86A`, Achtung `#E8A21A`, Schlecht `#E8465A`; als Schrift (mind. 4,5 : 1) `text-gut-text` `#11704A`, `text-achtung-text` `#8A5A00`, `text-schlecht-text` `#B42339`; gefüllte Knöpfe `bg-gut-flaeche` `#17804D`, `bg-gefahr` `#C8324A` |
| Dunkel | Eigene Werte für alle Farben unter `.dark` (Kontraste geprüft) |
| Schriften | Open Sans wie auf der Schul-Website, für Überschriften (`font-heading`) und Text (`font-sans`); für Überschriften lässt sich eine andere wählen, zum Beispiel Bricolage Grotesque in der Vorlage „Klassik“; Größen `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body`, `text-small`, `text-label`, `text-knopf` |
| Radien | Aus einem Grundwert `--ds-rundung` (Standard 10 px), daraus `rounded-ctl`, `rounded-tile`, `rounded-card`, `rounded-band`. Knöpfe und Chips sind nie ganz rund, nur Avatare und der Hauptknopf |
| Schatten | `shadow-weich` (Karte mit 3D-Kante unten), `shadow-gehoben` (dieselbe Karte unter der Maus: Kante länger und in der Hauptfarbe), `shadow-klein`, `shadow-knopf` (3D-Knopf mit Kante unten, beim Drücken flacher), `shadow-schwebend`. Dieselben Werte stehen in `src/lib/design-vorlagen.ts` (`schattenFuer`) |
| Flächen | `knete` (kleine Kachel mit Licht und Kante), `kariert` (Karopapier wie im Heft, hinter leeren Seiten und Szenen), `aufkleber` (dunkle Kontur und harter Schatten für gezeichnete Dinge) |
| Layout | Seitenleiste 264 px, `h-kopf` 72 px, `px-rand` 40 px, `gap-gross` 28 px, `gap-klein` 20 px; Tippflächen mindestens 40 px |
| Handy | Untere Leiste in Dunkelblau (folgt der Seitenleisten- und Akzentfarbe der Schule: `--ds-leiste`, `--ds-leiste-rille`, `--ds-leiste-akzent`, `--ds-leiste-symbol`, `--ds-schatten-hauptknopf`), „Tutor finden“ als runder Hauptknopf in einer blickdichten Fassung |
| Erscheinungsbild der Schule | Hauptfarbe, Akzent und Rundung, eigene Farben und im Experten-Menü Vorlagen, Flächen- und Schriftfarben, Überschriften-Schrift, Schatten, flache Knöpfe und Saison-Dekoration lassen sich je Schule ändern (`src/components/shell/erscheinungsbild.tsx` setzt nur, was vom Standard abweicht, getrennt für hell und dunkel). Die Dekoration (`src/components/erscheinungsbild/girlande.tsx`) ist eine Girlande an der Kopfzeile, die den freien Platz ausmisst und als Pendel auf die Maus reagiert, dazu leises Wetter hinter allen Inhalten. Zusätzliche Variablen dafür: `--ds-schrift-titel`, `--ds-leiste`, `--ds-leiste-rille`, `--ds-leiste-akzent`. In der Vorschau nur Klassen nutzen, die direkt auf `--ds-…` zeigen (`bg-papier`, `text-tinte` …), weil `bg-card` oder `text-foreground` schon an `:root` aufgelöst sind |

Bewegung läuft über CSS, Web Animations (`src/components/bewegung/`) und die Bibliothek **Motion**. „Weniger Bewegung“ am Gerät wird beachtet (`useWenigerBewegung()` in `src/hooks/`, in Klick-Handlern `wenigerBewegung()` aus `bewegung/feder.ts`). Was ohne Ende läuft (Welle der Handy-Leiste, schwebende Rauten), ist eine reine Verschiebung aus CSS (`transform` oder `translate`) mit mehreren Schwüngen in einem Durchlauf: So rechnet die Seite im Ruhezustand nichts, das schont den Akku. Selbst gebaute Effekte sind mit `KI START`/`KI ENDE` markiert.

Beim Bauen neuer Seiten zu beachten:

- Fürs Einblenden, für die Knöpfe und fürs Nachrücken ist nichts zu tun, das gilt für jede Seite von selbst. Ausnehmen: `data-ohne-welle` (kein Einblenden), `data-ohne-druck` (kein Wackeln, z. B. für Dinge zum Ziehen), `data-ein-stueck` (kommt als Ganzes).
- Ein Umschalter nennt immer die nächste Aktion („Einblenden“, nicht „Ausgeblendet“), das Symbol passt dazu.
- Nie den Rahmen der ganzen Seite verschieben: Er wäre dann der Bezug für alles, was am Bildschirm klebt (`position: fixed`).
- Breite Tabellen am Handy: `data-quer` an den Rollbereich, `data-steht` an die erste Spalte. Dann läuft der Rand weich aus, und die erste Spalte bleibt stehen (Beispiel: `MonatsTabelle` in `src/components/finanzen/monats-diagramm.tsx`).
- Hintergründe hinter Fenstern bleiben ohne Unschärfe (`backdrop-blur`), auf einem Gerät blieb sie einmal hängen.
- Für die Antwort auf die Maus ist nichts zu tun: Alles mit `rounded-card`, `rounded-tile` oder `rounded-band`, Zeilen in Listen mit `divide-y` und in Tabellen sowie alle Felder reagieren von selbst. Eine andere Fläche bekommt `data-licht`. Ausnehmen: `data-ohne-licht` (auch alles darin), zum Beispiel ein Bild, auf dem eine Markierung genau sitzen muss. Hat eine Karte mit `data-neigung` oben ein farbiges Band, bekommt das Band `data-buehne`: Dort ist das Licht weiß statt in der Hauptfarbe.
- Leere Seiten und Listen bekommen `Leer` aus `bausteine.tsx` mit dem Symbol der Seite: Die eigene Figur schaut dann über ein Schild. Dazu gehört ein Satz, wie es losgeht, und wenn möglich ein Knopf.
- Ein Fenster beginnt mit `FensterTitel` (Symbol und Farbe passen zur Aufgabe) und endet mit `DialogFooter`. Wer etwas bis an die Kante ziehen will, rechnet mit `--fenster-rand`.
- Überschriften, Texte und Karten einer Seite beginnen an derselben linken Kante (kein eigenes `px-1` vor einer Überschrift), und am Handy gehen Karten von Rand zu Rand. Zwei Felder nebeneinander stehen mit `Feld` aus `bausteine.tsx` von selbst auf einer Höhe.
- Häkchen und Punkte sind normale `<input type="checkbox">` und `type="radio"`: Das Aussehen und der federnde Haken kommen aus `globals.css`.
- Gedruckt wird immer hell, auch aus dem dunklen Design (`src/components/theme-provider.tsx`).
- Klebt eine Leiste mit Knöpfen unter der Kopfzeile (`sticky`), bekommt sie `data-meldung-darunter`: Meldungen („Gespeichert“) erscheinen dann unter ihr statt über ihren Knöpfen (gemessen in `src/components/shell/prototyp-band.tsx`).
- Für den Rechtsklick ist nichts zu tun, das Menü der App kommt überall von selbst und erkennt Links, Bilder, Felder, Tabellen und Abschnitte mit `id`. Braucht ein Element ein eigenes Menü, ruft es in seinem `contextmenu`-Handler `preventDefault()` auf, dann bleibt das Menü der App zu.
- Werte, die der Code selbst setzt (`useMotionValue` im `style`), nie an ein Motion-Element mit `initial` hängen, sondern an eines ohne. Motion setzt sie dort auf den Anfang zurück, sobald React das Element ein zweites Mal einhängt, und das passiert im Entwickler-Modus (`start.bat`) immer. So war die Hinweisblase dort einmal leer.
- Nie hart an eine Stelle springen (`window.scrollTo`, `scrollIntoView` ohne `behavior`, `focus()` auf etwas außerhalb des Bildes). Ein Link auf eine Marke derselben Seite (`href="#konto"`) gleitet von selbst und lässt das Ziel aufleuchten. Aus dem Code: `gleiteZu(ziel)`, `zeige(element)` oder `fokusZeigen(feld)` aus `bewegung/sprung.ts`. Abstand zur Kopfzeile über `scroll-mt-…` am Ziel.

## Technik

Next.js 16 (App Router, TypeScript, `cacheComponents`), Tailwind CSS 4, shadcn/ui (Radix), Motion, lucide-Symbole. Dazu `pdf-lib` (Blätter und Plakate als PDF), `qrcode-generator` (QR-Codes) und `jsqr` (Probe-Scan). Alles läuft im Browser.

**Später mit echter Datenbank:** Gelesen wird nur in `src/lib/abfragen.ts`, geschrieben nur in `src/lib/aktionen.ts`. Für eine echte Datenbank werden diese beiden Dateien und `src/lib/prototype-store.ts` ersetzt; die Screens bleiben. Die Adressen für „In Teams schreiben“ kommen dann aus der Anmeldung mit dem Schulkonto.

- `npm run lint` prüft den Code, `npm run build` baut die fertige Version.
- Wichtig bei Next 16: Beim Zeichnen keine Uhrzeit und keinen Zufall lesen (`new Date()`, `Math.random()`). Das heutige Datum kommt über `useHeute()`, die Uhrzeit nur in Klick-Handlern oder Effekten.
- Zum Ausprobieren mit leerem Speicher: Jede Unteradresse wie <http://test.localhost:3000> hat im Browser ihren eigenen Speicher. So lässt sich der Erstbesuch testen, ohne den eigenen Stand zu löschen.
- Hat irgendeine Seite einen Übersetzungsfehler (z. B. einen fehlenden Import), antwortet der Entwicklungs-Server auf allen Seiten mit Fehler 500. `npx tsc --noEmit -p .` zeigt die Stelle.
- Tailwind sucht Klassen nur in `src/` (`@import "tailwindcss" source("../")`). Grund: Nextcloud legt Platzhalter-Dateien (z. B. in „Duobilder Fuer Skins“) an, die nicht lokal liegen und den Build abbrechen ließen.
- Eine Schrift mit Namen in Anführungszeichen direkt in `@theme` (z. B. `--font-sans: "Eszett", …`) ließ Tailwind beim Übersetzen weg. Darum steht der Name in einer eigenen Variable (`--ds-eszett`).
- `.sync-exclude.lst` soll dem Nextcloud-Client sagen, dass er `node_modules` und `.next` nicht synchronisiert.
