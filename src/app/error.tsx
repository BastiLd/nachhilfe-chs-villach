"use client"

import Link from "next/link"
import { RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { allesLoeschen } from "@/lib/prototype-store"

/** Fehlerseite: zeigt keinen Fehlertext aus dem Programm, bietet aber klare Wege weiter */
export default function Fehler({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 py-10 text-center">
      <p className="text-label text-marke-tief uppercase">Etwas ist schiefgelaufen</p>
      <h1 className="font-heading text-h1">Diese Seite konnte nicht geladen werden</h1>
      <p className="max-w-md text-muted-foreground">
        Versuch es noch einmal. Hilft das nicht, kannst du die im Browser gespeicherten Prototyp-Daten zurücksetzen: Dann ist alles wieder im Anfangszustand.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button size="lg" onClick={() => retry()}>
          <RotateCw />
          Noch einmal versuchen
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => {
            allesLoeschen()
            retry()
          }}
        >
          Prototyp zurücksetzen
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/">Zur Startseite</Link>
        </Button>
      </div>
    </main>
  )
}
