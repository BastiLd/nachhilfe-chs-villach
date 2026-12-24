"use client"

// Plattform → Regeln-Seite: die Seite „So läuft's bei uns“ schreiben und gestalten.
//
//  - Standard: ein Textfeld mit einfacher Formatierung (Knöpfe für fett, Überschrift, Liste, Link …).
//  - Erweitert: Bausteine zum Verschieben (ziehen oder Pfeile), jeder mit Inhalt, Aussehen (Hintergrund, Ausrichtung,
//    Breite, Abstand, Schatten) und Bewegung (Einblenden beim Scrollen, Mitwandern, Reaktion auf die Maus).
//  - Rechts die Vorschau: genau das, was alle auf /regeln sehen, als Handy oder Computer.
//
// Jede Änderung wird sofort gespeichert. Die Seite steht erst im Menü, wenn der Schalter „Seite zeigen“ an ist.
// Modell und Standard-Inhalt: lib/seite.ts. Gezeichnet wird in components/seite/ansicht.tsx.

import { useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { AnimatePresence, motion, Reorder, useDragControls } from "motion/react"
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  Bold,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  GripVertical,
  Hash,
  Heading,
  Heading2,
  ImageIcon,
  ImagePlus,
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Monitor,
  MousePointerClick,
  Play,
  Plus,
  Quote,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Underline,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Rueckfrage, SchalterZeile, Segmente } from "@/components/bausteine"
import { gleiteZu } from "@/components/bewegung/sprung"
import { ChsBand, PageHeader } from "@/components/dashboard/page-header"
import { Panel } from "@/components/ds"
import { SeitenAnsicht } from "@/components/seite/ansicht"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Regler } from "@/components/ui/regler"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { plattformSpeichern, regelnBausteinZurueck } from "@/lib/aktionen"
import { bildVerkleinern, UploadFehler } from "@/lib/blatt-upload"
import { useBereit, useDaten } from "@/lib/prototype-store"
import {
  animationNamen,
  blockNamen,
  hintergrundNamen,
  leseText,
  mausNamen,
  neueId,
  neuerBlock,
  regelnSeiteStandard,
  sichererLink,
  type BlockAnimation,
  type BlockArt,
  type BlockHintergrund,
  type BlockMaus,
  type BlockStil,
  type EigeneSeite,
  type SeitenBlock,
  type ZahlKachel,
} from "@/lib/seite"
import { cn } from "@/lib/utils"

const blockSymbol: Record<BlockArt, LucideIcon> = {
  ueberschrift: Heading,
  text: Type,
  liste: List,
  hinweis: Info,
  knopf: MousePointerClick,
  zahlen: Hash,
  bild: ImageIcon,
  zitat: Quote,
  trenner: Minus,
}

