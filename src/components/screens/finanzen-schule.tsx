"use client"

// Finanzen der eigenen Schule (Testperson: Schuladmin der CHS Villach). Nur die eigene Schule:
// was die Lizenz kostet und enthält, die eigenen Rechnungen, werbefrei jährlich oder einmalig im Vergleich
// (mit Anfrage an die Plattform) und was die Nachhilfe an der Schule wert ist. Es fließt kein Geld.

import { useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { ArrowRight, Check, CircleCheck, Eye, Hourglass, PiggyBank, ReceiptText, Send, Settings, TriangleAlert, Undo2 } from "lucide-react"
import { toast } from "sonner"

import { useAdmin, useZiel } from "@/components/admin/teile"
import { Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { RechnungDialog } from "@/components/finanzen/rechnung-dialog"
import { RechnungenListe } from "@/components/finanzen/rechnungen-liste"
import { FIN_FARBEN, LizenzBadge, stufenSymbol, ZaehlZahl } from "@/components/finanzen/teile"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Regler } from "@/components/ui/regler"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { eigeneSchule } from "@/lib/abfragen"
import { werbepartner } from "@/lib/data-design"
import { datumZahlen, schuljahrVon, tageZwischen } from "@/lib/dates"
import { anfrageZurueckziehen, lizenzStand, nachhilfeWert, rechnungenDerSchule, vergleich, werbeplaetze, werbefreiAnfragen, zahlStand } from "@/lib/finanzen"
import { euro, LIZENZ_CENT, monatLang, NBSP, PARTNER_JE_FLAECHE, summeCent, tausender, type Rechnung } from "@/lib/finanzen-daten"
import type { Daten, Schule } from "@/lib/modell"
import { lizenzStufen } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/** 15870 Minuten → „264,5“ (ohne Intl, damit Server und Browser dasselbe schreiben) */
function stunden(minuten: number) {
  const zehntel = Math.round(minuten / 6)
  const ganz = Math.floor(zehntel / 10)
  return `${tausender(ganz)}${zehntel % 10 ? `,${zehntel % 10}` : ""}`
}

export function FinanzenSchuleScreen() {
  const { d, ich } = useAdmin()
  const schule = eigeneSchule(d)
  const dialog = useZiel<string>()
  const zurueck = useZiel<Rechnung>()
  const mitWerbung = lizenzStufen[schule.lizenz].mitWerbung && !schule.unter14
  const liste = rechnungenDerSchule(d, schule.id)

  return (
    <div className={cn("grid grid-cols-1 gap-gross", FIN_FARBEN)}>
      <div className="grid grid-cols-1 gap-gross xl:grid-cols-5">
        <LizenzPanel d={d} schule={schule} onAnsehen={(r) => dialog.oeffnen(r.id)} className="xl:col-span-2" />
        <WertPanel d={d} className="xl:col-span-3" />
      </div>

      {mitWerbung ? <WerbefreiPanel d={d} ich={ich} schule={schule} onAnsehen={(r) => dialog.oeffnen(r.id)} onZurueckziehen={zurueck.oeffnen} /> : null}

      <Panel title="Eure Rechnungen" description="Offenes zuerst, darunter alles, was schon erledigt ist">
        {liste.length ? (
          <RechnungenListe d={d} liste={liste} rolle="schule" onAnsehen={(r) => dialog.oeffnen(r.id)} />
        ) : (
          <Leer
            icon={ReceiptText}
            titel="Keine Rechnungen"
            text={mitWerbung ? "Mit Werbung nutzt ihr die App kostenlos. Eine Rechnung gibt es erst, wenn ihr werbefrei werdet." : "Für eure Lizenz gibt es keine Rechnungen."}
          />
        )}
      </Panel>

      <Hinweis art="achtung" titel="Vorschlag">
        <p>Preise und Abläufe sind ein erster Vorschlag. Im Prototyp fließt kein Geld; Betreiber und Bankverbindung stehen noch nicht fest.</p>
      </Hinweis>

      <RechnungDialog
        d={d}
        rechnungId={dialog.ziel}
        offen={dialog.offen}
        onOpenChange={dialog.setOffen}
        rolle="schule"
        onZurueckziehen={(r) => {
          dialog.setOffen(false)
          zurueck.oeffnen(r)
        }}
      />

      <Rueckfrage
        open={zurueck.offen}
        onOpenChange={zurueck.setOffen}
        titel="Anfrage zurückziehen?"
        text="Die Plattform sieht eure Anfrage dann nicht mehr. Eure Lizenz bleibt, wie sie ist. Ihr könnt jederzeit neu anfragen."
        bestaetigen="Zurückziehen"
        onBestaetigen={() => {
          if (!zurueck.ziel) return
          anfrageZurueckziehen(zurueck.ziel.id, ich)
          toast("Anfrage zurückgezogen", { description: "Es bleibt alles, wie es war." })
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Eure Lizenz
// ---------------------------------------------------------------------------

const preisGross: Record<Schule["lizenz"], { betrag: string; zusatz: string }> = {
  "werbung-wenig": { betrag: euro(0), zusatz: "kostenlos, mit Werbung" },
  "werbung-normal": { betrag: euro(0), zusatz: "kostenlos, mit Werbung" },
  jaehrlich: { betrag: euro(LIZENZ_CENT.jaehrlich), zusatz: "pro Schuljahr" },
  einmalig: { betrag: euro(LIZENZ_CENT.einmalig), zusatz: "einmal, dann dauerhaft" },
  freigestellt: { betrag: euro(0), zusatz: "von der Plattform freigeschaltet" },
}

const stufenFarbe: Record<Schule["lizenz"], string> = {
  "werbung-wenig": "bg-pfirsich text-[#9a3a12]",
  "werbung-normal": "bg-pfirsich text-[#9a3a12]",
  jaehrlich: "bg-himmel text-[#1f5d99]",
  einmalig: "bg-lila text-marke-tief",
  freigestellt: "bg-minze text-gut-text",
}

function LizenzPanel({ d, schule, onAnsehen, className }: { d: Daten; schule: Schule; onAnsehen: (r: Rechnung) => void; className?: string }) {
  const s = lizenzStufen[schule.lizenz]
  const Icon = stufenSymbol[schule.lizenz]
  const stand = lizenzStand(d, schule)
  const rotation = werbeplaetze(d).find((p) => p.schule.id === schule.id)
  const name = (id: string) => werbepartner.find((w) => w.id === id)?.name
  const partner = (rotation?.partner ?? []).map(name).filter(Boolean)
  // Mehr Werbe-Bereiche erlaubt, als Plätze da sind: Diese Partner warten auf einen freien Platz
  const warten = (rotation?.ohnePlatz ?? []).map(name).filter(Boolean)
  const anzeigen = schule.lizenz === "werbung-normal" ? 2 : 1
  const offen = stand.offen
  const ueberfaellig = offen ? zahlStand(offen, d.heute) === "ueberfaellig" : false

  const enthalten =
    s.mitWerbung && !schule.unter14
      ? [
          "Alle Funktionen: Nachhilfe, Förderkurse, Chat und Zertifikat",
          `${anzeigen === 1 ? "1 Anzeige" : "2 Anzeigen"} auf der Startseite der Schülerinnen und Schüler ab 14`,
          "Ohne Tracking, passend zu euren Werbe-Bereichen",
          "Nie im Chat, bei Terminen oder in Kursen",
        ]
      : [
          "Alle Funktionen: Nachhilfe, Förderkurse, Chat und Zertifikat",
          "Keine Werbung, nirgends in der App",
          schule.lizenz === "jaehrlich" ? "Läuft bis Ende September, dann kommt die Rechnung fürs neue Schuljahr" : schule.lizenz === "einmalig" ? "Einmal bezahlt, für immer werbefrei" : "Keine Kosten für eure Schule",
        ]

  // Wie es gerade steht: eine Zeile mit Symbol (nie nur Farbe). Die Rechnungsnummer bricht nie am Bindestrich um.
  let status: { icon: typeof CircleCheck; text: React.ReactNode; klasse: string; rechnung?: Rechnung }
  if (offen) {
    const nummer = <span className="whitespace-nowrap">{offen.nummer}</span>
    const seit = tageZwischen(offen.faelligAm, d.heute)
    status = {
      icon: ueberfaellig ? TriangleAlert : Hourglass,
      text: ueberfaellig ? (
        <>
          Rechnung {nummer} über {euro(summeCent(offen))} ist seit {seit === 1 ? "1 Tag" : `${seit} Tagen`} überfällig (fällig am {datumZahlen(offen.faelligAm)}).
        </>
      ) : (
        <>
          Rechnung {nummer} über {euro(summeCent(offen))} ist offen, zahlbar bis {datumZahlen(offen.faelligAm)}.
        </>
      ),
      klasse: ueberfaellig ? "bg-schlecht/12 text-schlecht-text" : "bg-achtung/15 text-achtung-text",
      rechnung: offen,
    }
  } else if (schule.lizenz === "jaehrlich" && stand.bezahltBis) {
    status = { icon: CircleCheck, text: `Bezahlt bis ${datumZahlen(stand.bezahltBis)}. Die nächste Rechnung kommt im ${monatLang(`${stand.bezahltBis.slice(0, 4)}-09-01`)}.`, klasse: "bg-gut/12 text-gut-text" }
  } else if (schule.lizenz === "einmalig" && stand.bezahltEinmalig?.bezahltAm) {
    status = { icon: CircleCheck, text: `Bezahlt am ${datumZahlen(stand.bezahltEinmalig.bezahltAm)}: dauerhaft werbefrei.`, klasse: "bg-gut/12 text-gut-text" }
  } else if (schule.lizenz === "jaehrlich" || schule.lizenz === "einmalig") {
    status = { icon: Hourglass, text: "Die Rechnung kommt von der Plattform.", klasse: "bg-vertieft text-muted-foreground" }
  } else {
    status = { icon: CircleCheck, text: "Kostenlos: Es gibt nichts zu bezahlen.", klasse: "bg-gut/12 text-gut-text" }
  }

  return (
    <Panel className={className} title="Eure Lizenz" description={s.mitWerbung && !schule.unter14 ? "Legt die Plattform fest. Werbefrei könnt ihr weiter unten anfragen." : "Legt die Plattform fest."}>
      <div className="grid grid-cols-1 gap-5">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className={cn("flex size-14 shrink-0 items-center justify-center rounded-tile shadow-[inset_0_-4px_0_rgb(34_48_63/0.08)] dark:bg-vertieft dark:text-foreground", stufenFarbe[schule.lizenz])}>
            <Icon className="size-6" />
          </span>
          <div className="grid min-w-0 grid-cols-1 gap-1">
            <LizenzBadge stufe={schule.lizenz} />
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-heading text-h1 leading-none whitespace-nowrap">{preisGross[schule.lizenz].betrag}</span>
              <span className="text-small font-bold text-muted-foreground">{preisGross[schule.lizenz].zusatz}</span>
            </p>
          </div>
        </div>

        <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] px-3.5 py-3 text-small font-bold", status.klasse)}>
          <status.icon className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">{status.text}</span>
          {status.rechnung ? (
            <Button size="sm" variant="outline" className="h-10" onClick={() => status.rechnung && onAnsehen(status.rechnung)}>
              <Eye />
              Ansehen
            </Button>
          ) : null}
        </div>

        <ul className="grid grid-cols-1 gap-2 text-small">
          {enthalten.map((t) => (
            <li key={t} className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-px flex size-5 shrink-0 items-center justify-center rounded-[6px] bg-gut/15 text-gut-text">
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              {t}
            </li>
          ))}
        </ul>

        {s.mitWerbung && !schule.unter14 ? (
          <div className="grid grid-cols-1 gap-2 border-t border-linie pt-4">
            <p className="text-label text-muted-foreground uppercase">Gerade im Wechsel auf eurer Startseite</p>
            <p className="text-small">{partner.length ? partner.join(", ") : "Keine Anzeige: Kein Werbe-Bereich ist erlaubt."}</p>
            {warten.length && rotation ? (
              <p className="text-xs text-muted-foreground">
                Je Anzeige wechseln sich höchstens {PARTNER_JE_FLAECHE} Partner ab. {warten.join(" und ")} {warten.length === 1 ? "passt" : "passen"} auch zu euren Bereichen und{" "}
                {warten.length === 1 ? "kommt" : "kommen"} dran, sobald ein Platz frei wird.
              </p>
            ) : null}
            <Button asChild variant="ghost" className="-ml-3 w-fit">
              <Link href="/admin/einstellungen">
                <Settings />
                Werbe-Bereiche ändern
                <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : null}
      </div>
    </Panel>
  )
}

// ---------------------------------------------------------------------------
// Wert der Nachhilfe
// ---------------------------------------------------------------------------

function WertPanel({ d, className }: { d: Daten; className?: string }) {
  const [preis, setPreis] = useState(25)
  const [hops, setHops] = useState(0)
  const w = nachhilfeWert(d)
  // Auf 10 € gerundet: Es ist eine Schätzung, keine Abrechnung
  const wert = Math.round(((w.minuten / 60) * preis) / 10) * 10
  return (
    <Panel className={className} title="Wert der Nachhilfe" description={`Schuljahr ${schuljahrVon(d.heute)}: Was diese Stunden bei privater Nachhilfe ungefähr gekostet hätten`}>
      <div className="grid grid-cols-1 gap-5">
        <div className="flex items-center gap-4">
          <Sparschwein hops={hops} />
          <div className="grid min-w-0 grid-cols-1 gap-1">
            <p className="text-label text-muted-foreground uppercase">Für Familien gespart, geschätzt</p>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-h3 font-bold text-muted-foreground">rund</span>
              <ZaehlZahl wert={wert * 100} format={euro} className="font-heading text-[2.75rem] leading-none font-extrabold tracking-tight tabular-nums sm:text-[3.25rem]" />
            </p>
            <p className="text-small text-muted-foreground">
              {stunden(w.minuten)} Stunden Nachhilfe × {preis} € pro Stunde
            </p>
          </div>
        </div>

        <Feld label="Was kostet eine private Nachhilfestunde ungefähr?" hinweis="Üblich sind etwa 20 bis 35 €. Stell ein, was bei euch in der Gegend passt.">
          {(id) => (
            <div className="flex items-center gap-4">
              <Regler
                id={id}
                wert={preis}
                min={15}
                max={45}
                textWert={`${preis} Euro pro Stunde`}
                farbe="var(--ds-gut-flaeche)"
                onChange={(n) => {
                  setPreis(n)
                  setHops((h) => h + 1)
                }}
              />
              <span className="w-16 shrink-0 text-right font-heading text-h3 tabular-nums">{preis} €</span>
            </div>
          )}
        </Feld>

        <dl className="grid grid-cols-3 gap-2 rounded-tile bg-vertieft/70 p-3 text-center">
          <div className="grid grid-cols-1 content-start gap-0.5">
            <dt className="text-label text-muted-foreground uppercase">Stunden</dt>
            <dd className="font-heading text-h3 tabular-nums">{stunden(w.minuten)}</dd>
          </div>
          <div className="grid grid-cols-1 content-start gap-0.5">
            <dt className="text-label text-muted-foreground uppercase">Tutoren</dt>
            <dd className="font-heading text-h3 tabular-nums">{w.tutoren}</dd>
          </div>
          <div className="grid grid-cols-1 content-start gap-0.5">
            {/* Gezählt sind abgehaltene Einheiten der Förderkurse. Mit weichem Trennstrich: am Handy „Kurs-/einheiten“ */}
            <dt className="text-label text-muted-foreground uppercase">{"Kurs­einheiten"}</dt>
            <dd className="font-heading text-h3 tabular-nums">{w.kursEinheiten}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          Gezählt sind abgeschlossene Nachhilfe-Stunden von Schülerinnen und Schülern in diesem Schuljahr. {w.kursEinheiten ? `Die ${w.kursEinheiten === 1 ? "eine Einheit" : `${w.kursEinheiten} Einheiten`} der Förderkurse halten Lehrpersonen, sie sind nicht eingerechnet. ` : ""}
          Eine Schätzung, z. B. für die Direktion oder den Elternverein.
        </p>
      </div>
    </Panel>
  )
}

// ===== KI START: Sparschwein hüpft =====
// Bei jeder Änderung des Stundenpreises macht das Sparschwein einen kleinen Hüpfer mit Squash & Stretch
// (von den Füßen aus). Beim ersten Zeichnen bleibt es ruhig; bei „weniger Bewegung“ schaltet MotionConfig es ab.
function Sparschwein({ hops }: { hops: number }) {
  return (
    <span aria-hidden="true" className="flex size-16 shrink-0 items-end justify-center rounded-tile bg-minze pb-2.5 text-gut-text shadow-[inset_0_-5px_0_rgb(34_48_63/0.08)] dark:bg-vertieft dark:text-foreground">
      <motion.span
        key={hops}
        className="flex"
        style={{ originY: 1 }}
        initial={hops === 0 ? false : undefined}
        animate={{ y: [0, 1, -9, 0, 0], scaleX: [1, 1.12, 0.92, 1.08, 1], scaleY: [1, 0.86, 1.1, 0.9, 1] }}
        transition={{ duration: 0.5, times: [0, 0.18, 0.5, 0.78, 1], ease: "easeOut" }}
      >
        <PiggyBank className="size-8" />
      </motion.span>
    </span>
  )
}
// ===== KI ENDE: Sparschwein hüpft =====

// ---------------------------------------------------------------------------
// Werbefrei werden: jährlich gegen einmalig
// ---------------------------------------------------------------------------

function WerbefreiPanel({ d, ich, schule, onAnsehen, onZurueckziehen }: { d: Daten; ich: string; schule: Schule; onAnsehen: (r: Rechnung) => void; onZurueckziehen: (r: Rechnung) => void }) {
  const [jahre, setJahre] = useState(3)
  const [frage, setFrage] = useState<{ offen: boolean; stufe: "jaehrlich" | "einmalig"; n: number }>({ offen: false, stufe: "jaehrlich", n: 0 })
  const weniger = useWenigerBewegung()
  const v = vergleich(jahre)
  const anfrage = lizenzStand(d, schule).anfrage
  // Feste Skala bis 10 Jahre: Sonst würde der Balken „einmalig“ beim Schieben mitwandern, obwohl er gleich bleibt
  const skala = LIZENZ_CENT.jaehrlich * 10
  const jahrText = (n: number) => (n === 1 ? "1 Schuljahr" : `${n} Schuljahren`)
  const urteil =
    v.guenstiger === "jaehrlich"
      ? `Bei ${jahrText(jahre)} ist jährlich günstiger: ${euro(v.ersparnis)} weniger als einmalig.`
      : v.guenstiger === "einmalig"
        ? `Bei ${jahrText(jahre)} ist einmalig günstiger: ${euro(v.ersparnis)} gespart.`
        : `Bei ${jahrText(jahre)} kostet beides gleich viel: ${euro(v.einmalig)}.`

  const optionen = [
    { stufe: "jaehrlich" as const, titel: "Jährlich", betrag: euro(LIZENZ_CENT.jaehrlich), zusatz: "pro Schuljahr", text: "Läuft bis Ende September. Jedes Jahr neu entscheiden.", farbe: "var(--fin-jaehrlich)", gesamt: v.jaehrlich },
    { stufe: "einmalig" as const, titel: "Einmalig", betrag: euro(LIZENZ_CENT.einmalig), zusatz: "einmal", text: "Einmal zahlen, dann für immer werbefrei.", farbe: "var(--fin-einmalig)", gesamt: v.einmalig },
  ]

  return (
    <Panel title="Werbefrei werden" description="Ohne Anzeigen auf der Startseite, sonst bleibt alles gleich. Zwei Wege im Vergleich:">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
        <ul className="grid grid-cols-1 content-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {optionen.map((o) => {
            const Icon = stufenSymbol[o.stufe]
            const besser = v.guenstiger === o.stufe
            return (
              <li
                key={o.stufe}
                className={cn(
                  "relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-tile p-4 ring-1 transition-[background-color,box-shadow,transform,--licht] duration-200",
                  // Die günstigere Wahl hebt sich wie ein 3D-Knopf ab (Kante unten), die andere liegt flach
                  besser ? "-translate-y-0.5 bg-card shadow-[0_4px_0_var(--ds-primaer-hell)] ring-2 ring-marke/60" : "bg-vertieft/60 ring-linie"
                )}
              >
                <span aria-hidden="true" className={cn("row-span-3 flex size-11 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground", stufenFarbe[o.stufe])}>
                  <Icon className="size-5" />
                </span>
                <p className="flex flex-wrap items-center gap-x-2 font-heading text-h3">
                  {o.titel}
                  {besser ? (
                    <span className="rounded-[6px] bg-marke-hell px-1.5 py-0.5 font-sans text-xs font-bold text-marke-tief">
                      günstiger bei {jahre} {jahre === 1 ? "Jahr" : "Jahren"}
                    </span>
                  ) : null}
                </p>
                <p className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="font-heading text-h2 whitespace-nowrap">{o.betrag}</span>
                  <span className="text-small font-bold text-muted-foreground">{o.zusatz}</span>
                </p>
                <p className="text-small text-muted-foreground">{o.text}</p>
              </li>
            )
          })}
        </ul>

        <div className="grid grid-cols-1 content-start gap-4">
          <Feld label="Wie lange wollt ihr die App nutzen?">
            {(id) => (
              <div className="flex items-center gap-4">
                <Regler id={id} wert={jahre} min={1} max={10} textWert={jahre === 1 ? "1 Schuljahr" : `${jahre} Schuljahre`} onChange={setJahre} />
                <span className="w-24 shrink-0 text-right font-heading text-h3 tabular-nums">{jahre === 1 ? "1 Jahr" : `${jahre} Jahre`}</span>
              </div>
            )}
          </Feld>

          <ul className="grid grid-cols-1 gap-3" aria-label={`Kosten nach ${jahrText(jahre)}`}>
            {optionen.map((o) => (
              <li key={o.stufe} className="grid grid-cols-[5.5rem_minmax(0,1fr)_4.5rem] items-center gap-3">
                <span className="text-small font-bold">{o.titel}</span>
                <span className="h-3.5" aria-hidden="true">
                  <motion.span
                    className="block h-full rounded-r-[4px]"
                    style={{ background: o.farbe }}
                    initial={false}
                    animate={{ width: `${Math.max(2, (o.gesamt / skala) * 100)}%` }}
                    transition={weniger ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
                  />
                </span>
                <span className="text-right font-heading text-h3 whitespace-nowrap tabular-nums">
                  <ZaehlZahl wert={o.gesamt} format={euro} />
                </span>
              </li>
            ))}
          </ul>

          <p className="rounded-[12px] bg-vertieft/70 px-3.5 py-3 text-small" aria-live="polite">
            <span className="font-bold">{urteil}</span> Gleich teuer sind beide nach {v.gleichBei} Jahren, ab dem {v.gleichBei + 1}. Jahr lohnt sich einmalig.
          </p>
        </div>
      </div>

      <div className="mt-6 border-t border-linie pt-5">
        {anfrage ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-tile bg-lila/60 p-4 dark:bg-lila/40">
            <Send className="size-5 shrink-0 text-marke-tief dark:text-foreground" aria-hidden="true" />
            <p className="min-w-[min(16rem,100%)] flex-1 text-small">
              <span className="font-bold">
                Anfrage gesendet am {datumZahlen(anfrage.datum)}: {anfrage.art === "lizenz-einmalig" ? "werbefrei einmalig" : "werbefrei jährlich"} für {euro(summeCent(anfrage))}
                {anfrage.art === "lizenz-jaehrlich" ? " pro Schuljahr" : ""}.
              </span>{" "}
              Die Plattform stellt um und schickt danach die Rechnung. Bis dahin bleibt alles, wie es ist.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => onAnsehen(anfrage)}>
                Ansehen
              </Button>
              <Button variant="outline" onClick={() => onZurueckziehen(anfrage)}>
                <Undo2 />
                Zurückziehen
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-small text-muted-foreground">Die Plattform bekommt eure Anfrage und stellt danach um. Es fließt kein Geld, bis ihr die Rechnung habt.</p>
            <Button size="lg" onClick={() => setFrage((f) => ({ offen: true, stufe: v.guenstiger === "einmalig" ? "einmalig" : "jaehrlich", n: f.n + 1 }))}>
              <Send />
              Werbefrei anfragen
            </Button>
          </div>
        )}
      </div>

      <AnfrageDialog
        key={frage.n}
        offen={frage.offen}
        start={frage.stufe}
        onOpenChange={(offen) => setFrage((f) => ({ ...f, offen }))}
        onSenden={(stufe) => {
          if (!werbefreiAnfragen(stufe, ich)) return
          setFrage((f) => ({ ...f, offen: false }))
          toast.success("Anfrage gesendet", { description: "Die Plattform bekommt Bescheid. Sobald umgestellt ist, seht ihr hier die Rechnung." })
        }}
      />
    </Panel>
  )
}

function AnfrageDialog({ offen, start, onOpenChange, onSenden }: { offen: boolean; start: "jaehrlich" | "einmalig"; onOpenChange: (o: boolean) => void; onSenden: (stufe: "jaehrlich" | "einmalig") => void }) {
  const [stufe, setStufe] = useState(start)
  const wahl = [
    { key: "jaehrlich" as const, titel: "Jährlich", preis: `${euro(LIZENZ_CENT.jaehrlich)} pro Schuljahr`, text: "Läuft bis Ende September, dann neu" },
    { key: "einmalig" as const, titel: "Einmalig", preis: euro(LIZENZ_CENT.einmalig), text: "Einmal zahlen, dauerhaft werbefrei" },
  ]
  return (
    <Dialog open={offen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Werbefrei anfragen</DialogTitle>
          <DialogDescription>Die Plattform bekommt eure Anfrage, stellt die Lizenz um und schickt dann die Rechnung. Bis dahin bleibt alles, wie es ist.</DialogDescription>
        </DialogHeader>
        <fieldset className="grid grid-cols-1 gap-2">
          <legend className="mb-2 text-label text-muted-foreground uppercase">Welche Lizenz?</legend>
          {wahl.map((w) => {
            const Icon = stufenSymbol[w.key]
            const an = stufe === w.key
            return (
              <label
                key={w.key}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-tile p-3.5 ring-2 transition-colors has-focus-visible:ring-ring",
                  an ? "bg-marke-hell ring-marke/60" : "bg-vertieft/60 ring-transparent hover:bg-vertieft"
                )}
              >
                <input type="radio" name="lizenz-wahl" className="sr-only" checked={an} onChange={() => setStufe(w.key)} />
                <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground", stufenFarbe[w.key])}>
                  <Icon className="size-5" />
                </span>
                <span className="grid min-w-0 flex-1 grid-cols-1">
                  <span className="font-bold">
                    {w.titel}
                    {NBSP}· {w.preis}
                  </span>
                  <span className="text-small text-muted-foreground">{w.text}</span>
                </span>
                <span aria-hidden="true" className={cn("flex size-6 shrink-0 items-center justify-center rounded-[7px] border-2", an ? "border-marke bg-marke text-primary-foreground" : "border-linie")}>
                  {an ? <Check className="size-4" strokeWidth={3} /> : null}
                </span>
              </label>
            )
          })}
        </fieldset>
        <p className="text-xs text-muted-foreground">Im Prototyp fließt kein Geld. Im Protokoll der Verwaltung steht, wer angefragt hat.</p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={() => onSenden(stufe)}>
            <Send />
            Anfrage senden
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
