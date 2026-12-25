// Hilfe-Bot, Teil 4: aus einer Frage eine Antwort machen.
//
// Reihenfolge:
//  1. Ernstes zuerst: Klingt die Frage nach einer Notlage, kommt sofort die Notfall-Antwort (Rat auf Draht 147).
//  2. Kleine Sonderfälle ohne Thema: Rechnung („was ist 12*7“), heutiges Datum, Uhrzeit.
//  3. Frage verstehen (sprache.ts, modell.ts): normalisieren, Tippfehler korrigieren, dann Fach, Klasse, Wochentag,
//     Sprache und Vornamen aus der Übersicht erkennen (erkennen.ts).
//  4. Nachfragen: „ja“, „nein“, „das zweite“ beziehen sich auf das, was der Bot gerade angeboten hat;
//     „und am Dienstag?“ sucht mit dem Fach von vorhin weiter.
//  5. Jedes Thema bekommt Punkte aus drei Quellen: dem kleinen Netz, der Volltextsuche und den Stichwörtern.
//     Dazu ein kleiner Bonus, wenn das Thema zur Rolle passt.
//  6. Sicher genug → Antwort. Knapp → Antwort mit „Ich glaube, du meinst …“ und anderen Möglichkeiten.
//     Zu unsicher → ehrlich sagen, dass er es nicht verstanden hat, mit Vorschlägen und dem Weg zu einem Menschen.
//  7. Zum Schluss wird jede Antwort an die Person angepasst: Du oder Sie, nur Links auf Seiten aus dem eigenen Menü,
//     Vorschläge nur zu Themen, die für die eigene Rolle gedacht sind.

import { adminOffen, personVon } from "@/lib/abfragen"
import { eigeneWoerter, erkenne } from "@/lib/bot/erkennen"
import { anrede, binKontakt, fuerMich, kontaktName, meinStand, prueft, siezt, teamsKontakt, tutorenLink } from "@/lib/bot/helfer"
import { abdeckung, genauGleich, kenntWort, lerne, lerneWoerter, merkmale, netzFertig, suche, verstehe, vorhersage } from "@/lib/bot/modell"
import { abstand, FUELLWOERTER, inhalt, normalisiere, umlauteFalten } from "@/lib/bot/sprache"
import type { Absicht, BotAntwort, BotKontext, BotLink, Erkannt, Gruppe } from "@/lib/bot/typen"
import { ABSICHT_NACH_ID, ABSICHTEN, einstieg } from "@/lib/bot/wissen"
import { fremdesFach, fremdesFachIn, suchAntwort } from "@/lib/bot/wissen/finden"
import { datumLang } from "@/lib/dates"
import { blaetterFuerLehrperson, blattStand } from "@/lib/tutor-anmeldung"

export type { BotAktion, BotAntwort, BotKontext, BotLink, BotPerson, BotStand, Gruppe, Stimmung } from "@/lib/bot/typen"
export { lerne, netzFertig }

/** Vorschlag unter einer Antwort. Gehört er zu einem Thema, steht dessen Kennung dabei: Dann muss der Bot nicht raten. */
export type Vorschlag = { text: string; thema?: string }

/** Eine fertige Antwort, so wie die Oberfläche sie zeigt */
export type Antwort = Omit<BotAntwort, "vorschlaege"> & {
  vorschlaege: Vorschlag[]
  /** Antwort auf eine echte Frage zur Seite: Dazu kann man sagen, ob sie geholfen hat (nicht bei Geplauder oder „weiß ich nicht“) */
  bewertbar?: boolean
}

/** Gedächtnis eines Gesprächs (nur im Arbeitsspeicher, nie gespeichert) */
export type Verlauf = {
  /** Das zuletzt beantwortete Thema */
  letztesThema?: string
  /** Was zuletzt in einer Frage stand (Fach, Tag …): gilt für kurze Nachfragen weiter („und am Montag?“) */
  erkannt: Erkannt
  /** Themen, die der Bot zuletzt angeboten hat: „das zweite“ und „nein“ beziehen sich darauf */
  angebot: string[]
  /** Der Bot hat gefragt, was gemeint war: Dann nimmt „ja“ das erste Angebot */
  gefragt: boolean
  fehlversuche: number
  /** Die zuletzt frei getippte Frage, zu der der Bot ein Thema gesucht hat (für „das hat nicht geholfen“) */
  letzteFrage?: string
}

export const neuerVerlauf = (): Verlauf => ({ erkannt: {}, angebot: [], gefragt: false, fehlversuche: 0 })

const SICHER = 0.42
const KNAPP = 0.24

/** Themen der Schülerinnen und Schüler, die für eine andere Rolle ein eigenes Gegenstück haben */
const JE_ROLLE: Partial<Record<BotKontext["ansicht"], Record<string, string>>> = {
  lehrperson: { blatt_was: "lehrer_aufgabe", abgelehnt: "lehrer_ablehnen", unterschrift_app: "lehrer_unterschreiben", lehrperson_unterschrift: "lehrer_ablehnen", hochladen: "lehrer_unterschreiben", blatt_wo: "lehrer_unterschreiben" },
  schuladmin: { konto_pausiert: "nutzer_verwalten" },
  plattform: { konto_pausiert: "plattform_rollen" },
}

/** Themen, die aus der Übersicht antworten (wer hilft wann, in welchem Fach, in welcher Sprache) */
const SUCH_THEMEN = new Set(["tutor_finden", "tutor_fach", "zeit_tag", "sprachen", "faecher_liste", "tutor_person", "wer_ist_tutor"])

// ---------------------------------------------------------------------------
// Notfall
// ---------------------------------------------------------------------------

