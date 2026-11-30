// Avatar = Ebenen aus SVG-Teilen. Gespeichert wird nur diese kleine Einstellung (später im Feld nutzer.avatar).
// Eigener Stil „Knete“: weiche Farbverläufe, runde Formen, große Augen mit Iris und Lichtpunkt.
// Keine Figuren aus Spielen, Filmen oder Marken.
//
// Hier stehen nur Auswahl, Farben und Beispiel-Avatare. Die Formen (Kopf, Haar, Arme, Beine)
// berechnet `avatar-form.ts`, gezeichnet wird in `components/avatar/avatar-figure.tsx`.

// Sechs echte Hauttöne und vier Fantasiefarben (Minze, Himmel, Flieder, Koralle)
export const hautfarben = ["#FFE0C7", "#F7C7A1", "#E4A777", "#C98855", "#9C6239", "#6B4029", "#A8E3CC", "#A9CBF6", "#CDB8F5", "#FFB4A2"] as const
export const haarfarben = [
  "#2B2230",
  "#5A3A28",
  "#8A5A35",
  "#D19A4C",
  "#EBCB73",
  "#B8432F",
  "#A4A7BA",
  "#7C6CF2",
  "#E77FB0",
  "#35B6A6",
] as const
export const augenfarben = ["#4A2F22", "#7A4A24", "#3F7FC4", "#3E9A68", "#6F7F92", "#8A5CF0"] as const
export const stofffarben = [
  "#5B5BF7",
  "#FF7A45",
  "#22A86A",
  "#4FA3E8",
  "#F2C94C",
  "#F27BA0",
  "#2F3460",
  "#F4F1EA",
] as const
export const hintergruende = ["minze", "pfirsich", "lila", "himmel", "butter", "rosa"] as const

export type Hintergrund = (typeof hintergruende)[number]

export const hintergrundFarbe: Record<Hintergrund, string> = {
  minze: "var(--ds-minze)",
  pfirsich: "var(--ds-pfirsich)",
  lila: "var(--ds-lila)",
  himmel: "var(--ds-himmel)",
  butter: "var(--ds-butter)",
  rosa: "var(--ds-rosa)",
}

export const hintergrundName: Record<Hintergrund, string> = {
  minze: "Minze",
  pfirsich: "Pfirsich",
  lila: "Lila",
  himmel: "Himmel",
  butter: "Butter",
  rosa: "Rosa",
}

export const kopfformen = ["rund", "eckig", "oval", "breit"] as const
export const koerperbauten = ["schmal", "mittel", "breit"] as const
export const gesichter = ["froh", "lachend", "neugierig", "verschmitzt", "zwinkernd", "staunend"] as const
export const frisuren = ["kurz", "scheitel", "lang", "bob", "locken", "afro", "dutt", "zopf", "stoppeln", "glatze"] as const
export const brillen = ["keine", "rund", "eckig", "halbrand", "sonne"] as const
export const details = ["keine", "sommersprossen", "muttermal", "pflaster"] as const
export const kopfbedeckungen = ["keine", "muetze", "cap", "kopfhoerer", "bleistift", "globus"] as const
export const oberteile = ["shirt", "streifen", "pulli", "hoodie", "hemd", "schal", "kittel", "rechner"] as const
export const hosen = ["jeans", "jogger", "shorts", "rock", "latzhose"] as const
export const schuhe = ["sneaker", "stiefel", "slipper"] as const
export const hosenfarben = ["#3D5A9E", "#2F3460", "#8A6B4E", "#22A86A", "#F27BA0", "#C9C3B4", "#FF7A45", "#7C6CF2"] as const
export const schuhfarben = ["#F4F1EA", "#2B2230", "#FF7A45", "#5B5BF7", "#F2C94C", "#E8465A"] as const

