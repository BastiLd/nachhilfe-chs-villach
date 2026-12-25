"use client"

// „Als App installieren“: Schritt für Schritt mit Bildern, für genau das Gerät, auf dem man gerade ist.
//
// Die Seite erkennt iPhone/iPad, Android und Computer und zeigt nur die passende Anleitung (umschalten geht).
// Erlaubt der Browser das direkte Installieren (Chrome und Edge auf Android und am Computer), gibt es dazu einen Knopf.
// Installieren ist freiwillig: Im Browser geht alles genauso.
//
// Bilder: Für iPhone und Android gibt es echte Screenshots (public/anleitung/*.webp), der pulsierende Ring (`zeiger`,
// in Prozent von links/oben) liegt über der Stelle zum Antippen. Auf dem Bild des iPhone-Home-Bildschirms sind alle
// anderen Apps unscharf gemacht; die Android-Bilder stammen aus dem Emulator von Android Studio (Pixel 9, Chrome).
// Für den Computer zeichnet die App das Browserfenster selbst und zeigt darin ein echtes Bild der Startseite
// (computer-bild.tsx).

import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { Check, Download, MonitorSmartphone, Share, Smartphone } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { Hinweis, Segmente } from "@/components/bausteine"
import { ComputerBild, type ComputerLage } from "@/components/installieren/computer-bild"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

export type Geraet = "ios" | "android" | "computer"

type Schritt = { titel: string; text: string } & (
  | {
      /** Dateiname ohne Endung in public/anleitung/, z. B. „ios-1-teilen“ (die Datei heißt dann ios-1-teilen.webp) */
      bild: string
      /** Wohin der Ring auf dem Screenshot zeigt (Prozent von links und oben) */
      zeiger: { x: number; y: number }
    }
  | { computer: ComputerLage }
)

export const ANLEITUNG: Record<Geraet, { name: string; browser: string; schritte: Schritt[] }> = {
  ios: {
    name: "iPhone & iPad",
    browser: "Safari oder Chrome",
    schritte: [
      { bild: "ios-1-teilen", titel: "Auf „Teilen“ tippen", text: "Das Quadrat mit dem Pfeil nach oben. Es sitzt neben der Adresse oder unten in der Leiste.", zeiger: { x: 6.6, y: 8.6 } },
      { bild: "ios-2-mehr", titel: "„Mehr anzeigen“ tippen", text: "Damit klappt die ganze Liste auf. Steht „Zum Home-Bildschirm“ schon da, überspring den Schritt.", zeiger: { x: 82.6, y: 41.2 } },
      { bild: "ios-3-liste", titel: "„Zum Home-Bildschirm“ wählen", text: "In der Liste etwas nach unten wischen, dann antippen.", zeiger: { x: 13, y: 79.4 } },
      { bild: "ios-4-hinzufuegen", titel: "„Hinzufügen“ tippen", text: "Oben rechts. Den Namen kannst du so lassen, „Als Web-App öffnen“ bleibt an.", zeiger: { x: 79, y: 10.8 } },
      { bild: "ios-5-fertig", titel: "Fertig!", text: "Die Nachhilfe-App liegt jetzt bei deinen anderen Apps.", zeiger: { x: 59.4, y: 48.5 } },
    ],
  },
  android: {
    name: "Android",
    browser: "Chrome",
    schritte: [
      { bild: "android-1-menue", titel: "Auf die drei Punkte tippen", text: "Ganz oben rechts neben der Adresse.", zeiger: { x: 94.2, y: 8.9 } },
      { bild: "android-2-liste", titel: "„Installieren und Verknüpfung erstellen“", text: "Fast ganz unten im Menü. In älteren Versionen heißt es „App installieren“ oder „Zum Startbildschirm hinzufügen“.", zeiger: { x: 22, y: 87.2 } },
      { bild: "android-3-installieren", titel: "„Installieren“ wählen", text: "Der obere der beiden Einträge.", zeiger: { x: 30, y: 83.5 } },
      { bild: "android-4-bestaetigen", titel: "Noch einmal „Installieren“", text: "Chrome fragt zur Sicherheit nach.", zeiger: { x: 82.9, y: 63.1 } },
      { bild: "android-5-startbildschirm", titel: "„Zum Startbildschirm hinzufügen“", text: "Unten rechts. Du kannst das Symbol auch selbst an eine Stelle ziehen.", zeiger: { x: 65.2, y: 93.1 } },
      { bild: "android-6-fertig", titel: "Fertig!", text: "Die Nachhilfe-App liegt jetzt auf deinem Startbildschirm.", zeiger: { x: 14.6, y: 11.2 } },
    ],
  },
  computer: {
    name: "Computer",
    browser: "Chrome oder Edge",
    schritte: [
      { computer: "symbol", titel: "Auf das Installieren-Symbol klicken", text: "Rechts in der Adresszeile: ein Bildschirm mit Pfeil. Oder im Menü (⋮) „Nachhilfe installieren“." },
      { computer: "frage", titel: "„Installieren“ klicken", text: "Der Browser fragt zur Sicherheit nach." },
      { computer: "fertig", titel: "Fertig!", text: "Die App öffnet sich in einem eigenen Fenster. Mit einem Rechtsklick auf ihr Symbol heftest du sie an die Taskleiste." },
    ],
  },
}

