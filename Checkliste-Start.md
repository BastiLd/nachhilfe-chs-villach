# Checkliste: Vom Prototyp zur echten Nachhilfe-App

Stand: 2. Dezember 2026. Diese Liste gehen wir gemeinsam durch. Umgesetzt wird erst, wenn alle Fragen beantwortet sind.

**Zeichen:** 🙋 brauche ich von dir · 🏫 entscheidet oder erledigt die Schule (Direktion, Schul-IT, Datenschutzbeauftragter) · 🤖 setze ich um · ✅ passt schon

## Das Wichtigste vorweg

1. **Zeigen kann man die App heute schon, benutzen noch nicht.** Alles, was jemand eintippt, bleibt im Browser seines eigenen Geräts. Meldet sich eine Schülerin als Tutorin an, sieht das die SV nicht. Für den echten Betrieb braucht es einen Server mit Datenbank und die Anmeldung mit dem Microsoft-Schulkonto. Das ist der größte Brocken.
2. **Die Schule muss Betreiberin werden.** Datenschutz, Offenlegung und Verträge brauchen eine verantwortliche Stelle. An österreichischen Schulen ist das grundsätzlich die Schulleitung (§ 4 Abs. 1 Z 1 Bildungsdokumentationsgesetz 2020, so steht es auch auf der Seite des Bildungsministeriums). Heute stehst du als minderjähriger Privatmensch in der Offenlegung. Im echten Betrieb wärst du damit persönlich verantwortlich. Das sollten wir nicht tun.
3. **Beim Datenschutz ist schon sehr viel fertig:** keine Cookies, keine fremden Dienste, sparsame Voreinstellungen, Rechte-Anfragen direkt in der App. Es fehlen vor allem Angaben, die nur die Schule machen kann.

## Wann ist die App „startklar“?

- [ ] Anmeldung mit dem Schulkonto, Daten auf einem Server in der EU, Vertrag mit dem Anbieter im Namen der Schule
- [ ] Die Direktion hat die App als Angebot der Schule übernommen und die Punkte in Teil 3 entschieden
- [ ] Datenschutz, Cookies und Offenlegung sind fertig, ohne gelbe Kästen
- [ ] Die SV hat die App mit echten Konten ausprobiert, die Fehler sind behoben
- [ ] Es ist klar, wer was macht (Freigaben, Verwaltung, Technik, Vertretung) und was bei einer Datenpanne passiert

## Teil 1: Was das Gesetz verlangt, und wo wir stehen

Die CHS Villach ist eine Bundesschule (Höhere Bundeslehranstalt). Darum gelten fast nur Bundesgesetze. Aus Kärnten zählen die **Bildungsdirektion für Kärnten** (Schulbehörde; dort sitzt auch der Datenschutzbeauftragte für die Schulen) und die **Kärntner Schulferien** (die App kennt sie schon). Kärntner Landesgesetze wie der Jugendschutz betreffen höchstens Inhalte, zum Beispiel eine Neuigkeit über eine Veranstaltung.

| Thema | Was gilt | Stand bei uns |
|---|---|---|
| Datenschutz (DSGVO, Datenschutzgesetz) | Verantwortliche Stelle, Rechtsgrundlage, Information (Art. 13), Rechte, Sicherheit (Art. 32), Verträge mit Anbietern (Art. 28), Verzeichnis der Verarbeitungen (Art. 30) | Texte großteils fertig. Es fehlen Verantwortliche, Anbieter und Fristen 🏫 |
| Wer verantwortlich ist | An Schulen grundsätzlich die Schulleitung. Datenschutzbeauftragter: der der Bildungsdirektion Kärnten | Die Direktion muss zustimmen 🏫 |
| Alter 14 (§ 4 Abs. 4 DSG) | Ab 14 willigt man selbst ein, darunter die Eltern | ✅ eingebaut (Altersfrage ohne Geburtsdatum, Eltern-OK) |
| Cookies und Browser-Speicher (§ 165 Abs. 3 TKG 2021) | Ohne Zustimmung nur, was unbedingt nötig ist | ✅ keine Cookies, Statistik nur mit Zustimmung. Die echte App bekommt ein Sitzungs-Cookie für die Anmeldung (nötig). **Ein Cookie-Banner braucht es nicht** |
| Offenlegung (§ 25 Mediengesetz) | Name und Sitz des Medieninhabers, ständig leicht auffindbar | Steht drin, aber mit dir als Medieninhaber. Auf die Schule umstellen 🤖🏫 |
| Impressum für Online-Dienste (§ 5 E-Commerce-Gesetz) | Gilt nur für Dienste, die normalerweise etwas kosten (dazu zählt auch: mit Werbung finanziert) | Ohne Werbung keine Pflicht. Die Kontaktdaten der Schule geben wir trotzdem an 🤖 |
| Werbung in der Schule (§ 46 Abs. 3 SchUG) | Nur wenn die Schulleitung zustimmt und die Aufgaben der Schule nicht leiden | Empfehlung: keine Werbung 🙋 |
| Kinderschutzkonzept (§ 44 SchUG, Pflicht seit dem Schuljahr 2024/25) | Jede Schule hat eines, mit Risikoanalyse und Meldewegen | Die App bringt Schülerinnen und Schüler zusammen: Treffpunkte und Meldewege abstimmen 🏫 |
| Fotos (§ 78 Urheberrechtsgesetz, DSGVO) | Bilder von Personen nur mit deren Zustimmung | ✅ Ein Profilfoto lädt jede Person selbst hoch. Bei Neuigkeiten: nur eigene oder erlaubte Bilder 🤖 |
| Freiwillige Einwilligung (Art. 7 Abs. 4 DSGVO) | Eine Einwilligung darf keine Bedingung für etwas anderes sein | Die Foto-Pflicht für Tutoren ist heikel, siehe Frage 6 🙋 |
| Barrierefreiheit (Web-Zugänglichkeits-Gesetz) | Websites von Schulen sind ausgenommen, außer wesentliche Verwaltungsfunktionen | Keine Pflicht. Wir prüfen trotzdem nach WCAG 2.1 AA 🤖 |
| KI-Verordnung (Art. 50, gilt seit August 2026) | Ein Chatbot muss erkennbar ein Bot sein | ✅ „Hilfe-Bot“, läuft nur im Browser, speichert nichts |
| Freie Programme (Lizenzen von Next.js, React, Schriften …) | Bei MIT, Apache und OFL gehört der Lizenztext dazu | Eine Seite „Verwendete Programme“ fehlt noch 🤖 |

