// Hilfe-Bot: der Stand des Gesprächs.
//
// Er liegt außerhalb der Fenster. So bleibt das Gespräch stehen, wenn man das Fenster schließt, einem Link des Bots
// folgt oder zwischen der Hilfe-Seite und dem Fenster am Rand wechselt, und eine Antwort kommt auch dann an, wenn das
// Fenster gerade zu ist. Alles nur im Arbeitsspeicher: Nach dem Neuladen der Seite ist es weg, nichts wird gespeichert
// und nichts geht an einen Server.

import { useSyncExternalStore } from "react"

import { antworte, antworteThema, lerne, netzFertig, neuerVerlauf, nichtGeholfen, waermeAuf, type Antwort, type BotKontext, type Verlauf, type Vorschlag } from "@/lib/bot/bot"

export type Eintrag =
  | { id: number; von: "ich"; text: string }
  /** `urteil`: Die Person hat gesagt, ob die Antwort geholfen hat */
  | { id: number; von: "bot"; antwort: Antwort; urteil?: "gut" | "schlecht" }

type Stand = {
  /** Für wen das Gespräch läuft (Rolle und Person). Wechselt das, beginnt es neu. */
  fuer: string
  eintraege: Eintrag[]
  /** Der Bot überlegt gerade */
  denkt: boolean
  /** Zählt die gesendeten Fragen (lässt den Papierflieger im Senden-Knopf abheben) */
  gesendet: number
}

let stand: Stand = { fuer: "", eintraege: [], denkt: false, gesendet: 0 }
let verlauf: Verlauf = neuerVerlauf()
let naechste = 1
/** Zählt mit jeder Frage und jedem Neubeginn: Eine Antwort, die zu einem älteren Stand gehört, verfällt */
let lauf = 0
const hoerer = new Set<() => void>()

function melde() {
  for (const h of hoerer) h()
}
function setze(neu: Partial<Stand>) {
  stand = { ...stand, ...neu }
  melde()
}
function abonniere(h: () => void) {
  hoerer.add(h)
  return () => {
    hoerer.delete(h)
  }
}

export const useGespraech = () => useSyncExternalStore(abonniere, () => stand, () => stand)

/** Leeres Gespräch, auf Wunsch gleich für eine andere Person */
export function neuBeginnen(fuer = stand.fuer) {
  lauf++
  verlauf = neuerVerlauf()
  setze({ fuer, eintraege: [], denkt: false })
}

const warte = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/** Wenn beim Antworten etwas schiefgeht: Der Chat bleibt benutzbar */
const PANNE: Antwort = { stimmung: "ratlos", text: ["Da ist bei mir gerade etwas schiefgegangen, tut mir leid. Bitte noch einmal versuchen oder die Frage anders schreiben."], vorschlaege: [] }

async function antwortNach(dauer: number, wartenAufsNetz: boolean, hole: () => Antwort) {
  const nr = ++lauf
  // Kurz „überlegen“: wirkt natürlicher. Lernt das Netz gerade noch, wartet der Bot darauf (höchstens ein paar Sekunden):
  // Mit dem Netz versteht er freie Fragen deutlich besser als mit der Suche allein.
  await Promise.all([warte(dauer), wartenAufsNetz && !netzFertig() ? Promise.race([lerne().catch(() => {}), warte(4000)]) : null])
  if (nr !== lauf) return
  let antwort: Antwort
  try {
    antwort = hole()
  } catch {
    antwort = PANNE
  }
  setze({ eintraege: [...stand.eintraege, { id: naechste++, von: "bot", antwort }], denkt: false })
}

/**
 * Eine Frage stellen: getippt, oder ein angetippter Vorschlag (`thema` steht dann schon fest, der Bot muss nichts raten).
 * `weiter`: Der Vorschlag stand unter einer Antwort und führt das Gespräch fort (Fach, Tag … von vorhin gelten weiter).
 */
export function frage(v: Vorschlag, k: BotKontext, mehr: { ruhig?: boolean; weiter?: boolean } = {}) {
  const text = v.text.trim()
  if (!text || stand.denkt) return false
  setze({ eintraege: [...stand.eintraege, { id: naechste++, von: "ich", text }], denkt: true, gesendet: stand.gesendet + 1 })
  const thema = v.thema
  const dauer = mehr.ruhig ? 60 : thema ? 340 : 380 + Math.min(320, text.length * 6)
  void antwortNach(dauer, !thema, () => (thema ? antworteThema(thema, k, verlauf, mehr.weiter ? verlauf.erkannt : {}) : antworte(text, k, verlauf)))
  return true
}

/** Daumen unter einer Antwort. Bei „hat nicht geholfen“ bietet der Bot andere Themen und einen Menschen an. */
export function urteile(id: number, urteil: "gut" | "schlecht", k: BotKontext, ruhig = false) {
  if (stand.denkt) return
  const eintraege = stand.eintraege.map((e) => (e.id === id && e.von === "bot" ? { ...e, urteil } : e))
  if (urteil === "gut") return setze({ eintraege })
  setze({ eintraege, denkt: true })
  void antwortNach(ruhig ? 60 : 420, false, () => nichtGeholfen(k, verlauf))
}

// ---------------------------------------------------------------------------
// Lernen: einmal je Besuch, sobald der Bot zum ersten Mal zu sehen ist
// ---------------------------------------------------------------------------

let lernStand = netzFertig() ? 1 : 0
let lerntSchon = false
const lernHoerer = new Set<() => void>()

function setzeLernStand(anteil: number) {
  // Nur ganze Prozent weitergeben: sonst zeichnet die Anzeige hundertmal je Sekunde neu
  const neu = anteil >= 1 ? 1 : Math.floor(anteil * 100) / 100
  if (neu === lernStand) return
  lernStand = neu
  for (const h of lernHoerer) h()
}

/** Lernen anstoßen, sobald der Browser Zeit hat. Mehrfach aufrufen schadet nicht. */
export function starteLernen() {
  if (lerntSchon || netzFertig()) return
  lerntSchon = true
  const los = () =>
    lerne(setzeLernStand)
      .then(() => {
        setzeLernStand(1)
        waermeAuf()
      })
      .catch(() => {
        lerntSchon = false
      })
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
  // Erst das Fenster aufgehen lassen, dann rechnen: Die Bewegung soll nicht ruckeln
  window.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(los, { timeout: 1200 }) : los()), 450)
}

/** Fortschritt des Lernens, 0 bis 1 */
export const useLernStand = () =>
  useSyncExternalStore(
    (h) => {
      lernHoerer.add(h)
      return () => {
        lernHoerer.delete(h)
      }
    },
    () => lernStand,
    () => lernStand
  )
