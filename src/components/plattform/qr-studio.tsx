"use client"

// Plattform → QR-Code & Teilen.
//
//  1. Link eingeben (Standard: die Adresse der Seite). Daraus entsteht sofort der Code.
//  2. Groß die Vorschau im gewählten Design, darunter die Top 5 klein zum Antippen.
//  3. „Marktplatz“: alle Designs (über 150) mit Suche, Kategorien und Favoriten.
//  4. „Anpassen“: eigene Farben, Formen, Zeichen in der Mitte, Rahmen mit Text, in einem eigenen Fenster mit Vorschau.
//  5. Herunterladen als PNG, SVG oder als Plakat (A4, PDF). Vorher prüft die Seite selbst, ob der Code lesbar ist:
//     Sie zeichnet ihn und liest ihn mit einem QR-Leser zurück (jsQR), wie es ein Handy tun würde.
//  6. Texte zum Weiterschicken: Instagram, TikTok, Klassengruppe, Teams, an Lehrpersonen.

import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check, CircleCheck, Download, FileImage, FileText, Heart, Link2, Palette, RotateCcw, ScanLine, Search, Share2, Store, TriangleAlert } from "lucide-react"
import { toast } from "sonner"

import { Feld, FensterTitel, Hinweis, KopierSymbol, Segmente, useKurzeMarke } from "@/components/bausteine"
import { Panel, SymbolKachel } from "@/components/ds"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { plattformSpeichern } from "@/lib/aktionen"
import type { QrAnpassung } from "@/lib/modell"
import { useDaten } from "@/lib/prototype-store"
import {
  alleDesigns,
  anwenden,
  augenFormen,
  augenName,
  designVon,
  formName,
  kategorien,
  lesbarkeit,
  logoName,
  logos,
  modulFormen,
  qrSvg,
  rahmenArten,
  rahmenName,
  svgAdresse,
  TOP5,
  type Kategorie,
  type QrDesign,
} from "@/lib/qr"
import { passtZu } from "@/lib/suche"
import { cn } from "@/lib/utils"

const SEITE = 24

/** SVG auf eine Leinwand zeichnen (für PNG, Plakat und die Lese-Prüfung) */
async function leinwand(svg: string, breite: number) {
  const bild = new Image()
  bild.decoding = "async"
  bild.src = svgAdresse(svg)
  await bild.decode()
  const hoehe = Math.round((breite * bild.naturalHeight) / bild.naturalWidth) || breite
  const c = document.createElement("canvas")
  c.width = breite
  c.height = hoehe
  const g = c.getContext("2d")!
  g.drawImage(bild, 0, 0, breite, hoehe)
  return c
}