**Was ihr nach unserer Einschätzung nicht braucht**, solange es kostenlos, ohne Werbung und nur für die Schule bleibt: Cookie-Banner, Gewerbeschein, Kennzeichnung von Werbung, Pflichten aus dem Digital Services Act, eine Barrierefreiheitserklärung (freiwillig möglich).

> Das ist eine sorgfältige Zusammenstellung, aber keine Rechtsberatung. Die Direktion stimmt die fertigen Texte mit dem Datenschutzbeauftragten der Bildungsdirektion Kärnten ab. Dafür ist er laut Bildungsministerium auch da.

## Teil 2: Fragen an dich 🙋

Zu jeder Frage steht meine Empfehlung. Wenn du einverstanden bist, reicht „wie empfohlen“.

### Grundsätzliches

1. **Soll die App offiziell ein Angebot der CHS werden** (die Schule ist verantwortlich, die SV setzt um und betreut)? Empfehlung: **Ja.** Sonst wärst du persönlich verantwortlich für Datenschutz und Offenlegung, und der Vertrag mit dem Server-Anbieter liefe auf dich oder deine Eltern.
2. **Wen meinst du mit „Schuladmin“?** Die Direktion, die Schul-IT (verwaltet Microsoft 365 und Teams) oder die Medienabteilung (macht die Schulwebsite)? Mit wem redest du zuerst? Für jede Stelle steht in Teil 3 eine eigene Liste.

### Was beim Start drin ist

3. **Klein starten:** Tutoren finden, „In Teams schreiben“, Tutor werden mit Freigabe durch die SV, Neuigkeiten, Hilfe mit Bot, Profil & Privatsphäre, Rechtsseiten. Was heute schon ausgeschaltet ist (Buchen, Kalender, Chat, Session-Raum, Förderkurse, Dein Look, Zertifikat, SV-Team-Chat), kommt nicht in die echte Version. Der Code bleibt für später. Empfehlung: **Ja.**
4. **Werbung, Lizenzen, Finanzen und „andere Schulen“ ganz weglassen?** Empfehlung: **Ja.** Werbung an der Schule müsste die Direktion erlauben (§ 46 Abs. 3 SchUG), und mit Werbung kämen weitere Pflichten dazu (E-Commerce-Gesetz, Werberecht). Die Plattform für mehrere Schulen kann später kommen.
5. **Wie bestätigt die Lehrperson?** a) Wie bisher: Blatt drucken, unterschreiben lassen, Foto hochladen. b) Die Lehrperson tippt in der App auf „Einverstanden“ (sie meldet sich ja auch mit dem Schulkonto an). Empfehlung: **b.** Dann werden keine Fotos von Unterschriften gespeichert, und es geht schneller. Das Blatt kann als Ausweichweg bleiben.
6. **Profilfoto für Tutoren: Pflicht oder freiwillig?** Empfehlung: **freiwillig, aber empfohlen.** Stützt sich die App auf Einwilligungen, darf das Foto keine Bedingung sein, um Tutor zu werden (Art. 7 Abs. 4 DSGVO). Name, Klasse und das Teams-Profil reichen zum Wiedererkennen. Will die Direktion die Pflicht ausdrücklich, kann sie bleiben.
7. **Anonyme Statistik behalten** (nur mit Zustimmung, nur Summen je Tag)? Empfehlung: **Ja.**
8. **Für den Start keine E-Mail-Benachrichtigungen** (nur die Glocke in der App)? Empfehlung: **Ja.** Für E-Mails bräuchte es einen weiteren Anbieter samt Vertrag.

### Technik

