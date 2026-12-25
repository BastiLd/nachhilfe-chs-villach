// Eigene Seite des Plattform-Admins (zuerst: die Regeln-Seite „So läuft's bei uns“).
//
// Zwei Arten, sie zu schreiben (Plattform → Regeln-Seite):
//  - Standard: ein Text mit einfacher Formatierung (Überschriften, fett, Listen, Links, Hinweise).
//  - Erweitert: Bausteine, die sich verschieben lassen, jeder mit eigenem Aussehen (Hintergrund, Ausrichtung, Breite)
//    und eigener Bewegung (Einblenden beim Scrollen, Mitwandern, Reaktion auf die Maus).
//
// Hier stehen nur das Datenmodell, die Standard-Inhalte und das Lesen der einfachen Formatierung. Gezeichnet wird in
// components/seite/ansicht.tsx, bearbeitet in components/plattform/seiten-editor.tsx.

// ---------------------------------------------------------------------------
// Modell
// ---------------------------------------------------------------------------

export type BlockHintergrund = "kein" | "karte" | "marke" | "akzent" | "dunkel" | "minze" | "pfirsich" | "lila" | "himmel" | "butter" | "rosa" | "verlauf" | "eigen"
export type BlockAnimation = "keine" | "einblenden" | "unten" | "links" | "rechts" | "zoom" | "kippen" | "feder"
export type BlockMaus = "nichts" | "heben" | "wachsen" | "neigen" | "leuchten"

/** Aussehen und Bewegung eines Bausteins. Alles freiwillig: Was fehlt, ist der ruhige Standard. */
export type BlockStil = {
  hintergrund?: BlockHintergrund
  /** Nur bei hintergrund „eigen“: Farbe als #rrggbb */
  farbe?: string
  ausrichtung?: "links" | "mitte" | "rechts"
  breite?: "schmal" | "normal" | "voll"
  abstand?: "eng" | "normal" | "weit"
  schatten?: boolean
  /** Wie der Baustein erscheint, wenn er ins Bild kommt */
  animation?: BlockAnimation
  /** Verzögerung in Zehntelsekunden (0 bis 10) */
  verzoegerung?: number
  /** Bei jedem Hineinscrollen neu abspielen (sonst nur beim ersten Mal) */
  jedesMal?: boolean
  /** Wandert beim Scrollen leicht mit (Tiefe) */
  mitwandern?: "nein" | "leicht" | "stark"
  /** Was passiert, wenn die Maus darüber ist */
  maus?: BlockMaus
}

export type KnopfForm = "voll" | "akzent" | "umriss" | "leise"
export type ZahlKachel = { wert: string; text: string; farbe: "lila" | "himmel" | "minze" | "pfirsich" | "butter" | "rosa" }

type Basis = { id: string; stil: BlockStil }
export type SeitenBlock =
  | (Basis & { art: "ueberschrift"; text: string; stufe: 2 | 3 })
  | (Basis & { art: "text"; text: string })
  /** „karten“: Jeder Punkt ist eine eigene Karte. Steht am Anfang etwas Fettes, wird es zur Überschrift der Karte. */
  | (Basis & { art: "liste"; punkte: string[]; form: "punkte" | "nummern" | "haken" | "karten" })
  | (Basis & { art: "hinweis"; titel: string; text: string; ton: "info" | "achtung" | "gut" | "datenschutz" })
  | (Basis & { art: "knopf"; text: string; href: string; form: KnopfForm; gross: boolean })
  | (Basis & { art: "zahlen"; kacheln: ZahlKachel[]; form: "kachel" | "gross"; hochzaehlen: boolean })
  | (Basis & { art: "bild"; daten: string; alt: string; form: "normal" | "rund" | "breit" })
  | (Basis & { art: "zitat"; text: string; von: string })
  | (Basis & { art: "trenner"; form: "linie" | "band" | "punkte" | "welle" })

export type BlockArt = SeitenBlock["art"]

