// Hilfe-Bot, Teil 4: aus einer Frage eine Antwort machen.
//
// Reihenfolge:
//  1. Ernstes zuerst: Klingt die Frage nach einer Notlage, kommt sofort die Notfall-Antwort (Rat auf Draht 147).
//  2. Kleine Sonderfälle ohne Thema: leere Eingabe, Rechnung („was ist 12*7“), heutiges Datum.
//  3. Frage verstehen (sprache.ts, modell.ts): normalisieren, Tippfehler korrigieren, Fach und Klasse erkennen.
//  4. Jedes Thema bekommt Punkte aus drei Quellen: dem kleinen Netz, der Volltextsuche und den Stichwörtern. Dazu ein
//     kleiner Bonus, wenn das Thema zur Rolle passt, und für kurze Nachfragen das Thema von vorhin („und wie lange?“).
//  5. Sicher genug → Antwort. Knapp → Antwort und „Meintest du …?“. Zu unsicher → freundliche allgemeine Antwort mit
//     Vorschlägen und dem Weg zu einem Menschen (Teams).

import { lerne, merkmale, netzFertig, suche, verstehe, vorhersage } from "@/lib/bot/modell"
import { FUELLWOERTER, inhalt } from "@/lib/bot/sprache"
import { ABSICHT_NACH_ID, ABSICHTEN, erkenne, FACH_WOERTER, vorschlagText, type Absicht, type BotAntwort, type BotKontext } from "@/lib/bot/wissen"
import { datumLang } from "@/lib/dates"

export type { BotAntwort, BotKontext } from "@/lib/bot/wissen"
export { lerne, netzFertig }

/** Gedächtnis eines Gesprächs: das zuletzt beantwortete Thema (für kurze Nachfragen) */
export type Verlauf = { letztesThema?: string; fehlversuche: number }

export const neuerVerlauf = (): Verlauf => ({ fehlversuche: 0 })

const SICHER = 0.42
const KNAPP = 0.24

// ---------------------------------------------------------------------------
// Notfall
// ---------------------------------------------------------------------------

/** Stämme und Wendungen, bei denen die Notfall-Antwort kommt (lieber einmal zu oft) */
const NOTFALL = [
  /\b(suizid|selbstmord|umbring|mich (um|weh)|ritz|nicht mehr leben|will sterben|sterben will|lebensmud|keinen sinn mehr|kein bock mehr zu leben)/,
  /\b(missbrauch|vergewaltig|schlagt mich|schlagen mich|werde geschlagen|gewalt zu hause|angst nach hause|bedroht mich|erpress)/,
  /\b(selbstverletz|selbst verletz|tabletten genommen|hilfe notfall|notfall)/,
]

function notfall(k: BotKontext): BotAntwort {
  const kontakt = k.d.plattform.kontakt
  return {
    ernst: true,
    thema: "notfall",
    sicherheit: 1,
    text: [
      "Es tut mir leid, dass es dir gerade so geht. Du bist damit nicht allein.",
      "**Rat auf Draht: 147** (Telefon oder Chat auf rataufdraht.at), kostenlos, anonym und rund um die Uhr für Kinder und Jugendliche in Österreich. In akuter Gefahr: **Notruf 144** (Rettung) oder **133** (Polizei).",
      "Sprich bitte auch mit einer Person in der Schule, der du vertraust: Klassenvorstand, Schulärztin oder das Beratungsteam der CHS (Jugendcoaching, Bildungsberatung).",
      `Bei Problemen auf dieser Seite hilft dir auch ${kontakt.name}.`,
    ],
    links: [
      { href: "https://www.rataufdraht.at/", text: "Rat auf Draht" },
      { href: "https://www.chs-villach.at/service/beratung/", text: "Beratung an der CHS" },
    ],
  }
}

// ---------------------------------------------------------------------------
// Rechnen (ohne eval: kleiner eigener Rechner für + − × ÷, Klammern, Hoch)
// ---------------------------------------------------------------------------

