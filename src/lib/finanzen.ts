"use client"

// Finanzen: Rechnen für die beiden Screens (Plattform und Schule) und die Aktionen dazu.
// Typ, Preise und Beispiele stehen in finanzen-daten.ts. Alles hier ist erfunden und ein Vorschlag:
// Es fließt kein Geld, und nichts wird verschickt.
//
// Datenschutz: Die Plattform sieht nur Schulen, Schuladmins und Zahlen, nie einzelne Schülerinnen oder Schüler.

import { dauer, eigeneSchule } from "@/lib/abfragen"
import { lizenzSetzen, melde, protokolliere } from "@/lib/aktionen"
import { stundenVorher } from "@/lib/beispiel"
import { werbepartner } from "@/lib/data-design"
import { datumZahlen, isoTag, jetztZeit, plusMonate, plusTage, schuljahrVon, type ISODatum } from "@/lib/dates"
import {
  bezahltBisAus,
  euro,
  istEinnahme,
  istUeberfaellig,
  KOSTEN,
  KOSTENARTEN,
  LIZENZ_CENT,
  lizenzArt,
  lizenzJahr,
  lizenzLaeuftBis,
  lizenzPostenText,
  monateImSchuljahr,
  NBSP,
  PARTNER_JE_FLAECHE,
  schuljahrBeginn,
  summeCent,
  WERBEBUCHUNGEN_BEISPIEL,
  werbeMonat,
  WERBEPLATZ_CENT,
  ZAHLUNGSZIEL_TAGE,
  zeitraumText,
  type LizenzErgebnis,
  type Rechnung,
  type RechnungArt,
} from "@/lib/finanzen-daten"
import { SCHULE_ID, TESTPERSONEN, type Daten, type Schule } from "@/lib/modell"
import { aendere, baueDaten, entferne, fuegeHinzu, gespeichert, lizenzStufen, schreibe, type Gespeichert } from "@/lib/prototype-store"

// ---------------------------------------------------------------------------
// Lesbare Namen
// ---------------------------------------------------------------------------

export const artName: Record<RechnungArt, string> = {
  "lizenz-jaehrlich": "Lizenz jährlich",
  "lizenz-einmalig": "Lizenz einmalig",
  werbung: "Werbung",
  kosten: "Ausgabe",
}

/** Wie es um eine Rechnung steht: „überfällig“ ist eine offene Rechnung nach dem Fälligkeitstag */
export type ZahlStand = "angefragt" | "offen" | "ueberfaellig" | "bezahlt" | "storniert" | "abgelehnt"

export function zahlStand(r: Rechnung, heute: ISODatum): ZahlStand {
  if (r.status === "offen" && istUeberfaellig(r, heute)) return "ueberfaellig"
  return r.status
}

/** Wer die Rechnung bekommt (Schule oder Werbepartner) bzw. wofür ein Beleg ist */
export function empfaengerName(d: Daten, r: Rechnung) {
  if (r.partnerId) return werbepartner.find((w) => w.id === r.partnerId)?.name ?? "Werbepartner"
  if (r.schuleId) return d.schulen.find((s) => s.id === r.schuleId)?.name ?? "Schule"
  return r.kostenart ? KOSTEN[r.kostenart].name : "Beleg"
}

export function empfaengerArt(r: Rechnung) {
  if (r.partnerId) return `Werbepartner · ${werbepartner.find((w) => w.id === r.partnerId)?.kategorie ?? ""}`
  if (r.schuleId) return "Schule"
  return "Ausgabe"
}

/**
 * Kurz, wofür die Rechnung ist: „Werbung · November 2026“, „Lizenz jährlich · Schuljahr 2026/27“. Der Punkt hängt
 * mit einem geschützten Leerzeichen am Wort davor: Am Handy beginnt keine Zeile mit „·“.
 */
export function leistungText(r: Rechnung) {
  const zeit = zeitraumText(r)
  return zeit ? `${artName[r.art]}${NBSP}· ${zeit}` : artName[r.art]
}

export function schulName(d: Daten, schuleId: string | undefined) {
  return d.schulen.find((s) => s.id === schuleId)?.name ?? "eine Schule"
}

