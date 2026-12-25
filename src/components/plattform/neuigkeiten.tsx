"use client"

// ===== KI START: Plattform → Neuigkeiten senden (ganze Datei) =====
// Der Plattform-Admin schreibt eine Neuigkeit an alle oder an einzelne Rollen, so wie das Team „Informationen aus
// der Direktion“ in Teams: Wer sie bekommt, sieht einen Hinweis bei der Glocke oben rechts und (beim nächsten Öffnen
// der App) eine kleine Meldung. Alle Neuigkeiten stehen dauerhaft unter „Neuigkeiten“.
//
//  - Links schreiben: Titel, Text, bis zu drei Bilder (werden verkleinert), an wen, und ob sie „wichtig“ ist
//    (dann steht sie hervorgehoben auf der Startseite).
//  - Rechts die Vorschau: genau die Karte, die alle sehen.
//  - Vor dem Senden kommt eine Rückfrage mit der Zahl der Empfängerinnen und Empfänger.
//  - Darunter alles Gesendete: ansehen, bearbeiten (ohne neue Benachrichtigung) und löschen.
//
// Im Prototyp liegen die Bilder im Speicher des Browsers (klein!), deshalb höchstens drei je Neuigkeit, verkleinert
// auf 1200 Punkte. In der echten App liegen sie auf dem Server.

