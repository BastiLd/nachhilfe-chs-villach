// Finanzen der Plattform: Rechnungen (Einnahmen aus Lizenzen und Werbung) und Belege (Ausgaben für den Betrieb),
// dazu die Beispiele, vom heutigen Tag aus gerechnet. Alle Beträge, Preise und Werbepartner sind erfunden.
//
// Beträge stehen in Cent: Beim Zusammenzählen von Kommabeträgen (z. B. 4,50 €) gingen sonst Cents verloren.
// Diese Datei liest weder den Speicher noch die Uhr (sie wird auch beim Zeichnen und in scripts/ gebraucht).

import { plusMonate, plusTage, schuljahrVon, schultag, wochentagNr, type ISODatum } from "@/lib/dates"
import type { LizenzStufe, Zeit } from "@/lib/modell"

export type RechnungArt = "lizenz-jaehrlich" | "lizenz-einmalig" | "werbung" | "kosten"

/**
 * „angefragt“: Eine Schule möchte werbefrei werden, die Plattform hat noch nicht umgestellt (noch ohne Nummer).
 * „abgelehnt“: Die Plattform hat eine Anfrage nicht angenommen (bleibt ohne Nummer, die Begründung steht im Vermerk).
 * Überfällig ist kein eigener Status: Das ist eine offene Rechnung nach dem Fälligkeitstag (siehe istUeberfaellig).
 */
export type RechnungStatus = "angefragt" | "offen" | "bezahlt" | "storniert" | "abgelehnt"

export type Kostenart = "hosting" | "backup" | "email" | "domain"

export type RechnungPosten = {
  text: string
  menge: number
  /** Einzelpreis in Cent */
  cent: number
  /** Bei Werbeplätzen: an welcher Schule die Anzeige läuft */
  schuleId?: string
}

/** Eine Rechnung (Einnahme) oder ein Beleg (Ausgabe) */
export type Rechnung = {
  id: string
  /** „R-2026-0012“ für Rechnungen, „B-2026-0003“ für Belege; leer, solange es nur eine Anfrage ist */
  nummer: string
  art: RechnungArt
  /** Wer zahlt: eine Schule (Lizenz) oder ein Werbepartner (Werbung). Bei Ausgaben steht hier nichts. */
  schuleId?: string
  partnerId?: string
  kostenart?: Kostenart
  /** Rechnungsdatum */
  datum: ISODatum
  faelligAm: ISODatum
  status: RechnungStatus
  bezahltAm?: ISODatum
  /** Wofür: Schuljahr „2026/27“ oder Monat „2026-11“; bei der einmaligen Lizenz leer */
  zeitraum?: string
  posten: RechnungPosten[]
  /** Vorgemerkte Zahlungserinnerungen. Im Prototyp wird nichts verschickt. */
  erinnerungen?: Zeit[]
  /** Bei einer Anfrage: wer aus der Verwaltung gefragt hat */
  angefragtVon?: string
  /** Kurzer Vermerk, z. B. warum storniert */
  vermerk?: string
}

// ---------------------------------------------------------------------------
// Preise und Regeln (Vorschläge für den Prototyp)
// ---------------------------------------------------------------------------

/** Werbefreie Lizenzen in Cent, wie bei „Werbung & Lizenzen“ */
export const LIZENZ_CENT = { jaehrlich: 7500, einmalig: 30000 } as const

/** Fester Betrag je Werbepartner, Schule und Monat. Fest, weil nichts gezählt wird (ohne Tracking). */
export const WERBEPLATZ_CENT = 2000

/** So viele Partner wechseln sich auf einer Anzeigenfläche ab: Jeder ist mindestens jeden dritten Tag dran */
export const PARTNER_JE_FLAECHE = 3

export const ZAHLUNGSZIEL_TAGE = 30

