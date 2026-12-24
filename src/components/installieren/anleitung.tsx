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
// Wo noch ein Screenshot fehlt (Computer), zeichnet die App ein Platzhalter-Bild:
// ein vereinfachtes Handy, die Stelle zum Antippen ist markiert. Neue Screenshots kommen nach public/anleitung/
// und werden unten in `ECHTE_BILDER` eingetragen.

import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { Check, Download, MonitorSmartphone, Share, Smartphone } from "lucide-react"

import { Segmente } from "@/components/bausteine"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

export type Geraet = "ios" | "android" | "computer"

type PlatzhalterArt = "ios-teilen" | "ios-liste" | "ios-hinzufuegen" | "home" | "android-menue" | "android-liste" | "android-dialog" | "computer-leiste" | "computer-dialog"

type Schritt = {
  /** Dateiname ohne Endung in public/anleitung/, z. B. „ios-1-teilen“ (die Datei heißt dann ios-1-teilen.webp) */
  bild: string
  platzhalter: PlatzhalterArt
  titel: string
  text: string
  /** Wohin der Pfeil auf einem echten Screenshot zeigt (Prozent von links und oben) */
  zeiger: { x: number; y: number }
}

/**
 * Echte Screenshots, die schon in public/anleitung/ liegen (Name ohne „.png“). Solange ein Name hier fehlt,
 * zeichnet die App das Platzhalter-Bild.
 */
export const ECHTE_BILDER: string[] = [
  "ios-1-teilen", "ios-2-mehr", "ios-3-liste", "ios-4-hinzufuegen", "ios-5-fertig",
  "android-1-menue", "android-2-liste", "android-3-installieren", "android-4-bestaetigen", "android-5-startbildschirm", "android-6-fertig",
]

