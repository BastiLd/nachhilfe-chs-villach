"use client"

// ===== KI START: Begrüßung (ganze Datei) =====
// Vier Schritte auf einer eigenen Seite ohne App-Hülle (/willkommen):
//  1. Begrüßung: Erst steht nur ein Satz da (einmal pro Besuch; Tippen, Enter oder „Weiter“ überspringen ihn).
//     Dann erscheint eine glänzende Kugel mit dem Logo, um die Blasen mit Mitschülern und Fächern aufsteigen und
//     schweben (Idee aus „Wabi“). Die Kugel neigt sich in 3D zur Maus, die Blasen folgen je nach Tiefe.
//     Hier steht die Anmeldung („Mit dem Schulkonto anmelden“); „Weiter“ unten startet die kurze Tour.
//  2. Dein Tag: Ein Handy mit dem Tagesplan auf einem Schreibtisch mit Heft, Bleistift, Geodreieck
//     und Radiergummi. Im Handy hakt sich ein Termin nach dem anderen ab (Idee aus „Structured“).
//     Das Schaubild wird als Ganzes in den freien Platz eingepasst, damit das Handy nie abgeschnitten ist.
//  3. Dein Look: Die eigene Figur läuft herein und winkt, daneben ein Fotorahmen und Haftnotizen zum Look.
//     Standard ist das Profilfoto: Der Rahmen ist ein Knopf, darüber lädt man gleich hier ein Foto hoch
//     (Auswahl und Zuschneiden wie in „Dein Look“). Die Figur zeigt die App, solange jemand kein Foto hat.
//  4. Deine Daten: die Datenschutz-Info mit Kenntnisnahme. „Überspringen“ führt immer HIERHER,
//     nie daran vorbei. Erst danach geht es in die App (mit einem kurzen Konfetti-Wurf).
// Oben Schritt-Punkte (echte Knöpfe, die Markierung gleitet) und „Überspringen“. Unten „Zurück“ und „Weiter“
// (auf Schritt 1 statt „Zurück“ ein kurzer Hinweis direkt neben „Weiter“), darunter die Rechts-Links. Auf den
// Schritten 1 bis 3 klebt dieser ganze Fuß unten am Bildschirm: „Weiter“ steht damit immer an derselben Stelle,
// egal wie hoch ein Schritt ist (auch während des Einstiegssatzes). Am quer gehaltenen Handy stehen die
// Rechts-Links oben im Kopf, damit unten mehr Platz bleibt.
// Bedienung: Pfeiltasten links/rechts, Enter, am Handy wischen. Nach jedem Wechsel liegt der Fokus auf der
// Überschrift des neuen Schritts. Zwischen den Schritten dreht sich alles leicht in 3D weiter (wie eine Walze):
// Der alte Schritt blendet schnell aus, der neue kommt kurz danach, so liegt nie Text auf Text. Die
// Hintergrundfarbe läuft mit.
//
// Die Seite ist bewusst ein HELLES Bühnenbild, auch im dunklen Design: Alle Farb-Variablen werden hier
// auf die hellen Werte festgelegt (siehe `HELL`), damit Hintergrund UND Schrift zusammenpassen. Solange die
// Begrüßung zu sehen ist, gilt das auch für die ganze Seite (Scrollleiste, Rand beim Überscrollen, Dialoge
// wie „Foto zuschneiden“ und Meldungen), siehe `useHelleSeite`.
// „Weniger Bewegung“: nur Einblenden, nichts schwebt oder neigt sich, kein Konfetti, der Tagesplan steht still.

