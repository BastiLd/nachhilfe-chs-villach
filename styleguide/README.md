# Styleguide „Nachhilfe CHS Villach“

Corporate Design Manual (Aufgabe 3 und 4: Corporate Design und Logodesign).

| Datei | Inhalt |
|---|---|
| `Styleguide_Nachhilfe_CHS_Villach.pdf` | Der Styleguide, 20 Seiten A4 quer: Unternehmen, Zielgruppe, Moodboard, Skizzen, Logo, Farben, Schrift, Stilelemente, Bildsprache, Mockups, Designbegründung |
| `logo/` | Alle Logo-Varianten als SVG (Schrift in Pfaden), PDF (Vektor) und PNG (transparent, 4-fach) |
| `quelle/` | Die Skripte, mit denen Logo und Styleguide gebaut wurden, und die Schriften |

## Das Logo

Zwei Sprechblasen: die Frage (Indigo `#5B5BF7`) und die Antwort (Orange `#FF7A45`). Wo sie sich überschneiden, entsteht Verstehen (Tinte `#1B1F3B`). Das App-Icon steht auch in der App selbst (`src/components/app-logo.tsx`, `src/app/icon.svg`).

## Neu bauen

Die Skripte in `quelle/` brauchen `playwright-core` und Microsoft Edge (Drucken nach PDF) sowie Python mit PyMuPDF (PDF → SVG mit Schrift als Pfaden). Sie erwarten die Figuren-Bilder (`fig0.png` … `fig5.png`, erzeugt mit `node scripts/figuren-bild.cjs personen-ganz …`) und Screenshots der App neben sich.

## Schriften

Bricolage Grotesque und Plus Jakarta Sans stehen unter der SIL Open Font License und dürfen frei verwendet und weitergegeben werden. Die Handschrift im Moodboard ist „Caveat“ (ebenfalls Open Font License, über Google Fonts geladen).
