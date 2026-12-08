"use client"

// Werbeplatz auf der Startseite. Nur an diesem festen Platz, nie in Buchung, Chat oder Session.
// Nur Anzeigen, die zur Schule passen (Kategorien wählt die Schule), ohne Tracking und ohne Link nach außen.
//
// Keine Werbung gibt es:
//  - solange der Plattform-Admin „Werbung & Lizenzen“ nicht eingeblendet hat (Standard: aus),
//  - an werbefreien Schulen (Lizenz) und an Schulen mit Kindern unter 14,
//  - für alle, die unter 14 sind oder deren Alter wir (noch) nicht kennen,
//  - für den Plattform-Admin (außer er schaltet sie unter Plattform → Regeln für sich zum Ansehen ein).

import { useState } from "react"
import { motion } from "motion/react"
import { EyeOff, Megaphone } from "lucide-react"

import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { useFokusZurueck } from "@/components/tutors/booking-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { eigeneSchule, personVon } from "@/lib/abfragen"
import { werbepartner } from "@/lib/data-design"
import { werbeplaetze } from "@/lib/finanzen"
import { werbungAn } from "@/lib/funktionen"
import { lizenzStufen } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

type Partner = (typeof werbepartner)[number]

export function AdSlot() {
  const { ich, daten: d } = useAnsicht()
  // Die gewählte Anzeige bleibt beim Schließen stehen, damit der Dialog nicht leer ausblendet
  const [gewaehlt, setGewaehlt] = useState<Partner | null>(null)
  const [offen, setOffen] = useState(false)
  const fokus = useFokusZurueck()

  const schule = eigeneSchule(d)
  const stufe = lizenzStufen[schule.lizenz]
  const person = personVon(d, ich)
  // Im Zweifel keine Werbung: nie für Personen unter 14 und erst, wenn die Datenschutz-Info bestätigt ist
  const ab14 = !!d.kenntnisnahme[ich] && person?.unter14 !== true && !elternOkOffen(d, ich)
  // Standard: Werbung ist für alle ganz aus, bis der Plattform-Admin sie freischaltet
  if (!werbungAn(d)) return null
  if (!stufe.mitWerbung || schule.unter14 || !ab14) return null
  if (person?.rollen.includes("plattform") && !d.plattform.eigeneWerbung) return null

  // Nur Partner mit gebuchtem Platz wechseln sich ab, genau die, die unter „Finanzen“ verrechnet werden
  // (passend zu den Werbe-Bereichen der Schule, höchstens PARTNER_JE_FLAECHE je Anzeigenfläche)
  const gebucht = werbeplaetze(d).find((p) => p.schule.id === schule.id)?.partner ?? []
  const passend = gebucht.map((id) => werbepartner.find((w) => w.id === id)).filter((w): w is Partner => !!w)
  if (!passend.length) return null
  const anzahl = Math.min(schule.lizenz === "werbung-normal" ? 2 : 1, passend.length)
  // Jeden Tag ist eine andere Anzeige dran (für alle an der Schule dieselbe, nichts ist auf die Person zugeschnitten)
  const start = Number(d.heute.slice(8, 10)) % passend.length
  const anzeigen = Array.from({ length: anzahl }, (_, i) => passend[(start + i) % passend.length])

  return (
    <aside aria-label="Werbung" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {anzeigen.map((w, i) => (
        <motion.button
          key={w.id}
          type="button"
          onClick={() => {
            setGewaehlt(w)
            setOffen(true)
          }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 * i, type: "spring", stiffness: 260, damping: 26 }}
          className={cn(
            "flex items-center gap-4 rounded-card border-2 border-dashed border-linie bg-card p-4 text-left transition-colors outline-none hover:border-marke/40 focus-visible:ring-3 focus-visible:ring-ring/50",
            anzahl === 1 && "sm:col-span-2"
          )}
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-butter text-[#7a5a00] dark:text-foreground">
            <Megaphone className="size-5" aria-hidden="true" />
          </span>
          <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
            <span className="text-label text-muted-foreground uppercase">
              Anzeige · {w.kategorie} · ohne Tracking
            </span>
            <span className="font-heading text-h3">{w.name}</span>
            <span className="text-small text-muted-foreground">{w.text}</span>
          </span>
        </motion.button>
      ))}

      <Dialog open={offen} onOpenChange={setOffen}>
        <DialogContent className="sm:max-w-md" {...fokus}>
          {gewaehlt ? (
            <>
              <DialogHeader className="pr-6">
                <p className="text-label text-muted-foreground uppercase">Anzeige · {gewaehlt.kategorie}</p>
                <DialogTitle>{gewaehlt.name}</DialogTitle>
                <DialogDescription>{gewaehlt.text}</DialogDescription>
              </DialogHeader>
              <div className="flex gap-3 rounded-tile bg-minze/60 p-4 text-small">
                <EyeOff className="mt-0.5 size-5 shrink-0 text-gut-text dark:text-foreground" aria-hidden="true" />
                <div className="grid grid-cols-1 gap-1">
                  <p className="font-bold">
                    Anzeige von {gewaehlt.name} · ohne Tracking: Wir zählen nicht, wer das antippt.
                  </p>
                  <p>
                    Alle an der {schule.name} sehen dieselbe Anzeige. Sie passt zur Schule, nicht zu dir: kein Profil, keine Cookies, kein Link nach außen.
                  </p>
                </div>
              </div>
              <p className="text-small text-muted-foreground">
                Warum Werbung? Die {schule.name} nutzt die App kostenlos, dafür {anzahl === 1 ? "steht auf der Startseite eine Anzeige" : "stehen auf der Startseite zwei Anzeigen"}. Mit
                einer Lizenz ist die App werbefrei.
              </p>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOffen(false)}>
                  Schließen
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </aside>
  )
}
