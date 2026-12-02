# Anleitung für die Schul-IT: Anmeldung mit dem Schulkonto einrichten

Damit sich alle mit ihrem Microsoft-Schulkonto an der Nachhilfe-App anmelden können, braucht es eine **App-Registrierung** in Microsoft Entra ID (früher Azure AD). Das dauert etwa zehn Minuten und kostet nichts.

Die App liest dabei nur **Name und E-Mail-Adresse** des angemeldeten Kontos. Sie bekommt keinen Zugriff auf Postfächer, Dateien, Teams-Chats oder das Verzeichnis.

## Schritte

1. Im **Microsoft Entra Admin Center** (entra.microsoft.com) anmelden, mit einem Konto, das Anwendungen registrieren darf.
2. **Identität → Anwendungen → App-Registrierungen → Neue Registrierung.**
3. Eintragen:
   - **Name:** Nachhilfe CHS Villach
   - **Unterstützte Kontotypen:** „Nur Konten in diesem Organisationsverzeichnis“ (ein Mandant). So kommen nur Konten der Schule hinein.
   - **Umleitungs-URI:** Plattform „Web“, Adresse `https://<Adresse der App>/api/auth/callback/microsoft-entra-id`
     Für den Testbetrieb zusätzlich `http://localhost:3000/api/auth/callback/microsoft-entra-id`. Die genaue Adresse nennen wir, sobald feststeht, wo die App läuft.
4. **Registrieren.** Auf der Übersichtsseite stehen jetzt:
   - **Anwendungs-ID (Client)**
   - **Verzeichnis-ID (Mandant)**
5. **Zertifikate & Geheimnisse → Neuer geheimer Clientschlüssel.** Beschreibung „Nachhilfe-App“, Gültigkeit zum Beispiel 12 Monate. Den **Wert** sofort kopieren, er wird nur einmal angezeigt.
6. **API-Berechtigungen:** Es genügt, was schon voreingestellt ist: Microsoft Graph, delegiert, `User.Read`. Dazu die Standard-Anmeldeberechtigungen `openid`, `profile`, `email`. Mehr braucht die App nicht.
   Falls an der Schule Benutzer nicht selbst zustimmen dürfen: einmal **„Administratorzustimmung erteilen“** anklicken.
7. Empfohlen: **Unternehmensanwendungen → Nachhilfe CHS Villach → Eigenschaften → „Zuweisung erforderlich?“** auf „Nein“ lassen, damit sich alle Schulkonten anmelden können. Soll die App zuerst nur von einer Testgruppe genutzt werden: auf „Ja“ stellen und die Gruppe zuweisen.

## Was wir danach brauchen

| Was | Wie übergeben |
|---|---|
| Anwendungs-ID (Client) | nicht geheim, per Teams |
| Verzeichnis-ID (Mandant) | nicht geheim, per Teams |
| Wert des geheimen Clientschlüssels | **geheim:** persönlich oder direkt am Server eintragen, nie per Chat oder E-Mail |

Der geheime Schlüssel kommt nur als Einstellung auf den Server, nie in den Code und nie in das Repository.

## Zwei Fragen an die Schul-IT

1. **Lehrer oder Schüler?** Woran lässt sich das am Konto erkennen: an der E-Mail-Endung (zum Beispiel `@edu.chs-villach.at` für Schülerinnen und Schüler), an einer Gruppe oder an einer Lizenz?
2. **Klasse:** Steht die Klasse im Konto, zum Beispiel im Feld „Abteilung“ oder als Gruppe? Wenn ja, kann sie als freiwilliger Anspruch („optional claim“) im Anmelde-Token mitgegeben werden, dann muss sie niemand eintippen. Wenn nein, wählt jede Person ihre Klasse beim ersten Anmelden selbst.

## Später wieder entfernen

Die App-Registrierung löschen (App-Registrierungen → Nachhilfe CHS Villach → Löschen). Danach kann sich niemand mehr anmelden, und die App hat keinen Zugriff mehr.
