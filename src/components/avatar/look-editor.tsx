"use client"

// ===== KI START: Avatar-Editor „Dein Look“ (ganze Datei) =====
// Aufbau wie ein Figuren-Laden: links (am Handy oben, bleibt beim Scrollen stehen) steht die eigene Figur
// auf einem gepunkteten Grund. Daneben EINE durchgehende Liste mit Abschnitten (Outfits, Kopf, Frisur …).
// Die Symbolleiste darüber läuft beim Scrollen mit; das aktive Symbol zeigt seinen Namen gleich daneben.
// Jede Auswahl zeigt eine graue Figur, nur das jeweilige Teil ist farbig; die gewählte Kachel trägt einen Haken.
//
// Speichern: Jede Änderung wird sofort gespeichert. Statt „Speichern/Verwerfen“ gibt es „Rückgängig“
// (letzte Änderung zurück) und „Auf Anfang“ (wieder die Figur vom Anfang). So geht nichts verloren,
// wenn man die Seite verlässt, und es braucht keine Warnung beim Schließen.
//
// Bewegung (Motion, unterbrechbar):
//  - Beim Öffnen läuft die Figur von links herein (Beine und Arme schwingen) und winkt dann.
//  - Bei jeder echten Änderung hüpft sie kurz (Stauchen und Strecken); ohne Änderung hüpft nichts.
//  - Die Markierung in der Symbolleiste fließt zum nächsten Symbol.
//  - Neue Hintergrundfarbe läuft als Welle über die Bühne.
//  - „Weniger Bewegung“: kein Hereinlaufen, kein Hüpfen, Springen in der Liste ohne Gleiten.

import { memo, useDeferredValue, useEffect, useId, useRef, useState } from "react"
import { AnimatePresence, motion, useAnimate } from "motion/react"
import { Check, Footprints, Glasses, GraduationCap, PaintBucket, PersonStanding, RotateCcw, ScanFace, Scissors, Shirt, Smile, Sparkles, Star, Undo2 } from "lucide-react"
import { toast } from "sonner"

import { AvatarFigure, type AvatarCrop, type AvatarTeil } from "@/components/avatar/avatar-figure"
import { FotoBereich } from "@/components/avatar/foto-bereich"
import { HereinLaufen } from "@/components/avatar/herein-laufen"
import { Rueckfrage } from "@/components/bausteine"
import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { jubeln } from "@/components/bewegung/jubel"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import {
  augenfarben,
  avatarFor,
  brillen,
  details,
  frisuren,
  gesichter,
  haarfarben,
  hautfarben,
  helligkeit,
  hintergrundFarbe,
  hintergrundName,
  hintergruende,
  hosen,
  hosenfarben,
  kopfbedeckungen,
  kopfformen,
  koerperbauten,
  labels,
  oberteile,
  outfits,
  schuhe,
  schuhfarben,
  stofffarben,
  type AvatarConfig,
} from "@/lib/avatar"
import { useFoto } from "@/lib/fotos"
import { TESTPERSONEN } from "@/lib/modell"
import { removeAvatar, saveAvatar, saveEigeneKleidung, useAvatar, useBereit, useEigeneKleidung } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

type OptionKey = "kopf" | "koerper" | "gesicht" | "frisur" | "brille" | "detail" | "hut" | "oberteil" | "hose" | "schuhe"
type FarbKey = "haut" | "augen" | "haarfarbe" | "hutfarbe" | "oberteilfarbe" | "hosenfarbe" | "schuhfarbe"

type SymbolArt = React.ComponentType<{ className?: string }>

type FarbZeile = {
  key: FarbKey
  titel: string
  werte: readonly string[]
  namen: readonly string[]
  /** Gibt einen Hinweis zurück, wenn die Farbe gerade nichts ändern würde (Teil wird nicht getragen) */
  gesperrt?: (c: AvatarConfig) => string | null
}

type Abschnitt = {
  id: string
  titel: string
  kurz: string
  icon: SymbolArt
  art: "outfits" | "optionen" | "hintergrund"
  key?: OptionKey
  optionen?: readonly string[]
  crop?: AvatarCrop
  teil?: AvatarTeil
  farben?: FarbZeile[]
}

/** Hose als Symbol (bei Lucide gibt es keine), im selben Strich wie die anderen */
function HosenSymbol({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 3h10l1.5 18h-5L12 10l-1.5 11h-5L7 3Z" />
      <path d="M7 7h10" />
    </svg>
  )
}

// Namen der Farben: für Screenreader und als Tooltip (Farbe allein sagt nicht jedem etwas)
const hautNamen = ["Hautton 1 (sehr hell)", "Hautton 2 (hell)", "Hautton 3 (mittel)", "Hautton 4 (gebräunt)", "Hautton 5 (dunkel)", "Hautton 6 (sehr dunkel)", "Minze", "Himmelblau", "Flieder", "Koralle"]
const haarNamen = ["Schwarz", "Dunkelbraun", "Braun", "Dunkelblond", "Blond", "Rot", "Grau", "Violett", "Pink", "Türkis"]
const augenNamen = ["Dunkelbraun", "Braun", "Blau", "Grün", "Grau", "Violett"]
const stoffNamen = ["Blauviolett", "Orange", "Grün", "Hellblau", "Gelb", "Rosa", "Dunkelblau", "Weiß"]
const hosenNamen = ["Jeansblau", "Dunkelblau", "Braun", "Grün", "Rosa", "Beige", "Orange", "Violett"]
const schuhNamen = ["Weiß", "Schwarz", "Orange", "Blauviolett", "Gelb", "Rot"]