9. **Kannst du an der CHS in Teams anderen Schülerinnen und Schülern privat (1:1) schreiben?** Hat die Schule das gesperrt, funktioniert „In Teams schreiben“ nicht. Dann klären wir das mit der Schul-IT.
10. **Server und Geld:** Darf der Betrieb etwas kosten (ungefähr 5 bis 15 € im Monat)? Wer könnte zahlen (Schule, SV, Elternverein)? Weißt du, ob die Schule eigenen Webspace oder einen Server hat? Meine Empfehlung steht in Teil 4 unter „Server“.
11. **Adresse:** Vorschlag **nachhilfe.chs-villach.at** (die Schul-IT richtet sie ein). Oder hast du einen anderen Wunsch?
12. **GitHub:** Die Vorschau auf bastild.github.io bis zum Start behalten und danach abschalten? Soll das Repository öffentlich bleiben (es kommen keine Passwörter und keine Daten hinein) oder privat werden? Empfehlung: **Vorschau bis zum Start, Repository öffentlich lassen.**

### Menschen und Rollen

13. **Wer macht was?** Bleibst du technischer Admin? Wer vertritt dich mit Admin-Rechten (wenn du krank bist oder später die Schule verlässt)? Wer könnte in der App die „Verwaltung“ sein (Datenanfragen, Eltern-OK unter 14, Meldungen), zum Beispiel eine Lehrperson, die die SV betreut? Geben alle SV-Mitglieder Tutoren frei oder nur bestimmte?
14. **Regeln für die Nachhilfe:** Soll ich eine kurze Seite „So läuft’s bei uns“ schreiben (kostenlos, respektvoll, wo man sich trifft, wie man etwas meldet, wann die SV pausiert)? Empfehlung: **Ja.** Wo man sich treffen darf, legt die Direktion fest.

### Texte

15. **Schuldaten als Entwurf:** Darf ich die Angaben aus der offiziellen Datenschutzinformation der CHS (Schulleitung als Verantwortliche, Anschrift, Datenschutzbeauftragter der Bildungsdirektion Kärnten) schon in Datenschutz und Offenlegung eintragen, deutlich markiert als „Entwurf, von der Direktion zu bestätigen“? Empfehlung: **Ja.** Dann sieht die Direktion beim Gespräch gleich fertige Texte.
16. **Name:** Bleibt es bei „Nachhilfe“ (mit „CHS Villach“ dahinter)?

## Teil 3: Für die Gespräche an der Schule 🏫

Daraus mache ich eine ausdruckbare Gesprächsvorlage (ein bis zwei Seiten), sobald Teil 2 beantwortet ist.

### Direktion

- [ ] Die App wird ein Angebot der Schule. Verantwortlich ist die Schulleitung, die SV setzt um und betreut.
- [ ] Rechtsgrundlage **Einwilligung**, wie bei anderen freiwilligen Angeboten der CHS (die Datenschutzinformation der Schule nennt dafür zum Beispiel die Essensbestellung).
- [ ] Rollen festlegen: Wer gibt Tutoren frei (SV), wer ist „Verwaltung“ in der App, wer ist technischer Admin und wer vertritt ihn.
- [ ] Alle mit Admin- oder Freigabe-Rechten unterschreiben eine **Verschwiegenheitserklärung**, weil sie Daten anderer Schülerinnen und Schüler sehen (Art. 29 und Art. 32 Abs. 4 DSGVO, angelehnt an das Datengeheimnis nach § 6 DSG). Die Vorlage mache ich.
- [ ] **Speicherfristen** bestätigen. Die Vorschläge stehen in der Datenschutzerklärung unter „Wie lange wir speichern“.
- [ ] **Keine Werbung** (§ 46 Abs. 3 SchUG).
- [ ] Erlaubnis für **Name und Logo der CHS** in der App, auf QR-Plakaten und in den Werbevideos.
- [ ] **Treffen vor Ort:** Wo und wann ist Nachhilfe erlaubt (zum Beispiel nur im Schulhaus)? Gilt dabei die Schülerunfallversicherung?
- [ ] **Kinderschutzkonzept:** Passt die App dazu? Wen nennen wir auf der Hilfe-Seite als Ansprechperson (Kinderschutzteam, Vertrauenslehrer)?
- [ ] **Unter 14:** Formular für die Eltern (die Vorlage mache ich), Ablage im Sekretariat.
- [ ] Den **Datenschutzbeauftragten der Bildungsdirektion Kärnten** einbinden: Eintrag ins Verzeichnis der Verarbeitungstätigkeiten, Prüfung, ob eine Datenschutz-Folgenabschätzung nötig ist (eher nein, aber es geht um Jugendliche), Vertrag mit dem Server-Anbieter. Die Entwürfe mache ich. Das Ministerium hat dafür auch Muster (Auftragsverarbeitung, Folgenabschätzung).
- [ ] Den **Vertrag mit dem Server-Anbieter** (Auftragsverarbeitung, Art. 28 DSGVO) schließt die Schule. Wer zahlt?
- [ ] **Weiterbetrieb:** Wer übernimmt, wenn du die Schule verlässt? Die Schule bekommt ein Nutzungsrecht am Code (zum Beispiel eine freie Lizenz wie MIT, mit deinen Eltern abgestimmt).
- [ ] Freiwillig: die Schulpartner im Schulgemeinschaftsausschuss informieren.

### Schul-IT (Microsoft 365)

