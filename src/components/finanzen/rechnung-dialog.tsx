"use client"

// Eine Rechnung ansehen: sauber gesetzt wie ein Blatt Papier (Nummer, Datum, an wen, Posten, Betrag).
// Die Plattform kann sie hier als bezahlt markieren (und das gleich wieder zurücknehmen) oder eine
// Zahlungserinnerung vormerken; die Schule sieht ihre eigenen Rechnungen, kann sie drucken (auch als PDF) und eine
// Anfrage zurückziehen. Steuern bleiben im Prototyp bewusst draußen.

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { BellRing, Check, CircleCheck, Printer, Send, Undo2, X } from "lucide-react"
import { toast } from "sonner"

import { StandBadge } from "@/components/finanzen/teile"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { personVon, vollerName } from "@/lib/abfragen"
import { datumZahlen, relativeZeit, tageZwischen } from "@/lib/dates"
import { empfaengerArt, empfaengerName, leistungText, rechnungBezahlen, schulName, zahlStand, zahlungserinnerungVormerken } from "@/lib/finanzen"
import { euro, NBSP, summeCent, zeitraumText, type Rechnung } from "@/lib/finanzen-daten"
import type { Daten } from "@/lib/modell"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Aktionen mit Rückmeldung (von Liste und Dialog gemeinsam genutzt)
// ---------------------------------------------------------------------------

/**
 * Zahlung eintragen, mit „Rückgängig“ im Hinweis (ein Fehlklick soll nichts kaputt machen). Gibt dasselbe
 * „Rückgängig“ zurück, damit der Dialog es auch selbst anbieten kann.
 * Steht ein Dialog offen, sperrt er alles außerhalb für Klicks: Der Hinweis nimmt sich darum ausdrücklich wieder
 * Klicks (pointer-events), und der Dialog geht bei einem Klick in den Hinweis nicht zu (siehe RechnungDialog).
 */
export function alsBezahltMarkieren(d: Daten, r: Rechnung) {
  const zurueck = rechnungBezahlen(r.id)
  if (!zurueck) return null
  toast.success(`${r.nummer} ist bezahlt`, {
    description: `${euro(summeCent(r))} von ${empfaengerName(d, r)}. Im Prototyp fließt kein Geld.`,
    duration: 8000,
    style: { pointerEvents: "auto" },
    action: {
      label: "Rückgängig",
      onClick: () => {
        if (zurueck()) toast(`Zahlung für ${r.nummer} zurückgenommen`, { description: "Die Rechnung ist wieder offen." })
      },
    },
  })
  return zurueck
}

export function erinnerungVormerken(r: Rechnung) {
  if (!zahlungserinnerungVormerken(r.id)) return
  toast(`Zahlungserinnerung für ${r.nummer} vorgemerkt`, { description: "Im Prototyp wird nichts verschickt. Die Erinnerung steht bei der Rechnung.", icon: <BellRing className="size-4" /> })
}

/** Wurde heute schon eine Erinnerung vorgemerkt? Dann ist der Knopf aus (eine am Tag reicht). */
export function heuteErinnert(r: Rechnung, heute: string) {
  return (r.erinnerungen ?? []).some((z) => z.slice(0, 10) === heute)
}

/** Liegt das Ziel eines Klicks in einem Hinweis (Sonner)? Dann soll ein offener Dialog dabei nicht zugehen. */
function imHinweis(ziel: EventTarget | null) {
  return ziel instanceof Element && !!ziel.closest("[data-sonner-toaster]")
}

// ---------------------------------------------------------------------------
// Das Blatt
// ---------------------------------------------------------------------------

function Angabe({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-0.5">
      <dt className="text-label text-muted-foreground uppercase">{titel}</dt>
      <dd className="text-small font-bold">{children}</dd>
    </div>
  )
}