const abschnitte: Abschnitt[] = [
  { id: "outfits", titel: "Outfits", kurz: "Outfits", icon: Star, art: "outfits" },
  { id: "kopf", titel: "Kopfform & Haut", kurz: "Kopf", icon: ScanFace, art: "optionen", key: "kopf", optionen: kopfformen, crop: "kopf", teil: "haut", farben: [{ key: "haut", titel: "Hautfarbe", werte: hautfarben, namen: hautNamen }] },
  { id: "gesicht", titel: "Gesicht", kurz: "Gesicht", icon: Smile, art: "optionen", key: "gesicht", optionen: gesichter, crop: "kopf", teil: "gesicht", farben: [{ key: "augen", titel: "Augenfarbe", werte: augenfarben, namen: augenNamen }] },
  { id: "frisur", titel: "Frisur", kurz: "Frisur", icon: Scissors, art: "optionen", key: "frisur", optionen: frisuren, crop: "kopf", teil: "haar", farben: [{ key: "haarfarbe", titel: "Haarfarbe", werte: haarfarben, namen: haarNamen }] },
  { id: "brille", titel: "Brille", kurz: "Brille", icon: Glasses, art: "optionen", key: "brille", optionen: brillen, crop: "kopf", teil: "brille" },
  { id: "detail", titel: "Gesichtsdetails", kurz: "Details", icon: Sparkles, art: "optionen", key: "detail", optionen: details, crop: "kopf", teil: "gesicht" },
  {
    id: "hut",
    titel: "Kopfbedeckung",
    kurz: "Kopfbedeckung",
    icon: GraduationCap,
    art: "optionen",
    key: "hut",
    optionen: kopfbedeckungen,
    crop: "kopf",
    teil: "hut",
    farben: [
      {
        key: "hutfarbe",
        titel: "Farbe der Kopfbedeckung",
        werte: stofffarben,
        namen: stoffNamen,
        gesperrt: (c) => (c.hut === "keine" ? "Wähle zuerst eine Kopfbedeckung, dann kannst du ihre Farbe ändern." : c.hut === "bleistift" || c.hut === "globus" ? "Diese Mütze hat feste Farben." : null),
      },
    ],
  },
  { id: "oberteil", titel: "Oberteile", kurz: "Oberteile", icon: Shirt, art: "optionen", key: "oberteil", optionen: oberteile, crop: "ganz", teil: "oberteil", farben: [{ key: "oberteilfarbe", titel: "Farbe des Oberteils", werte: stofffarben, namen: stoffNamen }] },
  { id: "hose", titel: "Hosen & Röcke", kurz: "Hosen", icon: HosenSymbol, art: "optionen", key: "hose", optionen: hosen, crop: "figur", teil: "hose", farben: [{ key: "hosenfarbe", titel: "Farbe von Hose oder Rock", werte: hosenfarben, namen: hosenNamen }] },
  { id: "schuhe", titel: "Schuhe", kurz: "Schuhe", icon: Footprints, art: "optionen", key: "schuhe", optionen: schuhe, crop: "figur", teil: "schuhe", farben: [{ key: "schuhfarbe", titel: "Farbe der Schuhe", werte: schuhfarben, namen: schuhNamen }] },
  { id: "koerper", titel: "Körperbau", kurz: "Körper", icon: PersonStanding, art: "optionen", key: "koerper", optionen: koerperbauten, crop: "figur" },
  { id: "hintergrund", titel: "Hintergrund", kurz: "Hintergrund", icon: PaintBucket, art: "hintergrund" },
]

// Lange Namen bekommen eine Trennstelle (weiches Trennzeichen), damit sie in schmalen Kacheln
// an der Silbe umbrechen und nicht mitten im Wort
const trennstellen: Record<string, string> = {
  Sommersprossen: "Sommer\u00ADsprossen",
  Seitenscheitel: "Seiten\u00ADscheitel",
  Pferdeschwanz: "Pferde\u00ADschwanz",
  Sonnenbrille: "Sonnen\u00ADbrille",
  Jogginghose: "Jogging\u00ADhose",
  "Taschenrechner-Shirt": "Taschen\u00ADrechner-Shirt",
  Verschmitzt: "Ver\u00ADschmitzt",
}

function gleich(a: AvatarConfig, b: AvatarConfig) {
  return (Object.keys(a) as (keyof AvatarConfig)[]).every((k) => a[k] === b[k])
}

// Alles, was ein Outfit festlegen kann. Vor dem ersten Outfit merkt sich der Editor diese Teile
// („eigene Kleidung“), damit ein Wechsel das vorige Outfit sauber ersetzt und „Ohne Outfit“ zurückführt.
const kleidungsTeile = ["brille", "hut", "hutfarbe", "oberteil", "oberteilfarbe", "hose", "hosenfarbe", "schuhe", "schuhfarbe"] as const satisfies readonly (keyof AvatarConfig)[]

function kleidungVon(c: AvatarConfig): Partial<AvatarConfig> {
  return Object.fromEntries(kleidungsTeile.map((k) => [k, c[k]])) as Partial<AvatarConfig>
}

function outfitVon(c: AvatarConfig) {
  return outfits.find((o) => (Object.keys(o.teile) as (keyof AvatarConfig)[]).every((k) => c[k] === o.teile[k]))
}

