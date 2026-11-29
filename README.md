# Nachhilfe CHS Villach – Design-Prototyp

Klickbarer Prototyp der schulinternen Nachhilfe-App. Alle Personen und Daten sind erfunden. Es gibt keine Datenbank und keine Anmeldung: Was man anklickt, bleibt im Browser auf dem eigenen Gerät.
Grundlage ist der Bauplan „Schulinterne Nachhilfe-App (CHS Villach)“, Abschnitt „Design-System“.

> `Design-Prototyp-Screens.pdf` zeigt alle 39 Screens am Computer und am Handy (Stand 29. November 2026).
> `styleguide/` enthält den Styleguide (Corporate Design Manual) mit Logo, Farben, Schrift, Moodboard und Mockups sowie alle Logo-Dateien (SVG, PDF, PNG).
> `Figuren-Vorher-Nachher.png` zeigt die Figuren vor und nach dem Neuzeichnen.
> `Sicherung-vor-Umbau-2026-11-28.zip` enthält den Stand vor dem Umbau (`src`, `public`, README, `package.json`, `next.config.ts`), falls etwas von früher gebraucht wird.

## Starten

Voraussetzung: Node.js 20 oder neuer.

```powershell
npm install
npm run dev
```

Dann <http://localhost:3000> im Browser öffnen. Beim allerersten Besuch kommt die Begrüßung, danach die Startseite.

### Online auf GitHub Pages

Der Ablauf `.github/workflows/pages.yml` baut die App bei jedem Hochladen auf `main` als statische Seite und stellt sie auf GitHub Pages. Einmalig einschalten: im Repository **Settings → Pages → Source: „GitHub Actions“**. Danach liegt sie unter `https://<name>.github.io/<repository>/`.

Selbst ausprobieren (PowerShell):

```powershell
$env:PAGES_BASIS = "/nachhilfe-chs-villach"; npx next build; npm run pages; Remove-Item Env:PAGES_BASIS
```

Das Ergebnis liegt in `out/`. Ohne `PAGES_BASIS` baut `next build` wie gewohnt. Im statischen Export sind `cacheComponents` und Partial Prerendering aus (geht dort nicht), das heutige Datum steht beim Bauen in der Seite und wird im Browser mit der Uhr abgeglichen (`src/lib/heute-statisch.ts`). `scripts/pages-nachbereiten.cjs` legt die Vorab-Lade-Dateien so ab, wie der Browser sie anfragt, und schreibt `.nojekyll`.

## Was drin ist

| Bereich | Adressen |
|---|---|
| Begrüßung | `/willkommen` (4 Schritte: Willkommen, Dein Tag, Dein Look, Deine Daten; `?schritt=2` springt direkt) |
| Schüler | `/` (Startseite), `/tutoren` (`?fach=…`, `?buchen=<id>`), `/meine-tutoren`, `/buchungen`, `/kurse`, `/tutor-werden` |
| Tutor | `/meine-schueler`, `/sessions`, `/zertifikat` |
| Für alle Schüler | `/kalender`, `/nachrichten` (`?mit=<id>`), `/session-raum` (`?termin=<id>`), `/look` |
| Lehrperson | `/lehrer`, `/lehrer/kurs-erstellen`, `/lehrer/nachrichten` |
| Schuladmin | `/admin`, `/admin/bewerbungen`, `/admin/nutzer`, `/admin/sessions`, `/admin/foerderkurse`, `/admin/foerderkurs-erstellen`, `/admin/nicht-erschienen`, `/admin/stornierungen`, `/admin/datenanfragen`, `/admin/nachrichten`, `/admin/einstellungen` |
| Plattform-Admin | `/plattform`, `/plattform/werbung`, `/plattform/schuladmins` |
| Alle Rollen | `/profil` (Profil & Privatsphäre), `/hilfe`, `/datenschutz`, `/cookies`, `/impressum` |
| Nur zum Prüfen | `/figuren` (alle Figuren-Teile nebeneinander, nicht verlinkt) |

- **„Ansicht als …“** oben rechts wechselt zwischen den Rollen. Jede Rolle hat eine erfundene Testperson: Lena Moser (Schülerin und Tutorin), Petra Url (Lehrperson), Andrea Kofler (Schuladmin), Basti Klaus (Plattform-Admin).
- **Alles hängt zusammen:** Eine Anfrage von Lena erscheint bei der Tutorin, eine Meldung landet bei der Verwaltung, eine Kursanmeldung bei der Lehrperson. Rote Zähler im Menü und die Glocke zeigen, was offen ist.
- **Termine sind immer aktuell:** Die Beispieldaten werden vom heutigen Tag aus gerechnet. Es gibt keine fest eingetragenen Daten, die veralten. Termine liegen nur auf Schultagen: Wochenenden, Feiertage und die Kärntner Schulferien werden übersprungen (`schulfrei()` in `src/lib/dates.ts`).
- **Zurücksetzen:** Konto-Menü → „Abmelden“ oder `/cookies` → „Alles auf diesem Gerät löschen“. Danach ist alles wie beim ersten Öffnen.
- **Handy:** Jede Rolle hat ihr Menü (Knopf oben links). Schüler haben zusätzlich die untere Leiste mit „Session buchen“ als Hauptknopf in einer blickdichten Fassung.
- **Einstellungen der Schule wirken überall:** Hauptfarbe, Akzentfarbe und Rundung (Verwaltung → Einstellungen → Erscheinungsbild) gelten für die ganze App. Ein ausgeschaltetes Modul (Förderkurse, Chat, Zertifikat) verschwindet auch aus den Menüs.
- **Umlaute:** Jede Suche findet „Müller“ auch mit „mueller“ oder „muller“ und „Kraßnig“ mit „krassnig“ (`src/lib/suche.ts`). Listen werden nach deutschem Alphabet sortiert.