/** Laufende Kosten für den Betrieb (Cent). Die Domain wird einmal im Jahr bezahlt, im September. */
export const KOSTEN: Record<Kostenart, { name: string; text: string; cent: number; jaehrlich?: boolean }> = {
  hosting: { name: "Hosting", text: "Server in der EU", cent: 2400 },
  backup: { name: "Backups", text: "täglich, verschlüsselt, in der EU", cent: 600 },
  email: { name: "E-Mail-Versand", text: "für Benachrichtigungen, im Prototyp ohne Versand", cent: 900 },
  domain: { name: "Domain", text: "eigene Adresse, einmal im Jahr", cent: 1800, jaehrlich: true },
}

export const KOSTENARTEN: Kostenart[] = ["hosting", "email", "backup", "domain"]

/**
 * Wer in der Anzeigen-Rotation welcher Schule steht (Kennungen aus `werbepartner` in data-design.ts).
 * Die CHS Villach zeigt, was zu ihren Werbe-Bereichen passt (Einstellungen der Schule): Hier stehen die
 * Partner zu den Standard-Bereichen Schulbedarf, Bücher sowie Sport & Freizeit.
 */
export const WERBEBUCHUNGEN_BEISPIEL: Record<string, string[]> = {
  "chs-villach": ["w1", "w2", "w3"],
  "htl-drauufer": ["w2", "w4", "w5"],
}

/** Juli und August ruht die Werbung: In den Sommerferien schaut niemand auf die Startseite */
export function werbeMonat(monat: ISODatum) {
  const m = monat.slice(5, 7)
  return m !== "07" && m !== "08"
}

// ---------------------------------------------------------------------------
// Rechnen (rein, ohne Speicher)
// ---------------------------------------------------------------------------

export const summeCent = (r: Pick<Rechnung, "posten">) => r.posten.reduce((s, p) => s + p.menge * p.cent, 0)

/** 1871 → „1.871“ */
export const tausender = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")

/**
 * Cent als Euro-Betrag: 151500 → „1.515 €“, 450 → „4,50 €“, mit `vorzeichen` „+500 €“. Ohne Intl, damit Server
 * und Browser sicher dasselbe schreiben. Zwischen Zahl und € ein geschütztes Leerzeichen (bricht nie um).
 */
export function euro(cent: number, { vorzeichen = false }: { vorzeichen?: boolean } = {}) {
  const betrag = Math.abs(Math.round(cent))
  const rest = betrag % 100
  const text = `${tausender(Math.floor(betrag / 100))}${rest ? `,${String(rest).padStart(2, "0")}` : ""} €`
  if (cent < 0 && betrag > 0) return `−${text}`
  return vorzeichen && betrag > 0 ? `+${text}` : text
}

export const istEinnahme = (r: Pick<Rechnung, "art">) => r.art !== "kosten"

/** Offen und der Fälligkeitstag ist vorbei */
export function istUeberfaellig(r: Pick<Rechnung, "art" | "status" | "faelligAm">, heute: ISODatum) {
  return istEinnahme(r) && r.status === "offen" && r.faelligAm < heute
}

/** Erster Tag des Schuljahres, in dem `heute` liegt: „2026-09-01“ */
export function schuljahrBeginn(heute: ISODatum): ISODatum {
  return `${schuljahrVon(heute).slice(0, 4)}-09-01`
}

/** Bis wann eine jährliche Lizenz läuft: Ende September nach dem Schuljahr („2026/27“ → „2027-09-30“) */
export function lizenzLaeuftBis(schuljahr: string): ISODatum {
  return `${Number(schuljahr.slice(0, 4)) + 1}-09-30`
}

/**
 * Für welches Schuljahr eine neue jährliche Lizenz (auch eine Verlängerung) gilt: das laufende, im Juli und August
 * aber schon das kommende. In den Sommerferien ruht die Werbung ohnehin; dafür soll niemand ein ganzes Jahr zahlen.
 */
export function lizenzJahr(heute: ISODatum) {
  return schuljahrVon(werbeMonat(heute) ? heute : plusMonate(heute, 2))
}