export type AvatarConfig = {
  haut: number
  kopf: (typeof kopfformen)[number]
  koerper: (typeof koerperbauten)[number]
  gesicht: (typeof gesichter)[number]
  augen: number
  frisur: (typeof frisuren)[number]
  haarfarbe: number
  brille: (typeof brillen)[number]
  detail: (typeof details)[number]
  hut: (typeof kopfbedeckungen)[number]
  hutfarbe: number
  oberteil: (typeof oberteile)[number]
  oberteilfarbe: number
  hose: (typeof hosen)[number]
  hosenfarbe: number
  schuhe: (typeof schuhe)[number]
  schuhfarbe: number
  hintergrund: Hintergrund
}

export const labels = {
  kopf: { rund: "Rund", eckig: "Eckig", oval: "Oval", breit: "Breit" },
  koerper: { schmal: "Schmal", mittel: "Mittel", breit: "Breit" },
  gesicht: {
    froh: "Froh",
    lachend: "Lachend",
    neugierig: "Neugierig",
    verschmitzt: "Verschmitzt",
    zwinkernd: "Zwinkernd",
    staunend: "Staunend",
  },
  frisur: {
    kurz: "Kurz",
    scheitel: "Seitenscheitel",
    lang: "Lang",
    bob: "Bob",
    locken: "Locken",
    afro: "Afro",
    dutt: "Dutt",
    zopf: "Pferdeschwanz",
    stoppeln: "Ganz kurz",
    glatze: "Glatze",
  },
  brille: { keine: "Keine", rund: "Rund", eckig: "Eckig", halbrand: "Halbrand", sonne: "Sonnenbrille" },
  detail: { keine: "Keine", sommersprossen: "Sommersprossen", muttermal: "Muttermal", pflaster: "Pflaster" },
  hut: {
    keine: "Keine",
    muetze: "Mütze",
    cap: "Cap",
    kopfhoerer: "Kopfhörer",
    bleistift: "Bleistift-Mütze",
    globus: "Globus-Mütze",
  },
  oberteil: {
    shirt: "T-Shirt",
    streifen: "Ringelshirt",
    pulli: "Pulli",
    hoodie: "Hoodie",
    hemd: "Hemd",
    schal: "Dicker Schal",
    kittel: "Laborkittel",
    rechner: "Taschenrechner-Shirt",
  },
  hose: { jeans: "Jeans", jogger: "Jogginghose", shorts: "Shorts", rock: "Rock", latzhose: "Latzhose" },
  schuhe: { sneaker: "Sneaker", stiefel: "Stiefel", slipper: "Slipper" },
} as const

export const standardAvatar: AvatarConfig = {
  haut: 1,
  kopf: "rund",
  koerper: "mittel",
  gesicht: "froh",
  augen: 0,
  frisur: "kurz",
  haarfarbe: 1,
  brille: "keine",
  detail: "keine",
  hut: "keine",
  hutfarbe: 0,
  oberteil: "shirt",
  oberteilfarbe: 0,
  hose: "jeans",
  hosenfarbe: 0,
  schuhe: "sneaker",
  schuhfarbe: 0,
  hintergrund: "lila",
}

