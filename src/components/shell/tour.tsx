"use client"

// ===== KI START: Kurze Führung durch die App (ganze Datei) =====
// Nach der Begrüßung zeigt eine kurze Führung die wichtigsten Stellen: Jede wird hell hervorgehoben, der Rest der
// Seite wird abgedunkelt, daneben steht eine kleine Karte mit einem Satz. „Weiter“, „Zurück“, „Überspringen“,
// Pfeiltasten und Escape funktionieren. Am Handy zeigt sie auf die untere Leiste, am Computer auf das Menü links.
//
// Sie läuft nur im Schüler-Bereich auf der Startseite, einmal. Noch einmal starten: Hilfe → „Kurze Führung starten“
// oder die Einführung noch einmal ansehen. Wer etwas Eigenes hervorheben will, gibt dem Element `data-tour="name"`
// (oder Menüpunkten `data-tour-nav="/adresse"`) und trägt es unten in `schritte` ein.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowLeft, ArrowRight, X } from "lucide-react"

import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { kenntnisAktuell, kontoGesperrt } from "@/lib/abfragen"
import { setTourGesehen, useBereit, useTourGesehen } from "@/lib/prototype-store"

type Schritt = {
  /** Was hervorgehoben wird: das erste sichtbare Element dieser Auswahl-Regeln */
  ziel: string[]
  titel: string
  text: string
  /** Nur zeigen, wenn dieser Menüpunkt eingeschaltet ist */
  braucht?: string
}

const schritte: Schritt[] = [
  { ziel: ['[data-tour="faecher"]'], titel: "Wobei brauchst du Hilfe?", text: "Tipp ein Fach an, und du siehst alle, die dir darin helfen können." },
  { ziel: ['[data-tour-nav="/tutoren"]'], titel: "Alle Tutoren auf einen Blick", text: "Wer hilft in welchem Fach, und wann hat die Person Zeit? Mit „In Teams schreiben“ meldest du dich direkt.", braucht: "/tutoren" },
  { ziel: ['[data-tour-nav="/tutor-werden"]'], titel: "Selbst Tutor werden", text: "Gut in einem Fach? Hier meldest du dich an. Deine Eingaben bleiben gespeichert, auch wenn du die App schließt.", braucht: "/tutor-werden" },
  { ziel: ['[data-tour-nav="/hilfe"]'], titel: "Hilfe, wenn etwas unklar ist", text: "Dort erreichst du {kontakt} über Teams, und der Hilfe-Bot beantwortet Fragen sofort.", braucht: "/hilfe" },
  { ziel: ['[data-tour="glocke"]'], titel: "Neuigkeiten", text: "Bei der Glocke erfährst du, wenn sich etwas tut, zum Beispiel wenn du als Tutor freigegeben wirst." },
]

type Kasten = { x: number; y: number; b: number; h: number; mehr: boolean }

/** Am Handy steht nicht jeder Menüpunkt in der unteren Leiste: Dann zeigt die Führung auf „Mehr“ und sagt das auch dazu */
const MEHR = '[data-tour="mehr"]'

function sichtbaresZiel(schritt: Schritt): HTMLElement | null {
  for (const regel of schritt.braucht ? [...schritt.ziel, MEHR] : schritt.ziel) {
    for (const el of document.querySelectorAll<HTMLElement>(regel)) {
      const r = el.getBoundingClientRect()
      if (r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== "hidden") return el
    }
  }
  return null
}

/** Schneidet einen Kasten so zu, dass er mit etwas Abstand in den Bildschirm passt */
function imBild(k: { x: number; y: number; b: number; h: number }, breit: number, hoch: number) {
  const luft = 5
  const x = Math.max(luft, k.x)
  const y = Math.max(luft, k.y)
  return { x, y, b: Math.min(breit - luft, k.x + k.b) - x, h: Math.min(hoch - luft, k.y + k.h) - y }
}

