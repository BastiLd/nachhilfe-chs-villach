"use client"

// ===== KI START: Statistik-Seite des Plattform-Admins (ganze Datei) =====
// Plattform → Statistik: anonyme Zahlen zur Nutzung, im Stil eines Analyse-Werkzeugs (kräftige Rahmen, harte
// Schatten, eine Auswertung je Kachel).
//
//  - Oben ein Zeitraum für alle Kacheln (7, 30 oder 90 Tage).
//  - Standard-Kacheln: Aufrufe, Kontakte über Teams, Verlauf je Tag, meistbesuchte Seiten, gefragteste Fächer,
//    Handy oder Computer, Rollen, Knöpfe. Dazu zwei Kacheln aus dem Bestand (keine Zählung nötig):
//    der Weg zur Tutorin oder zum Tutor (Trichter) und Angebot gegen Nachfrage je Fach.
//  - Jede Kachel lässt sich ausblenden und wieder einblenden, und als Tabelle ansehen.
//  - „Neue Auswertung“: Ereignis, Gruppierung und Form wählen. Eigene Auswertungen lassen sich löschen.
//
// Jedes Diagramm zeigt genau eine Zahlenreihe in der Hauptfarbe der Schule: keine Legende nötig, der Titel sagt,
// was gezeigt wird. Was gezählt wird (und was nie), steht in lib/statistik.ts.

import { useMemo, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowDownRight, ArrowUpRight, ChartNoAxesCombined, EyeOff, Minus, Plus, RotateCcw, ShieldCheck, Table2, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, radioPfeile, Rueckfrage } from "@/components/bausteine"
import { Erscheinen } from "@/components/erscheinen"
import { PageHeader } from "@/components/dashboard/page-header"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { tutorenListe } from "@/lib/abfragen"
import { plattformSpeichern } from "@/lib/aktionen"
import { datumKurz } from "@/lib/dates"
import type { Daten } from "@/lib/modell"
import { useBereit, useDaten } from "@/lib/prototype-store"
import {
  abonniere,
  anzeigeName,
  beispielZaehlungen,
  eigeneZaehlungen,
  jeGruppe,
  jeTag,
  standardAuswertungen,
  statistikLeeren,
  summeMitVergleich,
  type Auswertung,
  type Zaehlung,
} from "@/lib/statistik"
import { cn } from "@/lib/utils"

type Tage = 7 | 30 | 90
const LEER: Zaehlung[] = []
const zahl = (n: number) => n.toLocaleString("de-AT")

/** Rahmen einer Kachel: kräftige Kante und harter Schatten */
const kachel = "rounded-[10px] border-2 border-tinte/85 bg-card shadow-[4px_4px_0_var(--ds-tinte)] dark:border-linie dark:shadow-[4px_4px_0_rgb(0_0_0/0.45)]"

