import Link from "next/link"
import { ArrowLeft, Search } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { SchildFigur } from "@/components/schild-figur"
import { Button } from "@/components/ui/button"
import { standardAvatar } from "@/lib/avatar"
import { appConfig } from "@/lib/config"

/**
 * Inhalt der 404-Seite: ohne App-Hülle, mit Wegen zurück. Dieselbe Seite zeigt die öffentliche Vorschau auch für
 * gesperrte Bereiche (shell/sperre.tsx), damit sie sich nicht von einer Adresse unterscheiden, die es nicht gibt.
 */
export function NichtGefunden() {
  return (
    <main data-schild-buehne="" className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <span aria-hidden="true" className="kariert absolute inset-0 -z-10" />
      <Link href="/" className="flex items-center gap-2 rounded-[10px] px-2 py-1 font-heading text-h3 transition-colors hover:bg-muted">
        <AppLogo className="size-9" />
        {appConfig.appName}
      </Link>
      <SchildFigur config={{ ...standardAvatar, gesicht: "staunend", frisur: "locken", haarfarbe: 3, oberteil: "hoodie", oberteilfarbe: 1 }} text="404" farbe="lila" className="text-[1.3rem] sm:text-[1.6rem]" />
      <div className="grid grid-cols-1 gap-2">
        {/* Sichtbar steht die Zahl auf dem Schild der Figur */}
        <p className="sr-only">Fehler 404</p>
        <h1 className="font-heading text-h1">Diese Seite gibt es nicht</h1>
        <p className="mx-auto max-w-md text-muted-foreground">Vielleicht ein Tippfehler in der Adresse, oder die Seite ist umgezogen. Von hier kommst du wieder weiter.</p>
      </div>
      <div className="flex w-full flex-col justify-center gap-2 max-sm:max-w-64 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/">
            <ArrowLeft />
            Zur Startseite
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/tutoren">
            <Search />
            Tutoren finden
          </Link>
        </Button>
      </div>
    </main>
  )
}
