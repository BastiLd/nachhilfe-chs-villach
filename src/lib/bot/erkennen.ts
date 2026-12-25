// Hilfe-Bot: Was außer dem Thema noch in einer Frage steckt.
//
// „Wer hilft am Dienstag in Mathe?“ ist das Thema „Tutor für ein Fach“, dazu ein Fach und ein Wochentag. Hier wird
// beides aus der (schon normalisierten und korrigierten) Frage gelesen: Fach, Schulstufe, Wochentag, Sprache,
// Ort (online oder in der Schule) und der Vorname einer Tutorin oder eines Tutors aus der Übersicht.

import { tutorenListe } from "@/lib/abfragen"
import { plusTage, wochentagNr } from "@/lib/dates"
import type { Wochentag } from "@/lib/modell"
import { umlauteFalten } from "@/lib/bot/sprache"
import type { BotKontext, Erkannt } from "@/lib/bot/typen"

/** Normalisierte Wörter → Fach (zusätzlich zu den Fächern der Schule selbst) */
export const FACH_WOERTER: Record<string, string> = {
  mathe: "Mathematik",
  math: "Mathematik",
  mathematik: "Mathematik",
  mat: "Mathematik",
  rechnen: "Mathematik",
  algebra: "Mathematik",
  geometrie: "Mathematik",
  deutsch: "Deutsch",
  dt: "Deutsch",
  rechtschreibung: "Deutsch",
  grammatik: "Deutsch",
  aufsatz: "Deutsch",
  englisch: "Englisch",
  english: "Englisch",
  engl: "Englisch",
  e: "Englisch",
  italienisch: "Italienisch",
  ital: "Italienisch",
  italiano: "Italienisch",
  it: "Italienisch",
  spanisch: "Spanisch",
  span: "Spanisch",
  espanol: "Spanisch",
  slowenisch: "Slowenisch",
  slow: "Slowenisch",
  slowenski: "Slowenisch",
  rechnungswesen: "Rechnungswesen",
  rewe: "Rechnungswesen",
  rw: "Rechnungswesen",
  buchhaltung: "Rechnungswesen",
  buchfuhrung: "Rechnungswesen",
  betriebswirtschaft: "Betriebswirtschaft",
  bwl: "Betriebswirtschaft",
  bw: "Betriebswirtschaft",
  wirtschaft: "Betriebswirtschaft",
  wirtschaftsinformatik: "Wirtschaftsinformatik",
  wi: "Wirtschaftsinformatik",
  winf: "Wirtschaftsinformatik",
  informatik: "Wirtschaftsinformatik",
  excel: "Wirtschaftsinformatik",
  programmieren: "Wirtschaftsinformatik",
  volkswirtschaft: "Volkswirtschaft",
  vwl: "Volkswirtschaft",
  recht: "Recht",
  jus: "Recht",
  naturwissenschaften: "Naturwissenschaften",
  nawi: "Naturwissenschaften",
  bio: "Naturwissenschaften",
  biologie: "Naturwissenschaften",
  chemie: "Naturwissenschaften",
  physik: "Naturwissenschaften",
}

/** Schulfächer, die es als Nachhilfe-Fach an der Schule vielleicht nicht gibt: Der Bot erkennt sie trotzdem als Fach */
export const ANDERE_FAECHER: Record<string, string> = {
  geschichte: "Geschichte",
  geografie: "Geografie",
  geographie: "Geografie",
  geo: "Geografie",
  franzosisch: "Französisch",
  latein: "Latein",
  religion: "Religion",
  turnen: "Bewegung und Sport",
  sport: "Bewegung und Sport",
  musik: "Musik",
  zeichnen: "Bildnerische Erziehung",
  psychologie: "Psychologie",
  philosophie: "Philosophie",
  russisch: "Russisch",
}

const ORDNUNG: Record<string, number> = { erste: 1, ersten: 1, erst: 1, erstklassler: 1, zweite: 2, zweiten: 2, zweit: 2, zweitklassler: 2, dritte: 3, dritten: 3, dritt: 3, drittklassler: 3, vierte: 4, vierten: 4, viert: 4, viertklassler: 4, funfte: 5, funften: 5, funft: 5, funftklassler: 5 }