/** Fertige Kostüme passend zur Schule (Reiter „Outfits“) */
export const outfits: { id: string; name: string; teile: Partial<AvatarConfig> }[] = [
  { id: "labor", name: "Laborkittel", teile: { oberteil: "kittel", oberteilfarbe: 3, brille: "rund", hut: "keine", hose: "jogger", hosenfarbe: 1, schuhe: "slipper", schuhfarbe: 1 } },
  { id: "bleistift", name: "Bleistift-Mütze", teile: { hut: "bleistift", oberteil: "pulli", oberteilfarbe: 4, hose: "latzhose", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 2 } },
  { id: "globus", name: "Globus-Mütze", teile: { hut: "globus", oberteil: "hemd", oberteilfarbe: 3, hose: "jeans", hosenfarbe: 2, schuhe: "stiefel", schuhfarbe: 1 } },
  { id: "rechner", name: "Taschenrechner-Shirt", teile: { oberteil: "rechner", oberteilfarbe: 4, hut: "keine", hose: "shorts", hosenfarbe: 1, schuhe: "sneaker", schuhfarbe: 3 } },
  { id: "buecherwurm", name: "Bücherwurm", teile: { brille: "eckig", oberteil: "pulli", oberteilfarbe: 2, hut: "keine", hose: "rock", hosenfarbe: 2, schuhe: "slipper", schuhfarbe: 5 } },
  { id: "sportfest", name: "Sportfest", teile: { hut: "cap", hutfarbe: 1, oberteil: "streifen", oberteilfarbe: 1, hose: "shorts", hosenfarbe: 1, schuhe: "sneaker", schuhfarbe: 0 } },
  { id: "musik", name: "Musikzimmer", teile: { hut: "kopfhoerer", hutfarbe: 6, oberteil: "hoodie", oberteilfarbe: 0, hose: "jogger", hosenfarbe: 7, schuhe: "sneaker", schuhfarbe: 4 } },
  { id: "winter", name: "Wintertag", teile: { hut: "muetze", hutfarbe: 5, oberteil: "schal", oberteilfarbe: 1, hose: "jeans", hosenfarbe: 1, schuhe: "stiefel", schuhfarbe: 5 } },
]

// ---------------------------------------------------------------------------
// Beispiel-Avatare: fest für bekannte Personen, sonst aus dem Namen berechnet
// ---------------------------------------------------------------------------

