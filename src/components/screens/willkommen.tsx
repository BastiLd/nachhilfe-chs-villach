"use client"

// ===== KI START: Begrüßung (ganze Datei) =====
// Sechs Schritte auf einer eigenen Seite ohne App-Hülle (/willkommen). Jeder lässt sich überspringen, und die ganze
// Einführung kann man später jederzeit noch einmal ansehen (Konto-Menü oben rechts, Hilfe-Seite).
// Die Begrüßung gilt der Person der Rolle, die zuletzt offen war (meist die Test-Schülerin).
//  1. Begrüßung: Erst läuft ein kurzer Vorspann (einmal pro Besuch; Tippen, Enter oder „Weiter“ überspringen ihn):
//     Zum Satz „Lernen klappt besser zusammen.“ steigen zwei Seifenblasen auf und fließen beim letzten Wort zu
//     einer zusammen. Sie wird zur Glaskugel mit dem Logo, um die dann Blasen mit Mitschülern und Fächern
//     aufsteigen und schweben (Idee aus „Wabi“). Die Blasen folgen der Maus je nach Tiefe, wackeln beim Berühren
//     und zerplatzen beim Antippen.
//     Das Glas rechnet die Glas-Ebene (willkommen/glas-welt.tsx, WebGL): Spiegelungen, das Schillern der
//     Seifenblasen, die Brechung in der Kugel. Sie liegt über der ganzen Seite und bleibt in ALLEN Schritten:
//     Dort schweben Seifenblasen im Hintergrund, die beim Wechsel wie vom Wind zur Seite geweht werden.
//     Ohne WebGL bleiben die gemalten Glanzpunkte und der Satz allein.
//     Hier steht die Anmeldung („Mit dem Schulkonto anmelden“); „Weiter“ unten startet die kurze Tour.
//  2. Wer bist du? Name und Klasse, solange es keine Anmeldung gibt (willkommen/wer-bist-du.tsx). „Weiter“
//     speichert sie. „Überspringen“ und „Anmelden“ führen zuerst hierher, solange noch nichts eingetragen ist.
//  3. So geht's: Tutor finden, in Teams schreiben, gemeinsam lernen (willkommen/neue-schritte.tsx).
//  4. Selbst helfen: Tutor werden mit dem Blatt für die Lehrperson und der Freigabe durch die SV.
//  5. Als App: die Seite auf den Startbildschirm legen, mit Anleitung für genau dieses Gerät (freiwillig).
//  6. Deine Daten: die Datenschutz-Info mit Kenntnisnahme. „Überspringen“ führt am Ende immer HIERHER,
//     nie daran vorbei. Erst danach geht es in die App (mit einem kurzen Konfetti-Wurf), wo beim ersten Mal
//     eine kurze Führung die wichtigsten Stellen zeigt (shell/tour.tsx).
// Oben Schritt-Punkte (echte Knöpfe, die Markierung gleitet) und „Überspringen“. Unten „Zurück“ und „Weiter“
// (auf Schritt 1 statt „Zurück“ ein kurzer Hinweis direkt neben „Weiter“), darunter die Rechts-Links. Auf den
// Schritten 1 bis 4 klebt dieser ganze Fuß unten am Bildschirm: „Weiter“ steht damit immer an derselben Stelle,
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
// und Meldungen), siehe `useHelleSeite`.
// „Weniger Bewegung“: nur Einblenden, nichts schwebt oder neigt sich, kein Konfetti, nichts schreibt oder stempelt.

import { Fragment, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useAnimationControls, useDragControls, useTransform, type MotionValue, type PanInfo, type Variants } from "motion/react"
import { ArrowLeft, ArrowRight, Check, Globe, Landmark, Palette, PenLine, School, Sigma, Sun } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { Hinweis } from "@/components/bausteine"
import { elternOkOffen, kenntnisAktuell, KenntnisFormular } from "@/components/shell/datenschutz-wache"
import { Button } from "@/components/ui/button"
import { konfetti, papierflieger } from "@/components/willkommen/konfetti"
import { glasEreignis, VORSPANN } from "@/components/willkommen/glas-maschine"
import { GlasWelt } from "@/components/willkommen/glas-welt"
import { AlsApp, SelbstHelfen, SoGehts } from "@/components/willkommen/neue-schritte"
import { SchrittPunkte } from "@/components/willkommen/schritt-punkte"
import { spalten, Titel } from "@/components/willkommen/teile"
import { Tunnel } from "@/components/willkommen/tunnel"
import { FORMULAR_ID as WER_FORMULAR, WerBistDu } from "@/components/willkommen/wer-bist-du"
import { useZeiger, type Zeiger } from "@/components/willkommen/use-zeiger"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { personVon } from "@/lib/abfragen"
import { begruessungGesehen } from "@/lib/aktionen"
import { hintergrundFarbe } from "@/lib/avatar"
import { appConfig } from "@/lib/config"
import { DATENSCHUTZ_VERSION, SCHULE_ID, TESTPERSONEN } from "@/lib/modell"
import { footerLinks, tabAn } from "@/lib/nav"
import { setTourGesehen, useAvatar, useBereit, useDaten, useSelbstAngegeben, useZuletztBereich } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const schritte = [
  { titel: "Willkommen", farbe: "#EEF2F5" },
  { titel: "Wer bist du?", farbe: "#F9E1E2" },
  { titel: "So geht's", farbe: "#D5ECF7" },
  { titel: "Selbst helfen", farbe: "#FCE3BD" },
  { titel: "Als App", farbe: "#DCDCF8" },
  { titel: "Deine Daten", farbe: "#DDF3E8" },
] as const