export function Tour() {
  const { bereich, pathname, ich, daten: d, tab, istTutor } = useAnsicht()
  const bereit = useBereit()
  const gesehen = useTourGesehen()
  const ruhig = useWenigerBewegung()
  const [nr, setNr] = useState(0)
  const [kasten, setKasten] = useState<Kasten | null>(null)
  const karte = useRef<HTMLDivElement>(null)

  const aktiv = bereit && !gesehen && bereich === "student" && pathname === "/" && d.begruesst && !wirdBegruesst(d.begruesst, pathname) && kenntnisAktuell(d, ich) && !kontoGesperrt(d, ich)
  // {kontakt} = Vorname der Kontaktperson (Plattform → Regeln & Benachrichtigungen), damit eine Übergabe keinen Code braucht
  const liste = schritte
    .filter((s) => !s.braucht || tab(s.braucht))
    // Wer schon Tutorin oder Tutor ist, sieht an dieser Stelle das eigene Tutor-Profil (so heißt der Menüpunkt dann auch)
    .map((s) => (istTutor && s.braucht === "/tutor-werden" ? { ...s, titel: "Dein Tutor-Profil", text: "Hier änderst du Fächer, Text und freie Zeiten. Eine Pause machen geht hier auch." } : s))
    .map((s) => ({ ...s, text: s.text.replace("{kontakt}", d.plattform.kontakt.name.split(" ")[0]) }))
  const schritt = liste[Math.min(nr, liste.length - 1)]

  const beenden = useCallback(() => {
    setTourGesehen(true)
    setNr(0)
    // Die Karte verschwindet samt Fokus: Er springt auf die Überschrift der Seite, nicht zurück an den Seitenanfang
    window.requestAnimationFrame(() => {
      const ziel = document.querySelector<HTMLElement>("main h1") ?? document.getElementById("inhalt")
      if (!ziel) return
      if (!ziel.hasAttribute("tabindex")) ziel.setAttribute("tabindex", "-1")
      ziel.focus({ preventScroll: true })
      // Mittig statt ganz oben: Oben läge die Überschrift sonst unter der festen Kopfleiste
      ziel.scrollIntoView({ block: "center", behavior: ruhig ? "auto" : "smooth" })
    })
  }, [ruhig])

  // Ziel suchen und vermessen (auch nach Scrollen und Größenänderung)
  useLayoutEffect(() => {
    if (!aktiv || !schritt) return
    let weg = false
    const messen = () => {
      if (weg) return
      const el = sichtbaresZiel(schritt)
      if (!el) return setKasten(null)
      const r = el.getBoundingClientRect()
      setKasten({ x: r.left, y: r.top, b: r.width, h: r.height, mehr: el.matches(MEHR) })
    }
    const el = sichtbaresZiel(schritt)
    // Liegt das Ziel außerhalb des Bildes (Fächer-Band weiter unten), erst hinrollen
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.top < 72 || r.bottom > window.innerHeight - 16) el.scrollIntoView({ block: "center", behavior: ruhig ? "auto" : "smooth" })
    }
    const t = window.setTimeout(messen, el ? 60 : 400)
    // Noch einmal, wenn Scrollen und Einblenden (die Karten setzen sich mit einer Feder) sicher vorbei sind
    const spaeter = [500, 1100].map((ms) => window.setTimeout(messen, ms))
    window.addEventListener("resize", messen)
    window.addEventListener("scroll", messen, true)
    return () => {
      weg = true
      window.clearTimeout(t)
      spaeter.forEach(window.clearTimeout)
      window.removeEventListener("resize", messen)
      window.removeEventListener("scroll", messen, true)
    }
  }, [aktiv, schritt, ruhig])

  useEffect(() => {
    if (!aktiv) return
    const taste = (e: KeyboardEvent) => {
      // Tab bleibt in der Karte (die Seite dahinter ist abgedunkelt und soll nicht erreichbar sein)
      if (e.key === "Tab") {
        const knoepfe = Array.from(karte.current?.querySelectorAll<HTMLElement>("button:not(:disabled)") ?? [])
        if (!knoepfe.length) return
        const i = knoepfe.indexOf(document.activeElement as HTMLElement)
        const ziel = i === -1 ? (e.shiftKey ? knoepfe.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + knoepfe.length) % knoepfe.length
        e.preventDefault()
        knoepfe[ziel].focus()
      } else if (e.key === "Escape") beenden()
      // Enter auf einem Knopf löst den Knopf aus („Zurück“, „Überspringen“), sonst geht es weiter
      else if (e.key === "ArrowRight" || (e.key === "Enter" && !(e.target instanceof Element && e.target.closest("button, a")))) {
        e.preventDefault()
        if (nr >= liste.length - 1) beenden()
        else setNr((n) => n + 1)
      } else if (e.key === "ArrowLeft") setNr((n) => Math.max(0, n - 1))
    }
    window.addEventListener("keydown", taste)
    return () => window.removeEventListener("keydown", taste)
  }, [aktiv, nr, liste.length, beenden])

  if (!aktiv || !schritt) return null

  const rand = 8
  const breit = typeof window !== "undefined" ? window.innerWidth : 1200
  const hoch = typeof window !== "undefined" ? window.innerHeight : 800
  // Der Rahmen bleibt ganz im Bild: In der unteren Leiste und am Rand wären seine Kanten sonst abgeschnitten
  const k = kasten ? imBild({ x: kasten.x - rand, y: kasten.y - rand, b: kasten.b + rand * 2, h: kasten.h + rand * 2 }, breit, hoch) : null
  // Die Karte steht unter dem Ziel, wenn dort Platz ist, sonst darüber; ohne Ziel in der Mitte
  const karteB = Math.min(340, breit - 24)
  const unten = k ? k.y + k.h + 14 : hoch / 2 - 90
  const passtUnten = k ? unten + 190 < hoch : true
  const links = k ? Math.min(Math.max(12, k.x + k.b / 2 - karteB / 2), breit - karteB - 12) : (breit - karteB) / 2
  // Ziel in der Seitenleiste (schmal und links): Karte rechts daneben statt darunter
  const daneben = k && k.x < 40 && k.b < 320 && breit > 900
  const stil: React.CSSProperties = daneben ? { left: k.x + k.b + 16, top: Math.min(Math.max(12, k.y - 20), hoch - 220), width: karteB } : passtUnten ? { left: links, top: unten, width: karteB } : { left: links, bottom: hoch - (k?.y ?? hoch / 2) + 14, width: karteB }

  return (
    <div className="nicht-drucken fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`Kurze Führung, Schritt ${nr + 1} von ${liste.length}`}>
      {/* Abdunkeln mit Fenster: Das hervorgehobene Stück bleibt hell. Klick daneben macht nichts (nur die Knöpfe). */}
      {k ? (
        <motion.div
          className="pointer-events-none absolute rounded-[14px] shadow-[0_0_0_9999px_rgb(15_24_32/0.62)] ring-3 ring-cta"
          initial={false}
          animate={{ left: k.x, top: k.y, width: k.b, height: k.h }}
          transition={ruhig ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 32 }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgb(15_24_32/0.62)]" />
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={nr}
          ref={karte}
          initial={ruhig ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          style={stil}
          className="absolute grid grid-cols-1 gap-3 rounded-card bg-card p-4 text-card-foreground shadow-schwebend ring-1 ring-linie"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="grid grid-cols-1 gap-1">
              <p className="text-label text-marke uppercase dark:text-marke-tief">
                Schritt {nr + 1} von {liste.length}
              </p>
              <h2 className="font-heading text-h3">{schritt.titel}</h2>
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="Führung beenden" onClick={beenden}>
              <X />
            </Button>
          </div>
          <p className="text-small text-muted-foreground">
            {schritt.text}
            {kasten?.mehr ? " Du findest es unten rechts unter „Mehr“." : null}
          </p>
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={beenden} className="h-9 rounded-[8px] px-2 text-small font-bold text-muted-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              Überspringen
            </button>
            <div className="flex gap-2">
              {nr > 0 ? (
                <Button variant="outline" size="sm" onClick={() => setNr((n) => n - 1)}>
                  <ArrowLeft />
                  Zurück
                </Button>
              ) : null}
              <Button size="sm" autoFocus onClick={() => (nr >= liste.length - 1 ? beenden() : setNr((n) => n + 1))}>
                {nr >= liste.length - 1 ? "Fertig" : "Weiter"}
                {nr >= liste.length - 1 ? null : <ArrowRight />}
              </Button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
// ===== KI ENDE: Kurze Führung durch die App (ganze Datei) =====
