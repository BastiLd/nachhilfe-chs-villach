"use client"

// Gemeldete Nachrichten (nur Verwaltung). Die Verwaltung sieht ausschließlich die EINE gemeldete Nachricht,
// wer sie geschrieben hat, wer gemeldet hat und warum. Der restliche Chat bleibt privat: Wer mehr wissen
// will, schreibt die beiden an und fragt nach.

import { AnimatePresence, motion } from "motion/react"
import { Check, Flag, MessageCircle, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { Leer } from "@/components/bausteine"
import { Panel } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { CHATS_ID, chatBeginnen } from "@/components/screens/nachrichten"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { personVon, vollerName } from "@/lib/abfragen"
import { meldungErledigen } from "@/lib/aktionen"
import { relativeZeit } from "@/lib/dates"

export function GemeldeteNachrichten() {
  const { ich, daten: d } = useAnsicht()
  const ruhig = useWenigerBewegung()
  const offene = d.meldungen.filter((m) => m.status === "offen").sort((a, b) => b.am.localeCompare(a.am))

  return (
    <Panel
      title="Gemeldete Nachrichten"
      description="Du siehst nur die gemeldete Nachricht, nie den restlichen Chat."
      action={
        offene.length ? (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-achtung/15 px-2.5 text-small font-bold text-achtung-text">
            <Flag className="size-3.5" aria-hidden="true" />
            {offene.length} offen
          </span>
        ) : null
      }
    >
      {offene.length === 0 ? (
        <Leer icon={ShieldCheck} titel="Keine Meldungen" text="Wenn jemand eine Nachricht meldet, erscheint sie hier zur Prüfung." className="py-8" />
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          <AnimatePresence initial={false}>
            {offene.map((m) => {
              const n = d.nachrichten.find((x) => x.id === m.nachrichtId)
              const absender = n ? personVon(d, n.von) : undefined
              const melder = personVon(d, m.von)
              const inhalt = !n ? null : n.vorschlag ? "Terminvorschlag (ohne Text)" : n.text || (n.datei ? `Datei: ${n.datei}` : "")
              // Sich selbst schreibt man nicht an
              const anschreiben = [...new Set([n?.von, m.von])].filter((id): id is string => !!id && id !== ich && !!personVon(d, id))
              return (
                <motion.li
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/60 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start"
                >
                  <div className="grid min-w-0 grid-cols-1 gap-3">
                    <div className="flex items-start gap-3">
                      {absender ? <PersonAvatar id={absender.id} size="sm" /> : null}
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                        <p className="text-small">
                          <span className="text-muted-foreground">Geschrieben von </span>
                          <span className="font-bold">{absender ? vollerName(absender) : "Unbekannt"}</span>
                          {absender?.klasse ? <span className="text-muted-foreground"> · {absender.klasse}</span> : null}
                          {n ? <span className="text-muted-foreground"> · {relativeZeit(n.zeit, d.heute)}</span> : null}
                        </p>
                        {inhalt ? (
                          <blockquote className="rounded-[14px] rounded-tl-[6px] bg-card px-3.5 py-2 shadow-weich ring-1 ring-linie/70 [overflow-wrap:anywhere] whitespace-pre-wrap">{inhalt}</blockquote>
                        ) : (
                          <p className="text-small text-muted-foreground">Die Nachricht gibt es nicht mehr.</p>
                        )}
                      </div>
                    </div>
                    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-small">
                      <div className="flex gap-1.5">
                        <dt className="text-muted-foreground">Grund:</dt>
                        <dd className="font-bold">{m.grund}</dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="text-muted-foreground">Gemeldet von:</dt>
                        <dd className="font-bold">
                          {vollerName(melder)}
                          {melder?.klasse ? `, ${melder.klasse}` : ""}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt className="text-muted-foreground">Gemeldet:</dt>
                        <dd className="font-bold">{relativeZeit(m.am, d.heute)}</dd>
                      </div>
                    </dl>
                  </div>
                  <div className="flex flex-wrap gap-2 md:flex-col">
                    <Button
                      variant="outline"
                      // Ohne Chat-Modul gibt es nichts zu öffnen
                      disabled={anschreiben.length === 0 || !d.einstellungen.module.chat}
                      onClick={() => {
                        // Die Chats werden hier angelegt; danach öffnet die Adresse den ersten davon
                        for (const id of anschreiben) chatBeginnen(ich, id)
                        window.history.pushState(null, "", `?mit=${encodeURIComponent(anschreiben[0])}`)
                        // Der Chat steht weiter unten auf der Seite: dorthin rollen, sonst sieht man nicht, dass er offen ist.
                        // Am Handy liegt der offene Chat ohnehin über der ganzen Seite, da bleibt sie, wo sie ist.
                        // (Next hält besuchte Seiten verborgen im Dokument: die sichtbare Chat-Karte nehmen)
                        if (!window.matchMedia("(max-width: 767px)").matches) {
                          requestAnimationFrame(() =>
                            Array.from(document.querySelectorAll<HTMLElement>(`#${CHATS_ID}`))
                              .find((el) => el.getClientRects().length > 0)
                              ?.scrollIntoView({ block: "start", behavior: ruhig ? "auto" : "smooth" })
                          )
                        }
                        toast(`Chat mit ${vollerName(personVon(d, anschreiben[0]))} geöffnet`, {
                          description: anschreiben.length > 1 ? `Den Chat mit ${vollerName(personVon(d, anschreiben[1]))} findest du in deiner Liste.` : undefined,
                        })
                      }}
                    >
                      <MessageCircle />
                      {anschreiben.length > 1 ? "Beide anschreiben" : "Anschreiben"}
                    </Button>
                    <Button
                      variant="success"
                      onClick={() => {
                        meldungErledigen(m.id, ich)
                        toast.success("Meldung erledigt", { description: "Der Vorgang steht im Protokoll." })
                      }}
                    >
                      <Check />
                      Erledigt
                    </Button>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  )
}
