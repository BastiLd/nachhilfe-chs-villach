"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useAnimate } from "motion/react"
import { LoaderCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { anmelden } from "@/lib/prototype-store"
import { passwortPruefen } from "@/lib/schloss"

/** „Dreimal hintereinander“: so viel Zeit höchstens zwischen zwei Tipps (ms) */
const ABSTAND = 600

/**
 * Öffentliche Vorschau: der Name im Fuß der Startseite. Dreimal kurz hintereinander tippen öffnet ein Passwort-Feld,
 * ohne Hinweis, wofür es ist. Das richtige Passwort meldet den Plattform-Admin an und öffnet seinen Bereich.
 * Es kommt jedes Mal, auch wenn man auf diesem Gerät schon angemeldet ist.
 * Sieht aus wie der Name vorher: kein Knopf, kein Zeiger, nichts zum Entdecken.
 */
export function GeheimerName({ children }: { children: ReactNode }) {
  const [offen, setOffen] = useState(false)
  const tipps = useRef({ zahl: 0, zuletzt: -Infinity })

  return (
    <>
      <span
        className="touch-manipulation font-bold text-foreground select-none"
        // Mehrfach-Klick markiert sonst die ganze Zeile
        onMouseDown={(e) => {
          if (e.detail > 1) e.preventDefault()
        }}
        onClick={(e) => {
          const t = tipps.current
          t.zahl = e.timeStamp - t.zuletzt <= ABSTAND ? t.zahl + 1 : 1
          t.zuletzt = e.timeStamp
          if (t.zahl < 3) return
          t.zahl = 0
          setOffen(true)
        }}
      >
        {children}
      </span>
      {/* Nur da, solange es offen ist: Nach dem Passwort geht es sofort auf eine andere Seite. Ein Fenster, das dabei
          noch ausblendet, könnte mit seiner Abdunkelung über der neuen Seite liegen bleiben. */}
      {offen ? <PasswortFenster onZu={() => setOffen(false)} /> : null}
    </>
  )
}

function PasswortFenster({ onZu }: { onZu: () => void }) {
  const router = useRouter()
  const reduce = useWenigerBewegung()
  const [passwort, setPasswort] = useState("")
  const [falsch, setFalsch] = useState(false)
  const [prueft, setPrueft] = useState(false)
  const [feld, wackeln] = useAnimate<HTMLDivElement>()

  const schliessen = onZu

  async function pruefen(e: FormEvent) {
    e.preventDefault()
    if (prueft || !passwort) return
    setPrueft(true)
    const schluessel = await passwortPruefen(passwort)
    setPrueft(false)
    if (!schluessel) {
      setFalsch(true)
      if (!reduce && feld.current) wackeln(feld.current, { x: [0, -10, 9, -6, 4, 0] }, { duration: 0.38, ease: "easeOut" })
      return
    }
    schliessen()
    anmelden(schluessel)
    router.push("/plattform")
  }

  return (
    <Dialog open onOpenChange={(o) => {
      if (!o) schliessen()
    }}>
      <DialogContent className="sm:max-w-xs" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Passwort</DialogTitle>
        <form onSubmit={pruefen} className="grid grid-cols-1 gap-3 pt-6">
          <div ref={feld}>
            <Input
              type="password"
              name="passwort"
              autoComplete="current-password"
              placeholder="Passwort"
              aria-label="Passwort"
              aria-invalid={falsch || undefined}
              aria-describedby={falsch ? "passwort-falsch" : undefined}
              value={passwort}
              onChange={(e) => {
                setPasswort(e.target.value)
                setFalsch(false)
              }}
            />
          </div>
          {falsch ? (
            <p id="passwort-falsch" role="alert" className="text-small font-bold text-schlecht-text">
              Stimmt nicht.
            </p>
          ) : null}
          <Button type="submit" disabled={!passwort || prueft}>
            {prueft ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
            Weiter
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