// ---------------------------------------------------------------------------
// Werbeplätze und Partner (ohne Tracking: feste Beträge je Schule und Monat)
// ---------------------------------------------------------------------------

export type WerbeSchule = {
  schule: Schule
  flaechen: number
  plaetze: number
  /** Wer in der Rotation steht (höchstens so viele, wie Plätze da sind): nur sie werden verrechnet */
  partner: string[]
  /** Passen zu den Werbe-Bereichen, haben aber keinen Platz mehr */
  ohnePlatz: string[]
}

/**
 * Schulen mit Werbung und wer dort in der Rotation steht. Die eigene Schule zeigt die Partner, die zu ihren
 * Werbe-Bereichen passen. Je Anzeigenfläche wechseln sich höchstens PARTNER_JE_FLAECHE Partner ab: Erlaubt eine
 * Schule mehr Bereiche, kommen die übrigen erst dran, wenn ein Platz frei wird (und werden bis dahin nicht verrechnet).
 * Schulen mit Kindern unter 14 haben nie Werbung.
 */
export function werbeplaetze(d: Daten): WerbeSchule[] {
  return d.schulen
    .filter((s) => lizenzStufen[s.lizenz].mitWerbung && !s.unter14)
    .map((s) => {
      const flaechen = s.lizenz === "werbung-normal" ? 2 : 1
      const plaetze = flaechen * PARTNER_JE_FLAECHE
      // Die Werbepartner sind erfunden: Ohne Beispieldaten hat die eigene Schule (noch) keine Anzeigen
      const passend =
        s.id === SCHULE_ID
          ? d.plattform.beispieldaten
            ? werbepartner.filter((w) => d.einstellungen.werbeKategorien.includes(w.kategorie)).map((w) => w.id)
            : []
          : (WERBEBUCHUNGEN_BEISPIEL[s.id] ?? [])
      return { schule: s, flaechen, plaetze, partner: passend.slice(0, plaetze), ohnePlatz: passend.slice(plaetze) }
    })
}

/** Was die Werbung jeden Monat bringt, wenn alles so bleibt (Cent) */
export function werbungJeMonat(d: Daten) {
  return werbeplaetze(d).reduce((s, w) => s + w.partner.length * WERBEPLATZ_CENT, 0)
}

export function partnerUebersicht(d: Daten) {
  const beginn = schuljahrBeginn(d.heute)
  const plaetze = werbeplaetze(d)
  return werbepartner
    .map((w) => {
      const schulen = plaetze.filter((p) => p.partner.includes(w.id)).map((p) => p.schule)
      const eigene = d.rechnungen.filter((r) => r.partnerId === w.id)
      const offen = eigene.filter((r) => r.status === "offen")
      return {
        partner: w,
        schulen,
        jeMonat: schulen.length * WERBEPLATZ_CENT,
        schuljahr: eigene.filter((r) => r.status === "bezahlt" && (r.bezahltAm ?? "") >= beginn).reduce((s, r) => s + summeCent(r), 0),
        offen: offen.reduce((s, r) => s + summeCent(r), 0),
        ueberfaellig: offen.some((r) => istUeberfaellig(r, d.heute)),
      }
    })
    .filter((p) => p.schulen.length || p.schuljahr || p.offen)
    .sort((a, b) => b.schuljahr - a.schuljahr || b.jeMonat - a.jeMonat || a.partner.name.localeCompare(b.partner.name, "de"))
}

// ---------------------------------------------------------------------------
// Monatsverlauf und Kennzahlen
// ---------------------------------------------------------------------------

export type MonatsWert = {
  /** Monatserster */
  monat: ISODatum
  werbung: number
  jaehrlich: number
  einmalig: number
  kosten: number
  /** vorbei, der laufende Monat (bisher) oder eine Prognose */
  art: "vorbei" | "laufend" | "prognose"
}

export const einnahmenVon = (m: Pick<MonatsWert, "werbung" | "jaehrlich" | "einmalig">) => m.werbung + m.jaehrlich + m.einmalig

const kostenJeMonat = () => KOSTENARTEN.filter((a) => !KOSTEN[a].jaehrlich).reduce((s, a) => s + KOSTEN[a].cent, 0)