const LETZTER = schritte.length - 1
/** Der Schritt „Wer bist du?“ */
const WER = 1
const SCHRITT_TITEL = schritte.map((s) => s.titel)

/** Helle Farbwerte fest für diese Seite (gleich wie `:root` in globals.css), unabhängig vom Design */
const HELL = {
  colorScheme: "light",
  "--ds-tinte": "#22303f",
  "--ds-gedaempft": "#56616e",
  "--ds-papier": "#f3f4f6",
  "--ds-karte": "#ffffff",
  "--ds-vertieft": "#e9ecef",
  "--ds-linie": "#dce0e5",
  "--ds-primaer": "#007987",
  "--ds-primaer-hell": "#d5edef",
  "--ds-primaer-tief": "#005b66",
  "--ds-akzent": "#f59d15",
  "--ds-akzent-hell": "#fdebcb",
  "--ds-akzent-tief": "#935600",
  "--ds-auf-akzent": "#22303f",
  "--ds-minze": "#c7eedd",
  "--ds-pfirsich": "#fce3bd",
  "--ds-lila": "#dcdcf8",
  "--ds-himmel": "#d5ecf7",
  "--ds-butter": "#fff0b8",
  "--ds-rosa": "#fad6d2",
  "--ds-auf-minze": "#0f6b46",
  "--ds-auf-pfirsich": "#8f5200",
  "--ds-auf-lila": "#4a3f9f",
  "--ds-auf-himmel": "#1f5d99",
  "--ds-auf-butter": "#7a5a00",
  "--ds-auf-rosa": "#a3304f",
  // Schriftfarben für Status (im dunklen Design sind sie hell und wären hier nicht lesbar)
  "--ds-gut-text": "#11704a",
  "--ds-achtung-text": "#8a5a00",
  "--ds-schlecht-text": "#b42339",
  "--ds-schatten-weich": "0 4px 0 1px #dce0e5, 0 14px 28px rgb(34 48 63 / 0.07)",
  "--ds-schatten-gehoben": "0 7px 0 1px #7fb5be, 0 24px 40px rgb(34 48 63 / 0.15)",
  "--ds-schatten-klein": "0 2px 0 rgb(34 48 63 / 0.1), 0 4px 10px rgb(34 48 63 / 0.08)",
  "--ds-schatten-knopf": "0 4px 0 rgb(34 48 63 / 0.22), inset 0 1.5px 0 rgb(255 255 255 / 0.35)",
  "--ds-schatten-knopf-gedrueckt": "0 1px 0 rgb(34 48 63 / 0.22), inset 0 1.5px 0 rgb(255 255 255 / 0.25)",
  "--ds-schatten-schwebend": "0 20px 40px rgb(34 48 63 / 0.16)",
  "--ds-glanz": "rgb(255 255 255 / 0.55)",
  "--ds-knete": "inset 0 -2.5px 0 rgb(34 48 63 / 0.09), inset 0 1.5px 0 rgb(255 255 255 / 0.6)",
  "--ds-kaestchen": "rgb(220 224 229 / 0.75)",
  "--ds-kontur": "rgb(34 48 63 / 0.88)",
  "--ds-kontur-schatten": "#22303f",
  "--background": "#f3f4f6",
  "--foreground": "#22303f",
  "--card": "#ffffff",
  "--card-foreground": "#22303f",
  "--popover": "#ffffff",
  "--popover-foreground": "#22303f",
  "--primary": "#007987",
  "--primary-foreground": "#ffffff",
  "--secondary": "#d5edef",
  "--secondary-foreground": "#005b66",
  "--muted": "#e9ecef",
  "--muted-foreground": "#56616e",
  "--accent": "#e9ecef",
  "--accent-foreground": "#22303f",
  "--border": "#dce0e5",
  "--input": "#dce0e5",
  "--ring": "#007987",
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
  ["--ds-rundung", "10px"],
  ["--ds-schrift-titel", "var(--font-opensans)"],
]
/** Gedämpfte Schrift des hellen Designs (5,9 : 1 auf Weiß) */
const HELL_GEDAEMPFT = "#56616e"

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
  // Die Person der Rolle, die zuletzt offen war: Wer die Einführung als Lehrperson noch einmal ansieht, ist nicht Lena
  const bereich = useZuletztBereich()
  const ich = bereich === "student" ? TESTPERSONEN.schueler : TESTPERSONEN[bereich]
  const person = personVon(d, ich)
  // Die Klasse nur für Schülerinnen und Schüler (auch SV und Plattform-Admin sind Schüler)
  const istSchueler = bereich === "student" || bereich === "sv" || bereich === "plattform"
  const angegeben = useSelbstAngegeben(ich)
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
  // Wohin die Maus zeigt: neigt die Blasen der Begrüßung und dreht in allen Schritten die Spiegelungen im Glas
  const zeiger = useZeiger(!reduce)
  // Läuft die Glas-Ebene (WebGL)? Dann malt sie Spiegelungen und Schillern, sonst bleiben die gemalten Glanzpunkte
  const [glas, setGlas] = useState(false)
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

  /** „Weiter“ (Knopf oder Enter): Auf „Wer bist du?“ wird erst das Formular geprüft und gespeichert, es geht dann selbst weiter */
  const weiter = useCallback(() => {
    if (schritt === WER) {
      const formular = document.getElementById(WER_FORMULAR)
      if (formular instanceof HTMLFormElement) return formular.requestSubmit()
    }
    gehe(schritt + 1)
  }, [gehe, schritt])

  // Solange Name und Klasse fehlen, führen „Überspringen“ und „Anmelden“ zuerst zu „Wer bist du?“
  const ueberspringenZiel = !angegeben && schritt < WER ? WER : LETZTER

  // Tastatur: Pfeile links/rechts wechseln den Schritt, Enter geht weiter (oder überspringt den Einstiegssatz).
  // Eine gedrückt gehaltene Taste zählt nur einmal. In Eingabefeldern (Name, Klassen-Liste, Häkchen) und in einem offenen
  // Dialog (Foto zuschneiden) gehören die Tasten dem Feld bzw. dem Dialog, auf Knöpfen und Links löst Enter den
  // Knopf selbst aus. Mit Alt (Browser zurück) oder anderen Zusatztasten passiert hier nichts.
  useEffect(() => {
    function taste(e: KeyboardEvent) {
      if (e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return
      const ziel = e.target instanceof Element ? e.target : null
      if (ziel?.closest("input, textarea, select, [contenteditable], [role='listbox'], [role='option'], [role='combobox']")) return
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault()
        gehe(schritt + (e.key === "ArrowRight" ? 1 : -1))
      } else if (e.key === "Enter") {
        if (ziel?.closest("a, button, summary, label, [role='button']")) return
        if (introLaeuft) setIntroFertig(true)
        else if (schritt < LETZTER) weiter()
        else return
        e.preventDefault()
      }
    }
    window.addEventListener("keydown", taste)
    return () => window.removeEventListener("keydown", taste)
  }, [gehe, weiter, introLaeuft, schritt])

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
    // Die kurze Führung in der App beginnt nach jeder Einführung neu
    setTourGesehen(false)
    begruessungGesehen()
    // Kleiner Abschluss: Konfetti aus dem Knopf und ein Papierflieger, der abhebt. Beides fliegt über der Startseite zu Ende.
    if (knopf) {
      konfetti(knopf)
      papierflieger(knopf)
    }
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

      {/* Tunnel aus Punkt-Ringen hinter allem: Man fliegt hindurch, beim Wechsel des Schritts mit einem kurzen Rausch */}
      <Tunnel reduce={reduce} zeiger={zeiger} schritt={schritt} ruhe={schritt === 0 && !reduce && !introFertig} />

      {/* Glas-Ebene über der ganzen Seite (Seifenblasen, Glaskugel, Vorspann). Sie sucht ihre Blasen in diesem Rahmen. */}
      <GlasWelt reduce={reduce} zeiger={zeiger} schritt={schritt} richtung={richtung} farbe={farbe} vorspann={introLaeuft} ruhe={schritt === 0 && !reduce && !introFertig} onGlas={setGlas} />

      {/* Kopf: Schritt-Punkte und Überspringen (am quer gehaltenen Handy dazwischen die Rechts-Links). Kopf und Fuß
          stehen in derselben Spalte wie der Inhalt, damit „Weiter“ auf breiten Bildschirmen nicht in der Ecke landet. */}
      <header className="relative z-10 mx-auto flex min-h-14 w-full max-w-xl items-center justify-between gap-2 px-3 pt-2 md:pt-5 lg:max-w-5xl lg:px-7 [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-none [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2">
        <SchrittPunkte titel={SCHRITT_TITEL} aktiv={schritt} onWahl={gehe} reduce={reduce} />
        <RechtsLinks className="hidden [@media(orientation:landscape)_and_(max-height:31rem)]:flex" />
        {schritt < LETZTER ? (
          <button
            type="button"
            onClick={() => gehe(ueberspringenZiel)}
            className="h-10 rounded-[10px] px-3 text-small font-bold text-tinte/80 outline-none hover:bg-tinte/5 hover:text-tinte focus-visible:ring-3 focus-visible:ring-marke/60"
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
                glas={glas}
                // Ohne echte Anmeldung: direkt zur Datenschutz-Info; ist sie schon bestätigt, gleich in die App
                // (ohne Konfetti: Das gibt es nur zum Abschluss der Tour)
                onAnmelden={() => (!angegeben ? gehe(WER) : bestaetigt ? fertig("/") : gehe(LETZTER))}
              />
            ) : null}
            {schritt === WER && person ? (
              <WerBistDu schritt={WER} fokus={fokusSchritt === WER} person={person} angegeben={angegeben} mitKlasse={istSchueler} klassen={d.einstellungen.klassen} onWeiter={() => gehe(WER + 1)} />
            ) : null}
            {schritt === 2 ? <SoGehts schritt={2} reduce={reduce} fokus={fokusSchritt === 2} /> : null}
            {schritt === 3 ? (
              <SelbstHelfen schritt={3} reduce={reduce} fokus={fokusSchritt === 3} abStufe={d.plattform.tutorAbStufe} name={[person ? `${person.vorname} ${person.nachname}` : "", person?.klasse].filter(Boolean).join(" · ")} />
            ) : null}
            {schritt === 4 ? <AlsApp schritt={4} fokus={fokusSchritt === 4} /> : null}
            {schritt === 5 ? (
              <DeineDaten
                bereit={bereit}
                bestaetigt={bestaetigt}
                elternOffen={elternOkOffen(d, ich)}
                vorname={person?.vorname ?? ""}
                personId={ich}
                fokus={fokusSchritt === 5}
                onLos={(knopf) => fertig("/", knopf)}
                // „Dein Look“ gibt es nur, wenn der Plattform-Admin den Menüpunkt eingeschaltet hat
                onLook={tabAn(d.plattform, SCHULE_ID, "schueler", "/look") ? (knopf) => fertig("/look", knopf) : undefined}
              />
            ) : null}
          </Buehne>
        </AnimatePresence>
      </main>

      {/* Fuß: Zurück und Weiter, darunter die Rechts-Links. Auf den Schritten 1 bis 4 klebt er unten: Ist der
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
                    <span className="block text-tinte/80">Neu hier?</span>
                    <span className="block">Noch fünf kurze Schritte.</span>
                  </motion.p>
                ) : null}
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {mitWeiter ? (
                  <WeiterKnopf
                    key="weiter"
                    onClick={weiter}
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
          className="flex h-10 items-center rounded-[8px] px-3 text-small font-semibold text-tinte/80 underline-offset-2 outline-none hover:text-tinte hover:underline focus-visible:ring-3 focus-visible:ring-marke/60 max-[23rem]:px-2"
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
      {/* Der Pfeil stupst alle paar Sekunden nach rechts: zeigt, wo es weitergeht */}
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5 motion-safe:animate-[stups_3.4s_ease-in-out_1.5s_infinite]" aria-hidden="true" />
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
  glas,
  onAnmelden,
}: {
  reduce: boolean
  bereit: boolean
  introFertig: boolean
  onIntroFertig: (fertig: boolean) => void
  fokus: boolean
  zeiger: Zeiger
  /** Die Glas-Ebene läuft: Dann zeigt der Vorspann zwei Blasen, die zu einer werden */
  glas: boolean
  onAnmelden: () => void
}) {
  // Erst der Vorspann (der Satz, dazu die zwei Blasen der Glas-Ebene), dann die ganze Begrüßung. Sie steht von
  // Anfang an unsichtbar an ihrem Platz: So weiß die Glas-Ebene, wo die Kugel hingehört, und nichts verschiebt sich.
  // Vor dem Start im Browser steht noch nichts da, so stimmt auch „weniger Bewegung“ vom ersten Bild an.
  const zeigtSatz = bereit && !reduce && !introFertig
  const zeigtAlles = bereit && (reduce || introFertig)
  // Lief der Vorspann bis zum Ende, hat die Glas-Ebene die Kugel schon gezeichnet: Sie steht dann einfach da,
  // statt noch einmal hereinzufedern
  const [uebergabe, setUebergabe] = useState(false)

  // Der Vorspann dauert mit Glas 2,3 Sekunden, ohne (nur der Satz) 1,6. Wer irgendwo hintippt oder klickt,
  // überspringt ihn (Enter und „Weiter“ gehen auch, siehe oben).
  useEffect(() => {
    if (!zeigtSatz) return
    const beginn = performance.now()
    const zuEnde = () => {
      setUebergabe(glas)
      onIntroFertig(true)
    }
    const ueberspringen = () => {
      // Erst wenn die Kugel schon steht, kann sie ohne Sprung übernommen werden
      setUebergabe(glas && performance.now() - beginn > (VORSPANN.eins + 0.5) * 1000)
      onIntroFertig(true)
    }
    const t = window.setTimeout(zuEnde, glas ? VORSPANN.fertig * 1000 : 1600)
    window.addEventListener("pointerdown", ueberspringen)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener("pointerdown", ueberspringen)
    }
  }, [zeigtSatz, onIntroFertig, glas])

  return (
    <div className={cn("flex flex-1 flex-col items-center", zeigtSatz && "cursor-pointer")}>
      {bereit ? (
          // Hochkant untereinander: Die Blasen füllen den Platz, der über Text und Anmeldung frei bleibt (so passt
          // alles auch auf ein kleines Handy). Am quer gehaltenen Handy stehen Blasen und Text nebeneinander.
          <motion.div
            className="flex w-full flex-1 flex-col items-center [@media(orientation:landscape)_and_(max-height:31rem)]:flex-row"
            initial="aus"
            animate={zeigtAlles ? "an" : "aus"}
          >
            <BlasenFeld reduce={reduce} zeiger={zeiger} glas={glas} uebergabe={uebergabe} ruht={!zeigtAlles} />

            {/* Hochkant „unsichtbar“ (contents): Text und Anmeldung stehen dann direkt in der Spalte, die Anmeldung
                rutscht nach unten. Quer ist es die rechte Spalte. */}
            <div className="contents [@media(orientation:landscape)_and_(max-height:31rem)]:flex [@media(orientation:landscape)_and_(max-height:31rem)]:flex-1 [@media(orientation:landscape)_and_(max-height:31rem)]:flex-col [@media(orientation:landscape)_and_(max-height:31rem)]:items-center [@media(orientation:landscape)_and_(max-height:31rem)]:justify-center">
              <div className="relative mt-6 w-full px-6 text-center [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:portrait)_and_(max-height:44rem)]:mt-3">
                {/* Vorspann: Der Satz steht genau dort, wo gleich die Begrüßung steht */}
                <AnimatePresence>{zeigtSatz ? <EinstiegsSatz key="satz" film={glas} /> : null}</AnimatePresence>
              <motion.div variants={{ aus: { opacity: 0, y: 16 }, an: { opacity: 1, y: 0 } }} transition={{ delay: reduce ? 0 : 0.3, duration: 0.5 }}>
                <Titel schritt={0} fokus={fokus}>
                  Willkommen bei {appConfig.appName}.
                </Titel>
                <p className="mt-2 font-heading text-h3 text-balance text-tinte/80 md:text-h2 [@media(orientation:landscape)_and_(max-height:31rem)]:text-h3">
                  {/* Ohne Gedankenstrich (einfache Sprache); „an der CHS Villach“ bleibt beim Umbruch zusammen */}
                  Schüler helfen Schülern <span className="whitespace-nowrap">an der {appConfig.schoolName}</span>.
                </p>
              </motion.div>
              </div>

              {/* Anmeldung. „Weiter“ unten ist die kurze Tour für alle, die neu sind. */}
              <motion.div
                className="mt-auto grid w-full max-w-sm grid-cols-1 gap-2.5 px-6 pt-6 pb-1 [@media(orientation:landscape)_and_(max-height:31rem)]:mt-0 [@media(orientation:landscape)_and_(max-height:31rem)]:pt-4 [@media(orientation:portrait)_and_(max-height:44rem)]:pt-4"
                // Während des Vorspanns ist die Anmeldung noch nicht zu sehen und auch nicht zu bedienen
                inert={!zeigtAlles}
                variants={{ aus: { opacity: 0, y: 24 }, an: { opacity: 1, y: 0 } }}
                transition={{ delay: reduce ? 0 : 0.45, type: "spring", stiffness: 200, damping: 24 }}
              >
                <button
                  type="button"
                  onClick={onAnmelden}
                  className="flex h-13 items-center justify-center gap-3 rounded-[14px] bg-white px-4 font-bold shadow-[0_3px_0_rgb(34_48_63/0.12),0_10px_24px_rgb(34_48_63/0.08)] outline-none transition-[translate,box-shadow] duration-150 hover:-translate-y-px hover:shadow-[0_4px_0_rgb(34_48_63/0.12),0_14px_28px_rgb(34_48_63/0.1)] focus-visible:ring-3 focus-visible:ring-marke/60 active:translate-y-[2px] active:shadow-[0_1px_0_rgb(34_48_63/0.12),0_6px_14px_rgb(34_48_63/0.06)]"
                >
                  <School className="size-5 text-marke" aria-hidden="true" />
                  Mit dem Schulkonto anmelden
                </button>
                <p className="text-center text-xs text-balance text-tinte/80">Im Prototyp gibt es noch keine Anmeldung: Du schaust als Testperson herein.</p>
              </motion.div>
            </div>
          </motion.div>
      ) : null}
    </div>
  )
}