const TAGE: Record<string, Wochentag> = { montag: "Mo", montags: "Mo", dienstag: "Di", dienstags: "Di", mittwoch: "Mi", mittwochs: "Mi", donnerstag: "Do", donnerstags: "Do", freitag: "Fr", freitags: "Fr" }
const TAG_NR: Wochentag[] = ["Mo", "Di", "Mi", "Do", "Fr"]

/** Sprachen, in denen Tutorinnen und Tutoren erklären können (wie in der Anmeldung), und wie Leute sie nennen */
const SPRACHEN: Record<string, string> = {
  bosnisch: "Bosnisch/Kroatisch/Serbisch",
  kroatisch: "Bosnisch/Kroatisch/Serbisch",
  serbisch: "Bosnisch/Kroatisch/Serbisch",
  bks: "Bosnisch/Kroatisch/Serbisch",
  jugo: "Bosnisch/Kroatisch/Serbisch",
  deutsch: "Deutsch",
  englisch: "Englisch",
  english: "Englisch",
  italienisch: "Italienisch",
  slowenisch: "Slowenisch",
  spanisch: "Spanisch",
  turkisch: "Türkisch",
  // Sprachen, die man in der Anmeldung (noch) nicht wählen kann: Der Bot sagt dann, dass niemand eingetragen ist
  arabisch: "Arabisch",
  albanisch: "Albanisch",
  ukrainisch: "Ukrainisch",
  russisch: "Russisch",
  ungarisch: "Ungarisch",
  rumanisch: "Rumänisch",
  polnisch: "Polnisch",
  franzosisch: "Französisch",
  persisch: "Persisch",
  farsi: "Persisch",
  kurdisch: "Kurdisch",
  tschetschenisch: "Tschetschenisch",
}

/** Wörter mit fester Bedeutung für den Bot: Sie gelten nie als Tippfehler (auch wenn sie in keinem Beispiel stehen) */
export const FESTE_WOERTER: string[] = [...Object.keys(FACH_WOERTER), ...Object.keys(ANDERE_FAECHER), ...Object.keys(ORDNUNG), ...Object.keys(TAGE), ...Object.keys(SPRACHEN), "heute", "morgen", "ubermorgen", "online", "video", "daheim", "vorort", "personlich", "bibliothek", "klasse", "jahrgang"]

const falte = (text: string) => umlauteFalten(text.toLowerCase())

/** Vornamen der Tutorinnen und Tutoren aus der Übersicht (gefaltet) → Kennung. Doppelte Vornamen fallen weg: Der Bot rät nicht. */
const vornamenCache = new WeakMap<object, Map<string, string>>()
export function tutorVornamen(k: BotKontext): Map<string, string> {
  let aus = vornamenCache.get(k.d)
  if (!aus) {
    aus = new Map()
    const doppelt = new Set<string>()
    for (const t of tutorenListe(k.d)) {
      const v = falte(t.person.vorname)
      if (v.length < 3 || !/^[a-z]+$/.test(v)) continue
      if (aus.has(v)) doppelt.add(v)
      else aus.set(v, t.person.id)
    }
    for (const v of doppelt) aus.delete(v)
    vornamenCache.set(k.d, aus)
  }
  return aus
}

/** Fächer der Schule (gefaltet) → Name, auch einzelne Wörter langer Namen („wirtschaftsinformatik“) */
function schulFaecher(faecher: string[]) {
  return new Map(faecher.map((f) => [falte(f), f]))
}

/** Vor- und Nachname der Kontaktperson (gefaltet) */
const kontaktNamen = (k: BotKontext) =>
  falte(k.d.plattform.kontakt.name)
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3)

/** Wörter, die der Bot erst aus dem Bestand kennt: Fächer der Schule, Vornamen aus der Übersicht, Name der Kontaktperson */
export function eigeneWoerter(k: BotKontext): string[] {
  return [...k.d.einstellungen.faecher.flatMap((f) => falte(f).split(/[^a-z]+/)), ...tutorVornamen(k).keys(), ...kontaktNamen(k)].filter((w) => w.length >= 3)
}

