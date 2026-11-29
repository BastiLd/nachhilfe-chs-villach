// Suche, die Umlaute in jeder Schreibweise findet: „Müller“ wird mit „müller“, „mueller“ und „muller“
// gefunden, „Kraßnig“ mit „krassnig“. Groß- und Kleinschreibung zählt nicht, Akzente auch nicht (é = e).

/** Umlaute ausgeschrieben: ä → ae, ö → oe, ü → ue, ß → ss */
function ausgeschrieben(text: string) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
}

/** Umlaute ohne Punkte: ä → a, ö → o, ü → u, ß → ss */
function ohnePunkte(text: string) {
  return text.normalize("NFC").toLocaleLowerCase("de").replace(/ß/g, "ss").normalize("NFD").replace(/\p{Diacritic}/gu, "")
}

/**
 * Enthält `text` den Suchbegriff? Mehrere Wörter im Begriff müssen alle vorkommen (in beliebiger Reihenfolge).
 * Ein leerer Begriff passt immer.
 */
export function passtZu(text: string, begriff: string) {
  const woerter = begriff.trim().split(/\s+/).filter(Boolean)
  if (!woerter.length) return true
  const a = ausgeschrieben(text)
  const b = ohnePunkte(text)
  return woerter.every((w) => a.includes(ausgeschrieben(w)) || b.includes(ohnePunkte(w)))
}

/** Sortieren nach deutschem Alphabet (Ä bei A, Ö bei O, Ü bei U), auf Server und Browser gleich */
export const deutsch = new Intl.Collator("de", { sensitivity: "base" })
