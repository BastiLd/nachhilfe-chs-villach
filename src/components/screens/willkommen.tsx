"use client"

// ===== KI START: Begrüßung (ganze Datei) =====
// Vier Schritte auf einer eigenen Seite ohne App-Hülle (/willkommen):
//  1. Begrüßung: Erst steht nur ein Satz da (einmal pro Besuch). Dann erscheint eine glänzende Kugel mit
//     dem Logo, um die Blasen mit Mitschülern und Fächern aufsteigen und schweben (Idee aus „Wabi“).
//  2. Dein Tag: Ein Handy mit dem Tagesplan auf einem Schreibtisch mit Heft, Bleistift, Geodreieck
//     und Radiergummi. Im Handy hakt sich ein Termin nach dem anderen ab (Idee aus „Structured“).
//  3. Dein Look: Die eigene Figur läuft herein und winkt, daneben Haftnotizen mit den Vorteilen.
//  4. Deine Daten: die Datenschutz-Info mit Kenntnisnahme. „Überspringen“ führt immer HIERHER,
//     nie daran vorbei. Erst danach geht es in die App.
// Oben Schritt-Punkte (echte Knöpfe) und „Überspringen“, unten „Zurück“ und „Weiter“ sowie die
// Rechts-Links. Zwischen den Schritten gleitet alles weich weiter, die Hintergrundfarbe läuft mit.
//
// Die Seite ist bewusst ein HELLES Bühnenbild, auch im dunklen Design: Alle Farb-Variablen werden hier
// auf die hellen Werte festgelegt (siehe `HELL`), damit Hintergrund UND Schrift zusammenpassen.
// „Weniger Bewegung“: nur Einblenden, nichts schwebt, der Tagesplan steht still.

import { startTransition, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, ArrowRight, Check, Globe, Landmark, Palette, PenLine, School, Sigma, Sun } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { Hinweis } from "@/components/bausteine"
import { PersonAvatar } from "@/components/person-avatar"
import { elternOkOffen, kenntnisAktuell, KenntnisFormular } from "@/components/shell/datenschutz-wache"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { personVon } from "@/lib/abfragen"
import { begruessungGesehen } from "@/lib/aktionen"
import { avatarFor, hintergrundFarbe } from "@/lib/avatar"
import { appConfig } from "@/lib/config"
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

// Schritte gleiten in Laufrichtung: vorwärts nach links hinaus, zurück nach rechts hinaus.
// Als Varianten mit `custom`, damit auch der Schritt, der gerade geht, die NEUE Richtung kennt.
const gleiten = {
  herein: (richtung: number) => ({ opacity: 0, x: richtung * 80 }),
  da: { opacity: 1, x: 0 },
  hinaus: (richtung: number) => ({ opacity: 0, x: richtung * -80 }),
}
const einblenden = { herein: { opacity: 0 }, da: { opacity: 1 }, hinaus: { opacity: 0 } }