## Datenschutz

Datenschutz ist in die App eingebaut, nicht nur beschrieben:

| Was | Wo |
|---|---|
| Kurze Info mit Kenntnisnahme beim ersten Start, Frage „schon 14?“ (nur ja/nein, kein Geburtsdatum) | Begrüßung Schritt 4, sonst Dialog „Kurz zu deinen Daten“ |
| Unter 14: Umsehen geht, Buchen und Schreiben erst nach dem Okay der Eltern (Verwaltung schaltet frei) | `/admin/datenanfragen` |
| Privatsphäre-Schalter, alle mit sparsamem Startwert (gekürzter Name, wer schreiben darf, Online-Status, Lesebestätigung …) | `/profil` |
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
| Lesen: „wer sieht was“, Listen, Zähler (reine Funktionen) | `src/lib/abfragen.ts` |
| Schreiben: jede Handlung der App (anfragen, absagen, melden, freigeben …) | `src/lib/aktionen.ts` |
| Datum und Zeit (Schultage, Ferien, Wochen, „in 2 Tagen“) | `src/lib/dates.ts`, `src/lib/heute-server.ts` |
| Menüs und Rollen | `src/lib/nav.ts`, `src/components/shell/use-ansicht.ts` |
| Hülle: Seitenleiste, Kopfzeile, Handy-Leiste, Prototyp-Band, Datenschutz-Dialog, Erstbesuch, Erscheinungsbild der Schule | `src/components/shell/` |
| Suche mit Umlauten in jeder Schreibweise, deutsche Sortierung | `src/lib/suche.ts` |
| Klassen zusammenführen (`cn`): Hier sind die eigenen Tokens angemeldet. Kommt ein Token dazu, gehört es auch dorthin | `src/lib/utils.ts` |
| Screens | `src/components/screens/`, `src/components/home/`, `src/components/tutors/` |
| Wiederverwendbare Bausteine (Schalter, Hinweis, Rückfrage, Leer-Zustand …) | `src/components/bausteine.tsx`, `src/components/ds.tsx` |
| Design-Tokens | `src/app/globals.css` |

Seiten mit Hülle liegen in `src/app/(app)/`, die Begrüßung ohne Hülle in `src/app/(pur)/`.

**Warum nichts aufblitzt:** Der Server kennt nur die Beispieldaten, der eigene Stand liegt im Browser. Ein kleines Skript im `<head>` (`START_SKRIPT` in `src/components/shell/erst-besuch.tsx`) stellt vor dem ersten Zeichnen fest, ob es ein Erstbesuch ist oder ob gespeicherte Änderungen da sind. Der Seiteninhalt erscheint dann erst, wenn der Browser den Stand eingelesen hat. Das Skript liest nur, es speichert nichts.

**Beispieldaten prüfen:** Dieser Lauf rechnet die Beispieldaten für mehrere Tage im Jahr (auch Ferien und Wochenende) und meldet Widersprüche, zum Beispiel einen Termin an einem schulfreien Tag oder eine Kursanmeldung aus der falschen Klasse:

```powershell
node scripts/daten-pruefen.cjs
```

### Figuren

| Was | Datei |
|---|---|
| Teile, Farben, Namen, feste Looks der Beispielpersonen | `src/lib/avatar.ts` |
| Geometrie: Kopf, Haaransatz, Arme, Beine, Schuhe | `src/lib/avatar-form.ts` |
| Zeichnung (SVG) und Bewegung | `src/components/avatar/avatar-figure.tsx` |
| Editor „Dein Look“ | `src/components/avatar/look-editor.tsx` |
| Runder Avatar mit Hintergrund | `src/components/person-avatar.tsx` |

Nach Änderungen an der Figur lohnt ein genauer Blick. Dieses Werkzeug zeichnet viele Varianten in ein Bild, ohne dass der Server laufen muss:

```powershell
node scripts/figuren-bild.cjs frisuren frisuren.png --mass=2 --spalten=8
```

Sätze: `personen-figur`, `personen-ganz` (winkend), `personen-buste`, `personen-kopf`, `zufall`, `frisuren`, `gesichter`, `augen`, `brillen`, `huete`, `oberteile`, `hosen`, `outfits`, `vorschau`, `klein`. Mit `--mass=6` und `--max=2` sieht man einzelne Figuren sehr groß.

