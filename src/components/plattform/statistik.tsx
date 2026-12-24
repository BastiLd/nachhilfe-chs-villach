"use client"

// ===== KI START: Statistik-Seite des Plattform-Admins (ganze Datei) =====
// Plattform → Statistik: anonyme Zahlen zur Nutzung, im Stil eines Analyse-Werkzeugs (kräftige Rahmen, harte
// Schatten, eine Auswertung je Kachel).
//
//  - Oben ein Zeitraum für alle Kacheln (7, 30 oder 90 Tage).
//  - Standard-Kacheln: Aufrufe, Kontakte über Teams, Verlauf je Tag, meistbesuchte Seiten, gefragteste Fächer,
//    Handy oder Computer, Rollen, Knöpfe. Dazu zwei Kacheln aus dem Bestand (keine Zählung nötig):
//    der Weg zur Tutorin oder zum Tutor (Trichter) und Angebot gegen Nachfrage je Fach.
//  - Jede Kachel lässt sich ausblenden und wieder einblenden, und als Tabelle ansehen. Der Knopf dafür nennt immer
//    das, was der nächste Druck macht: „Als Tabelle anzeigen“ und danach „Als Diagramm anzeigen“.
//  - „Neue Auswertung“: Ereignis, Gruppierung und Form wählen. Eigene Auswertungen lassen sich löschen.
//
// Die Diagramme selbst (mit ihren Bewegungen) stehen in diagramme.tsx. Was gezählt wird (und was nie), steht in
// lib/statistik.ts.