- [ ] **Anmeldung mit dem Schulkonto freigeben:** eine App-Registrierung in Microsoft Entra ID, nur mit Grundrechten (Name und E-Mail-Adresse). Eine Schritt-für-Schritt-Anleitung mache ich.
- [ ] **Teams:** Dürfen Schülerinnen und Schüler einander 1:1 schreiben?
- [ ] Woran erkennt man Lehrer- und Schülerkonten? Steht die Klasse im Konto?
- [ ] Die **Adresse** einrichten (DNS-Eintrag, zum Beispiel für nachhilfe.chs-villach.at).
- [ ] Gibt es für Hosting an Bundesschulen Vorgaben des Bildungsministeriums oder der Bildungsdirektion (IKT-Schulverordnung)?
- [ ] Wie erfährt die App, wer die Schule verlassen hat, damit das Konto gelöscht wird? Vorschlag: Wer sich ein ganzes Schuljahr nicht angemeldet hat, wird gelöscht; Abschlussklassen nach Schulschluss.
- [ ] Für alle mit Admin-Rechten: Anmeldung mit zweitem Faktor (stellt die Schule in Microsoft 365 ein).

### Medienabteilung (Schulwebsite)

- [ ] Link oder Kachel auf chs-villach.at, zum Beispiel auf der Seite der Schülervertretung.
- [ ] Nur zur Info, falls es passt: Die Datenschutzerklärung der Schulwebsite nennt noch das „Privacy Shield“, das seit 2020 nicht mehr gilt.

## Teil 4: Was ich umsetze 🤖

### Server (meine Empfehlung zu Frage 10)

| Weg | Gut | Weniger gut |
|---|---|---|
| **A. Kleiner Server bei einem Anbieter mit Sitz in der EU** (zum Beispiel Hetzner in Deutschland oder ein österreichischer Anbieter), Anmeldung mit dem Schulkonto. **Meine Empfehlung** | Daten bleiben in der EU; der Server prüft jede Regel „wer sieht was“; rund 5 bis 15 € im Monat | Updates und Sicherungen müssen laufen (richte ich automatisch ein); ein Vertrag ist nötig |
| B. Alles im Microsoft 365 der Schule (Daten in SharePoint-Listen) | Kein neuer Anbieter, kein neuer Vertrag, kostenlos | Braucht viel Hilfe der Schul-IT; feine Regeln (zum Beispiel: nur die eigene Lehrperson sieht das Blatt) sind schwer umzusetzen |
| C. Bequeme US-Cloud mit EU-Rechenzentrum (zum Beispiel Vercel und Supabase) | Am schnellsten gebaut | US-Firmen: Der Datenschutzbeauftragte müsste die Übermittlung prüfen. Für Schülerdaten nicht empfohlen |

### Schritt A: gleich nach deinen Antworten, ohne die Schule

- [ ] Startumfang fest einstellen. Ausgeschaltetes, Werbung, Finanzen und andere Schulen aus der echten Version nehmen (bleibt im Code)
- [ ] Zwei Fassungen: **Vorschau** (wie heute, mit Testpersonen) und **echte App** (ohne Prototyp-Band, ohne „Ansicht als …“, ohne Testpersonen, ohne geheimen Zugang, ohne `/figuren`)
- [ ] Datenschutz, Cookies und Offenlegung für die echte App umschreiben (nur was es wirklich gibt), mit den Schuldaten als Entwurf (Frage 15)
- [ ] Regeln-Seite (Frage 14) und Ansprechpersonen bei Problemen
- [ ] „Bastian“ steht an mehreren Stellen fest im Text (Hilfe, Führung, Startseite, Fußzeile). Das wird an einer Stelle einstellbar, damit eine Übergabe einfach ist
- [ ] Seite „Verwendete Programme“ mit den Lizenzen
- [ ] Barrierefreiheit prüfen (automatischer Test, nur Tastatur, Stichprobe mit Bildschirmleser) und Fehler beheben
- [ ] Unterlagen für die Schule: Gesprächsvorlage, Eintrag fürs Verzeichnis der Verarbeitungstätigkeiten, Verschwiegenheitserklärung, Elternformular unter 14, Notfallplan bei einer Datenpanne (wer informiert wen innerhalb von 72 Stunden), Entwurf zur Frage „Folgenabschätzung nötig?“, Anleitung für die App-Registrierung

### Schritt B: sobald Server und Anmeldung geklärt sind

- [ ] Server mit Datenbank in der EU, Anmeldung mit dem Microsoft-Schulkonto
- [ ] Ohne Anmeldung offen sind nur Anmeldeseite, Hilfe, Datenschutz, Cookies und Offenlegung. Alles andere erst nach der Anmeldung
- [ ] Lesen (`abfragen.ts`) und Schreiben (`aktionen.ts`) laufen über den Server. Der Server prüft jede Regel, nicht nur der Knopf
- [ ] Rollen kommen vom Server (SV, Verwaltung, Admin), Lehrpersonen werden am Konto erkannt
- [ ] Uploads sicher speichern (Art und Größe prüfen, Bilder neu speichern), nur Berechtigte sehen sie
- [ ] Einwilligungen mit Fassung und Datum am Server, Widerruf jederzeit
- [ ] Sicherheit: nur HTTPS, Sicherheits-Header, Schutz gegen zu viele Anfragen, Protokoll für Admin-Handlungen
- [ ] Löschfristen laufen automatisch, Sicherungskopien mit Ablaufdatum
- [ ] Statistik am Server: nur Summen je Tag, keine Personen

### Schritt C: Testbetrieb mit der SV

