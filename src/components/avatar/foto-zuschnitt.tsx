"use client"

// ===== KI START: Foto zuschneiden (ganze Datei) =====
// Gewähltes Foto einlesen und quadratisch zuschneiden. Gespeichert wird genau das Quadrat im Rahmen als JPEG
// mit 256 × 256 Pixeln (FOTO_KANTE): klein genug für den Speicher des Browsers, scharf genug für die größte Kachel.
//
// Einlesen: createImageBitmap dreht Handyfotos gleich richtig (Lage aus den Kamera-Angaben); wo das nicht geht,
// übernimmt ein <img>. Gearbeitet wird mit einer Kopie von höchstens 2048 Pixeln, damit das Ziehen flüssig bleibt.
//
// Bedienung im Dialog:
//  - Ziehen (Maus oder Finger) verschiebt das Foto; zwei Finger oder das Mausrad zoomen um die Stelle darunter.
//  - Regler und Knöpfe darunter zoomen, „Drehen“ dreht um 90 Grad (für Fotos ohne Lage-Angabe).
//  - Tastatur auf dem Ausschnitt: Pfeiltasten verschieben (mit Umschalt weiter), Plus und Minus zoomen, 0 setzt zurück.
//  - Rund um den Rahmen bleibt der Rest des Fotos abgedunkelt sichtbar: So sieht man, was abgeschnitten wird.
//    Beim Ziehen erscheinen Drittel-Linien als Hilfe.
//  - Daneben (am Handy darunter) die Vorschau in den echten Größen der App, live beim Ziehen.
//  - Ein Hochformat beginnt etwas über der Mitte, weil dort meistens das Gesicht ist.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, ImagePlus, Minus, Plus, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { bytesVon, FOTO_KANTE, FOTO_ZIEL_BYTES } from "@/lib/fotos"
import { cn } from "@/lib/utils"

/** Arbeitskopie eines gewählten Fotos: richtig gedreht und auf höchstens 2048 Pixel verkleinert */
export type FotoQuelle = { bild: HTMLCanvasElement; breite: number; hoehe: number; id: number }
/** Warum ein Foto nicht geht, in Worten für einen Hinweis */
export type FotoProblem = { titel: string; text: string }

const MAX_DATEI_MB = 20
/** Längste Seite der Arbeitskopie: reicht auch bei 4-fachem Zoom noch für 256 Pixel */
const MAX_KANTE = 2048
/** Kleiner geht nicht: Darauf erkennt man niemanden */
const MIN_KANTE = 96
/** Anteil der Bühne, den der Rahmen einnimmt (rundherum sieht man etwas vom Rest des Fotos) */
const RAHMEN = 0.8
const MAX_ZOOM = 4

let naechsteId = 0

const leinwand = (breite: number, hoehe: number) => {
  const c = document.createElement("canvas")
  c.width = Math.max(1, breite)
  c.height = Math.max(1, hoehe)
  return c
}

/**
 * Speicher einer Leinwand sofort freigeben, statt zu warten, bis der Browser aufräumt (eine Arbeitskopie mit
 * 2048 Pixeln belegt rund 16 MB; auf iPhones ist der Platz für Leinwände knapp). Nur für Leinwände, mit denen
 * sicher nie mehr gezeichnet wird: Eine Leinwand mit 0 Pixeln lässt sich nicht mehr zeichnen (Fehler).
 */
const freigeben = (c: HTMLCanvasElement) => {
  c.width = 0
  c.height = 0
}

/** Megabyte mit Komma (ohne Intl, siehe zahl() in plattform.tsx) */
function mb(bytes: number) {
  const zehntel = Math.round((bytes / 1024 / 1024) * 10)
  return `${Math.floor(zehntel / 10)},${zehntel % 10}`
}