/**
 * Einnahmen nach Zahlungseingang und Ausgaben je Monat im Schuljahr (September bis August).
 * Kommende Monate sind eine Prognose: Werbung wie jetzt (Juli und August ruht sie), laufende Kosten.
 */
export function monatsVerlauf(d: Daten): MonatsWert[] {
  const jetzt = d.heute.slice(0, 7)
  const werbung = werbungJeMonat(d)
  return monateImSchuljahr(d.heute).map((monat) => {
    const m = monat.slice(0, 7)
    if (m > jetzt) {
      const domain = monat.slice(5, 7) === "09" ? KOSTEN.domain.cent : 0
      return { monat, werbung: werbeMonat(monat) ? werbung : 0, jaehrlich: 0, einmalig: 0, kosten: kostenJeMonat() + domain, art: "prognose" }
    }
    const bezahlt = d.rechnungen.filter((r) => r.status === "bezahlt" && (r.bezahltAm ?? "").slice(0, 7) === m)
    const summe = (art: RechnungArt) => bezahlt.filter((r) => r.art === art).reduce((s, r) => s + summeCent(r), 0)
    return { monat, werbung: summe("werbung"), jaehrlich: summe("lizenz-jaehrlich"), einmalig: summe("lizenz-einmalig"), kosten: summe("kosten"), art: m === jetzt ? "laufend" : "vorbei" }
  })
}

/**
 * Einnahmen des Vormonats bis zum selben Tag wie heute: Der laufende Monat ist erst angebrochen, und die Partner
 * zahlen über den Monat verteilt. Ein Vergleich mit dem ganzen Vormonat zeigte sonst an jedem Monatsanfang einen
 * Einbruch. Am letzten Tag des Monats (oder wenn der Vormonat kürzer ist) zählt der ganze Vormonat: `bisTag` ist dann null.
 */
function vormonatBisHeute(d: Daten, vormonat: ISODatum) {
  const letzter = Number(plusTage(plusMonate(vormonat, 1), -1).slice(8, 10))
  const monatsende = plusTage(d.heute, 1).endsWith("-01")
  const bisTag = monatsende ? letzter : Math.min(Number(d.heute.slice(8, 10)), letzter)
  const m = vormonat.slice(0, 7)
  const cent = d.rechnungen
    .filter((r) => istEinnahme(r) && r.status === "bezahlt" && r.bezahltAm?.slice(0, 7) === m && Number(r.bezahltAm.slice(8, 10)) <= bisTag)
    .reduce((s, r) => s + summeCent(r), 0)
  return { cent, monat: vormonat, bisTag: bisTag === letzter ? null : bisTag }
}

export function kennzahlen(d: Daten) {
  const verlauf = monatsVerlauf(d)
  const ist = verlauf.filter((m) => m.art !== "prognose")
  const prognose = verlauf.filter((m) => m.art === "prognose")
  const einnahmen = ist.reduce((s, m) => s + einnahmenVon(m), 0)
  const kosten = ist.reduce((s, m) => s + m.kosten, 0)
  const offen = d.rechnungen.filter((r) => istEinnahme(r) && r.status === "offen")
  const ueberfaellig = offen.filter((r) => istUeberfaellig(r, d.heute))
  const offenCent = offen.reduce((s, r) => s + summeCent(r), 0)
  const laufend = ist.at(-1)
  const davor = ist.at(-2)
  const progEinnahmen = einnahmen + offenCent + prognose.reduce((s, m) => s + einnahmenVon(m), 0)
  const progKosten = kosten + prognose.reduce((s, m) => s + m.kosten, 0)
  return {
    verlauf,
    einnahmen,
    kosten,
    ergebnis: einnahmen - kosten,
    lizenzen: ist.reduce((s, m) => s + m.jaehrlich + m.einmalig, 0),
    werbung: ist.reduce((s, m) => s + m.werbung, 0),
    /** Einnahmen im laufenden Monat bisher */
    dieserMonat: laufend ? einnahmenVon(laufend) : 0,
    /** Derselbe Zeitraum im Vormonat (im September gibt es keinen Vormonat im Schuljahr) */
    vormonat: davor ? vormonatBisHeute(d, davor.monat) : null,
    offen: { cent: offenCent, anzahl: offen.length },
    ueberfaellig: { cent: ueberfaellig.reduce((s, r) => s + summeCent(r), 0), anzahl: ueberfaellig.length },
    prognose: { einnahmen: progEinnahmen, kosten: progKosten, ergebnis: progEinnahmen - progKosten, offen: offenCent },
  }
}

