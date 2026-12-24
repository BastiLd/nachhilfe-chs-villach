// Reine Helfer rund um Tutorinnen und Tutoren: buchbare Stunden aus den freien Zeiten und die Frage,
// was man von einer Person sehen darf. Suche, Karten, Buchung und Startseite rechnen damit gleich.

// Die Regel direkt von den Abfragen holen (nicht über den Dialog-Baustein): Diese Datei bleibt so frei von Browser-Code
import { darfSchreiben, elternOkOffen, istBelegt, istVorbei, kalenderEintraege, profilVon, termineAls } from "@/lib/abfragen"
import { istSchultag, relativerTag, schultag, stundenText, tageZwischen, wochentagNr, type ISODatum, type Uhrzeit } from "@/lib/dates"
import type { Daten, Ort, TutorProfil, Wochentag } from "@/lib/modell"

/** Eine Nachhilfe-Stunde dauert 60 Minuten */
export const SLOT_MINUTEN = 60
/** So viele Schultage im Voraus kann man anfragen (zwei Schulwochen) */
export const BUCHBAR_TAGE = 10

export type Slot = { key: string; datum: ISODatum; von: Uhrzeit; bis: Uhrzeit }
export type SlotTag = { datum: ISODatum; slots: Slot[] }

const TAGE: Wochentag[] = ["Mo", "Di", "Mi", "Do", "Fr"]

const zuMinuten = (zeit: Uhrzeit) => {
  const [h, m] = zeit.split(":").map(Number)
  return h * 60 + m
}

const zuUhrzeit = (minuten: number): Uhrzeit => `${String(Math.floor(minuten / 60)).padStart(2, "0")}:${String(minuten % 60).padStart(2, "0")}`

/**
 * Freie, buchbare Stunden einer Tutorin oder eines Tutors für die nächsten Schultage, nach Tag gruppiert.
 * Heute bleibt außen vor: Beim Zeichnen kennen wir die Uhrzeit nicht und würden sonst Vergangenes anbieten.
 * Weg fällt alles, wo Tutor oder Schüler schon etwas haben (Termin, offene Anfrage oder Förderkurs).
 */
export function freieTage(d: Daten, tutorId: string, schuelerId: string): SlotTag[] {
  const profil = profilVon(d, tutorId)
  if (!profil) return []
  const kurse = [...kalenderEintraege(d, tutorId), ...kalenderEintraege(d, schuelerId)].filter((e) => e.art === "kurs")
  const start = istSchultag(d.heute) ? 1 : 0
  const tage: SlotTag[] = []
  for (let n = start; n < start + BUCHBAR_TAGE; n++) {
    const datum = schultag(d.heute, n)
    const tag = TAGE[wochentagNr(datum) - 1]
    const slots: Slot[] = []
    for (const zeit of profil.freieZeiten) {
      if (zeit.tag !== tag) continue
      const ende = zuMinuten(zeit.bis)
      for (let beginn = zuMinuten(zeit.von); beginn + SLOT_MINUTEN <= ende; beginn += SLOT_MINUTEN) {
        const von = zuUhrzeit(beginn)
        const bis = zuUhrzeit(beginn + SLOT_MINUTEN)
        const imKurs = kurse.some((k) => k.datum === datum && k.von < bis && von < k.bis)
        if (imKurs || istBelegt(d, tutorId, datum, von, bis) || istBelegt(d, schuelerId, datum, von, bis)) continue
        slots.push({ key: `${datum}T${von}`, datum, von, bis })
      }
    }
    if (slots.length) tage.push({ datum, slots: slots.sort((a, b) => a.von.localeCompare(b.von)) })
  }
  return tage
}

/** „Morgen, 14:00“, „Montag, 14:00“ oder „Mo, 7. Dez., 14:00“ */
export function slotText(slot: Slot, heute: ISODatum) {
  return `${relativerTag(slot.datum, heute)}, ${slot.von}`
}

/** Wo eine Tutorin oder ein Tutor Nachhilfe gibt: nur, was sie anbietet und was die Schule erlaubt */
export function orteVon(d: Daten, profil: TutorProfil): Ort[] {
  const orte: Ort[] = []
  if (profil.vorOrt) orte.push("vor-ort")
  if (profil.online && d.einstellungen.module.online) orte.push("online")
  return orte
}

export const ortText: Record<Ort, string> = { "vor-ort": "Vor Ort", online: "Online" }

/** Grüner Punkt nur, wenn die Person ihn eingeschaltet hat UND die Schule ihn erlaubt */
export function zeigtOnline(d: Daten, personId: string) {
  return d.einstellungen.datenschutz.onlineStatusErlaubt && d.privatsphaere[personId]?.onlineStatus === true
}

/** Gegebene Stunden stehen nur auf der Karte, wenn die Person das freigegeben hat. Das gilt auch für die eigene Karte: Sie zeigt, was andere sehen. */
export function zeigtStunden(d: Daten, tutorId: string) {
  return d.privatsphaere[tutorId]?.stundenZeigen === true
}

/** „31 Stunden gegeben“ */
export function stundenGegeben(minuten: number) {
  const text = stundenText(minuten)
  return `${text} ${text === "1" ? "Stunde" : "Stunden"} gegeben`
}

/** Darf ich dieser Person schreiben? (Chat der Schule an, Eltern-Okay da, Einstellung der anderen Person) */
export function darfNachricht(d: Daten, ich: string, anId: string) {
  return d.einstellungen.module.chat && !elternOkOffen(d, ich) && darfSchreiben(d, ich, anId)
}

/** Meine Anfragen, auf die noch keine feste Zusage da ist */
export function offeneAnfragen(d: Daten, schuelerId: string) {
  return termineAls(d, schuelerId, "schueler").filter((t) => (t.status === "angefragt" || t.status === "gegenvorschlag") && !istVorbei(t, d.heute))
}

/** „Mo 14:00–16:00“ je freier Zeit in der Woche */
export function freieZeitenText(profil: TutorProfil) {
  return profil.freieZeiten.map((z) => `${z.tag} ${z.von}–${z.bis}`)
}

/**
 * „Heute“, „Morgen“ oder der Wochentag, aber nur für die nächsten Tage. Weiter weg steht das Datum
 * schon im Datums-Block daneben, ein zweites Mal wäre doppelt.
 */
export function naherTag(datum: ISODatum, heute: ISODatum) {
  const tage = tageZwischen(heute, datum)
  return tage >= 0 && tage < 7 ? relativerTag(datum, heute) : null
}

/** Liegt der Tag morgen? (für den Zusatz in der Terminauswahl) */
export function istMorgen(datum: ISODatum, heute: ISODatum) {
  return tageZwischen(heute, datum) === 1
}