export function WillkommenScreen({ start = 0 }: { start?: number }) {
  const router = useRouter()
  const reduce = useWenigerBewegung()
  const bereit = useBereit()
  const d = useDaten()
  const ich = TESTPERSONEN.schueler
  const [schritt, setSchritt] = useState(Number.isInteger(start) && start >= 0 && start <= LETZTER ? start : 0)
  const [richtung, setRichtung] = useState(1)
  // Der Einstiegssatz läuft nur einmal pro Besuch, nicht bei jedem Zurück zu Schritt 1
  const [introFertig, setIntroFertig] = useState(false)
  const bestaetigt = kenntnisAktuell(d, ich)

  function gehe(ziel: number) {
    if (ziel === schritt || ziel < 0 || ziel > LETZTER) return
    setRichtung(ziel > schritt ? 1 : -1)
    setSchritt(ziel)
  }

  /** Begrüßung abschließen. Die Seite bleibt im Hintergrund erhalten, darum zugleich auf Anfang stellen. */
  function fertig(ziel: "/" | "/look") {
    begruessungGesehen()
    // Schritt 4 ist am Handy länger als der Bildschirm: Die App soll oben beginnen, nicht mitten auf der Seite
    window.scrollTo({ top: 0 })
    startTransition(() => {
      router.push(ziel)
      setRichtung(1)
      setSchritt(0)
    })
  }

  return (
    // Die Hintergrundfarbe wechselt per CSS-Übergang, nicht per Motion: Die Seite bleibt nach „Los geht’s“
    // unsichtbar erhalten. Dort springt sie still auf Schritt 1 zurück, statt beim nächsten Öffnen
    // erst noch von der Farbe des letzten Schritts herüberzulaufen.
    <div
      style={{ ...HELL, backgroundColor: schritte[schritt].farbe }}
      className={cn("flex min-h-dvh flex-col overflow-x-clip text-tinte", !reduce && "transition-[background-color] duration-600 ease-in-out")}
    >
      {/* Kopf: Schritt-Punkte und Überspringen */}
      <header className="relative z-10 flex min-h-14 items-center justify-between gap-2 px-3 pt-2 md:px-8 md:pt-5">
        <nav aria-label="Schritte der Begrüßung">
          <ol className="flex items-center">
            {schritte.map((s, i) => (
              <li key={s.titel}>
                <button
                  type="button"
                  aria-current={schritt === i ? "step" : undefined}
                  aria-label={`Schritt ${i + 1} von ${schritte.length}: ${s.titel}`}
                  onClick={() => gehe(i)}
                  className="flex h-10 w-10 items-center justify-center rounded-[10px] outline-none hover:bg-tinte/5 focus-visible:ring-3 focus-visible:ring-marke/60"
                >
                  <motion.span
                    aria-hidden="true"
                    className="block h-2.5 rounded-[5px]"
                    initial={false}
                    animate={{ width: schritt === i ? 26 : 10, backgroundColor: schritt === i ? "rgb(27 31 59 / 0.78)" : "rgb(27 31 59 / 0.22)" }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  />
                </button>
              </li>
            ))}
          </ol>
        </nav>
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

      {/* Inhalt: normaler Seitenfluss, bei niedrigem Bildschirm (Handy quer) scrollt die Seite */}
      <main id="inhalt" className="relative flex flex-1 flex-col">
        <AnimatePresence mode="popLayout" initial={false} custom={richtung}>
          <motion.div
            key={schritt}
            custom={richtung}
            variants={reduce ? einblenden : gleiten}
            initial="herein"
            animate="da"
            exit="hinaus"
            transition={{ type: "spring", stiffness: 220, damping: 28 }}
            className="flex w-full flex-1 flex-col"
          >
            {schritt === 0 ? (
              <Begruessung
                reduce={reduce}
                bereit={bereit}
                introFertig={introFertig}
                onIntroFertig={setIntroFertig}
                onNeu={() => gehe(1)}
                // Ohne echte Anmeldung: direkt zur Datenschutz-Info; ist sie schon bestätigt, gleich in die App
                onAnmelden={() => (bestaetigt ? fertig("/") : gehe(LETZTER))}
              />
            ) : null}
            {/* Eigene AnimatePresence: So spielen die Auftritte im Schritt auch beim direkten Aufruf (?schritt=2) */}
            {schritt === 1 ? (
              <AnimatePresence>
                <Tagesplan key="tag" reduce={reduce} />
              </AnimatePresence>
            ) : null}
            {schritt === 2 ? (
              <AnimatePresence>
                <DeinLook key="look" reduce={reduce} bereit={bereit} />
              </AnimatePresence>
            ) : null}
            {schritt === 3 ? (
              <DeineDaten
                bereit={bereit}
                bestaetigt={bestaetigt}
                elternOffen={elternOkOffen(d, ich)}
                vorname={personVon(d, ich)?.vorname ?? ""}
                onLos={() => fertig("/")}
                onLook={() => fertig("/look")}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Fuß: Zurück und Weiter, darunter auf jedem Schritt die Rechts-Links */}
      <footer className="relative z-10 grid grid-cols-1 gap-1 px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-8">
        {schritt > 0 ? (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => gehe(schritt - 1)}
              className="flex h-12 items-center gap-2 rounded-[12px] px-4 font-bold text-tinte/80 outline-none hover:bg-tinte/5 hover:text-tinte focus-visible:ring-3 focus-visible:ring-marke/60"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Zurück
            </button>
            {schritt < LETZTER ? (
              <motion.button
                type="button"
                onClick={() => gehe(schritt + 1)}
                whileTap={{ scale: 0.94 }}
                className="flex h-14 items-center gap-2 rounded-[16px] bg-tinte px-6 font-bold text-white shadow-[0_4px_0_rgb(0_0_0/0.28),inset_0_1.5px_0_rgb(255_255_255/0.18)] outline-none focus-visible:ring-3 focus-visible:ring-marke/60"
              >
                Weiter
                <ArrowRight className="size-5" aria-hidden="true" />
              </motion.button>
            ) : null}
          </div>
        ) : null}
        <nav aria-label="Rechtliches" className="flex flex-wrap justify-center">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex h-10 items-center rounded-[8px] px-3 text-small font-semibold text-tinte/70 underline-offset-2 outline-none hover:text-tinte hover:underline focus-visible:ring-3 focus-visible:ring-marke/60"
            >
              {link.title}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  )
}

const titelKlasse = "font-heading text-[2.25rem] leading-[2.6rem] font-extrabold tracking-[-0.02em] md:text-display"

/** Schritte 2 bis 4: am Handy und Tablet untereinander (Tablet: mittige Spalte), ab lg Text und Bild nebeneinander */
const spalten = "mx-auto flex w-full max-w-xl flex-1 flex-col px-6 lg:max-w-5xl lg:flex-row lg:items-center lg:px-10"

// ---------------------------------------------------------------------------
// 1. Begrüßung mit schwebenden Blasen
// ---------------------------------------------------------------------------

type Blase = { x: number; y: number; r: number; art: "person" | "fach"; id: string; dauer: number; verzug: number }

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

function Begruessung({
  reduce,
  bereit,
  introFertig,
  onIntroFertig,
  onNeu,
  onAnmelden,
}: {
  reduce: boolean
  bereit: boolean
  introFertig: boolean
  onIntroFertig: (fertig: boolean) => void
  onNeu: () => void
  onAnmelden: () => void
}) {
  // Erst nur der Satz, dann die ganze Begrüßung. Vor dem Start im Browser steht noch nichts da
  // (der Satz blendet ohnehin erst ein), so stimmt auch „weniger Bewegung“ vom ersten Bild an.
  const zeigtSatz = bereit && !reduce && !introFertig
  const zeigtAlles = bereit && (reduce || introFertig)

  useEffect(() => {
    if (!zeigtSatz) return
    const t = window.setTimeout(() => onIntroFertig(true), 1500)
    return () => window.clearTimeout(t)
  }, [zeigtSatz, onIntroFertig])

  return (
    <div className="flex min-h-[30rem] flex-1 flex-col items-center">
      <AnimatePresence mode="wait">
        {zeigtSatz ? (
          <motion.p
            key="satz"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
            transition={{ duration: 0.5 }}
            className="my-auto max-w-md px-6 text-center font-heading text-h2 md:text-h1"
          >
            Lernen klappt besser zusammen.
          </motion.p>
        ) : null}
        {zeigtAlles ? (
          <motion.div key="alles" className="flex w-full flex-1 flex-col items-center" initial="aus" animate="an">
            {/* Blasen rund um die Kugel. Untergrenze 210 px: Am quer gehaltenen Handy bleibt so die Überschrift noch im Bild */}
            <div className="relative h-[clamp(210px,44dvh,480px)] w-full [--blase:1] md:[--blase:1.45]">
              <div className="pointer-events-none absolute inset-x-0 top-0 bottom-24" aria-hidden="true">
                {blasen.map((b, i) => (
                  <motion.div
                    key={i}
                    className="absolute"
                    style={{
                      left: `${b.x}%`,
                      top: `${(b.y / 48) * 100}%`,
                      width: `calc(${b.r * 2}px * var(--blase))`,
                      height: `calc(${b.r * 2}px * var(--blase))`,
                      marginLeft: `calc(${-b.r}px * var(--blase))`,
                    }}
                    variants={{
                      aus: reduce ? { opacity: 0 } : { opacity: 0, y: 160, scale: 0.4 },
                      an: { opacity: 1, y: 0, scale: 1 },
                    }}
                    transition={{ type: "spring", stiffness: 90, damping: 14, delay: reduce ? 0 : 0.15 + b.verzug * 0.8 }}
                  >
                    <motion.div
                      className="size-full"
                      animate={reduce ? undefined : { y: [0, -14, 0], x: [0, i % 2 ? 6 : -6, 0] }}
                      transition={{ duration: b.dauer, repeat: Infinity, ease: "easeInOut", delay: b.verzug }}
                    >
                      <BlasenInhalt blase={b} />
                    </motion.div>
                  </motion.div>
                ))}
              </div>

              {/* Kugel mit Logo */}
              <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-hidden="true">
                <motion.div variants={{ aus: reduce ? { opacity: 0 } : { scale: 0.3, opacity: 0 }, an: { scale: 1, opacity: 1 } }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
                  <motion.div
                    className="flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#e6e5ff_35%,#c9c3ff_60%,#ffb48f_100%)] shadow-[0_18px_40px_rgb(91_91_247/0.28),inset_0_-8px_18px_rgb(255_122_69/0.25),inset_0_6px_10px_rgb(255_255_255/0.9)]"
                    animate={reduce ? undefined : { y: [0, -6, 0], rotate: [0, 3, 0] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <AppLogo className="size-12 drop-shadow-[0_3px_6px_rgb(91_91_247/0.35)]" />
                  </motion.div>
                </motion.div>
              </div>
            </div>

            <motion.div className="mt-7 px-6 text-center" variants={{ aus: { opacity: 0, y: 16 }, an: { opacity: 1, y: 0 } }} transition={{ delay: reduce ? 0 : 0.25, duration: 0.5 }}>
              <h1 className={titelKlasse}>Willkommen bei {appConfig.appName}.</h1>
              <p className="mt-2 font-heading text-h3 text-tinte/70 md:text-h2">Schüler helfen Schülern, an der {appConfig.schoolName}.</p>
            </motion.div>

            <motion.div
              className="mt-auto grid w-full max-w-sm grid-cols-1 gap-3 px-6 pt-8"
              variants={{ aus: { opacity: 0, y: 24 }, an: { opacity: 1, y: 0 } }}
              transition={{ delay: reduce ? 0 : 0.45, type: "spring", stiffness: 200, damping: 24 }}
            >
              <button
                type="button"
                onClick={onAnmelden}
                className="flex h-13 items-center justify-center gap-3 rounded-[14px] bg-white px-4 font-bold shadow-[0_3px_0_rgb(27_31_59/0.1),0_8px_20px_rgb(27_31_59/0.08)] outline-none transition-transform focus-visible:ring-3 focus-visible:ring-marke/60 active:translate-y-[2px]"
              >
                <School className="size-5 text-marke" aria-hidden="true" />
                Mit dem Schulkonto anmelden
              </button>
              <p className="text-center text-xs text-tinte/70">Im Prototyp gibt es noch keine Anmeldung: Du schaust als Testperson herein.</p>
              <button
                type="button"
                onClick={onNeu}
                className="flex h-13 items-center justify-center gap-2 rounded-[14px] bg-tinte px-4 font-bold text-white shadow-[0_4px_0_rgb(0_0_0/0.28),inset_0_1.5px_0_rgb(255_255_255/0.18)] outline-none transition-transform focus-visible:ring-3 focus-visible:ring-marke/60 active:translate-y-[2px]"
              >
                Ich bin neu hier
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function BlasenInhalt({ blase }: { blase: Blase }) {
  if (blase.art === "person") {
    const cfg = avatarFor(blase.id)
    return (
      <span className="relative block size-full overflow-hidden rounded-full shadow-[0_8px_18px_rgb(27_31_59/0.18)]" style={{ background: hintergrundFarbe[cfg.hintergrund] }}>
        <AvatarFigure config={cfg} crop="buste" className="size-full" />
        <Glanz />
      </span>
    )
  }
  const i = Number(blase.id)
  const Icon = fachSymbole[i]
  return (
    <span
      className="relative flex size-full items-center justify-center rounded-full shadow-[0_8px_18px_rgb(27_31_59/0.14)]"
      style={{ background: `radial-gradient(circle at 30% 25%, #fff 0%, ${fachFarben[i]} 55%, ${fachFarben[i]} 100%)` }}
    >
      <Icon className="size-[45%] text-tinte/70" />
      <Glanz />
    </span>
  )
}

function Glanz() {
  return (
    <span className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_22%,rgb(255_255_255/0.75)_0%,transparent_32%),radial-gradient(circle_at_70%_85%,rgb(255_255_255/0.25)_0%,transparent_30%)] shadow-[inset_0_-4px_10px_rgb(27_31_59/0.12)]" />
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

function Tagesplan({ reduce }: { reduce: boolean }) {
  // Ein Termin nach dem anderen wird abgehakt; bei „weniger Bewegung“ steht das Bild still
  const [takt, setTakt] = useState(0)
  useEffect(() => {
    if (reduce) return
    const t = window.setInterval(() => setTakt((n) => (n >= plan.length ? 0 : n + 1)), 1300)
    return () => window.clearInterval(t)
  }, [reduce])
  const erledigt = reduce ? 2 : takt

  return (
    // Nebeneinander erst ab lg: Am Tablet hochkant bliebe für den Text neben dem Handy nur ein schmaler Streifen
    <div className={cn(spalten, "lg:gap-16")}>
      <div className="pt-4 lg:max-w-sm lg:pt-0">
        <h1 className={cn(titelKlasse, "text-[#3f5a88]")}>
          Dein Tag, <span className="text-[#b83d5a]">geplant</span>.
        </h1>
        <p className="mt-3 max-w-xs text-body text-[#34496f]">Tutorinnen und Tutoren aus deiner Schule, Termine und Förderkurse an einem Ort. Nach der Stunde hakst du ab, ob sie stattgefunden hat.</p>
      </div>

      {/* Reines Schaubild: für Screenreader steht alles im Text daneben */}
      {/* Ab lg höher und schmaler: Sonst wird das Handy auf breiten, niedrigen Bildschirmen zum Tablet */}
      <div aria-hidden="true" className="relative mx-auto mt-6 h-[clamp(340px,52dvh,520px)] w-[min(86vw,420px)] shrink-0 lg:mt-0 lg:h-[clamp(420px,64dvh,600px)] lg:w-[380px]">
        <Schreibtisch reduce={reduce} />
        {/* Handy */}
        <motion.div
          className="absolute top-[6%] left-1/2 h-[88%] w-[62%] -translate-x-1/2 rounded-[34px] bg-[#2b2a33] p-2.5 shadow-[0_30px_50px_rgb(120_40_60/0.25)]"
          initial={reduce ? false : { y: 60, rotate: -4, opacity: 0 }}
          animate={{ y: 0, rotate: -2, opacity: 1 }}
          transition={{ type: "spring", stiffness: 120, damping: 16, delay: 0.1 }}
        >
          <div className="flex h-full flex-col overflow-hidden rounded-[26px] bg-[#fbf9fb] px-3 pt-6 text-[#1b1f3b]">
            <p className="font-heading text-[0.95rem] font-extrabold text-[#b83d5a]">Heute</p>
            <div className="mt-1 mb-3 flex gap-1">
              {["Mo", "Di", "Mi", "Do", "Fr"].map((tag, i) => (
                <span key={tag} className={cn("flex-1 rounded-[7px] py-1 text-center text-[0.6rem] font-bold", i === 3 ? "bg-[#e0728a] text-white" : "bg-[#f3eef2] text-[#6f6979]")}>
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
            <span className="mt-auto mb-3 ml-auto flex size-8 items-center justify-center rounded-[10px] bg-[#e0728a] text-lg font-bold text-white">+</span>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function Schreibtisch({ reduce }: { reduce: boolean }) {
  const schweben = (dauer: number, dy: number) => (reduce ? undefined : { y: [0, dy, 0], transition: { duration: dauer, repeat: Infinity, ease: "easeInOut" as const } })
  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Heft */}
      <motion.svg viewBox="0 0 140 170" className="absolute -top-[2%] -left-[22%] w-[48%]" initial={reduce ? false : { x: -60, opacity: 0, rotate: -30 }} animate={{ x: 0, opacity: 1, rotate: -18, ...schweben(6, -6) }} transition={{ type: "spring", stiffness: 90, damping: 14 }}>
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
      </motion.svg>
      {/* Bleistift */}
      <motion.svg viewBox="0 0 30 200" className="absolute top-[42%] -left-[14%] w-[9%]" initial={reduce ? false : { y: 80, opacity: 0, rotate: 50 }} animate={{ y: 0, opacity: 1, rotate: 38, ...schweben(5, 8) }} transition={{ type: "spring", stiffness: 80, damping: 12, delay: 0.1 }}>
        <rect x="5" y="20" width="20" height="150" fill="#F6C945" />
        <rect x="5" y="20" width="6" height="150" fill="#fff" opacity="0.35" />
        <rect x="5" y="4" width="20" height="18" rx="4" fill="#F27BA0" />
        <rect x="5" y="18" width="20" height="6" fill="#c9c3d6" />
        <path d="M5 170 L15 198 L25 170 Z" fill="#F2CFA0" />
        <path d="M12 189 L15 198 L18 189 Z" fill="#3A3550" />
      </motion.svg>
      {/* Geodreieck */}
      <motion.svg viewBox="0 0 200 110" className="absolute top-[18%] -right-[30%] w-[62%]" initial={reduce ? false : { x: 80, opacity: 0, rotate: 40 }} animate={{ x: 0, opacity: 1, rotate: 62, ...schweben(7, 6) }} transition={{ type: "spring", stiffness: 70, damping: 14, delay: 0.15 }}>
        <path d="M4 104 L196 104 L100 8 Z" fill="#f08aa0" opacity="0.75" />
        <path d="M50 92 L150 92 L100 42 Z" fill={schritte[1].farbe} />
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M${14 + i * 10} 104 V${i % 5 === 0 ? 92 : 97}`} stroke="#fff" strokeWidth="1.5" />
        ))}
      </motion.svg>
      {/* Radiergummi */}
      <motion.svg viewBox="0 0 90 50" className="absolute -right-[16%] bottom-[2%] w-[30%]" initial={reduce ? false : { y: 60, opacity: 0, rotate: -40 }} animate={{ y: 0, opacity: 1, rotate: -22, ...schweben(5.5, -7) }} transition={{ type: "spring", stiffness: 90, damping: 13, delay: 0.25 }}>
        <rect x="4" y="6" width="82" height="38" rx="14" fill="#fff" />
        <rect x="46" y="6" width="40" height="38" rx="0" fill="#8fb7f0" />
        <rect x="70" y="6" width="16" height="38" rx="10" fill="#8fb7f0" />
        <rect x="4" y="6" width="82" height="10" rx="5" fill="#fff" opacity="0.5" />
      </motion.svg>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. Dein Look: Figur läuft herein, Haftnotizen
// ---------------------------------------------------------------------------

const notizen = [
  { text: "Tutorinnen und Tutoren aus deiner Schule", farbe: "#CFE6FF", dreh: -3 },
  { text: "Termin in einer Minute angefragt", farbe: "#C7EEDD", dreh: 2 },
  { text: "Gegebene Stunden zählen fürs Zertifikat", farbe: "#FFDCC8", dreh: -1.5 },
]

function DeinLook({ reduce, bereit }: { reduce: boolean; bereit: boolean }) {
  return (
    <div className={cn(spalten, "lg:gap-14")}>
      <div className="relative order-2 mx-auto mt-2 h-[clamp(240px,36dvh,420px)] w-full max-w-sm shrink-0 md:h-[clamp(280px,42dvh,480px)] lg:order-1 lg:h-[clamp(320px,60dvh,620px)]">
        <div aria-hidden="true" className="absolute inset-x-[8%] bottom-[2%] h-[14%] rounded-[50%] bg-[#f2d98a]/60" />
        {/* Erst im Browser zeichnen: Dann ist es gleich die gespeicherte Figur, nicht erst das Beispiel */}
        {bereit ? <LaufendeFigur reduce={reduce} /> : null}
      </div>

      {/* Am Handy und Tablet: Notizen kompakt unter der Figur */}
      <ul className="order-3 mt-3 flex flex-wrap justify-center gap-2 lg:hidden">
        {notizen.map((n, i) => (
          <motion.li
            key={n.text}
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, rotate: n.dreh }}
            transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.5 + i * 0.15 }}
            className="rounded-[6px] px-3 py-2 text-small font-bold shadow-[0_6px_12px_rgb(27_31_59/0.1)]"
            style={{ background: n.farbe }}
          >
            {n.text}
          </motion.li>
        ))}
      </ul>

      <div className="order-1 pt-4 lg:order-2 lg:max-w-md lg:pt-0">
        <h1 className={titelKlasse}>
          Das bist <span className="text-cta-tief">du</span>.
        </h1>
        <p className="mt-2 text-body text-tinte/80">Stell dir deinen Look zusammen. So erkennen dich andere auf einen Blick, ganz ohne Foto.</p>
        <ul className="mt-5 hidden grid-cols-1 gap-3 lg:grid">
          {notizen.map((n, i) => (
            <motion.li
              key={n.text}
              initial={reduce ? false : { opacity: 0, x: 40, rotate: n.dreh * 3 }}
              animate={{ opacity: 1, x: 0, rotate: n.dreh }}
              transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.5 + i * 0.18 }}
              className="w-fit rounded-[6px] px-4 py-3 font-heading text-h3 shadow-[0_10px_18px_rgb(27_31_59/0.1),inset_0_-3px_0_rgb(27_31_59/0.06)]"
              style={{ background: n.farbe }}
            >
              {n.text}
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function LaufendeFigur({ reduce }: { reduce: boolean }) {
  const config = useAvatar(TESTPERSONEN.schueler)
  const [gelaufen, setGelaufen] = useState(false)
  const angekommen = gelaufen || reduce
  // Sicherheitsnetz: Sollte das Ende des Hereinlaufens einmal nicht gemeldet werden, bleibt die Figur trotzdem stehen
  useEffect(() => {
    const t = window.setTimeout(() => setGelaufen(true), 2400)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <motion.div
      className="absolute inset-0 flex justify-center"
      initial={reduce ? { opacity: 0 } : { x: "-90%" }}
      animate={reduce ? { opacity: 1 } : { x: "0%" }}
      transition={reduce ? { duration: 0.3 } : { duration: 1.6, ease: [0.25, 0.8, 0.35, 1], delay: 0.2 }}
      onAnimationComplete={() => setGelaufen(true)}
    >
      <AvatarFigure config={config} crop="figur" gehen={!angekommen} lebendig={angekommen} winken={angekommen} title="Deine Figur" className="h-full w-auto" />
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
  onLos,
  onLook,
}: {
  bereit: boolean
  bestaetigt: boolean
  elternOffen: boolean
  vorname: string
  onLos: () => void
  onLook: () => void
}) {
  return (
    <div className={cn(spalten, "gap-6 px-5 pt-4 lg:gap-14 lg:pt-0")}>
      <div className="lg:max-w-sm">
        <h1 className={titelKlasse}>
          Deine Daten, <span className="text-gut-text">deine Regeln</span>.
        </h1>
        <p className="mt-3 text-body text-tinte/80">
          {bereit && bestaetigt ? "Du bestimmst, was andere von dir sehen. Das bleibt auch später so." : "Kurz und ehrlich: drei Dinge, die du wissen sollst, bevor es losgeht."}
        </p>
      </div>

      <div className="w-full rounded-[24px] bg-white/85 p-5 shadow-[0_18px_40px_rgb(21_122_75/0.12)] ring-1 ring-tinte/5 sm:p-6 lg:max-w-md">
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
              <h2 className="font-heading text-h2">{vorname ? `Alles klar, ${vorname}!` : "Alles klar!"}</h2>
              <p className="text-small text-tinte/75">
                Du hast die Datenschutz-Info gelesen (Stand {DATENSCHUTZ_VERSION}). Nachlesen und ändern kannst du alles jederzeit unter „Profil & Privatsphäre“.
              </p>
            </div>
            {elternOffen ? (
              <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
                <p>Du kannst dich schon umsehen. Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
              </Hinweis>
            ) : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button size="lg" onClick={onLos}>
                Los geht’s
                <ArrowRight />
              </Button>
              <Button size="lg" variant="outline" onClick={onLook}>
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