function pruefeDatei(datei: File): FotoProblem | null {
  if (datei.type === "image/svg+xml") return { titel: "Grafiken gehen hier nicht", text: "Wähle bitte ein Foto aus, zum Beispiel ein JPG, PNG, WebP oder HEIC." }
  if (datei.type && !datei.type.startsWith("image/")) return { titel: "Das ist kein Foto", text: "Wähle bitte eine Bilddatei aus, zum Beispiel ein JPG oder PNG." }
  if (datei.size === 0) return { titel: "Die Datei ist leer", text: "Wähle bitte ein anderes Foto aus." }
  if (datei.size > MAX_DATEI_MB * 1024 * 1024) return { titel: "Das Foto ist zu groß", text: `Es darf höchstens ${MAX_DATEI_MB} MB haben, dieses hat ${mb(datei.size)} MB.` }
  return null
}

type Roh = { bild: CanvasImageSource; breite: number; hoehe: number; freigeben: () => void }

async function entschluesseln(datei: File): Promise<Roh> {
  if (typeof createImageBitmap === "function") {
    try {
      const b = await createImageBitmap(datei, { imageOrientation: "from-image" })
      return { bild: b, breite: b.width, hoehe: b.height, freigeben: () => b.close() }
    } catch {
      // Manche Browser kennen die Einstellung oder das Format hier nicht: dann über ein <img> versuchen
    }
  }
  const adresse = URL.createObjectURL(datei)
  const img = new Image()
  img.src = adresse
  try {
    await img.decode()
  } catch (fehler) {
    URL.revokeObjectURL(adresse)
    throw fehler
  }
  return { bild: img, breite: img.naturalWidth, hoehe: img.naturalHeight, freigeben: () => URL.revokeObjectURL(adresse) }
}

/** Datei prüfen und als Arbeitskopie einlesen (nur aus einem Handler aufrufen) */
export async function fotoLaden(datei: File): Promise<FotoQuelle | FotoProblem> {
  const problem = pruefeDatei(datei)
  if (problem) return problem
  let roh: Roh
  try {
    roh = await entschluesseln(datei)
  } catch {
    return { titel: "Dieses Foto lässt sich nicht öffnen", text: "Dein Browser kann das Format nicht lesen. Versuch es mit einem JPG- oder PNG-Foto." }
  }
  try {
    if (Math.min(roh.breite, roh.hoehe) < MIN_KANTE) return { titel: "Das Foto ist zu klein", text: `Es braucht mindestens ${MIN_KANTE} × ${MIN_KANTE} Pixel, damit man dich darauf erkennt.` }
    const f = Math.min(1, MAX_KANTE / Math.max(roh.breite, roh.hoehe))
    const bild = leinwand(Math.round(roh.breite * f), Math.round(roh.hoehe * f))
    const ctx = bild.getContext("2d")
    if (!ctx) throw new Error("Zeichnen nicht möglich")
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(roh.bild, 0, 0, bild.width, bild.height)
    naechsteId += 1
    return { bild, breite: bild.width, hoehe: bild.height, id: naechsteId }
  } catch {
    return { titel: "Dieses Foto lässt sich nicht öffnen", text: "Beim Einlesen ist etwas schiefgegangen. Versuch es bitte mit einem anderen Foto." }
  } finally {
    roh.freigeben()
  }
}

/** Um 90 Grad im Uhrzeigersinn drehen */
function drehen(q: FotoQuelle): FotoQuelle {
  const c = leinwand(q.hoehe, q.breite)
  const ctx = c.getContext("2d")
  if (ctx) {
    ctx.translate(c.width, 0)
    ctx.rotate(Math.PI / 2)
    ctx.drawImage(q.bild, 0, 0)
  }
  naechsteId += 1
  return { bild: c, breite: c.width, hoehe: c.height, id: naechsteId }
}

// ---------------------------------------------------------------------------
// Ausschnitt: Mitte (x, y) in Pixeln der Arbeitskopie und Zoom. Das Quadrat ist bei Zoom 1 so groß wie die
// kürzere Seite des Fotos und liegt immer ganz im Foto.
// ---------------------------------------------------------------------------

type Lage = { zoom: number; x: number; y: number }
/** Stelle auf der Bühne als Anteil von Breite und Höhe (0 bis 1); unabhängig davon, wie groß sie gerade gezeichnet ist */
type Punkt = { x: number; y: number }