- [ ] Die SV meldet sich mit echten Konten an und spielt alles durch (Tutor werden, freigeben, pausieren, Datenanfrage, löschen)
- [ ] Fehlerliste abarbeiten

### Schritt D: Start

- [ ] Link auf der Schulwebsite, erste Neuigkeit an alle
- [ ] QR-Plakate mit der echten Adresse
- [ ] Werbevideos mit dem echten Link neu rendern. 🙋 Wer spricht (die Sprecher müssen einverstanden sein)? Darf die Musik von Higgsfield laut Lizenz auf Instagram und der Schulwebsite laufen?
- [ ] Kurze Info an die Lehrpersonen (was sie bestätigen)
- [ ] GitHub-Vorschau abschalten (Frage 12)

## Teil 5: Was schon passt ✅

- Keine Cookies, kein Tracking, keine fremden Dienste. Die Schriften liegen bei der App. Suchmaschinen sollen sie nicht aufnehmen
- Einwilligung beim ersten Start mit gleich großen Knöpfen „Nur das Nötige“ und „Alle akzeptieren“. Freiwilliges ist aus, bis man es einschaltet
- Altersfrage ohne Geburtsdatum, Eltern-OK unter 14
- Auskunft, Berichtigung, Löschung und Widerspruch direkt in der App, Monatsfrist für die Verwaltung
- Vorschläge für alle Speicherfristen. Die Datenschutz-Info hat eine Fassung, bei Änderungen fragt die App neu
- Fotos werden verkleinert und neu gespeichert. Versteckte Bilddaten wie der GPS-Ort fallen dabei weg
- „In Teams schreiben“: Die App liest nichts mit
- Der Hilfe-Bot läuft im Browser und verweist bei Sorgen auf Rat auf Draht (147)
- Texte in einfacher Sprache, wie es die DSGVO bei Jugendlichen verlangt (Art. 12)

## Quellen

- Bildungsministerium, Datenschutz in Schulen (Verantwortliche, Datenschutzbeauftragte, Clouddienste): <https://www.bmb.gv.at/Themen/schule/schulrecht/ds.html>
- Bildungsministerium, Datenschutzbeauftragte im Bereich Bildung (Kärnten: Bildungsdirektion): <https://www.bmb.gv.at/Themen/schule/schulrecht/ds/kontakt_dsb_schule.html>
- Datenschutzinformation der CHS Villach (PDF): <https://www.chs-villach.at/fileadmin/Service/pdf/CHS_Datenschutzinformation.pdf>
- Impressum und Datenschutz der Schulwebsite: <https://www.chs-villach.at/service/impressum/>
- § 4 Bildungsdokumentationsgesetz 2020: <https://gesetzefinden.at/bundesrecht/bundesgesetze/bildokg-2020/para-4>
- Offenlegung nach § 25 Mediengesetz (Unternehmensserviceportal): <https://www.usp.gv.at/themen/brancheninformationen/information-und-kommunikation/offenlegungspflicht-gemaess-para-25-mediengesetz.html>
- Mediengesetz für Websites (WKO): <https://www.wko.at/internetrecht/informationspflichten-nach-dem-mediengesetz-fuer-websites>
- § 46 SchUG (Werbung): <https://www.jusline.at/gesetz/schug/paragraf/46>
- § 44 SchUG (Kinderschutzkonzept): <https://www.jusline.at/gesetz/schug/paragraf/44>
- Rundschreiben Kinderschutzkonzept: <https://rundschreiben.bmbwf.gv.at/download/2024_31_kinderschutzkonzept.pdf>
- Web-Zugänglichkeits-Gesetz (BGBl. I Nr. 59/2019): <https://www.ris.bka.gv.at/Dokumente/BgblAuth/BGBLA_2019_I_59/BGBLA_2019_I_59.html>

## Stand der Umsetzung (2. Dezember 2026)

Erledigt, ohne Server:

- [x] Neues Logo (Frage und Antwort) in App, Favicon, App-Symbolen, QR-Codes und Lehrer-Blatt; Spruch „Schüler-helfen-Schülern“ als Schaukel
- [x] Genaue CHS-Farben überall: Mode #32435D, Wirtschaft #008C9D, Medien #E74131, Kunst #F59D15
- [x] Statistik vorangehakt mit dem Hinweis, dass sie hilft, die Seite zu verbessern
- [x] Werbung, Lizenzen, Finanzen und weitere Schulen versteckt; keine Schuladmins zum Start; keine E-Mails
- [x] Zwei Fassungen: Vorschau wie bisher, echte App mit `npm run dev:echt` und `npm run build:echt`
- [x] Datenschutz und Cookies auf den Startumfang gebracht (neue Fassung 2026-12)
- [x] Seite „Verwendete Programme“ mit den Lizenzen
- [x] Regeln-Seite „So läuft’s bei uns“ mit Editor (Standard und Erweitert), standardmäßig ausgeblendet
- [x] Kontaktperson einstellbar statt fest im Text
- [x] Unterlagen für die Schule in `unterlagen/` (sieben Entwürfe)
- [x] Alle drei Fassungen bauen fehlerfrei (dabei einen alten Fehler im normalen Build behoben)
- [x] Alle Seiten in allen Rollen einzeln durchgesehen und poliert: Computer, Tablet und Handy, hell und dunkel, dazu die echte Fassung (Anmeldeseite und offene Seiten). Nichts ragt mehr hinaus oder liegt unter der unteren Leiste und dem Hilfe-Bot; Karten und Listen erscheinen ruhig, jeder Knopf reagiert sichtbar auf Hover, Drücken und Fokus (Branch `claude/pruefung-politur`)
- [x] Barrierefreiheit geprüft: nur mit Tastatur (Fokus überall sichtbar, Führung und Hilfe-Bot halten den Fokus richtig), Namen für Bildschirmleser, Kontraste hell und dunkel, automatischer Test (axe) auf allen Seiten
- [x] Handtests: Regeln-Seite mit Editor, Tutor-Blatt als PDF, QR-Code mit Nachhilfe-Zeichen und Probe-Scan, Begrüßung bis zum Ende (Statistik vorangehakt)
- [x] Styleguide und Logo-Dateien in `styleguide/` auf das neue Logo, die genauen CHS-Farben und Open Sans gebracht (Version 2.0); das Logo nutzt jetzt überall genau CHS-Orange #F59D15