import { useMemo, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { ArrowDownRight, ArrowUpRight, ChartBar, ChartLine, ChartNoAxesCombined, EyeOff, Minus, Plus, RotateCcw, ShieldCheck, Table2, Trash2, X, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, radioPfeile, Rueckfrage } from "@/components/bausteine"
import { wenigerBewegung } from "@/components/bewegung/feder"
import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { SymbolWechsel } from "@/components/bewegung/symbol-wechsel"
import { WeicheHoehe } from "@/components/bewegung/weiche-hoehe"
import { Hochzaehlen } from "@/components/dashboard/hochzaehlen"
import { PageHeader } from "@/components/dashboard/page-header"
import { Balken, Balkenstueck, Funke, Linie, Tabelle, zahl } from "@/components/plattform/diagramme"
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

/** Rahmen einer Kachel: kräftige Kante und harter Schatten. Unter der Maus hebt sie sich, und der Schatten wird länger. */
const kachel =
  "rounded-[10px] border-2 border-tinte/85 bg-card p-4 shadow-[4px_4px_0_var(--ds-tinte)] transition-[translate,box-shadow] duration-500 ease-feder dark:border-linie dark:shadow-[4px_4px_0_rgb(0_0_0/0.45)] motion-safe:hover:-translate-0.5 motion-safe:hover:shadow-[7px_7px_0_var(--ds-tinte)] dark:motion-safe:hover:shadow-[7px_7px_0_rgb(0_0_0/0.45)]"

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
  const einblenden = (id: string) => {
    plattformSpeichern({ statistik: { ...s, aus: s.aus.filter((x) => x !== id) } })
    // Die Knöpfe dafür stehen ganz unten, die Kachel kommt weiter oben zurück: hinführen
    requestAnimationFrame(() => document.getElementById(`kachel-${id}`)?.scrollIntoView({ behavior: wenigerBewegung() ? "auto" : "smooth", block: "center" }))
  }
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
        <Zeitraum tage={tage} onWahl={setTage} />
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
              <AnimatePresence initial={false} mode="popLayout">
                {zahlen.map((a) => (
                  <ZahlKachel key={a.id} a={a} daten={daten} heute={d.heute} onAus={() => ausblenden(a.id)} onLoeschen={a.eigen ? () => loeschen(a.id) : undefined} />
                ))}
              </AnimatePresence>
            </section>
          ) : null}

          <section aria-labelledby="stat-auswertungen" className="grid grid-cols-1 gap-klein @4xl:grid-cols-2">
            <h2 id="stat-auswertungen" className="sr-only">
              Auswertungen
            </h2>
            <AnimatePresence initial={false} mode="popLayout">
              {rest.map((a) => (
                <Rahmen key={a.id} a={a} daten={daten} heute={d.heute} onAus={() => ausblenden(a.id)} onLoeschen={a.eigen ? () => loeschen(a.id) : undefined} />
              ))}
              {sonder.includes("trichter") ? <Trichter key="trichter" d={d} onAus={() => ausblenden("trichter")} /> : null}
              {sonder.includes("angebot") ? <Angebot key="angebot" d={d} daten={daten} tage={tage} onAus={() => ausblenden("angebot")} /> : null}
            </AnimatePresence>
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
            <AnimatePresence initial={false} mode="popLayout">
              {ausgeblendet.map((a) => (
                <motion.li key={a.id} layout="position" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 460, damping: 24 }}>
                  <button type="button" onClick={() => einblenden(a.id)} className="inline-flex h-10 items-center gap-2 rounded-[8px] border-2 border-dashed border-linie px-3 text-small font-bold text-muted-foreground outline-none hover:border-marke hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                    <Plus className="size-4" aria-hidden="true" />
                    {a.titel}
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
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

/** Zeitraum für alle Kacheln; die dunkle Markierung gleitet zur Auswahl */
function Zeitraum({ tage, onWahl }: { tage: Tage; onWahl: (t: Tage) => void }) {
  return (
    <div role="radiogroup" aria-label="Zeitraum" onKeyDown={radioPfeile} className="relative inline-flex rounded-[8px] border-2 border-tinte/85 bg-card p-0.5 dark:border-linie">
      <GleitMarke className="rounded-[5px] bg-tinte" />
      {([7, 30, 90] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={tage === t}
          tabIndex={tage === t ? 0 : -1}
          onClick={() => onWahl(t)}
          className={cn("relative h-9 rounded-[5px] px-3 text-small font-bold transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring", tage === t ? "text-papier" : "text-muted-foreground hover:bg-vertieft hover:text-foreground")}
        >
          {tage === t ? <GleitZiel className="rounded-[5px] bg-tinte" /> : null}
          <span className="relative">{t} Tage</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Eine Kachel. Außen liegt der Rahmen für Kommen, Gehen und Nachrücken (Motion), innen die sichtbare Karte: So kommen
 * sich diese Bewegungen und das Neigen zur Maus (data-neigung) nicht in die Quere.
 */
function Kachel({ id, neigt, className, children, ref }: { id: string; neigt?: boolean; className?: string; children: React.ReactNode; ref?: React.Ref<HTMLDivElement> }) {
  return (
    <motion.div
      ref={ref}
      id={`kachel-${id}`}
      layout="position"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.6, rotate: -4, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      className="grid min-w-0 scroll-mt-28 grid-cols-1 print:break-inside-avoid"
    >
      <div data-neigung={neigt ? "" : undefined} className={cn(kachel, "grid min-w-0 grid-cols-1 content-start", className)}>
        {children}
      </div>
    </motion.div>
  )
}

type KachelProps = { onAus: () => void; onLoeschen?: () => void; ref?: React.Ref<HTMLDivElement> }

function KachelKopf({
  titel,
  text,
  umschalten,
  onAus,
  onLoeschen,
}: {
  titel: string
  text?: string
  /** Zwischen Diagramm und Tabelle wechseln. `diagramm`: Symbol für den Weg zurück */
  umschalten?: { tabelle: boolean; diagramm: LucideIcon; onClick: () => void }
  onAus: () => void
  onLoeschen?: () => void
}) {
  const knopf = "flex size-9 shrink-0 items-center justify-center rounded-[6px] text-muted-foreground outline-none hover:bg-vertieft hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
  // Text und Symbol nennen immer das, was der nächste Druck macht, nicht das, was gerade zu sehen ist
  const naechstes = umschalten?.tabelle ? "Als Diagramm anzeigen" : "Als Tabelle anzeigen"
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="grid min-w-0 grid-cols-1 gap-0.5">
        <h3 className="font-heading text-h3 text-pretty">{titel}</h3>
        {text ? <p className="text-small text-muted-foreground">{text}</p> : null}
      </div>
      <div className="-mt-1 -mr-1 flex">
        {umschalten ? (
          <button type="button" aria-label={`${titel}: ${naechstes}`} data-tipp={naechstes} onClick={umschalten.onClick} className={knopf}>
            <SymbolWechsel icon={umschalten.tabelle ? umschalten.diagramm : Table2} />
          </button>
        ) : null}
        {onLoeschen ? (
          <button type="button" aria-label={`${titel} löschen`} data-tipp="Löschen" onClick={onLoeschen} className={knopf}>
            <Trash2 className="size-4" />
          </button>
        ) : null}
        <button type="button" aria-label={`${titel} ausblenden`} data-tipp="Ausblenden" onClick={onAus} className={knopf}>
          <EyeOff className="size-4" />
        </button>
      </div>
    </div>
  )
}

function ZahlKachel({ a, daten, heute, onAus, onLoeschen, ref }: { a: Auswertung; daten: Zaehlung[]; heute: string } & KachelProps) {
  const { n, davor } = summeMitVergleich(daten, a, heute)
  const reihe = jeTag(daten, a, heute)
  const prozent = davor > 0 ? Math.round(((n - davor) / davor) * 100) : null
  const Pfeil = prozent === null || prozent === 0 ? Minus : prozent > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <Kachel ref={ref} id={a.id} neigt className="gap-2">
      <KachelKopf titel={a.titel} onAus={onAus} onLoeschen={onLoeschen} />
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <p className="font-heading text-[2.5rem] leading-none font-extrabold tabular-nums">
          <Hochzaehlen ziel={n} format={zahl} />
        </p>
        <Funke werte={reihe.map((r) => r.n)} />
      </div>
      <p className="flex items-center gap-1 text-small text-muted-foreground">
        <SymbolWechsel icon={Pfeil} />
        {prozent === null ? `in ${a.tage} Tagen` : `${prozent > 0 ? "+" : ""}${prozent} % gegenüber den ${a.tage} Tagen davor`}
      </p>
    </Kachel>
  )
}

function Rahmen({ a, daten, heute, onAus, onLoeschen, ref }: { a: Auswertung; daten: Zaehlung[]; heute: string } & KachelProps) {
  const [tabelle, setTabelle] = useState(false)
  const linie = a.form === "linie" || a.gruppe === "tag"
  const zeilen = useMemo(
    () => (linie ? jeTag(daten, a, heute).map((r) => ({ name: datumKurz(r.tag), n: r.n })) : jeGruppe(daten, a, heute).map((r) => ({ name: anzeigeName(a.gruppe, r.name), n: r.n }))),
    // `a` entsteht bei jedem Zeichnen neu; entscheidend sind Auswertung und Zeitraum
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [linie, daten, heute, a.id, a.tage]
  )
  const leer = zeilen.every((z) => z.n === 0)
  const art = leer ? "leer" : tabelle ? "tabelle" : "diagramm"
  return (
    <Kachel ref={ref} id={a.id} className="gap-3">
      <KachelKopf titel={a.titel} text={a.text} umschalten={leer ? undefined : { tabelle, diagramm: linie ? ChartLine : ChartBar, onClick: () => setTabelle(!tabelle) }} onAus={onAus} onLoeschen={onLoeschen} />
      <WeicheHoehe className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={art}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 380, damping: 30, opacity: { duration: 0.2 } }}
            className="grid min-w-0 grid-cols-1"
          >
            {art === "leer" ? (
              <p className="py-8 text-center text-small text-muted-foreground">Noch keine Daten in diesem Zeitraum.</p>
            ) : art === "tabelle" ? (
              <Tabelle zeilen={zeilen} kopf={linie ? "Tag" : "Was"} />
            ) : linie ? (
              <Linie zeilen={zeilen} />
            ) : (
              <Balken zeilen={zeilen.slice(0, 8)} rest={zeilen.length - 8} />
            )}
          </motion.div>
        </AnimatePresence>
      </WeicheHoehe>
    </Kachel>
  )
}

/** Der Weg zur Tutorin oder zum Tutor: aus dem Bestand, nicht aus den Zählern */
function Trichter({ d, onAus, ref }: { d: Daten } & KachelProps) {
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
    <Kachel ref={ref} id="trichter" className="gap-3">
      <KachelKopf titel="Der Weg zum Tutor" text="Wo bleiben Anmeldungen hängen? Meist beim Unterschreiben-Lassen." onAus={onAus} />
      <ol className="grid grid-cols-1 gap-2">
        {stufen.map((s, i) => (
          <li key={s.name} className="group/zeile grid grid-cols-1 gap-1 text-small">
            <span className="flex items-baseline justify-between gap-3">
              <span>
                <span className="font-bold text-muted-foreground">{i + 1}.</span> {s.name}
              </span>
              <span className="font-bold tabular-nums">
                <Hochzaehlen ziel={s.n} format={zahl} /> <span className="font-normal text-muted-foreground">({Math.round((s.n / start) * 100)} %)</span>
              </span>
            </span>
            <Balkenstueck anteil={s.n / start} nr={i} />
          </li>
        ))}
      </ol>
    </Kachel>
  )
}