/** Die 12 Monate des Schuljahres als Monatserste, September bis August */
export function monateImSchuljahr(heute: ISODatum): ISODatum[] {
  const beginn = schuljahrBeginn(heute)
  return Array.from({ length: 12 }, (_, i) => plusMonate(beginn, i))
}

const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
const MONATE_KURZ = ["Jän", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]

/** „November 2026“ (österreichisch: „Jänner“) */
export function monatLang(iso: ISODatum) {
  return `${MONATE[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}

/** „Nov“ */
export function monatKurz(iso: ISODatum) {
  return MONATE_KURZ[Number(iso.slice(5, 7)) - 1]
}

/** Geschütztes Leerzeichen: Was so verbunden ist, bricht am Handy nicht auseinander */
export const NBSP = " "

/** Zeitraum lesbar: „Schuljahr 2026/27“, „November 2026“ oder „dauerhaft“ (zum Anzeigen, nie getrennt) */
export function zeitraumText(r: Pick<Rechnung, "zeitraum" | "art">) {
  if (!r.zeitraum) return r.art === "lizenz-einmalig" ? "dauerhaft" : ""
  if (r.zeitraum.includes("/")) return `Schuljahr${NBSP}${r.zeitraum}`
  return monatLang(`${r.zeitraum}-01`).replace(" ", NBSP)
}

/** Am Wochenende geht kein Geld ein: auf den nächsten Werktag schieben */
function werktag(iso: ISODatum): ISODatum {
  let tag = iso
  while (wochentagNr(tag) > 5) tag = plusTage(tag, 1)
  return tag
}

/**
 * Nächste freie Rechnungsnummer für eine Rechnung, die im Browser entsteht. Sie zählt ab 0101 weiter: Die
 * Beispielrechnungen bleiben darunter, so kommen sich beide nie in die Quere, auch wenn morgen neue Beispiele dazukommen.
 */
export function naechsteNummer(rechnungen: Pick<Rechnung, "nummer">[], datum: ISODatum) {
  const jahr = datum.slice(0, 4)
  const praefix = `R-${jahr}-`
  const hoechste = rechnungen.reduce((max, r) => {
    if (!r.nummer.startsWith(praefix)) return max
    const n = Number(r.nummer.slice(praefix.length))
    return n > max ? n : max
  }, 100)
  return `${praefix}${String(Math.max(hoechste, 100) + 1).padStart(4, "0")}`
}

/** Text des Postens einer Lizenz-Rechnung */
export function lizenzPostenText(art: "lizenz-jaehrlich" | "lizenz-einmalig", schuljahr: string) {
  return art === "lizenz-jaehrlich" ? `Werbefreie Lizenz, Schuljahr ${schuljahr} (läuft bis 30.09.${Number(schuljahr.slice(0, 4)) + 1})` : "Werbefreie Lizenz, einmalig (dauerhaft)"
}

/** Welche Rechnungsart zu einer Lizenzstufe gehört (die Stufen mit Werbung und „freigestellt“ kosten nichts) */
export function lizenzArt(stufe: LizenzStufe): "lizenz-jaehrlich" | "lizenz-einmalig" | null {
  return stufe === "jaehrlich" ? "lizenz-jaehrlich" : stufe === "einmalig" ? "lizenz-einmalig" : null
}

/**
 * Bis wann die bezahlten jährlichen Lizenzen einer Schule reichen (nur, was heute noch gilt). Ist im Juli schon
 * das kommende Schuljahr offen, gilt das bezahlte laufende trotzdem bis Ende September.
 */
export function bezahltBisAus(rechnungen: Rechnung[], schuleId: string, heute: ISODatum): ISODatum | undefined {
  return rechnungen
    .filter((r) => r.schuleId === schuleId && r.art === "lizenz-jaehrlich" && r.status === "bezahlt" && r.zeitraum)
    .map((r) => lizenzLaeuftBis(r.zeitraum as string))
    .filter((bis) => bis >= heute)
    .sort()
    .at(-1)
}

export type LizenzPlan = {
  /** Neuer Wert für „bezahlt bis“ der Schule: nur bei der jährlichen Lizenz und nur, soweit wirklich bezahlt ist */
  bezahltBis?: ISODatum
  /** Bestehende Rechnungen und Anfragen dieser Schule, die sich ändern */
  aendern: { id: string; teil: Partial<Rechnung> }[]
  /** Neue offene Rechnung */
  neu?: Rechnung
  /** Die Rechnung, die nach dem Wechsel offen ist (neu, aus einer Anfrage oder schon vorher offen) */
  offen?: Pick<Rechnung, "nummer" | "faelligAm" | "posten">
  /** `offen` entsteht gerade erst (neu gestellt oder aus der Anfrage der Schule) */
  gestellt?: boolean
  /** Für diese Stufe ist schon bezahlt, es braucht keine Rechnung */
  schonBezahlt?: boolean
}

/**
 * Was beim Wechsel der Lizenz mit den Rechnungen passiert (rein, für `lizenzSetzen` in aktionen.ts):
 *  - Anfragen und unbezahlte Lizenz-Rechnungen, die nicht mehr zur neuen Stufe passen, werden storniert.
 *  - Werbefrei jährlich oder einmalig: Gibt es für dieses Lizenzjahr (siehe lizenzJahr, bzw. einmalig) schon eine
 *    bezahlte Rechnung, entsteht keine neue. Eine Anfrage der Schule zu dieser Stufe wird zur Rechnung, auch wenn sie
 *    noch im alten Schuljahr gestellt wurde (gefragt am 31.08., umgestellt am 01.09.). Sonst entsteht eine neue Rechnung.
 *  - „bezahlt bis“ steht nur da, soweit die jährliche Lizenz wirklich bezahlt ist (sonst zeigt die Plattform die offene Rechnung).
 */
export function lizenzWechselPlanen(rechnungen: Rechnung[], schuleId: string, stufe: LizenzStufe, heute: ISODatum, neueId: string): LizenzPlan {
  const jahr = lizenzJahr(heute)
  const ziel = lizenzArt(stufe)
  const eigene = rechnungen.filter((r) => r.schuleId === schuleId && (r.art === "lizenz-jaehrlich" || r.art === "lizenz-einmalig"))
  const passt = (r: Rechnung) => r.art === ziel && (ziel === "lizenz-einmalig" || r.status === "angefragt" || r.zeitraum === jahr)
  const aendern: LizenzPlan["aendern"] = []
  for (const r of eigene) {
    if ((r.status === "angefragt" || r.status === "offen") && !passt(r)) {
      aendern.push({ id: r.id, teil: { status: "storniert", vermerk: r.status === "angefragt" ? "Anfrage erledigt: Die Plattform hat eine andere Lizenz eingestellt." : "Storniert: Die Lizenz wurde vor der Zahlung geändert." } })
    }
  }
  if (!ziel) return { aendern }
  const bezahltBis = ziel === "lizenz-jaehrlich" ? bezahltBisAus(rechnungen, schuleId, heute) : undefined
  const bezahlt = eigene.find((r) => passt(r) && r.status === "bezahlt")
  const offen = eigene.find((r) => passt(r) && r.status === "offen")
  const anfrage = eigene.find((r) => passt(r) && r.status === "angefragt")
  // Gibt es die Lizenz schon (bezahlt oder mit offener Rechnung), ist eine Anfrage dazu erledigt
  const erledigt = (vermerk: string) => (anfrage ? [...aendern, { id: anfrage.id, teil: { status: "storniert" as const, vermerk } }] : aendern)
  if (bezahlt) return { aendern: erledigt("Anfrage erledigt: Diese Lizenz ist schon bezahlt."), bezahltBis, schonBezahlt: true }
  if (offen) return { aendern: erledigt("Anfrage erledigt: Die Rechnung dazu ist schon offen."), offen, bezahltBis }
  const nummer = naechsteNummer(rechnungen, heute)
  const faelligAm = plusTage(heute, ZAHLUNGSZIEL_TAGE)
  // Wofür die Rechnung ist: immer das Lizenzjahr von heute (eine Anfrage aus dem alten Schuljahr bekommt es neu)
  const leistung = {
    ...(ziel === "lizenz-jaehrlich" ? { zeitraum: jahr } : {}),
    posten: [{ text: lizenzPostenText(ziel, jahr), menge: 1, cent: ziel === "lizenz-jaehrlich" ? LIZENZ_CENT.jaehrlich : LIZENZ_CENT.einmalig }],
  }
  if (anfrage) {
    aendern.push({ id: anfrage.id, teil: { status: "offen", nummer, datum: heute, faelligAm, ...leistung } })
    return { aendern, offen: { nummer, faelligAm, posten: leistung.posten }, gestellt: true, bezahltBis }
  }
  const neu: Rechnung = { id: neueId, nummer, art: ziel, schuleId, datum: heute, faelligAm, status: "offen", ...leistung }
  return { aendern, neu, offen: neu, gestellt: true, bezahltBis }
}

/** Was ein Lizenzwechsel bei den Rechnungen bewirkt hat, für die Rückmeldung im Hinweis (siehe lizenzSetzen) */
export type LizenzErgebnis = {
  /** Neu gestellte Rechnung (auch aus der Anfrage der Schule) */
  gestellt?: { nummer: string; cent: number; faelligAm: ISODatum }
  /** Diese Rechnung war schon offen und bleibt es */
  schonOffen?: { nummer: string; cent: number; faelligAm: ISODatum }
  /** Für die neue Stufe ist schon bezahlt */
  schonBezahlt: boolean
  /** Offene Rechnungen, die der Wechsel storniert hat (Anfragen ohne Nummer zählen nicht) */
  storniert: { nummer: string; cent: number }[]
}

export function lizenzErgebnis(plan: LizenzPlan, rechnungen: Rechnung[]): LizenzErgebnis {
  const offen = plan.offen ? { nummer: plan.offen.nummer, cent: summeCent(plan.offen), faelligAm: plan.offen.faelligAm } : undefined
  const storniert = plan.aendern
    .filter((a) => a.teil.status === "storniert")
    .map((a) => rechnungen.find((r) => r.id === a.id))
    .filter((r): r is Rechnung => !!r?.nummer)
  return {
    ...(offen ? (plan.gestellt ? { gestellt: offen } : { schonOffen: offen }) : {}),
    schonBezahlt: !!plan.schonBezahlt,
    storniert: storniert.map((r) => ({ nummer: r.nummer, cent: summeCent(r) })),
  }
}

// ---------------------------------------------------------------------------
// Beispiele
// ---------------------------------------------------------------------------

// Seit wann die Beispielschulen dabei sind, in Schultagen vor heute. schulen() in beispiel.ts liest dieselben Werte,
// `node scripts/daten-pruefen.cjs` prüft, dass beides zusammenpasst.
export const BEISPIEL_SEIT: Record<string, number> = { "chs-villach": -58, "bg-lindenweg": -42, "htl-drauufer": -38, "ms-seebach": -14, "hlw-kreuzberg": -12 }

/**
 * Bis wann die Beispielschulen mit jährlicher Lizenz bezahlt haben: Das BG/BRG Lindenweg zahlt verlässlich, auch
 * die Verlängerung im September. Vom heutigen Tag aus gerechnet, damit nichts veraltet (wie alle Beispieldaten).
 */
export function beispielBezahltBis(heute: ISODatum): Record<string, ISODatum> {
  return { "bg-lindenweg": lizenzLaeuftBis(schuljahrVon(heute)) }
}

// Wie viele Tage nach dem Rechnungsdatum die Partner zahlen. Das Café zahlt schleppend: Seine letzten zwei
// Rechnungen sind noch offen (die ältere davon überfällig, sobald es zwei gibt). Eine ältere bezahlt es erst, wenn
// die nächste Rechnung kommt: So wird nie etwas rückwirkend bezahlt, das gestern noch offen war.
const ZAHLT_NACH: Record<string, number> = { w1: 4, w2: 12, w3: 7, w4: 38, w5: 19 }
const SAEUMIG = "w4"

/** Wie `geschehen()` in beispiel.ts: der Schultag n Tage zurück, aber nie nach heute (am Wochenende ist Schultag 0 erst Montag) */
function geschehen(heute: ISODatum, n: number): ISODatum {
  const tag = schultag(heute, n)
  return tag > heute ? heute : tag
}

/** Erster Monat, für den ein Werbeplatz an der Schule verrechnet wird: der erste volle Monat ab dem Start */
function werbungAb(seit: ISODatum): ISODatum {
  return seit.endsWith("-01") ? seit : plusMonate(seit, 1)
}

function nachDatum(a: Rechnung, b: Rechnung) {
  return a.datum.localeCompare(b.datum) || a.id.localeCompare(b.id)
}

/** Fortlaufende Nummern je Kalenderjahr, in der Reihenfolge des Datums */
function nummerieren(liste: Rechnung[], praefix: "R" | "B") {
  const zaehler = new Map<string, number>()
  return [...liste].sort(nachDatum).map((r) => {
    const jahr = r.datum.slice(0, 4)
    const n = (zaehler.get(jahr) ?? 0) + 1
    zaehler.set(jahr, n)
    return { ...r, nummer: `${praefix}-${jahr}-${String(n).padStart(4, "0")}` }
  })
}

/** Beispiel-Rechnungen und -Belege für heute (nur das laufende Schuljahr; Kennungen bleiben von Tag zu Tag gleich) */
export function rechnungenBeispiel(heute: ISODatum): Rechnung[] {
  const jahr = schuljahrVon(heute)
  const monate = monateImSchuljahr(heute).filter((m) => m <= heute)
  const einnahmen: Rechnung[] = []

  const lizenz = (schuleId: string, art: "lizenz-jaehrlich" | "lizenz-einmalig", datum: ISODatum, bezahltAm: ISODatum | undefined, schuljahr: string): Rechnung => ({
    id: art === "lizenz-jaehrlich" ? `re-l-${schuleId}-${schuljahr.replace("/", "-")}` : `re-l-${schuleId}-einmalig`,
    nummer: "",
    art,
    schuleId,
    datum,
    faelligAm: plusTage(datum, ZAHLUNGSZIEL_TAGE),
    status: bezahltAm ? "bezahlt" : "offen",
    ...(bezahltAm ? { bezahltAm } : {}),
    ...(art === "lizenz-jaehrlich" ? { zeitraum: schuljahr } : {}),
    posten: [{ text: lizenzPostenText(art, schuljahr), menge: 1, cent: art === "lizenz-jaehrlich" ? LIZENZ_CENT.jaehrlich : LIZENZ_CENT.einmalig }],
  })

  // BG/BRG Lindenweg, werbefrei jährlich: gleich beim Start bezahlt (wer im Sommer startet, zahlt fürs kommende
  // Schuljahr, siehe lizenzJahr). Liegt der Start in einem früheren Schuljahr, kommt am 1. September die Verlängerung
  // dazu: bezahlt, wenn „bezahlt bis“ der Schule sie abdeckt, sonst offen.
  const bgSeit = schultag(heute, BEISPIEL_SEIT["bg-lindenweg"])
  const bgJahr = lizenzJahr(bgSeit)
  const gedeckt = (schuljahr: string) => lizenzLaeuftBis(schuljahr) <= beispielBezahltBis(heute)["bg-lindenweg"]
  const bgBezahlt = werktag(plusTage(bgSeit, 8))
  einnahmen.push(lizenz("bg-lindenweg", "lizenz-jaehrlich", bgSeit, gedeckt(bgJahr) && bgBezahlt <= heute ? bgBezahlt : undefined, bgJahr))
  if (bgJahr !== jahr) {
    const beginn = schuljahrBeginn(heute)
    const am = werktag(plusTage(beginn, 6))
    einnahmen.push(lizenz("bg-lindenweg", "lizenz-jaehrlich", beginn, gedeckt(jahr) ? (am <= heute ? am : heute) : undefined, jahr))
  }

  // HLW Kreuzberg, werbefrei einmalig: gestern bezahlt (so steht es in der Benachrichtigung an den Plattform-Admin)
  const hlwSeit = schultag(heute, BEISPIEL_SEIT["hlw-kreuzberg"])
  einnahmen.push(lizenz("hlw-kreuzberg", "lizenz-einmalig", hlwSeit, geschehen(heute, -1), schuljahrVon(hlwSeit)))

  // Werbung: je Partner eine Rechnung pro Monat am Monatsersten, ein Posten je Schule
  const ab = Object.fromEntries(Object.keys(WERBEBUCHUNGEN_BEISPIEL).map((s) => [s, werbungAb(schultag(heute, BEISPIEL_SEIT[s] ?? 0))]))
  for (const partnerId of Object.keys(ZAHLT_NACH)) {
    const liste: Rechnung[] = []
    for (const monat of monate) {
      if (!werbeMonat(monat)) continue
      const schulen = Object.entries(WERBEBUCHUNGEN_BEISPIEL)
        .filter(([s, partner]) => partner.includes(partnerId) && ab[s] <= monat)
        .map(([s]) => s)
      if (!schulen.length) continue
      liste.push({
        id: `re-w-${partnerId}-${monat.slice(0, 7)}`,
        nummer: "",
        art: "werbung",
        partnerId,
        datum: monat,
        faelligAm: plusTage(monat, ZAHLUNGSZIEL_TAGE),
        status: "offen",
        zeitraum: monat.slice(0, 7),
        posten: schulen.map((schuleId) => ({ text: `Werbeplatz in der Anzeigen-Rotation, ${monatLang(monat)}`, menge: 1, cent: WERBEPLATZ_CENT, schuleId })),
      })
    }
    liste.forEach((r, i) => {
      const nochOffen = partnerId === SAEUMIG && i >= liste.length - 2
      const ueblich = werktag(plusTage(r.datum, ZAHLT_NACH[partnerId]))
      // Der säumige Partner zahlt frühestens, wenn die übernächste Rechnung kommt (dann fällt diese aus den letzten zwei)
      const fruehestens = partnerId === SAEUMIG && liste[i + 2] ? werktag(liste[i + 2].datum) : ueblich
      const am = ueblich > fruehestens ? ueblich : fruehestens
      if (!nochOffen && am <= heute) {
        r.status = "bezahlt"
        r.bezahltAm = am
      }
    })
    einnahmen.push(...liste)
  }

  // Ausgaben: laufende Kosten am Monatsersten abgebucht, die Domain im September
  const belege: Rechnung[] = []
  for (const monat of monate) {
    for (const art of KOSTENARTEN) {
      const k = KOSTEN[art]
      if (k.jaehrlich && monat.slice(5, 7) !== "09") continue
      belege.push({
        id: `ko-${art}-${monat.slice(0, 7)}`,
        nummer: "",
        art: "kosten",
        kostenart: art,
        datum: monat,
        faelligAm: monat,
        status: "bezahlt",
        bezahltAm: monat,
        zeitraum: k.jaehrlich ? jahr : monat.slice(0, 7),
        posten: [{ text: k.jaehrlich ? `${k.name}, Schuljahr ${jahr}` : `${k.name}, ${monatLang(monat)}`, menge: 1, cent: k.cent }],
      })
    }
  }

  return [...nummerieren(einnahmen, "R"), ...nummerieren(belege, "B")]
}
