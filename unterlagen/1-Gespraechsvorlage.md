# Nachhilfe-App der Schülervertretung: Gesprächsvorlage

Für das Gespräch mit dem Schul-IT-Admin und danach mit der Direktion. Stand: Dezember 2026.

## Worum es geht

„Nachhilfe“ ist eine Web-App der Schülervertretung der CHS Villach: Schüler-helfen-Schülern. Sie zeigt, wer in welchem Fach hilft. Geschrieben und gelernt wird danach über Microsoft Teams. Die App ist kostenlos, ohne Werbung und nur für die Schule gedacht.

- Vorschau zum Ansehen: <https://bastild.github.io/nachhilfe-chs-villach/>
- Entwickelt von Bastian Klaus (2BKMD), Projekt der Schülervertretung

## Was die App kann (Start)

- Tutorinnen und Tutoren nach Fach finden, mit „In Teams schreiben“ direkt anschreiben
- Sich als Tutorin oder Tutor anmelden. Die Lehrperson im Fach bestätigt (Blatt mit Unterschrift oder Klick in der App), die Schülervertretung gibt frei
- Neuigkeiten der Schülervertretung, Hilfe-Seite mit einem Hilfe-Bot, der nur im Browser läuft
- Profil und Privatsphäre: eigene Daten ansehen, mitnehmen, löschen lassen

## Was sie bewusst nicht tut

- Keine Cookies zum Verfolgen, keine fremden Dienste, keine Werbung, keine E-Mails
- Sie liest nichts, was in Teams geschrieben wird
- Keine Noten, kein Geburtsdatum, keine Adresse, keine Telefonnummer

## Was wir von der Schul-IT brauchen

| Nr. | Bitte | Warum |
|---|---|---|
| 1 | **Anmeldung mit dem Schulkonto:** eine App-Registrierung in Microsoft Entra ID, nur mit den Grundrechten (Name, E-Mail-Adresse). Anleitung: `7-Anleitung-App-Registrierung.md` | Niemand braucht ein neues Passwort, und nur Konten der Schule kommen hinein |
| 2 | **Woran erkennt man Lehrer- und Schülerkonten?** Steht die Klasse im Konto (zum Beispiel im Feld „Abteilung“ oder über Gruppen)? | Damit die App Rollen und Klassen nicht abtippen lassen muss |
| 3 | **Wo darf die App laufen?** Gibt es einen Server der Schule, auf dem ein eigenes Programm mit Datenbank laufen kann (Node.js und PostgreSQL oder SQLite)? Gibt es Vorgaben des Ministeriums oder der Bildungsdirektion (IKT-Schulverordnung)? | Die Daten sollen in der EU und in der Hand der Schule liegen |
| 4 | **Eine Adresse**, zum Beispiel nachhilfe.chs-villach.at (ein DNS-Eintrag) | Damit die App als Teil der Schule erkennbar ist |
| 5 | **Abgänge:** Wie erfährt die App, wer die Schule verlassen hat? Vorschlag: Wer sich ein ganzes Schuljahr nicht anmeldet, wird gelöscht | Löschpflicht nach der DSGVO |
| 6 | **Zweiter Faktor** für alle mit Admin-Rechten (Einstellung in Microsoft 365) | Schutz der Daten |

In Teams können Schülerinnen und Schüler einander schon privat schreiben. Das braucht die App, und es funktioniert.

## Was die Direktion entscheiden müsste

1. Wird die App ein Angebot der Schule? Dann ist die Schulleitung die verantwortliche Stelle (§ 4 Abs. 1 Z 1 Bildungsdokumentationsgesetz 2020), die Schülervertretung setzt um und betreut.
2. Rechtsgrundlage: Einwilligung, wie bei anderen freiwilligen Angeboten der Schule.
3. Profilfoto für Tutorinnen und Tutoren als Pflicht (Wunsch der SV). Dafür braucht es eine Regel der Schule, weil eine Pflicht nicht auf einer freiwilligen Einwilligung beruhen kann.
4. Speicherfristen bestätigen (Vorschläge stehen in der Datenschutz-Info der App).
5. Wo und wann Nachhilfe im Schulhaus stattfinden darf, und ob die Schülerunfallversicherung gilt.
6. Erlaubnis für Name und Logo der CHS in der App, auf QR-Plakaten und in Werbevideos.
7. Abstimmung mit dem Kinderschutzkonzept der Schule (§ 44 SchUG): Ansprechperson für die Hilfe-Seite.
8. Datenschutzbeauftragten der Bildungsdirektion Kärnten einbinden (Verzeichnis, Vorprüfung zur Folgenabschätzung, Vertrag mit dem Server-Anbieter). Entwürfe liegen bei: Dateien 2 bis 6.

## Wer in der App was darf

| Rolle | Wer | Darf |
|---|---|---|
| Ober-Admin | Bastian Klaus | Alles einstellen, Rollen vergeben, Datenanfragen beantworten. Sieht keine Unterhaltungen |
| Schülervertretung | vom Ober-Admin benannt | Tutor-Anmeldungen freigeben und pausieren (immer mit Begründung) |
| Lehrperson | alle Lehrerkonten | Sieht nur Anmeldungen, in denen sie selbst genannt ist |
| Schülerin, Schüler | alle Schülerkonten | Tutoren finden, sich als Tutor anmelden |

Alle mit Admin- oder Freigabe-Rechten unterschreiben eine Verschwiegenheitserklärung (Datei 3).

## Offene Punkte, ehrlich gesagt

- Die Vorschau speichert alles nur im Browser. Für den echten Betrieb fehlen noch der Server und die Anmeldung. Die werden gebaut, sobald Punkt 1 und 3 geklärt sind.
- Bis die Schule zustimmt, gibt es keine echten Konten und keine echten Daten.
- Es gibt derzeit einen einzigen Ober-Admin. Für Krankheit oder Schulwechsel sollte die Schule eine Vertretung benennen können.