export type EigeneSeite = {
  /** Erst wenn eingeschaltet, erscheint die Seite im Menü aller Rollen. Standard: aus. */
  an: boolean
  titel: string
  einleitung: string
  modus: "standard" | "erweitert"
  /** Der Text im Standard-Modus (einfache Formatierung, siehe `leseText`) */
  text: string
  /** Die Bausteine im erweiterten Modus */
  bloecke: SeitenBlock[]
  /** Hintergrund der ganzen Seite */
  flaeche: "kein" | "punkte" | "verlauf" | "wellen"
  /** Schmaler Balken oben, der zeigt, wie weit man gelesen hat */
  fortschritt: boolean
}

export const blockNamen: Record<BlockArt, { name: string; text: string }> = {
  ueberschrift: { name: "Überschrift", text: "Gliedert die Seite" },
  text: { name: "Text", text: "Absatz mit fett, kursiv und Links" },
  liste: { name: "Liste", text: "Punkte, Nummern, Häkchen oder Karten" },
  hinweis: { name: "Hinweis-Kasten", text: "Fällt auf: Info, Achtung, Gut, Datenschutz" },
  knopf: { name: "Knopf", text: "Führt zu einer Seite der App oder ins Internet" },
  zahlen: { name: "Zahlen-Kacheln", text: "Große Zahlen mit kurzer Erklärung" },
  bild: { name: "Bild", text: "Foto oder Grafik (wird verkleinert)" },
  zitat: { name: "Zitat", text: "Ein Satz, der hervorsticht" },
  trenner: { name: "Trenner", text: "Linie, Farbband, Punkte oder Welle" },
}

export const hintergrundNamen: Record<BlockHintergrund, string> = {
  kein: "Ohne",
  karte: "Karte",
  marke: "Hauptfarbe",
  akzent: "Akzent",
  dunkel: "Dunkel",
  minze: "Minze",
  pfirsich: "Pfirsich",
  lila: "Lila",
  himmel: "Himmel",
  butter: "Butter",
  rosa: "Rosa",
  verlauf: "Verlauf",
  eigen: "Eigene Farbe",
}

export const animationNamen: Record<BlockAnimation, string> = {
  keine: "Keine",
  einblenden: "Einblenden",
  unten: "Von unten",
  links: "Von links",
  rechts: "Von rechts",
  zoom: "Heranzoomen",
  kippen: "Aufklappen",
  feder: "Hüpfen",
}

export const mausNamen: Record<BlockMaus, string> = { nichts: "Nichts", heben: "Anheben", wachsen: "Wachsen", neigen: "Neigen", leuchten: "Leuchten" }

// ---------------------------------------------------------------------------
// Standard-Inhalt: die Regeln der Nachhilfe
// ---------------------------------------------------------------------------

let lauf = 0
/** Neue Kennung für einen Baustein (nur in Klick-Handlern aufrufen, nie beim Zeichnen) */
export const neueId = () => `b${Date.now().toString(36)}${(lauf++).toString(36)}`

const ruhig: BlockStil = { animation: "unten" }

export const regelnText = `# Das Wichtigste

- **Kostenlos:** Niemand verlangt Geld, niemand zahlt Geld.
- **Freiwillig:** Niemand muss. Nein sagen ist in Ordnung.
- **Respektvoll:** Es gibt keine dummen Fragen. Niemand wird ausgelacht.
- **Verlässlich:** Was ausgemacht ist, gilt. Wer nicht kann, sagt rechtzeitig ab.
- **Ehrlich:** Tutorinnen und Tutoren erklären. Deine Hausübung machst du selbst.

# So kommst du zu Nachhilfe

1. Such dir unter [Tutoren](/tutoren) jemanden für dein Fach aus.
2. Tipp auf „In Teams schreiben“ und sag kurz, wobei du Hilfe brauchst.
3. Macht euch einen Termin und einen Ort aus.
4. Lernt gemeinsam. Wenn es passt, macht gleich den nächsten Termin aus.

# Wo ihr euch trefft

Am besten in der Schule (in einer Freistunde oder nach dem Unterricht) oder online über Teams.

> Trefft ihr euch außerhalb der Schule, sag deinen Eltern, mit wem und wo du lernst.

# Für Tutorinnen und Tutoren

- Deine Lehrperson im Fach muss einverstanden sein.
- Du zeigst ein echtes Foto von dir, damit man dich erkennt.
- Eine Pause geht jederzeit: Dann stehst du nicht mehr in der Suche.
- Die Schülervertretung kann ein Profil pausieren. Den Grund liest du immer selbst.

# Wenn etwas nicht passt

Benimmt sich jemand daneben oder fühlst du dich unwohl, sag es der Schülervertretung, einer Lehrperson, der du vertraust, oder der Direktion. Unter [Hilfe](/hilfe) steht, wen du erreichst.

> **Rat auf Draht: 147.** Kostenlos, anonym, rund um die Uhr, wenn es dir nicht gut geht.`