Dazu am 8. Dezember 2026 (Branch `claude/pruefung-politur`):

- [x] Begrüßung fragt „Wer bist du?“: Vorname, Nachname und Klasse, solange es keine Anmeldung mit dem Schulkonto gibt. Sie ersetzen die Testperson überall (Tutor-Blatt, Klassenliste); die Begrüßung nennt nie mehr „Lena“, wenn man in einer anderen Rolle ist
- [x] Tutor-Blatt in der App unterschreiben: Das Blatt kommt bei der genannten Lehrperson an (Startseite „Ansehen und unterschreiben“), sie kreuzt Fächer an und unterschreibt mit Finger, Stift oder Maus (oder mit ihrem Namen, z. B. nur mit der Tastatur). Daraus wird das unterschriebene PDF. Oder „Nicht unterschreiben“ mit Grund. Ein Foto vom Papier zählt ohne weiteren Schritt der Lehrperson, die SV prüft
- [x] Plattform-Admin stellt ein, wer unterschreibt: Lehrperson im Fach (Standard) oder Klassenvorstand, und ob in der App unterschrieben werden darf
- [x] Neue Seite Klassenlisten (Plattform-Admin): Klassen mit Schülerinnen und Schülern, Klassenvorstand je Klasse, eine oder alle Klassen drucken
- [x] Neues Design „CHS-Zweige“ mit den Farben der vier Schulzweige (Wimpel und Rauten in den genauen Farben, Schrift und Knöpfe in Mode-Blau, Hauptaktion in Kunst-Orange). Das bisherige Aussehen bleibt Standard
- [x] Im Band „Design-Prototyp“ drei Schalter zum Ausprobieren: Design (springt durch alle 18), Beispiele an/aus, Hell/Dunkel
- [x] Kleinigkeiten: Hauptknopf überall genau #F59D15, Fokus nach der Führung auf der Überschrift, Werkzeugleiste im Editor mit Pfeiltasten, Werbung und Finanzen am Handy nicht mehr zu eng
- [x] Frage „Bist du schon 14?“ entfernt: Die App fragt nicht mehr nach dem Alter (Begrüßung, Datenschutz-Dialog, Profil, Hilfe, Hilfe-Bot, Datenschutz-Seite, Beispieldaten). Die Regeln für Schulen mit jüngeren Kindern bleiben im Code und ruhen
- [x] Blasen der Begrüßung als echte Seifenblasen und die Kugel als Glaskugel: eine WebGL-Ebene rechnet Spiegelung, Fenster-Reflexe und das Schillern des Seifenfilms. Ohne WebGL bleiben die gemalten Glanzpunkte, bei „Weniger Bewegung“ steht das Glas still. Tippt man eine Blase an, platzt sie und kommt gleich wieder
- [x] Begrüßung als kleiner Film mit etwas zum Anfassen in jedem Schritt: Vorspann (zwei Seifenblasen werden eine und zur Glaskugel mit dem Logo), Ausweis am Haken, Handy-Film (Tutoren-Übersicht in echt, Chat, Treffen), Stempel zum Selbstdrücken, Hut zum Werfen, App-Kiste mit Physik (Matter.js), Schloss, Papierflieger. Seifenblasen schweben in allen Schritten, weichen aus und zerplatzen
- [x] Kleine Bewegungen in der ganzen App: Symbole federn beim Zeigen und Drücken, Häkchen springen auf, Kennzahlen zählen hoch, die Glocke läutet bei Ungelesenem, Figuren nicken zu. Alles fällt bei „Weniger Bewegung“ weg
- [x] Neun weitere Designs, jedes mit eigenem Charakter (Farben, Rundung, Schrift, Schatten, Knöpfe): Neon-Nacht, Ozean, Wald, Bonbon, Zeitung, Terminal, Abendrot, Lavendel, Kaffee. Mit den neun bisherigen sind es 18, alle bestehen die Lesbarkeits-Prüfung in hell und dunkel
- [x] Begrüßung: Hinter allen Schritten ein Tunnel aus Punkt-Ringen, durch den man fliegt (folgt Maus und Neigung, beim Wechsel ein kurzer Rausch in der Farbe des neuen Schritts). Handy mit Film, Schloss und App-Kiste sind größer
- [x] Admin-Zugang abgesichert: Nach dem Passwort lag bei Bastian eine unscharfe Schicht über allem. Dialoge machen den Hintergrund nicht mehr unscharf, das Passwort-Fenster schließt ohne Ausblenden, der Datenschutz-Dialog liegt über jeder anderen Schicht
- [x] Seltener Ladefehler behoben: Bei sehr schnellem Laden hat der Browser die fertige Seite manchmal verworfen und neu aufgebaut (kurzes Flackern, React-Fehler 418, am Testserver etwa jeder 15. Aufruf). Ursache war das kleine Start-Skript im `<head>`, das aus einer „use client“-Datei kam. Es steht jetzt in `src/lib/start-skript.ts`, danach 0 Fehler bei 400 Aufrufen
- [x] Meldungen (z. B. „Wichtig: Mathe-Tutoren gesucht“) liegen nicht mehr über den drei Schaltern im Band „Design-Prototyp“, sie erscheinen knapp darunter