// ---------------------------------------------------------------------------
// Gerät erkennen
// ---------------------------------------------------------------------------

type InstallEreignis = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

/** Welches Gerät ist das, ist die App schon installiert, und in welchem Browser sind wir am iPhone? */
export function useGeraet() {
  const [lage, setLage] = useState<{ geraet: Geraet; installiert: boolean; iosAndererBrowser: boolean } | null>(null)
  const [install, setInstall] = useState<InstallEreignis | null>(null)
  useEffect(() => {
    const ua = navigator.userAgent
    const nav = navigator as Navigator & { standalone?: boolean }
    // iPads geben sich als Mac aus: Dann verrät der Touchscreen das Gerät
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    const android = /Android/.test(ua)
    const installiert = window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true
    const erkannt = { geraet: (ios ? "ios" : android ? "android" : "computer") as Geraet, installiert, iosAndererBrowser: ios && /CriOS|FxiOS|EdgiOS/.test(ua) }
    // Der Browser meldet, dass er die App direkt installieren kann (nur Chrome und Edge)
    const merken = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallEreignis)
    }
    const fertig = () => setLage((l) => (l ? { ...l, installiert: true } : l))
    window.addEventListener("beforeinstallprompt", merken)
    window.addEventListener("appinstalled", fertig)
    // Erst nach dem Laden bekannt (der Server kennt das Gerät nicht)
    const t = window.setTimeout(() => setLage(erkannt), 0)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener("beforeinstallprompt", merken)
      window.removeEventListener("appinstalled", fertig)
    }
  }, [])
  return {
    lage,
    /** Direkt installieren, wenn der Browser es anbietet. Gibt zurück, ob installiert wurde. */
    installieren: install
      ? async () => {
          await install.prompt()
          const { outcome } = await install.userChoice
          setInstall(null)
          return outcome === "accepted"
        }
      : null,
  }
}

// ---------------------------------------------------------------------------
// Die Anleitung
// ---------------------------------------------------------------------------

/**
 * `kompakt`: für die Begrüßung (ein Schritt auf einmal, zum Durchtippen). Sonst alle Schritte nebeneinander.
 * `hell`: Die Begrüßung ist immer hell, auch im dunklen Design.
 */