export const regelnBloecke: SeitenBlock[] = [
  {
    id: "r-zahlen",
    art: "zahlen",
    form: "kachel",
    hochzaehlen: true,
    stil: { animation: "feder" },
    kacheln: [
      { wert: "0 €", text: "kostet die Nachhilfe", farbe: "minze" },
      { wert: "1:1", text: "du und dein Tutor oder deine Tutorin", farbe: "himmel" },
      { wert: "100 %", text: "freiwillig, für beide", farbe: "butter" },
    ],
  },
  { id: "r-u1", art: "ueberschrift", stufe: 2, text: "Das Wichtigste", stil: ruhig },
  {
    id: "r-l1",
    art: "liste",
    form: "haken",
    stil: { hintergrund: "karte", animation: "unten", maus: "heben" },
    punkte: [
      "**Kostenlos:** Niemand verlangt Geld, niemand zahlt Geld.",
      "**Freiwillig:** Niemand muss. Nein sagen ist in Ordnung.",
      "**Respektvoll:** Es gibt keine dummen Fragen. Niemand wird ausgelacht.",
      "**Verlässlich:** Was ausgemacht ist, gilt. Wer nicht kann, sagt rechtzeitig ab.",
      "**Ehrlich:** Tutorinnen und Tutoren erklären. Deine Hausübung machst du selbst.",
    ],
  },
  { id: "r-u2", art: "ueberschrift", stufe: 2, text: "So kommst du zu Nachhilfe", stil: ruhig },
  {
    id: "r-l2",
    art: "liste",
    form: "nummern",
    stil: { hintergrund: "karte", animation: "links", maus: "heben" },
    punkte: [
      "Such dir unter [Tutoren](/tutoren) jemanden für dein Fach aus.",
      "Tipp auf „In Teams schreiben“ und sag kurz, wobei du Hilfe brauchst.",
      "Macht euch einen Termin und einen Ort aus.",
      "Lernt gemeinsam. Wenn es passt, macht gleich den nächsten Termin aus.",
    ],
  },
  { id: "r-k1", art: "knopf", text: "Tutoren finden", href: "/tutoren", form: "akzent", gross: true, stil: { ausrichtung: "mitte", animation: "zoom" } },
  { id: "r-t1", art: "trenner", form: "band", stil: {} },
  { id: "r-u3", art: "ueberschrift", stufe: 2, text: "Wo ihr euch trefft", stil: ruhig },
  { id: "r-p3", art: "text", text: "Am besten in der Schule (in einer Freistunde oder nach dem Unterricht) oder online über Teams.", stil: ruhig },
  { id: "r-h3", art: "hinweis", ton: "achtung", titel: "Außerhalb der Schule", text: "Trefft ihr euch außerhalb der Schule, sag deinen Eltern, mit wem und wo du lernst.", stil: { animation: "rechts" } },
  { id: "r-u4", art: "ueberschrift", stufe: 2, text: "Für Tutorinnen und Tutoren", stil: ruhig },
  {
    id: "r-l4",
    art: "liste",
    form: "punkte",
    stil: { hintergrund: "lila", animation: "unten", maus: "heben" },
    punkte: [
      "Deine Lehrperson im Fach muss einverstanden sein.",
      "Du zeigst ein echtes Foto von dir, damit man dich erkennt.",
      "Eine Pause geht jederzeit: Dann stehst du nicht mehr in der Suche.",
      "Die Schülervertretung kann ein Profil pausieren. Den Grund liest du immer selbst.",
    ],
  },
  { id: "r-u5", art: "ueberschrift", stufe: 2, text: "Wenn etwas nicht passt", stil: ruhig },
  {
    id: "r-p5",
    art: "text",
    text: "Benimmt sich jemand daneben oder fühlst du dich unwohl, sag es der Schülervertretung, einer Lehrperson, der du vertraust, oder der Direktion. Unter [Hilfe](/hilfe) steht, wen du erreichst.",
    stil: ruhig,
  },
  { id: "r-h5", art: "hinweis", ton: "gut", titel: "Rat auf Draht: 147", text: "Kostenlos, anonym, rund um die Uhr, wenn es dir nicht gut geht.", stil: { animation: "zoom" } },
]