## Design-System

Alle Werte stehen einmal in `src/app/globals.css` als CSS-Variablen und als Tailwind-Klassen:

| Was | Klassen (Beispiele) |
|---|---|
| Grundfarben | Tinte `#1B1F3B` (`text-tinte`) · Gedämpft `#62667D` (`text-gedaempft`) · Papier `#FAF7F2` (`bg-papier`) · Karte `#FFFFFF` · Vertieft `#F2EEE7` · Linie `#E9E3D9` |
| Marke | Indigo `#5B5BF7` (`bg-marke`), hell `#E6E5FF`, tief `#3D3DC9` |
| Akzent | Orange `#FF7A45` (`bg-cta`, nur für „Session buchen“), hell `#FFE3D6`, tief `#C9501F`; Schrift darauf in Tinte |
| Pastell | Minze `#C7EEDD` · Pfirsich `#FFDCC8` · Lila `#DFD8FF` · Himmel `#CFE6FF` · Butter `#FFF0B8` · Rosa `#FFD3DE` (`bg-minze` … `bg-rosa`, für Fächer und Avatar-Hintergründe) |
| Status | Gut `#22A86A`, Achtung `#E8A21A`, Schlecht `#E8465A`; als Schrift (mind. 4,5 : 1) `text-gut-text` `#11704A`, `text-achtung-text` `#8A5A00`, `text-schlecht-text` `#B42339`; gefüllte Knöpfe `bg-gut-flaeche` `#17804D`, `bg-gefahr` `#C8324A` |
| Dunkel | Eigene Werte für alle Farben unter `.dark` (Kontraste geprüft) |
| Schriften | `font-heading` (Bricolage Grotesque, Überschriften), `font-sans` (Plus Jakarta Sans, Text; nur das „ß“ kommt aus einer Systemschrift, weil es in Plus Jakarta Sans wie ein β aussieht); Größen `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body`, `text-small`, `text-label`, `text-knopf` |
| Radien | Aus einem Grundwert `--ds-rundung` (Standard 12 px): `rounded-ctl` 12 · `rounded-tile` 16 · `rounded-card` 20 · `rounded-band` 28. Knöpfe und Chips sind nie ganz rund, nur Avatare und der Hauptknopf |
| Schatten | `shadow-weich`, `shadow-knopf` (3D-Knopf mit Kante unten, beim Drücken flacher), `shadow-schwebend` |
| Layout | Seitenleiste 264 px, `h-kopf` 72 px, `px-rand` 40 px, `gap-gross` 28 px, `gap-klein` 20 px; Tippflächen mindestens 40 px |
| Handy | Untere Leiste in Dunkelblau, „Session buchen“ als runder Hauptknopf in einer blickdichten Fassung |
| Erscheinungsbild der Schule | Hauptfarbe, Akzent und Rundung lassen sich je Schule ändern (`src/components/shell/erscheinungsbild.tsx`) |

Bewegung läuft über die Bibliothek **Motion**. „Weniger Bewegung“ am Gerät wird beachtet (`useWenigerBewegung()` in `src/hooks/`). Selbst gebaute Effekte sind mit `KI START`/`KI ENDE` markiert.

## Technik

Next.js 16 (App Router, TypeScript, `cacheComponents`), Tailwind CSS 4, shadcn/ui (Radix), Motion, lucide-Symbole.

- `npm run lint` prüft den Code, `npm run build` baut die fertige Version.
- Wichtig bei Next 16: Beim Zeichnen keine Uhrzeit und keinen Zufall lesen (`new Date()`, `Math.random()`). Das heutige Datum kommt über `useHeute()`, die Uhrzeit nur in Klick-Handlern oder Effekten.
- Zum Ausprobieren mit leerem Speicher: Jede Unteradresse wie <http://test.localhost:3000> hat im Browser ihren eigenen Speicher. So lässt sich der Erstbesuch testen, ohne den eigenen Stand zu löschen.
- Hat irgendeine Seite einen Übersetzungsfehler (z. B. einen fehlenden Import), antwortet der Entwicklungs-Server auf allen Seiten mit Fehler 500. `npx tsc --noEmit -p .` zeigt die Stelle.
- Tailwind sucht Klassen nur in `src/` (`@import "tailwindcss" source("../")`). Grund: Nextcloud legt Platzhalter-Dateien (z. B. in „Duobilder Fuer Skins“) an, die nicht lokal liegen und den Build abbrechen ließen.
- Eine Schrift mit Namen in Anführungszeichen direkt in `@theme` (z. B. `--font-sans: "Eszett", …`) ließ Tailwind beim Übersetzen weg. Darum steht der Name in einer eigenen Variable (`--ds-eszett`).
- `.sync-exclude.lst` soll dem Nextcloud-Client sagen, dass er `node_modules` und `.next` nicht synchronisiert.