export const ANLEITUNG: Record<Geraet, { name: string; browser: string; schritte: Schritt[] }> = {
  ios: {
    name: "iPhone & iPad",
    browser: "Safari oder Chrome",
    schritte: [
      { bild: "ios-1-teilen", platzhalter: "ios-teilen", titel: "Auf „Teilen“ tippen", text: "Das Quadrat mit dem Pfeil nach oben. Es sitzt neben der Adresse oder unten in der Leiste.", zeiger: { x: 6.6, y: 8.6 } },
      { bild: "ios-2-mehr", platzhalter: "ios-liste", titel: "„Mehr anzeigen“ tippen", text: "Damit klappt die ganze Liste auf. Steht „Zum Home-Bildschirm“ schon da, überspring den Schritt.", zeiger: { x: 82.6, y: 41.2 } },
      { bild: "ios-3-liste", platzhalter: "ios-liste", titel: "„Zum Home-Bildschirm“ wählen", text: "In der Liste etwas nach unten wischen, dann antippen.", zeiger: { x: 13, y: 79.4 } },
      { bild: "ios-4-hinzufuegen", platzhalter: "ios-hinzufuegen", titel: "„Hinzufügen“ tippen", text: "Oben rechts. Den Namen kannst du so lassen, „Als Web-App öffnen“ bleibt an.", zeiger: { x: 79, y: 10.8 } },
      { bild: "ios-5-fertig", platzhalter: "home", titel: "Fertig!", text: "Die Nachhilfe-App liegt jetzt bei deinen anderen Apps.", zeiger: { x: 59.4, y: 48.5 } },
    ],
  },
  android: {
    name: "Android",
    browser: "Chrome",
    schritte: [
      { bild: "android-1-menue", platzhalter: "android-menue", titel: "Auf die drei Punkte tippen", text: "Ganz oben rechts neben der Adresse.", zeiger: { x: 94.2, y: 8.9 } },
      { bild: "android-2-liste", platzhalter: "android-liste", titel: "„Installieren und Verknüpfung erstellen“", text: "Fast ganz unten im Menü. In älteren Versionen heißt es „App installieren“ oder „Zum Startbildschirm hinzufügen“.", zeiger: { x: 22, y: 87.2 } },
      { bild: "android-3-installieren", platzhalter: "android-liste", titel: "„Installieren“ wählen", text: "Der obere der beiden Einträge.", zeiger: { x: 30, y: 83.5 } },
      { bild: "android-4-bestaetigen", platzhalter: "android-dialog", titel: "Noch einmal „Installieren“", text: "Chrome fragt zur Sicherheit nach.", zeiger: { x: 82.9, y: 63.1 } },
      { bild: "android-5-startbildschirm", platzhalter: "android-dialog", titel: "„Zum Startbildschirm hinzufügen“", text: "Unten rechts. Du kannst das Symbol auch selbst an eine Stelle ziehen.", zeiger: { x: 65.2, y: 93.1 } },
      { bild: "android-6-fertig", platzhalter: "home", titel: "Fertig!", text: "Die Nachhilfe-App liegt jetzt auf deinem Startbildschirm.", zeiger: { x: 14.6, y: 11.2 } },
    ],
  },
  computer: {
    name: "Computer",
    browser: "Chrome oder Edge",
    schritte: [
      { bild: "computer-1-leiste", platzhalter: "computer-leiste", titel: "Auf das Installieren-Symbol klicken", text: "Rechts in der Adresszeile: ein Bildschirm mit Pfeil. Oder im Menü (⋮) „Nachhilfe installieren“.", zeiger: { x: 88, y: 12 } },
      { bild: "computer-2-dialog", platzhalter: "computer-dialog", titel: "„Installieren“ klicken", text: "Die App öffnet sich in einem eigenen Fenster und liegt in der Taskleiste.", zeiger: { x: 66, y: 46 } },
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
 * `kompakt`: für die Begrüßung (ein Schritt auf einmal, zum Durchtippen). Sonst alle Schritte untereinander.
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
          <p className="text-small">
            <b>Dein Browser kann das direkt.</b> Ein Tipp genügt, die Schritte unten brauchst du dann nicht.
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
        <p className="rounded-tile bg-butter/70 p-3 text-small">
          Die Bilder zeigen einen anderen Browser als Safari. In Safari sitzt „Teilen“ <b>unten in der Leiste</b> (manchmal hinter „…“). Der Rest ist gleich.
        </p>
      ) : null}

      {kompakt ? (
        <div className="grid grid-cols-[auto_1fr] items-center gap-4">
          <SchrittBild schritt={schritt} nr={nr + 1} className="w-32 sm:w-36" />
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
        <ol className={cn("grid grid-cols-2 gap-4", a.schritte.length > 5 ? "sm:grid-cols-3 xl:grid-cols-6" : a.schritte.length > 4 ? "sm:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-4")}>
          {a.schritte.map((s, i) => (
            <li key={s.bild} className="grid grid-cols-1 content-start gap-3 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70">
              <SchrittBild schritt={s} nr={i + 1} className="mx-auto w-full max-w-[11rem]" />
              <div className="grid grid-cols-1 gap-1">
                <p className="font-heading text-h3">
                  <span className="text-marke dark:text-marke-tief">{i + 1}.</span> {s.titel}
                </p>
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
// Bild eines Schritts: echter Screenshot mit Pfeil, sonst Platzhalter
// ---------------------------------------------------------------------------

function SchrittBild({ schritt, nr, className }: { schritt: Schritt; nr: number; className?: string }) {
  const ruhig = useWenigerBewegung()
  const echt = ECHTE_BILDER.includes(schritt.bild)
  return (
    <div className={cn("relative", className)}>
      {echt ? (
        // Der Ring liegt über dem Bild, nicht darin: So wird er am Rand nicht abgeschnitten (z. B. „Teilen“ ganz links)
        <div className="relative">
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
      ) : (
        <Platzhalter art={schritt.platzhalter} ruhig={ruhig} />
      )}
      <span className="absolute -top-2 -left-2 flex size-7 items-center justify-center rounded-full bg-tinte font-heading text-small font-extrabold text-white dark:bg-foreground dark:text-background">{nr}</span>
    </div>
  )
}

/** Markierte Stelle im Platzhalter: pulsierender Ring in der Akzentfarbe */
function Ring({ x, y, b, h, r = 6, ruhig }: { x: number; y: number; b: number; h: number; r?: number; ruhig: boolean }) {
  return (
    <motion.rect
      x={x - 3}
      y={y - 3}
      width={b + 6}
      height={h + 6}
      rx={r + 3}
      fill="none"
      stroke="var(--ds-akzent)"
      strokeWidth="3"
      animate={ruhig ? undefined : { opacity: [1, 0.35, 1] }}
      transition={{ duration: 1.3, repeat: Infinity }}
    />
  )
}

/**
 * Platzhalter-Bild: ein vereinfachtes Handy (oder Browserfenster), auf dem nur das Wichtige zu sehen ist.
 * Kein echter Screenshot: Die echten kommen nach public/anleitung/ (siehe README, „Bilder der Anleitung“).
 */
function Platzhalter({ art, ruhig }: { art: PlatzhalterArt; ruhig: boolean }) {
  const grau = "var(--ds-linie)"
  const hell = "var(--ds-vertieft)"
  const tinte = "var(--ds-tinte)"
  const karte = "var(--ds-karte)"
  const marke = "var(--ds-primaer)"
  const zeile = (y: number, b = 120) => <rect x="24" y={y} width={b} height="7" rx="3.5" fill={grau} />
  const seite = (
    <>
      <rect x="24" y="64" width="152" height="54" rx="8" fill={hell} />
      {zeile(132, 110)}
      {zeile(148, 140)}
      {zeile(164, 90)}
    </>
  )
  const appIcon = (x: number, y: number, g = 30) => (
    <g>
      <rect x={x} y={y} width={g} height={g} rx={g * 0.24} fill={marke} />
      <circle cx={x + g * 0.42} cy={y + g * 0.42} r={g * 0.2} fill="#fff" />
      <circle cx={x + g * 0.6} cy={y + g * 0.6} r={g * 0.17} fill="var(--ds-akzent)" />
    </g>
  )

  if (art === "computer-leiste" || art === "computer-dialog") {
    return (
      <svg viewBox="0 0 200 150" role="img" aria-label="Platzhalter-Bild: Browserfenster am Computer" className="block w-full">
        <rect x="2" y="2" width="196" height="146" rx="10" fill={karte} stroke={tinte} strokeWidth="2.5" />
        <rect x="2" y="2" width="196" height="26" rx="10" fill={hell} />
        <circle cx="16" cy="15" r="3.5" fill={grau} />
        <circle cx="28" cy="15" r="3.5" fill={grau} />
        <rect x="42" y="8" width="118" height="14" rx="7" fill={karte} stroke={grau} />
        <g transform="translate(170 8)">
          <rect width="16" height="14" rx="3" fill={karte} stroke={tinte} strokeWidth="1.5" />
          <path d="M8 3v6m-3-2.5 3 3 3-3" fill="none" stroke={tinte} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {art === "computer-leiste" ? <Ring x={170} y={8} b={16} h={14} r={3} ruhig={ruhig} /> : null}
        <rect x="16" y="40" width="80" height="40" rx="6" fill={hell} />
        <rect x="16" y="90" width="120" height="6" rx="3" fill={grau} />
        <rect x="16" y="104" width="90" height="6" rx="3" fill={grau} />
        {art === "computer-dialog" ? (
          <g>
            <rect x="70" y="34" width="118" height="62" rx="8" fill={karte} stroke={tinte} strokeWidth="2" />
            {appIcon(80, 44, 20)}
            <rect x="106" y="47" width="60" height="6" rx="3" fill={tinte} opacity="0.8" />
            <rect x="106" y="58" width="40" height="5" rx="2.5" fill={grau} />
            <rect x="122" y="72" width="56" height="16" rx="5" fill={marke} />
            <text x="150" y="83.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="var(--font-opensans), sans-serif">
              Installieren
            </text>
            <Ring x={122} y={72} b={56} h={16} r={5} ruhig={ruhig} />
          </g>
        ) : null}
        <text x="100" y="140" textAnchor="middle" fontSize="7" fill={tinte} opacity="0.5" fontFamily="var(--font-opensans), sans-serif">
          Platzhalter-Bild
        </text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 200 400" role="img" aria-label="Platzhalter-Bild: vereinfachtes Handy" className="block w-full">
      <rect x="3" y="3" width="194" height="394" rx="30" fill={karte} stroke={tinte} strokeWidth="5" />
      <rect x="76" y="12" width="48" height="10" rx="5" fill={tinte} />

      {art === "ios-teilen" ? (
        <>
          <rect x="24" y="36" width="152" height="18" rx="9" fill={hell} />
          {seite}
          <rect x="6" y="346" width="188" height="48" rx="0" fill={hell} />
          {[36, 68, 132, 164].map((x) => (
            <circle key={x} cx={x} cy="366" r="6" fill={grau} />
          ))}
          <g transform="translate(89 353)" fill="none" stroke={marke} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 11v11h14V11M11 16V2m-5 5 5-5 5 5" />
          </g>
          <Ring x={84} y={350} b={32} h={32} r={8} ruhig={ruhig} />
        </>
      ) : null}

      {art === "ios-liste" ? (
        <>
          <rect x="6" y="30" width="188" height="120" fill={hell} opacity="0.6" />
          <rect x="6" y="150" width="188" height="244" rx="18" fill={karte} stroke={grau} />
          <rect x="84" y="158" width="32" height="5" rx="2.5" fill={grau} />
          {appIcon(20, 176, 26)}
          <rect x="54" y="181" width="80" height="6" rx="3" fill={tinte} opacity="0.8" />
          <rect x="54" y="192" width="54" height="5" rx="2.5" fill={grau} />
          {[224, 254, 314, 344].map((y) => (
            <g key={y}>
              <rect x="18" y={y} width="164" height="24" rx="7" fill={hell} />
              <rect x="28" y={y + 9} width="80" height="6" rx="3" fill={grau} />
            </g>
          ))}
          <rect x="18" y="284" width="164" height="24" rx="7" fill={hell} />
          <text x="28" y="300" fontSize="10" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
            Zum Home-Bildschirm
          </text>
          <g transform="translate(158 289)" fill="none" stroke={tinte} strokeWidth="1.8" strokeLinecap="round">
            <rect width="14" height="14" rx="3.5" />
            <path d="M7 3.5v7M3.5 7h7" />
          </g>
          <Ring x={18} y={284} b={164} h={24} r={7} ruhig={ruhig} />
        </>
      ) : null}

      {art === "ios-hinzufuegen" ? (
        <>
          <rect x="6" y="28" width="188" height="366" fill={hell} opacity="0.5" />
          <text x="20" y="50" fontSize="9.5" fill={marke} fontFamily="var(--font-opensans), sans-serif">
            Abbrechen
          </text>
          <text x="146" y="50" fontSize="9.5" fontWeight="700" fill={marke} fontFamily="var(--font-opensans), sans-serif">
            Hinzufügen
          </text>
          <Ring x={140} y={38} b={50} h={18} r={6} ruhig={ruhig} />
          <rect x="18" y="72" width="164" height="60" rx="10" fill={karte} stroke={grau} />
          {appIcon(28, 84, 36)}
          <text x="76" y="100" fontSize="11" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
            Nachhilfe
          </text>
          <rect x="76" y="108" width="80" height="5" rx="2.5" fill={grau} />
        </>
      ) : null}

      {art === "home" ? (
        <>
          {[0, 1, 2, 3].flatMap((spalte) =>
            [0, 1, 2].map((reihe) =>
              spalte === 1 && reihe === 1 ? null : <rect key={`${spalte}-${reihe}`} x={22 + spalte * 42} y={52 + reihe * 56} width="30" height="30" rx="8" fill={hell} stroke={grau} />
            )
          )}
          {appIcon(64, 108, 30)}
          <text x="79" y="150" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
            Nachhilfe
          </text>
          <Ring x={60} y={104} b={38} h={50} r={9} ruhig={ruhig} />
          <rect x="30" y="340" width="140" height="40" rx="14" fill={hell} />
        </>
      ) : null}

      {art === "android-menue" || art === "android-liste" ? (
        <>
          <rect x="6" y="30" width="188" height="30" fill={hell} />
          <rect x="20" y="37" width="130" height="16" rx="8" fill={karte} stroke={grau} />
          {[40, 45, 50].map((y) => (
            <circle key={y} cx="178" cy={y} r="2" fill={tinte} />
          ))}
          {art === "android-menue" ? <Ring x={168} y={34} b={20} h={22} r={8} ruhig={ruhig} /> : null}
          {seite}
          {art === "android-liste" ? (
            <g>
              <rect x="62" y="56" width="128" height="250" rx="10" fill={karte} stroke={tinte} strokeWidth="1.5" />
              {[76, 106, 136, 166, 226, 256, 286].map((y) => (
                <rect key={y} x="76" y={y} width={y % 60 === 16 ? 80 : 64} height="6" rx="3" fill={grau} />
              ))}
              <rect x="68" y="186" width="116" height="26" rx="6" fill={hell} />
              <g transform="translate(74 192)" fill="none" stroke={tinte} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect width="10" height="14" rx="2" />
                <path d="M12 7h6m-3-3v6" />
              </g>
              <text x="98" y="203" fontSize="9.5" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
                App installieren
              </text>
              <Ring x={68} y={186} b={116} h={26} r={6} ruhig={ruhig} />
            </g>
          ) : null}
        </>
      ) : null}

      {art === "android-dialog" ? (
        <>
          <rect x="6" y="30" width="188" height="364" fill={tinte} opacity="0.18" />
          <rect x="18" y="150" width="164" height="110" rx="14" fill={karte} stroke={tinte} strokeWidth="1.5" />
          <text x="30" y="174" fontSize="10.5" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
            App installieren
          </text>
          {appIcon(30, 186, 28)}
          <text x="66" y="200" fontSize="10" fontWeight="700" fill={tinte} fontFamily="var(--font-opensans), sans-serif">
            Nachhilfe
          </text>
          <rect x="66" y="206" width="76" height="5" rx="2.5" fill={grau} />
          <text x="76" y="244" fontSize="9.5" fill={tinte} opacity="0.6" fontFamily="var(--font-opensans), sans-serif">
            Abbrechen
          </text>
          <text x="126" y="244" fontSize="9.5" fontWeight="700" fill={marke} fontFamily="var(--font-opensans), sans-serif">
            Installieren
          </text>
          <Ring x={120} y={232} b={56} h={18} r={6} ruhig={ruhig} />
        </>
      ) : null}

      <text x="100" y={art === "ios-teilen" ? 336 : 388} textAnchor="middle" fontSize="7.5" fill={tinte} opacity="0.5" fontFamily="var(--font-opensans), sans-serif">
        Platzhalter-Bild
      </text>
    </svg>
  )
}