const MITTE: Punkt = { x: 0.5, y: 0.5 }
const begrenzt = (wert: number, min: number, max: number) => Math.min(Math.max(wert, min), max)
const seiteVon = (q: FotoQuelle, zoom: number) => Math.min(q.breite, q.hoehe) / zoom
const hoechsterZoom = (q: FotoQuelle) => begrenzt(Math.min(q.breite, q.hoehe) / MIN_KANTE, 1, MAX_ZOOM)

function begrenze(q: FotoQuelle, l: Lage): Lage {
  const zoom = begrenzt(l.zoom, 1, hoechsterZoom(q))
  const halb = seiteVon(q, zoom) / 2
  return { zoom, x: begrenzt(l.x, halb, q.breite - halb), y: begrenzt(l.y, halb, q.hoehe - halb) }
}

function startLage(q: FotoQuelle): Lage {
  return begrenze(q, { zoom: 1, x: q.breite / 2, y: q.hoehe > q.breite ? q.hoehe * 0.4 : q.hoehe / 2 })
}

/** Verschieben um einen Anteil der Bühne (wie mit dem Finger: das Foto wandert mit) */
function verschiebe(q: FotoQuelle, l: Lage, dx: number, dy: number): Lage {
  const sicht = seiteVon(q, l.zoom) / RAHMEN
  return begrenze(q, { ...l, x: l.x - dx * sicht, y: l.y - dy * sicht })
}

/** Zoomen so, dass die Stelle unter `um` stehen bleibt */
function zoomeUm(q: FotoQuelle, l: Lage, zoom: number, um: Punkt): Lage {
  const vorher = seiteVon(q, l.zoom) / RAHMEN
  const px = l.x - vorher / 2 + um.x * vorher
  const py = l.y - vorher / 2 + um.y * vorher
  const z = begrenzt(zoom, 1, hoechsterZoom(q))
  const nachher = seiteVon(q, z) / RAHMEN
  return begrenze(q, { zoom: z, x: px - um.x * nachher + nachher / 2, y: py - um.y * nachher + nachher / 2 })
}

type PinchStart = { abstand: number; mitte: Punkt; lage: Lage }

/** Zwei Finger: zoomen mit dem Abstand, verschieben mit der Mitte zwischen den Fingern */
function pinchLage(q: FotoQuelle, start: PinchStart, abstand: number, mitte: Punkt): Lage {
  const vorher = seiteVon(q, start.lage.zoom) / RAHMEN
  const px = start.lage.x - vorher / 2 + start.mitte.x * vorher
  const py = start.lage.y - vorher / 2 + start.mitte.y * vorher
  const zoom = begrenzt(start.lage.zoom * (abstand / start.abstand), 1, hoechsterZoom(q))
  const nachher = seiteVon(q, zoom) / RAHMEN
  return begrenze(q, { zoom, x: px - mitte.x * nachher + nachher / 2, y: py - mitte.y * nachher + nachher / 2 })
}

const abstandVon = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y)
const mitteVon = (a: Punkt, b: Punkt): Punkt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

function punktIn(el: HTMLElement, e: { clientX: number; clientY: number }): Punkt {
  const r = el.getBoundingClientRect()
  return { x: (e.clientX - r.left) / Math.max(r.width, 1), y: (e.clientY - r.top) / Math.max(r.height, 1) }
}

/** Quadrat (bx, by, seite) der Arbeitskopie auf die ganze Leinwand zeichnen; Teile außerhalb des Fotos bleiben leer */
function zeichneBereich(c: HTMLCanvasElement, q: FotoQuelle, bx: number, by: number, seite: number, weiss: boolean) {
  const ctx = c.getContext("2d")
  if (!ctx) return
  ctx.clearRect(0, 0, c.width, c.height)
  if (weiss) {
    // Wie beim Speichern: durchsichtige Stellen werden weiß (JPEG kennt keine Durchsicht)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, c.width, c.height)
  }
  const x0 = Math.max(bx, 0)
  const y0 = Math.max(by, 0)
  const x1 = Math.min(bx + seite, q.breite)
  const y1 = Math.min(by + seite, q.hoehe)
  if (x1 <= x0 || y1 <= y0) return
  const f = c.width / seite
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(q.bild, x0, y0, x1 - x0, y1 - y0, (x0 - bx) * f, (y0 - by) * f, (x1 - x0) * f, (y1 - y0) * f)
}

