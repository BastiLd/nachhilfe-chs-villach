"use client"

// Gesperrtes Konto (nach einer erledigten Löschung) oder pausiertes Konto (vom Plattform-Admin, mit Begründung):
// Die Testperson kann nichts mehr tun. Statt einer App,
// in der Knöpfe scheinbar noch gehen, erscheint ein Hinweis, der nicht weggeklickt werden kann.
// Die Rechtsseiten bleiben lesbar. Im Prototyp lässt sich alles zurücksetzen, um weiter auszuprobieren.

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { PauseCircle, RotateCcw, UserX } from "lucide-react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { TeamsKnopf } from "@/components/teams-knopf"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { kontoGesperrt, personVon, vollerName } from "@/lib/abfragen"
import { relativeZeit } from "@/lib/dates"
import { allesLoeschen, useBereit } from "@/lib/prototype-store"

const rechtsseiten = ["/datenschutz", "/cookies", "/impressum"]

export function KontoSperre() {
  const { ich, pathname, daten, persona } = useAnsicht()
  const bereit = useBereit()
  const router = useRouter()
  const { setTheme } = useTheme()
  if (!bereit || !kontoGesperrt(daten, ich) || rechtsseiten.includes(pathname)) return null
  const pause = persona.person.status === "pausiert" ? persona.person.pause : undefined
  const kontakt = daten.plattform.kontakt
  // Pausiert (vom Plattform-Admin, mit Begründung): Das Konto ruht nur. Die Person liest den Grund und wen sie fragen kann.
  if (persona.person.status === "pausiert") {
    return (
      <Dialog open>
        <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()} className="sm:max-w-md">
          <DialogHeader>
            <span className="mb-1 flex size-12 items-center justify-center rounded-[14px] bg-butter text-achtung-text dark:bg-vertieft" aria-hidden="true">
              <PauseCircle className="size-6" />
            </span>
            <DialogTitle className="font-heading text-h2">Dieses Konto ist pausiert</DialogTitle>
            <DialogDescription>
              Das Konto von {persona.name} ruht gerade. Solange kannst du nichts buchen, schreiben oder ändern, und andere sehen dich nicht.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-1 rounded-tile bg-vertieft p-3.5 text-small">
            <p className="text-label text-muted-foreground uppercase">Grund</p>
            <p className="break-words">{pause?.grund ?? "Es wurde kein Grund angegeben."}</p>
            {pause ? (
              <p className="text-xs text-muted-foreground">
                {vollerName(personVon(daten, pause.von))}, {relativeZeit(pause.am, daten.heute)}
              </p>
            ) : null}
          </div>
          <p className="text-small text-muted-foreground">
            Wenn du dazu etwas sagen möchtest, schreib {kontakt.name} ({kontakt.klasse}) in Teams.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <TeamsKnopf email={kontakt.email} name={kontakt.name} text="Hallo, mein Konto auf der Nachhilfe-Seite ist pausiert. Können wir kurz reden?" />
            {/* Nur im Prototyp: zurück zum Plattform-Admin, der die Pause wieder beenden kann */}
            <Button asChild variant="outline">
              <Link href="/plattform/personen">Zum Plattform-Admin</Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <Dialog open>
      <DialogContent showCloseButton={false} onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()} className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-1 flex size-12 items-center justify-center rounded-[14px] bg-rosa text-schlecht-text dark:bg-vertieft" aria-hidden="true">
            <UserX className="size-6" />
          </span>
          <DialogTitle className="font-heading text-h2">Dieses Konto ist gesperrt</DialogTitle>
          <DialogDescription>
            Das Konto von {persona.name} wurde auf Wunsch gelöscht: Es ist sofort gesperrt und wird nach 30 Tagen endgültig entfernt. Termine sind abgesagt, Kursplätze freigegeben.
          </DialogDescription>
        </DialogHeader>
        <p className="text-small text-muted-foreground">Im Prototyp kannst du alles auf den Anfang zurücksetzen und weiter ausprobieren.</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button
            onClick={() => {
              setTheme("system")
              allesLoeschen()
              router.push("/willkommen")
            }}
          >
            <RotateCcw />
            Prototyp zurücksetzen
          </Button>
          <Button asChild variant="outline">
            <Link href="/datenschutz#rechte">Was gelöscht wird</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