/**
 * „Lernen klappt besser zusammen.“: Wort für Wort klappt der Satz in 3D nach vorne. Das letzte Wort kommt genau
 * dann, wenn die zwei Blasen der Glas-Ebene zu einer werden (`film`), ohne sie gleich nach den anderen.
 * Der Satz liegt über dem Platz der Überschrift und nimmt selbst keinen Raum ein.
 */
function EinstiegsSatz({ film }: { film: boolean }) {
  const [zusammen, setZusammen] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setZusammen(true), film ? VORSPANN.beruehren * 1000 + 140 : 370)
    return () => window.clearTimeout(t)
  }, [film])
  return (
    <motion.p
      className="absolute inset-x-0 top-0 mx-auto max-w-md px-6 text-center font-heading text-h2 perspective-[600px] md:text-h1"
      exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
      transition={{ duration: 0.4 }}
    >
      {EINSTIEG.map((wort, i) => {
        const letztes = i === EINSTIEG.length - 1
        return (
          <Fragment key={wort}>
            {i > 0 ? " " : null}
            <motion.span
              className={cn("inline-block origin-bottom", letztes && "text-marke")}
              initial={{ opacity: 0, y: 16, rotateX: -75 }}
              animate={letztes && !zusammen ? { opacity: 0, y: 16, rotateX: -75 } : { opacity: 1, y: 0, rotateX: 0 }}
              transition={{ type: "spring", stiffness: letztes ? 320 : 240, damping: letztes ? 14 : 20, delay: letztes ? 0 : 0.1 + i * 0.12 }}
            >
              {wort}
            </motion.span>
          </Fragment>
        )
      })}
    </motion.p>
  )
}