import { Fragment, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useDragControls, useTransform, type MotionValue, type PanInfo, type Variants } from "motion/react"
import { ArrowLeft, ArrowRight, Camera, CameraOff, Check, Globe, ImagePlus, Landmark, LoaderCircle, Palette, PenLine, School, Sigma, Sun } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { useHeute } from "@/components/heute-provider"
import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { useFotoVerwaltung, type FotoVerwaltung } from "@/components/avatar/foto-bereich"
import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { HereinLaufen } from "@/components/avatar/herein-laufen"
import { Hinweis } from "@/components/bausteine"
import { PersonAvatar } from "@/components/person-avatar"
import { elternOkOffen, kenntnisAktuell, KenntnisFormular } from "@/components/shell/datenschutz-wache"
import { Button } from "@/components/ui/button"
import { konfetti } from "@/components/willkommen/konfetti"
import { SchrittPunkte } from "@/components/willkommen/schritt-punkte"
import { useZeiger, type Zeiger } from "@/components/willkommen/use-zeiger"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { personVon } from "@/lib/abfragen"
import { begruessungGesehen } from "@/lib/aktionen"
import { hintergrundFarbe } from "@/lib/avatar"
import { appConfig } from "@/lib/config"
import { schulBasis, wochentagNr } from "@/lib/dates"
import { DATENSCHUTZ_VERSION, TESTPERSONEN } from "@/lib/modell"
import { footerLinks } from "@/lib/nav"
import { useAvatar, useBereit, useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const schritte = [
  { titel: "Willkommen", farbe: "#F4F1F3" },
  { titel: "Dein Tag", farbe: "#FAD4DA" },
  { titel: "Dein Look", farbe: "#FFF1C2" },
  { titel: "Deine Daten", farbe: "#DDF3E8" },
] as const

const LETZTER = schritte.length - 1
const SCHRITT_TITEL = schritte.map((s) => s.titel)

/** Helle Farbwerte fest für diese Seite (gleich wie `:root` in globals.css), unabhängig vom Design */
const HELL = {
  colorScheme: "light",
  "--ds-tinte": "#1b1f3b",
  "--ds-gedaempft": "#62667d",
  "--ds-papier": "#faf7f2",
  "--ds-karte": "#ffffff",
  "--ds-vertieft": "#f2eee7",
  "--ds-linie": "#e9e3d9",
  "--ds-primaer": "#5b5bf7",
  "--ds-primaer-hell": "#e6e5ff",
  "--ds-primaer-tief": "#3d3dc9",
  "--ds-akzent": "#ff7a45",
  "--ds-akzent-hell": "#ffe3d6",
  "--ds-akzent-tief": "#c9501f",
  "--ds-auf-akzent": "#1b1f3b",
  "--ds-minze": "#c7eedd",
  "--ds-pfirsich": "#ffdcc8",
  "--ds-lila": "#dfd8ff",
  "--ds-himmel": "#cfe6ff",
  "--ds-butter": "#fff0b8",
  "--ds-rosa": "#ffd3de",
  // Schriftfarben für Status (im dunklen Design sind sie hell und wären hier nicht lesbar)
  "--ds-gut-text": "#11704a",
  "--ds-achtung-text": "#8a5a00",
  "--ds-schlecht-text": "#b42339",
  "--ds-schatten-weich": "0 8px 24px rgb(27 31 59 / 0.08)",
  "--ds-schatten-knopf": "0 4px 0 rgb(27 31 59 / 0.22), inset 0 1.5px 0 rgb(255 255 255 / 0.35)",
  "--ds-schatten-knopf-gedrueckt": "0 1px 0 rgb(27 31 59 / 0.22), inset 0 1.5px 0 rgb(255 255 255 / 0.25)",
  "--ds-schatten-schwebend": "0 20px 40px rgb(27 31 59 / 0.16)",
  "--background": "#faf7f2",
  "--foreground": "#1b1f3b",
  "--card": "#ffffff",
  "--card-foreground": "#1b1f3b",
  "--popover": "#ffffff",
  "--popover-foreground": "#1b1f3b",
  "--primary": "#5b5bf7",
  "--primary-foreground": "#ffffff",
  "--secondary": "#e6e5ff",
  "--secondary-foreground": "#3d3dc9",
  "--muted": "#f2eee7",
  "--muted-foreground": "#62667d",
  "--accent": "#f2eee7",
  "--accent-foreground": "#1b1f3b",
  "--border": "#e9e3d9",
  "--input": "#e9e3d9",
  "--ring": "#5b5bf7",
  "--highlight-foreground": "#7a4f00",
} as React.CSSProperties

/**
 * Für das <html>-Element (siehe useHelleSeite): alle Farb-Variablen aus HELL, dazu Rundung und Überschriften-Schrift.
 * Diese beiden kann eine Schule ändern, und deren Regeln gelten weiter, solange die App im Hintergrund bereitliegt.
 */
const HELL_SEITE: [string, string][] = [
  ...Object.entries(HELL)
    .filter(([name]) => name.startsWith("--"))
    .map(([name, wert]): [string, string] => [name, String(wert)]),
  ["--ds-rundung", "12px"],
  ["--ds-schrift-titel", "var(--font-bricolage)"],
]
/** Gedämpfte Schrift des hellen Designs (5,9 : 1 auf Weiß) */
const HELL_GEDAEMPFT = "#62667d"

// Schritte drehen sich in Laufrichtung weiter wie auf einer Walze: vorwärts kommt der neue Schritt von rechts
// (leicht nach rechts gedreht), der alte geht nach links. Als Varianten mit `custom`, damit auch der Schritt,
// der gerade geht, die NEUE Richtung kennt. Die Perspektive dazu sitzt auf <main>.
// Bewegung als Feder, die Deckkraft aber getrennt: Der alte Schritt ist nach 0,14 s weg, der neue blendet erst
// danach ein. So liegt mitten im Wechsel nie Text auf Text.
const FEDER = { type: "spring", stiffness: 210, damping: 27 } as const
const gleiten: Variants = {
  herein: (richtung: number) => ({ opacity: 0, x: richtung * 64, rotateY: richtung * 9, scale: 0.98 }),
  da: { opacity: 1, x: 0, rotateY: 0, scale: 1, transition: { ...FEDER, opacity: { duration: 0.3, delay: 0.1, ease: "easeOut" } } },
  hinaus: (richtung: number) => ({
    opacity: 0,
    x: richtung * -64,
    rotateY: richtung * -9,
    scale: 0.98,
    transition: { ...FEDER, opacity: { duration: 0.14, ease: "easeIn" } },
  }),
}
const einblenden: Variants = {
  herein: { opacity: 0 },
  da: { opacity: 1, transition: { duration: 0.25, delay: 0.1 } },
  hinaus: { opacity: 0, transition: { duration: 0.12 } },
}

/** Wischen am Handy: so weit (px) oder so schnell (px/s) muss der Finger, damit der Schritt wechselt */
const WISCH_WEG = 72
const WISCH_TEMPO = 500

const titelId = (i: number) => `willkommen-titel-${i + 1}`

/**
 * Nach „Los geht’s“ hält Next die Begrüßung unsichtbar bereit (für die Zurück-Taste oder nach dem Abmelden).
 * Darum beginnt dann ein neuer Durchlauf: Kommt man wieder her, ist alles frisch wie beim ersten Öffnen
 * (Einstiegssatz, Markierung auf Punkt 1, Glanz auf „Weiter“).
 */
export function WillkommenScreen({ start = 0 }: { start?: number }) {
  const [durchlauf, setDurchlauf] = useState(0)
  const neuerDurchlauf = useCallback(() => setDurchlauf((n) => n + 1), [])
  return <WillkommenSeite key={durchlauf} start={start} onFertig={neuerDurchlauf} />
}

function WillkommenSeite({ start, onFertig }: { start: number; onFertig: () => void }) {
  const router = useRouter()
  const reduce = useWenigerBewegung()
  const bereit = useBereit()
  const d = useDaten()
  const ich = TESTPERSONEN.schueler
  // Foto hochladen gleich in Schritt 3 (Auswahl, Zuschneiden, Meldungen wie in „Dein Look“). Die Dialoge hängen
  // hier oben und nicht in der Bühne: Ziehen im Zuschnitt soll nicht die Bühne wischen.
  const foto = useFotoVerwaltung(ich)
  const anfang = Number.isInteger(start) && start >= 0 && start <= LETZTER ? start : 0
  const [schritt, setSchritt] = useState(anfang)
  const [richtung, setRichtung] = useState(1)
  // Der Einstiegssatz läuft nur einmal pro Besuch, nicht bei jedem Zurück zu Schritt 1 (und nicht nach ?schritt=…)
  const [introFertig, setIntroFertig] = useState(anfang !== 0)
  // Nach einem Wechsel bekommt die Überschrift des neuen Schritts den Fokus (nicht beim ersten Öffnen)
  const [fokusSchritt, setFokusSchritt] = useState<number | null>(null)
  // Der Glanz über „Weiter“ läuft einmal, wenn Schritt 1 zum ersten Mal ganz zu sehen ist
  const [glanzFertig, setGlanzFertig] = useState(false)
  const bestaetigt = kenntnisAktuell(d, ich)
  // Maus-Neigung nur dort, wo sie etwas bewegt (Blasen und Kugel, Handy auf dem Schreibtisch)
  const zeiger = useZeiger(!reduce && schritt <= 1)
  const introLaeuft = schritt === 0 && bereit && !reduce && !introFertig
  const mitWeiter = schritt < LETZTER
  const farbe = schritte[schritt].farbe
  useHelleSeite(farbe)

  const gehe = useCallback(
    (ziel: number) => {
      if (ziel === schritt || ziel < 0 || ziel > LETZTER) return
      // Wer weitergeht, hat den Einstiegssatz hinter sich und „Weiter“ gefunden (der Glanz kommt nicht noch einmal)
      setIntroFertig(true)
      setGlanzFertig(true)
      setRichtung(ziel > schritt ? 1 : -1)
      setSchritt(ziel)
      setFokusSchritt(ziel)
      // Ein langer Schritt (Handy quer, Datenschutz) war vielleicht gescrollt: der neue beginnt oben
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" })
    },
    [schritt]
  )

  // Tastatur: Pfeile links/rechts wechseln den Schritt, Enter geht weiter (oder überspringt den Einstiegssatz).
  // Eine gedrückt gehaltene Taste zählt nur einmal. In Eingabefeldern (Altersfrage, Häkchen) und in einem offenen
  // Dialog (Foto zuschneiden) gehören die Tasten dem Feld bzw. dem Dialog, auf Knöpfen und Links löst Enter den
  // Knopf selbst aus. Mit Alt (Browser zurück) oder anderen Zusatztasten passiert hier nichts.
  useEffect(() => {
    function taste(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return
      const ziel = e.target instanceof Element ? e.target : null
      if (ziel?.closest("input, textarea, select, [contenteditable]")) return
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault()
        gehe(schritt + (e.key === "ArrowRight" ? 1 : -1))
      } else if (e.key === "Enter") {
        if (ziel?.closest("a, button, summary, label, [role='button']")) return
        if (introLaeuft) setIntroFertig(true)
        else if (schritt < LETZTER) gehe(schritt + 1)
        else return
        e.preventDefault()
      }
    }
    window.addEventListener("keydown", taste)
    return () => window.removeEventListener("keydown", taste)
  }, [gehe, introLaeuft, schritt])

  /** Wischen nach links = weiter, nach rechts = zurück (wie Umblättern) */
  function gewischt(info: PanInfo) {
    const weit = Math.abs(info.offset.x) > WISCH_WEG
    const schnell = Math.abs(info.velocity.x) > WISCH_TEMPO && Math.abs(info.offset.x) > 24
    if (weit || schnell) gehe(schritt + (info.offset.x < 0 ? 1 : -1))
  }

  // Läuft Inhalt unter dem klebenden Fuß durch (langer Schritt, kleiner Bildschirm)? Dann bekommt der Fuß die
  // Farbe der Bühne und darüber einen weichen Übergang, damit der Inhalt sauber darunter verschwindet.
  // Der Merker sitzt am natürlichen Ende des Fußes: Ist er zu sehen, steht der Fuß an seinem Platz.
  const endeRef = useRef<HTMLDivElement>(null)
  const [klebt, setKlebt] = useState(false)
  useEffect(() => {
    const ende = endeRef.current
    if (!ende || !mitWeiter) return
    const beobachter = new IntersectionObserver(([eintrag]) => setKlebt(!eintrag.isIntersecting))
    beobachter.observe(ende)
    return () => beobachter.disconnect()
  }, [mitWeiter])
  const schleier = mitWeiter && klebt

  /** Begrüßung abschließen. Die Seite bleibt im Hintergrund erhalten, darum zugleich einen neuen Durchlauf starten. */
  function fertig(ziel: "/" | "/look", knopf?: Element) {
    begruessungGesehen()
    // Kleiner Abschluss: Konfetti aus dem Knopf, es fliegt über der Startseite zu Ende
    if (knopf) konfetti(knopf)
    // Schritt 4 ist am Handy länger als der Bildschirm: Die App soll oben beginnen, nicht mitten auf der Seite
    window.scrollTo({ top: 0 })
    startTransition(() => {
      router.push(ziel)
      onFertig()
    })
  }

  return (
    // Die Hintergrundfarbe wechselt per CSS-Übergang, nicht per Motion: Fuß und Übergang darüber erben die
    // laufende Farbe (`inherit`), so wechselt alles gemeinsam.
    <div
      style={{ ...HELL, backgroundColor: farbe }}
      className={cn("relative flex min-h-dvh flex-col overflow-x-clip text-tinte", !reduce && "transition-[background-color] duration-600 ease-in-out")}
    >
      {/* Weiches Licht von oben: macht die Bühne plastischer, ohne ihre Farbe zu ändern */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_28%,rgb(255_255_255/0.55),transparent_72%)]" />

      {/* Kopf: Schritt-Punkte und Überspringen (am quer gehaltenen Handy dazwischen die Rechts-Links). Kopf und Fuß
          stehen in derselben Spalte wie der Inhalt, damit „Weiter“ auf breiten Bildschirmen nicht in der Ecke landet. */}
      <header className="relative z-10 mx-auto flex min-h-14 w-full max-w-xl items-center justify-between gap-2 px-3 pt-2 md:pt-5 lg:max-w-5xl lg:px-7 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2">
        <SchrittPunkte titel={SCHRITT_TITEL} aktiv={schritt} onWahl={gehe} reduce={reduce} />
        <RechtsLinks className="hidden [@media(orientation:landscape)_and_(max-height:31rem)]:flex" />
        {schritt < LETZTER ? (
          <button
            type="button"
            onClick={() => gehe(LETZTER)}
            className="h-10 rounded-[10px] px-3 text-small font-bold text-tinte/70 outline-none hover:bg-tinte/5 hover:text-tinte focus-visible:ring-3 focus-visible:ring-marke/60"
          >
            Überspringen
          </button>
        ) : null}
      </header>

      <p className="sr-only" aria-live="polite">
        Schritt {schritt + 1} von {schritte.length}: {schritte[schritt].titel}
      </p>

      {/* Inhalt: füllt den Platz zwischen Kopf und Fuß; ist ein Schritt höher, scrollt die Seite unter dem Fuß durch */}
      <main id="inhalt" className="relative flex flex-1 flex-col perspective-[1600px]">
        <AnimatePresence mode="popLayout" initial={false} custom={richtung}>
          <Buehne key={schritt} richtung={richtung} reduce={reduce} schritt={schritt} onWisch={gewischt}>
            {schritt === 0 ? (
              <Begruessung
                reduce={reduce}
                bereit={bereit}
                introFertig={introFertig}
                onIntroFertig={setIntroFertig}
                fokus={fokusSchritt === 0}
                zeiger={zeiger}
                // Ohne echte Anmeldung: direkt zur Datenschutz-Info; ist sie schon bestätigt, gleich in die App
                // (ohne Konfetti: Das gibt es nur zum Abschluss der Tour)
                onAnmelden={() => (bestaetigt ? fertig("/") : gehe(LETZTER))}
              />
            ) : null}
            {/* Eigene AnimatePresence: So spielen die Auftritte im Schritt auch beim direkten Aufruf (?schritt=2) */}
            {schritt === 1 ? (
              <AnimatePresence>
                <Tagesplan key="tag" reduce={reduce} fokus={fokusSchritt === 1} zeiger={zeiger} />
              </AnimatePresence>
            ) : null}
            {schritt === 2 ? (
              <AnimatePresence>
                <DeinLook key="look" reduce={reduce} bereit={bereit} fokus={fokusSchritt === 2} foto={foto} />
              </AnimatePresence>
            ) : null}
            {schritt === 3 ? (
              <DeineDaten
                bereit={bereit}
                bestaetigt={bestaetigt}
                elternOffen={elternOkOffen(d, ich)}
                vorname={personVon(d, ich)?.vorname ?? ""}
                fokus={fokusSchritt === 3}
                onLos={(knopf) => fertig("/", knopf)}
                onLook={(knopf) => fertig("/look", knopf)}
              />
            ) : null}
          </Buehne>
        </AnimatePresence>
      </main>

      {/* Fuß: Zurück und Weiter, darunter die Rechts-Links. Auf den Schritten 1 bis 3 klebt er unten: Ist der
          Inhalt kürzer, steht er dort ohnehin, ist er länger, läuft der Inhalt darunter durch. Die Leiste ist auf
          jedem Schritt gleich hoch, „Weiter“ steht also immer an derselben Stelle. */}
      <div className={cn("relative z-20", mitWeiter && "sticky bottom-0")} style={schleier ? { backgroundColor: "inherit" } : undefined}>
        {schleier ? (
          // Dieselbe (mitlaufende) Farbe wie die Bühne, nach oben ausgeblendet
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-full h-8 [mask-image:linear-gradient(to_top,#000,transparent)]"
            style={{ backgroundColor: "inherit" }}
          />
        ) : null}
        <div className="mx-auto w-full max-w-xl px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:max-w-5xl lg:px-10 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="flex min-h-[4.5rem] items-center justify-between gap-3 [@media(orientation:landscape)_and_(max-height:31rem)]:min-h-16">
            <div className="shrink-0">
              <AnimatePresence initial={false}>
                {schritt > 0 ? (
                  <motion.button
                    key="zurueck"
                    type="button"
                    onClick={() => gehe(schritt - 1)}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    // -ml-4: Die Schrift steht bündig mit dem Inhalt, die Tippfläche ragt nach links hinaus
                    className="group -ml-4 flex h-12 items-center gap-2 rounded-[12px] px-4 font-bold text-tinte/80 outline-none hover:bg-tinte/5 hover:text-tinte focus-visible:ring-3 focus-visible:ring-marke/60"
                  >
                    <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                    Zurück
                  </motion.button>
                ) : null}
              </AnimatePresence>
            </div>
            {/* Rechts: „Weiter“ und auf Schritt 1 gleich daneben, was es macht (die Anmeldung steht oben im Inhalt) */}
            <div className="flex min-w-0 flex-1 items-center justify-end gap-3 sm:gap-4">
              <AnimatePresence initial={false}>
                {schritt === 0 ? (
                  <motion.p
                    key="neu"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="min-w-0 text-right text-small leading-snug font-semibold text-pretty max-[23rem]:text-[0.8125rem]"
                  >
                    <span className="block text-tinte/70">Neu hier?</span>
                    <span className="block">Noch drei kurze Schritte.</span>
                  </motion.p>
                ) : null}
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {mitWeiter ? (
                  <WeiterKnopf
                    key="weiter"
                    onClick={() => gehe(schritt + 1)}
                    glanz={schritt === 0 && bereit && !reduce && introFertig && !glanzFertig}
                    onGlanzFertig={() => setGlanzFertig(true)}
                  />
                ) : null}
              </AnimatePresence>
            </div>
          </div>
          <RechtsLinks className="[@media(orientation:landscape)_and_(max-height:31rem)]:hidden" />
        </div>
      </div>
      {/* Merker für „klebt der Fuß?“ (siehe oben); nimmt keinen Platz ein */}
      <div ref={endeRef} aria-hidden="true" className="-mt-px h-px" />

      {/* Dateiauswahl und Dialoge zum Profilfoto (Schritt 3) */}
      {foto.elemente}
    </div>
  )
}

/**
 * Solange die Begrüßung zu sehen ist, ist die ganze Seite hell, nicht nur die Bühne: Scrollleiste, der Rand beim
 * Überscrollen (Farbe der Bühne) und alles, was außerhalb der Bühne aufgeht (Foto zuschneiden, Meldungen).
 * Wird die Seite versteckt (nach „Los geht’s“), räumen die Effekte auf und alles ist wieder wie vorher.
 * Die Farbe der Browser-Leiste am Handy steht in app/(pur)/willkommen/page.tsx.
 */
function useHelleSeite(farbe: string) {
  useLayoutEffect(() => {
    const html = document.documentElement
    for (const [name, wert] of HELL_SEITE) html.style.setProperty(name, wert)
    html.style.colorScheme = "light"
    // Meldungen (sonner) sind damit weiß. Im dunklen Design färbt sonner die zweite Zeile aber fest hellgrau
    // (für seinen dunklen Hintergrund): Solange die Begrüßung zu sehen ist, bekommt sie die gedämpfte Schrift.
    const meldungen = document.createElement("style")
    meldungen.textContent = `[data-sonner-toaster][data-sonner-theme="dark"] [data-description]{color:${HELL_GEDAEMPFT}}`
    document.head.appendChild(meldungen)
    return () => {
      for (const [name] of HELL_SEITE) html.style.removeProperty(name)
      // So, wie next-themes es setzt: passend zur Klasse am <html>
      html.style.colorScheme = html.classList.contains("dark") ? "dark" : "light"
      meldungen.remove()
    }
  }, [])
  useLayoutEffect(() => {
    const { style } = document.body
    style.backgroundColor = farbe
    return () => {
      style.backgroundColor = ""
    }
  }, [farbe])
}

/** Datenschutz, Cookies, Impressum: unten im Fuß, am quer gehaltenen Handy oben im Kopf */
function RechtsLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Rechtliches" className={cn("flex flex-wrap justify-center", className)}>
      {footerLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          // Ganz schmale Handys (320 px): etwas weniger Rand, damit die drei Links in einer Zeile bleiben
          className="flex h-10 items-center rounded-[8px] px-3 text-small font-semibold text-tinte/70 underline-offset-2 outline-none hover:text-tinte hover:underline focus-visible:ring-3 focus-visible:ring-marke/60 max-[23rem]:px-2"
        >
          {link.title}
        </Link>
      ))}
    </nav>
  )
}