/** Das Quadrat im Rahmen als JPEG (256 × 256); wird es größer als 40 KB, stärker komprimieren */
function zuschneiden(q: FotoQuelle, l: Lage) {
  // Alle Leinwände, die nur hier entstehen: Am Ende sofort freigeben (die Arbeitskopie selbst bleibt)
  const benutzt: HTMLCanvasElement[] = []
  try {
    let quelle: CanvasImageSource = q.bild
    let seite = seiteVon(q, l.zoom)
    let x = l.x - seite / 2
    let y = l.y - seite / 2
    // In Schritten halbieren, bis höchstens doppelt so groß wie das Ziel: Das verkleinert sauberer als ein großer Sprung
    while (seite > FOTO_KANTE * 2) {
      const halb = Math.round(seite / 2)
      const zwischen = leinwand(halb, halb)
      benutzt.push(zwischen)
      const ctx = zwischen.getContext("2d")
      if (!ctx) break
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(quelle, x, y, seite, seite, 0, 0, halb, halb)
      quelle = zwischen
      x = 0
      y = 0
      seite = halb
    }
    const ziel = leinwand(FOTO_KANTE, FOTO_KANTE)
    benutzt.push(ziel)
    const ctx = ziel.getContext("2d")
    if (!ctx) return null
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, FOTO_KANTE, FOTO_KANTE)
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(quelle, x, y, seite, seite, 0, 0, FOTO_KANTE, FOTO_KANTE)
    let url = ""
    for (const qualitaet of [0.85, 0.78, 0.7, 0.62, 0.55]) {
      url = ziel.toDataURL("image/jpeg", qualitaet)
      if (bytesVon(url) <= FOTO_ZIEL_BYTES) break
    }
    return url.startsWith("data:image/jpeg") ? url : null
  } finally {
    benutzt.forEach(freigeben)
  }
}

/** Leinwand in Gerätepixeln (scharf auf hochauflösenden Bildschirmen); nur in Effekten aufrufen */
function passeAn(c: HTMLCanvasElement, cssPx: number) {
  const px = Math.max(1, Math.round(cssPx * Math.min(window.devicePixelRatio || 1, 3)))
  if (c.width !== px || c.height !== px) {
    c.width = px
    c.height = px
  }
}

// ---------------------------------------------------------------------------
// Dialog
// ---------------------------------------------------------------------------