/** Je Schule: Lizenz-Zahlungen und Werbung, die an dieser Schule lief (bezahlt im Schuljahr), dazu was die Schule noch zahlen muss */
export function schulUebersicht(d: Daten) {
  const beginn = schuljahrBeginn(d.heute)
  const imJahr = (r: Rechnung) => r.status === "bezahlt" && (r.bezahltAm ?? "") >= beginn
  return d.schulen.map((schule) => {
    const eigene = d.rechnungen.filter((r) => r.schuleId === schule.id)
    const offen = eigene.filter((r) => r.status === "offen")
    const lizenz = eigene.filter(imJahr).reduce((s, r) => s + summeCent(r), 0)
    const werbung = d.rechnungen
      .filter((r) => r.art === "werbung" && imJahr(r))
      .reduce((s, r) => s + r.posten.filter((p) => p.schuleId === schule.id).reduce((t, p) => t + p.menge * p.cent, 0), 0)
    return {
      schule,
      lizenz,
      werbung,
      umsatz: lizenz + werbung,
      offen: offen.reduce((s, r) => s + summeCent(r), 0),
      ueberfaellig: offen.some((r) => istUeberfaellig(r, d.heute)),
      anfrage: eigene.find((r) => r.status === "angefragt"),
    }
  })
}

export function kostenUebersicht(d: Daten) {
  const beginn = schuljahrBeginn(d.heute)
  const belege = d.rechnungen.filter((r) => r.art === "kosten" && r.datum >= beginn)
  const arten = KOSTENARTEN.map((art) => ({ art, ...KOSTEN[art], schuljahr: belege.filter((r) => r.kostenart === art).reduce((s, r) => s + summeCent(r), 0) })).sort((a, b) => b.schuljahr - a.schuljahr)
  return { arten, gesamt: arten.reduce((s, a) => s + a.schuljahr, 0), jeMonat: kostenJeMonat() }
}

/** Offene Anfragen von Schulen, die werbefrei werden möchten */
export function anfragen(d: Daten) {
  return d.rechnungen.filter((r) => r.status === "angefragt")
}

// ---------------------------------------------------------------------------
// Sicht der Schule
// ---------------------------------------------------------------------------

/** Rechnungen der eigenen Schule, die neuesten zuerst (Anfragen ganz oben) */
export function rechnungenDerSchule(d: Daten, schuleId: string) {
  const rang = (r: Rechnung) => (r.status === "angefragt" ? 0 : r.status === "offen" ? 1 : 2)
  return d.rechnungen.filter((r) => r.schuleId === schuleId).sort((a, b) => rang(a) - rang(b) || b.datum.localeCompare(a.datum))
}

/**
 * Wie es um die Lizenz einer Schule steht, aus ihren Rechnungen (dieselbe Quelle für Plattform und Schule):
 * offene Rechnung, Anfrage, bis wann die jährliche Lizenz bezahlt ist, bezahlte einmalige Lizenz.
 */
export function lizenzStand(d: Daten, schule: Schule) {
  const eigene = d.rechnungen.filter((r) => r.schuleId === schule.id && (r.art === "lizenz-jaehrlich" || r.art === "lizenz-einmalig"))
  return {
    offen: eigene.find((r) => r.status === "offen"),
    anfrage: eigene.find((r) => r.status === "angefragt"),
    /** Bis wann die jährliche Lizenz bezahlt ist (nur, was heute noch gilt) */
    bezahltBis: bezahltBisAus(d.rechnungen, schule.id, d.heute),
    bezahltEinmalig: eigene.find((r) => r.art === "lizenz-einmalig" && r.status === "bezahlt"),
  }
}