/**
 * Ein Schritt auf der Bühne: gleitet herein und hinaus und lässt sich am Handy wischen.
 * Wischen beginnt nur mit dem Finger (Maus markiert weiter Text) und nur waagrecht: `touch-action: pan-y`
 * lässt das senkrechte Scrollen beim Browser, das Zoomen mit zwei Fingern bleibt auch erlaubt.
 * Jeder Schritt hat seine eigene Wisch-Steuerung, damit ein Schritt, der gerade geht, nicht mitgezogen wird.
 */
function Buehne({
  richtung,
  reduce,
  schritt,
  onWisch,
  children,
}: {
  richtung: number
  reduce: boolean
  schritt: number
  onWisch: (info: PanInfo) => void
  children: React.ReactNode
}) {
  const wischen = useDragControls()
  return (
    <motion.div
      custom={richtung}
      variants={reduce ? einblenden : gleiten}
      initial="herein"
      animate="da"
      exit="hinaus"
      transition={FEDER}
      drag="x"
      dragListener={false}
      dragControls={wischen}
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      // Am ersten und letzten Schritt gibt das Gummi nur wenig nach: Dort geht es nicht weiter
      dragElastic={{ left: schritt < LETZTER ? 0.45 : 0.08, right: schritt > 0 ? 0.45 : 0.08 }}
      dragMomentum={false}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") wischen.start(e)
      }}
      onDragEnd={(_, info) => onWisch(info)}
      style={{ touchAction: "pan-y pinch-zoom" }}
      className="flex w-full flex-1 flex-col"
    >
      {children}
    </motion.div>
  )
}