/** Wendungen, bei denen die Notfall-Antwort kommt (lieber einmal zu oft) */
const NOTFALL = [
  // Sich selbst etwas antun
  /\b(suizid|selbstmord|selbst mord|mich umbring|bring mich um|bringe mich um|mich um ?zu ?bringen|mir (et)?was antu|tu mir (et)?was an|ritz(e|en)? mich|mich (zu )?ritz|nicht mehr leben|will sterben|sterben will|mochte sterben|sterben mochte|lebensmud|keinen sinn mehr|kein(e|en)? (bock|lust) mehr zu leben|will nicht mehr (da ?)?sein|lieber tot|will tot sein|mein leben beenden|mich selbst verletz|selbstverletz|selbst verletz|tabletten genommen|uberdosis)/,
  // Gewalt und Übergriffe
  /\b(missbrauch|vergewaltig|schlagt mich|schlagen mich|w[eu]rde (?:[a-z]+ ){0,3}geschlagen|werde verprugelt|verprugelt mich|gewalt zu ?hause|angst nach ?hause|bedroht mich|werde bedroht|erpress|begrapsch|nacktfoto|nacktbild)/,
  /\bnotfall\b/,
]

function notfall(k: BotKontext): BotAntwort {
  if (siezt(k)) {
    return {
      ernst: true,
      stimmung: "ernst",
      text: [
        "Das klingt ernst. Ich bin nur ein Bot für diese Seite, aber es gibt Menschen, die sofort helfen:",
        "**Rat auf Draht: 147** für Kinder und Jugendliche (Telefon oder Chat, kostenlos, anonym, rund um die Uhr). **Telefonseelsorge: 142** für Erwachsene. In akuter Gefahr: **Rettung 144** oder **Polizei 133**.",
        "An der Schule sind das Beratungsteam (Jugendcoaching, Bildungsberatung), die Schulärztin und die Direktion die richtigen Stellen.",
      ],
      links: [
        { href: "tel:147", text: "147 anrufen (Rat auf Draht)" },
        { href: "tel:142", text: "142 anrufen (Telefonseelsorge)" },
        { href: "https://www.rataufdraht.at/", text: "Rat auf Draht" },
        { href: "https://www.chs-villach.at/service/beratung/", text: "Beratung an der CHS" },
      ],
    }
  }
  return {
    ernst: true,
    stimmung: "ernst",
    text: [
      "Es tut mir leid, dass es dir gerade so geht. Du bist damit nicht allein, und du musst das nicht allein aushalten.",
      "**Rat auf Draht: 147** (Telefon oder Chat auf rataufdraht.at), kostenlos, anonym und rund um die Uhr für Kinder und Jugendliche in Österreich. In akuter Gefahr: **Notruf 144** (Rettung) oder **133** (Polizei).",
      "Sprich bitte auch mit einer Person in der Schule, der du vertraust: Klassenvorstand, Schulärztin oder das Beratungsteam der CHS (Jugendcoaching, Bildungsberatung).",
      binKontakt(k) ? "" : `Bei Problemen auf dieser Seite hilft dir auch ${kontaktName(k)}.`,
    ].filter(Boolean),
    links: [
      { href: "tel:147", text: "147 anrufen (Rat auf Draht)" },
      { href: "https://www.rataufdraht.at/", text: "Chat bei Rat auf Draht" },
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

const ZAHL = "(\\d+(?:[.,]\\d+)?)"
const PROZENT = new RegExp(`${ZAHL}\\s*(?:%|prozent)\\s*von\\s*${ZAHL}`)
const WURZEL = new RegExp(`wurzel\\s*(?:aus|von)?\\s*${ZAHL}`)
const alsZahl = (t: string) => Number(t.replace(",", "."))

/** Eine Unbekannte neben einer Zahl oder einem Rechenzeichen: „3x“, „x = 4“, „2 * y“ */
const GLEICHUNG = /\d\s*[xyz]\b|\b[xyz]\s*[=+*/^]|[=+*/^]\s*[xyz]\b|\b[xyz]\s*(hoch|quadrat)\b/

/** „12*7“, „was ist (3+4)*2“, „5 hoch 2“, „20 % von 80“, „wurzel aus 81“ */
function rechnung(gefaltet: string): number | null {
  const prozent = gefaltet.match(PROZENT)
  if (prozent) return (alsZahl(prozent[1]) / 100) * alsZahl(prozent[2])
  const wurzel = gefaltet.match(WURZEL)
  if (wurzel) return Math.sqrt(alsZahl(wurzel[1]))
  const ausdruck = gefaltet
    .replace(/^(und |hey |bitte )?(was ist|was gibt|was macht|wie viel ist|wieviel ist|wie viel sind|wieviel sind|wie viel macht|rechne|berechne|was ergibt)\s*/, "")
    .replace(/\bhoch\b/g, "^")
    .replace(/\bmal\b/g, "*")
    .replace(/\bplus\b/g, "+")
    .replace(/\bminus\b/g, "-")
    .replace(/\b(geteilt durch|dividiert durch|durch)\b/g, "/")
    .replace(/[=?]/g, "")
  return rechne(ausdruck)
}

// ---------------------------------------------------------------------------
// Punkte je Thema
// ---------------------------------------------------------------------------

type Treffer = { a: Absicht; punkte: number; netz: number; text: number; stich: number }

function stichwortTreffer(a: Absicht, woerter: string[]) {
  if (!a.stichwoerter?.length) return 0
  let n = 0
  for (const s of a.stichwoerter) {
    const ziel = s.split(" ")
    if (ziel.every((z) => woerter.some((w) => w === z || (z.length >= 3 && w.startsWith(z)) || (w.length >= 4 && z.startsWith(w))))) n++
  }
  return Math.min(1, n * 0.5)
}

/** Darf diese Rolle das Thema überhaupt beantwortet bekommen? */
const erlaubt = (a: Absicht, k: BotKontext) => !a.nurFuer || a.nurFuer.includes(k.ansicht)

function bewerte(korrigiert: string, k: BotKontext, verlauf: Verlauf): Treffer[] {
  const woerter = korrigiert.split(" ").filter((w) => w && !FUELLWOERTER.has(w))
  const netz = netzFertig()
  const p = netz ? vorhersage(netz, merkmale(netz, korrigiert)) : null
  const text = suche(korrigiert)
  const textMax = Math.max(0, ...text.values())
  // Volltext auf 0 … 1, aber gedämpft, wenn selbst der beste Treffer schwach ist
  const textNorm = (id: string) => (textMax > 0 ? ((text.get(id) ?? 0) / textMax) * Math.min(1, textMax / 4.5) : 0)
  // Kennt der Bot kaum ein Wort der Frage, wäre jede Antwort geraten
  const { bekannt, gesamt } = abdeckung(korrigiert)
  const fremd = gesamt >= 1 && bekannt === 0 ? 0.25 : gesamt >= 1 && bekannt / gesamt < 0.5 ? 0.5 + 0.5 * (bekannt / gesamt) : 1
  // Steht die Frage wörtlich bei einem Thema, ist es gemeint. Bei mehreren zählt, welches zur Rolle passt
  const gleich = genauGleich(korrigiert)
    .map((id) => ABSICHT_NACH_ID.get(id)!)
    .filter((a) => erlaubt(a, k))
  const wortgleich = gleich.length === 1 ? gleich[0] : gleich.filter((a) => fuerMich(a, k)).length === 1 ? gleich.find((a) => fuerMich(a, k)) : undefined
  const kurz = woerter.length <= 3
  const letzteGruppe = verlauf.letztesThema ? ABSICHT_NACH_ID.get(verlauf.letztesThema)?.gruppe : undefined
  return ABSICHTEN.map((a, i) => {
    const n = p ? p[i] : 0
    const t = textNorm(a.id)
    const s = stichwortTreffer(a, woerter)
    // Die Volltextsuche zählt nur ganz, wenn auch das Netz das Thema für möglich hält: Ein einzelnes gleiches Wort
    // („kein“) soll nicht allein eine Antwort auslösen
    let punkte = (p ? 0.58 * n + 0.32 * t * (0.45 + 0.55 * Math.min(1, n / 0.12)) + 0.1 * s : 0.8 * t + 0.2 * s) * fremd
    if (a.fuer) punkte += fuerMich(a, k) ? 0.05 : -0.12
    if (!erlaubt(a, k)) punkte *= 0.85
    // Kurze Nachfrage („und wie lange?“): Themen aus demselben Bereich wie vorhin liegen etwas näher
    if (kurz && letzteGruppe && letzteGruppe === a.gruppe && !a.plaudern) punkte += 0.03
    if (a === wortgleich) punkte = Math.max(punkte, 0.9)
    return { a, punkte, netz: n, text: t, stich: s }
  }).sort((x, y) => y.punkte - x.punkte)
}

// ---------------------------------------------------------------------------
// Antwort an die Person anpassen
// ---------------------------------------------------------------------------

/** Seiten, die jede Rolle öffnen kann, auch wenn sie nicht im Menü stehen (Konto-Menü, Fußzeile) */
const IMMER_DA = new Set(["/hilfe", "/profil", "/datenschutz", "/cookies", "/impressum", "/lizenzen", "/app-installieren", "/willkommen"])

/** Gibt es diese Seite für die Person? Links nach außen und Telefonnummern gelten immer. */
function seiteDa(href: string, k: BotKontext) {
  if (/^(https?|tel):/.test(href)) return true
  const pfad = href.split(/[?#]/)[0]
  return IMMER_DA.has(pfad) || !k.seiten || k.seiten.has(pfad)
}

/** Kann der Bot dieses Thema dieser Person von sich aus vorschlagen? */
const vorschlagbar = (a: Absicht, k: BotKontext) => !a.plaudern && !a.versteckt && erlaubt(a, k) && fuerMich(a, k)

const frageVon = (a: Absicht, k: BotKontext) => anrede(a.frage, siezt(k))

/** Vorschläge auflösen: „#id“ wird zur Musterfrage des Themas (nur wenn es zur Rolle passt), freier Text bleibt */
function alsVorschlaege(liste: string[], k: BotKontext, ohne?: string): Vorschlag[] {
  const aus: Vorschlag[] = []
  for (const v of liste) {
    if (v.startsWith("#")) {
      const a = ABSICHT_NACH_ID.get(v.slice(1))
      if (!a || a.id === ohne || !vorschlagbar(a, k)) continue
      aus.push({ text: frageVon(a, k), thema: a.id })
    } else aus.push({ text: anrede(v, siezt(k)) })
  }
  return aus.filter((v, i) => aus.findIndex((x) => x.text === v.text) === i)
}

/** Eine Antwort aus dem Wissen fertig machen: Anrede, Links, Vorschläge */
function fertig(antwort: BotAntwort, k: BotKontext, mehr: { thema?: string; sicherheit?: number; auch?: string[]; geraten?: string } = {}): Antwort {
  const sie = siezt(k)
  const t = (text: string) => anrede(text, sie)
  const links: BotLink[] = []
  for (const l of antwort.links ?? []) if (seiteDa(l.href, k) && !links.some((x) => x.href === l.href)) links.push({ href: l.href, text: t(l.text) })
  const vorschlaege = alsVorschlaege([...(antwort.vorschlaege ?? []), ...(mehr.auch ?? [])], k, mehr.thema).slice(0, 3)
  const absicht = ABSICHT_NACH_ID.get(mehr.thema ?? antwort.thema ?? "")
  return {
    ...antwort,
    text: antwort.text.filter(Boolean).map(t),
    schritte: antwort.schritte?.map(t),
    punkte: antwort.punkte?.map(t),
    danach: antwort.danach?.filter(Boolean).map(t),
    links,
    aktionen: antwort.aktionen?.map((a) => ({ ...a, text: t(a.text) })),
    teams: antwort.teams ? { ...antwort.teams, text: t(antwort.teams.text) } : undefined,
    vorschlaege,
    thema: mehr.thema ?? antwort.thema,
    sicherheit: mehr.sicherheit ?? antwort.sicherheit,
    geraten: mehr.geraten,
    bewertbar: !!absicht && !absicht.plaudern,
  }
}

/** Nach einer Antwort merken, was angeboten wurde */
function merke(verlauf: Verlauf, antwort: Antwort, gefragt = false) {
  verlauf.angebot = antwort.vorschlaege.flatMap((v) => (v.thema ? [v.thema] : []))
  verlauf.gefragt = gefragt
  return antwort
}

// ---------------------------------------------------------------------------
// Antworten
// ---------------------------------------------------------------------------

/** Wenn der Bot nichts Passendes findet: ehrlich, mit Vorschlägen und dem Weg zu einem Menschen */
function weissNicht(k: BotKontext, verlauf: Verlauf, nahe: Treffer[]): Antwort {
  const nochmal = verlauf.fehlversuche >= 1
  const aehnlich = nahe
    .filter((t) => t.punkte > 0.07 && vorschlagbar(t.a, k))
    .slice(0, 3)
    .map((t) => `#${t.a.id}`)
  verlauf.fehlversuche++
  const antwort: BotAntwort = nochmal
    ? {
        stimmung: "ratlos",
        text: [
          binKontakt(k)
            ? "Da komme ich leider nicht weiter. Versuch es mit einem einzelnen Stichwort, oder schau unter **Themen**, ob deine Frage dabei ist."
            : `Da komme ich leider nicht weiter. Am schnellsten hilft jetzt ein Mensch: **${kontaktName(k)}** in Teams. Oder {schau|schauen Sie} unter **Themen**, ob {deine|Ihre} Frage dabei ist.`,
        ],
        teams: teamsKontakt(k, "Hallo, der Hilfe-Bot wusste nicht weiter. Meine Frage: "),
        vorschlaege: aehnlich,
      }
    : {
        stimmung: "ratlos",
        text: [
          "Das habe ich leider nicht verstanden. Ich kenne mich mit dieser Nachhilfe-Seite aus: Nachhilfe finden, Tutor werden, Blatt und Unterschrift, Profil und Daten.",
          aehnlich.length ? "{Meintest du|Meinten Sie} vielleicht eine dieser Fragen?" : "{Versuch|Versuchen Sie} es bitte mit anderen Worten oder mit einem einzelnen Stichwort, zum Beispiel „Unterschrift“.",
        ],
        vorschlaege: aehnlich.length ? aehnlich : einstieg(k),
      }
  return merke(verlauf, fertig(antwort, k, { thema: "unbekannt", sicherheit: nahe[0]?.punkte ?? 0 }), aehnlich.length > 0)
}

/** Themen, die nur der Plattform-Admin einstellen kann, für alle anderen */
function nurPlattform(k: BotKontext): BotAntwort {
  return {
    text: [`Das kann nur der Plattform-Admin einstellen: ${kontaktName(k)}. {Möchtest du|Möchten Sie} etwas geändert haben, {schreib|schreiben Sie} ihm in Teams.`],
    teams: teamsKontakt(k, "Hallo, könntest du auf der Nachhilfe-Seite bitte Folgendes einstellen: "),
  }
}

/** Die Antwort eines Themas holen. Geht dabei etwas schief, bleibt der Chat trotzdem benutzbar. */
function ausWissen(a: Absicht, k: BotKontext, e: Erkannt): BotAntwort {
  if (!erlaubt(a, k)) return nurPlattform(k)
  try {
    return a.antwort(k, e)
  } catch {
    return { stimmung: "ratlos", text: ["Da ist bei mir gerade etwas schiefgegangen, tut mir leid. {Versuch|Versuchen Sie} es bitte noch einmal oder mit anderen Worten."], teams: teamsKontakt(k) }
  }
}

/**
 * Antwort zu einem Thema, dessen Kennung schon feststeht: wenn jemand einen Vorschlag antippt oder ein Thema aus der
 * Liste wählt. Der Bot muss dann nichts erraten.
 */
export function antworteThema(id: string, k: BotKontext, verlauf: Verlauf, e: Erkannt = {}): Antwort {
  const a = ABSICHT_NACH_ID.get(id)
  if (!a) return weissNicht(k, verlauf, [])
  verlauf.fehlversuche = 0
  verlauf.letzteFrage = undefined
  if (!a.plaudern) {
    verlauf.letztesThema = a.id
    verlauf.erkannt = e
  }
  return merke(verlauf, fertig(ausWissen(a, k, e), k, { thema: a.id, sicherheit: 1 }))
}

const JA = /^(ja|ja bitte|ja genau|ja gern|ja gerne|ja das|ja das meine ich|genau|genau das|richtig|stimmt|jep|jup|yes|das meine ich|das erste|bitte)$/
const NEIN = /^(nein|ne|nee|no|nicht wirklich|nein das meine ich nicht|das meine ich nicht|das meinte ich nicht|falsch|nichts davon|keins davon|keines davon|was anderes|etwas anderes)$/
const WEITER = /^(und dann|was dann|und danach|was danach|wie weiter|und weiter|weiter|und jetzt|was jetzt|und nun|wie geht es weiter|was kommt dann|was kommt danach)$/
const WAHL: [RegExp, number][] = [
  [/^(1|das erste|die erste|erstes|erste|nummer 1|das obere|die obere)$/, 0],
  [/^(2|das zweite|die zweite|zweites|zweite|nummer 2|das mittlere)$/, 1],
  [/^(3|das dritte|die dritte|drittes|dritte|nummer 3|das letzte|die letzte|das untere)$/, 2],
]
const ANFANG_NACHFRAGE = /^(und|oder|aber|auch|sonst|und sonst)\b/

/**
 * Antwort auf eine Frage. `verlauf` wird dabei fortgeschrieben (letztes Thema, Angebote, Fehlversuche).
 * Ist das Netz noch nicht fertig gelernt, antwortet der Bot schon mit der Volltextsuche.
 */
/** Wörter, an denen der Bot einen Notfall erkennt. Mit Tippfehler zählen sie genauso. */
const NOTFALL_WOERTER = "suizid selbstmord umbringen umbringe antun antue ritzen ritze nicht mehr leben sterben lebensmude sinn beenden verletzen verletze tabletten uberdosis missbrauch missbraucht vergewaltigt vergewaltigung geschlagen schlagen schlagt verprugelt gewalt bedroht erpresst erpressung begrapscht nacktfoto nacktfotos nacktbild notfall nimma nimmer mich selbst will mochte keinen lieber".split(" ")
const RECHEN_WOERTER = ["prozent", "wurzel", "geteilt", "minus", "quadrat"]

/**
 * Unbekannte Wörter auf das nächste Wort einer kurzen Liste setzen („selbstmodr“ → „selbstmord“, „porzent“ → „prozent“).
 * Richtige Wörter bleiben, wie sie sind: Aus „lesen“ wird nicht „leben“.
 */
function mitWoertern(gefaltet: string, liste: string[]) {
  return gefaltet.replace(/[a-z]{4,}/g, (w) => {
    if (liste.includes(w) || kenntWort(w, true)) return w
    const grenze = w.length >= 8 ? 2 : 1
    return liste.find((z) => z[0] === w[0] && Math.abs(z.length - w.length) <= grenze && abstand(w, z, grenze) <= grenze) ?? w
  })
}

export function antworte(roh: string, k: BotKontext, verlauf: Verlauf): Antwort {
  const frage = roh.trim()
  if (!frage) return fertig({ text: ["{Schreib|Schreiben Sie} einfach {deine|Ihre} Frage, zum Beispiel „Wie funktioniert die Nachhilfe?“."] }, k)

  const gefaltet = umlauteFalten(frage.toLowerCase())
  const normal = normalisiere(frage)
  // Bei einem Notfall zählt, lieber einmal zu oft zu helfen: Auch mit Tippfehler („selbstmodr“, „ncht mehr leben“)
  const notLesart = mitWoertern(gefaltet, NOTFALL_WOERTER)
  const notNormal = notLesart === gefaltet ? normal : normalisiere(notLesart)
  if (NOTFALL.some((m) => m.test(gefaltet) || m.test(normal) || m.test(notLesart) || m.test(notNormal))) {
    verlauf.letztesThema = "notfall"
    verlauf.fehlversuche = 0
    return merke(verlauf, fertig(notfall(k), k, { thema: "notfall", sicherheit: 1 }))
  }

  const ergebnis = rechnung(mitWoertern(gefaltet, RECHEN_WOERTER))
  if (ergebnis !== null && Number.isFinite(ergebnis)) {
    const schoen = Number.isInteger(ergebnis) ? String(ergebnis) : ergebnis.toLocaleString("de-AT", { maximumFractionDigits: 6 })
    const mathe = k.d.einstellungen.faecher.includes("Mathematik")
    return merke(verlauf, fertig({ stimmung: "zwinker", text: [`Das ergibt **${schoen}**. 🧮`, "Für Mathe mit Erklärung sind die Tutorinnen und Tutoren da."], links: tutorenLink(k, mathe ? "Mathematik" : undefined) }, k, { thema: "rechnen", sicherheit: 1 }))
  }
  // Eine Gleichung („löse 3x + 5 = 20“) ist eine Fachfrage: Die löst eine Tutorin oder ein Tutor, nicht der Bot
  if (GLEICHUNG.test(gefaltet) && /\d/.test(gefaltet)) return antworteThema("fachfrage", k, verlauf, { fach: k.d.einstellungen.faecher.includes("Mathematik") ? "Mathematik" : undefined })
  if (/\b(welcher tag|welches datum|datum heute|heutige datum|der wievielte|den wievielten|welcher wochentag)\b/.test(gefaltet)) {
    return merke(verlauf, fertig({ text: [`Heute ist ${datumLang(k.d.heute)}.`], vorschlaege: ["#ferien"] }, k, { thema: "datum", sicherheit: 1 }))
  }
  if (/\b(wie spat|wieviel uhr|wie viel uhr|uhrzeit)\b/.test(gefaltet)) {
    return merke(verlauf, fertig({ text: [`Es ist ${new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })} Uhr.`] }, k, { thema: "uhrzeit", sicherheit: 1 }))
  }

  // Nachfragen zu dem, was der Bot gerade angeboten hat
  if (verlauf.angebot.length) {
    const wahl = WAHL.find(([m]) => m.test(normal))?.[1]
    const nr = wahl ?? ((verlauf.gefragt && JA.test(normal)) || WEITER.test(normal) ? 0 : undefined)
    if (nr !== undefined && verlauf.angebot[nr]) return antworteThema(verlauf.angebot[nr], k, verlauf, verlauf.erkannt)
    if (NEIN.test(normal)) {
      const rest = verlauf.angebot.map((id) => `#${id}`)
      verlauf.fehlversuche++
      const antwort = fertig(
        {
          stimmung: "ratlos",
          text: ["Dann habe ich {dich|Sie} falsch verstanden, tut mir leid. {Meintest du|Meinten Sie} eine dieser Fragen? Sonst {schreib|schreiben Sie} es bitte noch einmal mit anderen Worten."],
          vorschlaege: rest,
          teams: verlauf.fehlversuche >= 2 ? teamsKontakt(k, "Hallo, der Hilfe-Bot konnte mir nicht helfen. Meine Frage: ") : undefined,
        },
        k,
        { thema: "unbekannt", sicherheit: 0 }
      )
      // Dieselben Themen nicht im Kreis anbieten
      verlauf.angebot = []
      verlauf.gefragt = antwort.vorschlaege.length > 0
      if (verlauf.gefragt) verlauf.angebot = antwort.vorschlaege.flatMap((v) => (v.thema ? [v.thema] : []))
      return antwort
    }
  }

  lerneWoerter(eigeneWoerter(k))
  const { korrigiert } = verstehe(frage)
  const e = erkenne(korrigiert, k)
  const woerter = inhalt(korrigiert)
  const hatSuche = !!(e.fach || e.tag || e.sprache || e.ort)

  // „und am Dienstag?“, „mathe?“ nach einer Suche: mit dem Fach, dem Tag … von vorhin weitersuchen
  if (hatSuche && verlauf.letztesThema && SUCH_THEMEN.has(verlauf.letztesThema) && verlauf.letztesThema !== "tutor_person") {
    const nurAngaben = woerter.length <= (ANFANG_NACHFRAGE.test(normal) ? 2 : 1) + [e.fach, e.tag, e.sprache, e.ort].filter(Boolean).length - 1
    if (nurAngaben) {
      const zusammen: Erkannt = { ...verlauf.erkannt, ...e, tutor: undefined }
      verlauf.erkannt = zusammen
      verlauf.fehlversuche = 0
      verlauf.letztesThema = "tutor_fach"
      return merke(verlauf, fertig(suchAntwort(k, zusammen), k, { thema: "tutor_fach", sicherheit: 1 }))
    }
  }

  const treffer = bewerte(korrigiert, k, verlauf)
  verlauf.letzteFrage = frage
  let erstes = treffer[0]
  const fest = (id: string): Treffer => ({ a: ABSICHT_NACH_ID.get(id)!, punkte: SICHER + 0.1, netz: 0, text: 0, stich: 0 })
  const schwach = erstes.punkte < SICHER + 0.12
  let gelenkt = false

  // Der Name der Kontaktperson („wer ist bastian“), außer es geht um ihre Nachhilfe
  if (e.kontakt && schwach && !(e.tutor && /zeit|fach|nachhilfe|hilf|helf|wann|unterricht|lern/.test(korrigiert))) {
    erstes = fest("kontakt_person")
    gelenkt = true
  }
  // Ein Vorname aus der Übersicht („wann hat anna zeit“): die Karte dieser Person
  else if (e.tutor && (schwach || SUCH_THEMEN.has(erstes.a.id))) {
    erstes = fest("tutor_person")
    gelenkt = true
  }
  // „sie“, „er“ nach einer Person: dieselbe Person ist gemeint
  else if (erstes.a.id === "tutor_person" && verlauf.erkannt.tutor) e.tutor = verlauf.erkannt.tutor
  // Ein Schulfach, das es hier nicht als Nachhilfe-Fach gibt („Geschichte“)
  else if (!e.fach && fremdesFachIn(korrigiert, k) && (SUCH_THEMEN.has(erstes.a.id) || woerter.length <= 2 || (schwach && /nachhilfe|tutor|hilf|helf|lern|erklar/.test(korrigiert)))) {
    verlauf.fehlversuche = 0
    return merke(verlauf, fertig(fremdesFach(k, fremdesFachIn(korrigiert, k)!), k, { thema: "tutor_fach", sicherheit: erstes.punkte }))
  }
  // Nur ein Fach, ein Tag oder eine Sprache („mathe?“, „englisch nachhilfe“, „montag“): fast immer die Suche nach Tutoren
  else if (hatSuche && woerter.length - [e.fach, e.tag, e.sprache, e.ort].filter(Boolean).length <= 1 && schwach && !SUCH_THEMEN.has(erstes.a.id)) {
    erstes = fest("tutor_fach")
    gelenkt = true
  }

  // „bei wem kann ich english lernen“: Gemeint ist das Fach, nicht die Sprache der App
  if (erstes.a.id === "sprache_app" && e.fach && /nachhilfe|tutor|hilf|helf|lern|erklar|\bube/.test(korrigiert)) {
    erstes = fest("tutor_fach")
    gelenkt = true
  }

  if (erstes.punkte < KNAPP) return weissNicht(k, verlauf, treffer)

  // Dieselbe Frage meint je nach Rolle etwas anderes („abgelehnt“ bei Lehrpersonen: Sie haben abgelehnt, nicht die Schülervertretung)
  const stattdessen = ABSICHT_NACH_ID.get(JE_ROLLE[k.ansicht]?.[erstes.a.id] ?? "")
  const a = stattdessen ?? erstes.a
  verlauf.fehlversuche = 0
  if (!a.plaudern) {
    verlauf.letztesThema = a.id
    verlauf.erkannt = e
  }
  const zweites = treffer.find((t) => t.a.id !== a.id)
  const sicher = gelenkt || (erstes.punkte >= SICHER && erstes.punkte - (zweites?.punkte ?? 0) > 0.06)
  // Unsicher: andere Möglichkeiten anbieten und dazusagen, was der Bot verstanden hat
  const auch = sicher
    ? []
    : treffer
        .filter((t) => t.a.id !== a.id && t.punkte > KNAPP * 0.7 && vorschlagbar(t.a, k))
        .slice(0, 2)
        .map((t) => `#${t.a.id}`)
  const antwort = ausWissen(a, k, e)
  const geraten = !sicher && !a.plaudern && !a.versteckt ? frageVon(a, k) : undefined
  // Bei einer geratenen Antwort stehen die anderen Möglichkeiten vorn
  const fertige = fertig(sicher ? antwort : { ...antwort, vorschlaege: [...auch, ...(antwort.vorschlaege ?? [])] }, k, { thema: a.id, sicherheit: erstes.punkte, geraten })
  return merke(verlauf, fertige)
}

// ---------------------------------------------------------------------------
// Für die Oberfläche: Begrüßung, Themen zum Stöbern, Vorschläge beim Tippen
// ---------------------------------------------------------------------------

/**
 * Alles einmal anfassen, was beim ersten Gebrauch erst aufgebaut wird (Wortschatz, Volltextsuche, wörtliche Treffer):
 * Die Oberfläche ruft das auf, sobald der Browser Zeit hat. So stockt das Tippen beim ersten Buchstaben nicht.
 */
export function waermeAuf() {
  const { korrigiert } = verstehe("wie funktioniert die nachhilfe")
  suche(korrigiert, true)
  genauGleich(korrigiert)
  abdeckung(korrigiert)
}

/** Bereich eines Themas (für das Symbol neben einem Vorschlag) */
export const gruppeVon = (thema: string | undefined): Gruppe | undefined => ABSICHT_NACH_ID.get(thema ?? "")?.gruppe

/**
 * „Das hat nicht geholfen“ (Daumen nach unten unter einer Antwort): Der Bot bietet an, was die Frage sonst gemeint haben
 * könnte, und nennt den Weg zu einem Menschen. Nach einem angetippten Vorschlag gibt es keine Frage zum Nachsehen:
 * Dann kommen andere Themen aus demselben Bereich.
 */
export function nichtGeholfen(k: BotKontext, verlauf: Verlauf): Antwort {
  const thema = verlauf.letztesThema
  const andere: string[] = []
  if (verlauf.letzteFrage) {
    lerneWoerter(eigeneWoerter(k))
    for (const t of bewerte(verstehe(verlauf.letzteFrage).korrigiert, k, neuerVerlauf())) {
      if (andere.length >= 3 || t.punkte <= 0.07) break
      if (t.a.id !== thema && vorschlagbar(t.a, k)) andere.push(`#${t.a.id}`)
    }
  }
  const bereich = ABSICHT_NACH_ID.get(thema ?? "")?.gruppe
  for (const a of ABSICHTEN) {
    if (andere.length >= 3) break
    if (a.gruppe === bereich && a.id !== thema && vorschlagbar(a, k) && !andere.includes(`#${a.id}`)) andere.push(`#${a.id}`)
  }
  verlauf.fehlversuche++
  const antwort = fertig(
    {
      stimmung: "ratlos",
      text: [
        andere.length ? "Schade, das tut mir leid. Passt eine dieser Fragen besser? Sonst {schreib|schreiben Sie} es bitte noch einmal mit anderen Worten." : "Schade, das tut mir leid. {Schreib|Schreiben Sie} es bitte noch einmal mit anderen Worten.",
        binKontakt(k) ? "" : `Oder {frag|fragen Sie} einen Menschen: **${kontaktName(k)}** hilft in Teams weiter.`,
      ],
      vorschlaege: andere,
      teams: teamsKontakt(k, "Hallo, der Hilfe-Bot konnte mir nicht helfen. Meine Frage: "),
    },
    k,
    { thema: "unbekannt", sicherheit: 0 }
  )
  return merke(verlauf, antwort, antwort.vorschlaege.length > 0)
}

/** Erste Nachricht des Bots: persönlich, und mit dem, was für die Person gerade ansteht */
export function begruessung(k: BotKontext): Antwort {
  const ich = personVon(k.d, k.ich)
  const text = [siezt(k) ? "Grüß Gott! Ich bin der Hilfe-Bot der Nachhilfe-Seite. Schreiben Sie einfach, was Sie wissen möchten." : `Hallo${ich ? ` ${ich.vorname}` : ""}! Ich bin der Hilfe-Bot der Nachhilfe-Seite. Frag mich einfach, gern so, wie du redest.`]
  const zuerst: string[] = []
  if (k.ansicht === "lehrperson") {
    const offen = blaetterFuerLehrperson(k.d, k.ich).filter((x) => blattStand(x.blatt) === "offen" && x.bewerbung.status !== "freigegeben").length
    if (offen) {
      text.push(offen === 1 ? "Übrigens: Gerade wartet **ein Blatt** auf Ihre Unterschrift." : `Übrigens: Gerade warten **${offen} Blätter** auf Ihre Unterschrift.`)
      zuerst.push("#lehrer_unterschreiben")
    }
  } else if (prueft(k)) {
    const offen = adminOffen(k.d).bewerbungen
    if (offen && (k.ansicht !== "schuladmin" || k.seiten?.has("/admin/bewerbungen") !== false)) {
      text.push(offen === 1 ? "Übrigens: Gerade wartet **eine Anmeldung** auf eine Entscheidung." : `Übrigens: Gerade warten **${offen} Anmeldungen** auf eine Entscheidung.`)
      zuerst.push("#sv_freigeben")
    }
  }
  if (!zuerst.length && k.ansicht !== "lehrperson" && k.ansicht !== "schuladmin") {
    const stand = meinStand(k)
    if (stand && stand.stand.aktuell < stand.stand.schritte.length) {
      text.push("Übrigens: Deine Anmeldung als Tutorin oder Tutor ist noch unterwegs. Ich sage dir gern, was als Nächstes zu tun ist.")
      zuerst.push("#status_anmeldung")
    }
  }
  return fertig({ stimmung: "froh", text, vorschlaege: [...zuerst, ...einstieg(k)] }, k, { thema: "hallo" })
}

const GRUPPEN: Gruppe[] = ["Nachhilfe finden", "Tutor werden", "Als Tutor", "Freigaben", "Lehrpersonen", "Verwaltung", "Plattform", "Die App", "Profil & Daten", "Hilfe", "Anderes"]

/** Bereiche, die zu einer Aufgabe gehören (im Unterschied zu denen, die alle betreffen) */
const AUFGABEN: Gruppe[] = ["Als Tutor", "Freigaben", "Lehrpersonen", "Verwaltung", "Plattform"]

/** Die Bereiche der eigenen Aufgabe: Sie stehen beim Stöbern vorn */
function eigeneBereiche(k: BotKontext): Gruppe[] {
  const rolle: Gruppe[] = k.ansicht === "lehrperson" ? ["Lehrpersonen"] : k.ansicht === "plattform" ? ["Plattform", "Freigaben", "Verwaltung"] : k.ansicht === "schuladmin" ? ["Verwaltung", "Freigaben"] : k.ansicht === "sv" ? ["Freigaben", "Verwaltung"] : []
  return k.istTutor && k.ansicht !== "lehrperson" && k.ansicht !== "schuladmin" ? [...rolle, "Als Tutor"] : rolle
}

/**
 * Alle Themen, die der Bot dieser Person von sich aus zeigen kann, nach Bereichen (zum Stöbern). Aus den Bereichen
 * fremder Aufgaben bleiben für die Person nur einzelne Fragen übrig („Wie bekommen Lehrpersonen ein Konto?“): Die
 * stehen bei „Anderes“ statt unter einer Überschrift, die nicht zu ihr passt.
 */
export function themen(k: BotKontext): { gruppe: Gruppe; fragen: Required<Vorschlag>[] }[] {
  const eigene = eigeneBereiche(k)
  const nach = new Map<Gruppe, Required<Vorschlag>[]>()
  for (const a of ABSICHTEN) {
    if (!vorschlagbar(a, k)) continue
    const fremd = AUFGABEN.includes(a.gruppe) && !eigene.includes(a.gruppe)
    const gruppe: Gruppe = a.gruppe === "Plaudern" ? "Anderes" : fremd ? (a.gruppe === "Als Tutor" ? "Tutor werden" : "Anderes") : a.gruppe
    nach.set(gruppe, [...(nach.get(gruppe) ?? []), { text: frageVon(a, k), thema: a.id }])
  }
  return [...eigene, ...GRUPPEN.filter((g) => !eigene.includes(g))].flatMap((gruppe) => (nach.get(gruppe)?.length ? [{ gruppe, fragen: nach.get(gruppe)! }] : []))
}

/** Passende Fragen, während jemand tippt (das letzte Wort darf noch unfertig sein) */
export function tippe(roh: string, k: BotKontext, anzahl = 4): Vorschlag[] {
  if (roh.trim().length < 3) return []
  lerneWoerter(eigeneWoerter(k))
  // Das letzte Wort ist vielleicht erst halb geschrieben: nicht „korrigieren“
  const woerter = normalisiere(roh).split(" ").filter(Boolean)
  if (!woerter.length) return []
  const letztes = woerter.pop()!
  const korrigiert = [...(woerter.length ? verstehe(woerter.join(" ")).korrigiert.split(" ") : []), letztes].join(" ")
  const text = suche(korrigiert, true)
  const max = Math.max(0, ...text.values())
  if (max < 1.2) return []
  const aus: Vorschlag[] = []
  const e = erkenne(korrigiert, k)
  if (e.fach && k.ansicht !== "schuladmin") aus.push({ text: `Wer hilft in ${e.fach}?` })
  for (const [id, punkte] of [...text].sort((x, y) => y[1] - x[1])) {
    if (aus.length >= anzahl || punkte < max * 0.5) break
    const a = ABSICHT_NACH_ID.get(id)!
    if (vorschlagbar(a, k)) aus.push({ text: frageVon(a, k), thema: a.id })
  }
  return aus
}

/** Zum Prüfen und Feinjustieren: die besten Themen mit allen Punkten (wird in der App nicht angezeigt) */
export function erklaere(roh: string, k: BotKontext) {
  lerneWoerter(eigeneWoerter(k))
  const { normal, korrigiert } = verstehe(roh)
  return { normal, korrigiert, erkannt: erkenne(korrigiert, k), top: bewerte(korrigiert, k, neuerVerlauf()).slice(0, 4).map((t) => ({ id: t.a.id, punkte: +t.punkte.toFixed(3), netz: +t.netz.toFixed(3), text: +t.text.toFixed(3), stich: t.stich })) }
}