Dazu am 24. Dezember 2026 (Pull Request 8 und Branch `claude/project-thread-gkvyi5`):

- [x] Ganze App vor dem Gespräch mit dem Admin durchgesehen: Markierungen sitzen richtig, lange Texte brechen um, keine Meldung liegt über Knöpfen, die Anmeldeseite der echten App erscheint auch bei „Weniger Bewegung“
- [x] Umschalter nennen und zeigen, was der nächste Klick tut: „Als Tabelle anzeigen“ wird danach zu „Als Diagramm anzeigen“, mit passendem Symbol. Genauso alle anderen (Hell/Dunkel, Beispiele, Einblenden, Pausieren …)
- [x] Jede Seite blendet weich von oben nach unten ein, Inhalte weiter unten beim Hinscrollen. Kommt etwas dazu oder fällt weg, rückt der Rest sanft nach
- [x] Knöpfe geben nach und wackeln beim Loslassen, Markierungen gleiten wie ein Gummiband zum Gewählten, Karten neigen sich am Computer zur Maus, Hell und Dunkel breiten sich als Kreis aus
- [x] Statistik mit neuen Diagrammen (Fläche, Balken, Ring): zeichnen sich beim Erscheinen, zeigen Werte beim Darüberfahren oder Antippen
- [x] Hilfe-Bot rechts unten ist standardmäßig aus. Der Plattform-Admin kann ihn als schmalen Griff am rechten Rand einschalten (Regeln & Benachrichtigungen); unter „Hilfe“ ist er immer da
- [x] Chats am Handy gleiten über die Liste und wieder hinaus, Blätter von unten und das Menü lassen sich mit dem Finger wegziehen
- [x] Fehler behoben: Eine Nachricht des Plattform-Admins an das Team ging verloren, solange der Team-Chat ausgeschaltet war
- [x] Statistik und Finanzen am Handy: Schrift im Liniendiagramm gut lesbar, die Tabelle „Angebot und Nachfrage“ passt ganz hinein, die Monatstabelle lässt sich wischen und der Monat bleibt dabei stehen
- [x] Drucken repariert: Die Klassenliste kommt auch mit Strg+P (vorher leere Seite), Diagramme und Tabellen stehen vollständig auf dem Papier
- [x] Jeder Knopf einmal gedrückt und 14 ganze Abläufe (buchen, absagen, chatten, freigeben …) am Handy und am Computer durchgespielt
- [x] Alles reagiert auf die Maus: Karten heben ihren Schatten und ein Licht wandert mit, Karten in Listen heben sich ein Stück, Zeilen tönen sich, Felder leuchten am Rand, Symbole, Schilder und Bilder machen einen kleinen Satz, ein Klick ins Leere wirft einen Ring
- [x] Kein Teleportieren mehr: Sprungmarken wie „Mein Konto“ gleiten weich zur Stelle, das Ziel leuchtet kurz auf. Auf „Profil & Privatsphäre“ bleibt die Leiste mit den Marken oben stehen und zeigt, in welchem Abschnitt man ist
- [x] Fällt weit unten in einer Liste ein Eintrag weg (zum Beispiel beim Freigeben am Handy), rückt die Seite in einer einzigen weichen Bewegung nach. Vorher ruckte sie erst ein Stück und sank dann noch einmal
- [x] Begrüßung neu geladen (mit gespeichertem Stand): Die kleinen Bewegungen laufen wieder, zum Beispiel der Marker in der Überschrift und das wiegende Handy. Vorher standen sie still, weil ein Merkmal vom Laden auf Seiten ohne Menü nie gelöst wurde
- [x] „Dein Look“ am Handy und Tablet: Die Meldung „Dein Look ist gespeichert“ lag über dem Kopf der Figur und über „Rückgängig“. Dort sagt jetzt eine kleine Marke auf der Bühne nach jeder Änderung „Gespeichert“. Am Computer bleibt die Meldung
- [x] Meldungen liegen nicht mehr über Leisten, die oben kleben (Sprungmarken auf „Profil & Privatsphäre“, Formatknöpfe im Seiten-Editor): Sie erscheinen knapp darunter

Noch offen:

- [ ] Scan der Handskizzen in den Styleguide einfügen (Seite 6, Platz ist vorbereitet)
- [ ] Begrüßung auf echten Handys ansehen (läuft die Glas-Ebene flüssig, rutschen die Symbole beim Neigen?). Am iPhone gibt es das Neigen bewusst nicht, dort müsste man erst eine Erlaubnis abfragen
- [ ] Handy-Film: Ändert sich die Tutoren-Übersicht deutlich, die zwei Bilder neu aufnehmen (`node scripts/willkommen-film.mjs`)
- [ ] Datenschutz-Info: In der App unterschreiben und „Wer bist du?“ sind beschrieben, die Fassung (2026-12) ist aber nicht erhöht. Vor echten Daten neu bestätigen lassen
- [ ] Mit der Direktion klären: Gibt es Schülerinnen oder Schüler unter 14? Für sie müssten bei einer Einwilligung die Eltern zustimmen (§ 4 Abs. 4 DSG). Die App fragt nicht mehr danach 🏫
- [ ] Werbevideos mit neuem Logo und echtem Link neu rendern
- [ ] Gespräch mit dem IT-Admin, danach Schritt B (Server, Anmeldung mit dem Schulkonto)
- [ ] Offenlegung und Datenschutz auf die Schule umstellen, sobald sie zugestimmt hat

## Entscheidungen (2. Dezember 2026)

Bastian hat alle Fragen beantwortet. Wo eine Antwort von der Empfehlung abweicht, steht das dabei.

| Nr. | Entscheidung |
|---|---|
| 1 | Die App soll ein offizielles Angebot der Schule werden |
| 2 | Erster Ansprechpartner ist der Schul-IT-Admin |
| 3, 4 | Klein starten. Ausgeschaltetes, Werbung, Finanzen und andere Schulen bleiben im Code, standardmäßig aus; nur der Ober-Admin kann sie einschalten. Vor dem Einschalten von Werbung: Zustimmung der Direktion und Datenschutz-Text anpassen |
| 5 | Lehrperson bestätigt per Blatt oder per Klick in der App (Klick ist freiwillig); die SV bespricht das noch |
| 6 | Profilfoto für Tutoren ist **Pflicht** (abweichend). Die Direktion muss das als Regel der Schule festlegen 🏫 |
| 7 | Anonyme Statistik ist **standardmäßig an**, abschaltbar (abweichend). In der echten App zählt der Server nur Summen, nichts wird auf dem Gerät gespeichert. Nur der Ober-Admin sieht die Zahlen |
| 8 | Keine E-Mails zum Start, nur Hinweise bei der Glocke. Anmeldung mit dem Schulkonto ist Pflicht |
| 9 | In Teams können Schüler einander privat schreiben |
| 10 | Server: Schulserver oder Bastians eigener Server (ZimaOS, zu Hause). Wird mit dem IT-Admin entschieden. Hinweis: Für Schülerdaten ist ein Server der Schule oder ein gemieteter Server mit Vertrag der sichere Weg 🏫 |
| 11 | Adresse wird am Schluss besprochen |
| 12 | Repository bleibt öffentlich, bis die App auf die Schulseite kommt. Dann privat |
| 13 | Bastian ist der einzige Ober-Admin und vergibt alle Rollen. Kein Notfall-Zugang; bei Bedarf gibt er jemandem kurzzeitig Zugriff. Datenanfragen und Eltern-OK bearbeitet er selbst (an der CHS sind fast alle 15 oder älter) |
| 14 | Regeln-Seite: ja, standardmäßig ausgeblendet. Dazu ein Editor im Dashboard: „Standard“ (Text und Formatierung) und „Erweitert“ (Bausteine, Hintergründe, Knöpfe, Zahlen-Kacheln, Verschieben, Animationen, Effekte beim Scrollen). Zuerst nur für diese Seite |
| 15 | In Datenschutz und Offenlegung steht vorerst weiter Bastian mit dem SV-Projekt, bis das Gespräch mit dem Admin geführt ist. Echte Konten und echte Daten gibt es erst nach der Zustimmung der Schule |
| 16 | Name bleibt „Nachhilfe“. Spruch: „Schüler-helfen-Schülern“, gesetzt wie eine Schaukel, „helfen“ unterstrichen |
| Logo | Vier neue Entwürfe zur Auswahl (`styleguide/entwuerfe/logo-entwuerfe.html`) |
| Reihenfolge | Zuerst alles, was ohne Server geht. Der Server kommt nach dem Gespräch mit dem IT-Admin |
| 5 (8. Dez.) | Es unterschreibt die Lehrperson, die das Fach unterrichtet; der Ober-Admin kann auf Klassenvorstand umstellen. Das Blatt geht in ihr Konto, sie unterschreibt dort. Ein hochgeladenes Foto muss sie nicht extra bestätigen, das prüft die SV |
| 17 (8. Dez.) | Solange es keine Anmeldung gibt, fragt die Begrüßung nach Name und Klasse. Der Ober-Admin sieht Klassenlisten und kann sie drucken |
| 19 (8. Dez.) | Keine Frage nach dem Alter mehr („das mit 14“ ist weg). An der CHS sind die Schülerinnen und Schüler alt genug, um selbst zuzustimmen |
| 18 (8. Dez.) | Das bisherige Aussehen bleibt Standard; dazu das Design „CHS-Zweige“ mit den Farben der vier Zweige. Die SV bekommt einen Link und kann Designs mit einem Schalter durchschalten |