export function InstallAnleitung({ kompakt = false, className }: { kompakt?: boolean; className?: string }) {
  const { lage, installieren } = useGeraet()
  const [gewaehlt, setGewaehlt] = useState<Geraet | null>(null)
  const [nr, setNr] = useState(0)
  const [erledigt, setErledigt] = useState(false)
  const geraet = gewaehlt ?? lage?.geraet ?? "ios"
  const a = ANLEITUNG[geraet]
  const schritt = a.schritte[Math.min(nr, a.schritte.length - 1)]

  if (lage?.installiert || erledigt) {
    return (
      <div className={cn("flex items-center gap-3 rounded-tile bg-minze/70 p-4", className)}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-card text-gut-text">
          <Check className="size-6" strokeWidth={3} aria-hidden="true" />
        </span>
        <div>
          <p className="font-bold">Die App ist installiert</p>
          <p className="text-small text-tinte/75 dark:text-foreground/75">Du findest sie bei deinen anderen Apps.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("grid grid-cols-1 gap-4", className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Segmente
          label="Gerät wählen"
          aktiv={geraet}
          onChange={(g) => {
            setGewaehlt(g)
            setNr(0)
          }}
          werte={(Object.keys(ANLEITUNG) as Geraet[]).map((g) => ({ key: g, label: ANLEITUNG[g].name }))}
        />
        {lage && !gewaehlt ? (
          <p className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Smartphone className="size-3.5" aria-hidden="true" />
            erkannt: {a.name}
          </p>
        ) : null}
      </div>

      {installieren && geraet !== "ios" ? (
        <div className="flex flex-col gap-3 rounded-tile bg-marke-hell/80 p-4 ring-1 ring-marke/30 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-small">
            <AppLogo className="size-11" />
            <span>
              <b>Dein Browser kann das direkt.</b> Ein {geraet === "computer" ? "Klick" : "Tipp"} genügt, die Schritte unten brauchst du dann nicht.
            </span>
          </p>
          <Button
            onClick={async () => {
              if (await installieren()) setErledigt(true)
            }}
          >
            <Download />
            Jetzt installieren
          </Button>
        </div>
      ) : null}

      {geraet === "ios" && lage && !lage.iosAndererBrowser ? (
        <Hinweis art="achtung">
          <p>
            Die Bilder zeigen einen anderen Browser als Safari. In Safari sitzt „Teilen“ <b>unten in der Leiste</b> (manchmal hinter „…“). Der Rest ist gleich.
          </p>
        </Hinweis>
      ) : null}

      {kompakt ? (
        <div className={cn("grid items-center gap-4", "computer" in schritt ? "grid-cols-1" : "grid-cols-[auto_1fr]")}>
          <SchrittBild schritt={schritt} className={"computer" in schritt ? undefined : "w-32 sm:w-36"} />
          <div className="grid min-w-0 grid-cols-1 gap-2">
            <p className="text-label text-muted-foreground uppercase">
              Schritt {nr + 1} von {a.schritte.length} · {a.browser}
            </p>
            <p className="font-heading text-h3">{schritt.titel}</p>
            <p className="text-small text-tinte/80 dark:text-foreground/80">{schritt.text}</p>
            {/* Am schmalen Handy neben dem Bild rutscht „Nächster Schritt“ unter „Zurück“, statt aus der Karte zu ragen */}
            <div className="flex flex-wrap gap-2 pt-1">
              {/* Eigener Name: In der Begrüßung gibt es darunter noch ein „Zurück“ für die ganzen Schritte */}
              <Button size="sm" variant="outline" disabled={nr === 0} onClick={() => setNr((n) => n - 1)} aria-label="Zurück zum vorherigen Schritt der Anleitung">
                Zurück
              </Button>
              <Button size="sm" disabled={nr >= a.schritte.length - 1} onClick={() => setNr((n) => n + 1)}>
                Nächster Schritt
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <ol className={cn("grid gap-4", geraet === "computer" ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : a.schritte.length > 5 ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5")}>
          {a.schritte.map((s, i) => (
            // Bleibt am Handy der letzte Schritt allein in seiner Zeile, nimmt er beide Spalten: links das Bild, rechts der Text
            <li
              key={s.titel}
              data-neigung=""
              className={cn("group/schritt grid grid-cols-1 content-start gap-4 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70", geraet !== "computer" && "max-sm:last:odd:col-span-2 max-sm:last:odd:grid-cols-2 max-sm:last:odd:items-center")}
            >
              <SchrittBild schritt={s} className={geraet === "computer" ? undefined : "mx-auto w-full max-w-[11rem]"} />
              <div className="grid grid-cols-1 gap-1">
                <p className="text-label text-marke uppercase dark:text-marke-tief">Schritt {i + 1}</p>
                <h2 className="font-heading text-h3 text-balance">{s.titel}</h2>
                <p className="text-small text-muted-foreground">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {geraet === "ios" ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Share className="size-4 shrink-0" aria-hidden="true" />
          So sieht „Teilen“ aus. Am iPad ist es oben rechts.
        </p>
      ) : geraet === "computer" ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <MonitorSmartphone className="size-4 shrink-0" aria-hidden="true" />
          In Firefox und Safari am Computer gibt es kein Installieren: Leg dir dort einfach ein Lesezeichen an.
        </p>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bild eines Schritts: Screenshot vom Handy mit Ring, oder das gezeichnete Browserfenster
// ---------------------------------------------------------------------------

function SchrittBild({ schritt, className }: { schritt: Schritt; className?: string }) {
  const ruhig = useWenigerBewegung()
  if ("computer" in schritt) return <ComputerBild lage={schritt.computer} ruhig={ruhig} className={className} />
  return (
    // Der Ring liegt über dem Bild, nicht darin: So wird er am Rand nicht abgeschnitten (z. B. „Teilen“ ganz links)
    <div className={cn("relative", className)}>
      <div data-ohne-licht="" className="overflow-hidden rounded-[18px] ring-2 ring-tinte/80 dark:ring-foreground/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${process.env.NEXT_PUBLIC_BASIS ?? ""}/anleitung/${schritt.bild}.webp`} alt={`Bildschirmfoto: ${schritt.titel}`} className="block h-auto w-full" loading="lazy" />
      </div>
      <span className="absolute size-0" style={{ left: `${schritt.zeiger.x}%`, top: `${schritt.zeiger.y}%` }}>
        <motion.span
          aria-hidden="true"
          className="absolute -top-5 -left-5 size-10 rounded-full bg-cta/15 ring-4 ring-cta"
          animate={ruhig ? undefined : { scale: [1, 1.25, 1], opacity: [1, 0.55, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      </span>
    </div>
  )
}
