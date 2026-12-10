"use client"

// Design exportieren (als Datei oder in die Zwischenablage) und importieren (Datei oder eingefügter Text).
// Eingelesen wird nur in den Entwurf: Die Vorschau zeigt das Ergebnis, gespeichert wird erst mit „Übernehmen“.
// Die Meldung „Design eingelesen“ gilt nur, solange genau dieses Design im Entwurf steht (nach „Verwerfen“,
// „Übernehmen“ oder weiteren Änderungen verschwindet sie).

import { useId, useRef, useState } from "react"
import { ClipboardPaste, FileDown, FileUp } from "lucide-react"
import { toast } from "sonner"

import { Hinweis, KopierSymbol, useKurzeMarke } from "@/components/bausteine"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { designAlsText, designLesen, gleichesAussehen, type Aussehen, type AussehenBasis } from "@/lib/design-vorlagen"

type Meldung = { art: "ok"; hinweise: string[]; aussehen: Aussehen } | { art: "fehler"; fehler: string[] } | null

/** So viele Fehler stehen in der Liste; was darüber hinausgeht, wird gezählt („und 2 weitere“) */
const FEHLER_ZEIGEN = 6

export function DesignTeilen({ a, basis, geaendert, heute, vorlageName, onEinlesen }: { a: Aussehen; basis: AussehenBasis; geaendert: boolean; heute: string; vorlageName?: string; onEinlesen: (neu: Aussehen) => void }) {
  const textId = useId()
  const datei = useRef<HTMLInputElement>(null)
  const [text, setText] = useState("")
  const [meldung, setMeldung] = useState<Meldung>(null)
  const [kopie, setKopie] = useState<string | null>(null)
  const [kopiert, setKopiert] = useKurzeMarke<true>()

  const dateiName = `erscheinungsbild-${vorlageName ? `${vorlageName.toLowerCase().replace(/ä/g, "ae").replace(/ü/g, "ue").replace(/ö/g, "oe").replace(/[^a-z0-9]+/g, "-")}-` : ""}${heute}.json`

  function speichern() {
    const blob = new Blob([designAlsText(a, basis)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = dateiName
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast.success("Design als Datei gespeichert", { description: dateiName })
  }

  async function kopieren() {
    const inhalt = designAlsText(a, basis)
    try {
      await navigator.clipboard.writeText(inhalt)
      setKopie(null)
      setKopiert(true)
      toast.success("Design kopiert", { description: "Jetzt lässt es sich bei einer anderen Schule einfügen." })
    } catch {
      // Ohne Erlaubnis für die Zwischenablage: Text zum Markieren zeigen
      setKopie(inhalt)
    }
  }

  function einlesen(inhalt: string) {
    let r: ReturnType<typeof designLesen>
    try {
      r = designLesen(inhalt, basis)
    } catch {
      // designLesen wirft eigentlich nie; falls doch, bleibt alles, wie es war
      r = { ok: false, fehler: ["Die Datei ließ sich nicht lesen."] }
    }
    if (!r.ok) {
      setMeldung({ art: "fehler", fehler: r.fehler })
      return
    }
    onEinlesen(r.aussehen)
    setMeldung({ art: "ok", hinweise: r.hinweise, aussehen: r.aussehen })
    setText("")
  }
  // „Eingelesen“ nur, solange genau dieses Design als Entwurf in der Vorschau steht
  const eingelesen = meldung?.art === "ok" && geaendert && gleichesAussehen(a, meldung.aussehen, basis) ? meldung : null

  return (
    <div className="grid grid-cols-1 gap-5 @xl:grid-cols-2">
      <div className="grid grid-cols-1 content-start gap-2">
        <span className="text-label text-muted-foreground uppercase">Exportieren</span>
        <p className="text-small text-muted-foreground">Das Design, wie es gerade in der Vorschau steht.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={speichern}>
            <FileDown />
            Als Datei speichern
          </Button>
          <Button type="button" variant="outline" onClick={kopieren}>
            <KopierSymbol kopiert={!!kopiert} />
            {kopiert ? "Kopiert" : "Kopieren"}
          </Button>
        </div>
        {kopie ? (
          <div className="grid grid-cols-1 gap-1.5">
            <label htmlFor={`${textId}-kopie`} className="text-xs text-muted-foreground">
              Die Zwischenablage ist hier gesperrt. Markiere den Text und kopiere ihn selbst:
            </label>
            <Textarea id={`${textId}-kopie`} readOnly value={kopie} onFocus={(ev) => ev.currentTarget.select()} className="max-h-40 font-mono text-xs" />
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 content-start gap-2">
        <span className="text-label text-muted-foreground uppercase">Importieren</span>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => datei.current?.click()}>
            <FileUp />
            Datei öffnen …
          </Button>
          <input
            ref={datei}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (ev) => {
              const f = ev.target.files?.[0]
              ev.target.value = ""
              if (!f) return
              if (f.size > 20000) {
                setMeldung({ art: "fehler", fehler: ["Die Datei ist zu groß für ein Design (höchstens 20 KB)."] })
                return
              }
              try {
                einlesen(await f.text())
              } catch {
                setMeldung({ art: "fehler", fehler: ["Die Datei ließ sich nicht öffnen."] })
              }
            }}
          />
        </div>
        <label htmlFor={textId} className="text-xs text-muted-foreground">
          Oder den kopierten Text hier einfügen:
        </label>
        <Textarea
          id={textId}
          value={text}
          rows={3}
          maxLength={20000}
          spellCheck={false}
          placeholder={'{ "format": "nachhilfe-design", … }'}
          onChange={(ev) => {
            setText(ev.target.value)
            setMeldung(null)
          }}
          className="max-h-40 font-mono text-xs"
        />
        <Button type="button" variant="outline" disabled={!text.trim()} onClick={() => einlesen(text)} className="w-fit">
          <ClipboardPaste />
          Einlesen
        </Button>
        {eingelesen ? (
          <Hinweis titel="Design eingelesen">
            <p>Die Vorschau zeigt es jetzt. Gespeichert wird erst mit „Übernehmen“.</p>
            {eingelesen.hinweise.map((h) => (
              <p key={h}>{h}</p>
            ))}
          </Hinweis>
        ) : null}
        {meldung?.art === "fehler" ? (
          <div role="alert">
            <Hinweis art="achtung" titel="Nicht eingelesen, es bleibt alles, wie es war">
              <ul className="grid list-disc gap-0.5 pl-4">
                {meldung.fehler.slice(0, FEHLER_ZEIGEN).map((f) => (
                  <li key={f}>{f}</li>
                ))}
                {meldung.fehler.length > FEHLER_ZEIGEN ? <li>{meldung.fehler.length - FEHLER_ZEIGEN === 1 ? "und ein weiterer Fehler" : `und ${meldung.fehler.length - FEHLER_ZEIGEN} weitere Fehler`}</li> : null}
              </ul>
            </Hinweis>
          </div>
        ) : null}
      </div>
    </div>
  )
}