export function LookEditor() {
  // Der Editor liegt im Schüler-Bereich und bearbeitet immer die Figur der Testschülerin
  const ich = TESTPERSONEN.schueler
  const { istTutor } = useAnsicht()
  const bereit = useBereit()
  const config = useAvatar(ich)
  const beispiel = avatarFor(ich)

  // Verlauf für „Rückgängig“: die Figur UND die damals gemerkte eigene Kleidung. Sonst wüsste „Ohne Outfit“
  // nach „Auf Anfang“ und „Rückgängig“ nicht mehr, was man vor dem Outfit getragen hat.
  const [verlauf, setVerlauf] = useState<{ config: AvatarConfig; eigene: AvatarConfig | null }[]>([])
  // Wie die Figur vor dem ersten Outfit aussah, liegt im Speicher: So führt „Ohne Outfit“ auch nach dem Neuladen zurück
  const vorOutfit = useEigeneKleidung(ich)
  const eigeneKleidung = vorOutfit ? kleidungVon(vorOutfit) : null
  const [hupf, setHupf] = useState(0)
  const [gespeichert, setGespeichert] = useState(0)
  // Bis zu welcher Änderung die Marke „Gespeichert“ auf der Bühne schon fertig gezeigt ist (siehe unten)
  const [markeFertig, setMarkeFertig] = useState(0)
  const [anfangOffen, setAnfangOffen] = useState(false)
  const gemeldet = useRef(false)

  const wo = istTutor ? "auf deiner Tutor-Karte, im Menü oben rechts und im Chat" : "im Menü oben rechts und im Chat"
  // Mit Profilfoto sehen andere das Foto: Dann soll die Meldung nicht behaupten, die Figur erscheine dort
  const mitFoto = useFoto(ich) !== null
  const aktivesOutfit = outfitVon(config)
  const ohneOutfit: Partial<AvatarConfig> = eigeneKleidung ?? kleidungVon(beispiel)

  /** Im Speicher steht nur eine Figur, die wirklich von der vom Anfang abweicht (sonst bleibt nichts liegen) */
  function speichere(c: AvatarConfig) {
    if (gleich(c, beispiel)) removeAvatar(ich)
    else saveAvatar(ich, c)
  }

  /** Neue Figur speichern. Ändert sich nichts, passiert auch nichts (kein Hüpfen, kein Eintrag im Verlauf). */
  function uebernehmen(neu: AvatarConfig, mitHupf = true) {
    if (gleich(neu, config)) return
    setVerlauf((v) => [...v.slice(-29), { config, eigene: vorOutfit }])
    speichere(neu)
    setGespeichert((n) => n + 1)
    if (mitHupf) setHupf((n) => n + 1)
    // Einmal sagen, wo der Look überall auftaucht; danach reicht der Haken oben
    if (!gemeldet.current) {
      gemeldet.current = true
      jubeln()
      // Nur wo die Bühne neben der Liste steht (ab lg). Darunter klebt sie oben am Bildschirm, genau dort, wo die Meldung
      // erschiene: Sie läge über dem Kopf der Figur und über „Rückgängig“. Dort sagt es die Marke auf der Bühne, und
      // wo der Look erscheint, steht in der Karte unter der Bühne.
      if (window.matchMedia("(min-width: 1024px)").matches) {
        toast.success("Dein Look ist gespeichert", {
          id: "look-gespeichert",
          description: mitFoto ? "Gerade sehen andere dein Foto. Deine Figur erscheint wieder, sobald du das Foto entfernst." : `Er erscheint ${wo}. Jede weitere Änderung wird sofort gespeichert.`,
        })
      }
    }
  }

  function outfitAnziehen(teile: Partial<AvatarConfig>) {
    // Erst zurück zur eigenen Kleidung, dann das neue Outfit: So bleibt nichts vom vorigen hängen
    const basis = aktivesOutfit ? ohneOutfit : kleidungVon(config)
    if (!aktivesOutfit) saveEigeneKleidung(ich, config)
    uebernehmen({ ...config, ...basis, ...teile })
  }

  function rueckgaengig() {
    const vorher = verlauf.at(-1)
    if (!vorher) return
    setVerlauf((v) => v.slice(0, -1))
    speichere(vorher.config)
    // Die gemerkte Kleidung gehört zum Stand von damals (die Figur vom Anfang braucht keine: Dort ist nichts gespeichert)
    if (!gleich(vorher.config, beispiel)) saveEigeneKleidung(ich, vorher.eigene)
    setGespeichert((n) => n + 1)
    setHupf((n) => n + 1)
  }

  const amAnfang = gleich(config, beispiel)

  return (
    // --buehne: Höhe der Bühne. --klebt: wie viel Platz die mitlaufende Bühne über der Symbolleiste braucht.
    // Auf sehr niedrigen Bildschirmen (Handy quer) läuft die Bühne NICHT mit, sonst bliebe für die Liste nichts übrig.
    <div className="grid grid-cols-1 gap-4 [--buehne:clamp(180px,27dvh,280px)] [--klebt:calc(var(--buehne)+1rem)] max-lg:[@media(max-height:540px)]:[--klebt:0px] lg:[--buehne:clamp(360px,calc(100dvh-26rem),560px)]">
      {/* Kopfzeile des Editors */}
      <div className="flex items-start justify-between gap-3">
        <div className="grid grid-cols-1 gap-1">
          <h1 className="font-heading text-[1.75rem] leading-[2.125rem] font-extrabold tracking-[-0.015em] lg:text-[2.75rem] lg:leading-[3rem] lg:tracking-[-0.025em]">Dein Look</h1>
          <p className="flex items-center gap-1.5 text-small text-muted-foreground" aria-live="polite">
            <motion.span
              key={gespeichert}
              aria-hidden="true"
              initial={gespeichert ? { scale: 0.4, rotate: -30 } : false}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 18 }}
              className="flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-gut/15 text-gut-text"
            >
              <Check className="size-3.5" strokeWidth={3} />
            </motion.span>
            {gespeichert ? "Gespeichert" : "Jede Änderung wird sofort gespeichert"}
          </p>
        </div>
        {/* Unter lg nur Symbole: Am Tablet mit offener Seitenleiste ist die Spalte so schmal wie am Handy,
            mit Beschriftung bräche sonst die Überschrift um */}
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={rueckgaengig} disabled={verlauf.length === 0} data-tipp="Letzte Änderung zurücknehmen" className="max-lg:size-10 max-lg:px-0">
            <Undo2 />
            <span className="max-lg:sr-only">Rückgängig</span>
          </Button>
          <Button variant="ghost" onClick={() => setAnfangOffen(true)} disabled={!bereit || amAnfang} data-tipp="Zurück zum gespeicherten Look" className="max-lg:size-10 max-lg:px-0">
            <RotateCcw />
            <span className="max-lg:sr-only">Auf Anfang</span>
          </Button>
        </div>
      </div>

      {/* Am Computer ist die Liste so hoch wie die linke Spalte (Bühne und Infos zusammen): mehr Kacheln auf einen Blick */}
      <div className="grid grid-cols-1 items-start lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch lg:gap-gross">
        {/* Bühne: am Handy kompakt und beim Scrollen fest unter der Kopfzeile, damit man die Figur beim Wählen sieht */}
        <div className="sticky top-16 z-20 -mx-1 grid grid-cols-1 gap-3 bg-background px-1 pt-1 pb-3 max-lg:[@media(max-height:540px)]:static md:top-kopf lg:top-24 lg:z-auto lg:mx-0 lg:self-start lg:bg-transparent lg:p-0">
          {bereit ? (
            <div className="relative">
              <Buehne config={config} hupf={hupf} />
              {/* Am Handy und Tablet ist die Zeile „Gespeichert“ oben außer Sicht, sobald man in der Liste ist: Dann sagt
                  es die Bühne selbst, nach jeder Änderung kurz (Auftritt und Abgang in globals.css). Der Schlüssel lässt
                  die Marke bei jeder Änderung neu auftreten. Danach verschwindet sie ganz: Bliebe sie unsichtbar stehen,
                  träte sie noch einmal auf, wenn man von einer anderen Seite zurückkommt (die Seite bleibt im Hintergrund
                  erhalten). Vorgelesen wird die Zeile oben, nicht die Marke. */}
              {gespeichert !== markeFertig ? (
                <span
                  key={gespeichert}
                  aria-hidden="true"
                  onAnimationEnd={(e) => {
                    if (e.target === e.currentTarget) setMarkeFertig(gespeichert)
                  }}
                  className="gespeichert-marke pointer-events-none absolute top-2.5 left-2.5 flex h-7 items-center gap-1.5 rounded-full bg-card/95 pr-3 pl-1.5 text-[0.75rem] leading-4 font-bold text-gut-text shadow-klein ring-1 ring-linie/70 lg:hidden"
                >
                  <span className="flex size-[1.125rem] items-center justify-center rounded-full bg-gut/15">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  Gespeichert
                </span>
              ) : null}
            </div>
          ) : (
            // Erst im Browser zeichnen: Sonst stünde kurz die Beispiel-Figur da, bevor die gespeicherte kommt
            <div className="h-(--buehne) w-full rounded-band bg-vertieft ring-1 ring-linie/70" aria-hidden="true" />
          )}
          <Infos className="hidden lg:grid" wo={wo} />
        </div>

        {/* Am Handy und Tablet steht die Karte mit dem Profilfoto gleich unter der Bühne wie am Computer, nicht erst
            nach der ganzen Liste: Ein Foto ist der Standard, die Figur nur der Ersatz */}
        <Infos className="mb-4 lg:hidden" wo={wo} />

        <Laden
          config={config}
          aktivesOutfitId={aktivesOutfit?.id ?? null}
          ohneOutfit={ohneOutfit}
          onWahl={(teil, mitHupf) => uebernehmen({ ...config, ...teil }, mitHupf)}
          onOutfit={outfitAnziehen}
          onOhneOutfit={() => (aktivesOutfit ? uebernehmen({ ...config, ...ohneOutfit }) : undefined)}
        />
      </div>

      <Rueckfrage
        open={anfangOffen}
        onOpenChange={setAnfangOffen}
        icon={RotateCcw}
        ton="butter"
        titel="Auf Anfang setzen?"
        text="Deine Figur sieht dann wieder so aus wie ganz am Anfang. Mit „Rückgängig“ holst du deinen jetzigen Look zurück, solange du auf dieser Seite bleibst."
        bestaetigen="Auf Anfang"
        onBestaetigen={() => {
          // Reihenfolge: erst die Figur zurückstellen (das entfernt auch die gemerkte Kleidung)
          uebernehmen(beispiel)
        }}
      />
    </div>
  )
}

