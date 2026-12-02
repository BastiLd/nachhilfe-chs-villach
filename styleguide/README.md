# Styleguide „Nachhilfe CHS Villach“

Corporate Design Manual (Aufgabe 3 und 4: Corporate Design und Logodesign).
Version 2.0 (Dezember 2026): neues Logo „Frage und Antwort“, die genauen Farben der CHS Villach und Open Sans wie in der App.

| Datei | Inhalt |
|---|---|
| `Styleguide_Nachhilfe_CHS_Villach.pdf` | Der Styleguide, 20 Seiten A4 quer: Unternehmen, Zielgruppe, Moodboard, Skizzen, Logo, Farben, Schrift, Stilelemente, Bildsprache, Mockups, Designbegründung |
| `logo/` | Alle Logo-Varianten als SVG (Schrift in Pfaden), PDF (Vektor) und PNG (durchsichtig, 4-fach) |
| `quelle/` | Die Skripte, mit denen Logo und Styleguide gebaut werden, und die Schriften |
| `entwuerfe/logo-entwuerfe.html` | Die Logo-Entwürfe, aus denen „Frage und Antwort“ gewählt wurde |

## Das Logo

Zwei Sprechblasen auf dem Dunkelblau der CHS: Die weiße fragt (Fragezeichen in Türkis), die orange antwortet (Rufzeichen in Tinte), so wie in einem Chat. Daneben steht „Nachhilfe“ in Open Sans ExtraBold und „CHS VILLACH“ in Versalien. Dasselbe Zeichen steht in der App (`src/components/app-logo.tsx`, `src/app/icon.svg`, `scripts/logo-icons.cjs`) und auf dem Lehrer-Blatt (`src/lib/blatt-pdf.ts`).

| Farbe | Wert | Im Logo |
|---|---|---|
| Dunkelblau (CHS, Mode) | `#32435D` | Quadrat |
| Türkis (CHS, Wirtschaft) | `#008C9D` | Fragezeichen (in der App die Hauptfarbe der Schule, Standard `#007987`) |
| Rot (CHS, Medien) | `#E74131` | nicht im Zeichen, nur im Farbband |
| Orange (CHS, Kunst) | `#F59D15` | Antwort-Blase |
| Tinte | `#22303F` | Rufzeichen und Schrift |

Varianten in `logo/`: Logo quer (farbig, negativ, schwarz, Graustufen), Logo hoch (farbig, negativ), Zeichen allein (`signet`: farbig, negativ, schwarz, weiß, Graustufen), App-Icon (512 px) und Favicon (64 px).

## Neu bauen

Gebraucht werden Node.js 22 oder neuer, Google Chrome oder Microsoft Edge (anderer Pfad: Umgebungsvariable `CHROME_PFAD`) und Python mit fontTools und brotli (`python -m pip install fonttools brotli`, für die Schrift in Pfaden).

Für die Screenshots muss die App laufen (`npm run dev` in einem eigenen Fenster). Dann:

```powershell
node styleguide/quelle/bilder.mjs
```

```powershell
node styleguide/quelle/export-logo.mjs
```

```powershell
node styleguide/quelle/styleguide.mjs
```

`bilder.mjs` legt Figuren und Screenshots in `quelle/bilder/` (nicht im Repository), `export-logo.mjs` schreibt alle Varianten nach `logo/`, `styleguide.mjs` baut das PDF. Als zweites Argument nimmt `styleguide.mjs` einen Ordner, in den es zusätzlich ein Bild jeder Seite legt (zum Prüfen).

## Schriften

Open Sans, Bricolage Grotesque und Plus Jakarta Sans stehen unter der SIL Open Font License und dürfen frei verwendet und weitergegeben werden. Die Handschrift im Moodboard ist „Caveat“ (ebenfalls Open Font License, wird beim Bauen über Google Fonts geladen).
