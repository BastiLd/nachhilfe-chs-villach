// Welche Fassung der App gerade gebaut ist.
//
//  - Entwicklung (`npm run dev`): alles offen, mit Beispieldaten und Testpersonen.
//  - Vorschau (GitHub Pages, `PAGES_BASIS` oder `OEFFENTLICH=1`): ohne Beispieldaten, Admin-Bereiche hinter Passwort.
//  - Echte App (`npm run build:echt` oder `npm run dev:echt`, setzt `ECHT=1`): ohne alles, was nur zum Herzeigen
//    da ist (Prototyp-Band, „Ansicht als …“, Testpersonen, geheimer Zugang, Begrüßung als Testperson). Solange es
//    den Server mit der Anmeldung über das Schulkonto noch nicht gibt, zeigt sie nur die Anmeldeseite und die
//    Seiten, die ohne Anmeldung offen sind (shell/echt-tor.tsx).
//
// Der Wert steht beim Bauen fest (next.config.ts): Was die echte App nicht braucht, landet dort gar nicht im Menü.

/** Die echte App (nicht Vorschau, nicht Entwicklung) */
export const ECHT = process.env.NEXT_PUBLIC_ECHT === "1"

/** Seiten, die in der echten App ohne Anmeldung offen sind */
export const OFFENE_SEITEN = ["/datenschutz", "/cookies", "/impressum", "/lizenzen", "/regeln"]
