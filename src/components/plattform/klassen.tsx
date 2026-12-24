"use client"

// Plattform → Klassenlisten: Wer in welche Klasse geht (so, wie es die Schülerinnen und Schüler selbst eingetragen
// haben, solange es keine Anmeldung mit dem Schulkonto gibt). Je Klasse lässt sich der Klassenvorstand eintragen:
// Ist unter Regeln eingestellt, dass er das Tutor-Blatt unterschreibt, bekommt er es.
// Drucken: eine Klasse oder alle, jede auf einer eigenen Seite. Gedruckt wird nur die Liste, immer schwarz auf weiß
// (auch im dunklen Design), ohne Menü und Knöpfe.

import { useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Printer, School, UserRoundCog, Users } from "lucide-react"

import { Leer, radioPfeile } from "@/components/bausteine"
import { Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { StufenReihen } from "@/components/stufen-reihen"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { vollerName } from "@/lib/abfragen"
import { einstellungenSpeichern } from "@/lib/aktionen"
import { appConfig } from "@/lib/config"
import { datumZahlen } from "@/lib/dates"
import { TESTPERSONEN, type Daten, type Person } from "@/lib/modell"
import { useDaten } from "@/lib/prototype-store"
import { deutsch } from "@/lib/suche"
import { klassenvorstandVon } from "@/lib/tutor-anmeldung"
import { cn } from "@/lib/utils"

const KEINER = "keiner"

/** Schülerinnen und Schüler einer Klasse, nach Nachname (deaktivierte Konten fehlen) */
function schuelerIn(d: Daten, klasse: string): Person[] {
  return d.personen
    .filter((p) => p.klasse === klasse && p.status !== "deaktiviert" && !p.rollen.includes("lehrperson"))
    .sort((a, b) => deutsch.compare(a.nachname, b.nachname) || deutsch.compare(a.vorname, b.vorname))
}

/** Rollen, die in der Liste stehen (Schüler ist der Normalfall und steht nicht extra da) */
function rollenText(p: Person) {
  return [p.rollen.includes("tutor") && "Tutor", p.rollen.includes("sv") && "SV"].filter(Boolean).join(", ")
}

export function KlassenScreen() {
  const d = useDaten()
  const klassen = d.einstellungen.klassen
  const anzahl = useMemo(() => new Map(klassen.map((k) => [k, schuelerIn(d, k).length])), [d, klassen])
  // Zu Beginn die Klasse der Test-Schülerin (oder die erste mit Schülerinnen und Schülern)
  const start = d.personen.find((p) => p.id === TESTPERSONEN.schueler)?.klasse
  // (erst beim Zeichnen bestimmt, nicht beim ersten Aufbau: Da ist der Stand aus dem Browser noch nicht gelesen)
  const [wahl, setWahl] = useState<string | null>(null)
  const vorschlag = start && klassen.includes(start) ? start : (klassen.find((k) => (anzahl.get(k) ?? 0) > 0) ?? klassen[0] ?? "")
  const klasse = wahl && klassen.includes(wahl) ? wahl : vorschlag
  const liste = klasse ? schuelerIn(d, klasse) : []
  const lehrpersonen = d.personen.filter((p) => p.rollen.includes("lehrperson") && p.status !== "deaktiviert").sort((a, b) => deutsch.compare(a.nachname, b.nachname))
  const kv = klassenvorstandVon(d, klasse)

  // Drucken: erst die gewählten Klassen in den Druckbereich legen, dann den Dialog des Browsers öffnen
  const [druck, setDruck] = useState<string[] | null>(null)
  /** Strg+P statt des Knopfs: Der Browser druckt schon von selbst */
  const vonSelbst = useRef(false)
  // (Steht vor dem Drucken: Das Fenster des Browsers hält alles an, bis es zu ist, und meldet sich dann gleich)
  useEffect(() => {
    const vorher = () => {
      // Dann kommt die gerade gezeigte Klasse aufs Papier, nicht ein leeres Blatt
      if (druck || !klasse) return
      vonSelbst.current = true
      flushSync(() => setDruck([klasse]))
    }
    const nachher = () => {
      vonSelbst.current = false
      setDruck(null)
    }
    window.addEventListener("beforeprint", vorher)
    window.addEventListener("afterprint", nachher)
    return () => {
      window.removeEventListener("beforeprint", vorher)
      window.removeEventListener("afterprint", nachher)
    }
  }, [druck, klasse])
  useEffect(() => {
    if (druck && !vonSelbst.current) window.print()
  }, [druck])

  function setzeKv(wert: string) {
    const neu = { ...d.einstellungen.klassenvorstaende }
    if (wert === KEINER) delete neu[klasse]
    else neu[klasse] = wert
    einstellungenSpeichern({ klassenvorstaende: neu })
  }

  if (!klassen.length) return <Leer icon={School} titel="Noch keine Klassen" text="Klassen legt die Verwaltung unter Einstellungen an." />

  return (
    <>
      <div className="nicht-drucken grid grid-cols-1 gap-gross">
        <Panel title="Klassen" description="Die Zahl sagt, wie viele Schülerinnen und Schüler in der Klasse eingetragen sind." action={<Button variant="outline" onClick={() => setDruck(klassen.filter((k) => (anzahl.get(k) ?? 0) > 0))}><Printer />Alle Klassen drucken</Button>}>
          <div role="radiogroup" aria-label="Klasse wählen" onKeyDown={radioPfeile} className="@container">
            <StufenReihen klassen={klassen}>
              {(reihe) => (
                <div className="grid grid-cols-2 gap-2 @md:grid-cols-3 @3xl:grid-cols-6">
                  {reihe.map((k) => {
                    const an = k === klasse
                    const n = anzahl.get(k) ?? 0
                    return (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={an}
                        tabIndex={an ? 0 : -1}
                        onClick={() => setWahl(k)}
                        className={cn(
                          "flex h-11 items-center justify-between gap-2 rounded-ctl px-3 text-small font-bold ring-2 outline-none transition-colors focus-visible:ring-ring active:scale-[0.97]",
                          an ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-foreground ring-transparent hover:ring-linie",
                          !n && !an && "text-muted-foreground"
                        )}
                      >
                        {k}
                        <span className={cn("rounded-[6px] px-1.5 text-xs tabular-nums", an ? "bg-card" : "bg-card/70")}>{n}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </StufenReihen>
          </div>
        </Panel>

        <Panel
          title={`Klasse ${klasse}`}
          description={liste.length === 1 ? "1 Schülerin oder Schüler" : `${liste.length} Schülerinnen und Schüler`}
          action={
            <Button onClick={() => setDruck([klasse])} disabled={!liste.length}>
              <Printer />
              Drucken
            </Button>
          }
          contentClassName="grid grid-cols-1 gap-5"
        >
          <div className="grid grid-cols-1 gap-2 rounded-tile bg-vertieft/70 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-4">
            <label htmlFor="klassenvorstand" className="flex items-center gap-2 font-bold">
              <UserRoundCog className="size-5 text-marke" aria-hidden="true" />
              Klassenvorstand
            </label>
            <Select value={kv?.id ?? KEINER} onValueChange={setzeKv}>
              <SelectTrigger id="klassenvorstand" className="w-full sm:max-w-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={KEINER} className="min-h-10">
                  Noch keiner eingetragen
                </SelectItem>
                {lehrpersonen.map((l) => (
                  <SelectItem key={l.id} value={l.id} className="min-h-10">
                    {vollerName(l)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              {d.plattform.unterschrift.durch === "klassenvorstand"
                ? "Der Klassenvorstand unterschreibt die Tutor-Blätter dieser Klasse (eingestellt unter Regeln & Benachrichtigungen)."
                : "Unterschreiben soll der Klassenvorstand? Das stellst du unter Regeln & Benachrichtigungen ein. Jetzt unterschreibt die Lehrperson im Fach."}
            </p>
          </div>

          {liste.length ? (
            <ol className="grid grid-cols-1 divide-y divide-linie/70">
              {liste.map((p, i) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <span className="w-6 text-right text-small font-bold text-muted-foreground tabular-nums">{i + 1}.</span>
                  <PersonAvatar id={p.id} size="sm" />
                  <span className="min-w-0 flex-1 font-bold">
                    {p.nachname} {p.vorname}
                    {rollenText(p) ? <span className="ml-2 text-small font-normal text-muted-foreground">{rollenText(p)}</span> : null}
                  </span>
                  {p.status !== "aktiv" ? <StatusBadge status={p.status} /> : null}
                </li>
              ))}
            </ol>
          ) : (
            <Leer icon={Users} titel="Noch niemand in dieser Klasse" text="Wer bei der Begrüßung diese Klasse angibt, steht dann hier." />
          )}
        </Panel>
      </div>

      {/* Druckbereich: am Bildschirm unsichtbar, gedruckt jede Klasse auf einer eigenen Seite */}
      {druck ? (
        <div className="hidden bg-white text-[#22303f] print:block">
          {druck.map((k) => (
            <DruckListe key={k} d={d} klasse={k} />
          ))}
        </div>
      ) : null}
    </>
  )
}

function DruckListe({ d, klasse }: { d: Daten; klasse: string }) {
  const liste = schuelerIn(d, klasse)
  const kv = klassenvorstandVon(d, klasse)
  return (
    // Jede Klasse auf eine eigene Seite, nach der letzten kommt keine leere mehr
    <section className="break-after-page last:break-after-auto">
      <div className="mb-1 flex h-1.5 w-40 overflow-hidden rounded-full">
        <span className="flex-1 bg-[#008c9d]" />
        <span className="flex-1 bg-[#e74131]" />
        <span className="flex-1 bg-[#f59d15]" />
        <span className="flex-1 bg-[#32435d]" />
      </div>
      <p className="text-[9pt] font-bold tracking-wide text-[#56616e] uppercase">
        Nachhilfe {appConfig.schoolName} · Schuljahr {appConfig.schuljahr}
      </p>
      <h2 className="mt-1 text-[22pt] leading-tight font-extrabold">Klassenliste {klasse}</h2>
      <p className="mt-1 text-[10pt] text-[#56616e]">
        {kv ? `Klassenvorstand: ${vollerName(kv)} · ` : ""}
        {liste.length} {liste.length === 1 ? "Schülerin oder Schüler" : "Schülerinnen und Schüler"} · Stand {datumZahlen(d.heute)}
      </p>
      <table className="mt-5 w-full border-collapse text-[11pt]">
        <thead>
          <tr className="border-b-2 border-[#22303f] text-left">
            <th className="w-10 py-1.5 pr-2 font-bold">Nr.</th>
            <th className="py-1.5 pr-2 font-bold">Nachname</th>
            <th className="py-1.5 pr-2 font-bold">Vorname</th>
            <th className="py-1.5 font-bold">In der App</th>
          </tr>
        </thead>
        <tbody>
          {liste.map((p, i) => (
            <tr key={p.id} className="break-inside-avoid border-b border-[#dce0e5]">
              <td className="py-1.5 pr-2 tabular-nums">{i + 1}</td>
              <td className="py-1.5 pr-2 font-bold">{p.nachname}</td>
              <td className="py-1.5 pr-2">{p.vorname}</td>
              <td className="py-1.5 text-[#56616e]">{[rollenText(p), p.status === "aktiv" ? "" : p.status === "eingeladen" ? "eingeladen" : "pausiert"].filter(Boolean).join(", ") || "Schüler"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
