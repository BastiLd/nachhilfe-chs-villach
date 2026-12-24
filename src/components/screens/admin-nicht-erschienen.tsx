"use client"

// Klärungsfälle: Tutor und Schüler melden Unterschiedliches, die Verwaltung entscheidet.
// Nur hier, im offenen Fall, sind bei Online-Terminen die Minuten im Session-Raum zu sehen.

import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { CircleAlert, CircleCheck, Mail, MapPin, MessageCircle, Video } from "lucide-react"
import { toast } from "sonner"

import { nameVon, ortText, useAbgang, useAdmin, useZiel, type Abgang } from "@/components/admin/teile"
import { Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { Button } from "@/components/ui/button"
import { dauer, personVon } from "@/lib/abfragen"
import { fallKlaeren, fallRueckfrage } from "@/lib/aktionen"
import { datumKurz, dauerText, relativeZeit, zeitspanne } from "@/lib/dates"
import type { Daten, Klaerungsfall, Rueckmeldung, Termin } from "@/lib/modell"

type Entscheidung = "stattgefunden" | "ausgefallen"

/** Schild zur Rückmeldung einer Seite: Farbe und Text kommen aus dem Wert, nicht aus einem Wortlaut */
function AntwortSchild({ wert }: { wert: Rueckmeldung }) {
  if (wert === "ja") return <StatusBadge status="bestaetigt" label="Hat stattgefunden" />
  if (wert === "nein") return <StatusBadge status="abgelehnt" label="Hat nicht stattgefunden" />
  return <StatusBadge status="offen" label="Noch keine Rückmeldung" />
}

export function NichtErschienenScreen() {
  const { d, ich } = useAdmin()
  const mitTermin = d.faelle.flatMap((f) => {
    const t = d.termine.find((x) => x.id === f.terminId)
    return t ? [{ f, t }] : []
  })
  const offen = mitTermin.filter((e) => e.f.status === "offen").sort((a, b) => a.t.datum.localeCompare(b.t.datum))
  const geklaert = mitTermin.filter((e) => e.f.status === "geklaert").sort((a, b) => (b.f.entschiedenAm ?? "").localeCompare(a.f.entschiedenAm ?? ""))

  const frage = useZiel<{ fallId: string; entscheidung: Entscheidung }>()
  // Hier und nicht in der Karte: Eine Karte, die geht, behält die Eigenschaften vom letzten Zeichnen als Teil der Liste
  const abgang = useAbgang({ opacity: 0, scale: 0.96 })
  const ziel = mitTermin.find((e) => e.f.id === frage.ziel?.fallId)
  const zaehlt = frage.ziel?.entscheidung === "stattgefunden"

  return (
    <div className="grid grid-cols-1 gap-gross">
      {offen.length ? (
        <ul className="relative grid grid-cols-1 gap-klein">
          <AnimatePresence mode="popLayout" initial={false}>
            {offen.map(({ f, t }) => (
              <FallKarte
                key={f.id}
                d={d}
                f={f}
                t={t}
                onEntscheiden={(entscheidung) => frage.oeffnen({ fallId: f.id, entscheidung })}
                abgang={abgang}
                chatAn={d.einstellungen.module.chat}
                onAnschreiben={() => {
                  fallRueckfrage(f.id, ich)
                  toast.success("Beide angeschrieben", { description: "Die Antworten kommen bei deinen Nachrichten an." })
                }}
              />
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <Leer icon={CircleCheck} titel="Alle Fälle geklärt" text="Wenn Tutor und Schüler zu einem Termin Unterschiedliches melden, erscheint er hier." className="border-gut/40 bg-gut/5" />
      )}

      {geklaert.length ? (
        <section className="grid grid-cols-1 gap-3">
          <h2 className="font-heading text-h2">Geklärt</h2>
          <ul className="grid grid-cols-1 divide-y divide-linie/70 rounded-card bg-card px-5 shadow-weich ring-1 ring-linie/70 md:px-6">
            {geklaert.map(({ f, t }) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
                <div className="grid min-w-0 grid-cols-1 gap-0.5">
                  <span className="font-bold">
                    {t.fach} · {datumKurz(t.datum)}
                  </span>
                  <span className="text-small text-muted-foreground">
                    {nameVon(d, t.tutorId)} und {nameVon(d, t.schuelerId)}
                    {f.entschiedenAm ? ` · entschieden ${relativeZeit(f.entschiedenAm, d.heute)}` : ""}
                  </span>
                </div>
                {f.entscheidung === "stattgefunden" ? <StatusBadge status="bestaetigt" label="Gilt als stattgefunden" /> : <StatusBadge status="ausgefallen" label="Gilt als nicht stattgefunden" />}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Rueckfrage
        open={frage.offen}
        onOpenChange={frage.setOffen}
        titel={zaehlt ? "Gilt als stattgefunden?" : "Gilt als nicht stattgefunden?"}
        text={
          ziel
            ? zaehlt
              ? `Die Stunde zählt für ${nameVon(d, ziel.t.tutorId)} (${dauerText(dauer(ziel.t))}). Beide bekommen Bescheid. Die Entscheidung steht im Protokoll und lässt sich nicht zurücknehmen.`
              : `Die Stunde zählt nicht für ${nameVon(d, ziel.t.tutorId)}. Beide bekommen Bescheid. Die Entscheidung steht im Protokoll und lässt sich nicht zurücknehmen.`
            : undefined
        }
        bestaetigen={zaehlt ? "Ja, hat stattgefunden" : "Ja, nicht stattgefunden"}
        onBestaetigen={() => {
          if (!frage.ziel) return
          fallKlaeren(frage.ziel.fallId, frage.ziel.entscheidung, ich)
          toast.success("Fall geklärt", { description: zaehlt ? "Gilt als stattgefunden, die Stunde zählt." : "Gilt als nicht stattgefunden." })
        }}
      />
    </div>
  )
}

function FallKarte({
  d,
  f,
  t,
  onEntscheiden,
  onAnschreiben,
  abgang,
  chatAn,
  ref,
}: {
  d: Daten
  f: Klaerungsfall
  t: Termin
  onEntscheiden: (e: Entscheidung) => void
  onAnschreiben: () => void
  abgang: Abgang
  /** Modul „Nachrichten“ der Schule: Ohne Chat kann die Verwaltung niemanden anschreiben */
  chatAn: boolean
  ref?: React.Ref<HTMLLIElement>
}) {
  const minuten = dauer(t)
  const worum = `${t.fach}, ${datumKurz(t.datum)}`
  const seiten = [
    { rolle: "Tutor", id: t.tutorId, antwort: t.rueckmeldungTutor, imRaum: t.raumMinuten?.tutor },
    { rolle: "Schüler", id: t.schuelerId, antwort: t.rueckmeldungSchueler, imRaum: t.raumMinuten?.schueler },
  ]
  return (
    <motion.li
      ref={ref}
      layout="position"
      exit={abgang}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="grid grid-cols-1 gap-5 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-rosa text-[#a3304f] dark:bg-vertieft dark:text-foreground">
          <CircleAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="grid min-w-0 grid-cols-1 gap-1">
          <h2 className="font-heading text-h3 md:text-h2">
            {t.fach} · {datumKurz(t.datum)}
          </h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground">
            <span className="tabular-nums">
              {zeitspanne(t.von, t.bis)} ({dauerText(minuten)})
            </span>
            <span className="inline-flex items-center gap-1.5">
              {t.ort === "online" ? <Video className="size-4" aria-hidden="true" /> : <MapPin className="size-4" aria-hidden="true" />}
              {ortText(t)}
            </span>
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-label="Rückmeldungen beider Seiten">
        {seiten.map((s) => {
          const p = personVon(d, s.id)
          return (
            // Name und Schild stehen untereinander: So verdeckt das Schild am Handy nie den Namen
            <li key={s.rolle} className="grid grid-cols-1 content-start gap-3 rounded-tile bg-vertieft/50 p-4">
              <div className="flex items-center gap-3">
                <PersonAvatar id={s.id} size="lg" />
                <div className="grid min-w-0 grid-cols-1 gap-0.5">
                  <span className="text-label text-muted-foreground uppercase">{s.rolle}</span>
                  <span className="font-bold break-words">{nameVon(d, s.id)}</span>
                  {p?.klasse ? <span className="text-small text-muted-foreground">Klasse {p.klasse}</span> : null}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-small text-muted-foreground">meldet:</span>
                <AntwortSchild wert={s.antwort} />
              </div>
            </li>
          )
        })}
      </ul>

      {t.ort === "online" ? (
        t.raumMinuten ? (
          <div className="grid grid-cols-1 gap-3 rounded-tile bg-himmel/60 p-4">
            <p className="flex items-center gap-2 font-bold">
              <Video className="size-5 shrink-0 text-[#1f5d99] dark:text-foreground" aria-hidden="true" />
              Zeit im Online-Raum
            </p>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {seiten.map((s) => (
                <div key={s.rolle} className="grid grid-cols-1 gap-1.5">
                  <dt className="text-small">
                    {s.rolle}: <span className="font-bold tabular-nums">{s.imRaum ?? 0} min</span> <span className="text-foreground/80">von {minuten} min</span>
                  </dt>
                  <dd className="h-2.5 overflow-hidden rounded-[5px] bg-card" aria-hidden="true">
                    <span className="waechst block h-full rounded-[5px] bg-marke" style={{ width: `${Math.min(100, Math.round(((s.imRaum ?? 0) / Math.max(minuten, 1)) * 100))}%` }} />
                  </dd>
                </div>
              ))}
            </dl>
            {/* Auf dem hellblauen Grund wäre das übliche Grau zu blass */}
            <p className="text-xs text-foreground/80">Nur für diese Klärung sichtbar, wird 14 Tage nach dem Termin gelöscht.</p>
          </div>
        ) : (
          <Hinweis>
            <p>Zu diesem Online-Termin gibt es keine Zeiten aus dem Raum mehr. Frag am besten bei beiden nach.</p>
          </Hinweis>
        )
      ) : (
        <Hinweis>
          <p>Bei Terminen vor Ort wird nichts aufgezeichnet. Wenn du unsicher bist, frag bei beiden nach.</p>
        </Hinweis>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Button variant="success" onClick={() => onEntscheiden("stattgefunden")}>
          Gilt als stattgefunden
          <span className="sr-only">: {worum}</span>
        </Button>
        <Button variant="outline" onClick={() => onEntscheiden("ausgefallen")}>
          Gilt als nicht stattgefunden
          <span className="sr-only">: {worum}</span>
        </Button>
        {f.rueckfrageAm ? (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted-foreground sm:ml-auto">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-4" aria-hidden="true" />
              Rückfrage gesendet {relativeZeit(f.rueckfrageAm, d.heute)}
            </span>
            <Link href="/admin/nachrichten" className="inline-flex min-h-10 items-center gap-1.5 rounded-[8px] font-bold text-marke underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
              <MessageCircle className="size-4" aria-hidden="true" />
              Antworten lesen
            </Link>
          </p>
        ) : chatAn ? (
          <Button variant="ghost" className="sm:ml-auto" onClick={onAnschreiben}>
            <Mail />
            Beide anschreiben
            <span className="sr-only">: {worum}</span>
          </Button>
        ) : (
          <p className="text-small text-muted-foreground sm:ml-auto sm:max-w-64 sm:text-right">Nachrichten sind ausgeschaltet: Frag bitte persönlich nach.</p>
        )}
      </div>
    </motion.li>
  )
}
