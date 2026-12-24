"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { AnimatePresence, motion } from "motion/react"
import { Bell, CheckCheck, CircleQuestionMark, Languages, LogOut, Palette, Smartphone, Sparkles, Trash2, UserRoundCog } from "lucide-react"
import { toast } from "sonner"

import { kreisWechsel } from "@/components/bewegung/kreis-wechsel"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { ViewAsSwitcher } from "@/components/shell/view-as-switcher"
import { ECHT } from "@/lib/fassung"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { benachrichtigungText } from "@/lib/abfragen"
import { glocke } from "@/lib/funktionen"
import { alleBenachrichtigungenGelesen, benachrichtigungGelesen } from "@/lib/aktionen"
import { relativeZeit } from "@/lib/dates"
import { abmelden as abmeldenAusSchloss, allesLoeschen, useAngemeldet, useBereit } from "@/lib/prototype-store"
import { OEFFENTLICH } from "@/lib/schloss"
import { cn } from "@/lib/utils"

export function AppHeader() {
  const { persona } = useAnsicht()

  return (
    <header data-kopf="" className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-1.5 border-b border-linie/80 bg-background/85 px-2 backdrop-blur-md sm:gap-2 sm:px-3 md:h-kopf md:px-rand">
      {/* Am Handy öffnet dieser Knopf das ganze Menü, für jede Rolle */}
      <SidebarTrigger className="size-10 md:-ml-1 md:size-9" />
      <div className="flex min-w-0 flex-1 items-center gap-3 md:ml-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={persona.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="truncate font-heading text-h3 md:text-h2"
          >
            <span className="max-lg:hidden">Willkommen, {persona.anrede}!</span>
            {/* Schmal: nur der Name, damit er nicht zu „Hallo, L…“ abgeschnitten wird */}
            <span className="lg:hidden">{persona.anrede}</span>
          </motion.p>
        </AnimatePresence>
        <span className="hidden rounded-[8px] bg-marke-hell px-3 py-1 text-label whitespace-nowrap text-marke-tief uppercase xl:inline-flex">{persona.rolleLabel}</span>
      </div>
      {/* „Ansicht als …“ arbeitet mit Testpersonen: Die gibt es in der echten App nicht */}
      {ECHT ? null : <ViewAsSwitcher />}
      <NotificationMenu />
      <UserMenu />
    </header>
  )
}

