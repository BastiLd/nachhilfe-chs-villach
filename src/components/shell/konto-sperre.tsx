"use client"

// Gesperrtes Konto (nach einer erledigten Löschung): Die Testperson kann nichts mehr tun. Statt einer App,
// in der Knöpfe scheinbar noch gehen, erscheint ein Hinweis, der nicht weggeklickt werden kann.
// Die Rechtsseiten bleiben lesbar. Im Prototyp lässt sich alles zurücksetzen, um weiter auszuprobieren.

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { RotateCcw, UserX } from "lucide-react"

import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { kontoGesperrt } from "@/lib/abfragen"
import { allesLoeschen, useBereit } from "@/lib/prototype-store"

const rechtsseiten = ["/datenschutz", "/cookies", "/impressum"]

export function KontoSperre() {
  const { ich, pathname, daten, persona } = useAnsicht()
  const bereit = useBereit()
  const router = useRouter()
  const { setTheme } = useTheme()
  if (!bereit || !kontoGesperrt(daten, ich) || rechtsseiten.includes(pathname)) return null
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