const feste: Record<string, Partial<AvatarConfig>> = {
  // Angemeldete Testpersonen
  "lena-moser": { haut: 0, kopf: "oval", koerper: "mittel", gesicht: "froh", augen: 3, frisur: "lang", haarfarbe: 2, brille: "keine", detail: "sommersprossen", hut: "keine", oberteil: "hoodie", oberteilfarbe: 0, hose: "jeans", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 0, hintergrund: "pfirsich" },
  "bastian-klaus": { haut: 1, kopf: "eckig", koerper: "mittel", gesicht: "verschmitzt", augen: 2, frisur: "scheitel", haarfarbe: 1, brille: "eckig", detail: "keine", hut: "keine", oberteil: "hemd", oberteilfarbe: 6, hose: "jeans", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 3, hintergrund: "himmel" },
  "andrea-kofler": { haut: 1, kopf: "oval", koerper: "schmal", gesicht: "neugierig", augen: 1, frisur: "dutt", haarfarbe: 3, brille: "halbrand", detail: "keine", hut: "keine", oberteil: "hemd", oberteilfarbe: 7, hose: "jeans", hosenfarbe: 2, schuhe: "slipper", schuhfarbe: 1, hintergrund: "minze" },
  "petra-url": { haut: 2, kopf: "rund", koerper: "mittel", gesicht: "froh", augen: 0, frisur: "bob", haarfarbe: 5, brille: "rund", detail: "keine", hut: "keine", oberteil: "pulli", oberteilfarbe: 2, hose: "rock", hosenfarbe: 1, schuhe: "stiefel", schuhfarbe: 1, hintergrund: "butter" },
  // Tutoren
  "jakob-wieser": { haut: 2, kopf: "rund", koerper: "mittel", gesicht: "lachend", augen: 0, frisur: "locken", haarfarbe: 0, brille: "rund", detail: "keine", hut: "keine", oberteil: "rechner", oberteilfarbe: 4, hose: "jeans", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 0, hintergrund: "himmel" },
  "sophie-gruber": { haut: 0, kopf: "rund", koerper: "schmal", gesicht: "lachend", augen: 2, frisur: "zopf", haarfarbe: 4, brille: "keine", detail: "keine", hut: "keine", oberteil: "streifen", oberteilfarbe: 5, hose: "shorts", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 5, hintergrund: "butter" },
  "elias-kogler": { haut: 3, kopf: "eckig", koerper: "breit", gesicht: "froh", augen: 0, frisur: "kurz", haarfarbe: 0, brille: "keine", detail: "keine", hut: "cap", hutfarbe: 2, oberteil: "hoodie", oberteilfarbe: 6, hose: "jogger", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 2, hintergrund: "minze" },
  "hannah-pichler": { haut: 1, kopf: "oval", koerper: "schmal", gesicht: "neugierig", augen: 3, frisur: "bob", haarfarbe: 0, brille: "eckig", detail: "muttermal", hut: "keine", oberteil: "pulli", oberteilfarbe: 2, hose: "rock", hosenfarbe: 6, schuhe: "stiefel", schuhfarbe: 0, hintergrund: "pfirsich" },
  "noah-steiner": { haut: 3, kopf: "breit", koerper: "mittel", gesicht: "lachend", augen: 1, frisur: "kurz", haarfarbe: 9, brille: "keine", detail: "keine", hut: "keine", oberteil: "hoodie", oberteilfarbe: 3, hose: "shorts", hosenfarbe: 1, schuhe: "sneaker", schuhfarbe: 4, hintergrund: "rosa" },
  "marie-ogris": { haut: 1, kopf: "rund", koerper: "mittel", gesicht: "zwinkernd", augen: 1, frisur: "dutt", haarfarbe: 5, brille: "rund", detail: "sommersprossen", hut: "keine", oberteil: "pulli", oberteilfarbe: 2, hose: "jeans", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 4, hintergrund: "rosa" },
  "luca-wernig": { haut: 1, kopf: "rund", koerper: "schmal", gesicht: "staunend", augen: 2, frisur: "locken", haarfarbe: 7, brille: "keine", detail: "keine", hut: "keine", oberteil: "schal", oberteilfarbe: 0, hose: "jeans", hosenfarbe: 3, schuhe: "stiefel", schuhfarbe: 5, hintergrund: "butter" },
  "emma-sternig": { haut: 0, kopf: "oval", koerper: "mittel", gesicht: "froh", augen: 2, frisur: "lang", haarfarbe: 5, brille: "keine", detail: "sommersprossen", hut: "muetze", hutfarbe: 7, oberteil: "hemd", oberteilfarbe: 0, hose: "jeans", hosenfarbe: 1, schuhe: "stiefel", schuhfarbe: 4, hintergrund: "himmel" },
  "david-petschnig": { haut: 2, kopf: "eckig", koerper: "breit", gesicht: "verschmitzt", augen: 0, frisur: "stoppeln", haarfarbe: 1, brille: "keine", detail: "pflaster", hut: "keine", oberteil: "shirt", oberteilfarbe: 1, hose: "shorts", hosenfarbe: 2, schuhe: "sneaker", schuhfarbe: 5, hintergrund: "rosa" },
  "laura-tschernitz": { haut: 3, kopf: "rund", koerper: "schmal", gesicht: "neugierig", augen: 1, frisur: "dutt", haarfarbe: 1, brille: "keine", detail: "keine", hut: "keine", oberteil: "hoodie", oberteilfarbe: 5, hose: "latzhose", hosenfarbe: 0, schuhe: "sneaker", schuhfarbe: 2, hintergrund: "pfirsich" },
  "felix-hribernig": { haut: 4, kopf: "rund", koerper: "mittel", gesicht: "froh", augen: 0, frisur: "afro", haarfarbe: 0, brille: "keine", detail: "keine", hut: "kopfhoerer", hutfarbe: 1, oberteil: "hoodie", oberteilfarbe: 6, hose: "jogger", hosenfarbe: 4, schuhe: "sneaker", schuhfarbe: 0, hintergrund: "butter" },
  "anna-sabitzer": { haut: 1, kopf: "breit", koerper: "mittel", gesicht: "lachend", augen: 3, frisur: "scheitel", haarfarbe: 5, brille: "keine", detail: "keine", hut: "keine", oberteil: "streifen", oberteilfarbe: 0, hose: "jeans", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 5, hintergrund: "minze" },
  "tobias-url": { haut: 5, kopf: "eckig", koerper: "mittel", gesicht: "froh", augen: 0, frisur: "stoppeln", haarfarbe: 0, brille: "halbrand", detail: "keine", hut: "keine", oberteil: "hemd", oberteilfarbe: 1, hose: "jeans", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 0, hintergrund: "lila" },
  "valentina-kropfitsch": { haut: 4, kopf: "oval", koerper: "schmal", gesicht: "zwinkernd", augen: 1, frisur: "locken", haarfarbe: 2, brille: "keine", detail: "keine", hut: "muetze", hutfarbe: 5, oberteil: "pulli", oberteilfarbe: 6, hose: "rock", hosenfarbe: 6, schuhe: "stiefel", schuhfarbe: 1, hintergrund: "pfirsich" },
  // Schülerinnen und Schüler aus den Beispieldaten
  "paul-hafner": { haut: 1, kopf: "rund", koerper: "mittel", gesicht: "froh", augen: 2, frisur: "kurz", haarfarbe: 5, brille: "rund", detail: "sommersprossen", hut: "keine", oberteil: "hemd", oberteilfarbe: 3, hose: "jeans", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 5, hintergrund: "himmel" },
  "selina-wutte": { haut: 2, kopf: "rund", koerper: "schmal", gesicht: "lachend", augen: 1, frisur: "zopf", haarfarbe: 1, brille: "keine", detail: "keine", hut: "keine", oberteil: "pulli", oberteilfarbe: 4, hose: "rock", hosenfarbe: 4, schuhe: "sneaker", schuhfarbe: 0, hintergrund: "lila" },
  "nina-ressmann": { haut: 0, kopf: "oval", koerper: "schmal", gesicht: "neugierig", augen: 2, frisur: "bob", haarfarbe: 3, brille: "keine", detail: "keine", hut: "keine", oberteil: "streifen", oberteilfarbe: 3, hose: "latzhose", hosenfarbe: 1, schuhe: "sneaker", schuhfarbe: 4, hintergrund: "minze" },
  "timo-krassnig": { haut: 3, kopf: "breit", koerper: "breit", gesicht: "verschmitzt", augen: 0, frisur: "kurz", haarfarbe: 0, brille: "keine", detail: "keine", hut: "cap", hutfarbe: 0, oberteil: "shirt", oberteilfarbe: 2, hose: "shorts", hosenfarbe: 5, schuhe: "sneaker", schuhfarbe: 1, hintergrund: "butter" },
  "mia-lassnig": { haut: 1, kopf: "rund", koerper: "schmal", gesicht: "froh", augen: 3, frisur: "lang", haarfarbe: 4, brille: "keine", detail: "keine", hut: "keine", oberteil: "pulli", oberteilfarbe: 5, hose: "jeans", hosenfarbe: 0, schuhe: "slipper", schuhfarbe: 0, hintergrund: "rosa" },
  "jonas-mikl": { haut: 2, kopf: "eckig", koerper: "mittel", gesicht: "neugierig", augen: 4, frisur: "scheitel", haarfarbe: 2, brille: "halbrand", detail: "keine", hut: "keine", oberteil: "rechner", oberteilfarbe: 7, hose: "jeans", hosenfarbe: 1, schuhe: "sneaker", schuhfarbe: 3, hintergrund: "himmel" },
}