export function StatistikScreen() {
  const d = useDaten()
  const bereit = useBereit()
  const eigene = useSyncExternalStore(abonniere, eigeneZaehlungen, () => LEER)
  const [tage, setTage] = useState<Tage>(30)
  const [neu, setNeu] = useState(false)
  const [leeren, setLeeren] = useState(false)
  const s = d.plattform.statistik
  const mitBeispiel = d.plattform.beispieldaten

  const daten = useMemo(() => (mitBeispiel ? [...beispielZaehlungen(d.heute), ...eigene] : eigene), [mitBeispiel, d.heute, eigene])
  const alle: (Auswertung & { eigen?: boolean })[] = [...standardAuswertungen, ...s.eigene.map((e) => ({ ...e, eigen: true }))]
  const sichtbar = alle.filter((a) => !s.aus.includes(a.id)).map((a) => ({ ...a, tage }))
  const zahlen = sichtbar.filter((a) => a.form === "zahl")
  const rest = sichtbar.filter((a) => a.form !== "zahl")
  const sonder = (["trichter", "angebot"] as const).filter((id) => !s.aus.includes(id))
  const ausgeblendet = [...alle.filter((a) => s.aus.includes(a.id)).map((a) => ({ id: a.id, titel: a.titel })), ...(s.aus.includes("trichter") ? [{ id: "trichter", titel: "Der Weg zum Tutor" }] : []), ...(s.aus.includes("angebot") ? [{ id: "angebot", titel: "Angebot und Nachfrage je Fach" }] : [])]

  const ausblenden = (id: string) => plattformSpeichern({ statistik: { ...s, aus: [...s.aus, id] } })
  const einblenden = (id: string) => plattformSpeichern({ statistik: { ...s, aus: s.aus.filter((x) => x !== id) } })
  const loeschen = (id: string) => plattformSpeichern({ statistik: { aus: s.aus.filter((x) => x !== id), eigene: s.eigene.filter((e) => e.id !== id) } })

  return (
    // @container: Die Kacheln richten ihre Spalten nach der Breite des Inhalts (am Tablet steht die Seitenleiste daneben)
    <div className="@container grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Plattform"
        title="Statistik"
        description="Was wird genutzt, was ist gefragt, wo hakt es? Gezählt wird anonym: nie, wer etwas getan hat."
        actions={
          <Button onClick={() => setNeu(true)} className="rounded-[8px] border-2 border-tinte/85 shadow-[3px_3px_0_var(--ds-tinte)] dark:border-linie dark:shadow-none">
            <Plus />
            Neue Auswertung
          </Button>
        }
      />

      {/* Filter: eine Zeile über allen Kacheln */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Zeitraum" onKeyDown={radioPfeile} className="inline-flex rounded-[8px] border-2 border-tinte/85 bg-card p-0.5 dark:border-linie">
          {([7, 30, 90] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tage === t}
              tabIndex={tage === t ? 0 : -1}
              onClick={() => setTage(t)}
              className={cn("h-9 rounded-[5px] px-3 text-small font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring", tage === t ? "bg-tinte text-papier" : "text-muted-foreground hover:bg-vertieft hover:text-foreground")}
            >
              {t} Tage
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-small text-muted-foreground">
          <ShieldCheck className="size-4 text-gut-text" aria-hidden="true" />
          Nur Summen je Tag, ohne Namen.{" "}
          <Link href="/datenschutz#ds-statistik" className="font-bold underline underline-offset-2">
            Was genau gezählt wird
          </Link>
        </p>
      </div>

      {mitBeispiel ? (
        <Hinweis art="info" titel="Das sind Beispielzahlen">
          <p>
            Im Prototyp gibt es noch keine echten Besucher. Du siehst erfundene Zahlen der letzten 90 Tage, dazu deine eigenen Klicks auf diesem Gerät (wenn du der Statistik zugestimmt hast).
            Schaltest du die Beispieldaten aus (Regeln &amp; Benachrichtigungen), bleiben nur die echten Zähler.
          </p>
        </Hinweis>
      ) : null}

      {!bereit ? (
        <div className="h-96" aria-hidden="true" />
      ) : (
        <>
          {zahlen.length ? (
            // Unsichtbare Überschrift: Die Kacheln haben H3, dazwischen braucht die Gliederung eine H2
            <section aria-labelledby="stat-kennzahlen" className="grid grid-cols-1 gap-klein @lg:grid-cols-2 @4xl:grid-cols-3">
              <h2 id="stat-kennzahlen" className="sr-only">
                Kennzahlen
              </h2>
              {zahlen.map((a) => (
                <ZahlKachel key={a.id} a={a} daten={daten} heute={d.heute} onAus={() => ausblenden(a.id)} onLoeschen={a.eigen ? () => loeschen(a.id) : undefined} />
              ))}
            </section>
          ) : null}

          <section aria-labelledby="stat-auswertungen" className="grid grid-cols-1 gap-klein @4xl:grid-cols-2">
            <h2 id="stat-auswertungen" className="sr-only">
              Auswertungen
            </h2>
            {rest.map((a) => (
              <Rahmen key={a.id} a={a} daten={daten} heute={d.heute} onAus={() => ausblenden(a.id)} onLoeschen={a.eigen ? () => loeschen(a.id) : undefined} />
            ))}
            {sonder.includes("trichter") ? <Trichter d={d} onAus={() => ausblenden("trichter")} /> : null}
            {sonder.includes("angebot") ? <Angebot d={d} daten={daten} tage={tage} onAus={() => ausblenden("angebot")} /> : null}
          </section>

          {sichtbar.length + sonder.length === 0 ? <p className="text-center text-muted-foreground">Alle Auswertungen sind ausgeblendet.</p> : null}
        </>
      )}

      {ausgeblendet.length ? (
        <section aria-labelledby="ausgeblendet" className="grid grid-cols-1 gap-3">
          <h2 id="ausgeblendet" className="font-heading text-h3">
            Ausgeblendet
          </h2>
          <ul className="flex flex-wrap gap-2">
            {ausgeblendet.map((a) => (
              <li key={a.id}>
                <button type="button" onClick={() => einblenden(a.id)} className="inline-flex h-10 items-center gap-2 rounded-[8px] border-2 border-dashed border-linie px-3 text-small font-bold text-muted-foreground outline-none hover:border-marke hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  <Plus className="size-4" aria-hidden="true" />
                  {a.titel}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linie pt-4">
        <p className="text-small text-muted-foreground">
          Eigene Zähler auf diesem Gerät: <b className="text-foreground">{zahl(eigene.reduce((x, z) => x + z.n, 0))}</b> Ereignisse
        </p>
        <Button variant="outline" size="sm" disabled={!eigene.length} onClick={() => setLeeren(true)}>
          <RotateCcw />
          Eigene Zähler leeren
        </Button>
      </div>

      <NeueAuswertung offen={neu} onZu={() => setNeu(false)} />
      <Rueckfrage
        open={leeren}
        onOpenChange={setLeeren}
        titel="Eigene Zähler leeren?"
        text="Alle Zähler auf diesem Gerät werden gelöscht. Die Beispielzahlen bleiben."
        bestaetigen="Leeren"
        gefaehrlich
        onBestaetigen={() => {
          statistikLeeren()
          toast("Zähler geleert")
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Kacheln
// ---------------------------------------------------------------------------

function KachelKopf({ titel, text, tabelle, onTabelle, onAus, onLoeschen }: { titel: string; text?: string; tabelle?: boolean; onTabelle?: () => void; onAus: () => void; onLoeschen?: () => void }) {
  const knopf = "flex size-9 shrink-0 items-center justify-center rounded-[6px] text-muted-foreground outline-none hover:bg-vertieft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <h3 className="font-heading text-h3 text-pretty">{titel}</h3>
        {text ? <p className="text-small text-muted-foreground">{text}</p> : null}
      </div>
      <div className="-mt-1 -mr-1 flex">
        {onTabelle ? (
          <button type="button" aria-pressed={tabelle} aria-label={`${titel}: als Tabelle zeigen`} title="Als Tabelle" onClick={onTabelle} className={cn(knopf, tabelle && "bg-vertieft text-foreground")}>
            <Table2 className="size-4" />
          </button>
        ) : null}
        {onLoeschen ? (
          <button type="button" aria-label={`${titel} löschen`} title="Löschen" onClick={onLoeschen} className={knopf}>
            <Trash2 className="size-4" />
          </button>
        ) : null}
        <button type="button" aria-label={`${titel} ausblenden`} title="Ausblenden" onClick={onAus} className={knopf}>
          <EyeOff className="size-4" />
        </button>
      </div>
    </div>
  )
}

function ZahlKachel({ a, daten, heute, onAus, onLoeschen }: { a: Auswertung; daten: Zaehlung[]; heute: string; onAus: () => void; onLoeschen?: () => void }) {
  const { n, davor } = summeMitVergleich(daten, a, heute)
  const reihe = jeTag(daten, a, heute)
  const prozent = davor > 0 ? Math.round(((n - davor) / davor) * 100) : null
  const Pfeil = prozent === null || prozent === 0 ? Minus : prozent > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <Erscheinen className={cn(kachel, "grid grid-cols-1 gap-2 p-4")}>
      <KachelKopf titel={a.titel} onAus={onAus} onLoeschen={onLoeschen} />
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <p className="font-heading text-[2.5rem] leading-none font-extrabold tabular-nums">{zahl(n)}</p>
        <Funke werte={reihe.map((r) => r.n)} />
      </div>
      <p className="flex items-center gap-1 text-small text-muted-foreground">
        <Pfeil className="size-4" aria-hidden="true" />
        {prozent === null ? `in ${a.tage} Tagen` : `${prozent > 0 ? "+" : ""}${prozent} % gegenüber den ${a.tage} Tagen davor`}
      </p>
    </Erscheinen>
  )
}

/** Kleine Linie ohne Achsen neben der großen Zahl */
function Funke({ werte }: { werte: number[] }) {
  const max = Math.max(1, ...werte)
  const b = 96
  const h = 32
  const pfad = werte.map((w, i) => `${i ? "L" : "M"}${((i / Math.max(1, werte.length - 1)) * b).toFixed(1)} ${(h - 2 - (w / max) * (h - 4)).toFixed(1)}`).join(" ")
  return (
    <svg width={b} height={h} viewBox={`0 0 ${b} ${h}`} aria-hidden="true" className="shrink-0 text-marke dark:text-(--ds-primaer)">
      <path d={pfad} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Rahmen({ a, daten, heute, onAus, onLoeschen }: { a: Auswertung; daten: Zaehlung[]; heute: string; onAus: () => void; onLoeschen?: () => void }) {
  const [tabelle, setTabelle] = useState(false)
  const linie = a.form === "linie" || a.gruppe === "tag"
  const zeilen = linie ? jeTag(daten, a, heute).map((r) => ({ name: datumKurz(r.tag), n: r.n })) : jeGruppe(daten, a, heute).map((r) => ({ name: anzeigeName(a.gruppe, r.name), n: r.n }))
  const leer = zeilen.every((z) => z.n === 0)
  return (
    <Erscheinen className={cn(kachel, "grid grid-cols-1 content-start gap-3 p-4")}>
      <KachelKopf titel={a.titel} text={a.text} tabelle={tabelle} onTabelle={() => setTabelle(!tabelle)} onAus={onAus} onLoeschen={onLoeschen} />
      {leer ? (
        <p className="py-8 text-center text-small text-muted-foreground">Noch keine Daten in diesem Zeitraum.</p>
      ) : tabelle ? (
        <Tabelle zeilen={zeilen} kopf={linie ? "Tag" : "Was"} />
      ) : linie ? (
        <Linie zeilen={zeilen} />
      ) : (
        <Balken zeilen={zeilen.slice(0, 8)} rest={zeilen.length - 8} />
      )}
    </Erscheinen>
  )
}

function Tabelle({ zeilen, kopf }: { zeilen: { name: string; n: number }[]; kopf: string }) {
  return (
    <div className="max-h-72 overflow-y-auto rounded-[6px] border border-linie">
      <table className="w-full text-small">
        <thead className="sticky top-0 bg-vertieft text-left">
          <tr>
            <th className="px-3 py-1.5 font-bold">{kopf}</th>
            <th className="px-3 py-1.5 text-right font-bold">Anzahl</th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z) => (
            <tr key={z.name} className="border-t border-linie">
              <td className="px-3 py-1.5">{z.name}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{zahl(z.n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Liniendiagramm mit einer Reihe; beim Darüberfahren oder Antippen zeigt eine Linie den Tag und den Wert */
function Linie({ zeilen }: { zeilen: { name: string; n: number }[] }) {
  const [i, setI] = useState<number | null>(null)
  const B = 560
  const H = 200
  const l = 34
  const u = 22
  const o = 10
  const max = Math.max(1, ...zeilen.map((z) => z.n))
  // Schöne Obergrenze: 1, 2 oder 5 mal Zehnerpotenz
  const pot = 10 ** Math.floor(Math.log10(max))
  const oben = [1, 2, 5, 10].map((f) => f * pot).find((v) => v >= max) ?? max
  const x = (k: number) => l + (k / Math.max(1, zeilen.length - 1)) * (B - l - 8)
  const y = (n: number) => o + (1 - n / oben) * (H - o - u)
  const pfad = zeilen.map((z, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(z.n).toFixed(1)}`).join(" ")
  const flaeche = `${pfad} L${x(zeilen.length - 1).toFixed(1)} ${y(0)} L${x(0)} ${y(0)} Z`
  const marken = [0, Math.floor((zeilen.length - 1) / 2), zeilen.length - 1]
  const wahl = i === null ? null : zeilen[i]

  function bewege(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * B
    setI(Math.max(0, Math.min(zeilen.length - 1, Math.round(((px - l) / (B - l - 8)) * (zeilen.length - 1)))))
  }

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${B} ${H}`} className="block w-full touch-pan-y text-marke dark:text-(--ds-primaer)" role="img" aria-label={`Verlauf über ${zeilen.length} Tage, höchster Wert ${zahl(max)}`} onPointerMove={bewege} onPointerDown={bewege} onPointerLeave={() => setI(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={l} x2={B - 8} y1={y(oben * t)} y2={y(oben * t)} className="stroke-linie" strokeWidth={1} />
            <text x={l - 6} y={y(oben * t) + 4} textAnchor="end" className="fill-(--ds-gedaempft) text-[11px] tabular-nums">
              {zahl(Math.round(oben * t))}
            </text>
          </g>
        ))}
        {marken.map((k) => (
          <text key={k} x={x(k)} y={H - 5} textAnchor={k === 0 ? "start" : k === zeilen.length - 1 ? "end" : "middle"} className="fill-(--ds-gedaempft) text-[11px]">
            {zeilen[k]?.name}
          </text>
        ))}
        <path d={flaeche} fill="currentColor" opacity={0.12} />
        <path d={pfad} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {wahl && i !== null ? (
          <g>
            <line x1={x(i)} x2={x(i)} y1={o} y2={y(0)} className="stroke-(--ds-tinte)" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={x(i)} cy={y(wahl.n)} r={5} fill="currentColor" className="stroke-(--ds-karte)" strokeWidth={2} />
          </g>
        ) : null}
      </svg>
      {wahl && i !== null ? (
        <div
          className="pointer-events-none absolute top-0 rounded-[6px] border-2 border-tinte/85 bg-card px-2 py-1 text-xs shadow-[2px_2px_0_var(--ds-tinte)] dark:border-linie dark:shadow-none"
          style={{ left: `${(x(i) / B) * 100}%`, transform: `translateX(${i > zeilen.length / 2 ? "calc(-100% - 8px)" : "8px"})` }}
        >
          <b className="tabular-nums">{zahl(wahl.n)}</b> <span className="text-muted-foreground">am {wahl.name}</span>
        </div>
      ) : null}
    </div>
  )
}

/** Waagrechte Balken, größter oben, Wert steht am Ende jeder Zeile */
function Balken({ zeilen, rest = 0 }: { zeilen: { name: string; n: number }[]; rest?: number }) {
  const max = Math.max(1, ...zeilen.map((z) => z.n))
  return (
    <div className="grid grid-cols-1 gap-2">
      <ul className="grid grid-cols-1 gap-2">
        {zeilen.map((z) => (
          <li key={z.name} title={`${z.name}: ${zahl(z.n)}`} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 text-small">
            <span className="leading-tight break-words hyphens-auto">{z.name}</span>
            <span className="h-4 rounded-r-[4px] bg-marke dark:bg-(--ds-primaer)" style={{ width: `${Math.max(1.5, (z.n / max) * 100)}%` }} />
            <span className="font-bold tabular-nums">{zahl(z.n)}</span>
          </li>
        ))}
      </ul>
      {rest > 0 ? <p className="text-xs text-muted-foreground">und {rest} weitere (in der Tabelle)</p> : null}
    </div>
  )
}

/** Der Weg zur Tutorin oder zum Tutor: aus dem Bestand, nicht aus den Zählern */
function Trichter({ d, onAus }: { d: Daten; onAus: () => void }) {
  const b = d.bewerbungen
  const entwurf = Object.keys(d.entwuerfe ?? {}).length
  const stufen = [
    { name: "Angefangen (Entwurf oder mehr)", n: entwurf + b.length },
    { name: "Blatt erstellt", n: b.length },
    { name: "Unterschrieben gesendet", n: b.filter((x) => x.status !== "blatt").length },
    { name: "Freigegeben", n: b.filter((x) => x.status === "freigegeben").length },
  ]
  const start = Math.max(1, stufen[0].n)
  return (
    <Erscheinen className={cn(kachel, "grid grid-cols-1 content-start gap-3 p-4")}>
      <KachelKopf titel="Der Weg zum Tutor" text="Wo bleiben Anmeldungen hängen? Meist beim Unterschreiben-Lassen." onAus={onAus} />
      <ol className="grid grid-cols-1 gap-2">
        {stufen.map((s, i) => (
          <li key={s.name} className="grid grid-cols-1 gap-1 text-small">
            <span className="flex items-baseline justify-between gap-3">
              <span>
                <span className="font-bold text-muted-foreground">{i + 1}.</span> {s.name}
              </span>
              <span className="font-bold tabular-nums">
                {zahl(s.n)} <span className="font-normal text-muted-foreground">({Math.round((s.n / start) * 100)} %)</span>
              </span>
            </span>
            <span className="h-4 rounded-r-[4px] bg-marke dark:bg-(--ds-primaer)" style={{ width: `${Math.max(1.5, (s.n / start) * 100)}%` }} />
          </li>
        ))}
      </ol>
    </Erscheinen>
  )
}

/** Je Fach: wie viele Tutorinnen und Tutoren es gibt, daneben wie oft das Fach angetippt wurde */
function Angebot({ d, daten, tage, onAus }: { d: Daten; daten: Zaehlung[]; tage: Tage; onAus: () => void }) {
  const tutoren = tutorenListe(d)
  const klicks = new Map(jeGruppe(daten, { art: "klick", filter: "fach:", gruppe: "name", tage }, d.heute).map((k) => [k.name.slice(5), k.n]))
  const zeilen = d.einstellungen.faecher
    .map((fach) => ({ fach, tutoren: tutoren.filter((t) => t.profil.faecher.includes(fach)).length, klicks: klicks.get(fach) ?? 0 }))
    .sort((x, y) => y.klicks - x.klicks || y.tutoren - x.tutoren)
    .slice(0, 8)
  return (
    <Erscheinen className={cn(kachel, "grid grid-cols-1 content-start gap-3 p-4")}>
      <KachelKopf titel="Angebot und Nachfrage je Fach" text="Viel angetippt, aber wenige Tutoren? Dort lohnt sich Werbung fürs Tutor-Werden." onAus={onAus} />
      {/* Am Handy breiter als die Kachel: Der Bereich lässt sich wischen und mit der Tastatur (Tab, dann Pfeile) rollen */}
      <div tabIndex={0} role="region" aria-label="Tabelle Angebot und Nachfrage, waagrecht rollbar" className="overflow-x-auto rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <table className="w-full text-small">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-bold">Fach</th>
              <th className="px-3 py-1 text-right font-bold">Tutoren</th>
              <th className="px-3 py-1 text-right font-bold">Angetippt</th>
              <th className="py-1 pl-3 font-bold">Einschätzung</th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((z) => {
              const knapp = z.klicks > 0 && z.tutoren <= 1
              return (
                <tr key={z.fach} className="border-t border-linie">
                  <td className="py-1.5 pr-3 font-bold">{z.fach}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{z.tutoren}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{zahl(z.klicks)}</td>
                  <td className={cn("py-1.5 pl-3", knapp ? "font-bold text-achtung-text" : "text-muted-foreground")}>{knapp ? "Tutoren fehlen" : z.tutoren === 0 ? "kein Angebot" : "passt"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Erscheinen>
  )
}

// ---------------------------------------------------------------------------
// Neue Auswertung
// ---------------------------------------------------------------------------

const vorlagen = [
  { wert: "seite", text: "Seitenaufrufe (alle Seiten)", art: "seite" as const, filter: undefined },
  { wert: "klick", text: "Klicks (alle gezählten Knöpfe)", art: "klick" as const, filter: undefined },
  { wert: "fach", text: "Angetippte Fächer", art: "klick" as const, filter: "fach:" },
  { wert: "teams", text: "„In Teams schreiben“", art: "klick" as const, filter: "=teams" },
  { wert: "bot", text: "Hilfe-Bot geöffnet", art: "klick" as const, filter: "=hilfe-bot" },
  { wert: "tutoren", text: "Aufrufe der Tutoren-Übersicht", art: "seite" as const, filter: "=/tutoren" },
  { wert: "werden", text: "Aufrufe von „Tutor werden“", art: "seite" as const, filter: "=/tutor-werden" },
]

function NeueAuswertung({ offen, onZu }: { offen: boolean; onZu: () => void }) {
  const s = useDaten().plattform.statistik
  const [titel, setTitel] = useState("")
  const [was, setWas] = useState("seite")
  const [gruppe, setGruppe] = useState<Auswertung["gruppe"]>("tag")
  const [form, setForm] = useState<Auswertung["form"]>("linie")
  const v = vorlagen.find((x) => x.wert === was)!
  // Eine einzelne Zahl oder ein Verlauf gehen nur je Tag; Balken brauchen eine andere Gruppe
  const passend = gruppe === "tag" ? form !== "balken" : form === "balken"

  function anlegen() {
    const name = titel.trim() || v.text
    plattformSpeichern({ statistik: { ...s, eigene: [...s.eigene, { id: `e-${s.eigene.length + 1}-${name.length}-${was}-${gruppe}-${form}`, titel: name, art: v.art, filter: v.filter, gruppe, form: passend ? form : gruppe === "tag" ? "linie" : "balken", tage: 30 }] } })
    toast("Auswertung angelegt", { description: name })
    setTitel("")
    onZu()
  }

  return (
    <Dialog open={offen} onOpenChange={(o) => (o ? null : onZu())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading text-h2">
            <ChartNoAxesCombined className="size-5" aria-hidden="true" />
            Neue Auswertung
          </DialogTitle>
          <DialogDescription>Wähle, was gezählt wird und wie es dargestellt wird. Auswerten lässt sich nur, was anonym gezählt wird.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4">
          <Feld label="Was soll gezählt werden?">
            {(id) => (
            <Select value={was} onValueChange={setWas}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {vorlagen.map((x) => (
                  <SelectItem key={x.wert} value={x.wert}>
                    {x.text}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          </Feld>
          <Feld label="Aufgeteilt nach">
            {(id) => (
            <Select
              value={gruppe}
              onValueChange={(g) => {
                setGruppe(g as Auswertung["gruppe"])
                setForm(g === "tag" ? "linie" : "balken")
              }}
            >
              <SelectTrigger id={id} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tag">Tag (Verlauf)</SelectItem>
                <SelectItem value="name">Seite oder Knopf</SelectItem>
                <SelectItem value="bereich">Rolle</SelectItem>
                <SelectItem value="geraet">Handy oder Computer</SelectItem>
              </SelectContent>
            </Select>
          )}
          </Feld>
          {gruppe === "tag" ? (
            <Feld label="Darstellung">
              {(id) => (
              <Select value={form === "balken" ? "linie" : form} onValueChange={(f) => setForm(f as Auswertung["form"])}>
                <SelectTrigger id={id} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="linie">Linie je Tag</SelectItem>
                  <SelectItem value="zahl">Eine große Zahl</SelectItem>
                </SelectContent>
              </Select>
            )}
            </Feld>
          ) : null}
          <Feld label="Titel (freiwillig)">
            {(id) => <Input id={id} value={titel} onChange={(e) => setTitel(e.target.value)} placeholder={v.text} maxLength={60} />}
          </Feld>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onZu}>
            <X />
            Abbrechen
          </Button>
          <Button onClick={anlegen}>
            <Plus />
            Anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
// ===== KI ENDE: Statistik-Seite des Plattform-Admins (ganze Datei) =====