/** Werbefrei jährlich gegen einmalig über `jahre` Schuljahre (Cent) */
export function vergleich(jahre: number) {
  const jaehrlich = LIZENZ_CENT.jaehrlich * jahre
  const einmalig = LIZENZ_CENT.einmalig
  return {
    jaehrlich,
    einmalig,
    guenstiger: jaehrlich < einmalig ? ("jaehrlich" as const) : jaehrlich > einmalig ? ("einmalig" as const) : ("gleich" as const),
    ersparnis: Math.abs(einmalig - jaehrlich),
    /** Ab so vielen Jahren kostet einmalig gleich viel (bei 75 € und 300 €: 4) */
    gleichBei: Math.ceil(einmalig / LIZENZ_CENT.jaehrlich),
  }
}

/**
 * Nachhilfe-Stunden der Schule in diesem Schuljahr: abgeschlossene Termine plus die Stunden aus der Zeit vor
 * den Beispielterminen (wie bei den Stunden der Tutorinnen und Tutoren, siehe gegebeneMinuten). Nur Zahlen.
 * Ohne Beispieldaten (öffentliche Vorschau, echte App) zählen nur echte Termine.
 */
export function nachhilfeWert(d: Daten) {
  const jahr = schuljahrVon(d.heute)
  const fertig = d.termine.filter((t) => t.status === "abgeschlossen" && schuljahrVon(t.datum) === jahr)
  const vorher = Object.entries(d.plattform.beispieldaten ? stundenVorher : {}).filter(([, minuten]) => minuten > 0)
  const minuten = fertig.reduce((s, t) => s + dauer(t), 0) + vorher.reduce((s, [, m]) => s + m, 0)
  const tutoren = new Set([...fertig.map((t) => t.tutorId), ...vorher.map(([id]) => id)]).size
  const kursEinheiten = d.kurse.filter((k) => k.status === "aktiv").flatMap((k) => k.termine.filter((t) => !t.abgesagt && t.datum < d.heute && schuljahrVon(t.datum) === jahr)).length
  return { minuten, tutoren, kursEinheiten }
}

// ---------------------------------------------------------------------------
// CSV (für eine Tabellenkalkulation, deutsche Spalten, mit Strichpunkt getrennt)
// ---------------------------------------------------------------------------

const statusName: Record<ZahlStand, string> = { angefragt: "angefragt", offen: "offen", ueberfaellig: "überfällig", bezahlt: "bezahlt", storniert: "storniert", abgelehnt: "abgelehnt" }