/**
 * Wo der Look erscheint, und das Profilfoto: Mit Foto zeigt die App überall das Foto, die Figur nur ohne.
 * Hochladen, ändern und entfernen geht direkt hier (FotoBereich, auch mit den Gründen, wenn es nicht geht).
 * Der Satz oben sagt, was andere gerade sehen; der Bereich darunter nur noch, was man mit dem Foto tun kann.
 * Beides zusammen bleibt am Computer bei höchstens vier Zeilen, sonst passt die Karte nicht mehr unter die Bühne.
 */
function Infos({ wo, className }: { wo: string; className?: string }) {
  const mitFoto = useFoto(TESTPERSONEN.schueler) !== null
  return (
    <div className={cn("grid grid-cols-1 gap-3 rounded-tile bg-card p-4 shadow-weich ring-1 ring-linie/70", className)}>
      <p className="text-small text-muted-foreground">
        {mitFoto ? (
          <>
            <span className="font-bold text-foreground">Deine Figur macht gerade Pause:</span> Andere sehen überall dein Foto. Ohne Foto ist sie wieder da.
          </>
        ) : (
          <>
            <span className="font-bold text-foreground">Hier sieht man deinen Look:</span> {wo}.
          </>
        )}
      </p>
      <FotoBereich personId={TESTPERSONEN.schueler} className="border-t border-linie pt-3" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bühne: Figur läuft herein, hüpft bei Änderungen, Welle beim Hintergrund
// ---------------------------------------------------------------------------

function Buehne({ config, hupf }: { config: AvatarConfig; hupf: number }) {
  const reduce = useWenigerBewegung()
  const ziel = hintergrundFarbe[config.hintergrund]
  const [basis, setBasis] = useState(ziel)
  const [welle, setWelle] = useState<{ farbe: string; n: number } | null>(null)
  const [vorher, setVorher] = useState(ziel)
  const [huepfer, huepfen] = useAnimate()

  // Bei jeder Änderung kurz hüpfen (die Figur bleibt dieselbe, damit Formen weich übergehen).
  // Der gemerkte Zähler verhindert einen Hüpfer ohne Änderung, wenn man von einer anderen Seite
  // zurückkommt (die Seite bleibt im Hintergrund erhalten, ihre Effekte laufen dann noch einmal).
  const letzterHupf = useRef(hupf)
  useEffect(() => {
    if (hupf === letzterHupf.current) return
    letzterHupf.current = hupf
    if (reduce || !huepfer.current) return
    huepfen(huepfer.current, { scaleY: [1, 0.9, 1.06, 0.98, 1], scaleX: [1, 1.07, 0.96, 1.01, 1], y: [0, 0, -16, 0, 0] }, { duration: 0.55, times: [0, 0.2, 0.5, 0.8, 1], ease: "easeOut" })
  }, [hupf, reduce, huepfer, huepfen])

  // Neue Farbe: Welle starten; eine Welle, die noch unterwegs ist, wird sofort zur Basis
  if (ziel !== vorher) {
    setVorher(ziel)
    if (welle) setBasis(welle.farbe)
    setWelle({ farbe: ziel, n: (welle?.n ?? 0) + 1 })
  }

  return (
    <div className="relative h-(--buehne) w-full overflow-hidden rounded-band shadow-weich ring-1 ring-linie/70" style={{ background: basis }}>
      <AnimatePresence>
        {welle ? (
          <motion.svg
            key={welle.n}
            viewBox="0 0 140 100"
            preserveAspectRatio="none"
            className="absolute inset-y-0 left-0 h-full w-[140%]"
            initial={reduce ? { opacity: 0 } : { x: "-100%" }}
            animate={reduce ? { opacity: 1 } : { x: "0%" }}
            transition={reduce ? { duration: 0.2 } : { type: "spring", stiffness: 70, damping: 18 }}
            onAnimationComplete={() => {
              setBasis(welle.farbe)
              setWelle(null)
            }}
            aria-hidden="true"
          >
            <path d="M0 0 H118 C132 10 110 22 124 34 S138 58 122 70 S134 90 126 100 H0 Z" style={{ fill: welle.farbe }} />
          </motion.svg>
        ) : null}
      </AnimatePresence>
      {/* Punktmuster wie Papier (Farbe wechselt mit dem Design, damit es auch auf dunklem Grund zu sehen ist) */}
      <div aria-hidden="true" className="absolute inset-0 text-tinte opacity-[0.09]" style={{ backgroundImage: "radial-gradient(currentColor 1.4px, transparent 1.6px)", backgroundSize: "20px 20px" }} />
      {/* Boden-Licht */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-white/35 to-transparent dark:from-white/10" />

      {/* Laufbewegung und Timing stehen in herein-laufen.tsx (gleich wie in der Begrüßung) */}
      <HereinLaufen
        config={config}
        reduce={reduce}
        von="-75%"
        dauer={1.5}
        title="Deine Figur"
        className="absolute inset-x-0 top-[4%] bottom-[3%] flex justify-center"
        huelle={(figur) => (
          <motion.div ref={huepfer} className="h-full" style={{ originY: 1 }}>
            {figur}
          </motion.div>
        )}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Laden: durchgehende Liste mit mitlaufender Symbolleiste
// ---------------------------------------------------------------------------

function Laden({
  config,
  aktivesOutfitId,
  ohneOutfit,
  onWahl,
  onOutfit,
  onOhneOutfit,
}: {
  config: AvatarConfig
  aktivesOutfitId: string | null
  ohneOutfit: Partial<AvatarConfig>
  onWahl: (teil: Partial<AvatarConfig>, mitHupf?: boolean) => void
  onOutfit: (teile: Partial<AvatarConfig>) => void
  onOhneOutfit: () => void
}) {
  const reduce = useWenigerBewegung()
  const uid = useId()
  // Bühne und Häkchen reagieren sofort, die rund 60 kleinen Figuren in den Kacheln ziehen gleich danach nach.
  // Alles auf einmal zu zeichnen dauert am Handy so lang, dass jeder Tipp stockt.
  const bild = useDeferredValue(config)
  const bildOhneOutfit = useDeferredValue(ohneOutfit)
  const bildOutfitId = useDeferredValue(aktivesOutfitId)
  const [aktiv, setAktiv] = useState(abschnitte[0].id)
  const leiste = useRef<HTMLElement>(null)
  const reihe = useRef<HTMLUListElement>(null)
  const liste = useRef<HTMLDivElement>(null)
  const ende = useRef<HTMLDivElement>(null)
  // Nach einem Klick in der Leiste bleibt der gewählte Abschnitt aktiv, bis man selbst weiterscrollt.
  // pos: wohin die Liste gleitet (vorab berechnet). da = false: Sie ist noch unterwegs. So hängt nichts davon ab,
  // wie schnell der Browser mit dem Gleiten beginnt; der Timer ist nur ein Netz, falls das Ziel nie erreicht wird.
  const halt = useRef<{ id: string; pos: number; da: boolean } | null>(null)
  const ruhe = useRef<number | undefined>(undefined)

  // Zwei Betriebsarten, ein Verfahren: Am Computer scrollt die Liste in ihrer Karte, am Handy scrollt die Seite.
  useEffect(() => {
    const root = liste.current
    const bar = leiste.current
    const schluss = ende.current
    if (!root || !bar || !schluss) return
    let bild = 0
    const innen = () => root.scrollHeight > root.clientHeight + 1
    const position = () => (innen() ? root.scrollTop : window.scrollY)

    const messen = () => {
      bild = 0
      const h = halt.current
      if (h && (!h.da || Math.abs(position() - h.pos) <= 4)) return
      // Sichtbarer Bereich der Liste: unter der Symbolleiste bis zum unteren Rand
      const oben = bar.getBoundingClientRect().bottom
      const unten = innen() ? root.getBoundingClientRect().bottom : window.innerHeight
      const hoehe = Math.max(unten - oben, 1)
      // Aktiv ist der Abschnitt an der Messlinie knapp unter der Leiste. Auf dem letzten Stück wandert die
      // Linie nach unten mit, sodass am Ende der Liste auch die letzten, kurzen Abschnitte an die Reihe kommen.
      const rest = Math.max(schluss.getBoundingClientRect().top - unten, 0)
      const linie = oben + 16 + Math.min(Math.max(hoehe - 16 - rest, 0), hoehe - 16)
      let aktuell = abschnitte[0].id
      for (const el of root.querySelectorAll<HTMLElement>("[data-abschnitt]")) {
        if (el.getBoundingClientRect().top <= linie) aktuell = el.dataset.abschnitt ?? aktuell
      }
      if (h) {
        // Nach einem Klick: erst loslassen, wenn die Messung denselben Abschnitt ergibt oder man deutlich
        // weitergescrollt hat. So springt die Leiste bei einem kleinen Ruck nicht auf einen Nachbarn.
        if (aktuell !== h.id && Math.abs(position() - h.pos) < 100) return
        halt.current = null
      }
      setAktiv(aktuell)
    }

    const festhalten = () => {
      const h = halt.current
      if (h && !h.da) {
        h.pos = position()
        h.da = true
      }
    }

    const onScroll = () => {
      const h = halt.current
      if (h && !h.da) {
        // Gleiten nach einem Klick: angekommen ist die Liste, sobald sie am berechneten Ziel steht
        if (Math.abs(position() - h.pos) <= 4) h.da = true
        // Solange es gleitet, das Netz weiterschieben: Erst wenn es still steht, ohne am Ziel zu sein
        // (man hat selbst dazwischengescrollt), gilt die Stelle, an der die Liste dann steht.
        // Großzügig bemessen: Ein ausgebremster Browser meldet das Gleiten nur in großen Abständen.
        window.clearTimeout(ruhe.current)
        if (!h.da) ruhe.current = window.setTimeout(festhalten, 700)
        return
      }
      if (!bild) bild = window.requestAnimationFrame(messen)
    }

    root.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("scroll", onScroll, { passive: true })
    // Wo der Browser das Ende des Scrollens meldet, steht die Stelle sofort fest (sonst greift das Netz oben)
    root.addEventListener("scrollend", festhalten)
    document.addEventListener("scrollend", festhalten)
    window.addEventListener("resize", onScroll)
    return () => {
      root.removeEventListener("scroll", onScroll)
      window.removeEventListener("scroll", onScroll)
      root.removeEventListener("scrollend", festhalten)
      document.removeEventListener("scrollend", festhalten)
      window.removeEventListener("resize", onScroll)
      window.cancelAnimationFrame(bild)
      window.clearTimeout(ruhe.current)
    }
  }, [])

  // In die Leiste passen nicht alle Symbole. Wo es weitergeht, blendet der Rand aus (sonst sieht man nicht,
  // dass da noch etwas kommt), und das Mausrad schiebt die Leiste seitwärts: Am Computer kommt man sonst
  // nur mit Umschalt+Rad oder der Tab-Taste an die letzten Symbole. Am Ende der Leiste scrollt wieder die Seite.
  const [rand, setRand] = useState({ links: false, rechts: false })
  useEffect(() => {
    const r = reihe.current
    if (!r) return
    const pruefen = () => {
      const links = r.scrollLeft > 2
      const rechts = r.scrollLeft + r.clientWidth < r.scrollWidth - 2
      setRand((v) => (v.links === links && v.rechts === rechts ? v : { links, rechts }))
    }
    const rad = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const amEnde = e.deltaY > 0 ? r.scrollLeft + r.clientWidth >= r.scrollWidth - 1 : r.scrollLeft <= 0
      if (amEnde) return
      e.preventDefault()
      r.scrollLeft += e.deltaY
    }
    r.addEventListener("scroll", pruefen, { passive: true })
    r.addEventListener("wheel", rad, { passive: false })
    // Meldet sich gleich nach dem Beobachten einmal: Damit steht der Rand auch ohne Scrollen richtig
    const groesse = new ResizeObserver(pruefen)
    groesse.observe(r)
    return () => {
      r.removeEventListener("scroll", pruefen)
      r.removeEventListener("wheel", rad)
      groesse.disconnect()
    }
  }, [])
  const randBlende = `linear-gradient(to right, ${rand.links ? "transparent" : "#000"}, #000 32px, #000 calc(100% - 32px), ${rand.rechts ? "transparent" : "#000"})`

  // Das aktive Symbol in der Leiste sichtbar halten (nur waagrecht, die Seite selbst bewegt sich nicht)
  useEffect(() => {
    const r = reihe.current
    const knopf = r?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!r || !knopf) return
    r.scrollTo({ left: knopf.offsetLeft - (r.clientWidth - knopf.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" })
  }, [aktiv, reduce])

  function springe(id: string) {
    const root = liste.current
    const bar = leiste.current
    const el = root?.querySelector<HTMLElement>(`[data-abschnitt="${id}"]`)
    if (!root || !bar || !el) return
    // Ziel: Der Abschnitt beginnt knapp ÜBER der Unterkante der Leiste (er hat oben 20 px Luft),
    // so schaut vom Abschnitt davor nichts mehr hervor.
    setAktiv(id)
    const behavior = reduce ? "auto" : "smooth"
    const innen = root.scrollHeight > root.clientHeight + 1
    const jetzt = () => (innen ? root.scrollTop : window.scrollY)
    let ziel: number
    if (innen) {
      ziel = root.scrollTop + el.getBoundingClientRect().top - root.getBoundingClientRect().top + 8
      ziel = Math.min(Math.max(ziel, 0), root.scrollHeight - root.clientHeight)
    } else {
      // Die Leiste klebt beim Scrollen unter der Bühne: Ziel ist ihre Unterkante in dieser Lage
      const klebt = Number.parseFloat(window.getComputedStyle(bar).top)
      const unterLeiste = (Number.isFinite(klebt) ? klebt : bar.getBoundingClientRect().top) + bar.offsetHeight
      ziel = window.scrollY + el.getBoundingClientRect().top - unterLeiste + 8
      // Die letzten Abschnitte kommen nicht bis unter die Leiste: Die Seite ist vorher zu Ende
      ziel = Math.min(Math.max(ziel, 0), document.documentElement.scrollHeight - window.innerHeight)
    }
    halt.current = { id, pos: ziel, da: Math.abs(jetzt() - ziel) <= 4 }
    if (innen) root.scrollTo({ top: ziel, behavior })
    else window.scrollTo({ top: ziel, behavior })
    // Netz, falls gar nichts gleitet (der Effekt oben schiebt es weiter, sobald sich etwas bewegt)
    window.clearTimeout(ruhe.current)
    ruhe.current = window.setTimeout(() => {
      const h = halt.current
      if (h && h.id === id && !h.da) {
        h.pos = jetzt()
        h.da = true
      }
    }, 1500)
  }

  return (
    // Am Computer füllt die Karte ihre Gitterzelle (absolut), statt sie aufzuspannen: So bestimmt allein die
    // linke Spalte die Höhe, und die Liste scrollt in der Karte.
    <div className="lg:relative lg:min-h-(--buehne)">
    <div className="rounded-card bg-card shadow-weich ring-1 ring-linie/70 lg:absolute lg:inset-0 lg:flex lg:flex-col lg:overflow-hidden">
      {/* Symbolleiste: Knöpfe, die zum Abschnitt springen; der aktive zeigt seinen Namen */}
      <nav
        ref={leiste}
        aria-label="Bereiche des Looks"
        // 1 px unter die Bühne geschoben: Bei krummen Höhen (dvh) bliebe sonst eine haarfeine Fuge, durch die die Liste blitzt
        className="sticky top-[calc(4rem+var(--klebt)-1px)] z-10 rounded-t-card border-b border-linie bg-card md:top-[calc(72px+var(--klebt)-1px)] lg:static"
      >
        <ul
          ref={reihe}
          className="relative flex gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]"
          style={{ maskImage: randBlende, WebkitMaskImage: randBlende }}
        >
          <li aria-hidden="true" className="contents">
            <GleitMarke className="rounded-[12px] bg-marke-hell" />
          </li>
          {abschnitte.map((a) => {
            const ist = aktiv === a.id
            return (
              <li key={a.id} className="shrink-0">
                <button
                  type="button"
                  aria-current={ist ? "true" : undefined}
                  data-tipp={ist ? "" : a.titel}
                  onClick={() => springe(a.id)}
                  className={cn(
                    "relative flex h-11 min-w-10 items-center justify-center gap-2 rounded-[12px] px-2.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    ist ? "text-marke-tief" : "text-muted-foreground hover:bg-vertieft hover:text-foreground"
                  )}
                >
                  {ist ? <GleitZiel className="rounded-[12px] bg-marke-hell" /> : null}
                  <a.icon className="relative size-5 shrink-0" />
                  <span className={ist ? "relative text-small font-bold whitespace-nowrap" : "sr-only"}>{ist ? a.kurz : a.titel}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div ref={liste} className="px-4 md:px-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
        {abschnitte.map((a) => {
          const titelId = `${uid}-${a.id}`
          return (
            <section key={a.id} data-abschnitt={a.id} aria-labelledby={titelId} className="grid grid-cols-1 gap-3 pt-5">
              <h2 id={titelId} className="font-heading text-h3 font-extrabold tracking-[-0.01em] md:text-h2 md:font-extrabold">
                {a.titel}
              </h2>

              {a.art === "outfits" ? (
                <>
                  <p className="-mt-1 text-small text-muted-foreground">Ein Outfit zieht Oberteil, Hose, Schuhe und Zubehör auf einmal an. Mit „Ohne Outfit“ trägst du wieder deine eigenen Sachen.</p>
                  <RadioGruppe labelledby={titelId} className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                    <Kachel gewaehlt={aktivesOutfitId === null} onClick={onOhneOutfit} label="Ohne Outfit">
                      <KachelFigur config={bildOutfitId === null ? bild : { ...bild, ...bildOhneOutfit }} crop="figur" />
                    </Kachel>
                    {outfits.map((o) => (
                      <Kachel key={o.id} gewaehlt={aktivesOutfitId === o.id} onClick={() => onOutfit(o.teile)} label={o.name}>
                        <KachelFigur config={{ ...bild, ...(bildOutfitId === null ? null : bildOhneOutfit), ...o.teile }} crop="figur" />
                      </Kachel>
                    ))}
                  </RadioGruppe>
                </>
              ) : null}

              {a.art === "optionen" && a.key && a.optionen ? (
                <RadioGruppe labelledby={titelId} className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {a.optionen.map((opt) => {
                    const key = a.key!
                    const namen = labels[key] as Record<string, string>
                    return (
                      <Kachel key={opt} gewaehlt={config[key] === opt} onClick={() => onWahl({ [key]: opt } as Partial<AvatarConfig>)} label={namen[opt]}>
                        <KachelFigur config={{ ...bild, [key]: opt } as AvatarConfig} crop={a.crop} silhouette={a.teil} />
                      </Kachel>
                    )
                  })}
                </RadioGruppe>
              ) : null}

              {a.art === "hintergrund" ? (
                <RadioGruppe labelledby={titelId} className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {hintergruende.map((h) => {
                    const gewaehlt = config.hintergrund === h
                    return (
                      <motion.button
                        key={h}
                        type="button"
                        role="radio"
                        aria-checked={gewaehlt}
                        tabIndex={gewaehlt ? 0 : -1}
                        // Der Hintergrund läuft als Welle über die Bühne, die Figur hüpft dabei nicht
                        onClick={() => onWahl({ hintergrund: h }, false)}
                        whileTap={{ scale: 0.94 }}
                        className={cn("group grid grid-cols-1 gap-1 text-center outline-none", rollRand)}
                      >
                        <span
                          className={cn(
                            "flex aspect-square w-full items-center justify-center rounded-[14px] text-foreground shadow-[inset_0_-3px_0_rgb(27_31_59/0.1),inset_0_2px_0_rgb(255_255_255/0.3)] transition-[scale,translate] duration-300 ease-feder group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-marke/60 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:scale-106",
                            gewaehlt ? "ring-3 ring-marke ring-offset-2 ring-offset-card" : "ring-1 ring-foreground/10"
                          )}
                          style={{ background: hintergrundFarbe[h] }}
                        >
                          {gewaehlt ? (
                            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 20 }}>
                              <Check className="size-5" strokeWidth={3} aria-hidden="true" />
                            </motion.span>
                          ) : null}
                        </span>
                        <span className={cn("text-xs font-bold", gewaehlt ? "text-marke-tief" : "text-muted-foreground")}>{hintergrundName[h]}</span>
                      </motion.button>
                    )
                  })}
                </RadioGruppe>
              ) : null}

              {a.farben?.map((f) => {
                const sperre = f.gesperrt?.(config) ?? null
                const farbTitel = `${titelId}-${f.key}`
                return (
                  <div key={f.key} className="grid grid-cols-1 gap-2">
                    <h3 id={farbTitel} className="font-sans text-label text-muted-foreground uppercase">
                      {f.titel}
                    </h3>
                    <FarbKacheln labelledby={farbTitel} werte={f.werte} namen={f.namen} aktiv={config[f.key]} gesperrt={sperre !== null} onWahl={(i) => onWahl({ [f.key]: i } as Partial<AvatarConfig>)} />
                    {sperre ? <p className="text-xs text-muted-foreground">{sperre}</p> : null}
                  </div>
                )
              })}
            </section>
          )
        })}
        <div className="h-8" aria-hidden="true" />
        <div ref={ende} aria-hidden="true" />
      </div>
    </div>
    </div>
  )
}

// Fokus per Tastatur: Die gewählte Kachel soll nicht unter Bühne, Leiste oder der unteren Handy-Leiste verschwinden
const rollRand = "max-lg:scroll-mt-[calc(var(--klebt)+9rem)] max-md:scroll-mb-28"

/**
 * Gruppe von Auswahl-Kacheln (wie Radioknöpfe): Mit Tab kommt man zur gewählten Kachel,
 * mit den Pfeiltasten wechselt man die Auswahl, Pos1/Ende springen zum ersten/letzten Eintrag.
 */
function RadioGruppe({ labelledby, className, children }: { labelledby: string; className?: string; children: React.ReactNode }) {
  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const schritt = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!schritt && e.key !== "Home" && e.key !== "End") return
    const knoepfe = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'))
    const i = knoepfe.findIndex((k) => k === document.activeElement)
    if (i < 0) return
    e.preventDefault()
    const ziel = e.key === "Home" ? 0 : e.key === "End" ? knoepfe.length - 1 : (i + schritt + knoepfe.length) % knoepfe.length
    knoepfe[ziel].focus()
    knoepfe[ziel].click()
  }
  return (
    <div role="radiogroup" aria-labelledby={labelledby} onKeyDown={onKeyDown} className={className}>
      {children}
    </div>
  )
}

/** Kleine Figur in einer Kachel: wird nur neu gezeichnet, wenn sich an ihr wirklich etwas ändert */
const KachelFigur = memo(
  function KachelFigur({ config, crop, silhouette }: { config: AvatarConfig; crop?: AvatarCrop; silhouette?: AvatarTeil }) {
    return <AvatarFigure config={config} crop={crop} silhouette={silhouette} className="size-full" />
  },
  (a, b) => a.crop === b.crop && a.silhouette === b.silhouette && gleich(a.config, b.config)
)

function Kachel({ gewaehlt, onClick, label, children }: { gewaehlt: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={gewaehlt}
      tabIndex={gewaehlt ? 0 : -1}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
      className={cn("group relative grid grid-cols-1 content-start gap-1 text-center outline-none", rollRand)}
    >
      <span
        className={cn(
          // content-visibility: Kacheln außerhalb des Bildschirms kosten den Browser nichts
          "relative block aspect-square overflow-hidden rounded-[14px] p-1.5 transition-colors [content-visibility:auto]",
          gewaehlt ? "bg-marke-hell" : "bg-vertieft group-hover:bg-linie/70",
          "group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-marke/60"
        )}
      >
        {children}
        <AnimatePresence>
          {gewaehlt ? (
            <motion.span
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 20 }}
              className="absolute right-1.5 bottom-1.5 flex size-6 items-center justify-center rounded-[8px] bg-marke text-primary-foreground shadow-[0_2px_0_rgb(27_31_59/0.25)]"
            >
              <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
      {/* Namen nie abschneiden: lange Wörter dürfen in die zweite Zeile */}
      <span className={cn("px-0.5 text-xs leading-[1.2] font-bold [overflow-wrap:break-word]", gewaehlt ? "text-marke-tief" : "text-muted-foreground")}>{trennstellen[label] ?? label}</span>
    </motion.button>
  )
}

function FarbKacheln({
  labelledby,
  werte,
  namen,
  aktiv,
  gesperrt,
  onWahl,
}: {
  labelledby: string
  werte: readonly string[]
  namen: readonly string[]
  aktiv: number
  gesperrt: boolean
  onWahl: (i: number) => void
}) {
  return (
    <RadioGruppe labelledby={labelledby} className={cn("flex flex-wrap gap-2.5", gesperrt && "opacity-45")}>
      {werte.map((farbe, i) => {
        const gewaehlt = aktiv === i
        return (
          <motion.button
            key={farbe}
            type="button"
            role="radio"
            aria-checked={gewaehlt}
            aria-label={namen[i] ?? `Farbe ${i + 1}`}
            data-tipp={namen[i]}
            disabled={gesperrt}
            tabIndex={gewaehlt ? 0 : -1}
            onClick={() => onWahl(i)}
            whileTap={gesperrt ? undefined : { scale: 0.9 }}
            className={cn(
              "relative flex size-10 items-center justify-center rounded-[12px] shadow-[inset_0_-3px_0_rgb(27_31_59/0.12),inset_0_2px_0_rgb(255_255_255/0.35)] transition-[scale,translate] duration-300 ease-feder outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marke/60 disabled:cursor-not-allowed motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:hover:scale-112",
              rollRand,
              gewaehlt ? "ring-3 ring-marke ring-offset-2 ring-offset-card" : "ring-1 ring-foreground/15"
            )}
            style={{ background: farbe }}
          >
            {gewaehlt ? (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 20 }}>
                {/* Haken hell oder dunkel, je nachdem wie hell die Farbe ist */}
                {/* Schwelle 0,5: Darunter hat Weiß den besseren Kontrast, darüber (Orange, Hellblau, Grün, Rosa) die dunkle Tinte */}
                <Check className="size-5" strokeWidth={3} aria-hidden="true" style={{ color: helligkeit(farbe) > 0.5 ? "#1b1f3b" : "#ffffff" }} />
              </motion.span>
            ) : null}
          </motion.button>
        )
      })}
    </RadioGruppe>
  )
}
// ===== KI ENDE: Avatar-Editor „Dein Look“ (ganze Datei) =====