function speichern(blob: Blob, name: string) {
  const a = document.createElement("a")
  const url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/**
 * Liest den gezeichneten Code zurück, wie ein Handy (auf hellem Grund, auch bei durchsichtigem Hintergrund).
 * Eine Handy-Kamera sieht den Code nie gestochen scharf: Darum wird er in drei Fassungen probiert (scharf, kleiner
 * und leicht weichgezeichnet). Punkte und runde Augen verschmelzen dabei so, wie sie es auf einem Foto tun.
 * Klappt keine Fassung, gilt der Code als schlecht lesbar.
 */
async function lesePruefung(svg: string, erwartet: string): Promise<boolean> {
  const { default: jsQR } = await import("jsqr")
  const scharf = await leinwand(svg, 560)
  for (const [breite, unschaerfe] of [
    [560, 0],
    [380, 1.4],
    [280, 1],
    [460, 2.4],
  ] as const) {
    const hoehe = Math.round((breite * scharf.height) / scharf.width)
    const weiss = document.createElement("canvas")
    weiss.width = breite + 40
    weiss.height = hoehe + 40
    const g = weiss.getContext("2d")!
    g.fillStyle = "#ffffff"
    g.fillRect(0, 0, weiss.width, weiss.height)
    g.imageSmoothingQuality = "high"
    if (unschaerfe) g.filter = `blur(${unschaerfe}px)`
    g.drawImage(scharf, 20, 20, breite, hoehe)
    const daten = g.getImageData(0, 0, weiss.width, weiss.height)
    if (jsQR(daten.data, daten.width, daten.height, { inversionAttempts: "attemptBoth" })?.data === erwartet) return true
  }
  return false
}

export function QrStudio() {
  const d = useDaten()
  const qr = d.plattform.qr
  const [link, setLink] = useState(qr.link)
  const [markt, setMarkt] = useState(false)
  const [anpassen, setAnpassen] = useState(false)
  // Ergebnis des Probe-Scans, zusammen mit dem Code, für den es gilt (ein neuer Code heißt: wird gerade geprüft)
  const [geprueft, setGeprueft] = useState<{ svg: string; ok: boolean } | null>(null)

  const basis = designVon(qr.design)
  const design = anwenden(basis, qr.anpassung)
  const angepasst = Object.keys(qr.anpassung ?? {}).length > 0
  const svg = useMemo(() => qrSvg(qr.link, design, { titel: `QR-Code: ${qr.link}` }), [qr.link, design])
  const lesbar = lesbarkeit(design)
  const linkOk = /^https?:\/\/\S+\.\S+/.test(link.trim())

  const scan = geprueft?.svg === svg ? (geprueft.ok ? "ok" : "nein") : "prueft"

  useEffect(() => {
    let weg = false
    const t = window.setTimeout(() => {
      lesePruefung(svg, qr.link)
        .then((ok) => !weg && setGeprueft({ svg, ok }))
        .catch(() => !weg && setGeprueft({ svg, ok: false }))
    }, 250)
    return () => {
      weg = true
      window.clearTimeout(t)
    }
  }, [svg, qr.link])

  const setzen = (teil: Partial<typeof qr>) => plattformSpeichern({ qr: { ...qr, ...teil } })
  const dateiname = `qr-nachhilfe-${design.id}`

  async function alsPng() {
    const c = await leinwand(qrSvg(qr.link, design), 1600)
    c.toBlob((b) => b && speichern(b, `${dateiname}.png`), "image/png")
  }
  function alsSvg() {
    speichern(new Blob([qrSvg(qr.link, design)], { type: "image/svg+xml" }), `${dateiname}.svg`)
  }
  async function alsPlakat() {
    const c = await leinwand(qrSvg(qr.link, design), 1400)
    const png = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/png"))
    const { plakatPdf } = await import("@/lib/qr-plakat")
    const bytes = await plakatPdf(new Uint8Array(await png.arrayBuffer()), c.width / c.height, qr.link, d.plattform.tutorAbStufe)
    speichern(new Blob([bytes as BlobPart], { type: "application/pdf" }), "Plakat-Nachhilfe-CHS.pdf")
  }

  return (
    <div className="grid grid-cols-1 gap-gross">
      <Panel icon={Link2} ton="himmel" title="1. Link" description="Wohin der Code führt. Meist die Adresse der Seite; es geht aber jeder Link (z. B. zu „Tutor werden“).">
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (!linkOk) return
            setzen({ link: link.trim() })
            toast.success("Link übernommen")
          }}
        >
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={link} onChange={(e) => setLink(e.target.value)} aria-label="Link für den QR-Code" className="h-11 pl-10" inputMode="url" maxLength={300} />
          </div>
          <Button type="submit" disabled={!linkOk || link.trim() === qr.link}>
            QR-Code erstellen
          </Button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5 text-small">
          {[
            ["Startseite", ""],
            ["Tutor werden", "tutor-werden/"],
            ["Tutoren", "tutoren/"],
          ].map(([name, pfad]) => {
            const ziel = `${qr.link.replace(/\/(tutor-werden|tutoren)\/?$/, "/").replace(/\/?$/, "/")}${pfad}`
            const gewaehlt = link.trim().replace(/\/?$/, "/") === ziel
            return (
              <button
                key={name}
                type="button"
                aria-pressed={gewaehlt}
                onClick={() => setLink(ziel)}
                className={cn(
                  "rounded-[8px] px-2.5 py-1 font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  gewaehlt ? "bg-marke-hell text-marke-tief" : "bg-vertieft text-muted-foreground hover:text-foreground"
                )}
              >
                {name}
              </button>
            )
          })}
          {!linkOk && link ? <span className="font-bold text-schlecht-text">Der Link muss mit https:// beginnen.</span> : null}
        </div>
      </Panel>

      <section aria-label="Vorschau und Design" className="grid grid-cols-1 gap-gross lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <div className="grid grid-cols-1 content-start gap-3">
          <div className="grid place-items-center rounded-card bg-[repeating-conic-gradient(#f0f2f4_0_25%,#ffffff_0_50%)] bg-[length:20px_20px] p-6 shadow-weich ring-1 ring-linie/70 dark:bg-[repeating-conic-gradient(#1a2431_0_25%,#222e3d_0_50%)]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={svg.length + design.id}
                src={svgAdresse(svg)}
                alt={`QR-Code im Design „${design.name}“${angepasst ? " (angepasst)" : ""} für ${qr.link}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="w-full max-w-[22rem]"
              />
            </AnimatePresence>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-small" aria-live="polite">
            {scan === "prueft" ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-muted-foreground">
                <ScanLine className="size-4" aria-hidden="true" />
                Wird zur Probe gescannt …
              </span>
            ) : scan === "ok" ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-gut-text">
                <CircleCheck className="size-4" aria-hidden="true" />
                Probe-Scan geklappt
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-bold text-schlecht-text">
                <TriangleAlert className="size-4" aria-hidden="true" />
                Probe-Scan hat nicht geklappt: anderes Design oder mehr Kontrast wählen
              </span>
            )}
            {lesbar.stufe !== "gut" ? <span className="text-achtung-text">{lesbar.text}</span> : null}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button onClick={alsPng}>
              <FileImage />
              PNG
            </Button>
            <Button variant="outline" onClick={alsSvg}>
              <Download />
              SVG
            </Button>
            <Button variant="outline" onClick={alsPlakat}>
              <FileText />
              Plakat
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">PNG für Insta, TikTok und Gruppen (1600 Punkte), SVG zum Weiterbearbeiten, Plakat als A4-PDF zum Aushängen.</p>
        </div>

        <div className="grid grid-cols-1 content-start gap-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-0.5">
            <SymbolKachel icon={Palette} ton="lila" className="row-span-2" />
            <h2 className="font-heading text-h3 md:text-[1.25rem] md:leading-7">2. Design</h2>
            <p className="text-small text-muted-foreground">
              Gewählt: <b className="text-foreground">{basis.name}</b>
              {angepasst ? " (angepasst)" : ""}
            </p>
          </div>
          <div>
            <h3 className="mb-2 text-label text-muted-foreground uppercase">Top 5</h3>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {TOP5.map((id) => {
                const dd = designVon(id)
                return (
                  <li key={id}>
                    <DesignKachel design={dd} link={qr.link} gewaehlt={qr.design === id} onWahl={() => setzen({ design: id, anpassung: {} })} />
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="lg" onClick={() => setMarkt(true)}>
              <Store />
              Marktplatz öffnen ({alleDesigns().length} Designs)
            </Button>
            <Button variant="outline" size="lg" onClick={() => setAnpassen(true)}>
              <Palette />
              Anpassen
            </Button>
            {angepasst ? (
              <Button variant="ghost" size="lg" onClick={() => setzen({ anpassung: {} })}>
                <RotateCcw />
                Anpassung zurücksetzen
              </Button>
            ) : null}
          </div>
          <Hinweis art="info">
            <p>Ein QR-Code mit Zeichen in der Mitte bekommt automatisch die stärkste Fehlerkorrektur. So bleibt er lesbar, auch wenn ein Teil verdeckt ist.</p>
          </Hinweis>
        </div>
      </section>

      <TeilenTexte link={qr.link} ab={d.plattform.tutorAbStufe} name={d.plattform.kontakt.name} />

      <Marktplatz open={markt} onOpenChange={setMarkt} link={qr.link} gewaehlt={qr.design} favoriten={qr.favoriten} onWahl={(id) => setzen({ design: id, anpassung: {} })} onFavorit={(id) => setzen({ favoriten: qr.favoriten.includes(id) ? qr.favoriten.filter((x) => x !== id) : [...qr.favoriten, id] })} />
      <AnpassenFenster open={anpassen} onOpenChange={setAnpassen} link={qr.link} basis={basis} anpassung={qr.anpassung} onChange={(anpassung) => setzen({ anpassung })} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Kleine Design-Kachel
// ---------------------------------------------------------------------------

function DesignKachel({ design, link, gewaehlt, onWahl, favorit, onFavorit }: { design: QrDesign; link: string; gewaehlt: boolean; onWahl: () => void; favorit?: boolean; onFavorit?: () => void }) {
  const src = useMemo(() => svgAdresse(qrSvg(link, design)), [link, design])
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onWahl}
        aria-pressed={gewaehlt}
        data-neigung=""
        className={cn(
          // Fokus mit dickerem Ring: Beim gewählten Design ist der normale Ring schon in der Hauptfarbe
          "grid w-full grid-cols-1 gap-1.5 rounded-tile bg-card p-2 text-left ring-2 outline-none transition-[box-shadow,translate] focus-visible:ring-4 focus-visible:ring-ring/60 motion-safe:hover:-translate-y-0.5",
          gewaehlt ? "ring-marke" : "ring-linie/70 hover:ring-marke/40"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" loading="lazy" className="aspect-square w-full object-contain" />
        <span className="text-xs leading-tight font-bold text-pretty hyphens-auto">{design.name}</span>
        {gewaehlt ? (
          // Heller Rand: Sonst verschmilzt der Haken mit dem gleichfarbigen Quadrat des QR-Codes darunter
          <span className="springt-auf absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-[8px] bg-marke text-primary-foreground ring-3 ring-card">
            <Check className="size-3.5" aria-hidden="true" />
          </span>
        ) : null}
      </button>
      {onFavorit ? (
        <button
          type="button"
          onClick={onFavorit}
          aria-label={`${design.name} ${favorit ? "aus den Favoriten nehmen" : "merken"}`}
          data-tipp={favorit ? "Aus den Favoriten nehmen" : "Merken"}
          className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-full bg-card/90 text-muted-foreground shadow-klein outline-none hover:text-schlecht focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart key={String(favorit)} className={cn("springt-auf size-4", favorit && "fill-schlecht text-schlecht")} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Marktplatz
// ---------------------------------------------------------------------------

type Filter = "alle" | "favoriten" | Kategorie

function Marktplatz({
  open,
  onOpenChange,
  link,
  gewaehlt,
  favoriten,
  onWahl,
  onFavorit,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  link: string
  gewaehlt: string
  favoriten: string[]
  onWahl: (id: string) => void
  onFavorit: (id: string) => void
}) {
  const [filter, setFilter] = useState<Filter>("alle")
  const [suche, setSuche] = useState("")
  const [seiten, setSeiten] = useState(1)
  const alle = alleDesigns()
  const liste = alle.filter((d) => (filter === "alle" ? true : filter === "favoriten" ? favoriten.includes(d.id) : d.kategorie === filter) && passtZu(`${d.name} ${d.kategorie} ${formName[d.form]}`, suche))
  const sichtbar = liste.slice(0, SEITE * seiten)
  // Das Ende der Liste als Zustand (nicht als ref): Das Fenster wird erst nach dem Öffnen gezeichnet, und erst
  // dann gibt es das Element, an dem das Nachladen hängt
  const [ende, setEnde] = useState<HTMLDivElement | null>(null)
  const mehr = liste.length > sichtbar.length

  // Weiter unten automatisch mehr laden (dazu gibt es unten auch einen Knopf)
  useEffect(() => {
    if (!ende || !mehr) return
    const b = new IntersectionObserver((e) => e[0]?.isIntersecting && setSeiten((s) => s + 1), { rootMargin: "300px" })
    b.observe(ende)
    return () => b.disconnect()
  }, [ende, mehr, sichtbar.length])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 sm:max-w-4xl">
        <FensterTitel icon={Store} ton="minze" titel="Marktplatz" text={`${alle.length} Designs. Antippen wählt das Design, das Herz merkt es dir.`} />
        <div className="grid grid-cols-1 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={suche}
              onChange={(e) => {
                setSuche(e.target.value)
                setSeiten(1)
              }}
              placeholder="z. B. Punkte, Halloween"
              aria-label="Designs suchen"
              className="h-11 pl-10"
            />
          </div>
          <Segmente
            label="Kategorie"
            aktiv={filter}
            onChange={(f) => {
              setFilter(f)
              setSeiten(1)
            }}
            werte={[
              { key: "alle", label: "Alle", zahl: alle.length },
              { key: "favoriten", label: "Gemerkt", zahl: favoriten.length },
              ...kategorien.map((k) => ({ key: k, label: k, zahl: alle.filter((d) => d.kategorie === k).length })),
            ]}
          />
        </div>
        {/* Etwas Luft ringsum: Sonst schneidet der Rollbereich die Rahmen der Kacheln am Rand ab */}
        <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1">
          {sichtbar.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {sichtbar.map((d) => (
                <li key={d.id}>
                  <DesignKachel
                    design={d}
                    link={link}
                    gewaehlt={gewaehlt === d.id}
                    favorit={favoriten.includes(d.id)}
                    onFavorit={() => onFavorit(d.id)}
                    onWahl={() => {
                      onWahl(d.id)
                      toast.success(`Design „${d.name}“ gewählt`)
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-12 text-center text-small text-muted-foreground">{filter === "favoriten" ? "Noch nichts gemerkt. Tipp auf ein Herz." : "Nichts gefunden."}</p>
          )}
          {mehr ? (
            <div ref={setEnde} className="grid place-items-center py-4">
              <Button variant="outline" onClick={() => setSeiten((s) => s + 1)}>
                Weitere zeigen ({liste.length - sichtbar.length} übrig)
              </Button>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Anpassen
// ---------------------------------------------------------------------------

function FarbFeld({ label, wert, onChange, extra }: { label: string; wert: string; onChange: (v: string) => void; extra?: React.ReactNode }) {
  return (
    <Feld label={label}>
      {(id) => (
        <div className="grid grid-cols-1 justify-items-start gap-1.5">
          {/* Farbtupfer und Farbcode in einem Feld */}
          <div className="flex h-11 w-full items-center gap-1.5 rounded-lg border-2 border-input bg-card pl-1.5 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
            <input
              id={id}
              type="color"
              value={wert}
              onChange={(e) => onChange(e.target.value)}
              className="springt-auf size-8 shrink-0 cursor-pointer appearance-none rounded-[8px] bg-transparent outline-none [&::-moz-color-swatch]:rounded-[8px] [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded-[8px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch]:shadow-[inset_0_0_0_1.5px_rgb(34_48_63/0.18)] [&::-webkit-color-swatch-wrapper]:p-0"
            />
            <Input
              value={wert}
              onChange={(e) => /^#[0-9a-f]{0,6}$/i.test(e.target.value) && onChange(e.target.value)}
              className="h-full border-0 bg-transparent px-1 font-mono uppercase focus-visible:ring-0"
              aria-label={`${label} als Farbcode`}
              maxLength={7}
            />
          </div>
          {extra}
        </div>
      )}
    </Feld>
  )
}

function Auswahl<T extends string>({ label, wert, werte, namen, onChange }: { label: string; wert: T; werte: readonly T[]; namen: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <Feld label={label}>
      {(id) => (
        <Select value={wert} onValueChange={(v) => onChange(v as T)}>
          <SelectTrigger id={id} className="h-11! w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {werte.map((w) => (
              <SelectItem key={w} value={w}>
                {namen[w]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Feld>
  )
}

function AnpassenFenster({ open, onOpenChange, link, basis, anpassung, onChange }: { open: boolean; onOpenChange: (o: boolean) => void; link: string; basis: QrDesign; anpassung: QrAnpassung; onChange: (a: QrAnpassung) => void }) {
  const d = anwenden(basis, anpassung)
  const svg = useMemo(() => (open ? qrSvg(link, d) : ""), [open, link, d])
  const setze = (teil: QrAnpassung) => onChange({ ...anpassung, ...teil })
  const augeFarbe = Array.isArray(d.auge) ? d.auge[0] : d.auge
  const lesbar = lesbarkeit(d)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* pb-0: Der Fuß klebt beim Rollen unten, darunter bliebe sonst ein weißer Streifen */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto pb-0 sm:max-w-3xl">
        <FensterTitel icon={Palette} ton="lila" titel="Anpassen" text={`Ausgangspunkt: ${basis.name}. Alles gilt sofort, „Zurücksetzen“ holt das Design zurück.`} />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[14rem_1fr]">
          {/* Die Vorschau bleibt beim Rollen stehen: So sieht man jede Änderung sofort, auch am Handy */}
          <div className="sticky z-10 flex items-center gap-4 self-start max-md:-top-(--fenster-rand) max-md:-mx-(--fenster-rand) max-md:border-y max-md:border-linie/80 max-md:bg-popover max-md:px-(--fenster-rand) max-md:py-3 md:top-0 md:grid md:gap-2">
            <div className="w-32 shrink-0 rounded-tile bg-[repeating-conic-gradient(#f0f2f4_0_25%,#ffffff_0_50%)] bg-[length:16px_16px] p-2 ring-1 ring-linie md:w-auto md:p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {svg ? <img src={svgAdresse(svg)} alt="Vorschau" className="w-full" /> : null}
            </div>
            <p className={cn("text-xs font-bold", lesbar.stufe === "gut" ? "text-gut-text" : lesbar.stufe === "achtung" ? "text-achtung-text" : "text-schlecht-text")}>{lesbar.text}</p>
          </div>
          <div className="grid grid-cols-2 content-start gap-x-3 gap-y-4 max-[359px]:grid-cols-1 sm:gap-x-4">
            <FarbFeld label="Punkte" wert={d.vorne} onChange={(vorne) => setze({ vorne })} />
            <FarbFeld
              label="Verlauf zu"
              wert={d.vorne2 ?? d.vorne}
              onChange={(verlauf) => setze({ verlauf })}
              extra={
                d.vorne2 ? (
                  <Button size="sm" variant="ghost" onClick={() => setze({ verlauf: "" })}>
                    aus
                  </Button>
                ) : null
              }
            />
            <FarbFeld
              label="Grund"
              wert={d.hinten === "transparent" ? "#ffffff" : d.hinten}
              onChange={(hinten) => setze({ hinten })}
              extra={
                <label className="flex items-center gap-1.5 text-xs font-bold">
                  <input type="checkbox" checked={d.hinten === "transparent"} onChange={(e) => setze({ hinten: e.target.checked ? "transparent" : "#ffffff" })} className="size-4" />
                  durchsichtig
                </label>
              }
            />
            <FarbFeld label="Augen (Ecken)" wert={augeFarbe} onChange={(auge) => setze({ auge })} />
            <Auswahl label="Form der Punkte" wert={d.form} werte={modulFormen} namen={formName} onChange={(form) => setze({ form })} />
            <Auswahl label="Form der Augen" wert={d.augenForm} werte={augenFormen} namen={augenName} onChange={(augenForm) => setze({ augenForm })} />
            <Auswahl label="Zeichen in der Mitte" wert={d.logo} werte={logos} namen={logoName} onChange={(logo) => setze({ logo })} />
            <Auswahl label="Rahmen" wert={d.rahmen} werte={rahmenArten} namen={rahmenName} onChange={(rahmen) => setze({ rahmen })} />
            {d.rahmen !== "keiner" ? (
              <Feld label="Text im Rahmen" className="col-span-full" hinweis="Höchstens 28 Zeichen. Großbuchstaben wirken am besten.">
                {(id) => <Input id={id} value={d.rahmenText} maxLength={28} onChange={(e) => setze({ rahmenText: e.target.value })} />}
              </Feld>
            ) : null}
          </div>
        </div>
        <DialogFooter className="sticky bottom-0 z-10 mb-0 flex-row justify-between max-[359px]:px-3">
          <Button variant="ghost" onClick={() => onChange({})}>
            <RotateCcw />
            Zurücksetzen
          </Button>
          <Button onClick={() => onOpenChange(false)}>
            <Check />
            Fertig
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Texte zum Weiterschicken
// ---------------------------------------------------------------------------

function TeilenTexte({ link, ab, name }: { link: string; ab: number; name: string }) {
  const [kopiert, setKopiert] = useKurzeMarke<string>()
  const texte = [
    {
      titel: "Instagram & TikTok (Beschreibung)",
      text: `📚 Schlecht in Mathe? Gut in Englisch? Beides ist okay! 🙌\n\nAuf der Nachhilfe-Seite der SV findest du Schülerinnen und Schüler der CHS, die dir helfen. Kostenlos. Ihr schreibt euch einfach in Teams.\n\nAb der ${ab}. Klasse kannst du auch selbst Tutor werden. 💪\n\n👉 Link in Bio / QR-Code scannen\n#chsvillach #nachhilfe #schülerhelfenschülern #sv`,
    },
    { titel: "Story (kurz)", text: `Nachhilfe von Schülern für Schüler 📚 kostenlos, an der CHS. QR scannen 👆 oder ${link}` },
    {
      titel: "Klassengruppe (WhatsApp, Teams)",
      text: `Hey! 👋 Die SV hat eine Nachhilfe-Seite gemacht: Dort seht ihr, wer in welchem Fach hilft, und könnt die Person direkt in Teams anschreiben. Kostenlos.\nWer ab der ${ab}. Klasse gut in einem Fach ist, kann sich als Tutor anmelden.\n${link}`,
    },
    {
      titel: "An Lehrpersonen (von der SV)",
      text: `Liebe Lehrpersonen,\n\ndie Schülervertretung hat eine Nachhilfe-Seite gestartet: Schülerinnen und Schüler ab der ${ab}. Klasse geben Jüngeren kostenlos Nachhilfe. Wer Tutor werden möchte, bringt Ihnen ein Blatt zum Unterschreiben, mit dem Sie bestätigen, dass die Leistungen im Fach reichen.\n\nBitte geben Sie Ihren Klassen Bescheid, am Ende der Stunde oder einzeln. Das hilft sehr!\n\nLink: ${link}\nBei Fragen: ${name} über Teams.\n\nDanke!\nIhre SV`,
    },
  ]
  return (
    <Panel icon={Share2} ton="rosa" title="3. Weitersagen" description="Mundpropaganda wirkt am besten: auf den Accounts der CHS und privat, in den Klassengruppen und über die Lehrpersonen. Texte zum Kopieren:">
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {texte.map((t) => (
          <li key={t.titel} className="grid grid-cols-1 content-start gap-2 rounded-tile bg-vertieft/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">{t.titel}</h3>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(t.text)
                    setKopiert(t.titel)
                    toast.success("Kopiert", { description: t.titel })
                  } catch {
                    toast.error("Kopieren ging nicht", { description: "Bitte den Text markieren und selbst kopieren." })
                  }
                }}
              >
                <KopierSymbol kopiert={kopiert === t.titel} />
                {kopiert === t.titel ? "Kopiert" : "Kopieren"}
              </Button>
            </div>
            <p className="text-small whitespace-pre-line text-foreground/85">{t.text}</p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