/** Fach, Schulstufe, Wochentag, Sprache, Ort und Person aus einer normalisierten Frage holen */
export function erkenne(normal: string, k: BotKontext): Erkannt {
  const aus: Erkannt = {}
  const faecher = k.d.einstellungen.faecher
  const woerter = normal.split(" ")
  const schule = schulFaecher(faecher)

  // Sprache: „auf türkisch“, „wer spricht englisch“, „tutor der bosnisch kann“. Ohne solche Wörter ist „englisch“ das Fach.
  const sprachWort = woerter.find((w) => SPRACHEN[w])
  if (sprachWort) {
    const i = woerter.indexOf(sprachWort)
    const davor = woerter[i - 1]
    const danach = woerter.slice(i + 1, i + 3)
    const fachGleichenNamens = schule.has(sprachWort) || !!FACH_WOERTER[sprachWort]
    const alsSprache = davor === "auf" || danach.some((w) => /^(sprech|sprich|spricht|redet|reden|kann|konnen|erklar)/.test(w)) || /\b(sprache|muttersprache|sprechen|spricht|ubersetz)/.test(normal)
    if (alsSprache || !fachGleichenNamens) aus.sprache = SPRACHEN[sprachWort]
  }

  for (const w of woerter) {
    if (aus.sprache && SPRACHEN[w] === aus.sprache) continue
    const fach = schule.get(w) ?? FACH_WOERTER[w]
    // „e“ und „it“ nur als Fach, wenn ausdrücklich nach Nachhilfe in etwas gefragt wird (sonst zu oft falsch)
    if (fach && (w.length > 2 || (w.length === 2 && w !== "it") || /\b(in|fuer|nachhilfe)\s+(e|it)\b/.test(normal)) && faecher.includes(fach)) {
      aus.fach = fach
      break
    }
  }

  // „2 klasse“, „klasse 2“, „zweite klasse“, „2bkmd“, „bin in der 3“, „erstklässler“
  const ziffer = normal.match(/\b([1-5])\s*(?:klasse|kl|jahrgang|jg)\b|\bklasse\s*([1-5])\b|\b([1-5])[a-d](?:hw|hk|kmd|k|s)?\b/)
  if (ziffer) aus.stufe = Number(ziffer[1] ?? ziffer[2] ?? ziffer[3])
  else {
    const wort = woerter.find((w) => ORDNUNG[w] && (/klasse|jahrgang/.test(normal) || w.endsWith("klassler")))
    if (wort) aus.stufe = ORDNUNG[wort]
    else {
      const nur = normal.match(/\b(?:bin|in der|in|geh in die|gehe in die)\s+(?:der\s+|die\s+)?([1-5])\b/)
      if (nur && /klasse|tutor|nachhilfe|alt|helfen|darf/.test(normal)) aus.stufe = Number(nur[1])
    }
  }

  // Wochentag, auch „heute“ und „morgen“ (am Wochenende gibt es keinen)
  const tagWort = woerter.find((w) => TAGE[w])
  if (tagWort) aus.tag = TAGE[tagWort]
  else if (/\b(heute|morgen|ubermorgen)\b/.test(normal) && /\b(zeit|frei|wer|nachhilfe|tutor|kann|hilft|helfen)\b/.test(normal)) {
    const plus = /\bubermorgen\b/.test(normal) ? 2 : /\bmorgen\b/.test(normal) ? 1 : 0
    const nr = wochentagNr(plusTage(k.d.heute, plus))
    if (nr <= 5) aus.tag = TAG_NR[nr - 1]
  }

  if (/\bonline\b|\bvideo\b|\bvon zu ?hause\b|\bdaheim\b/.test(normal)) aus.ort = "online"
  // „in der Schule“ ist nur dann ein Ort, wenn es ums Treffen geht („gut in der Schule“ ist keiner)
  else if (/\bvorort\b|\bpersonlich\b|\bbibliothek\b/.test(normal) || (/\bin der schule\b/.test(normal) && /nachhilfe|treff|lernen|statt|tutor/.test(normal) && !/\b(gut|schlecht|besser|schwach|stark|probleme?) in der schule\b/.test(normal))) aus.ort = "vor-ort"

  const namen = tutorVornamen(k)
  const name = woerter.find((w) => namen.has(w))
  if (name) aus.tutor = namen.get(name)
  const kontakt = kontaktNamen(k)
  if (woerter.some((w) => kontakt.includes(w))) aus.kontakt = true
  return aus
}