import { useRef, useState } from "react"
import Link from "next/link"
import { Eye, ImagePlus, LoaderCircle, Megaphone, Pencil, Send, Trash2, Users, X } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage, SchalterZeile } from "@/components/bausteine"
import { abheben } from "@/components/bewegung/jubel"
import { gleiteZu } from "@/components/bewegung/sprung"
import { PageHeader } from "@/components/dashboard/page-header"
import { Panel } from "@/components/ds"
import { NeuigkeitKarte } from "@/components/neuigkeiten/karte"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { neuigkeitAnText, neuigkeitEmpfaenger, neuigkeitGruppen } from "@/lib/abfragen"
import { neuigkeitAendern, neuigkeitLoeschen, neuigkeitSenden } from "@/lib/aktionen"
import { bildVerkleinern, UploadFehler } from "@/lib/blatt-upload"
import { relativeZeit } from "@/lib/dates"
import type { Neuigkeit, NeuigkeitGruppe } from "@/lib/modell"
import { speicherOk, useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const gruppen = Object.keys(neuigkeitGruppen) as NeuigkeitGruppe[]
const TITEL_MAX = 80
const TEXT_MAX = 3000
const BILDER_MAX = 3

type Bild = Neuigkeit["bilder"][number]

export function NeuigkeitenSenden() {
  const { ich, daten: d } = useAnsicht()
  const bereit = useBereit()
  const datei = useRef<HTMLInputElement>(null)
  const [titel, setTitel] = useState("")
  const [text, setText] = useState("")
  const [bilder, setBilder] = useState<Bild[]>([])
  const [an, setAn] = useState<NeuigkeitGruppe[]>([])
  const [wichtig, setWichtig] = useState(false)
  const [laedt, setLaedt] = useState(false)
  const [frage, setFrage] = useState<"senden" | null>(null)
  const [loeschen, setLoeschen] = useState<Neuigkeit | null>(null)
  /** Kennung der Neuigkeit, die gerade bearbeitet wird (sonst wird eine neue geschrieben) */
  const [bearbeite, setBearbeite] = useState<string | null>(null)

  const gesendet = [...d.neuigkeiten].sort((a, b) => b.am.localeCompare(a.am))
  const alt = bearbeite ? (d.neuigkeiten.find((n) => n.id === bearbeite) ?? null) : null
  const empfaenger = neuigkeitEmpfaenger(d, { an: alt ? alt.an : an }).filter((p) => p.id !== ich).length
  const fertig = titel.trim().length >= 3 && text.trim().length >= 10 && !laedt
  const vorschau: Neuigkeit = { id: "vorschau", titel: titel.trim() || "Dein Titel", text: text.trim() || "Hier steht dein Text.", bilder, von: ich, am: `${d.heute}T12:00`, an: alt ? alt.an : an, wichtig }

  function leeren() {
    setTitel("")
    setText("")
    setBilder([])
    setAn([])
    setWichtig(false)
    setBearbeite(null)
  }

  function gruppeUmschalten(g: NeuigkeitGruppe) {
    const neu = an.includes(g) ? an.filter((x) => x !== g) : [...an, g]
    // Alle vier gewählt heißt: an alle
    setAn(neu.length === gruppen.length ? [] : gruppen.filter((x) => neu.includes(x)))
  }

  async function bilderDazu(dateien: FileList | null) {
    if (!dateien?.length) return
    const frei = BILDER_MAX - bilder.length
    const auswahl = Array.from(dateien).slice(0, frei)
    if (dateien.length > frei) toast(`Höchstens ${BILDER_MAX} Bilder je Neuigkeit`, { description: frei > 0 ? `${frei === 1 ? "Das erste Bild wurde" : `Die ersten ${frei} Bilder wurden`} übernommen.` : undefined })
    if (!auswahl.length) return
    setLaedt(true)
    const neu: Bild[] = []
    for (const f of auswahl) {
      try {
        if (!f.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name)) throw new UploadFehler("Bitte nur Bilder (JPG, PNG) hinzufügen.")
        neu.push({ daten: await bildVerkleinern(f, 1200, 0.74), alt: "" })
      } catch (e) {
        toast.error(`„${f.name}“ ließ sich nicht hinzufügen`, { description: e instanceof UploadFehler ? e.message : "Versuch es bitte mit einem anderen Bild." })
      }
    }
    setBilder((b) => [...b, ...neu].slice(0, BILDER_MAX))
    setLaedt(false)
    if (datei.current) datei.current.value = ""
  }

  function absenden() {
    if (alt) {
      if (neuigkeitAendern(alt.id, ich, { titel, text, bilder, wichtig })) {
        toast.success("Änderung gespeichert", { description: "Es wurde niemand noch einmal benachrichtigt." })
        leeren()
      }
      return
    }
    const anzahl = neuigkeitSenden(ich, { titel, text, bilder, an, wichtig })
    if (anzahl === null) return
    abheben()
    toast.success(`Gesendet an ${anzahl} ${anzahl === 1 ? "Person" : "Personen"}`, { description: "Alle sehen jetzt einen Hinweis bei der Glocke." })
    // Der Speicher im Browser ist klein: Passt die Neuigkeit (mit Bildern) nicht mehr hinein, wäre sie nach dem Neuladen weg
    window.setTimeout(() => {
      if (!speicherOk()) toast.warning("Der Speicher dieses Browsers ist voll", { description: "Im Prototyp liegen Bilder im Browser. Lösch ältere Neuigkeiten mit Bildern, sonst ist diese nach dem Neuladen weg." })
    }, 300)
    leeren()
  }

  function bearbeiten(n: Neuigkeit) {
    setBearbeite(n.id)
    setTitel(n.titel)
    setText(n.text)
    setBilder(n.bilder)
    setWichtig(n.wichtig)
    gleiteZu(0)
  }

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Plattform"
        title="Neuigkeiten senden"
        description="Neuerungen und wichtige Infos an alle oder an einzelne Rollen. Wer sie bekommt, sieht einen Hinweis bei der Glocke oben rechts."
        actions={
          <Button asChild variant="outline">
            <Link href="/neuigkeiten">
              <Eye />
              So sehen es die anderen
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-gross xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:items-start">
        <Panel title={alt ? "Neuigkeit bearbeiten" : "Neue Neuigkeit"} description={alt ? `Gesendet ${relativeZeit(alt.am, d.heute)} an: ${neuigkeitAnText(alt)}. Beim Ändern wird niemand neu benachrichtigt.` : "Kurz und klar. Das Wichtigste gehört in den Titel."} contentClassName="grid grid-cols-1 gap-5">
          <Feld label="Titel" hinweis={`${titel.length} von ${TITEL_MAX} Zeichen`}>
            {(id) => <Input id={id} value={titel} maxLength={TITEL_MAX} onChange={(e) => setTitel(e.target.value)} placeholder="z. B. Neue Tutoren in Italienisch" />}
          </Feld>
          <Feld label="Text" hinweis={`${text.length} von ${TEXT_MAX} Zeichen. Eine Leerzeile macht einen neuen Absatz, Adressen (https://…) werden anklickbar.`}>
            {(id) => <Textarea id={id} value={text} maxLength={TEXT_MAX} rows={7} onChange={(e) => setText(e.target.value)} placeholder="Was ist neu, und was sollen die anderen jetzt tun?" />}
          </Feld>

          <div className="grid grid-cols-1 gap-2">
            <p className="text-label text-muted-foreground uppercase">Bilder (freiwillig, höchstens {BILDER_MAX})</p>
            {bilder.length ? (
              <ul className="grid grid-cols-1 gap-2">
                {bilder.map((b, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-tile bg-vertieft/70 p-2 ring-1 ring-linie/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.daten} alt="" className="size-16 shrink-0 rounded-[8px] bg-card object-cover" />
                    <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                      <label htmlFor={`bild-alt-${i}`} className="text-xs text-muted-foreground">
                        Was ist zu sehen? (für alle, die das Bild nicht sehen können)
                      </label>
                      <Input id={`bild-alt-${i}`} value={b.alt} maxLength={140} onChange={(e) => setBilder((alle) => alle.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} placeholder="Zum Beispiel: Plakat der Nachhilfe im Schulgang" />
                    </div>
                    <Button variant="ghost" size="icon-sm" aria-label={`Bild ${i + 1} entfernen`} onClick={() => setBilder((alle) => alle.filter((_, k) => k !== i))}>
                      <X />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            <input ref={datei} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => bilderDazu(e.target.files)} />
            <Button type="button" variant="outline" className="justify-self-start" disabled={bilder.length >= BILDER_MAX || laedt} onClick={() => datei.current?.click()}>
              {laedt ? <LoaderCircle className="animate-spin" /> : <ImagePlus />}
              {laedt ? "Bild wird verkleinert …" : bilder.length ? "Noch ein Bild" : "Bild hinzufügen"}
            </Button>
          </div>

          {alt ? null : (
            <fieldset className="grid grid-cols-1 gap-2">
              <legend className="mb-2 text-label text-muted-foreground uppercase">An wen?</legend>
              <div className="flex flex-wrap gap-2">
                <Chip an={an.length === 0} onClick={() => setAn([])}>
                  Alle
                </Chip>
                {gruppen.map((g) => (
                  <Chip key={g} an={an.includes(g)} onClick={() => gruppeUmschalten(g)}>
                    {neuigkeitGruppen[g]}
                  </Chip>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-small text-muted-foreground">
                <Users className="size-4" aria-hidden="true" />
                {bereit ? `${empfaenger} ${empfaenger === 1 ? "Person bekommt" : "Personen bekommen"} einen Hinweis bei der Glocke.` : "Wird gezählt …"}
              </p>
            </fieldset>
          )}

          <SchalterZeile titel="Als wichtig markieren" text="Steht zusätzlich hervorgehoben auf der Startseite. Bitte sparsam: Wenn alles wichtig ist, liest es niemand mehr." an={wichtig} onChange={setWichtig} />

          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" disabled={!fertig} onClick={() => (alt ? absenden() : setFrage("senden"))}>
              {alt ? <Pencil /> : <Send />}
              {alt ? "Änderung speichern" : "Senden"}
            </Button>
            {alt || titel || text || bilder.length ? (
              <Button size="lg" variant="ghost" onClick={leeren}>
                {alt ? "Abbrechen" : "Verwerfen"}
              </Button>
            ) : null}
            {!fertig && (titel || text) ? <p className="text-small text-muted-foreground">Es braucht einen Titel und ein paar Worte Text.</p> : null}
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-3 xl:sticky xl:top-24">
          <p className="text-label text-muted-foreground uppercase">Vorschau</p>
          <NeuigkeitKarte n={vorschau} neu zeitText="gerade eben" className="[&_h2]:text-h3" />
          <Hinweis art="info">
            <p>So erscheint die Neuigkeit unter „Neuigkeiten“. Bei der Glocke steht: „{wichtig ? "Wichtig" : "Neuigkeit"}: {titel.trim() || "Dein Titel"}“.</p>
          </Hinweis>
        </div>
      </div>

      <section aria-labelledby="gesendet" className="grid grid-cols-1 gap-4">
        <h2 id="gesendet" className="font-heading text-h2">
          Gesendet
        </h2>
        {!bereit ? (
          <div className="h-32" aria-hidden="true" />
        ) : gesendet.length === 0 ? (
          <Leer icon={Megaphone} titel="Noch nichts gesendet" text="Deine erste Neuigkeit erscheint hier, sobald du sie abschickst." />
        ) : (
          <ul className="grid grid-cols-1 divide-y divide-linie/70 rounded-card bg-card shadow-weich ring-1 ring-linie/70">
            {gesendet.map((n) => (
              <li key={n.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 p-4", bearbeite === n.id && "bg-butter/30")}>
                <div className="grid min-w-0 flex-1 basis-64 grid-cols-1 gap-0.5">
                  <p className="font-bold [overflow-wrap:anywhere]">
                    {n.wichtig ? <span className="mr-2 inline-flex h-5 items-center rounded-[6px] bg-cta px-1.5 align-middle text-[0.7rem] text-(--ds-auf-akzent)">Wichtig</span> : null}
                    {n.titel}
                  </p>
                  <p className="text-small text-muted-foreground">
                    {relativeZeit(n.am, d.heute)} · An: {neuigkeitAnText(n)}
                    {n.bilder.length ? ` · ${n.bilder.length} ${n.bilder.length === 1 ? "Bild" : "Bilder"}` : ""}
                    {n.geaendertAm ? " · bearbeitet" : ""}
                  </p>
                </div>
                {/* Am Handy teilen sich die drei Knöpfe eine Zeile, dafür ohne Symbole */}
                <div className="flex gap-2 max-sm:w-full max-sm:[&_svg]:hidden max-sm:[&>*]:flex-1 max-sm:[&>*]:px-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/neuigkeiten#${n.id}`}>
                      <Eye />
                      Ansehen
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => bearbeiten(n)}>
                    <Pencil />
                    Bearbeiten
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setLoeschen(n)}>
                    <Trash2 />
                    Löschen
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Rueckfrage
        open={frage === "senden"}
        onOpenChange={(o) => (o ? null : setFrage(null))}
        icon={Send}
        titel={`An ${empfaenger} ${empfaenger === 1 ? "Person" : "Personen"} senden?`}
        text={`„${titel.trim()}“ geht an: ${neuigkeitAnText({ an })}. Alle bekommen einen Hinweis bei der Glocke. Bearbeiten und löschen kannst du die Neuigkeit auch danach.`}
        bestaetigen="Jetzt senden"
        onBestaetigen={absenden}
      />
      <Rueckfrage
        open={loeschen !== null}
        onOpenChange={(o) => (o ? null : setLoeschen(null))}
        icon={Trash2}
        titel="Neuigkeit löschen?"
        text={loeschen ? `„${loeschen.titel}“ verschwindet für alle, auch der Hinweis bei der Glocke. Das lässt sich nicht rückgängig machen.` : ""}
        bestaetigen="Löschen"
        gefaehrlich
        onBestaetigen={() => {
          if (!loeschen) return
          neuigkeitLoeschen(loeschen.id, ich)
          if (bearbeite === loeschen.id) leeren()
          toast("Neuigkeit gelöscht")
        }}
      />
    </div>
  )
}

function Chip({ an, onClick, children }: { an: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={an}
      onClick={onClick}
      className={cn("h-10 rounded-[10px] px-3.5 text-small font-bold ring-2 transition-colors outline-none focus-visible:ring-ring", an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie")}
    >
      {children}
    </button>
  )
}
// ===== KI ENDE: Plattform → Neuigkeiten senden (ganze Datei) =====