function NotificationMenu() {
  const { ich, daten } = useAnsicht()
  // Ohne Hinweise zu ausgeblendeten Funktionen (z. B. Förderkurse): Die führten ins Leere
  const alle = glocke(daten, ich)
  const liste = alle.slice(0, 8)
  // Der Zähler erscheint erst, wenn der Browser den gespeicherten Stand kennt (kein Umspringen nach dem Laden)
  const bereit = useBereit()
  const neu = bereit ? alle.filter((n) => !n.gelesen).length : 0

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-tour="glocke" aria-label={neu ? `Benachrichtigungen, ${neu} neu` : "Benachrichtigungen"}>
          {/* Solange etwas ungelesen ist, läutet die Glocke alle paar Sekunden kurz */}
          <Bell className={cn("size-5 origin-[50%_10%]", neu > 0 && "motion-safe:animate-[glocke_5s_ease-in-out_1.2s_infinite]")} />
          <AnimatePresence>
            {neu ? (
              <motion.span
                key="zaehler"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 20 }}
                className="absolute top-0.5 right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-[6px] bg-gefahr px-1 text-[0.65rem] font-bold text-white tabular-nums ring-2 ring-background"
              >
                {neu}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-1rem))] rounded-tile p-2">
        <DropdownMenuLabel className="px-2 py-1.5 font-heading text-h3 font-bold text-foreground">Benachrichtigungen</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {liste.length ? (
          <DropdownMenuGroup>
            {liste.map((n) => (
              <DropdownMenuItem key={n.id} asChild className="items-start gap-3 rounded-lg py-2">
                <Link href={n.href} onClick={() => benachrichtigungGelesen(n.id)}>
                  <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-[3px] ${n.gelesen ? "bg-transparent" : "bg-primary"}`} />
                  <span className="grid grid-cols-1 gap-0.5">
                    <span className={n.gelesen ? "text-muted-foreground" : "font-semibold"}>
                      {benachrichtigungText(daten, n.text, ich)}
                      {n.gelesen ? null : <span className="sr-only"> (neu)</span>}
                    </span>
                    <span className="text-xs text-muted-foreground">{relativeZeit(n.zeit, daten.heute)}</span>
                  </span>
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ) : (
          <p className="px-2 py-6 text-center text-small text-muted-foreground">Noch keine Benachrichtigungen.</p>
        )}
        {neu ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="justify-center rounded-lg font-bold text-primary" onSelect={() => alleBenachrichtigungenGelesen(ich)}>
              <CheckCheck />
              Alle als gelesen markieren
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UserMenu() {
  const { theme, setTheme } = useTheme()
  // Die eigene Figur liegt im Browser: Bis er übernommen hat, ein ruhiger Platzhalter statt kurz der Beispiel-Figur
  const bereit = useBereit()
  const { persona, bereich, tab } = useAnsicht()
  const router = useRouter()
  const [abmelden, setAbmelden] = useState(false)
  const knopf = useRef<HTMLButtonElement>(null)
  // Öffentliche Vorschau: Der Plattform-Admin hat sich mit Passwort angemeldet und kann sich hier wieder abmelden
  const angemeldet = useAngemeldet()
  const mitAnmeldung = OEFFENTLICH && angemeldet

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={knopf} variant="ghost" size="icon-lg" className="rounded-[14px] p-0" aria-label="Konto-Menü öffnen">
            {bereit ? <PersonAvatar id={persona.id} /> : <span aria-hidden="true" className="size-10 rounded-[12px] bg-vertieft" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 rounded-tile p-2">
          <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
            <PersonAvatar id={persona.id} size="lg" />
            <span className="grid grid-cols-1 leading-tight">
              <span className="font-bold text-foreground">{persona.name}</span>
              <span className="text-xs text-muted-foreground">
                {persona.klasse ? `${persona.klasse} · ` : ""}
                {persona.rolleLabel}
              </span>
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {bereich === "student" && tab("/look") ? (
            <DropdownMenuItem asChild>
              <Link href="/look">
                <Palette />
                Dein Look
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <Link href="/profil">
              <UserRoundCog />
              Profil & Privatsphäre
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/hilfe">
              <CircleQuestionMark />
              Hilfe
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/willkommen">
              <Sparkles />
              Einführung noch einmal ansehen
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/app-installieren">
              <Smartphone />
              Als App installieren
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-label text-muted-foreground uppercase">Darstellung</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={(modus) => kreisWechsel(knopf.current, () => setTheme(modus))}>
            <DropdownMenuRadioItem value="light">Hell</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">Dunkel</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">Wie am Gerät</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="flex items-center gap-2 text-label text-muted-foreground uppercase">
            <Languages className="size-3.5" />
            Sprache
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup value="de">
            <DropdownMenuRadioItem value="de">Deutsch</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="en" disabled>
              English <span className="ml-auto text-xs text-muted-foreground">folgt</span>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setAbmelden(true)}>
            <LogOut />
            Abmelden
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={abmelden} onOpenChange={setAbmelden}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Abmelden</DialogTitle>
            <DialogDescription>
              {/* Öffentliche Vorschau: Nur wer sich mit Passwort angemeldet hat, liest das hier */}
              {mitAnmeldung
                ? "Du bist auf diesem Gerät angemeldet. „Abmelden“ schließt Schuladmin und Plattform-Admin wieder, alles andere bleibt. Auf einem geteilten Gerät kannst du auch alles entfernen, was der Prototyp hier gespeichert hat."
                : "Im Prototyp gibt es noch keine Anmeldung, du bist als Testperson unterwegs. In der echten App meldest du dich hier vom Schulkonto ab. Auf einem geteilten Gerät kannst du jetzt alles entfernen, was der Prototyp hier gespeichert hat."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAbmelden(false)}>
              Zurück
            </Button>
            {mitAnmeldung ? (
              <Button
                onClick={() => {
                  setAbmelden(false)
                  // Erst wegleiten, dann abmelden: Die offene Seite bleibt stehen, bis die Startseite da ist (shell/sperre.tsx)
                  router.push("/")
                  abmeldenAusSchloss()
                  toast.success("Abgemeldet")
                }}
              >
                <LogOut />
                Abmelden
              </Button>
            ) : null}
            <Button
              variant="gefahr"
              onClick={() => {
                // Reihenfolge: setTheme schreibt „theme“ in den Speicher, allesLoeschen entfernt danach alles
                setTheme("system")
                allesLoeschen()
                setAbmelden(false)
                toast.success("Alles auf diesem Gerät gelöscht", { description: "Der Prototyp ist wieder im Anfangszustand." })
                router.push("/willkommen")
              }}
            >
              <Trash2 />
              Alles auf diesem Gerät löschen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