/** Je Fach: wie viele Tutorinnen und Tutoren es gibt, daneben wie oft das Fach angetippt wurde */
function Angebot({ d, daten, tage, onAus, ref }: { d: Daten; daten: Zaehlung[]; tage: Tage } & KachelProps) {
  const tutoren = tutorenListe(d)
  const klicks = new Map(jeGruppe(daten, { art: "klick", filter: "fach:", gruppe: "name", tage }, d.heute).map((k) => [k.name.slice(5), k.n]))
  const zeilen = d.einstellungen.faecher
    .map((fach) => ({ fach, tutoren: tutoren.filter((t) => t.profil.faecher.includes(fach)).length, klicks: klicks.get(fach) ?? 0 }))
    .sort((x, y) => y.klicks - x.klicks || y.tutoren - x.tutoren)
    .slice(0, 8)
  return (
    <Kachel ref={ref} id="angebot" className="gap-3">
      <KachelKopf titel="Angebot und Nachfrage je Fach" text="Viel angetippt, aber wenige Tutoren? Dort lohnt sich Werbung fürs Tutor-Werden." onAus={onAus} />
      {/* Am Handy steht die Einschätzung unter dem Fach statt in einer vierten Spalte: So passt alles hinein, nichts ist abgeschnitten */}
      <div className="@container">
        <table className="w-full text-small">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-bold">Fach</th>
              <th className="px-3 py-1 text-right font-bold">Tutoren</th>
              <th className="py-1 pl-3 text-right font-bold @md:pr-3">Angetippt</th>
              <th className="hidden py-1 pl-3 font-bold @md:table-cell">Einschätzung</th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((z, nr) => {
              const knapp = z.klicks > 0 && z.tutoren <= 1
              const einschaetzung = knapp ? "Tutoren fehlen" : z.tutoren === 0 ? "kein Angebot" : "passt"
              const ton = knapp ? "font-bold text-achtung-text" : "font-normal text-muted-foreground"
              return (
                <tr key={z.fach} className="faellt-ein border-t border-linie transition-colors hover:bg-vertieft/60" style={{ "--nr": nr } as React.CSSProperties}>
                  <td className="py-1.5 pr-3 font-bold hyphens-auto [overflow-wrap:anywhere]">
                    {z.fach}
                    <span className={cn("block text-xs @md:hidden", ton)}>{einschaetzung}</span>
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{z.tutoren}</td>
                  <td className="py-1.5 pl-3 text-right tabular-nums @md:pr-3">
                    <Hochzaehlen ziel={z.klicks} format={zahl} />
                  </td>
                  <td className={cn("hidden py-1.5 pl-3 @md:table-cell", ton)}>{einschaetzung}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Kachel>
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
  { wert: "bot", text: "Hilfe-Bot benutzt", art: "klick" as const, filter: "=hilfe-bot" },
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