function hash(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  return h
}

function pick<T>(list: readonly T[], seed: number, salt: number) {
  return list[(seed >>> salt) % list.length]
}

export function avatarFor(id: string): AvatarConfig {
  const s = hash(id)
  const auto: AvatarConfig = {
    // Berechnete Avatare bekommen nur echte Hauttöne und natürliche Haarfarben
    haut: s % 6,
    kopf: pick(kopfformen, s, 3),
    koerper: pick(koerperbauten, s, 5),
    gesicht: pick(["froh", "froh", "lachend", "neugierig", "verschmitzt", "zwinkernd"] as const, s, 7),
    augen: (s >>> 12) % 5,
    frisur: pick(["kurz", "scheitel", "lang", "bob", "locken", "dutt", "zopf", "stoppeln", "afro"] as const, s, 9),
    haarfarbe: (s >>> 11) % 6,
    brille: (s >>> 13) % 4 === 0 ? pick(["rund", "eckig", "halbrand"] as const, s, 15) : "keine",
    detail: (s >>> 17) % 5 === 0 ? "sommersprossen" : "keine",
    hut: (s >>> 19) % 7 === 0 ? pick(["muetze", "cap", "kopfhoerer"] as const, s, 21) : "keine",
    hutfarbe: (s >>> 23) % stofffarben.length,
    oberteil: pick(["shirt", "streifen", "pulli", "hoodie", "hemd"] as const, s, 25),
    oberteilfarbe: (s >>> 27) % 7,
    hose: pick(["jeans", "jogger", "shorts", "rock"] as const, s, 4),
    hosenfarbe: (s >>> 6) % hosenfarben.length,
    schuhe: pick(schuhe, s, 8),
    schuhfarbe: (s >>> 10) % schuhfarben.length,
    hintergrund: pick(hintergruende, s, 2),
  }
  return { ...auto, ...feste[id] }
}

