# Eintrag für das Verzeichnis der Verarbeitungstätigkeiten (Entwurf)

Nach Art. 30 DSGVO. Entwurf der Schülervertretung zur Prüfung durch die Direktion und den Datenschutzbeauftragten der Bildungsdirektion Kärnten. Felder in eckigen Klammern trägt die Schule ein.

| Feld | Inhalt |
|---|---|
| Bezeichnung | Nachhilfe-App „Schüler-helfen-Schülern“ der Schülervertretung |
| Verantwortlicher | [Centrum Humanberuflicher Schulen des Bundes in Villach, Schulleitung, Richard-Wagner-Straße 8, 9500 Villach] |
| Datenschutzbeauftragter | [Datenschutzbeauftragter der Bildungsdirektion für Kärnten] |
| Zweck | Vermittlung von kostenloser Nachhilfe zwischen Schülerinnen und Schülern der Schule |
| Rechtsgrundlage | [Einwilligung, Art. 6 Abs. 1 lit. a DSGVO; unter 14 Jahren durch die Erziehungsberechtigten, § 4 Abs. 4 DSG] |
| Betroffene Personen | Schülerinnen und Schüler, Lehrpersonen, Mitglieder der Schülervertretung |

## Datenkategorien

| Daten | Herkunft | Wer sieht sie |
|---|---|---|
| Name, Klasse, Schul-E-Mail-Adresse, Rolle | Schulkonto (Microsoft 365) | Angemeldete der Schule (Name gekürzt einstellbar); die Adresse nur über „In Teams schreiben“ |
| „14 oder älter: ja oder nein“ | eigene Angabe | Ober-Admin |
| Tutor-Profil: Fächer, Sprachen, Beschreibung, freie Zeiten | eigene Angabe | Angemeldete der Schule |
| Profilfoto (256 × 256 Pixel) | eigener Upload | Angemeldete der Schule |
| Tutor-Anmeldung, Bestätigung der Lehrperson (Blatt oder Klick) | eigene Angabe, Lehrperson | Person selbst, Schülervertretung, genannte Lehrperson, Ober-Admin |
| Pause mit Begründung | Schülervertretung, Ober-Admin | Person selbst und wer pausieren darf |
| Einwilligungen mit Datum und Fassung | eigene Angabe | Person selbst, Ober-Admin |
| Datenanfragen (Art, Zeitpunkt, Antwort) | eigene Angabe | Person selbst, Ober-Admin |
| Anonyme Zähler je Tag (Seite, Knopf, Gerätetyp) | App | Ober-Admin, nur Summen, ohne Personenbezug |
| Server-Protokoll (IP-Adresse, Zeitpunkt) | Server | [Betreiber des Servers, Dauer festlegen] |

Nicht verarbeitet werden: Geburtsdatum, Wohnadresse, Telefonnummer, Noten, Gesundheitsdaten, Inhalte aus Teams.

## Empfänger und Auftragsverarbeiter

| Wer | Wofür | Vertrag |
|---|---|---|
| [Betreiber des Servers] | Hosting der App und der Datenbank | [Auftragsverarbeitung nach Art. 28 DSGVO, falls nicht die Schule selbst] |
| Microsoft (Microsoft 365 der Schule) | Anmeldung mit dem Schulkonto; Teams für die Kommunikation | bestehender Vertrag der Schule bzw. des Ministeriums |

Übermittlung in Drittländer: keine durch die App selbst. [Für Microsoft 365 gilt die bestehende Regelung der Schule.]

## Speicherdauer (Vorschlag)

| Daten | Dauer |
|---|---|
| Konto | bis zum Verlassen der Schule, dann 30 Tage gesperrt, danach gelöscht; ohne Anmeldung ein ganzes Schuljahr lang: gelöscht |
| Unterschriebenes Blatt der Lehrperson | bis zur Entscheidung über die Freigabe, dann gelöscht (es bleibt „bestätigt von … am …“) |
| Abgelehnte Tutor-Anmeldungen | 30 Tage |
| Begründung einer Pause | bis die Pause endet, danach 30 Tage |
| Profilfoto | bis es entfernt oder das Konto gelöscht wird |
| Anonyme Zähler | 120 Tage |
| Erledigte Datenanfragen, Protokoll der Admin-Handlungen | [festlegen, Vorschlag: 3 Jahre] |
| Sicherungskopien | [festlegen, Vorschlag: 30 Tage] |

## Technische und organisatorische Maßnahmen

- Anmeldung nur mit dem Schulkonto, zweiter Faktor für Admin-Rechte
- Verschlüsselte Übertragung (HTTPS), Daten auf einem Server in der EU
- Jede Rolle sieht nur, was sie braucht; der Server prüft jede Berechtigung
- Protokoll aller Admin-Handlungen; Pausen und Ablehnungen nur mit Begründung
- Keine Cookies außer dem Sitzungs-Cookie der Anmeldung, keine fremden Dienste, Schriften liegen bei der App
- Verschwiegenheitserklärung für alle mit Admin- oder Freigabe-Rechten
- Notfallplan bei einer Datenpanne (Datei 5)
