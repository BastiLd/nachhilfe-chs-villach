"use client"

// Absagen: wer abgesagt hat und ob rechtzeitig. Den Grund sieht die Verwaltung bewusst nicht.

import { useState } from "react"
import Link from "next/link"
import { CalendarCheck, CalendarX, Check, MessageCircle, Percent, TimerOff } from "lucide-react"
import { toast } from "sonner"

import { ListenKopf, nameVon, prozent, useAdmin, Zelle } from "@/components/admin/teile"
import { Hinweis, Leer, Segmente } from "@/components/bausteine"
import { StatTile } from "@/components/dashboard/stat-tile"
import { FachTag, Panel, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { personVon, stornoQuote } from "@/lib/abfragen"
import { nachrichtSenden, unterhaltungMit } from "@/lib/aktionen"
import { datumKurz, monatName, zeitspanne } from "@/lib/dates"
import { cn } from "@/lib/utils"

type Wer = "alle" | "schueler" | "tutor"

const SEITE = 25

// Spalten der Tabellen-Ansicht: Datum · Fach · Tutor und Schüler (untereinander) · Abgesagt von · Zeitpunkt.
// Tutor und Schüler teilen sich eine Spalte, damit die Tabelle schon neben die Seitenleiste eines Laptops passt.
const SPALTEN = "@4xl:grid-cols-[8.5rem_10.5rem_minmax(0,1fr)_8rem_8.5rem]"

export function StornierungenScreen() {
  const { d, ich } = useAdmin()
  const [wer, setWer] = useState<Wer>("alle")
  const [sichtbar, setSichtbar] = useState(SEITE)

  const alle = d.termine.filter((t) => t.status === "storniert").sort((a, b) => (b.datum + b.von).localeCompare(a.datum + a.von))
  const von = (w: "schueler" | "tutor") => alle.filter((t) => t.absage?.von === w)
  const liste = wer === "alle" ? alle : von(wer)
  const gezeigt = liste.slice(0, sichtbar)

  const quote = stornoQuote(d)
  const monat = d.heute.slice(0, 7)
  const imMonat = alle.filter((t) => (t.absage?.am ?? t.datum).slice(0, 7) === monat)
  const kurzfristig = alle.filter((t) => t.absage?.kurzfristig).length
  const frist = d.einstellungen.regeln.absageFristStunden

  // --- Regel der Schule „nach zwei kurzfristigen Absagen“ (Einstellungen): Sie gilt für Schülerinnen und
  // Schüler, die sie vorab in der Hilfe und im Absage-Dialog lesen. Hier wird sie für die Verwaltung greifbar.
  const regel = d.einstellungen.regeln.nachZweiMal
  const jeKopf = new Map<string, number>()
  for (const t of alle) {
    if (t.absage?.kurzfristig && t.absage.von === "schueler") jeKopf.set(t.schuelerId, (jeKopf.get(t.schuelerId) ?? 0) + 1)
  }
  const mehrfach = [...jeKopf].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || nameVon(d, a[0]).localeCompare(nameVon(d, b[0]), "de"))
  // Fester Wortlaut: freundlich, ohne Vorwurf und ohne Platz für Persönliches
  const regelAnfang = "Du hast zweimal kurzfristig abgesagt."
  const regelText =
    regel === "gespraech"
      ? `${regelAnfang} Komm bitte in den nächsten Tagen kurz bei mir vorbei, dann schauen wir gemeinsam, wie es besser klappt. Keine Sorge: Du wirst nicht gesperrt.`
      : `${regelAnfang} Das kann passieren. Sag bitte beim nächsten Mal mindestens ${frist} Stunden vorher ab, damit die andere Seite planen kann.`
  const chatAn = d.einstellungen.module.chat
  const schonGeschrieben = (id: string) => {
    const u = d.unterhaltungen.find((x) => x.teilnehmer.includes(ich) && x.teilnehmer.includes(id))
    return !!u && d.nachrichten.some((n) => n.unterhaltungId === u.id && n.von === ich && n.text.startsWith(regelAnfang))
  }

  return (
    <div className="grid grid-cols-1 gap-klein">
      <section aria-label="Kennzahlen" className="grid grid-cols-1 gap-klein lg:grid-cols-3">
        <StatTile label="Absagequote" value={prozent(quote.quote)} icon={Percent} farbe="rosa" hint={`${quote.abgesagt} von ${quote.faellig} fälligen Terminen`} />
        <StatTile
          label="Diesen Monat"
          value={imMonat.length}
          icon={CalendarX}
          farbe="pfirsich"
          hint={`${monatName(d.heute)} · ${imMonat.filter((t) => t.absage?.von === "schueler").length} von Schülern, ${imMonat.filter((t) => t.absage?.von === "tutor").length} von Tutoren`}
        />
        <StatTile label="Kurzfristig" value={kurzfristig} icon={TimerOff} farbe="butter" hint={`weniger als ${frist} Stunden vor dem Termin`} />
      </section>

      <Hinweis art="datenschutz" titel="Ohne Grund, mit Absicht">
        <p>Den Grund einer Absage sehen nur die beiden Beteiligten. Gründe können auf Gesundheit oder Familie hinweisen. Für die Verwaltung reicht, ob rechtzeitig oder kurzfristig abgesagt wurde.</p>
      </Hinweis>

      <Panel
        title="Zweimal kurzfristig abgesagt"
        description={regel === "gespraech" ? "Regel eurer Schule: Die Verwaltung lädt zu einem kurzen Gespräch ein." : "Regel eurer Schule: Es gibt einen freundlichen Hinweis."}
        action={
          <Button asChild variant="ghost" size="sm" className="h-10">
            <Link href="/admin/einstellungen">Regel ändern</Link>
          </Button>
        }
      >
        {mehrfach.length ? (
          <div className="grid grid-cols-1 gap-3">
            <ul className="grid grid-cols-1 divide-y divide-linie/70">
              {mehrfach.map(([id, n]) => {
                const p = personVon(d, id)
                const gesendet = schonGeschrieben(id)
                return (
                  <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                    <PersonAvatar id={id} size="default" />
                    <div className="grid min-w-0 flex-1 grid-cols-1">
                      <span className="font-bold break-words">{nameVon(d, id)}</span>
                      <span className="text-small text-muted-foreground">
                        {p?.klasse ? `Klasse ${p.klasse} · ` : ""}
                        {n} kurzfristige Absagen
                      </span>
                    </div>
                    {gesendet ? (
                      <span className="inline-flex h-10 items-center gap-1.5 text-small font-bold text-gut-text">
                        <Check className="size-4" aria-hidden="true" />
                        {regel === "gespraech" ? "Angeschrieben" : "Hinweis gesendet"}
                      </span>
                    ) : (
                      <Button
                        variant="outline"
                        disabled={!chatAn || p?.status !== "aktiv"}
                        onClick={() => {
                          nachrichtSenden(unterhaltungMit(ich, id), ich, regelText)
                          toast.success(regel === "gespraech" ? "Einladung zum Gespräch gesendet" : "Hinweis gesendet", { description: `${p?.vorname ?? "Die Person"} liest das bei den Nachrichten.` })
                        }}
                      >
                        <MessageCircle />
                        {regel === "gespraech" ? "Zum Gespräch einladen" : "Hinweis senden"}
                        <span className="sr-only">: {nameVon(d, id)}</span>
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="rounded-tile bg-vertieft/70 px-3 py-2 text-small text-muted-foreground">
              <span className="font-bold text-foreground">Das wird gesendet:</span> „{regelText}“
            </p>
            {chatAn ? null : <p className="text-xs text-muted-foreground">Das Modul „Nachrichten“ ist ausgeschaltet. Sprich die Person bitte direkt an.</p>}
          </div>
        ) : (
          <p className="text-small text-muted-foreground">Im Moment hat niemand zweimal kurzfristig abgesagt. Gezählt werden nur Absagen von Schülerinnen und Schülern, nie die Gründe.</p>
        )}
      </Panel>

      <Segmente
        label="Absagen filtern: wer hat abgesagt"
        aktiv={wer}
        onChange={(w) => {
          setWer(w)
          setSichtbar(SEITE)
        }}
        werte={[
          { key: "alle", label: "Alle", zahl: alle.length },
          { key: "schueler", label: "von Schülern", zahl: von("schueler").length },
          { key: "tutor", label: "von Tutoren", zahl: von("tutor").length },
        ]}
      />

      {liste.length ? (
        <div className="@container rounded-card bg-card shadow-weich ring-1 ring-linie/70">
          <ListenKopf spalten={["Datum", "Fach", "Tutor · Schüler", "Abgesagt von", "Zeitpunkt"]} className={cn("@4xl:grid", SPALTEN)} />
          <ul className="divide-y divide-linie/70">
            {gezeigt.map((t) => {
              const schueler = personVon(d, t.schuelerId)
              const wer = t.absage ? (t.absage.von === "tutor" ? "Tutor" : "Schüler") : "unbekannt"
              return (
                <li key={t.id} className={cn("grid grid-cols-2 gap-x-3 gap-y-3 px-4 py-4 md:px-5 @4xl:items-center @4xl:gap-x-4 @4xl:gap-y-0.5 @4xl:py-3", SPALTEN)}>
                  <div className="col-span-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-2 @4xl:contents">
                    <Zelle label="Datum und Zeit" className="@4xl:col-start-1 @4xl:row-span-2 @4xl:row-start-1">
                      <span className="font-bold whitespace-nowrap">{datumKurz(t.datum)}</span>
                      <span className="text-small whitespace-nowrap text-muted-foreground tabular-nums">{zeitspanne(t.von, t.bis)}</span>
                    </Zelle>
                    <Zelle label="Zeitpunkt der Absage" className="justify-items-start @4xl:col-start-5 @4xl:row-span-2 @4xl:row-start-1">
                      {t.absage ? t.absage.kurzfristig ? <StatusBadge status="offen" label="Kurzfristig" /> : <StatusBadge status="bestaetigt" label="Rechtzeitig" /> : <span className="text-small text-muted-foreground">unbekannt</span>}
                    </Zelle>
                  </div>
                  {/* Als Karte stehen Fach und „abgesagt von“ in einer Zeile, in der Tabelle je in einer Spalte */}
                  <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-2 @4xl:contents">
                    <Zelle label="Fach" className="justify-items-start @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1">
                      <FachTag fach={t.fach} />
                    </Zelle>
                    <Zelle label="Abgesagt von" className="@4xl:col-start-4 @4xl:row-span-2 @4xl:row-start-1">
                      <span className="text-small">
                        <span className="text-muted-foreground @4xl:hidden" aria-hidden="true">
                          {t.absage ? "abgesagt vom " : "abgesagt von: "}
                        </span>
                        <span className="font-bold @4xl:font-medium">{wer}</span>
                      </span>
                    </Zelle>
                  </div>
                  {/* In der Tabelle stehen beide in einer Spalte: oben der Tutor, darunter „mit“ dem Schüler */}
                  <Zelle label="Tutor" labelSichtbar ab="4xl" className="@4xl:col-start-3 @4xl:row-start-1 @4xl:self-end">
                    <span className="text-small font-bold break-words">{nameVon(d, t.tutorId)}</span>
                  </Zelle>
                  <Zelle label="Schüler" labelSichtbar ab="4xl" className="@4xl:col-start-3 @4xl:row-start-2 @4xl:self-start">
                    <span className="text-small break-words">
                      <span className="hidden text-muted-foreground @4xl:inline" aria-hidden="true">
                        mit{" "}
                      </span>
                      <span className="font-bold @4xl:font-medium">{nameVon(d, t.schuelerId)}</span>
                      {schueler?.klasse ? <span className="text-muted-foreground"> · {schueler.klasse}</span> : null}
                    </span>
                  </Zelle>
                </li>
              )
            })}
          </ul>
        </div>
      ) : (
        <Leer icon={CalendarCheck} titel={alle.length ? "Keine Absagen in dieser Auswahl" : "Noch keine Absagen"} text={alle.length ? undefined : "Wird ein bestätigter Termin abgesagt, steht er hier."}>
          {alle.length ? (
            <Button variant="outline" onClick={() => setWer("alle")}>
              Alle anzeigen
            </Button>
          ) : null}
        </Leer>
      )}

      {liste.length > gezeigt.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-small text-muted-foreground">
            {gezeigt.length} von {liste.length} angezeigt
          </p>
          <Button variant="outline" onClick={() => setSichtbar((s) => s + SEITE)}>
            Mehr anzeigen
          </Button>
        </div>
      ) : null}
    </div>
  )
}