/** Gespeicherte Einstellung (auch aus älteren Versionen) auf gültige Werte bringen */
export function avatarAusGespeichert(gespeichert: unknown, basis: AvatarConfig): AvatarConfig {
  if (!gespeichert || typeof gespeichert !== "object") return basis
  const g = gespeichert as Record<string, unknown>
  const wahl = <T extends string>(liste: readonly T[], wert: unknown, sonst: T): T =>
    typeof wert === "string" && (liste as readonly string[]).includes(wert) ? (wert as T) : sonst
  const zahl = (laenge: number, wert: unknown, sonst: number) =>
    typeof wert === "number" && Number.isInteger(wert) && wert >= 0 && wert < laenge ? wert : sonst
  return {
    haut: zahl(hautfarben.length, g.haut, basis.haut),
    kopf: wahl(kopfformen, g.kopf, basis.kopf),
    koerper: wahl(koerperbauten, g.koerper, basis.koerper),
    gesicht: wahl(gesichter, g.gesicht, basis.gesicht),
    augen: zahl(augenfarben.length, g.augen, basis.augen),
    frisur: wahl(frisuren, g.frisur, basis.frisur),
    haarfarbe: zahl(haarfarben.length, g.haarfarbe, basis.haarfarbe),
    brille: wahl(brillen, g.brille, basis.brille),
    detail: wahl(details, g.detail, basis.detail),
    hut: wahl(kopfbedeckungen, g.hut, basis.hut),
    hutfarbe: zahl(stofffarben.length, g.hutfarbe, basis.hutfarbe),
    oberteil: wahl(oberteile, g.oberteil, basis.oberteil),
    oberteilfarbe: zahl(stofffarben.length, g.oberteilfarbe, basis.oberteilfarbe),
    hose: wahl(hosen, g.hose, basis.hose),
    hosenfarbe: zahl(hosenfarben.length, g.hosenfarbe, basis.hosenfarbe),
    schuhe: wahl(schuhe, g.schuhe, basis.schuhe),
    schuhfarbe: zahl(schuhfarben.length, g.schuhfarbe, basis.schuhfarbe),
    hintergrund: wahl(hintergruende, g.hintergrund, basis.hintergrund),
  }
}

// ---------------------------------------------------------------------------
// Farben
// ---------------------------------------------------------------------------

/** Mischt zwei Hex-Farben (t = 0 → a, t = 1 → b) */
export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t)
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`
}

/** Mischt eine Hex-Farbe mit Weiß (amount > 0) oder Schwarz (amount < 0) */
export function shade(hex: string, amount: number) {
  return mix(hex, amount > 0 ? "#ffffff" : "#000000", Math.abs(amount))
}

/** Wie hell eine Farbe wirkt (0 = schwarz, 1 = weiß) */
export function helligkeit(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255
}