/** Ein Feld für CSV: Strichpunkt, Anführungszeichen und Zeilenumbruch kommen in Anführungszeichen */
function feld(wert: string) {
  return /[;"\n\r]/.test(wert) ? `"${wert.replace(/"/g, '""')}"` : wert
}

/** 2050 → „20,50“ (Komma wie in Österreich, ohne Tausenderpunkt: So rechnet die Tabelle damit) */
function betragCsv(cent: number) {
  const betrag = Math.abs(Math.round(cent))
  return `${cent < 0 ? "-" : ""}${Math.floor(betrag / 100)},${String(betrag % 100).padStart(2, "0")}`
}

export function rechnungenCsv(d: Daten, liste: Rechnung[]) {
  const kopf = ["Rechnungsnummer", "Rechnungsdatum", "Empfänger", "Art", "Leistung", "Betrag in Euro", "Fällig am", "Status", "Bezahlt am", "Zahlungserinnerungen"]
  const zeilen = liste.map((r) =>
    [
      r.nummer || "Anfrage",
      datumZahlen(r.datum),
      empfaengerName(d, r),
      artName[r.art],
      r.posten.map((p) => (p.schuleId ? `${p.text} (${schulName(d, p.schuleId)})` : p.text)).join(" + "),
      betragCsv(summeCent(r)),
      datumZahlen(r.faelligAm),
      statusName[zahlStand(r, d.heute)],
      r.bezahltAm ? datumZahlen(r.bezahltAm) : "",
      String(r.erinnerungen?.length ?? 0),
    ]
      .map(feld)
      .join(";")
  )
  // BOM am Anfang: Damit erkennt Excel die Umlaute richtig
  return `﻿${[kopf.join(";"), ...zeilen].join("\r\n")}\r\n`
}

/** Datei im Browser speichern (nur aus Klick-Handlern aufrufen) */
export function dateiHerunterladen(name: string, inhalt: string, typ = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([inhalt], { type: typ }))
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  // Kurz warten: Manche Browser lesen die Adresse erst nach dem Klick
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---------------------------------------------------------------------------
// Aktionen (nur aus Klick-Handlern)
// ---------------------------------------------------------------------------

let zaehler = 0
function neueId() {
  zaehler += 1
  return `re-${Date.now().toString(36)}-${zaehler}`
}

function bestand() {
  return baueDaten(gespeichert(), isoTag(new Date()))
}

/** Alle aktiven Schuladmins der eigenen Schule benachrichtigen (nur sie sind im Prototyp echte Personen) */
function meldeSchulVerwaltung(g: Gespeichert, d: Daten, text: string) {
  return d.personen.filter((p) => p.rollen.includes("schuladmin") && p.status === "aktiv").reduce((acc, p) => melde(acc, p.id, "system", text, "/admin/finanzen"), g)
}

/** Text der Benachrichtigung an die Plattform (auch zum Wiederfinden, wenn die Anfrage zurückgezogen wird) */
function anfrageText(schulName: string, stufe: "jaehrlich" | "einmalig") {
  return `${schulName} möchte werbefrei werden: ${stufe === "jaehrlich" ? `jährlich für ${euro(LIZENZ_CENT.jaehrlich)} pro Schuljahr` : `einmalig für ${euro(LIZENZ_CENT.einmalig)}`}.`
}

const zahlungText = (r: Rechnung) => `Zahlung eingegangen: Rechnung ${r.nummer} über ${euro(summeCent(r))}. Danke!`

// ----- Genau zurücknehmen (für „Rückgängig“) -----

type Stelle = "rechnungen" | "schulen"
type Eintrag = Record<string, unknown> & { id: string }

/** Wie einzelne Felder eines Eintrags gerade im Speicher stehen: im eigenen Eintrag (neu angelegt) oder als Änderung an einem Beispiel */
type Feldstand = { stelle: Stelle; id: string; eigener: boolean; felder: [string, { da: boolean; wert: unknown }][] }

function feldstand(g: Gespeichert, stelle: Stelle, id: string, felder: string[]): Feldstand {
  const eigener = (g.neu[stelle] as Eintrag[] | undefined)?.find((e) => e.id === id)
  const quelle: Record<string, unknown> | undefined = eigener ?? (g.aenderungen[stelle] as Record<string, Record<string, unknown>> | undefined)?.[id]
  return { stelle, id, eigener: !!eigener, felder: felder.map((f) => [f, { da: !!quelle && f in quelle, wert: quelle?.[f] }]) }
}

/**
 * Die gemerkten Felder wieder so setzen wie vorher. Stand ein Feld vorher gar nicht im Speicher, fällt es wieder
 * weg (statt als null liegen zu bleiben): Dann gilt wieder das Beispiel, auch an späteren Tagen.
 */
function feldstandZurueck(g: Gespeichert, s: Feldstand): Gespeichert {
  const setze = (alt: Record<string, unknown>) => {
    const aus = { ...alt }
    for (const [feld, { da, wert }] of s.felder) {
      if (da) aus[feld] = wert
      else delete aus[feld]
    }
    return aus
  }
  if (s.eigener) {
    const liste = (g.neu[s.stelle] ?? []) as Eintrag[]
    return { ...g, neu: { ...g.neu, [s.stelle]: liste.map((e) => (e.id === s.id ? setze(e) : e)) } as Gespeichert["neu"] }
  }
  const alle = { ...((g.aenderungen[s.stelle] ?? {}) as Record<string, Record<string, unknown>>) }
  const teil = setze(alle[s.id] ?? {})
  if (Object.keys(teil).length) alle[s.id] = teil
  else delete alle[s.id]
  // Ist für diese Sammlung nichts mehr geändert, bleibt im Speicher auch kein leeres {} liegen
  const aenderungen = { ...g.aenderungen, [s.stelle]: alle } as Record<string, unknown>
  if (!Object.keys(alle).length) delete aenderungen[s.stelle]
  return { ...g, aenderungen: aenderungen as Gespeichert["aenderungen"] }
}

/**
 * Zahlung eintragen (die Plattform hat das Geld bekommen). Bei einer jährlichen Lizenz reicht „bezahlt bis“ der
 * Schule danach bis zum Ende dieses Lizenzjahres (nie kürzer als vorher). Gibt „Rückgängig“ zurück, sonst null:
 * Das stellt genau den Stand davor wieder her (Rechnung, „bezahlt bis“, Benachrichtigungen), solange niemand die
 * Zahlung seither geändert hat. Ein Fehlklick soll nichts kaputt machen.
 */
export function rechnungBezahlen(id: string): (() => boolean) | null {
  const d = bestand()
  const r = d.rechnungen.find((x) => x.id === id)
  if (!r || !istEinnahme(r) || r.status !== "offen") return null
  const heute = isoTag(new Date())
  const schule = d.schulen.find((s) => s.id === r.schuleId)
  const bis = r.art === "lizenz-jaehrlich" && r.zeitraum && schule?.lizenz === "jaehrlich" ? lizenzLaeuftBis(r.zeitraum) : undefined
  const verlaengert = !!schule && !!bis && bis > (schule.bezahltBis ?? "")
  let vorher: Feldstand[] = []
  let hinweise: string[] = []
  schreibe((g) => {
    vorher = [feldstand(g, "rechnungen", id, ["status", "bezahltAm"]), ...(verlaengert && schule ? [feldstand(g, "schulen", schule.id, ["bezahltBis"])] : [])]
    const bekannt = new Set((g.neu.benachrichtigungen ?? []).map((b) => b.id))
    let neu = aendere(g, "rechnungen", id, { status: "bezahlt", bezahltAm: heute })
    if (verlaengert && schule && bis) neu = aendere(neu, "schulen", schule.id, { bezahltBis: bis })
    if (r.schuleId === SCHULE_ID) neu = meldeSchulVerwaltung(neu, d, zahlungText(r))
    hinweise = (neu.neu.benachrichtigungen ?? []).filter((b) => !bekannt.has(b.id)).map((b) => b.id)
    return neu
  })
  return () => {
    const jetzt = bestand().rechnungen.find((x) => x.id === id)
    if (jetzt?.status !== "bezahlt" || jetzt.bezahltAm !== heute) return false
    schreibe((g) => hinweise.reduce((acc, b) => entferne(acc, "benachrichtigungen", b), vorher.reduce(feldstandZurueck, g)))
    return true
  }
}

/** Zahlungserinnerung vormerken: Im Prototyp wird nichts verschickt, es steht nur bei der Rechnung */
export function zahlungserinnerungVormerken(id: string) {
  const r = bestand().rechnungen.find((x) => x.id === id)
  if (!r || r.status !== "offen") return false
  schreibe((g) => aendere(g, "rechnungen", id, { erinnerungen: [...(r.erinnerungen ?? []), jetztZeit()] }))
  return true
}

/**
 * Die eigene Schule möchte werbefrei werden: Es entsteht eine Anfrage (noch ohne Nummer), die Plattform bekommt
 * Bescheid und stellt dann um. Es fließt kein Geld.
 */
export function werbefreiAnfragen(stufe: "jaehrlich" | "einmalig", vonId: string) {
  const d = bestand()
  const schule = eigeneSchule(d)
  if (!lizenzStufen[schule.lizenz].mitWerbung || d.rechnungen.some((r) => r.schuleId === schule.id && r.status === "angefragt")) return false
  const heute = isoTag(new Date())
  const art = lizenzArt(stufe) ?? "lizenz-jaehrlich"
  // Im Juli und August gilt eine neue jährliche Lizenz fürs kommende Schuljahr (wie beim Umstellen, siehe lizenzJahr)
  const jahr = lizenzJahr(heute)
  const anfrage: Rechnung = {
    id: neueId(),
    nummer: "",
    art,
    schuleId: schule.id,
    datum: heute,
    faelligAm: plusTage(heute, ZAHLUNGSZIEL_TAGE),
    status: "angefragt",
    ...(art === "lizenz-jaehrlich" ? { zeitraum: jahr } : {}),
    posten: [{ text: lizenzPostenText(art, jahr), menge: 1, cent: LIZENZ_CENT[stufe] }],
    angefragtVon: vonId,
  }
  schreibe((g) => {
    let neu = fuegeHinzu(g, "rechnungen", anfrage)
    neu = melde(neu, TESTPERSONEN.plattform, "system", anfrageText(schule.name, stufe), "/plattform/finanzen")
    return protokolliere(neu, vonId, `Werbefreie Lizenz angefragt: ${lizenzStufen[stufe].name}`)
  })
  return true
}

/** Anfrage zurückziehen: Sie verschwindet, samt dem Hinweis an die Plattform */
export function anfrageZurueckziehen(id: string, vonId: string) {
  const d = bestand()
  const r = d.rechnungen.find((x) => x.id === id && x.status === "angefragt")
  if (!r) return
  const text = anfrageText(schulName(d, r.schuleId), r.art === "lizenz-einmalig" ? "einmalig" : "jaehrlich")
  const hinweise = d.benachrichtigungen.filter((b) => b.an === TESTPERSONEN.plattform && b.text === text)
  schreibe((g) => {
    const ohne = hinweise.reduce((acc, b) => entferne(acc, "benachrichtigungen", b.id), entferne(g, "rechnungen", id))
    return protokolliere(ohne, vonId, "Anfrage zur werbefreien Lizenz zurückgezogen")
  })
}

/**
 * Die Plattform stellt die Schule wie angefragt um: Aus der Anfrage wird eine offene Rechnung mit derselben
 * Kennung (siehe lizenzSetzen). Gibt zurück, was bei den Rechnungen passiert ist.
 */
export function anfrageAnnehmen(id: string): LizenzErgebnis | null {
  const r = bestand().rechnungen.find((x) => x.id === id && x.status === "angefragt")
  if (!r?.schuleId) return null
  return lizenzSetzen(r.schuleId, r.art === "lizenz-einmalig" ? "einmalig" : "jaehrlich")
}

/** Die Plattform nimmt die Anfrage nicht an. Die Schule erfährt es, auf Wunsch mit kurzer Begründung. */
export function anfrageAblehnen(id: string, begruendung?: string) {
  const d = bestand()
  const r = d.rechnungen.find((x) => x.id === id && x.status === "angefragt")
  if (!r) return
  const grund = begruendung?.trim()
  const stufe = r.art === "lizenz-einmalig" ? lizenzStufen.einmalig.name : lizenzStufen.jaehrlich.name
  schreibe((g) => {
    const neu = aendere(g, "rechnungen", id, { status: "abgelehnt", vermerk: grund ? `Begründung: ${grund}` : "Ohne Begründung" })
    if (r.schuleId !== SCHULE_ID) return neu
    return meldeSchulVerwaltung(neu, d, `Die Plattform hat eure Anfrage „${stufe}“ nicht angenommen. Eure Lizenz bleibt, wie sie ist.${grund ? ` Begründung: ${grund}` : ""}`)
  })
}

/** Rückmeldung zu einem Lizenzwechsel: welche Rechnung neu ist, offen bleibt oder storniert wurde (null: nichts dergleichen) */
export function lizenzWechselText(e: LizenzErgebnis | null) {
  if (!e) return null
  const teile = e.storniert.map((r) => `Offene Rechnung ${r.nummer} über ${euro(r.cent)} storniert.`)
  if (e.gestellt) teile.push(`Rechnung ${e.gestellt.nummer} über ${euro(e.gestellt.cent)} gestellt, zahlbar bis ${datumZahlen(e.gestellt.faelligAm)}.`)
  if (e.schonOffen) teile.push(`Die Rechnung ${e.schonOffen.nummer} ist schon offen (zahlbar bis ${datumZahlen(e.schonOffen.faelligAm)}).`)
  if (e.schonBezahlt) teile.push("Schon bezahlt, es gibt keine neue Rechnung.")
  return teile.length ? teile.join(" ") : null
}
