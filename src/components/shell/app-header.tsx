"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { AnimatePresence, motion } from "motion/react"
import { Bell, CheckCheck, CircleQuestionMark, LogOut, MonitorSmartphone, Moon, Palette, Smartphone, Sparkles, Sun, Trash2, UserRoundCog } from "lucide-react"
import { toast } from "sonner"

import { BenachrichtigungSymbol } from "@/components/benachrichtigung-symbol"
import { kreisWechsel } from "@/components/bewegung/kreis-wechsel"
import { PersonAvatar } from "@/components/person-avatar"
import { SchildFigur } from "@/components/schild-figur"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { ViewAsSwitcher } from "@/components/shell/view-as-switcher"
import { KartenBild } from "@/components/tutors/karten-bild"
import { ECHT } from "@/lib/fassung"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSegment,
  DropdownMenuSegmente,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { benachrichtigungText } from "@/lib/abfragen"
import { glocke } from "@/lib/funktionen"
import { alleBenachrichtigungenGelesen, benachrichtigungGelesen } from "@/lib/aktionen"
import { hintergrundFarbe } from "@/lib/avatar"
import { relativeZeit } from "@/lib/dates"
import { abmelden as abmeldenAusSchloss, allesLoeschen, useAngemeldet, useAvatar, useBereit } from "@/lib/prototype-store"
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
  const figur = useAvatar(ich)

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
      <DropdownMenuContent align="end" className="w-[min(23rem,calc(100vw-1rem))] p-2">
        <div className="flex items-center justify-between gap-3 px-2 pt-1.5 pb-2.5">
          <DropdownMenuLabel className="p-0 font-heading text-h3 font-bold text-foreground">Benachrichtigungen</DropdownMenuLabel>
          {neu ? <span className="springt-auf rounded-[8px] bg-gefahr px-2 py-0.5 text-xs font-bold text-white tabular-nums">{neu} neu</span> : null}
        </div>
        {liste.length ? (
          <DropdownMenuGroup className="grid grid-cols-1 gap-1">
            {liste.map((n) => (
              <DropdownMenuItem key={n.id} asChild className={cn("items-start gap-3 rounded-[12px] px-2 py-2.5", !n.gelesen && "bg-marke-hell/60")}>
                <Link href={n.href} onClick={() => benachrichtigungGelesen(n.id)}>
                  {/* Das Zeichen links zeigt auf einen Blick, worum es geht. Neues ist hinterlegt und hat rechts einen Punkt. */}
                  <BenachrichtigungSymbol art={n.art} />
                  <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5 self-center">
                    <span className={cn("leading-snug", n.gelesen ? "text-muted-foreground" : "font-semibold")}>
                      {benachrichtigungText(daten, n.text, ich)}
                      {n.gelesen ? null : <span className="sr-only"> (neu)</span>}
                    </span>
                    <span className="text-xs text-muted-foreground">{relativeZeit(n.zeit, daten.heute)}</span>
                  </span>
                  {n.gelesen ? null : <span aria-hidden="true" className="mt-3 size-2.5 shrink-0 rounded-[4px] bg-primary" />}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ) : (
          <div className="grid justify-items-center gap-1 px-4 pt-1 pb-4 text-center">
            <SchildFigur config={figur} icon={Bell} farbe="butter" className="text-[0.72rem]" />
            <p className="font-bold">Noch nichts Neues</p>
            <p className="text-small text-muted-foreground">Sobald sich etwas tut, läutet oben die Glocke.</p>
          </div>
        )}
        {neu ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="justify-center font-bold text-primary dark:text-marke-tief" onSelect={() => alleBenachrichtigungenGelesen(ich)}>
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
  const figur = useAvatar(persona.id)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button ref={knopf} variant="ghost" size="icon-lg" className="rounded-[14px] p-0" aria-label="Konto-Menü öffnen">
            {bereit ? <PersonAvatar id={persona.id} /> : <span aria-hidden="true" className="size-10 rounded-[12px] bg-vertieft" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72 p-2">
          {/* Oben ein Band in der eigenen Farbe mit der winkenden Figur, bis an die Kanten des Menüs */}
          <DropdownMenuLabel
            className="-mx-2 -mt-2 mb-2 flex h-24 items-stretch gap-2.5 overflow-hidden p-0 pr-3 pl-2.5 font-normal shadow-[inset_0_-3px_0_rgb(34_48_63/0.07)]"
            style={{ backgroundColor: hintergrundFarbe[figur.hintergrund] }}
          >
            <span aria-hidden="true" className="relative w-20 shrink-0">
              <KartenBild tutorId={persona.id} />
            </span>
            <span className="grid min-w-0 grid-cols-1 content-center gap-0.5 leading-tight">
              <span className="font-heading text-[1.0625rem] font-bold break-words text-foreground">{persona.name}</span>
              <span className="text-xs font-medium text-foreground/80">
                {persona.klasse ? `${persona.klasse} · ` : ""}
                {persona.rolleLabel}
              </span>
            </span>
          </DropdownMenuLabel>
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
          <DropdownMenuSegmente aria-label="Darstellung" value={theme ?? "system"} onValueChange={(modus) => kreisWechsel(knopf.current, () => setTheme(modus))}>
            <DropdownMenuSegment value="light">
              <Sun />
              Hell
            </DropdownMenuSegment>
            <DropdownMenuSegment value="dark">
              <Moon />
              Dunkel
            </DropdownMenuSegment>
            <DropdownMenuSegment value="system" aria-label="Wie am Gerät">
              <MonitorSmartphone />
              Gerät
            </DropdownMenuSegment>
          </DropdownMenuSegmente>
          <DropdownMenuLabel className="mt-2 text-label text-muted-foreground uppercase">Sprache</DropdownMenuLabel>
          <DropdownMenuSegmente aria-label="Sprache" value="de">
            <DropdownMenuSegment value="de">Deutsch</DropdownMenuSegment>
            <DropdownMenuSegment value="en" disabled>
              English (folgt)
            </DropdownMenuSegment>
          </DropdownMenuSegmente>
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