export function FotoZuschnitt({
  quelle,
  open,
  onOpenChange,
  onSpeichern,
  onAnderes,
  onCloseAutoFocus,
}: {
  quelle: FotoQuelle | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Fertiges Foto (data:-Adresse) speichern; true = hat geklappt, dann schließt der Dialog */
  onSpeichern: (foto: string) => boolean
  /** Ein anderes Foto wählen (öffnet die Dateiauswahl) */
  onAnderes: () => void
  /** Wohin der Fokus nach dem Schließen geht (ohne Angabe: dorthin, wo er vor dem Öffnen war) */
  onCloseAutoFocus?: (e: Event) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {quelle ? (
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[36rem]" onCloseAutoFocus={onCloseAutoFocus}>
          {/* Neues Foto: neuer Schlüssel, damit Ausschnitt und Zoom von vorn beginnen */}
          <Zuschnitt key={quelle.id} start={quelle} onSpeichern={(foto) => onSpeichern(foto) && onOpenChange(false)} onAnderes={onAnderes} onAbbrechen={() => onOpenChange(false)} />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

// Regler: Spur links in der Hauptfarbe gefüllt (--fuellung), Griff nicht ganz rund und mit Kante unten wie die 3D-Knöpfe.
// Die Klassen stehen ausgeschrieben da, weil Tailwind nur Klassen findet, die wörtlich im Code stehen.
const reglerKlasse = cn(
  "h-10 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent outline-none disabled:cursor-not-allowed disabled:opacity-50",
  "[&::-webkit-slider-runnable-track]:h-2.5 [&::-webkit-slider-runnable-track]:rounded-[6px] [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--ds-primaer)_var(--fuellung),var(--ds-vertieft)_var(--fuellung))]",
  "[&::-moz-range-track]:h-2.5 [&::-moz-range-track]:rounded-[6px] [&::-moz-range-track]:bg-[linear-gradient(to_right,var(--ds-primaer)_var(--fuellung),var(--ds-vertieft)_var(--fuellung))]",
  "[&::-webkit-slider-thumb]:-mt-[7px] [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[8px] [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-linie [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_3px_0_rgb(34_48_63/0.25)]",
  "[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-[8px] [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-linie [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow-[0_3px_0_rgb(34_48_63/0.25)]",
  "focus-visible:[&::-webkit-slider-thumb]:ring-3 focus-visible:[&::-webkit-slider-thumb]:ring-ring/50 focus-visible:[&::-moz-range-thumb]:ring-3 focus-visible:[&::-moz-range-thumb]:ring-ring/50"
)

const vorschauGroessen = [
  { px: 80, rund: 20, name: "Profil" },
  { px: 56, rund: 16, name: "Listen und Chat" },
  { px: 40, rund: 12, name: "Menü" },
] as const

function Zuschnitt({ start, onSpeichern, onAnderes, onAbbrechen }: { start: FotoQuelle; onSpeichern: (foto: string) => void; onAnderes: () => void; onAbbrechen: () => void }) {
  const [quelle, setQuelle] = useState(start)
  const [lage, setLage] = useState(() => startLage(start))
  const [zieht, setZieht] = useState(false)
  const [kaputt, setKaputt] = useState(false)
  const [groesse, setGroesse] = useState(0)
  const buehne = useRef<HTMLDivElement>(null)
  const bild = useRef<HTMLCanvasElement>(null)
  const zeiger = useRef(new Map<number, Punkt>())
  const pinch = useRef<PinchStart | null>(null)
  const hinweisId = useId()
  const maxZoom = hoechsterZoom(quelle)
  const fuellung = maxZoom > 1 ? ((lage.zoom - 1) / (maxZoom - 1)) * 100 : 0

  // Größe der Bühne mitverfolgen (Handy drehen, Fenster ziehen), damit die Leinwand scharf bleibt
  useLayoutEffect(() => {
    const el = buehne.current
    if (!el) return
    const beobachter = new ResizeObserver(([eintrag]) => setGroesse(eintrag.contentRect.width))
    beobachter.observe(el)
    return () => beobachter.disconnect()
  }, [])

  useLayoutEffect(() => {
    const c = bild.current
    if (!c || !groesse) return
    passeAn(c, groesse)
    const sicht = seiteVon(quelle, lage.zoom) / RAHMEN
    zeichneBereich(c, quelle, lage.x - sicht / 2, lage.y - sicht / 2, sicht, false)
  }, [quelle, lage, groesse])

  // Mausrad zoomt um die Stelle unter dem Zeiger. Eigener Zuhörer, weil React Rad-Ereignisse nur „passiv“ anmeldet
  // und die Seite sonst mitscrollen würde.
  useEffect(() => {
    const el = buehne.current
    if (!el) return
    const rad = (e: WheelEvent) => {
      e.preventDefault()
      const faktor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.06 : 0.002))
      const um = punktIn(el, e)
      setLage((l) => zoomeUm(quelle, l, l.zoom * faktor, um))
    }
    el.addEventListener("wheel", rad, { passive: false })
    return () => el.removeEventListener("wheel", rad)
  }, [quelle])

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    zeiger.current.set(e.pointerId, punktIn(e.currentTarget, e))
    if (zeiger.current.size === 2) {
      const [a, b] = [...zeiger.current.values()]
      pinch.current = { abstand: Math.max(abstandVon(a, b), 0.01), mitte: mitteVon(a, b), lage }
    }
    setZieht(true)
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const vorher = zeiger.current.get(e.pointerId)
    if (!vorher) return
    const jetzt = punktIn(e.currentTarget, e)
    zeiger.current.set(e.pointerId, jetzt)
    const p = pinch.current
    if (p && zeiger.current.size >= 2) {
      const [a, b] = [...zeiger.current.values()]
      setLage(pinchLage(quelle, p, abstandVon(a, b), mitteVon(a, b)))
    } else if (zeiger.current.size === 1) {
      setLage((l) => verschiebe(quelle, l, jetzt.x - vorher.x, jetzt.y - vorher.y))
    }
  }

  function onPointerEnde(e: React.PointerEvent<HTMLDivElement>) {
    zeiger.current.delete(e.pointerId)
    if (zeiger.current.size < 2) pinch.current = null
    if (zeiger.current.size === 0) setZieht(false)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    // Pfeiltasten bewegen das Foto in Pfeilrichtung (wie beim Ziehen), der Ausschnitt wandert also entgegen
    const schritt = seiteVon(quelle, lage.zoom) * (e.shiftKey ? 0.15 : 0.04)
    let neu: Lage | null = null
    if (e.key === "ArrowLeft") neu = { ...lage, x: lage.x + schritt }
    else if (e.key === "ArrowRight") neu = { ...lage, x: lage.x - schritt }
    else if (e.key === "ArrowUp") neu = { ...lage, y: lage.y + schritt }
    else if (e.key === "ArrowDown") neu = { ...lage, y: lage.y - schritt }
    else if (e.key === "+" || e.key === "=") neu = zoomeUm(quelle, lage, lage.zoom * 1.15, MITTE)
    else if (e.key === "-" || e.key === "_") neu = zoomeUm(quelle, lage, lage.zoom / 1.15, MITTE)
    else if (e.key === "0") neu = startLage(quelle)
    if (!neu) return
    e.preventDefault()
    setLage(begrenze(quelle, neu))
  }

  function dreheFoto() {
    const neu = drehen(quelle)
    // Eine schon einmal gedrehte Kopie braucht niemand mehr (gezeichnet wird ab jetzt nur mit der neuen).
    // Die erste Arbeitskopie bleibt: Sie gehört dem Aufrufer, der sie nach dem Schließen loslässt.
    if (quelle !== start) freigeben(quelle.bild)
    setQuelle(neu)
    setLage(startLage(neu))
  }

  function speichern() {
    const foto = zuschneiden(quelle, lage)
    if (!foto) {
      setKaputt(true)
      return
    }
    onSpeichern(foto)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Foto zuschneiden</DialogTitle>
        <DialogDescription>
          Zieh das Foto zurecht und zoome, bis dein Gesicht gut im Rahmen sitzt. Dein Foto sehen alle an deiner Schule, entfernen kannst du es jederzeit. Im Prototyp bleibt es nur in diesem Browser.
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="grid grid-cols-1 gap-2">
          <div
            ref={buehne}
            role="application"
            aria-roledescription="Bildausschnitt"
            aria-label="Ausschnitt des Fotos"
            aria-describedby={hinweisId}
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnde}
            onPointerCancel={onPointerEnde}
            onKeyDown={onKeyDown}
            className={cn(
              "relative mx-auto aspect-square w-full max-w-[16rem] touch-none overflow-hidden rounded-tile bg-vertieft outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-w-none",
              zieht ? "cursor-grabbing" : "cursor-grab"
            )}
          >
            <canvas ref={bild} aria-hidden="true" className="absolute inset-0 size-full" />
            {/* Rahmen in der Form der Kacheln; alles außerhalb wird abgedunkelt */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-[10%] rounded-[26%] shadow-[0_0_0_100vmax_rgb(18_20_42/0.58)] ring-2 ring-white/90">
              <AnimatePresence>
                {zieht ? (
                  <motion.div key="raster" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="absolute inset-0 overflow-hidden rounded-[inherit]">
                    <span className="absolute inset-y-0 left-1/3 w-px bg-white/50" />
                    <span className="absolute inset-y-0 left-2/3 w-px bg-white/50" />
                    <span className="absolute inset-x-0 top-1/3 h-px bg-white/50" />
                    <span className="absolute inset-x-0 top-2/3 h-px bg-white/50" />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
          <p id={hinweisId} className="text-center text-xs text-muted-foreground">
            <span className="pointer-coarse:hidden">Ziehen verschiebt, das Mausrad zoomt. Tastatur: Pfeiltasten und Plus/Minus.</span>
            <span className="pointer-fine:hidden">Ein Finger verschiebt, zwei Finger zoomen.</span>
          </p>
        </div>

        <div className="grid grid-cols-1 content-start gap-2.5 sm:w-40">
          <p className="text-label text-muted-foreground uppercase">So sehen dich andere</p>
          <div className="flex items-end justify-center gap-4 sm:grid sm:grid-cols-1 sm:justify-start sm:gap-3">
            {vorschauGroessen.map((v) => (
              <Vorschau key={v.px} quelle={quelle} lage={lage} px={v.px} rund={v.rund} name={v.name} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="icon" aria-label="Verkleinern" disabled={lage.zoom <= 1.001} onClick={() => setLage((l) => zoomeUm(quelle, l, l.zoom / 1.25, MITTE))}>
          <Minus />
        </Button>
        <input
          type="range"
          aria-label="Zoom"
          aria-valuetext={`${Math.round(lage.zoom * 100)} Prozent`}
          min={1}
          max={maxZoom}
          step={0.01}
          value={lage.zoom}
          disabled={maxZoom <= 1}
          onChange={(e) => {
            const zoom = Number(e.target.value)
            setLage((l) => zoomeUm(quelle, l, zoom, MITTE))
          }}
          className={reglerKlasse}
          style={{ "--fuellung": `${fuellung}%` } as React.CSSProperties}
        />
        <Button type="button" variant="outline" size="icon" aria-label="Vergrößern" disabled={lage.zoom >= maxZoom - 0.001} onClick={() => setLage((l) => zoomeUm(quelle, l, l.zoom * 1.25, MITTE))}>
          <Plus />
        </Button>
        <Button type="button" variant="outline" onClick={dreheFoto} className="ml-1 shrink-0 max-sm:size-10 max-sm:px-0" data-tipp="Um 90 Grad drehen">
          <RotateCw />
          <span className="max-sm:sr-only">Drehen</span>
        </Button>
      </div>

      {kaputt ? (
        <p role="alert" className="text-small font-bold text-schlecht-text">
          Das Foto ließ sich nicht umwandeln. Versuch es bitte noch einmal oder mit einem anderen Foto.
        </p>
      ) : null}

      <DialogFooter className="flex-row flex-wrap sm:flex-nowrap">
        <Button type="button" variant="outline" onClick={onAnderes} className="flex-1 sm:mr-auto sm:flex-none max-sm:[&_svg]:hidden">
          <ImagePlus />
          Anderes Foto
        </Button>
        <Button type="button" variant="ghost" onClick={onAbbrechen} className="max-sm:hidden">
          Abbrechen
        </Button>
        <Button type="button" onClick={speichern} className="flex-1 sm:flex-none max-sm:[&_svg]:hidden">
          <Check />
          Foto speichern
        </Button>
      </DialogFooter>
    </>
  )
}

/** Kleine Vorschau in einer echten Größe der App (mit derselben Rundung wie dort) */
function Vorschau({ quelle, lage, px, rund, name }: { quelle: FotoQuelle; lage: Lage; px: number; rund: number; name: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current
    if (!c) return
    passeAn(c, px)
    const seite = seiteVon(quelle, lage.zoom)
    zeichneBereich(c, quelle, lage.x - seite / 2, lage.y - seite / 2, seite, true)
  }, [quelle, lage, px])
  return (
    <figure className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3">
      <canvas ref={ref} aria-hidden="true" className="shrink-0 shadow-[0_2px_0_rgb(34_48_63/0.1)] ring-1 ring-linie" style={{ width: px, height: px, borderRadius: rund }} />
      <figcaption className="text-center text-xs font-bold text-muted-foreground sm:text-left">{name}</figcaption>
    </figure>
  )
}
// ===== KI ENDE: Foto zuschneiden (ganze Datei) =====