function rechne(ausdruck: string): number | null {
  const t = ausdruck.replace(/,/g, ".").replace(/[x×]/g, "*").replace(/[:÷]/g, "/").replace(/\s+/g, "")
  if (!/^[\d.+\-*/^()]+$/.test(t) || !/\d/.test(t) || !/[+\-*/^]/.test(t)) return null
  let i = 0
  const zahl = (): number => {
    if (t[i] === "(") {
      i++
      const v = summe()
      if (t[i] !== ")") throw new Error()
      i++
      return v
    }
    if (t[i] === "-") {
      i++
      return -zahl()
    }
    const start = i
    while (i < t.length && /[\d.]/.test(t[i])) i++
    if (start === i) throw new Error()
    return Number(t.slice(start, i))
  }
  const hoch = (): number => {
    const basis = zahl()
    if (t[i] === "^") {
      i++
      return basis ** hoch()
    }
    return basis
  }
  const produkt = (): number => {
    let v = hoch()
    while (t[i] === "*" || t[i] === "/") {
      const op = t[i++]
      const r = hoch()
      v = op === "*" ? v * r : v / r
    }
    return v
  }
  const summe = (): number => {
    let v = produkt()
    while (t[i] === "+" || t[i] === "-") {
      const op = t[i++]
      const r = produkt()
      v = op === "+" ? v + r : v - r
    }
    return v
  }
  try {
    const v = summe()
    return i === t.length && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Punkte je Thema
// ---------------------------------------------------------------------------

type Treffer = { a: Absicht; punkte: number; netz: number; text: number; stich: number }

function stichwortTreffer(a: Absicht, staemme: string[]) {
  if (!a.stichwoerter?.length) return 0
  let n = 0
  for (const s of a.stichwoerter) {
    const ziel = s.split(" ")
    if (ziel.every((z) => staemme.some((w) => w === z || (z.length >= 3 && w.startsWith(z)) || (w.length >= 4 && z.startsWith(w))))) n++
  }
  return Math.min(1, n * 0.5)
}

function bewerte(korrigiert: string, k: BotKontext, verlauf: Verlauf): Treffer[] {
  const staemme = korrigiert.split(" ").filter((w) => w && !FUELLWOERTER.has(w))
  const netz = netzFertig()
  const p = netz ? vorhersage(netz, merkmale(korrigiert)) : null
  const text = suche(korrigiert)
  const textMax = Math.max(0, ...text.values())
  // Volltext auf 0 … 1, aber gedämpft, wenn selbst der beste Treffer schwach ist
  const textNorm = (id: string) => (textMax > 0 ? ((text.get(id) ?? 0) / textMax) * Math.min(1, textMax / 4.5) : 0)
  const kurz = inhalt(korrigiert).length <= 2
  return ABSICHTEN.map((a, i) => {
    const n = p ? p[i] : 0
    const t = textNorm(a.id)
    const s = stichwortTreffer(a, staemme)
    let punkte = p ? 0.58 * n + 0.32 * t + 0.1 * s : 0.8 * t + 0.2 * s
    if (a.fuer?.includes(k.ansicht)) punkte += 0.06
    // Themen für eine andere Rolle (z. B. „Tutor-Profil ändern“, wenn man noch kein Tutor ist) etwas zurückstellen
    else if (a.fuer && !a.fuer.some((r) => r === k.ansicht || (r === "schueler" && k.ansicht === "tutor"))) punkte -= 0.05
    if (a.nurFuer && !a.nurFuer.includes(k.ansicht)) punkte *= 0.5
    // Kurze Nachfrage („und wie lange?“): Das Thema von vorhin liegt nahe
    if (kurz && verlauf.letztesThema === a.id) punkte += 0.08
    return { a, punkte, netz: n, text: t, stich: s }
  }).sort((x, y) => y.punkte - x.punkte)
}

// ---------------------------------------------------------------------------
// Antworten
// ---------------------------------------------------------------------------

/** Allgemeine Antwort, wenn der Bot nichts Passendes findet: freundlich, mit Vorschlägen und dem Weg zu einem Menschen */
function weissNicht(k: BotKontext, verlauf: Verlauf, nahe: Treffer[]): BotAntwort {
  const kontakt = k.d.plattform.kontakt
  const zweites = verlauf.fehlversuche >= 1
  const vorschlaege = nahe
    .filter((t) => t.punkte > 0.08 && !["hallo", "ok", "danke", "tschuess", "lob", "beleidigung", "witz", "wie_gehts"].includes(t.a.id))
    .slice(0, 3)
    .map((t) => vorschlagText(t.a))
  return {
    thema: "unbekannt",
    sicherheit: nahe[0]?.punkte ?? 0,
    text: zweites
      ? [`Da komme ich leider nicht weiter. Am schnellsten hilft dir ein Mensch: **${kontakt.name}** (${kontakt.klasse}) in Teams.`]
      : [
          "Das habe ich leider nicht ganz verstanden. Ich kenne mich mit dieser Nachhilfe-Seite aus: Nachhilfe finden, Tutor werden, Blatt und Unterschrift, Profil und Daten.",
          vorschlaege.length ? "Meintest du vielleicht eine dieser Fragen?" : "Versuch es mit anderen Worten, zum Beispiel „Wie werde ich Tutor?“.",
        ],
    vorschlaege: vorschlaege.length ? vorschlaege : ["Wie finde ich Nachhilfe?", "Wie werde ich Tutor?", "Was kannst du?"],
    teams: { email: kontakt.email, name: kontakt.name, text: "Hallo, der Hilfe-Bot wusste nicht weiter. Meine Frage: " },
  }
}

/**
 * Antwort auf eine Frage. `verlauf` wird dabei fortgeschrieben (letztes Thema, Fehlversuche).
 * Ist das Netz noch nicht fertig gelernt, antwortet der Bot schon mit der Volltextsuche.
 */
export function antworte(roh: string, k: BotKontext, verlauf: Verlauf): BotAntwort {
  const frage = roh.trim()
  if (!frage) return { text: ["Schreib einfach deine Frage, zum Beispiel „Wie werde ich Tutor?“."] }

  const klein = frage.toLowerCase()
  const ohneUmlaut = klein.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss")
  if (NOTFALL.some((m) => m.test(ohneUmlaut))) {
    verlauf.letztesThema = "notfall"
    return notfall(k)
  }

  // Rechnen: „12*7“, „was ist (3+4)*2“, „rechne 5 hoch 2“
  const rechnung = ohneUmlaut.replace(/^(was ist|was gibt|wie viel ist|wieviel ist|rechne|berechne|was ergibt)\s*/, "").replace(/\bhoch\b/g, "^").replace(/\bmal\b/g, "*").replace(/\bplus\b/g, "+").replace(/\bminus\b/g, "-").replace(/\b(durch|geteilt durch)\b/g, "/").replace(/[=?]/g, "")
  const ergebnis = rechne(rechnung)
  if (ergebnis !== null) {
    const schoen = Number.isInteger(ergebnis) ? String(ergebnis) : ergebnis.toLocaleString("de-AT", { maximumFractionDigits: 6 })
    return { thema: "rechnen", text: [`Das ergibt **${schoen}**. 🧮`, "Für richtige Mathe-Hilfe (mit Erklärung) frag lieber eine Tutorin oder einen Tutor."], links: [{ href: "/tutoren?fach=Mathematik", text: "Tutoren für Mathematik" }] }
  }

  if (/\b(welcher tag|welches datum|datum heute|der wievielte|welcher wochentag)\b/.test(ohneUmlaut)) {
    return { thema: "datum", text: [`Heute ist ${datumLang(k.d.heute)}.`] }
  }

  const faecherWoerter = [...k.d.einstellungen.faecher.map((f) => f.toLowerCase().replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u")), ...Object.keys(FACH_WOERTER)]
  const { korrigiert } = verstehe(frage, faecherWoerter)
  const erkannt = erkenne(korrigiert, k.d.einstellungen.faecher)
  const treffer = bewerte(korrigiert, k, verlauf)
  let [erstes, zweites] = treffer

  // Nur ein Fach genannt („mathe?“, „englisch nachhilfe“): Das ist fast immer die Frage nach Tutoren im Fach
  if (erkannt.fach && inhalt(korrigiert).length <= 3 && erstes.punkte < SICHER + 0.15) {
    const fach = ABSICHT_NACH_ID.get("tutor_fach")!
    erstes = { a: fach, punkte: SICHER + 0.1, netz: 0, text: 0, stich: 0 }
    zweites = treffer[0]
  }

  if (erstes.punkte < KNAPP) {
    const a = weissNicht(k, verlauf, treffer)
    verlauf.fehlversuche++
    return a
  }

  verlauf.fehlversuche = 0
  verlauf.letztesThema = erstes.a.id
  if (erstes.a.nurFuer && !erstes.a.nurFuer.includes(k.ansicht)) {
    return { thema: erstes.a.id, sicherheit: erstes.punkte, text: ["Das kann nur der Plattform-Admin einstellen. Wenn du etwas geändert haben möchtest, schreib ihm in Teams."], teams: { email: k.d.plattform.kontakt.email, name: k.d.plattform.kontakt.name, text: "Hallo, könntest du auf der Nachhilfe-Seite bitte Folgendes einstellen: " } }
  }

  const antwort = erstes.a.antwort(k, erkannt)
  const sicher = erstes.punkte >= SICHER && erstes.punkte - (zweites?.punkte ?? 0) > 0.06
  const auch = sicher ? [] : treffer.slice(1, 3).filter((t) => t.punkte > KNAPP * 0.8 && t.a.id !== erstes.a.id).map((t) => vorschlagText(t.a))
  return {
    ...antwort,
    thema: erstes.a.id,
    sicherheit: erstes.punkte,
    vorschlaege: [...new Set([...(antwort.vorschlaege ?? []), ...auch])].slice(0, 3),
  }
}

/** Zum Prüfen und Feinjustieren: die besten Themen mit allen Punkten (wird in der App nicht angezeigt) */
export function erklaere(roh: string, k: BotKontext) {
  const { normal, korrigiert } = verstehe(roh)
  return { normal, korrigiert, erkannt: erkenne(korrigiert, k.d.einstellungen.faecher), top: bewerte(korrigiert, k, neuerVerlauf()).slice(0, 4).map((t) => ({ id: t.a.id, punkte: +t.punkte.toFixed(3), netz: +t.netz.toFixed(3), text: +t.text.toFixed(3), stich: t.stich })) }
}