export const regelnSeiteStandard: EigeneSeite = {
  an: false,
  titel: "So läuft’s bei uns",
  einleitung: "Die Nachhilfe ist von Schülerinnen und Schülern für Schülerinnen und Schüler. Damit das für alle gut funktioniert, gelten ein paar einfache Regeln.",
  modus: "standard",
  text: regelnText,
  bloecke: regelnBloecke,
  flaeche: "kein",
  fortschritt: true,
}

/** Ein neuer Baustein mit sinnvollem Startinhalt */
export function neuerBlock(art: BlockArt): SeitenBlock {
  const id = neueId()
  const stil: BlockStil = { animation: "unten" }
  switch (art) {
    case "ueberschrift":
      return { id, art, stufe: 2, text: "Neue Überschrift", stil }
    case "text":
      return { id, art, text: "Hier steht dein Text. **Fett**, *kursiv* und [Links](/hilfe) gehen auch.", stil }
    case "liste":
      return { id, art, form: "punkte", punkte: ["Erster Punkt", "Zweiter Punkt"], stil }
    case "hinweis":
      return { id, art, ton: "info", titel: "Gut zu wissen", text: "Hier steht ein Hinweis.", stil }
    case "knopf":
      return { id, art, text: "Tutoren finden", href: "/tutoren", form: "voll", gross: false, stil: { ...stil, ausrichtung: "mitte" } }
    case "zahlen":
      return { id, art, form: "kachel", hochzaehlen: true, kacheln: [{ wert: "12", text: "Tutorinnen und Tutoren", farbe: "lila" }, { wert: "8", text: "Fächer", farbe: "minze" }], stil }
    case "bild":
      return { id, art, daten: "", alt: "", form: "normal", stil }
    case "zitat":
      return { id, art, text: "Erklären ist die beste Art zu lernen.", von: "", stil: { ...stil, ausrichtung: "mitte" } }
    case "trenner":
      return { id, art, form: "band", stil: {} }
  }
}

// ---------------------------------------------------------------------------
// Einfache Formatierung lesen (ohne HTML: Es entsteht nur eine Liste von Teilen, die die Ansicht zeichnet)
// ---------------------------------------------------------------------------

export type TextTeil = { art: "text" | "fett" | "kursiv" | "unter"; text: string } | { art: "link"; text: string; href: string }

