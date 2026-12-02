// Grundeinstellungen des Prototyps.
// Name und Logo der App sind noch offen (siehe Bauplan, „Offene Fragen").
// Bis dahin steht hier ein neutraler Arbeitstitel, der sich an einer Stelle ändern lässt.

export const appConfig = {
  appName: "Nachhilfe",
  schoolName: "CHS Villach",
  schuljahr: "2026/27",
  providedBy: "Ein Projekt der Schülervertretung",
  /** Wer die App entwickelt hat (steht in der Fußzeile) */
  entwickler: "Bastian Klaus",
  timeZone: "Europe/Vienna",
  locale: "de-AT",
  /** Spruch der App (als Schaukel gesetzt in components/spruch.tsx) */
  spruch: "Schüler-helfen-Schülern",
  /** E-Mail-Benachrichtigungen: zum Start aus, Hinweise kommen nur über die Glocke (Entscheidung vom 2.12.2026) */
  emails: false,
} as const