/**
 * Blasen rund um die Kugel. Hochkant füllt das Feld den freien Platz über Text und Anmeldung (mindestens 180 px,
 * höchstens 480 px); am quer gehaltenen Handy steht es links neben dem Text und ist so hoch wie der Platz zwischen
 * Kopf und Fuß. `--blase` ist die Größe von „1“ in px: am Handy 1 px, ab md 1,45 px, auf niedrigen Bildschirmen
 * weniger, damit die Blasen dort nicht ineinander laufen.
 * Das Glas über den Blasen malt die Glas-Ebene der Seite (Elemente mit `data-glas`), wenn sie läuft (`glas`).
 */
function BlasenFeld({ reduce, zeiger, glas, uebergabe, ruht }: { reduce: boolean; zeiger: Zeiger; glas: boolean; uebergabe: boolean; ruht: boolean }) {
  return (
    // `data-glas-feld`: Hier hält die Glas-Ebene ihre schwebenden Blasen klein. Während des Vorspanns ruht das Feld
    // (unsichtbare Blasen sollen nicht zerplatzen können).
    <div data-glas-feld="" inert={ruht} className="relative max-h-[480px] min-h-[180px] w-full flex-1 [--blase:min(1px,0.25dvh)] md:[--blase:min(1.45px,0.2dvh)] [@media(orientation:landscape)_and_(max-height:31rem)]:max-h-none [@media(orientation:landscape)_and_(max-height:31rem)]:min-h-0 [@media(orientation:landscape)_and_(max-height:31rem)]:w-1/2 [@media(orientation:landscape)_and_(max-height:31rem)]:flex-none [@media(orientation:landscape)_and_(max-height:31rem)]:self-stretch [@media(orientation:portrait)_and_(max-height:44rem)]:[--blase:0.9px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-24" aria-hidden="true">
        {blasen.map((b, i) => (
          <SchwebeBlase key={i} blase={b} i={i} reduce={reduce} zeiger={zeiger} glas={glas} />
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-hidden="true">
        <Kugel reduce={reduce} zeiger={zeiger} glas={glas} uebergabe={uebergabe} />
      </div>
    </div>
  )
}

// Zerplatzen: Die Blase bläht sich kurz auf und ist weg, kommt klein wieder und federt auf ihre Größe zurück
const platzen: Variants = {
  da: { scale: 1, opacity: 1, transition: { type: "spring", stiffness: 220, damping: 13 } },
  platzt: { scale: 1.28, opacity: 0, transition: { duration: 0.13, ease: "easeOut" } },
  klein: { scale: 0.2, opacity: 0, transition: { duration: 0 } },
}

/**
 * Eine Blase: steigt auf, schwebt, und folgt der Maus je nach Tiefe (große Blasen sind näher und folgen stärker).
 * Berührt man sie (Maus darüber oder Finger darauf), wackelt sie wie ein Wassertropfen. Antippen lässt sie
 * zerplatzen (die Glas-Ebene lässt dazu Tropfen fliegen), kurz darauf steigt sie neu auf. Nur Spielerei: nichts
 * hängt davon ab, darum auch ohne Tastatur-Bedienung; bei „Weniger Bewegung“ aus. Ein Wisch zum nächsten Schritt
 * zählt nicht als Tippen.
 */
function SchwebeBlase({ blase: b, i, reduce, zeiger, glas }: { blase: Blase; i: number; reduce: boolean; zeiger: Zeiger; glas: boolean }) {
  const [zustand, setZustand] = useState<"da" | "platzt" | "klein">("da")
  const beginn = useRef<{ x: number; y: number } | null>(null)
  const uhren = useRef<number[]>([])
  useEffect(() => () => uhren.current.forEach((t) => window.clearTimeout(t)), [])
  function tippen(e: React.PointerEvent) {
    const start = beginn.current
    beginn.current = null
    if (reduce || zustand !== "da" || !start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return
    setZustand("platzt")
    const ort = e.currentTarget.getBoundingClientRect()
    glasEreignis({ art: "platzt", x: ort.left + ort.width / 2, y: ort.top + ort.height / 2, r: ort.width / 2 })
    uhren.current = [window.setTimeout(() => setZustand("klein"), 170), window.setTimeout(() => setZustand("da"), 1300 + i * 40)]
  }
  // Wackeln: kurz breit und flach, dann schmal und hoch, bis die Blase wieder rund ist
  const wackeln = useAnimationControls()
  function wackle() {
    if (!reduce && zustand === "da") void wackeln.start({ scaleX: [1, 1.1, 0.94, 1.03, 1], scaleY: [1, 0.91, 1.06, 0.98, 1], transition: { duration: 0.6, ease: "easeOut" } })
  }
  const tiefe = (b.r - 14) / 24
  const x = useTransform(zeiger.x, (v) => v * 18 * tiefe)
  const y = useTransform(zeiger.y, (v) => v * 12 * tiefe)
  // Der Glanzpunkt wandert ein wenig gegen die Bewegung, so wirkt die Blase wie eine Glaskugel
  const glanz = { x: useTransform(zeiger.x, (v) => v * -3), y: useTransform(zeiger.y, (v) => v * -3) }
  return (
    <motion.div
      data-glas-huelle=""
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
          <motion.div
            data-glas-huelle=""
            className={cn("size-full rounded-full", !reduce && "pointer-events-auto cursor-pointer")}
            variants={platzen}
            initial={false}
            animate={zustand}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") wackle()
            }}
            onPointerDown={(e) => {
              beginn.current = { x: e.clientX, y: e.clientY }
              wackle()
            }}
            onPointerUp={tippen}
          >
            <motion.div className="size-full" animate={wackeln}>
              <BlasenInhalt blase={b} glanz={glas ? null : glanz} />
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

/**
 * Kugel mit Logo. Läuft die Glas-Ebene, zeichnet sie an dieser Stelle eine echte Glaskugel (das Logo steckt in
 * ihrer Mitte und wird vom Glas vergrößert): Dann bleibt hier nur der Platz, die Farben darunter sind verdeckt.
 * Ohne Glas-Ebene neigt sich die gemalte Kugel in 3D zur Maus, das Logo schwebt dabei über der Oberfläche.
 * Antippen lässt die Kugel kurz wackeln. `uebergabe`: Der Vorspann hat sie schon hingestellt, sie federt nicht mehr herein.
 */
function Kugel({ reduce, zeiger, glas, uebergabe }: { reduce: boolean; zeiger: Zeiger; glas: boolean; uebergabe: boolean }) {
  const x = useTransform(zeiger.x, (v) => v * 8)
  const y = useTransform(zeiger.y, (v) => v * 6)
  const rotateY = useTransform(zeiger.x, (v) => v * 22)
  const rotateX = useTransform(zeiger.y, (v) => v * -18)
  const lichtX = useTransform(zeiger.x, (v) => v * -9)
  const lichtY = useTransform(zeiger.y, (v) => v * -9)
  const wackeln = useAnimationControls()
  function wackle() {
    if (!reduce) void wackeln.start({ scaleX: [1, 1.09, 0.95, 1.02, 1], scaleY: [1, 0.92, 1.05, 0.98, 1], transition: { duration: 0.65, ease: "easeOut" } })
  }
  return (
    <motion.div
      data-glas-huelle=""
      variants={{ aus: reduce ? { opacity: 0 } : { scale: 0.3, opacity: 0 }, an: { scale: 1, opacity: 1 } }}
      transition={uebergabe ? { duration: 0 } : { type: "spring", stiffness: 200, damping: 14 }}
    >
      {/* Mit Glas-Ebene keine 3D-Neigung: Dort dreht sich der Blick im Glas, die Fläche hier muss rund bleiben */}
      <motion.div style={glas ? { x, y } : { x, y, rotateX, rotateY, transformPerspective: 520, transformStyle: "preserve-3d" }}>
        <motion.div animate={wackeln} onPointerDown={wackle} className={reduce ? undefined : "cursor-pointer"}>
          <motion.div
            data-glas="kugel"
            className={cn(
              "relative flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#d5edef_35%,#c9c3ff_60%,#ffb48f_100%)]",
              // Den Schatten malt mit Glas-Ebene sie selbst (samt hellem Lichtfleck)
              !glas && "shadow-[0_18px_40px_rgb(91_91_247/0.28),inset_0_-8px_18px_rgb(255_122_69/0.25),inset_0_6px_10px_rgb(255_255_255/0.9)]"
            )}
            style={{ transformStyle: "preserve-3d" }}
            animate={reduce ? undefined : glas ? { y: [0, -6, 0] } : { y: [0, -6, 0], rotate: [0, 3, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            {/* Glanzpunkt: wandert gegen die Neigung wie Licht auf einer echten Kugel (nur ohne Glas-Ebene, die malt echte Spiegelungen) */}
            {glas ? null : (
              <motion.span
                className="pointer-events-none absolute top-[10%] left-[16%] size-[40%] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.9),transparent_68%)]"
                style={{ x: lichtX, y: lichtY }}
              />
            )}
            <motion.span className="relative" style={{ z: 26 }}>
              <AppLogo className="size-12 drop-shadow-[0_3px_6px_rgb(91_91_247/0.35)]" />
            </motion.span>
          </motion.div>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

function BlasenInhalt({ blase, glanz }: { blase: Blase; glanz: Versatz | null }) {
  if (blase.art === "person") return <PersonBlase id={blase.id} glanz={glanz} />
  const i = Number(blase.id)
  const Icon = fachSymbole[i]
  return (
    <span
      data-glas="blase"
      className="relative flex size-full items-center justify-center rounded-full shadow-[0_8px_18px_rgb(34_48_63/0.14),inset_0_-4px_10px_rgb(34_48_63/0.12)]"
      style={{ background: `radial-gradient(circle at 30% 25%, #fff 0%, ${fachFarben[i]} 55%, ${fachFarben[i]} 100%)` }}
    >
      <Icon className="size-[45%] text-tinte/80" />
      {glanz ? <Glanz versatz={glanz} /> : null}
    </span>
  )
}

/** Mitschülerin oder Mitschüler: Profilfoto, solange keins da ist (oder es nicht lädt) die gezeichnete Figur */
function PersonBlase({ id, glanz }: { id: string; glanz: Versatz | null }) {
  const config = useAvatar(id)
  const { foto, fehler } = useAnzeigeFoto(id)
  return (
    <span
      data-glas="blase"
      className="relative block size-full overflow-hidden rounded-full shadow-[0_8px_18px_rgb(34_48_63/0.18)]"
      style={{ background: hintergrundFarbe[config.hintergrund] }}
    >
      {foto ? <FotoBild src={foto} onFehler={fehler} /> : <AvatarFigure config={config} crop="buste" className="size-full" />}
      <span className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_-4px_10px_rgb(34_48_63/0.12)]" />
      {glanz ? <Glanz versatz={glanz} /> : null}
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
// 5. Deine Daten: Datenschutz-Info mit Kenntnisnahme, dann in die App
// ---------------------------------------------------------------------------

function DeineDaten({
  bereit,
  bestaetigt,
  elternOffen,
  vorname,
  personId,
  fokus,
  onLos,
  onLook,
}: {
  bereit: boolean
  bestaetigt: boolean
  elternOffen: boolean
  vorname: string
  personId: string
  fokus: boolean
  onLos: (knopf: Element) => void
  onLook?: (knopf: Element) => void
}) {
  // Nach „Verstanden, weiter“ verschwindet das Formular samt Knopf: Der Fokus springt zur Bestätigung,
  // statt im Nichts zu landen. Beim Laden mit schon bestätigter Info passiert das nicht.
  const allesKlar = useRef<HTMLHeadingElement>(null)
  const vorher = useRef<boolean | null>(null)
  useEffect(() => {
    if (!bereit) return
    if (vorher.current === false && bestaetigt) {
      allesKlar.current?.focus()
      // Geschafft: Ein Schwung Seifenblasen steigt von der Karte auf (Glas-Ebene, bei „Weniger Bewegung“ nichts)
      const ort = allesKlar.current?.getBoundingClientRect()
      if (ort) glasEreignis({ art: "feier", x: ort.left + ort.width / 2, y: ort.top + ort.height / 2 })
    }
    vorher.current = bestaetigt
  }, [bereit, bestaetigt])

  return (
    // Am quer gehaltenen Handy: Text links oben, die (lange) Karte rechts daneben
    // Am Computer Luft über und unter der Karte: Ist sie höher als das Fenster, stieß sie sonst direkt an die Schritt-Punkte
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:py-8 [@media(orientation:landscape)_and_(max-height:31rem)]:items-start [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2")}>
      <div className="lg:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xs [@media(orientation:landscape)_and_(max-height:31rem)]:shrink-0">
        {/* Am Handy steht das Schloss rechts neben der Überschrift, am Computer darüber (die Spalte ist dort schmal) */}
        <div className="flex items-start justify-between gap-3 lg:flex-col-reverse lg:justify-start">
          <Titel schritt={5} fokus={fokus}>
            Deine Daten, <span className="markiert text-gut-text">deine Regeln</span>.
          </Titel>
          <Schloss zu={bereit && bestaetigt} />
        </div>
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
                <p>Du kannst dich schon umsehen. Tutor werden geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
              </Hinweis>
            ) : null}
            <div className={cn("grid grid-cols-1 gap-2", onLook && "sm:grid-cols-2")}>
              <Button size="lg" onClick={(e) => onLos(e.currentTarget)}>
                Los geht’s
                <ArrowRight />
              </Button>
              {onLook ? (
                <Button size="lg" variant="outline" onClick={(e) => onLook(e.currentTarget)}>
                  <Palette />
                  Look einrichten
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-tinte/75">Gleich zeigt dir eine kurze Führung die wichtigsten Stellen. Die kannst du auch überspringen.</p>
          </motion.div>
        ) : (
          <KenntnisFormular personId={personId} hell />
        )}
      </div>
    </div>
  )
}

/**
 * Kleines Vorhängeschloss neben der Überschrift: Es steht offen und schnappt zu, sobald die Datenschutz-Info
 * bestätigt ist (dabei ruckt es kurz). Antippen lässt es wackeln. Nur Dekoration.
 */
function Schloss({ zu }: { zu: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      className="mt-1 block h-16 w-14 shrink-0 cursor-pointer lg:h-24 lg:w-20"
      animate={zu ? { rotate: [0, -9, 7, -3, 0] } : { rotate: 0 }}
      transition={{ duration: 0.45, delay: zu ? 0.1 : 0 }}
      whileTap={{ scale: 0.9, rotate: -8 }}
    >
      <svg viewBox="0 0 40 48" className="size-full overflow-visible drop-shadow-[0_4px_6px_rgb(21_122_75/0.25)]">
        {/* Der Bügel dreht sich um sein rechtes Bein: offen steht er angehoben schräg nach oben */}
        <motion.path
          d="M11 22v-7a9 9 0 0 1 18 0v7"
          fill="none"
          stroke="#11704a"
          strokeWidth="4.5"
          strokeLinecap="round"
          style={{ originX: 1, originY: 1 }}
          initial={false}
          animate={zu ? { y: 0, rotate: 0 } : { y: -5, rotate: 26 }}
          transition={{ type: "spring", stiffness: 520, damping: 15 }}
        />
        <rect x="5" y="20" width="30" height="24" rx="7" fill="#17804d" />
        <circle cx="20" cy="30" r="3.4" fill="#fff" />
        <rect x="18.4" y="31" width="3.2" height="7" rx="1.6" fill="#fff" />
      </svg>
    </motion.span>
  )
}
// ===== KI ENDE: Begrüßung (ganze Datei) =====