/** Text ohne Formatier-Zeichen: „**fett**“ wird „fett“, „[Text](/adresse)“ wird „Text“ */
function ohneZeichen(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|\*)/g, "")
    .replace(/^\s*(#{1,2}|>|-|\d+[.)])\s+/gm, "")
}

/** Kurzer Text eines Bausteins für die zugeklappte Zeile (ohne Formatier-Zeichen) */
function kurz(b: SeitenBlock): string {
  return ohneZeichen(kurzRoh(b))
}

function kurzRoh(b: SeitenBlock): string {
  switch (b.art) {
    case "ueberschrift":
    case "text":
    case "knopf":
    case "zitat":
      return b.text
    case "liste":
      return b.punkte.join(" · ")
    case "hinweis":
      return b.titel || b.text
    case "zahlen":
      return b.kacheln.map((k) => k.wert).join(" · ")
    case "bild":
      return b.daten ? b.alt || "Bild" : "Noch kein Bild gewählt"
    case "trenner":
      return { linie: "Linie", band: "Farbband der CHS", punkte: "Punkte", welle: "Welle" }[b.form]
  }
}

export function SeitenEditor() {
  const d = useDaten()
  const bereit = useBereit()
  const seite = d.plattform.regelnSeite
  const setze = (teil: Partial<EigeneSeite>) => plattformSpeichern({ regelnSeite: { ...seite, ...teil } })
  const [geraet, setGeraet] = useState<"handy" | "computer">("computer")
  /** Zählt hoch, damit die Vorschau ihre Animationen noch einmal abspielt */
  const [abspielen, setAbspielen] = useState(0)
  const [frage, setFrage] = useState<"standard" | "umwandeln" | null>(null)

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Plattform"
        title="Regeln-Seite"
        description="Die Seite „So läuft’s bei uns“: schreiben, gestalten, ein- und ausblenden. Jede Änderung wird sofort gespeichert."
        actions={
          <>
            <Button variant="outline" onClick={() => setFrage("standard")}>
              <RotateCcw />
              Standard-Text
            </Button>
            <Button asChild>
              <Link href="/regeln">
                <ExternalLink />
                Seite ansehen
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-gross xl:grid-cols-2 xl:items-start">
        <div className="grid min-w-0 grid-cols-1 gap-klein">
          <Panel icon={FileText} ton="himmel" title="Seite" description="Erst wenn sie eingeschaltet ist, steht sie bei allen im Menü.">
            <div className="grid grid-cols-1 gap-4">
              <SchalterZeile
                titel="Seite zeigen"
                text={seite.an ? "Ein: „So läuft’s“ steht im Menü aller Rollen." : "Aus (Standard): Niemand außer dir sieht die Seite. Du kannst in Ruhe daran arbeiten."}
                an={seite.an}
                disabled={!bereit}
                onChange={(an) => {
                  setze({ an })
                  toast.success(an ? "Seite eingeblendet" : "Seite ausgeblendet", { description: an ? "Sie steht jetzt im Menü." : "Sie ist aus dem Menü verschwunden." })
                }}
              />
              <Feld label="Titel">{(id) => <Input id={id} value={seite.titel} maxLength={60} onChange={(e) => setze({ titel: e.target.value })} />}</Feld>
              <Feld label="Einleitung" hinweis="Ein oder zwei Sätze unter dem Titel.">
                {(id) => <Textarea id={id} value={seite.einleitung} maxLength={300} onChange={(e) => setze({ einleitung: e.target.value })} />}
              </Feld>
              <div className="grid grid-cols-1 gap-2">
                <p className="text-label text-muted-foreground uppercase">Wie willst du die Seite bearbeiten?</p>
                <Segmente
                  label="Bearbeitungs-Art"
                  aktiv={seite.modus}
                  onChange={(modus) => setze({ modus })}
                  werte={[
                    { key: "standard", label: "Standard" },
                    { key: "erweitert", label: "Erweitert" },
                  ]}
                />
                <p className="text-small text-muted-foreground">
                  {seite.modus === "standard"
                    ? "Standard: ein Text mit einfacher Formatierung. Schnell und sicher."
                    : "Erweitert: Bausteine zum Verschieben, mit Hintergründen, Knöpfen, Zahlen, Bildern und Bewegung. Der Standard-Text bleibt daneben erhalten."}
                </p>
              </div>
            </div>
          </Panel>

          {seite.modus === "standard" ? (
            <TextEditor text={seite.text} onChange={(text) => setze({ text })} onUmwandeln={() => setFrage("umwandeln")} />
          ) : (
            <>
              <Panel title="Ganze Seite" description="Gilt für die Seite als Ganzes.">
                <div className="grid grid-cols-1 gap-4">
                  <div className="grid grid-cols-1 gap-2">
                    <p className="text-label text-muted-foreground uppercase">Hintergrund der Seite</p>
                    <Segmente
                      label="Hintergrund der Seite"
                      aktiv={seite.flaeche}
                      onChange={(flaeche) => setze({ flaeche })}
                      werte={[
                        { key: "kein", label: "Ohne" },
                        { key: "punkte", label: "Punkte" },
                        { key: "verlauf", label: "Verlauf" },
                        { key: "wellen", label: "Ringe" },
                      ]}
                    />
                  </div>
                  <SchalterZeile titel="Lese-Balken" text="Ein schmaler bunter Balken ganz oben zeigt, wie weit man schon gelesen hat." an={seite.fortschritt} onChange={(fortschritt) => setze({ fortschritt })} />
                </div>
              </Panel>
              <BausteinListe bloecke={seite.bloecke} onChange={(bloecke) => setze({ bloecke })} />
            </>
          )}
        </div>

        {/* Vorschau: klebt beim Scrollen oben, damit man beim Bearbeiten sieht, was sich ändert */}
        <section aria-label="Vorschau" className="grid min-w-0 grid-cols-1 gap-3 xl:sticky xl:top-24">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-h3">Vorschau</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setAbspielen((n) => n + 1)}>
                <Play />
                Bewegung abspielen
              </Button>
              <div role="group" aria-label="Vorschau-Größe" className="flex gap-1 rounded-[10px] bg-vertieft p-1">
                {(
                  [
                    ["handy", Smartphone, "Handy"],
                    ["computer", Monitor, "Computer"],
                  ] as const
                ).map(([key, Icon, name]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={geraet === key}
                    aria-label={name}
                    data-tipp={name}
                    onClick={() => setGeraet(key)}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-[8px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      geraet === key ? "bg-card text-foreground shadow-klein" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-card bg-papier p-3 ring-1 ring-linie md:p-5">
            <motion.div layout transition={{ type: "spring", stiffness: 260, damping: 28 }} className={cn("mx-auto grid grid-cols-1 gap-5", geraet === "handy" ? "max-w-[380px]" : "max-w-none")}>
              <div className="grid grid-cols-1 gap-1.5">
                <ChsBand />
                <p className="font-heading text-h1">{seite.titel || "Titel"}</p>
                {seite.einleitung ? <p className="text-muted-foreground">{seite.einleitung}</p> : null}
              </div>
              <SeitenAnsicht key={abspielen} seite={seite} vorschau />
            </motion.div>
          </div>
          {!seite.an ? (
            <Hinweis art="info" titel="Die Seite ist noch ausgeblendet">
              <p>Nur du siehst sie hier. Mit „Seite zeigen“ steht sie bei allen im Menü.</p>
            </Hinweis>
          ) : null}
        </section>
      </div>

      <Rueckfrage
        open={frage === "standard"}
        onOpenChange={(offen) => !offen && setFrage(null)}
        icon={RotateCcw}
        titel="Standard-Text wiederherstellen?"
        text="Titel, Einleitung, Text und alle Bausteine werden durch die mitgelieferten Regeln ersetzt. Ob die Seite im Menü steht, bleibt wie es ist. Das lässt sich nicht rückgängig machen."
        bestaetigen="Wiederherstellen"
        gefaehrlich
        onBestaetigen={() => {
          setze({ ...regelnSeiteStandard, an: seite.an, modus: seite.modus })
          toast.success("Standard-Text wiederhergestellt")
        }}
      />
      <Rueckfrage
        open={frage === "umwandeln"}
        onOpenChange={(offen) => !offen && setFrage(null)}
        icon={Blocks}
        ton="pfirsich"
        titel="Text in Bausteine umwandeln?"
        text="Aus deinem Text entstehen Bausteine, die du danach einzeln gestalten kannst. Die bisherigen Bausteine im erweiterten Modus werden dabei ersetzt. Dein Text bleibt erhalten."
        bestaetigen="Umwandeln"
        onBestaetigen={() => {
          setze({ modus: "erweitert", bloecke: leseText(seite.text).map((b) => ({ ...b, id: neueId() })) })
          toast.success("In Bausteine umgewandelt", { description: "Du bist jetzt im erweiterten Modus." })
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Standard: Text mit Formatier-Knöpfen
// ---------------------------------------------------------------------------

type FormatKnopf = { icon: LucideIcon; name: string } & ({ art: "rahme"; vor: string; nach: string; platz: string } | { art: "zeilen"; vor: string; nummern?: boolean } | { art: "einfuegen"; stueck: string })

const formatKnoepfe: FormatKnopf[] = [
  { icon: Bold, name: "Fett", art: "rahme", vor: "**", nach: "**", platz: "fett" },
  { icon: Italic, name: "Kursiv", art: "rahme", vor: "*", nach: "*", platz: "kursiv" },
  { icon: Underline, name: "Unterstrichen", art: "rahme", vor: "__", nach: "__", platz: "unterstrichen" },
  { icon: Heading, name: "Überschrift", art: "zeilen", vor: "# " },
  { icon: Heading2, name: "Kleine Überschrift", art: "zeilen", vor: "## " },
  { icon: List, name: "Liste", art: "zeilen", vor: "- " },
  { icon: ListOrdered, name: "Nummerierte Liste", art: "zeilen", vor: "", nummern: true },
  { icon: Info, name: "Hinweis-Kasten", art: "zeilen", vor: "> " },
  { icon: Link2, name: "Link", art: "rahme", vor: "[", nach: "](/tutoren)", platz: "Text des Links" },
  { icon: Minus, name: "Trennlinie", art: "einfuegen", stueck: "\n\n---\n\n" },
]

/** Wie weit unter dem oberen Rand des Textfelds steht diese Stelle im Text (px)? Gemessen an einem unsichtbaren Abbild mit denselben Maßen. */
function stelleOben(feld: HTMLTextAreaElement, stelle: number) {
  const bild = document.createElement("div")
  const stil = getComputedStyle(feld)
  const gleich = ["boxSizing", "width", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "tabSize"] as const
  for (const p of gleich) bild.style[p] = stil[p]
  Object.assign(bild.style, { position: "absolute", top: "0", left: "-9999px", visibility: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word" })
  bild.textContent = feld.value.slice(0, stelle)
  const marke = document.createElement("span")
  marke.textContent = "\u200b"
  bild.append(marke)
  document.body.append(bild)
  const oben = marke.offsetTop
  bild.remove()
  return oben
}

function TextEditor({ text, onChange, onUmwandeln }: { text: string; onChange: (text: string) => void; onUmwandeln: () => void }) {
  const feld = useRef<HTMLTextAreaElement>(null)

  /** Auswahl neu setzen, nachdem React den neuen Text eingesetzt hat */
  const markiere = (von: number, bis: number) =>
    requestAnimationFrame(() => {
      const f = feld.current
      if (!f) return
      // Ohne Sprung: Der Browser würde die Seite sonst hart zur Schreibmarke setzen (das Feld ist oft höher als das Fenster).
      // Ist die Stelle nicht im Bild (unter der klebenden Leiste oder unter dem Rand), gleitet die Seite hin.
      f.focus({ preventScroll: true })
      f.setSelectionRange(von, bis)
      const y = f.getBoundingClientRect().top + stelleOben(f, bis)
      if (y < 150 || y > window.innerHeight - 90) gleiteZu(window.scrollY + y - window.innerHeight / 2)
    })

  /** Markierten Text einrahmen, z. B. mit ** für fett. Ohne Markierung kommt ein Platzhalter. */
  function rahme(vor: string, nach: string, platzhalter: string) {
    const el = feld.current
    if (!el) return
    const [a, b] = [el.selectionStart, el.selectionEnd]
    const mitte = text.slice(a, b) || platzhalter
    onChange(text.slice(0, a) + vor + mitte + nach + text.slice(b))
    markiere(a + vor.length, a + vor.length + mitte.length)
  }

  /** Vor jede markierte Zeile ein Zeichen setzen, z. B. „- “ für eine Liste. `nummern`: 1., 2., 3. … */
  function zeilen(vor: string, nummern = false) {
    const el = feld.current
    if (!el) return
    const a = text.lastIndexOf("\n", el.selectionStart - 1) + 1
    const endeRoh = text.indexOf("\n", el.selectionEnd)
    const b = endeRoh === -1 ? text.length : endeRoh
    const neu = text
      .slice(a, b)
      .split("\n")
      .map((z, i) => (nummern ? `${i + 1}. ` : vor) + z.replace(/^(#{1,2}\s+|[-•]\s+|\d+[.)]\s+|>\s*)/, ""))
      .join("\n")
    onChange(text.slice(0, a) + neu + text.slice(b))
    markiere(a, a + neu.length)
  }

  function einfuegen(stueck: string) {
    const el = feld.current
    const a = el ? el.selectionEnd : text.length
    onChange(text.slice(0, a) + stueck + text.slice(a))
    markiere(a + stueck.length, a + stueck.length)
  }

  function tun(k: FormatKnopf) {
    if (k.art === "rahme") rahme(k.vor, k.nach, k.platz)
    else if (k.art === "zeilen") zeilen(k.vor, k.nummern)
    else einfuegen(k.stueck)
  }

  // Welcher Knopf der Leiste mit Tab erreichbar ist (der zuletzt benutzte)
  const [leisteFokus, setLeisteFokus] = useState(0)
  function leistePfeile(e: React.KeyboardEvent<HTMLDivElement>) {
    const knoepfe = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button"))
    const jetzt = knoepfe.indexOf(document.activeElement as HTMLButtonElement)
    if (jetzt === -1) return
    const ziel =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (jetzt + 1) % knoepfe.length
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (jetzt - 1 + knoepfe.length) % knoepfe.length
      : e.key === "Home" ? 0
      : e.key === "End" ? knoepfe.length - 1
      : null
    if (ziel === null) return
    e.preventDefault()
    knoepfe[ziel].focus()
  }

  return (
    <Panel icon={Type} ton="lila" title="Text" description="Schreib einfach los. Die Knöpfe formatieren, was du markiert hast.">
      <div className="grid grid-cols-1 gap-3">
        {/* Klebt unter der Kopfzeile: Das Textfeld wächst mit dem Text, sonst wären die Knöpfe beim Schreiben unten weg */}
        {/* Tastatur: Die Leiste ist ein einziger Tab-Schritt, darin wandert man mit den Pfeiltasten (Pos1 und Ende springen an die Ränder) */}
        <div
          role="toolbar"
          aria-label="Formatierung"
          onKeyDown={leistePfeile}
          // Meldungen erscheinen unter der Leiste, nicht über ihren Knöpfen (shell/prototyp-band.tsx)
          data-meldung-darunter=""
          className="sticky top-[4.5rem] z-10 flex flex-wrap gap-1 rounded-[12px] bg-vertieft p-1 shadow-[0_6px_14px_-8px_rgb(34_48_63/0.35)] md:top-[5rem]"
        >
          {formatKnoepfe.map((k, i) => (
            <motion.button
              key={k.name}
              type="button"
              whileTap={{ scale: 0.9 }}
              aria-label={k.name}
              data-tipp={k.name}
              tabIndex={i === leisteFokus ? 0 : -1}
              onFocus={() => setLeisteFokus(i)}
              onClick={() => tun(k)}
              className="flex size-10 items-center justify-center rounded-[9px] text-muted-foreground transition-colors outline-none hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <k.icon className="size-4.5" aria-hidden="true" />
            </motion.button>
          ))}
        </div>
        <Textarea ref={feld} aria-label="Text der Seite" value={text} onChange={(e) => onChange(e.target.value)} maxLength={12000} className="min-h-80 font-mono text-small leading-relaxed" spellCheck />
        <details className="group rounded-tile bg-vertieft/70 px-4 py-2 text-small">
          <summary className="-mx-2 flex min-h-9 cursor-pointer list-none items-center justify-between rounded-[8px] px-2 font-bold outline-none transition-colors hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            So schreibst du die Zeichen selbst
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="grid grid-cols-1 gap-1 pb-2 font-mono text-[0.8125rem] text-muted-foreground sm:grid-cols-2">
            <li># Überschrift</li>
            <li>## Kleine Überschrift</li>
            <li>- Punkt einer Liste</li>
            <li>1. Nummerierter Punkt</li>
            <li>&gt; Hinweis-Kasten</li>
            <li>--- Trennlinie</li>
            <li>**fett** und *kursiv*</li>
            <li>__unterstrichen__</li>
            <li className="sm:col-span-2">[Text](/tutoren) oder [Text](https://…) für einen Link</li>
          </ul>
        </details>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-tile bg-lila/50 p-4">
          <p className="min-w-48 flex-1 text-small">
            <b>Mehr gestalten?</b> Im erweiterten Modus bekommt jeder Abschnitt eigene Farben, Knöpfe, Zahlen-Kacheln und Bewegung.
          </p>
          <Button variant="outline" onClick={onUmwandeln}>
            <Wand2 />
            In Bausteine umwandeln
          </Button>
        </div>
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Erweitert: Bausteine
// ---------------------------------------------------------------------------

function BausteinListe({ bloecke, onChange }: { bloecke: SeitenBlock[]; onChange: (neu: SeitenBlock[]) => void }) {
  const [offen, setOffen] = useState<string | null>(null)
  const [waehlen, setWaehlen] = useState(false)
  const bereich = useRef<HTMLDivElement>(null)
  const hinzufuegen = useRef<HTMLButtonElement>(null)

  /** Nach dem Löschen bleibt die Tastatur in der Liste: beim Baustein, der jetzt an dieser Stelle steht */
  const fokusAuf = (platz: number) =>
    requestAnimationFrame(() => {
      const karten = bereich.current?.querySelectorAll<HTMLElement>("li[data-baustein] button[aria-expanded]") ?? []
      ;(karten[Math.min(platz, karten.length - 1)] ?? hinzufuegen.current)?.focus()
    })

  const loesche = (b: SeitenBlock, platz: number) => {
    onChange(bloecke.filter((x) => x.id !== b.id))
    if (offen === b.id) setOffen(null)
    fokusAuf(platz)
    // Ein Klick daneben passiert leicht: Die Meldung holt den Baustein mit allem Inhalt zurück
    toast("Baustein gelöscht", {
      description: `${blockNamen[b.art].name}: ${kurz(b).slice(0, 60) || "ohne Text"}`,
      // Länger als sonst: Wer sich verklickt hat, braucht einen Moment, um „Rückgängig“ zu finden
      duration: 8000,
      action: { label: "Rückgängig", onClick: () => regelnBausteinZurueck(b, platz) },
    })
  }

  const ersetze = (neu: SeitenBlock) => onChange(bloecke.map((b) => (b.id === neu.id ? neu : b)))
  const schiebe = (i: number, um: number) => {
    const ziel = i + um
    if (ziel < 0 || ziel >= bloecke.length) return
    const neu = [...bloecke]
    ;[neu[i], neu[ziel]] = [neu[ziel], neu[i]]
    onChange(neu)
  }
  const dazu = (art: BlockArt) => {
    const b = neuerBlock(art)
    onChange([...bloecke, b])
    setOffen(b.id)
    setWaehlen(false)
  }

  return (
    <Panel icon={Blocks} ton="pfirsich" title="Bausteine" description="Zieh einen Baustein am Griff an seinen Platz oder nimm die Pfeile. Antippen klappt ihn auf.">
      <div ref={bereich} className="grid grid-cols-1 gap-3">
        {bloecke.length === 0 ? <p className="rounded-tile bg-vertieft/70 p-4 text-small text-muted-foreground">Noch kein Baustein. Füg unten den ersten hinzu.</p> : null}
        {/* @container: Ist die Liste schmal (Handy), stehen Pfeile, Verdoppeln und Löschen erst im aufgeklappten Baustein. So hat sein Text Platz. */}
        <Reorder.Group axis="y" values={bloecke} onReorder={onChange} className="@container grid grid-cols-1 gap-2">
          {bloecke.map((b, i) => (
            <BausteinKarte
              key={b.id}
              b={b}
              offen={offen === b.id}
              erster={i === 0}
              letzter={i === bloecke.length - 1}
              onOffen={() => setOffen(offen === b.id ? null : b.id)}
              onChange={ersetze}
              onHoch={() => schiebe(i, -1)}
              onRunter={() => schiebe(i, 1)}
              onKopie={() => {
                const kopie = { ...b, id: neueId() }
                onChange([...bloecke.slice(0, i + 1), kopie, ...bloecke.slice(i + 1)])
                setOffen(kopie.id)
              }}
              onWeg={() => loesche(b, i)}
            />
          ))}
        </Reorder.Group>

        <Button ref={hinzufuegen} variant="outline" size="lg" onClick={() => setWaehlen((w) => !w)} aria-expanded={waehlen}>
          {waehlen ? <X /> : <Plus />}
          {waehlen ? "Schließen" : "Baustein hinzufügen"}
        </Button>
        <AnimatePresence initial={false}>
          {waehlen ? (
            <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid grid-cols-1 gap-2 overflow-hidden sm:grid-cols-2">
              {(Object.keys(blockNamen) as BlockArt[]).map((art, i) => {
                const Icon = blockSymbol[art]
                return (
                  <motion.li key={art} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <button
                      type="button"
                      onClick={() => dazu(art)}
                      className="flex w-full items-center gap-3 rounded-tile bg-vertieft/70 p-3 text-left ring-1 ring-linie/70 transition-[translate,background-color] outline-none hover:bg-marke-hell motion-safe:hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-card text-marke-tief shadow-klein">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="grid grid-cols-1 leading-tight">
                        <span className="font-bold">{blockNamen[art].name}</span>
                        <span className="text-xs text-muted-foreground">{blockNamen[art].text}</span>
                      </span>
                    </button>
                  </motion.li>
                )
              })}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </div>
    </Panel>
  )
}

function BausteinKarte({
  b,
  offen,
  erster,
  letzter,
  onOffen,
  onChange,
  onHoch,
  onRunter,
  onKopie,
  onWeg,
}: {
  b: SeitenBlock
  offen: boolean
  erster: boolean
  letzter: boolean
  onOffen: () => void
  onChange: (neu: SeitenBlock) => void
  onHoch: () => void
  onRunter: () => void
  onKopie: () => void
  onWeg: () => void
}) {
  const griff = useDragControls()
  const Icon = blockSymbol[b.art]
  const [reiter, setReiter] = useState<"inhalt" | "aussehen" | "bewegung">("inhalt")
  const knopf = "flex size-9 shrink-0 items-center justify-center rounded-[9px] text-muted-foreground transition-colors outline-none hover:bg-vertieft hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-35"
  const breit = "@max-md:hidden"
  const stil = (teil: Partial<BlockStil>) => onChange({ ...b, stil: { ...b.stil, ...teil } })
  // Für Vorlese-Programme: Jeder Knopf sagt, welchen Baustein er meint (sonst gäbe es fünfzehnmal „Löschen“)
  const text = kurz(b)
  const name = `${blockNamen[b.art].name}${text ? ` „${text.length > 40 ? `${text.slice(0, 40)}…` : text}“` : ""}`

  return (
    <Reorder.Item
      value={b}
      data-baustein=""
      dragListener={false}
      dragControls={griff}
      whileDrag={{ scale: 1.02, boxShadow: "0 18px 40px rgb(34 48 63 / 0.22)" }}
      className={cn("relative rounded-tile bg-card ring-1 ring-linie", offen && "ring-2 ring-marke/50")}
    >
      <div className="flex items-center gap-1 p-1.5">
        {/* Mit der Maus ziehen, mit der Tastatur: Pfeil hoch und runter */}
        <button
          type="button"
          aria-label={`${name} verschieben (Pfeil hoch oder runter)`}
          data-tipp="Zum Verschieben ziehen"
          data-ohne-druck=""
          onPointerDown={(e) => griff.start(e)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" && !erster) {
              e.preventDefault()
              onHoch()
            } else if (e.key === "ArrowDown" && !letzter) {
              e.preventDefault()
              onRunter()
            }
          }}
          className={cn(knopf, "cursor-grab touch-none active:cursor-grabbing")}
        >
          <GripVertical className="size-4.5" aria-hidden="true" />
        </button>
        <button type="button" onClick={onOffen} aria-expanded={offen} data-tipp={offen ? "Zuklappen" : "Bearbeiten"} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[9px] px-1.5 py-1 text-left outline-none transition-colors hover:bg-vertieft/60 focus-visible:ring-3 focus-visible:ring-ring/50">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-marke-hell text-marke-tief">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="grid min-w-0 grid-cols-1 leading-tight">
            <span className="text-small font-bold">{blockNamen[b.art].name}</span>
            <span className="line-clamp-2 text-xs break-words text-muted-foreground">{text}</span>
          </span>
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-500 ease-feder", offen && "rotate-180")} aria-hidden="true" />
        </button>
        <button type="button" aria-label={`${name} nach oben`} data-tipp="Nach oben" disabled={erster} onClick={onHoch} className={cn(knopf, breit)}>
          <ArrowUp className="size-4" aria-hidden="true" />
        </button>
        <button type="button" aria-label={`${name} nach unten`} data-tipp="Nach unten" disabled={letzter} onClick={onRunter} className={cn(knopf, breit)}>
          <ArrowDown className="size-4" aria-hidden="true" />
        </button>
        <button type="button" aria-label={`${name} verdoppeln`} data-tipp="Verdoppeln" onClick={onKopie} className={cn(knopf, breit)}>
          <Copy className="size-4" aria-hidden="true" />
        </button>
        <button type="button" aria-label={`${name} löschen`} data-tipp="Löschen" onClick={onWeg} className={cn(knopf, breit, "hover:bg-destructive/10 hover:text-schlecht-text")}>
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <AnimatePresence initial={false}>
        {offen ? (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="grid grid-cols-1 gap-4 border-t border-linie p-4">
              <div className="grid grid-cols-2 gap-2 @md:hidden">
                <Button variant="outline" disabled={erster} onClick={onHoch}>
                  <ArrowUp />
                  Nach oben
                </Button>
                <Button variant="outline" disabled={letzter} onClick={onRunter}>
                  <ArrowDown />
                  Nach unten
                </Button>
                <Button variant="outline" onClick={onKopie}>
                  <Copy />
                  Verdoppeln
                </Button>
                <Button variant="destructive" onClick={onWeg}>
                  <Trash2 />
                  Löschen
                </Button>
              </div>
              <Segmente
                label="Was willst du einstellen?"
                aktiv={reiter}
                onChange={setReiter}
                werte={[
                  { key: "inhalt", label: "Inhalt" },
                  { key: "aussehen", label: "Aussehen" },
                  { key: "bewegung", label: "Bewegung" },
                ]}
              />
              {reiter === "inhalt" ? <InhaltFelder b={b} onChange={onChange} /> : reiter === "aussehen" ? <AussehenFelder stil={b.stil} onChange={stil} /> : <BewegungFelder stil={b.stil} onChange={stil} />}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Reorder.Item>
  )
}

// ---------------------------------------------------------------------------
// Felder: Inhalt je Baustein
// ---------------------------------------------------------------------------

function Auswahl<T extends string>({ label, wert, werte, onChange }: { label: string; wert: T; werte: Record<T, string>; onChange: (w: T) => void }) {
  return (
    <Feld label={label}>
      {(id) => (
        <Select value={wert} onValueChange={(w) => onChange(w as T)}>
          <SelectTrigger id={id} className="h-11! w-full">
            <SelectValue>{werte[wert]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(werte) as T[]).map((k) => (
              <SelectItem key={k} value={k} className="min-h-10">
                {werte[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Feld>
  )
}

function Gruppe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <p className="text-label text-muted-foreground uppercase">{titel}</p>
      {children}
    </div>
  )
}

const formatHinweis = "**fett**, *kursiv*, __unterstrichen__ und [Link](/tutoren) gehen auch hier."

function InhaltFelder({ b, onChange }: { b: SeitenBlock; onChange: (neu: SeitenBlock) => void }) {
  const datei = useRef<HTMLInputElement>(null)
  const [laedt, setLaedt] = useState(false)
  switch (b.art) {
    case "ueberschrift":
      return (
        <div className="grid grid-cols-1 gap-3">
          <Feld label="Text">{(id) => <Input id={id} value={b.text} maxLength={120} onChange={(e) => onChange({ ...b, text: e.target.value })} />}</Feld>
          <Gruppe titel="Größe">
            <Segmente label="Größe der Überschrift" aktiv={b.stufe === 2 ? "gross" : "klein"} onChange={(g) => onChange({ ...b, stufe: g === "gross" ? 2 : 3 })} werte={[{ key: "gross", label: "Groß" }, { key: "klein", label: "Klein" }]} />
          </Gruppe>
        </div>
      )
    case "text":
      return (
        <Feld label="Text" hinweis={formatHinweis}>
          {(id) => <Textarea id={id} value={b.text} maxLength={3000} onChange={(e) => onChange({ ...b, text: e.target.value })} />}
        </Feld>
      )
    case "liste":
      return (
        <div className="grid grid-cols-1 gap-3">
          <Feld label="Punkte" hinweis={`Ein Punkt je Zeile. ${b.form === "karten" ? "Was am Anfang fett steht, wird die Überschrift der Karte. " : ""}${formatHinweis}`}>
            {(id) => <Textarea id={id} value={b.punkte.join("\n")} maxLength={4000} onChange={(e) => onChange({ ...b, punkte: e.target.value.split("\n") })} />}
          </Feld>
          <Gruppe titel="Form">
            <Segmente label="Form der Liste" aktiv={b.form} onChange={(form) => onChange({ ...b, form })} werte={[{ key: "punkte", label: "Punkte" }, { key: "nummern", label: "Nummern" }, { key: "haken", label: "Häkchen" }, { key: "karten", label: "Karten" }]} />
          </Gruppe>
        </div>
      )
    case "hinweis":
      return (
        <div className="grid grid-cols-1 gap-3">
          <Auswahl label="Art" wert={b.ton} werte={{ info: "Info (blau)", achtung: "Achtung (gelb)", gut: "Gut (grün)", datenschutz: "Datenschutz (lila)" }} onChange={(ton) => onChange({ ...b, ton })} />
          <Feld label="Titel (freiwillig)">{(id) => <Input id={id} value={b.titel} maxLength={80} onChange={(e) => onChange({ ...b, titel: e.target.value })} />}</Feld>
          <Feld label="Text" hinweis={formatHinweis}>
            {(id) => <Textarea id={id} value={b.text} maxLength={1000} onChange={(e) => onChange({ ...b, text: e.target.value })} />}
          </Feld>
        </div>
      )
    case "knopf": {
      const ok = sichererLink(b.href) !== null
      return (
        <div className="grid grid-cols-1 gap-3">
          <Feld label="Aufschrift">{(id) => <Input id={id} value={b.text} maxLength={40} onChange={(e) => onChange({ ...b, text: e.target.value })} />}</Feld>
          <Feld label="Wohin führt er?" hinweis="Eine Seite der App (zum Beispiel /tutoren, /tutor-werden, /hilfe) oder eine Adresse mit https://" fehler={ok ? undefined : "Das ist keine gültige Adresse. Sie muss mit / oder https:// beginnen."}>
            {(id) => <Input id={id} value={b.href} maxLength={300} aria-invalid={!ok} onChange={(e) => onChange({ ...b, href: e.target.value })} />}
          </Feld>
          <Gruppe titel="Schnellwahl">
            <div className="flex flex-wrap gap-1.5">
              {[
                ["/tutoren", "Tutoren"],
                ["/tutor-werden", "Tutor werden"],
                ["/hilfe", "Hilfe"],
                ["/neuigkeiten", "Neuigkeiten"],
                ["/app-installieren", "App installieren"],
              ].map(([href, name]) => (
                <button key={href} type="button" onClick={() => onChange({ ...b, href })} className={cn("h-8 rounded-[8px] px-2.5 text-xs font-bold ring-1 ring-linie transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", b.href === href ? "bg-marke text-primary-foreground" : "bg-vertieft hover:bg-marke-hell")}>
                  {name}
                </button>
              ))}
            </div>
          </Gruppe>
          <Auswahl label="Aussehen des Knopfs" wert={b.form} werte={{ voll: "Hauptfarbe (3D)", akzent: "Akzent Orange (3D)", umriss: "Umriss", leise: "Nur Text" }} onChange={(form) => onChange({ ...b, form })} />
          <SchalterZeile titel="Extra groß" text="Für den wichtigsten Knopf der Seite." an={b.gross} onChange={(gross) => onChange({ ...b, gross })} />
        </div>
      )
    }
    case "zahlen": {
      const setzeKachel = (i: number, teil: Partial<ZahlKachel>) => onChange({ ...b, kacheln: b.kacheln.map((k, j) => (j === i ? { ...k, ...teil } : k)) })
      return (
        <div className="grid grid-cols-1 gap-3">
          {b.kacheln.map((k, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 rounded-[12px] bg-vertieft/70 p-3 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-end">
              <Feld label="Zahl">{(id) => <Input id={id} value={k.wert} maxLength={12} onChange={(e) => setzeKachel(i, { wert: e.target.value })} />}</Feld>
              <Feld label="Text darunter">{(id) => <Input id={id} value={k.text} maxLength={60} onChange={(e) => setzeKachel(i, { text: e.target.value })} />}</Feld>
              <Button variant="ghost" size="icon" aria-label={`Kachel ${i + 1} entfernen`} disabled={b.kacheln.length <= 1} onClick={() => onChange({ ...b, kacheln: b.kacheln.filter((_, j) => j !== i) })}>
                <Trash2 />
              </Button>
              <div className="flex flex-wrap gap-1.5 sm:col-span-3" role="group" aria-label={`Farbe der Kachel ${i + 1}`}>
                {(["lila", "himmel", "minze", "pfirsich", "butter", "rosa"] as const).map((f) => (
                  <button key={f} type="button" aria-pressed={k.farbe === f} aria-label={hintergrundNamen[f]} onClick={() => setzeKachel(i, { farbe: f })} className={cn("size-7 rounded-[8px] ring-1 ring-linie outline-none transition-shadow hover:ring-2 hover:ring-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50", farbKlasse[f], k.farbe === f && "ring-2 ring-foreground")} />
                ))}
              </div>
            </div>
          ))}
          {b.kacheln.length < 4 ? (
            <Button variant="outline" onClick={() => onChange({ ...b, kacheln: [...b.kacheln, { wert: "5", text: "Neue Zahl", farbe: "pfirsich" }] })}>
              <Plus />
              Kachel hinzufügen
            </Button>
          ) : null}
          <Gruppe titel="Form">
            <Segmente label="Form der Kacheln" aktiv={b.form} onChange={(form) => onChange({ ...b, form })} werte={[{ key: "kachel", label: "Weiße Kachel" }, { key: "gross", label: "Farbfläche" }]} />
          </Gruppe>
          <SchalterZeile titel="Hochzählen" text="Zahlen laufen von 0 hoch, sobald sie ins Bild kommen (zum Beispiel „100 %“ oder „12“)." an={b.hochzaehlen} onChange={(hochzaehlen) => onChange({ ...b, hochzaehlen })} />
        </div>
      )
    }
    case "bild":
      return (
        <div className="grid grid-cols-1 gap-3">
          <input
            ref={datei}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              setLaedt(true)
              try {
                onChange({ ...b, daten: await bildVerkleinern(f, 1400, 0.78) })
              } catch (fehler) {
                toast.error("Das Bild ließ sich nicht hinzufügen", { description: fehler instanceof UploadFehler ? fehler.message : "Versuch es bitte mit einem anderen Bild." })
              }
              setLaedt(false)
              e.target.value = ""
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={laedt} onClick={() => datei.current?.click()}>
              <ImagePlus />
              {b.daten ? "Anderes Bild wählen" : "Bild wählen"}
            </Button>
            {b.daten ? (
              <Button variant="ghost" onClick={() => onChange({ ...b, daten: "" })}>
                <Trash2 />
                Bild entfernen
              </Button>
            ) : null}
          </div>
          <Feld label="Beschreibung des Bildes" hinweis="Für alle, die das Bild nicht sehen können (Vorlese-Programme). Ein kurzer Satz.">
            {(id) => <Input id={id} value={b.alt} maxLength={160} onChange={(e) => onChange({ ...b, alt: e.target.value })} />}
          </Feld>
          <Gruppe titel="Form">
            <Segmente label="Form des Bildes" aktiv={b.form} onChange={(form) => onChange({ ...b, form })} werte={[{ key: "normal", label: "Normal" }, { key: "breit", label: "Breit" }, { key: "rund", label: "Rund" }]} />
          </Gruppe>
          <Hinweis art="datenschutz">
            <p>Nimm nur eigene Bilder oder solche, die du verwenden darfst. Sind Personen darauf, müssen sie einverstanden sein.</p>
          </Hinweis>
        </div>
      )
    case "zitat":
      return (
        <div className="grid grid-cols-1 gap-3">
          <Feld label="Satz">{(id) => <Textarea id={id} value={b.text} maxLength={300} onChange={(e) => onChange({ ...b, text: e.target.value })} />}</Feld>
          <Feld label="Von wem (freiwillig)">{(id) => <Input id={id} value={b.von} maxLength={80} onChange={(e) => onChange({ ...b, von: e.target.value })} />}</Feld>
        </div>
      )
    case "trenner":
      return (
        <Gruppe titel="Form">
          <Segmente label="Form des Trenners" aktiv={b.form} onChange={(form) => onChange({ ...b, form })} werte={[{ key: "band", label: "Farbband" }, { key: "linie", label: "Linie" }, { key: "punkte", label: "Punkte" }, { key: "welle", label: "Welle" }]} />
        </Gruppe>
      )
  }
}

// ---------------------------------------------------------------------------
// Felder: Aussehen und Bewegung
// ---------------------------------------------------------------------------

const farbKlasse: Record<string, string> = {
  kein: "bg-transparent",
  karte: "bg-card",
  marke: "bg-marke",
  akzent: "bg-cta",
  dunkel: "bg-[#22303F]",
  minze: "bg-minze",
  pfirsich: "bg-pfirsich",
  lila: "bg-lila",
  himmel: "bg-himmel",
  butter: "bg-butter",
  rosa: "bg-rosa",
  verlauf: "bg-[linear-gradient(135deg,#007987,var(--chs-blau))]",
  eigen: "bg-[conic-gradient(from_0deg,#E74131,#F59D15,#008C9D,#32435D,#E74131)]",
}

function AussehenFelder({ stil, onChange }: { stil: BlockStil; onChange: (teil: Partial<BlockStil>) => void }) {
  const hg = stil.hintergrund ?? "kein"
  return (
    <div className="grid grid-cols-1 gap-4">
      <Gruppe titel="Hintergrund">
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7" role="group" aria-label="Hintergrund">
          {(Object.keys(hintergrundNamen) as BlockHintergrund[]).map((h) => (
            <motion.button
              key={h}
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-pressed={hg === h}
              onClick={() => onChange({ hintergrund: h, ...(h === "eigen" && !stil.farbe ? { farbe: "#008C9D" } : {}) })}
              className="grid grid-cols-1 justify-items-center gap-1 rounded-[10px] p-1 outline-none transition-colors hover:bg-vertieft/70 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className={cn("block h-9 w-full rounded-[8px] ring-1 ring-linie", farbKlasse[h], h === "kein" && "bg-[repeating-linear-gradient(45deg,var(--ds-linie)_0_4px,transparent_4px_8px)]", hg === h && "ring-2 ring-foreground")} />
              <span className={cn("text-[0.6875rem] leading-tight", hg === h ? "font-bold" : "text-muted-foreground")}>{hintergrundNamen[h]}</span>
            </motion.button>
          ))}
        </div>
        {hg === "eigen" ? (
          <label className="flex w-fit items-center gap-3 rounded-[10px] bg-vertieft/70 p-2 pr-3 text-small font-bold">
            <input type="color" value={stil.farbe ?? "#008C9D"} onChange={(e) => onChange({ farbe: e.target.value })} className="size-9 cursor-pointer rounded-[8px] border-0 bg-transparent p-0" />
            Eigene Farbe wählen
            <span className="font-mono text-xs font-normal text-muted-foreground uppercase">{stil.farbe ?? "#008C9D"}</span>
          </label>
        ) : null}
        {hg === "eigen" ? <p className="text-xs text-muted-foreground">Die Schrift wird von selbst hell oder dunkel, damit sie lesbar bleibt.</p> : null}
      </Gruppe>
      <Gruppe titel="Ausrichtung">
        <Segmente label="Ausrichtung" aktiv={stil.ausrichtung ?? "links"} onChange={(ausrichtung) => onChange({ ausrichtung })} werte={[{ key: "links", label: "Links" }, { key: "mitte", label: "Mitte" }, { key: "rechts", label: "Rechts" }]} />
      </Gruppe>
      <Gruppe titel="Breite">
        <Segmente label="Breite" aktiv={stil.breite ?? "normal"} onChange={(breite) => onChange({ breite })} werte={[{ key: "schmal", label: "Schmal" }, { key: "normal", label: "Normal" }, { key: "voll", label: "Ganze Breite" }]} />
      </Gruppe>
      <Gruppe titel="Abstand nach oben und unten">
        <Segmente label="Abstand" aktiv={stil.abstand ?? "normal"} onChange={(abstand) => onChange({ abstand })} werte={[{ key: "eng", label: "Eng" }, { key: "normal", label: "Normal" }, { key: "weit", label: "Weit" }]} />
      </Gruppe>
      <SchalterZeile titel="Schwebender Schatten" text="Hebt den Baustein von der Seite ab. Wirkt am besten mit einem Hintergrund." an={!!stil.schatten} onChange={(schatten) => onChange({ schatten })} />
    </div>
  )
}

function BewegungFelder({ stil, onChange }: { stil: BlockStil; onChange: (teil: Partial<BlockStil>) => void }) {
  const animation = stil.animation ?? "keine"
  return (
    <div className="grid grid-cols-1 gap-4">
      <Gruppe titel="Erscheinen, wenn der Baustein ins Bild kommt">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="group" aria-label="Erscheinen">
          {(Object.keys(animationNamen) as BlockAnimation[]).map((a) => (
            <motion.button
              key={a}
              type="button"
              whileTap={{ scale: 0.94 }}
              aria-pressed={animation === a}
              onClick={() => onChange({ animation: a })}
              className={cn("flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-2 text-small font-bold ring-1 ring-linie transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", animation === a ? "bg-marke text-primary-foreground" : "bg-vertieft/70 hover:bg-marke-hell")}
            >
              {a !== "keine" && animation === a ? <Sparkles className="size-3.5" aria-hidden="true" /> : null}
              {animationNamen[a]}
            </motion.button>
          ))}
        </div>
      </Gruppe>
      {animation !== "keine" ? (
        <>
          <Feld label={`Verzögerung: ${((stil.verzoegerung ?? 0) / 10).toLocaleString("de-AT", { minimumFractionDigits: 1 })} Sekunden`} hinweis="Lässt Bausteine nacheinander erscheinen.">
            {(id) => (
              <Regler
                id={id}
                wert={stil.verzoegerung ?? 0}
                min={0}
                max={10}
                textWert={`${((stil.verzoegerung ?? 0) / 10).toLocaleString("de-AT", { minimumFractionDigits: 1 })} Sekunden`}
                onChange={(verzoegerung) => onChange({ verzoegerung })}
              />
            )}
          </Feld>
          <SchalterZeile titel="Jedes Mal abspielen" text="Aus: nur beim ersten Hineinscrollen. Ein: jedes Mal, wenn der Baustein wieder ins Bild kommt." an={!!stil.jedesMal} onChange={(jedesMal) => onChange({ jedesMal })} />
        </>
      ) : null}
      <Gruppe titel="Beim Scrollen mitwandern (Tiefe)">
        <Segmente label="Mitwandern" aktiv={stil.mitwandern ?? "nein"} onChange={(mitwandern) => onChange({ mitwandern })} werte={[{ key: "nein", label: "Nein" }, { key: "leicht", label: "Leicht" }, { key: "stark", label: "Stark" }]} />
        <p className="text-xs text-muted-foreground">Der Baustein bewegt sich etwas langsamer als die Seite. Das sieht man nur auf der echten Seite, nicht in der Vorschau.</p>
      </Gruppe>
      <Auswahl<BlockMaus> label="Wenn die Maus darüber ist" wert={stil.maus ?? "nichts"} werte={mausNamen} onChange={(maus) => onChange({ maus })} />
      <p className="text-xs text-muted-foreground">Wer am Gerät „weniger Bewegung“ eingestellt hat, sieht nur sanftes Einblenden.</p>
    </div>
  )
}