// ===== KI START: Stempel „Bezahlt“ =====
// Wird eine Rechnung bezahlt, während sie offen ist, landet ein Stempel schräg auf dem Blatt: groß und
// durchsichtig von oben, dann federnd an seinen Platz (wie ein echter Stempel). Ist sie schon bezahlt,
// steht er ruhig da (AnimatePresence ohne Start-Animation).
// Am Handy steht er unter den Posten neben „Gesamt“ (im Fluss, verdeckt also keinen Text), ab sm schräg oben, links neben dem Stand.
function Stempel({ sichtbar, am }: { sichtbar: boolean; am?: string }) {
  return (
    <AnimatePresence initial={false}>
      {sichtbar ? (
        <motion.div
          key="stempel"
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.8, rotate: -24 }}
          animate={{ opacity: 1, scale: 1, rotate: -9 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 420, damping: 17 }}
          className="pointer-events-none -my-2 mr-3 grid justify-items-center justify-self-end rounded-[10px] border-[3px] border-double border-gut-text/80 px-3 py-1.5 text-gut-text/90 sm:absolute sm:top-5 sm:right-36 sm:m-0"
        >
          <span className="font-heading text-[1.35rem] leading-none font-extrabold tracking-[0.12em] uppercase">Bezahlt</span>
          {am ? <span className="mt-0.5 text-[0.7rem] font-bold tabular-nums">{datumZahlen(am)}</span> : null}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
// ===== KI ENDE: Stempel „Bezahlt“ =====

export function RechnungBlatt({ d, r }: { d: Daten; r: Rechnung }) {
  const stand = zahlStand(r, d.heute)
  const schule = d.schulen.find((s) => s.id === r.schuleId)
  const summe = summeCent(r)
  const ueberfaelligSeit = stand === "ueberfaellig" ? tageZwischen(r.faelligAm, d.heute) : 0
  const ebene = "rounded-tile bg-card ring-1 ring-linie"
  // Eine Anfrage (ohne Nummer) kommt von der Schule und geht an die Plattform: umgekehrt wie eine Rechnung
  const anfrage = !r.nummer
  const fragende = r.angefragtVon ? personVon(d, r.angefragtVon) : undefined
  const plattform = (
    <>
      Nachhilfe-Plattform
      <span className="block text-xs font-medium text-muted-foreground">{anfrage ? "stellt um und schickt dann die Rechnung" : "Betreiber und Anschrift werden noch festgelegt"}</span>
    </>
  )
  const empfaenger = (
    <>
      {empfaengerName(d, r)}
      <span className="block text-xs font-medium text-muted-foreground">
        {anfrage && fragende ? `angefragt von ${vollerName(fragende)}` : schule ? `Schule in ${schule.ort}${anfrage ? "" : `${NBSP}· z. H. der Schuladmins`}` : empfaengerArt(r)}
      </span>
    </>
  )

  return (
    // ===== KI START: Blatt kommt in 3D herein =====
    // Das Blatt kippt beim Öffnen leicht nach hinten und richtet sich federnd auf (nur „transform“ und Deckkraft;
    // bei „weniger Bewegung“ schaltet MotionConfig die Drehung ab).
    <motion.div
      initial={{ opacity: 0, rotateX: -14, y: 14 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      style={{ transformPerspective: 900, transformOrigin: "50% 0%" }}
      className={cn("relative grid grid-cols-1 gap-5 overflow-hidden p-5 shadow-[0_4px_0_var(--ds-linie)] sm:p-6", ebene)}
    >
      {/* ===== KI ENDE: Blatt kommt in 3D herein ===== */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid grid-cols-1 gap-0.5">
          <p className="text-label text-marke uppercase">{anfrage ? "Anfrage" : "Rechnung"}</p>
          <p className="font-heading text-h2 whitespace-nowrap tabular-nums">{r.nummer || (stand === "angefragt" ? "noch ohne Nummer" : "ohne Nummer")}</p>
        </div>
        <StandBadge stand={stand} />
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Angabe titel="Von">{anfrage ? empfaenger : plattform}</Angabe>
        <Angabe titel="An">{anfrage ? plattform : empfaenger}</Angabe>
      </dl>

      <dl className="grid grid-cols-2 gap-4 rounded-[12px] bg-vertieft/70 p-3.5 sm:grid-cols-4">
        <Angabe titel={anfrage ? "Angefragt am" : "Datum"}>{datumZahlen(r.datum)}</Angabe>
        <Angabe titel="Leistung">{zeitraumText(r) || "einmalig"}</Angabe>
        <Angabe titel="Zahlbar bis">{anfrage ? (stand === "angefragt" ? "nach Freischaltung" : "entfällt") : datumZahlen(r.faelligAm)}</Angabe>
        <Angabe titel={r.status === "bezahlt" ? "Bezahlt am" : "Stand"}>
          {r.status === "bezahlt" && r.bezahltAm ? (
            datumZahlen(r.bezahltAm)
          ) : stand === "ueberfaellig" ? (
            <span className="text-schlecht-text">seit {ueberfaelligSeit === 1 ? "1 Tag" : `${ueberfaelligSeit} Tagen`} überfällig</span>
          ) : stand === "offen" ? (
            "offen"
          ) : stand === "angefragt" ? (
            "wartet auf die Plattform"
          ) : stand === "abgelehnt" ? (
            "nicht angenommen"
          ) : (
            "storniert"
          )}
        </Angabe>
      </dl>

      <table className="w-full text-small">
        <caption className="sr-only">Posten der Rechnung</caption>
        <thead>
          <tr className="border-b border-linie text-label text-muted-foreground uppercase">
            <th scope="col" className="py-2 pr-3 text-left">
              Posten
            </th>
            <th scope="col" className="px-2 py-2 text-right">
              Menge
            </th>
            <th scope="col" className="py-2 pl-2 text-right">
              Betrag
            </th>
          </tr>
        </thead>
        <tbody>
          {r.posten.map((p, i) => (
            <tr key={i} className="border-b border-linie/70 align-top">
              <td className="py-2.5 pr-3">
                <span className="font-bold">{p.text}</span>
                {p.schuleId ? <span className="block text-xs text-muted-foreground">an der {schulName(d, p.schuleId)}
                    {NBSP}· fester Betrag, ohne Tracking</span> : null}
              </td>
              <td className="px-2 py-2.5 text-right tabular-nums">{p.menge}</td>
              <td className="py-2.5 pl-2 text-right font-bold whitespace-nowrap tabular-nums">{euro(p.menge * p.cent)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2} className="pt-3 pr-3 text-left font-heading text-h3">
              Gesamt
            </th>
            <td className="pt-3 pl-2 text-right font-heading text-h2 whitespace-nowrap tabular-nums">{euro(summe)}</td>
          </tr>
        </tfoot>
      </table>

      <Stempel sichtbar={stand === "bezahlt"} am={r.bezahltAm} />

      {r.erinnerungen?.length ? (
        <div className="grid grid-cols-1 gap-1 text-small">
          <p className="text-label text-muted-foreground uppercase">Zahlungserinnerungen</p>
          <ul className="grid grid-cols-1 gap-1">
            {r.erinnerungen.map((z, i) => (
              <li key={z + i} className="flex items-center gap-2">
                <BellRing className="size-4 shrink-0 text-achtung-text" aria-hidden="true" />
                {i + 1}. Erinnerung vorgemerkt {relativeZeit(z, d.heute)}
                {NBSP}· nicht verschickt (Prototyp)
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {r.vermerk ? <p className="rounded-[12px] bg-vertieft/70 px-3.5 py-2.5 text-small text-muted-foreground">{r.vermerk}</p> : null}

      <p className="text-xs text-muted-foreground">
        Prototyp: nur Beträge, ohne Umsatzsteuer. Ob Umsatzsteuer anfällt und welche Bankverbindung gilt, legt der künftige Betreiber fest. Es fließt kein Geld.
      </p>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Drucken (auch „Als PDF speichern“ im Druckdialog des Browsers)
// ---------------------------------------------------------------------------

/**
 * Beim Drucken nur das Blatt (und den Zahlungshinweis), ohne App, Dialograhmen und Knöpfe. Der Dialog liegt in
 * einem Portal direkt im <body>: Alles andere im <body> fällt beim Drucken weg.
 */
const DRUCK_CSS = `@media print {
  body > *:not(:has([data-rechnung-druck])) { display: none !important; }
  [data-slot="dialog-content"]:has([data-rechnung-druck]) {
    position: static !important; inset: auto !important; transform: none !important; translate: none !important;
    width: auto !important; max-width: none !important; max-height: none !important; overflow: visible !important;
    margin: 0 !important; padding: 0 !important; border: 0 !important; box-shadow: none !important; animation: none !important;
    display: block !important;
  }
  [data-slot="dialog-content"]:has([data-rechnung-druck]) > :not([data-rechnung-druck]) { display: none !important; }
  [data-rechnung-druck] { display: grid !important; gap: 16px; }
  [data-rechnung-druck] > * { break-inside: avoid; }
}`

/**
 * Gedruckt wird immer hell (dunkle Schrift auf weißem Papier), auch wenn die App gerade dunkel ist: Für die Dauer
 * des Druckens fällt die Klasse „dark“ am <html> weg (das gilt auch für Strg+P, solange der Dialog offen ist).
 */
function useDruckHell(aktiv: boolean) {
  useEffect(() => {
    if (!aktiv) return
    const html = document.documentElement
    let warDunkel = false
    const vorher = () => {
      warDunkel = html.classList.contains("dark")
      if (warDunkel) html.classList.remove("dark")
    }
    const nachher = () => {
      if (warDunkel) html.classList.add("dark")
      warDunkel = false
    }
    window.addEventListener("beforeprint", vorher)
    window.addEventListener("afterprint", nachher)
    return () => {
      window.removeEventListener("beforeprint", vorher)
      window.removeEventListener("afterprint", nachher)
      nachher()
    }
  }, [aktiv])
}

/** Für die Schule bei einer offenen Rechnung: wie bezahlt wird, mit Verwendungszweck (gehört auch aufs Papier) */
function Zahlungshinweis({ r }: { r: Rechnung }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-tile bg-vertieft/70 p-4 text-small">
      <p className="flex items-start gap-2">
        <Send className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>
          <span className="font-bold">Bezahlt wird per Überweisung.</span> Sobald das Geld da ist, trägt die Plattform die Zahlung ein und ihr bekommt Bescheid.
        </span>
      </p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 pl-6">
        <dt className="text-muted-foreground">Verwendungszweck</dt>
        <dd className="font-bold whitespace-nowrap tabular-nums">{r.nummer}</dd>
        <dt className="text-muted-foreground">Bankverbindung</dt>
        <dd>folgt, sobald der Betreiber feststeht</dd>
      </dl>
      <p className="pl-6 text-xs text-muted-foreground">Für eure Buchhaltung: Über „Drucken“ lässt sich die Rechnung auch als PDF speichern.</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dialog
// ---------------------------------------------------------------------------

export type RechnungDialogProps = {
  d: Daten
  /** Die Rechnung wird bei jedem Zeichnen frisch aus dem Bestand gelesen: So sieht man Änderungen sofort */
  rechnungId: string | null
  offen: boolean
  onOpenChange: (offen: boolean) => void
  rolle: "plattform" | "schule"
  /** Nur Plattform: aus einer Anfrage eine Rechnung machen bzw. sie ablehnen */
  onAnnehmen?: (r: Rechnung) => void
  onAblehnen?: (r: Rechnung) => void
  /** Nur Schule: eigene Anfrage zurückziehen */
  onZurueckziehen?: (r: Rechnung) => void
}

/** Titel aus der Sicht der Rolle: Die Schule schaut auf ihre eigene Anfrage bzw. Rechnung */
function dialogTitel(d: Daten, r: Rechnung, rolle: RechnungDialogProps["rolle"]) {
  if (rolle === "schule") return r.nummer ? `Rechnung ${r.nummer}` : `Eure Anfrage: werbefrei ${r.art === "lizenz-einmalig" ? "einmalig" : "jährlich"}`
  return r.nummer ? `Rechnung an ${empfaengerName(d, r)}` : `Anfrage von ${empfaengerName(d, r)}`
}

export function RechnungDialog({ d, rechnungId, offen, onOpenChange, rolle, onAnnehmen, onAblehnen, onZurueckziehen }: RechnungDialogProps) {
  const r = d.rechnungen.find((x) => x.id === rechnungId)
  const stand = r ? zahlStand(r, d.heute) : null
  // „Zahlung zurücknehmen“ für eine Zahlung, die gerade in diesem Dialog eingetragen wurde (geht beim Schließen weg)
  const [rueckgabe, setRueckgabe] = useState<{ id: string; zurueck: () => boolean } | null>(null)
  if (!offen && rueckgabe) setRueckgabe(null)
  const kannZuruecknehmen = rolle === "plattform" && !!r && rueckgabe?.id === r.id && r.status === "bezahlt"
  const kannZahlen = rolle === "plattform" && (stand === "offen" || stand === "ueberfaellig")
  const kannEntscheiden = rolle === "plattform" && stand === "angefragt"
  const kannZurueckziehen = rolle === "schule" && stand === "angefragt"
  const kannDrucken = !!r?.nummer && r.status !== "storniert"
  const zahlungOffen = rolle === "schule" && !!r && (stand === "offen" || stand === "ueberfaellig")
  useDruckHell(offen && kannDrucken)

  const drucken = kannDrucken ? (
    <Button variant="ghost" onClick={() => window.print()}>
      <Printer />
      Drucken
    </Button>
  ) : null

  return (
    <Dialog open={offen && !!r} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        // Ein Klick in einen Hinweis (z. B. „Rückgängig“) gilt nicht als Klick neben den Dialog
        onPointerDownOutside={(e) => {
          if (imHinweis(e.target)) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (imHinweis(e.target)) e.preventDefault()
        }}
      >
        {r ? (
          <>
            {kannDrucken ? <style>{DRUCK_CSS}</style> : null}
            <DialogHeader className="pr-8">
              <DialogTitle>{dialogTitel(d, r, rolle)}</DialogTitle>
              <DialogDescription>
                {leistungText(r)}
                {NBSP}· {euro(summeCent(r))}
              </DialogDescription>
            </DialogHeader>

            <div data-rechnung-druck="" className="grid grid-cols-1 gap-4">
              <RechnungBlatt d={d} r={r} />
              {zahlungOffen ? <Zahlungshinweis r={r} /> : null}
            </div>

            <DialogFooter className="gap-2 sm:flex-wrap">
              {kannZuruecknehmen ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (rueckgabe?.zurueck()) toast(`Zahlung für ${r.nummer} zurückgenommen`, { description: "Die Rechnung ist wieder offen." })
                      setRueckgabe(null)
                    }}
                  >
                    <Undo2 />
                    Zahlung zurücknehmen
                  </Button>
                  <Button onClick={() => onOpenChange(false)}>
                    <Check />
                    Fertig
                  </Button>
                </>
              ) : kannZahlen ? (
                <>
                  {drucken}
                  <Button variant="outline" disabled={heuteErinnert(r, d.heute)} onClick={() => erinnerungVormerken(r)}>
                    <BellRing />
                    {heuteErinnert(r, d.heute) ? "Heute schon erinnert" : "Zahlungserinnerung vormerken"}
                  </Button>
                  <Button
                    variant="success"
                    onClick={() => {
                      const zurueck = alsBezahltMarkieren(d, r)
                      if (zurueck) setRueckgabe({ id: r.id, zurueck })
                    }}
                  >
                    <Check />
                    Als bezahlt markieren
                  </Button>
                </>
              ) : kannEntscheiden ? (
                <>
                  <Button variant="outline" onClick={() => onAblehnen?.(r)}>
                    <X />
                    Ablehnen
                  </Button>
                  <Button onClick={() => onAnnehmen?.(r)}>
                    <CircleCheck />
                    Umstellen und Rechnung stellen
                  </Button>
                </>
              ) : kannZurueckziehen ? (
                <Button variant="outline" onClick={() => onZurueckziehen?.(r)}>
                  <Undo2 />
                  Anfrage zurückziehen
                </Button>
              ) : (
                <>
                  {drucken}
                  <Button variant="outline" onClick={() => onOpenChange(false)}>
                    Schließen
                  </Button>
                </>
              )}
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