/** Der dunkle Hauptknopf unten rechts (3D-Knopf mit Kante, sinkt beim Drücken ein) */
function WeiterKnopf({ onClick, glanz, onGlanzFertig }: { onClick: () => void; glanz: boolean; onGlanzFertig: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className="group relative flex h-14 shrink-0 items-center gap-2 rounded-[16px] bg-tinte px-6 font-bold text-white shadow-[0_4px_0_rgb(0_0_0/0.28),inset_0_1.5px_0_rgb(255_255_255/0.18)] outline-none transition-[background-color,box-shadow,translate] duration-150 hover:bg-[#272c52] focus-visible:ring-3 focus-visible:ring-marke/60 active:translate-y-[3px] active:shadow-[0_1px_0_rgb(0_0_0/0.28),inset_0_1.5px_0_rgb(255_255_255/0.12)]"
    >
      Weiter
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      {/* Ein einziger schräger Glanz-Streifen zieht über den Knopf: zeigt Neuen, wo es weitergeht.
          Eigene AnimatePresence: Die Leiste lässt „Weiter“ ohne Auftritt erscheinen (initial={false}), und das
          gälte sonst auch für den Glanz, der erst später dazukommt. Die Schräge ist ein Motion-Wert, weil Motion
          die Verschiebung als transform setzt und eine Tailwind-Schräge damit überschreiben würde. */}
      <AnimatePresence>
        {glanz ? (
          <span key="glanz" aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
            <motion.span
              className="absolute inset-y-0 left-0 w-2/5 bg-linear-to-r from-transparent via-white/35 to-transparent"
              initial={{ x: "-130%", skewX: -20 }}
              animate={{ x: "340%", skewX: -20 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.9, delay: 1.3, ease: [0.45, 0, 0.2, 1] }}
              onAnimationComplete={onGlanzFertig}
            />
          </span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  )
}

/** Überschrift eines Schritts. Bekommt nach einem Wechsel den Fokus, damit Screenreader dort weiterlesen. */
function Titel({ schritt, fokus, className, children }: { schritt: number; fokus: boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (fokus) ref.current?.focus({ preventScroll: true })
  }, [fokus])
  return (
    <h1 ref={ref} id={titelId(schritt)} tabIndex={-1} className={cn(titelKlasse, "outline-none", className)}>
      {children}
    </h1>
  )
}

// Größe wächst mit der Breite, bleibt aber auf niedrigen Bildschirmen (Handy quer) kleiner
const titelKlasse = "font-heading text-[length:min(max(2.25rem,5.4vw),8.5dvh,3.5rem)] leading-[1.08] font-extrabold tracking-[-0.02em] text-balance"

/**
 * Schritte 2 bis 4: am Handy und Tablet untereinander (Tablet: mittige Spalte), ab lg Text und Bild nebeneinander.
 * Am quer gehaltenen Handy (niedrig und breit) auch nebeneinander und so breit wie Kopf und Fuß.
 */
const spalten =
  "mx-auto flex w-full max-w-xl flex-1 flex-col px-6 lg:max-w-5xl lg:flex-row lg:items-center lg:px-10 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:flex-row [@media(orientation:landscape)_and_(max-height:31rem)]:items-center [@media(orientation:landscape)_and_(max-height:31rem)]:gap-8"

/**
 * Schaubild mit fester Entwurfsgröße in seinen Platz einpassen: `platz` gibt den Raum vor (Breite und Höhe aus
 * dem Layout), `bild` hat die Entwurfsgröße und wird als Ganzes skaliert (`scale` ändert das Layout nicht, darum
 * misst sich nichts im Kreis). So passt das Handy samt Inhalt auf jeden Bildschirm, statt abgeschnitten zu werden.
 */
function useEinpassen(hoechstens: number) {
  const platz = useRef<HTMLDivElement>(null)
  const bild = useRef<HTMLDivElement>(null)
  const [mass, setMass] = useState(1)
  useLayoutEffect(() => {
    const p = platz.current
    const b = bild.current
    if (!p || !b) return
    const rechnen = () => {
      if (!p.clientWidth || !p.clientHeight || !b.offsetWidth || !b.offsetHeight) return
      const m = Math.min(hoechstens, p.clientWidth / b.offsetWidth, p.clientHeight / b.offsetHeight)
      setMass(Math.round(m * 1000) / 1000)
    }
    rechnen()
    const beobachter = new ResizeObserver(rechnen)
    beobachter.observe(p)
    beobachter.observe(b)
    return () => beobachter.disconnect()
  }, [hoechstens])
  return { platz, bild, mass }
}

// ---------------------------------------------------------------------------
// 1. Begrüßung mit schwebenden Blasen
// ---------------------------------------------------------------------------

type Blase = { x: number; y: number; r: number; art: "person" | "fach"; id: string; dauer: number; verzug: number }
type Versatz = { x: MotionValue<number>; y: MotionValue<number> }

const fachSymbole = [Sigma, PenLine, Globe, Landmark, Sun]
const fachFarben = ["#BCDCFF", "#FFC8D6", "#BDECCF", "#FFD2B9", "#FFEBA0"]

// Feste Anordnung (x in Prozent der Breite, y von 0 = oben bis 48 = auf Höhe der Kugel),
// damit Server und Browser gleich zeichnen. Alle Personen sind erfunden.
const blasen: Blase[] = [
  { x: 50, y: 8, r: 34, art: "person", id: "jakob-wieser", dauer: 6, verzug: 0 },
  { x: 32, y: 16, r: 26, art: "fach", id: "0", dauer: 7, verzug: 0.4 },
  { x: 68, y: 15, r: 30, art: "person", id: "sophie-gruber", dauer: 6.5, verzug: 0.2 },
  { x: 20, y: 31, r: 36, art: "person", id: "marie-ogris", dauer: 7.5, verzug: 0.1 },
  { x: 80, y: 30, r: 38, art: "person", id: "hannah-pichler", dauer: 6.8, verzug: 0.5 },
  { x: 40, y: 27, r: 20, art: "fach", id: "2", dauer: 5.5, verzug: 0.3 },
  { x: 60, y: 28, r: 22, art: "fach", id: "1", dauer: 6.2, verzug: 0.6 },
  { x: 9, y: 14, r: 22, art: "fach", id: "3", dauer: 7.2, verzug: 0.7 },
  { x: 91, y: 12, r: 24, art: "person", id: "felix-hribernig", dauer: 6.6, verzug: 0.25 },
  { x: 12, y: 48, r: 18, art: "fach", id: "4", dauer: 6.4, verzug: 0.8 },
  { x: 88, y: 48, r: 20, art: "fach", id: "0", dauer: 5.8, verzug: 0.35 },
  { x: 28, y: 4, r: 18, art: "person", id: "luca-wernig", dauer: 7, verzug: 0.9 },
  { x: 74, y: 3, r: 20, art: "fach", id: "2", dauer: 6, verzug: 0.15 },
]

const EINSTIEG = ["Lernen", "klappt", "besser", "zusammen."]

function Begruessung({
  reduce,
  bereit,
  introFertig,
  onIntroFertig,
  fokus,
  zeiger,
  onAnmelden,
}: {
  reduce: boolean
  bereit: boolean
  introFertig: boolean
  onIntroFertig: (fertig: boolean) => void
  fokus: boolean
  zeiger: Zeiger
  onAnmelden: () => void
}) {
  // Erst nur der Satz, dann die ganze Begrüßung. Vor dem Start im Browser steht noch nichts da
  // (der Satz blendet ohnehin erst ein), so stimmt auch „weniger Bewegung“ vom ersten Bild an.
  const zeigtSatz = bereit && !reduce && !introFertig
  const zeigtAlles = bereit && (reduce || introFertig)

  // Der Satz steht 1,6 Sekunden da. Wer irgendwo hintippt oder klickt, überspringt ihn
  // (Enter und „Weiter“ gehen auch, siehe oben).
  useEffect(() => {
    if (!zeigtSatz) return
    const weiter = () => onIntroFertig(true)
    const t = window.setTimeout(weiter, 1600)
    window.addEventListener("pointerdown", weiter)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener("pointerdown", weiter)
    }
  }, [zeigtSatz, onIntroFertig])

  return (
    <div className={cn("flex flex-1 flex-col items-center", zeigtSatz && "cursor-pointer")}>
      <AnimatePresence mode="wait">
        {zeigtSatz ? <EinstiegsSatz key="satz" /> : null}
        {zeigtAlles ? (
          // Hochkant untereinander: Die Blasen füllen den Platz, der über Text und Anmeldung frei bleibt (so passt
          // alles auch auf ein kleines Handy). Am quer gehaltenen Handy stehen Blasen und Text nebeneinander.
          <motion.div
            key="alles"
            className="flex w-full flex-1 flex-col items-center [@media(orientation:landscape)_and_(max-height:31rem)]:flex-row"
            initial="aus"
            animate="an"
          >
            <BlasenFeld reduce={reduce} zeiger={zeiger} />

            {/* Hochkant „unsichtbar“ (contents): Text und Anmeldung stehen dann direkt in der Spalte, die Anmeldung
                rutscht nach unten. Quer ist es die rechte Spalte. */}
            <div className="contents [@media(orientation:landscape)_and_(max-height:31rem)]:flex [@media(orientation:landscape)_and_(max-height:31rem)]:flex-1 [@media(orientation:landscape)_and_(max-height:31rem)]:flex-col [@media(orientation:landscape)_and_(max-height:31rem)]:items-center [@media(orientation:landscape)_and_(max-height:31rem)]:justify-center">
              <motion.div
                className="mt-6 px-6 text-center [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:portrait)_and_(max-height:44rem)]:mt-3"
                variants={{ aus: { opacity: 0, y: 16 }, an: { opacity: 1, y: 0 } }}
                transition={{ delay: reduce ? 0 : 0.25, duration: 0.5 }}
              >
                <Titel schritt={0} fokus={fokus}>
                  Willkommen bei {appConfig.appName}.
                </Titel>
                <p className="mt-2 font-heading text-h3 text-balance text-tinte/70 md:text-h2 [@media(orientation:landscape)_and_(max-height:31rem)]:text-h3">
                  {/* Geschütztes Leerzeichen vor dem Strich: Er bleibt am Ende der ersten Zeile */}
                  Schüler helfen Schülern&nbsp;– an der {appConfig.schoolName}.
                </p>
              </motion.div>

              {/* Anmeldung. „Weiter“ unten ist die kurze Tour für alle, die neu sind. */}
              <motion.div
                className="mt-auto grid w-full max-w-sm grid-cols-1 gap-2.5 px-6 pt-6 pb-1 [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:pt-4 [@media(orientation:portrait)_and_(max-height:44rem)]:pt-4"
                variants={{ aus: { opacity: 0, y: 24 }, an: { opacity: 1, y: 0 } }}
                transition={{ delay: reduce ? 0 : 0.45, type: "spring", stiffness: 200, damping: 24 }}
              >
                <button
                  type="button"
                  onClick={onAnmelden}
                  className="flex h-13 items-center justify-center gap-3 rounded-[14px] bg-white px-4 font-bold shadow-[0_3px_0_rgb(27_31_59/0.12),0_10px_24px_rgb(27_31_59/0.08)] outline-none transition-[translate,box-shadow] duration-150 hover:-translate-y-px hover:shadow-[0_4px_0_rgb(27_31_59/0.12),0_14px_28px_rgb(27_31_59/0.1)] focus-visible:ring-3 focus-visible:ring-marke/60 active:translate-y-[2px] active:shadow-[0_1px_0_rgb(27_31_59/0.12),0_6px_14px_rgb(27_31_59/0.06)]"
                >
                  <School className="size-5 text-marke" aria-hidden="true" />
                  Mit dem Schulkonto anmelden
                </button>
                <p className="text-center text-xs text-balance text-tinte/70">Im Prototyp gibt es noch keine Anmeldung: Du schaust als Testperson herein.</p>
              </motion.div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

/** „Lernen klappt besser zusammen.“: Wort für Wort klappt der Satz in 3D nach vorne */
function EinstiegsSatz() {
  return (
    <motion.p
      className="my-auto max-w-md px-6 text-center font-heading text-h2 perspective-[600px] md:text-h1"
      exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
      transition={{ duration: 0.45 }}
    >
      {EINSTIEG.map((wort, i) => (
        <Fragment key={wort}>
          {i > 0 ? " " : null}
          <motion.span
            className={cn("inline-block origin-bottom", i === EINSTIEG.length - 1 && "text-marke")}
            initial={{ opacity: 0, y: 16, rotateX: -75 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 20, delay: 0.1 + i * 0.09 }}
          >
            {wort}
          </motion.span>
        </Fragment>
      ))}
    </motion.p>
  )
}

/**
 * Blasen rund um die Kugel. Hochkant füllt das Feld den freien Platz über Text und Anmeldung (mindestens 180 px,
 * höchstens 480 px); am quer gehaltenen Handy steht es links neben dem Text und ist so hoch wie der Platz zwischen
 * Kopf und Fuß. `--blase` ist die Größe von „1“ in px: am Handy 1 px, ab md 1,45 px, auf niedrigen Bildschirmen
 * weniger, damit die Blasen dort nicht ineinander laufen.
 */
function BlasenFeld({ reduce, zeiger }: { reduce: boolean; zeiger: Zeiger }) {
  return (
    <div className="relative max-h-[480px] min-h-[180px] w-full flex-1 [--blase:min(1px,0.25dvh)] md:[--blase:min(1.45px,0.2dvh)] [@media(orientation:landscape)_and_(max-height:31rem)]:max-h-none [@media(orientation:landscape)_and_(max-height:31rem)]:min-h-0 [@media(orientation:landscape)_and_(max-height:31rem)]:w-1/2 [@media(orientation:landscape)_and_(max-height:31rem)]:flex-none [@media(orientation:landscape)_and_(max-height:31rem)]:self-stretch [@media(orientation:portrait)_and_(max-height:44rem)]:[--blase:0.9px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-24" aria-hidden="true">
        {blasen.map((b, i) => (
          <SchwebeBlase key={i} blase={b} i={i} reduce={reduce} zeiger={zeiger} />
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-hidden="true">
        <Kugel reduce={reduce} zeiger={zeiger} />
      </div>
    </div>
  )
}

/** Eine Blase: steigt auf, schwebt, und folgt der Maus je nach Tiefe (große Blasen sind näher und folgen stärker) */
function SchwebeBlase({ blase: b, i, reduce, zeiger }: { blase: Blase; i: number; reduce: boolean; zeiger: Zeiger }) {
  const tiefe = (b.r - 14) / 24
  const x = useTransform(zeiger.x, (v) => v * 18 * tiefe)
  const y = useTransform(zeiger.y, (v) => v * 12 * tiefe)
  // Der Glanzpunkt wandert ein wenig gegen die Bewegung, so wirkt die Blase wie eine Glaskugel
  const glanz = { x: useTransform(zeiger.x, (v) => v * -3), y: useTransform(zeiger.y, (v) => v * -3) }
  return (
    <motion.div
      className="absolute"
      style={{
        left: `${b.x}%`,
        top: `${(b.y / 48) * 100}%`,
        width: `calc(${b.r * 2} * var(--blase))`,
        height: `calc(${b.r * 2} * var(--blase))`,
        marginLeft: `calc(${-b.r} * var(--blase))`,
      }}
      variants={{
        aus: reduce ? { opacity: 0 } : { opacity: 0, y: 160, scale: 0.4 },
        an: { opacity: 1, y: 0, scale: 1 },
      }}
      transition={{ type: "spring", stiffness: 90, damping: 14, delay: reduce ? 0 : 0.15 + b.verzug * 0.8 }}
    >
      <motion.div className="size-full" style={{ x, y }}>
        <motion.div
          className="size-full"
          animate={reduce ? undefined : { y: [0, -14, 0], x: [0, i % 2 ? 6 : -6, 0] }}
          transition={{ duration: b.dauer, repeat: Infinity, ease: "easeInOut", delay: b.verzug }}
        >
          <BlasenInhalt blase={b} glanz={glanz} />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

/** Kugel mit Logo: neigt sich in 3D zur Maus, das Logo schwebt dabei über der Oberfläche */
function Kugel({ reduce, zeiger }: { reduce: boolean; zeiger: Zeiger }) {
  const x = useTransform(zeiger.x, (v) => v * 8)
  const y = useTransform(zeiger.y, (v) => v * 6)
  const rotateY = useTransform(zeiger.x, (v) => v * 22)
  const rotateX = useTransform(zeiger.y, (v) => v * -18)
  const lichtX = useTransform(zeiger.x, (v) => v * -9)
  const lichtY = useTransform(zeiger.y, (v) => v * -9)
  return (
    <motion.div variants={{ aus: reduce ? { opacity: 0 } : { scale: 0.3, opacity: 0 }, an: { scale: 1, opacity: 1 } }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
      <motion.div style={{ x, y, rotateX, rotateY, transformPerspective: 520, transformStyle: "preserve-3d" }}>
        <motion.div
          className="relative flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#e6e5ff_35%,#c9c3ff_60%,#ffb48f_100%)] shadow-[0_18px_40px_rgb(91_91_247/0.28),inset_0_-8px_18px_rgb(255_122_69/0.25),inset_0_6px_10px_rgb(255_255_255/0.9)]"
          style={{ transformStyle: "preserve-3d" }}
          animate={reduce ? undefined : { y: [0, -6, 0], rotate: [0, 3, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Glanzpunkt: wandert gegen die Neigung wie Licht auf einer echten Kugel */}
          <motion.span
            className="pointer-events-none absolute top-[10%] left-[16%] size-[40%] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.9),transparent_68%)]"
            style={{ x: lichtX, y: lichtY }}
          />
          <motion.span className="relative" style={{ z: 26 }}>
            <AppLogo className="size-12 drop-shadow-[0_3px_6px_rgb(91_91_247/0.35)]" />
          </motion.span>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

function BlasenInhalt({ blase, glanz }: { blase: Blase; glanz: Versatz }) {
  if (blase.art === "person") return <PersonBlase id={blase.id} glanz={glanz} />
  const i = Number(blase.id)
  const Icon = fachSymbole[i]
  return (
    <span
      className="relative flex size-full items-center justify-center rounded-full shadow-[0_8px_18px_rgb(27_31_59/0.14),inset_0_-4px_10px_rgb(27_31_59/0.12)]"
      style={{ background: `radial-gradient(circle at 30% 25%, #fff 0%, ${fachFarben[i]} 55%, ${fachFarben[i]} 100%)` }}
    >
      <Icon className="size-[45%] text-tinte/70" />
      <Glanz versatz={glanz} />
    </span>
  )
}

/** Mitschülerin oder Mitschüler: Profilfoto, solange keins da ist (oder es nicht lädt) die gezeichnete Figur */
function PersonBlase({ id, glanz }: { id: string; glanz: Versatz }) {
  const config = useAvatar(id)
  const { foto, fehler } = useAnzeigeFoto(id)
  return (
    <span
      className="relative block size-full overflow-hidden rounded-full shadow-[0_8px_18px_rgb(27_31_59/0.18)]"
      style={{ background: hintergrundFarbe[config.hintergrund] }}
    >
      {foto ? <FotoBild src={foto} onFehler={fehler} /> : <AvatarFigure config={config} crop="buste" className="size-full" />}
      <span className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_-4px_10px_rgb(27_31_59/0.12)]" />
      <Glanz versatz={glanz} />
    </span>
  )
}

/** Glanzpunkt oben links und ein schwacher Gegenschein unten rechts */
function Glanz({ versatz }: { versatz: Versatz }) {
  return (
    <>
      <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_70%_85%,rgb(255_255_255/0.25)_0%,transparent_30%)]" />
      <motion.span
        className="pointer-events-none absolute top-[6%] left-[12%] size-[42%] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.75)_0%,transparent_70%)]"
        style={{ x: versatz.x, y: versatz.y }}
      />
    </>
  )
}

// ---------------------------------------------------------------------------
// 2. Tagesplan auf dem Schreibtisch
// ---------------------------------------------------------------------------

const plan = [
  { zeit: "13:30 – 14:30", fach: "Englisch", mit: "mit Sophie", id: "sophie-gruber", farbe: "#BDECCF" },
  { zeit: "14:45 – 15:45", fach: "Mathematik", mit: "mit Jakob · online", id: "jakob-wieser", farbe: "#BCDCFF" },
  { zeit: "16:00 – 16:30", fach: "Italienisch", mit: "mit Marie", id: "marie-ogris", farbe: "#FFD2B9" },
]

const WOCHENTAGE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag"]

function Tagesplan({ reduce, fokus, zeiger }: { reduce: boolean; fokus: boolean; zeiger: Zeiger }) {
  // Das Handy zeigt den heutigen Schultag; am Wochenende und in den Ferien den nächsten (dann mit Namen statt „Heute“)
  const heute = useHeute()
  const planTag = schulBasis(heute)
  const tagNr = wochentagNr(planTag) - 1
  const kopf = planTag === heute ? "Heute" : WOCHENTAGE[tagNr]
  // Ein Termin nach dem anderen wird abgehakt; bei „weniger Bewegung“ steht das Bild still
  const [takt, setTakt] = useState(0)
  useEffect(() => {
    if (reduce) return
    const t = window.setInterval(() => setTakt((n) => (n >= plan.length ? 0 : n + 1)), 1300)
    return () => window.clearInterval(t)
  }, [reduce])
  const erledigt = reduce ? 2 : takt
  // Das Handy kippt leicht zur Maus, der Schreibtisch darunter verschiebt sich dagegen: wirkt räumlich
  const kippY = useTransform(zeiger.x, (v) => v * 9)
  const kippX = useTransform(zeiger.y, (v) => v * -7)
  const tischX = useTransform(zeiger.x, (v) => v * -10)
  const tischY = useTransform(zeiger.y, (v) => v * -6)
  // Hochkant und quer füllt das Schaubild den freien Platz (am Tablet etwas größer, nie abgeschnitten);
  // ab lg hat es feste Maße wie bisher (dort ist das Bild so groß wie sein Platz)
  const { platz, bild, mass } = useEinpassen(1.2)

  return (
    // Nebeneinander erst ab lg: Am Tablet hochkant bliebe für den Text neben dem Handy nur ein schmaler Streifen
    <div className={cn(spalten, "lg:gap-16")}>
      <div className="pt-4 lg:max-w-sm lg:pt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:pt-0">
        <Titel schritt={1} fokus={fokus} className="text-[#3f5a88]">
          Dein Tag, <span className="text-[#b83d5a]">geplant</span>.
        </Titel>
        <p className="mt-3 text-body text-pretty text-[#34496f] lg:max-w-xs">
          Tutorinnen und Tutoren aus deiner Schule, Termine und Förderkurse an einem Ort. Nach der Stunde hakst du ab, ob sie stattgefunden hat.
        </p>
      </div>

      {/* Reines Schaubild: für Screenreader steht alles im Text daneben.
          Platz: hochkant der Rest unter dem Text, quer die rechte Seite, ab lg höher als breit (sonst würde das
          Handy auf breiten, niedrigen Bildschirmen zum Tablet). Darin das Bild in Entwurfsgröße, eingepasst. */}
      <div
        ref={platz}
        aria-hidden="true"
        className="relative mt-5 min-h-56 w-full flex-1 lg:mx-auto lg:mt-0 lg:h-[clamp(420px,64dvh,600px)] lg:min-h-0 lg:w-[380px] lg:flex-none [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:min-h-0 [@media(orientation:landscape)_and_(max-height:31rem)]:self-stretch"
      >
        <div
          ref={bild}
          className="absolute top-1/2 left-1/2 h-[440px] w-[340px] -translate-x-1/2 -translate-y-1/2 perspective-[1100px] lg:size-full"
          style={{ scale: mass }}
        >
          <motion.div className="absolute inset-0" style={{ x: tischX, y: tischY }}>
            <Schreibtisch reduce={reduce} />
          </motion.div>
          <motion.div className="absolute inset-0" style={{ rotateX: kippX, rotateY: kippY }}>
            {/* Handy */}
            <motion.div
              className="absolute top-[6%] left-1/2 h-[88%] w-[62%] -translate-x-1/2 rounded-[34px] bg-[#2b2a33] p-2.5 shadow-[0_30px_50px_rgb(120_40_60/0.25)]"
              initial={reduce ? false : { y: 60, rotate: -4, opacity: 0 }}
              animate={{ y: 0, rotate: -2, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.1 }}
            >
              <div className="flex h-full flex-col overflow-hidden rounded-[26px] bg-[#fbf9fb] px-3 pt-6 text-[#1b1f3b]">
                <p className="font-heading text-[0.95rem] font-extrabold text-[#b83d5a]">{kopf}</p>
                <div className="mt-1 mb-3 flex gap-1">
                  {["Mo", "Di", "Mi", "Do", "Fr"].map((tag, i) => (
                    <span key={tag} className={cn("flex-1 rounded-[7px] py-1 text-center text-[0.6rem] font-bold", i === tagNr ? "bg-[#e0728a] text-white" : "bg-[#f3eef2] text-[#6f6979]")}>
                      {tag}
                    </span>
                  ))}
                </div>
                {/* Die Linie hinter den Bildern hängt an der Liste selbst (in einer Liste dürfen nur Einträge stehen) */}
                <ul className="relative grid grid-cols-1 gap-3 before:absolute before:top-3 before:bottom-3 before:left-[15px] before:w-[3px] before:rounded-full before:bg-[#f3d6dd] before:content-['']">
                  {plan.map((p, i) => {
                    const fertig = erledigt > i
                    return (
                      <li key={p.fach} className="relative flex items-center gap-2.5">
                        <span className="relative z-10 flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white" style={{ background: p.farbe }}>
                          <PersonAvatar id={p.id} size="sm" className="scale-110" />
                        </span>
                        <span className="grid min-w-0 flex-1 grid-cols-1">
                          <span className="text-[0.58rem] text-[#6f6979]">{p.zeit}</span>
                          <span className="relative w-fit max-w-full truncate text-[0.78rem] font-bold">
                            {p.fach}
                            <motion.span className="absolute top-1/2 left-0 h-[1.5px] w-full origin-left bg-[#1b1f3b]/60" initial={false} animate={{ scaleX: fertig ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.3 }} />
                          </span>
                          <span className="truncate text-[0.6rem] text-[#6f6979]">{p.mit}</span>
                        </span>
                        <motion.span
                          className={cn("flex size-5 shrink-0 items-center justify-center rounded-full ring-2", fertig ? "bg-[#b83d5a] ring-[#b83d5a]" : "ring-[#e5dbe1]")}
                          initial={false}
                          animate={fertig && !reduce ? { scale: [0.6, 1.25, 1] } : { scale: 1 }}
                          transition={{ duration: 0.35 }}
                        >
                          {fertig ? <Check className="size-3 text-white" strokeWidth={3.5} /> : null}
                        </motion.span>
                      </li>
                    )
                  })}
                </ul>
                <span className="mt-auto mb-3 ml-auto flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#e0728a] text-lg font-bold text-white">+</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

/**
 * Ein Teil auf dem Schreibtisch: fliegt einmal mit einer Feder herein (außen) und schwebt danach ruhig auf und ab
 * (innen). Getrennt, weil eine Wiederholung sonst auch das Hereinfliegen samt Einblenden immer wieder von vorn
 * abspielen würde (das Teil verschwand alle paar Sekunden und flog neu herein).
 */
function TischTeil({
  viewBox,
  className,
  von,
  lage,
  feder,
  dauer,
  hub,
  reduce,
  children,
}: {
  viewBox: string
  className: string
  von: { x?: number; y?: number; rotate: number }
  lage: number
  feder: { stiffness: number; damping: number; delay?: number }
  dauer: number
  hub: number
  reduce: boolean
  children: React.ReactNode
}) {
  return (
    <motion.div
      className={cn("absolute", className)}
      initial={reduce ? false : { opacity: 0, x: von.x ?? 0, y: von.y ?? 0, rotate: von.rotate }}
      animate={{ opacity: 1, x: 0, y: 0, rotate: lage }}
      transition={{ type: "spring", ...feder }}
    >
      <motion.svg
        viewBox={viewBox}
        className="block h-auto w-full overflow-visible"
        animate={reduce ? undefined : { y: [0, hub, 0] }}
        transition={{ duration: dauer, repeat: Infinity, ease: "easeInOut" }}
      >
        {children}
      </motion.svg>
    </motion.div>
  )
}

function Schreibtisch({ reduce }: { reduce: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Heft: am Handy weniger weit hinaus, sonst schneidet der Bildschirmrand die Schrift mitten im Wort ab */}
      <TischTeil
        viewBox="0 0 140 170"
        className="-top-[2%] -left-[13%] w-[48%] lg:-left-[22%] [@media(orientation:landscape)_and_(max-height:31rem)]:-left-[22%]"
        von={{ x: -60, rotate: -30 }}
        lage={-18}
        feder={{ stiffness: 90, damping: 14 }}
        dauer={6}
        hub={-6}
        reduce={reduce}
      >
        <rect x="6" y="6" width="128" height="158" rx="8" fill="#fff" />
        <rect x="6" y="6" width="128" height="158" rx="8" fill="none" stroke="#e9d6dc" strokeWidth="2" />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx="16" cy={22 + i * 16} r="3.2" fill="#e9d6dc" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M28 ${34 + i * 16} H124`} stroke="#f3e6ea" strokeWidth="1.5" />
        ))}
        <text x="34" y="56" fontFamily="var(--font-bricolage)" fontWeight="800" fontSize="17" fill="#c8506a" transform="rotate(-8 70 60)">
          Schularbeit
        </text>
        <text x="40" y="80" fontFamily="var(--font-bricolage)" fontWeight="800" fontSize="17" fill="#c8506a" transform="rotate(-8 70 80)">
          lernen ♥
        </text>
      </TischTeil>
      {/* Bleistift */}
      <TischTeil
        viewBox="0 0 30 200"
        className="top-[42%] -left-[8%] w-[9%] lg:-left-[14%] [@media(orientation:landscape)_and_(max-height:31rem)]:-left-[14%]"
        von={{ y: 80, rotate: 50 }}
        lage={38}
        feder={{ stiffness: 80, damping: 12, delay: 0.1 }}
        dauer={5}
        hub={8}
        reduce={reduce}
      >
        <rect x="5" y="20" width="20" height="150" fill="#F6C945" />
        <rect x="5" y="20" width="6" height="150" fill="#fff" opacity="0.35" />
        <rect x="5" y="4" width="20" height="18" rx="4" fill="#F27BA0" />
        <rect x="5" y="18" width="20" height="6" fill="#c9c3d6" />
        <path d="M5 170 L15 198 L25 170 Z" fill="#F2CFA0" />
        <path d="M12 189 L15 198 L18 189 Z" fill="#3A3550" />
      </TischTeil>
      {/* Geodreieck */}
      <TischTeil
        viewBox="0 0 200 110"
        className="top-[18%] -right-[30%] w-[62%]"
        von={{ x: 80, rotate: 40 }}
        lage={62}
        feder={{ stiffness: 70, damping: 14, delay: 0.15 }}
        dauer={7}
        hub={6}
        reduce={reduce}
      >
        <path d="M4 104 L196 104 L100 8 Z" fill="#f08aa0" opacity="0.75" />
        <path d="M50 92 L150 92 L100 42 Z" fill={schritte[1].farbe} />
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M${14 + i * 10} 104 V${i % 5 === 0 ? 92 : 97}`} stroke="#fff" strokeWidth="1.5" />
        ))}
      </TischTeil>
      {/* Radiergummi */}
      <TischTeil
        viewBox="0 0 90 50"
        className="-right-[16%] bottom-[2%] w-[30%]"
        von={{ y: 60, rotate: -40 }}
        lage={-22}
        feder={{ stiffness: 90, damping: 13, delay: 0.25 }}
        dauer={5.5}
        hub={-7}
        reduce={reduce}
      >
        <rect x="4" y="6" width="82" height="38" rx="14" fill="#fff" />
        <rect x="46" y="6" width="40" height="38" rx="0" fill="#8fb7f0" />
        <rect x="70" y="6" width="16" height="38" rx="10" fill="#8fb7f0" />
        <rect x="4" y="6" width="82" height="10" rx="5" fill="#fff" opacity="0.5" />
      </TischTeil>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. Dein Look: Figur läuft herein, Fotorahmen, Haftnotizen
// ---------------------------------------------------------------------------

// Die Notizen gehören zum Thema des Schritts: wer den Look sieht, dass er freiwillig ist und wo man ihn ändert
const notizFarben = [
  { farbe: "#CFE6FF", dreh: -3 },
  { farbe: "#C7EEDD", dreh: 2 },
  { farbe: "#FFDCC8", dreh: -1.5 },
] as const

function notizenFuer(fotosErlaubt: boolean) {
  const texte = [
    fotosErlaubt ? "Foto oder Figur – du entscheidest" : "Frisur, Brille, Outfit – du entscheidest",
    "Sehen nur Leute aus deiner Schule",
    "Jederzeit änderbar unter „Dein Look“",
  ]
  return texte.map((text, i) => ({ text, ...notizFarben[i] }))
}

function DeinLook({ reduce, bereit, fokus, foto: f }: { reduce: boolean; bereit: boolean; fokus: boolean; foto: FotoVerwaltung }) {
  const { foto, fehler } = useAnzeigeFoto(TESTPERSONEN.schueler)
  const fotosErlaubt = f.zustand !== "aus"
  const notizen = notizenFuer(fotosErlaubt)
  // Standard ist das Profilfoto; die Figur steht für alle, die (noch) keins haben. Hat die Schule Fotos
  // ausgeschaltet, sagt der Text das ehrlich, statt ein Foto anzubieten.
  const text =
    f.zustand === "aus"
      ? "An deiner Schule zeigen sich alle mit ihrer Figur. So muss niemand ein Foto von sich hochladen."
      : f.zustand === "da"
        ? "Andere sehen dein Profilfoto. Ohne Foto zeigt die App deine Figur. Beides kannst du jederzeit ändern."
        : f.zustand === "eltern"
          ? "Ein Profilfoto geht, sobald deine Eltern zugestimmt haben. Bis dahin sehen andere deine Figur."
          : f.zustand === "leer"
            ? "Ein Profilfoto ist freiwillig: Lade es gleich hier im Rahmen hoch. Ohne Foto sehen andere deine Figur."
            : "Andere sehen deine Figur."

  return (
    // Hochkant: Text, Figur, Notizen untereinander. Ab lg und quer: Figur links, Text und Notizen rechts.
    // Der Text steht im Code vorne: So kommt man mit der Tastatur von der Überschrift gleich zum Foto-Rahmen.
    <div className={cn(spalten, "lg:gap-14")}>
      <div className="order-1 pt-4 lg:order-2 lg:max-w-md lg:pt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:order-2 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-md [@media(orientation:landscape)_and_(max-height:31rem)]:pt-0">
        <Titel schritt={2} fokus={fokus}>
          Das bist <span className="text-cta-tief">du</span>.
        </Titel>
        <p className="mt-2 max-w-xl text-body text-pretty text-tinte/80">{text}</p>
        <ul className="mt-5 hidden grid-cols-1 gap-3 lg:grid [@media(orientation:landscape)_and_(max-height:31rem)]:mt-3 [@media(orientation:landscape)_and_(max-height:31rem)]:grid [@media(orientation:landscape)_and_(max-height:31rem)]:gap-1.5">
          {notizen.map((n, i) => (
            <motion.li
              key={n.text}
              initial={reduce ? false : { opacity: 0, x: 40, rotate: n.dreh * 3 }}
              animate={{ opacity: 1, x: 0, rotate: n.dreh }}
              transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.5 + i * 0.18 }}
              className="w-fit rounded-[6px] px-4 py-3 font-heading text-h3 shadow-[0_10px_18px_rgb(27_31_59/0.1),inset_0_-3px_0_rgb(27_31_59/0.06)] [@media(orientation:landscape)_and_(max-height:31rem)]:px-3 [@media(orientation:landscape)_and_(max-height:31rem)]:py-1.5 [@media(orientation:landscape)_and_(max-height:31rem)]:text-small"
              style={{ background: n.farbe }}
            >
              {n.text}
            </motion.li>
          ))}
        </ul>
      </div>

      {/* Bühne mit der Figur: hochkant so hoch wie der freie Platz (mindestens 200 px), ab lg und quer fest */}
      <div className="relative order-2 mx-auto mt-2 max-h-[420px] min-h-[200px] w-full max-w-sm flex-1 md:max-h-[480px] [@media(orientation:portrait)_and_(max-height:44rem)]:min-h-[176px] lg:order-1 lg:h-[clamp(320px,60dvh,620px)] lg:max-h-none lg:min-h-0 lg:flex-none [@media(orientation:landscape)_and_(max-height:31rem)]:order-1 [@media(orientation:landscape)_and_(max-height:31rem)]:mx-0 [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:max-h-none [@media(orientation:landscape)_and_(max-height:31rem)]:min-h-0 [@media(orientation:landscape)_and_(max-height:31rem)]:w-[36%] [@media(orientation:landscape)_and_(max-height:31rem)]:flex-none [@media(orientation:landscape)_and_(max-height:31rem)]:self-stretch">
        <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[2%] h-[14%] rounded-[50%] bg-[#f2d98a]/60" />
        {/* Erst im Browser zeichnen: Dann ist es gleich die gespeicherte Figur, nicht erst das Beispiel */}
        {bereit ? <LaufendeFigur reduce={reduce} /> : null}
        {bereit && fotosErlaubt ? <FotoRahmen f={f} foto={foto} onFehler={fehler} reduce={reduce} /> : null}
      </div>

      {/* Am Handy und Tablet: Notizen kompakt unter der Figur (auf niedrigen Handys noch etwas enger) */}
      <ul className="order-3 mt-3 flex flex-wrap justify-center gap-2 lg:hidden [@media(orientation:landscape)_and_(max-height:31rem)]:hidden [@media(orientation:portrait)_and_(max-height:44rem)]:mt-2 [@media(orientation:portrait)_and_(max-height:44rem)]:gap-1.5">
        {notizen.map((n, i) => (
          <motion.li
            key={n.text}
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, rotate: n.dreh }}
            transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.5 + i * 0.15 }}
            className="rounded-[6px] px-3 py-2 text-small font-bold shadow-[0_6px_12px_rgb(27_31_59/0.1)] [@media(orientation:portrait)_and_(max-height:44rem)]:py-1.5"
            style={{ background: n.farbe }}
          >
            {n.text}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

function LaufendeFigur({ reduce }: { reduce: boolean }) {
  const config = useAvatar(TESTPERSONEN.schueler)
  // Laufbewegung und Timing stehen in herein-laufen.tsx (gleich wie auf der Bühne in „Dein Look“)
  return <HereinLaufen config={config} reduce={reduce} von="-90%" verzug={0.2} dauer={1.6} title="Deine Figur" className="absolute inset-0 flex justify-center" />
}

/**
 * Sofortbild-Rahmen mit Klebestreifen neben der Figur: Ein Profilfoto ist der Standard. Der Rahmen ist ein echter
 * Knopf: Er öffnet die Fotoauswahl und danach das Zuschneiden (wie in „Dein Look“), dann steckt das Foto im Rahmen.
 * Geht gerade kein Foto (unter 14 ohne Okay der Eltern), ist er nur ein Bild; der Text daneben sagt, warum.
 * Dreht sich nach dem Hereinlaufen der Figur in 3D herein, hebt sich beim Zeigen leicht an und sinkt beim Drücken ein.
 */
function FotoRahmen({ f, foto, onFehler, reduce }: { f: FotoVerwaltung; foto: string | null; onFehler: () => void; reduce: boolean }) {
  const da = f.zustand === "da"
  const beschriftung = f.aenderbar ? (da ? "Dein Foto" : "Foto hochladen") : "Mit Okay der Eltern"
  const inhalt = (
    <>
      <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-10 -translate-x-1/2 rotate-[4deg] rounded-[2px] bg-[#f6c945]/70" />
      <span aria-hidden="true" className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[3px] bg-[#e8ecf4]">
        {foto ? <FotoBild src={foto} onFehler={onFehler} /> : f.aenderbar ? <ImagePlus className="size-[40%] text-marke" strokeWidth={2} /> : <CameraOff className="size-[36%] text-tinte/40" strokeWidth={2} />}
        {f.laedt ? (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70">
            <LoaderCircle className="size-[36%] animate-spin text-marke motion-reduce:animate-none" />
          </span>
        ) : null}
        {/* Mit Foto: kleine Kamera in der Ecke, damit man sieht, dass es sich ändern lässt */}
        {da && !f.laedt ? (
          <span className="absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-[7px] bg-white/90 text-tinte shadow-[0_2px_0_rgb(27_31_59/0.15)]">
            <Camera className="size-3.5" />
          </span>
        ) : null}
      </span>
      <span className="block px-0.5 pt-1.5 pb-0.5 text-center font-heading text-[0.75rem] leading-tight font-bold text-tinte/80">{beschriftung}</span>
    </>
  )

  return (
    <motion.div
      className="absolute top-[3%] left-[2%] z-10 w-[clamp(84px,25%,108px)]"
      initial={reduce ? { opacity: 0 } : { opacity: 0, rotateY: -85, rotate: -18, y: 12 }}
      animate={{ opacity: 1, rotateY: 0, rotate: -7, y: 0 }}
      transition={reduce ? { duration: 0.3 } : { type: "spring", stiffness: 130, damping: 13, delay: 1.9 }}
      style={{ transformPerspective: 600 }}
    >
      {f.aenderbar ? (
        <motion.button
          type="button"
          onClick={(e) => {
            // Fokus bewusst auf den Rahmen (Safari fokussiert Knöpfe beim Klicken nicht): Nach dem Zuschneiden
            // kehrt er hierher zurück statt an den Seitenanfang
            e.currentTarget.focus({ preventScroll: true })
            f.waehlen()
          }}
          // Kein `disabled` beim Einlesen: Ein gesperrter Knopf verliert den Fokus. waehlen() ignoriert Klicks dann ohnehin.
          aria-disabled={f.laedt || undefined}
          aria-busy={f.laedt || undefined}
          // Der Name enthält die sichtbare Beschriftung (wichtig für Sprachsteuerung)
          aria-label={da ? "Dein Foto ändern" : "Foto hochladen"}
          whileHover={reduce ? undefined : { y: -4, rotate: 3, scale: 1.04 }}
          whileTap={reduce ? undefined : { y: 1, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
          className="relative block w-full rounded-[6px] bg-white p-1.5 pb-1 text-tinte shadow-[0_3px_0_rgb(27_31_59/0.1),0_12px_22px_rgb(27_31_59/0.14)] outline-none focus-visible:ring-3 focus-visible:ring-marke/60"
        >
          {inhalt}
        </motion.button>
      ) : (
        <div aria-hidden="true" className="relative rounded-[6px] bg-white p-1.5 pb-1 shadow-[0_12px_22px_rgb(27_31_59/0.14)]">
          {inhalt}
        </div>
      )}
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// 4. Deine Daten: Datenschutz-Info mit Kenntnisnahme, dann in die App
// ---------------------------------------------------------------------------

function DeineDaten({
  bereit,
  bestaetigt,
  elternOffen,
  vorname,
  fokus,
  onLos,
  onLook,
}: {
  bereit: boolean
  bestaetigt: boolean
  elternOffen: boolean
  vorname: string
  fokus: boolean
  onLos: (knopf: Element) => void
  onLook: (knopf: Element) => void
}) {
  // Nach „Verstanden, weiter“ verschwindet das Formular samt Knopf: Der Fokus springt zur Bestätigung,
  // statt im Nichts zu landen. Beim Laden mit schon bestätigter Info passiert das nicht.
  const allesKlar = useRef<HTMLHeadingElement>(null)
  const vorher = useRef<boolean | null>(null)
  useEffect(() => {
    if (!bereit) return
    if (vorher.current === false && bestaetigt) allesKlar.current?.focus()
    vorher.current = bestaetigt
  }, [bereit, bestaetigt])

  return (
    // Am quer gehaltenen Handy: Text links oben, die (lange) Karte rechts daneben
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:pt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:items-start [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2")}>
      <div className="lg:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xs [@media(orientation:landscape)_and_(max-height:31rem)]:shrink-0">
        <Titel schritt={3} fokus={fokus}>
          Deine Daten, <span className="text-gut-text">deine Regeln</span>.
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          {bereit && bestaetigt ? "Du bestimmst, was andere von dir sehen. Das bleibt auch später so." : "Kurz und ehrlich: drei Dinge, die du wissen sollst, bevor es losgeht."}
        </p>
      </div>

      <div className="w-full rounded-[24px] bg-white/85 p-5 shadow-[0_18px_40px_rgb(21_122_75/0.12)] ring-1 ring-tinte/5 sm:p-6 lg:max-w-md [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xl">
        {!bereit ? (
          // Platzhalter, bis feststeht, ob die Info schon bestätigt ist
          <div className="h-80" aria-hidden="true" />
        ) : bestaetigt ? (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className="grid grid-cols-1 gap-4">
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 16, delay: 0.1 }}
              className="flex size-14 items-center justify-center rounded-[16px] bg-minze text-gut-text"
            >
              <Check className="size-7" strokeWidth={3} />
            </motion.span>
            <div className="grid grid-cols-1 gap-1.5">
              <h2 ref={allesKlar} tabIndex={-1} className="font-heading text-h2 outline-none">
                {vorname ? `Alles klar, ${vorname}!` : "Alles klar!"}
              </h2>
              <p className="text-small text-tinte/75">
                {/* Die Fassung bleibt zusammen (sonst bricht „2026-11“ am Bindestrich um) */}
                Du hast die Datenschutz-Info gelesen (<span className="whitespace-nowrap">Stand {DATENSCHUTZ_VERSION}</span>). Nachlesen und ändern kannst du alles jederzeit unter
                „Profil & Privatsphäre“.
              </p>
            </div>
            {elternOffen ? (
              <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
                <p>Du kannst dich schon umsehen. Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
              </Hinweis>
            ) : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button size="lg" onClick={(e) => onLos(e.currentTarget)}>
                Los geht’s
                <ArrowRight />
              </Button>
              <Button size="lg" variant="outline" onClick={(e) => onLook(e.currentTarget)}>
                <Palette />
                Look einrichten
              </Button>
            </div>
          </motion.div>
        ) : (
          <KenntnisFormular personId={TESTPERSONEN.schueler} mitAlter hell />
        )}
      </div>
    </div>
  )
}
// ===== KI ENDE: Begrüßung (ganze Datei) =====