/** Erlaubt sind nur Seiten der App („/tutoren“) und https-Adressen. Alles andere wird kein Link. */
export function sichererLink(href: string): string | null {
  const h = href.trim()
  if (/^\/(?!\/)[\w\-./#?=&%]*$/.test(h)) return h
  if (/^https:\/\/[^\s<>"']+$/i.test(h)) return h
  return null
}

/** **fett**, *kursiv*, __unterstrichen__ und [Text](Adresse) in Teile zerlegen */
export function leseZeile(zeile: string): TextTeil[] {
  const teile: TextTeil[] = []
  const muster = /\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  let ende = 0
  for (const m of zeile.matchAll(muster)) {
    if (m.index > ende) teile.push({ art: "text", text: zeile.slice(ende, m.index) })
    if (m[1] !== undefined) teile.push({ art: "fett", text: m[1] })
    else if (m[2] !== undefined) teile.push({ art: "unter", text: m[2] })
    else if (m[3] !== undefined) teile.push({ art: "kursiv", text: m[3] })
    else {
      const href = sichererLink(m[5])
      teile.push(href ? { art: "link", text: m[4], href } : { art: "text", text: m[4] })
    }
    ende = m.index + m[0].length
  }
  if (ende < zeile.length) teile.push({ art: "text", text: zeile.slice(ende) })
  return teile
}

/** „**Kostenlos:** Niemand zahlt Geld.“ in Überschrift und Text zerlegen (für Listen als Karten) */
export function kartenTeile(punkt: string): { titel?: string; text: string } {
  const m = /^\*\*([^*]+?):?\*\*:?\s*([\s\S]*)$/.exec(punkt.trim())
  return m ? { titel: m[1].trim(), text: m[2] } : { text: punkt }
}

/**
 * Den Text des Standard-Modus in Bausteine übersetzen:
 * „# “ Überschrift, „## “ kleine Überschrift, „- “ Liste (beginnt jeder Punkt fett: Karten), „1. “ nummerierte Liste,
 * „> “ Hinweis, „---“ Trenner,
 * alles andere ein Absatz. Leerzeilen trennen.
 */
export function leseText(text: string): SeitenBlock[] {
  const bloecke: SeitenBlock[] = []
  const stil: BlockStil = { animation: "unten" }
  let nr = 0
  const id = () => `t${nr++}`
  let liste: { form: "punkte" | "nummern"; punkte: string[] } | null = null
  let absatz: string[] = []
  const schliesse = () => {
    // Beginnt jeder Punkt mit etwas Fettem („**Kostenlos:** …“), sind es Karten: Das Fette ist ihre Überschrift
    const karten = liste?.form === "punkte" && liste.punkte.length > 1 && liste.punkte.every((p) => kartenTeile(p).titel)
    if (liste) bloecke.push({ id: id(), art: "liste", form: karten ? "karten" : liste.form, punkte: liste.punkte, stil: karten ? { ...stil, breite: "voll" } : stil })
    if (absatz.length) bloecke.push({ id: id(), art: "text", text: absatz.join(" "), stil })
    liste = null
    absatz = []
  }
  for (const roh of text.replace(/\r/g, "").split("\n")) {
    const z = roh.trim()
    const punkt = /^[-•]\s+(.*)$/.exec(z)
    const nummer = /^\d+[.)]\s+(.*)$/.exec(z)
    if (!z) schliesse()
    else if (z.startsWith("## ")) {
      schliesse()
      bloecke.push({ id: id(), art: "ueberschrift", stufe: 3, text: z.slice(3).trim(), stil })
    } else if (z.startsWith("# ")) {
      schliesse()
      bloecke.push({ id: id(), art: "ueberschrift", stufe: 2, text: z.slice(2).trim(), stil })
    } else if (/^-{3,}$/.test(z)) {
      schliesse()
      bloecke.push({ id: id(), art: "trenner", form: "band", stil: {} })
    } else if (z.startsWith(">")) {
      schliesse()
      bloecke.push({ id: id(), art: "hinweis", ton: "info", titel: "", text: z.replace(/^>\s*/, ""), stil })
    } else if (punkt || nummer) {
      const form = punkt ? "punkte" : "nummern"
      if (absatz.length || (liste && liste.form !== form)) schliesse()
      liste = liste ?? { form, punkte: [] }
      liste.punkte.push((punkt ?? nummer)![1])
    } else {
      if (liste) schliesse()
      absatz.push(z)
    }
  }
  schliesse()
  return bloecke
}

/** Die Bausteine, die gerade gelten: im Standard-Modus aus dem Text gelesen */
export function bloeckeVon(seite: EigeneSeite): SeitenBlock[] {
  return seite.modus === "standard" ? leseText(seite.text) : seite.bloecke
}

/** Gespeichertes über den Standard legen (ältere Stände kennen neue Felder noch nicht) */
export function seiteMitStandard(s: Partial<EigeneSeite> | undefined): EigeneSeite {
  const g = { ...regelnSeiteStandard, ...s }
  return { ...g, bloecke: Array.isArray(g.bloecke) ? g.bloecke : regelnSeiteStandard.bloecke, text: typeof g.text === "string" ? g.text : regelnSeiteStandard.text }
}
