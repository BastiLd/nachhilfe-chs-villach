"use client"

// Meine Sessions: alles, was bei mir als Tutorin oder Tutor ansteht. Reihenfolge nach Dringlichkeit:
// neue Anfragen, offene Rückmeldungen, eigene Vorschläge, bestätigte Termine, Vergangenes.

import { useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import {
  CalendarCheck,
  CalendarClock,
  CalendarX,
  Check,
  CircleHelp,
  Clock,
  DoorOpen,
  History,
  Hourglass,
  Inbox,
  MapPin,
  MessageCircle,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  Undo2,
  Video,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage } from "@/components/bausteine"
import { jubeln } from "@/components/bewegung/jubel"
import { DatumBlock, FachTag, Panel, StatusBadge, type StatusArt } from "@/components/ds"
import { FensterKopf } from "@/components/fenster-kopf"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { anfragenAn, dauer, elternOkOffen, istBelegt, istVorbei, klasseFuer, nameFuer, profilVon, rueckmeldungOffen, termineAls, termineVon, vornameVon } from "@/lib/abfragen"
import { gegenvorschlagMachen, istKurzfristig, rueckmeldungGeben, terminAblehnen, terminAbsagen, terminBestaetigen, terminRaumSetzen } from "@/lib/aktionen"
import {
  datumKurz,
  dauerText,
  minutenZwischen,
  relativeZeit,
  schultag,
  stundenText,
  tageZwischen,
  wochentagLang,
  wochentagNr,
  zeitspanne,
  type ISODatum,
  type Uhrzeit,
} from "@/lib/dates"
import { absageGruende, type AbsageGrund, type Daten, type Termin, type Wochentag } from "@/lib/modell"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Kleine Helfer
// ---------------------------------------------------------------------------

/** „Heute“, „Morgen“ oder das Datum mit Wochentag: bei Terminen soll der Tag eindeutig sein */
function tagText(datum: ISODatum, heute: ISODatum) {
  const abstand = tageZwischen(heute, datum)
  if (abstand === 0) return `Heute, ${datumKurz(datum)}`
  if (abstand === 1) return `Morgen, ${datumKurz(datum)}`
  return datumKurz(datum)
}

function ortText(t: Termin) {
  if (t.ort === "online") return "Online im Session-Raum"
  return t.raum ? `Vor Ort · ${t.raum}` : "Vor Ort · Raum noch offen"
}

/** Zustand für einen Dialog, der sich auf einen Eintrag bezieht. Der Eintrag bleibt beim Schließen stehen,
 *  damit der Dialog nicht leer ausblendet; `nr` zählt mit, damit Eingaben bei jedem Öffnen neu beginnen. */
function useZiel<T>() {
  const [zustand, setZustand] = useState<{ ziel: T | null; offen: boolean; nr: number }>({ ziel: null, offen: false, nr: 0 })
  return {
    ...zustand,
    oeffnen: (ziel: T) => setZustand((alt) => ({ ziel, offen: true, nr: alt.nr + 1 })),
    setOffen: (offen: boolean) => setZustand((alt) => ({ ...alt, offen })),
  }
}

// ---------------------------------------------------------------------------
// Freie Zeiten für „Andere Zeit vorschlagen“
// ---------------------------------------------------------------------------

type Slot = { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit }

const tagKurz: Wochentag[] = ["Mo", "Di", "Mi", "Do", "Fr"]
const inMinuten = (z: Uhrzeit) => minutenZwischen("00:00", z)
const alsUhrzeit = (min: number): Uhrzeit => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`

/**
 * Freie Zeiten aus dem eigenen Tutor-Profil für die nächsten 10 Schultage (ab morgen), in der Länge
 * des angefragten Termins und ohne alles, was schon belegt oder von mir vorgeschlagen ist.
 */
function freieSlots(d: Daten, ich: string, termin: Termin) {
  const zeiten = profilVon(d, ich)?.freieZeiten ?? []
  const laenge = dauer(termin)
  const eigene = termineVon(d, ich)
  const schonVorgeschlagen = (s: Slot) =>
    eigene.some((t) => t.id !== termin.id && t.status === "gegenvorschlag" && t.gegenvorschlag?.datum === s.datum && t.gegenvorschlag.von < s.bis && s.von < t.gegenvorschlag.bis)

  const tage: ISODatum[] = []
  for (let n = 0; tage.length < 10 && n < 12; n++) {
    const tag = schultag(d.heute, n)
    if (tag > d.heute) tage.push(tag)
  }

  return tage
    .map((datum) => {
      const slots: Slot[] = []
      for (const z of zeiten) {
        if (z.tag !== tagKurz[wochentagNr(datum) - 1]) continue
        for (let start = inMinuten(z.von); start + laenge <= inMinuten(z.bis); start += 30) {
          const s: Slot = { datum, von: alsUhrzeit(start), bis: alsUhrzeit(start + laenge) }
          // Die angefragte Zeit selbst ist kein „anderer“ Vorschlag
          if (datum === termin.datum && s.von === termin.von) continue
          if (istBelegt(d, ich, datum, s.von, s.bis, termin.id) || schonVorgeschlagen(s)) continue
          if (!slots.some((x) => x.von === s.von)) slots.push(s)
        }
      }
      return { datum, slots: slots.sort((a, b) => a.von.localeCompare(b.von)) }
    })
    .filter((t) => t.slots.length > 0)
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export function SessionsScreen() {
  const { ich, daten: d } = useAnsicht()
  const [alleVergangenen, setAlleVergangenen] = useState(false)
  const [grund, setGrund] = useState<AbsageGrund | null>(null)
  const raumDialog = useZiel<{ termin: Termin; art: "bestaetigen" | "raum" }>()
  const vorschlagDialog = useZiel<Termin>()
  const ablehnen = useZiel<{ termin: Termin; art: "ablehnen" | "zurueckziehen" }>()
  const absagen = useZiel<{ termin: Termin; kurzfristig: boolean }>()
  const nein = useZiel<Termin>()

  const gesperrt = elternOkOffen(d, ich)
  const mitChat = d.einstellungen.module.chat
  const mitOnline = d.einstellungen.module.online
  const frist = d.einstellungen.regeln.absageFristStunden

  const alle = termineAls(d, ich, "tutor")
  const anfragen = anfragenAn(d, ich)
  const wartet = alle.filter((t) => t.status === "gegenvorschlag" && !istVorbei(t, d.heute))
  const bestaetigt = alle.filter((t) => t.status === "bestaetigt" && !istVorbei(t, d.heute))
  const rueckmeldungen = rueckmeldungOffen(d, ich, "tutor")
  // Alles, was vorbei oder erledigt ist; neueste zuerst
  const vergangen = alle.filter((t) => !anfragen.includes(t) && !wartet.includes(t) && !bestaetigt.includes(t) && !rueckmeldungen.includes(t)).reverse()
  const gezeigt = alleVergangenen ? vergangen : vergangen.slice(0, 6)

  // Räume, die ich schon einmal eingetragen habe, als Vorschlag zum Antippen
  const meineRaeume = [...new Set(alle.map((t) => t.raum).filter((r): r is string => !!r))].slice(0, 4)

  const name = (t: Termin) => nameFuer(d, t.schuelerId, ich)
  const vorname = (t: Termin) => vornameVon(d, t.schuelerId)
  const ueberschneidet = (t: Termin) => termineVon(d, ich).some((x) => x.id !== t.id && x.status === "bestaetigt" && x.datum === t.datum && x.von < t.bis && t.von < x.bis)

  function bestaetige(t: Termin, raum?: string) {
    terminBestaetigen(t.id, raum)
    toast.success(`Termin mit ${vorname(t)} bestätigt`, { description: `${tagText(t.datum, d.heute)}, ${zeitspanne(t.von, t.bis)}. Er steht jetzt bei euch beiden im Kalender.` })
  }

  function melde(t: Termin, wert: "ja" | "nein") {
    const andere = t.rueckmeldungSchueler
    rueckmeldungGeben(t.id, "tutor", wert)
    if (andere === "offen") {
      toast.success("Danke für deine Rückmeldung", { description: `Sobald auch ${vorname(t)} geantwortet hat, ist der Termin erledigt.` })
    } else if (andere !== wert) {
      toast.info("Eure Antworten sind verschieden", { description: "Die Verwaltung sieht sich das an und meldet sich bei euch beiden." })
    } else if (wert === "ja") {
      jubeln()
      toast.success("Termin abgeschlossen", { description: `${stundenText(dauer(t))} Stunden zählen jetzt für dein Zertifikat.` })
    } else {
      toast.success("Als nicht stattgefunden vermerkt", { description: "Für diesen Termin werden keine Stunden gezählt." })
    }
  }

  /** Status-Schild für die Liste „Vergangene Termine“ */
  function vergangenStatus(t: Termin): { status: StatusArt; label?: string } {
    if (t.status === "storniert") return { status: "storniert", label: t.absage?.von === "tutor" ? "Von dir abgesagt" : `Von ${vorname(t)} abgesagt` }
    if (t.status === "abgelehnt") return { status: "abgelehnt" }
    if (t.status === "abgeschlossen" || t.status === "ausgefallen") return { status: t.status }
    if (t.status === "bestaetigt") {
      const klaerung = d.faelle.some((f) => f.terminId === t.id && f.status === "offen")
      return klaerung ? { status: "rueckfrage", label: "Wird geklärt" } : { status: "offen", label: `Wartet auf ${vorname(t)}` }
    }
    // Anfrage, die bis zum Termin niemand beantwortet hat
    return { status: "pausiert", label: "Verfallen" }
  }

  const nachrichtKnopf = (t: Termin, mitText: boolean) =>
    !mitChat ? null : gesperrt ? (
      <Button variant="outline" size={mitText ? "default" : "icon"} disabled aria-label={mitText ? undefined : `Nachricht an ${name(t)}`}>
        <MessageCircle />
        {mitText ? "Nachricht" : null}
      </Button>
    ) : (
      <Button asChild variant="outline" size={mitText ? "default" : "icon"}>
        <Link href={`/nachrichten?mit=${encodeURIComponent(t.schuelerId)}`} aria-label={mitText ? undefined : `Nachricht an ${name(t)}`}>
          <MessageCircle />
          {mitText ? "Nachricht" : null}
        </Link>
      </Button>
    )

  return (
    <div className="grid grid-cols-1 gap-gross">
      {gesperrt ? (
        <Hinweis art="achtung" titel="Wir brauchen noch das Okay deiner Eltern">
          <p>Du kannst dir alles ansehen. Bestätigen, Vorschlagen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
        </Hinweis>
      ) : null}

      {/* ---------- Neue Anfragen ---------- */}
      <section aria-labelledby="sessions-anfragen" className="grid grid-cols-1 gap-4">
        <div className="grid grid-cols-1 gap-0.5">
          <h2 id="sessions-anfragen" className="flex items-center gap-2 font-heading text-h2">
            Neue Anfragen
            <AnimatePresence initial={false} mode="popLayout">
              {anfragen.length ? (
                <motion.span
                  key={anfragen.length}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 26 }}
                  className="inline-flex h-6 min-w-6 items-center justify-center rounded-[8px] bg-gefahr px-1.5 font-sans text-small font-bold text-white tabular-nums"
                >
                  {anfragen.length}
                  <span className="sr-only"> offen</span>
                </motion.span>
              ) : null}
            </AnimatePresence>
          </h2>
          <p className="text-small text-muted-foreground">Sag zu, schlag eine andere Zeit vor oder lehn ab. Die andere Person bekommt sofort Bescheid.</p>
        </div>

        {anfragen.length ? (
          <ul className="relative grid grid-cols-1 gap-klein lg:grid-cols-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {anfragen.map((t) => {
                const klasse = klasseFuer(d, t.schuelerId, ich)
                return (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="grid grid-cols-1 content-start gap-4 rounded-card bg-card p-4 shadow-weich ring-2 ring-achtung/45 sm:p-5"
                  >
                    <div className="flex items-start gap-3">
                      <PersonAvatar id={t.schuelerId} size="lg" />
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5">
                        <p className="font-heading text-h3 break-words">
                          {name(t)}
                          {klasse ? <span className="font-sans text-small font-medium text-muted-foreground"> · {klasse}</span> : null}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <FachTag fach={t.fach} />
                          <span className="text-xs text-muted-foreground">angefragt {relativeZeit(t.angefragtAm, d.heute)}</span>
                        </div>
                      </div>
                    </div>

                    <WannWo t={t} heute={d.heute} />

                    {t.thema ? (
                      <div className="rounded-[12px] bg-vertieft px-3 py-2.5">
                        <p className="text-label text-muted-foreground uppercase">Worum es geht</p>
                        <p className="text-small break-words">„{t.thema}“</p>
                      </div>
                    ) : null}

                    {ueberschneidet(t) ? (
                      <p className="flex items-start gap-2 text-small font-bold text-achtung-text">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        Zu dieser Zeit hast du schon einen bestätigten Termin.
                      </p>
                    ) : null}

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="success"
                        className="col-span-2"
                        disabled={gesperrt}
                        onClick={() => (t.ort === "vor-ort" ? raumDialog.oeffnen({ termin: t, art: "bestaetigen" }) : bestaetige(t))}
                      >
                        <Check />
                        Bestätigen
                      </Button>
                      <Button variant="outline" className="col-span-2" disabled={gesperrt} onClick={() => vorschlagDialog.oeffnen(t)}>
                        <CalendarClock />
                        Andere Zeit vorschlagen
                      </Button>
                      <Button variant="outline" className={cn(!mitChat && "col-span-2")} onClick={() => ablehnen.oeffnen({ termin: t, art: "ablehnen" })}>
                        <X />
                        Ablehnen
                      </Button>
                      {nachrichtKnopf(t, true)}
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <Leer icon={Inbox} titel="Keine offenen Anfragen" text="Neue Anfragen erscheinen hier und bei der Glocke oben." klein />
        )}
      </section>

      {/* ---------- Rückmeldung und eigene Vorschläge ---------- */}
      <div className="grid grid-cols-1 gap-gross lg:grid-cols-2">
        <Panel
          title="Hat es stattgefunden?"
          description="Ihr meldet beide, erst dann zählen die Stunden fürs Zertifikat. Sagt ihr Verschiedenes, klärt das die Verwaltung und fragt bei euch nach."
        >
          {rueckmeldungen.length ? (
            <ul className="relative grid grid-cols-1 gap-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {rueckmeldungen.map((t) => (
                  <motion.li
                    key={t.id}
                    layout
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <PersonAvatar id={t.schuelerId} />
                      <div className="grid min-w-0 grid-cols-1 gap-0.5">
                        <p className="font-bold break-words">
                          {t.fach} mit {name(t)}
                        </p>
                        <p className="text-small text-muted-foreground">
                          {datumKurz(t.datum)}, {zeitspanne(t.von, t.bis)} · {dauerText(dauer(t))}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="success" onClick={() => melde(t, "ja")}>
                        <ThumbsUp />
                        Ja
                      </Button>
                      <Button variant="outline" onClick={() => nein.oeffnen(t)}>
                        <ThumbsDown />
                        Nein
                      </Button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <Leer icon={CircleHelp} titel="Nichts offen" text="Nach jedem Termin fragen wir dich hier kurz, ob er stattgefunden hat." klein gut />
          )}
        </Panel>

        <Panel title="Wartet auf Antwort" description="Du hast eine andere Zeit vorgeschlagen. Der Termin steht erst fest, wenn die andere Person zusagt.">
          {wartet.length ? (
            <ul className="relative grid grid-cols-1 gap-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {wartet.map((t) => (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18 } }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-4"
                  >
                    <div className="flex items-center gap-3">
                      <PersonAvatar id={t.schuelerId} />
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                        <p className="font-bold break-words">{name(t)}</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <FachTag fach={t.fach} />
                          <StatusBadge status="gegenvorschlag" label="Wartet auf Antwort" />
                        </div>
                      </div>
                    </div>
                    <dl className="grid grid-cols-1 gap-1.5 text-small">
                      <div className="flex flex-wrap gap-x-2">
                        <dt className="font-bold">Dein Vorschlag:</dt>
                        <dd className="tabular-nums">
                          {t.gegenvorschlag ? `${tagText(t.gegenvorschlag.datum, d.heute)}, ${zeitspanne(t.gegenvorschlag.von, t.gegenvorschlag.bis)}` : "noch offen"}
                        </dd>
                      </div>
                      <div className="flex flex-wrap gap-x-2 text-muted-foreground">
                        <dt>Angefragt war:</dt>
                        <dd className="tabular-nums">
                          {datumKurz(t.datum)}, {zeitspanne(t.von, t.bis)}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => ablehnen.oeffnen({ termin: t, art: "zurueckziehen" })}>
                        <Undo2 />
                        Zurückziehen
                      </Button>
                      {nachrichtKnopf(t, false)}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <Leer icon={Hourglass} titel="Keine offenen Vorschläge" text="Passt dir eine angefragte Zeit nicht, schlag einfach eine andere vor. Sie steht dann hier." klein />
          )}
        </Panel>
      </div>

      {/* ---------- Bestätigte Termine ---------- */}
      <Panel title="Bestätigte Termine" description="Deine nächsten Stunden als Tutorin oder Tutor.">
        {bestaetigt.length ? (
          // @container: Ob die Knöpfe neben den Termin passen, hängt von der Breite der Liste ab, nicht vom Fenster
          // (am Tablet nimmt die Seitenleiste ein Drittel weg).
          <ul className="@container relative grid grid-cols-1 gap-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {bestaetigt.map((t) => {
                const klasse = klasseFuer(d, t.schuelerId, ich)
                const heuteOnline = t.ort === "online" && t.datum === d.heute && mitOnline
                return (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="flex flex-col gap-3 rounded-tile p-2 transition-colors hover:bg-vertieft/60 @2xl:flex-row @2xl:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                      <DatumBlock datum={t.datum} />
                      <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <FachTag fach={t.fach} />
                          <StatusBadge status="bestaetigt" />
                        </div>
                        <p className="font-bold break-words">
                          mit {name(t)}
                          {klasse ? <span className="font-medium text-muted-foreground"> · {klasse}</span> : null}
                        </p>
                        <WannWo t={t} heute={d.heute} kompakt />
                        {t.thema ? <p className="text-small break-words text-muted-foreground">Thema: {t.thema}</p> : null}
                        {t.ort === "online" && mitOnline && !heuteOnline ? <p className="text-xs text-muted-foreground">Der Session-Raum öffnet am Tag des Termins.</p> : null}
                      </div>
                    </div>
                    {/* Eingerückt unter den Text erst, wenn die Liste breit genug ist: Am Tablet neben der Seitenleiste
                        passen die Knöpfe sonst nicht mehr in eine Zeile */}
                    <div className="flex flex-wrap items-center gap-2 @lg:pl-[4.5rem] @2xl:pl-0">
                      {heuteOnline ? (
                        // Am Handy über die ganze Breite: Daneben hätten „Nachricht“ und „Absagen“ nicht mehr beide Platz
                        <Button asChild className="max-sm:w-full">
                          <Link href={`/session-raum?termin=${encodeURIComponent(t.id)}`}>
                            <Video />
                            Raum öffnen
                          </Link>
                        </Button>
                      ) : null}
                      {t.ort === "vor-ort" ? (
                        <Button variant="secondary" disabled={gesperrt} aria-label={t.raum ? "Raum ändern" : "Raum eintragen"} onClick={() => raumDialog.oeffnen({ termin: t, art: "raum" })}>
                          <DoorOpen />
                          {/* Am Handy kurz, damit alle Knöpfe in eine Zeile passen */}
                          <span className="sm:hidden">Raum</span>
                          <span className="max-sm:hidden">{t.raum ? "Raum ändern" : "Raum eintragen"}</span>
                        </Button>
                      ) : null}
                      {nachrichtKnopf(t, false)}
                      <Button
                        variant="destructive"
                        onClick={() => {
                          setGrund(null)
                          absagen.oeffnen({ termin: t, kurzfristig: istKurzfristig(t.datum, t.von, frist) })
                        }}
                      >
                        Absagen
                      </Button>
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <Leer icon={CalendarCheck} titel="Noch nichts bestätigt" text="Sobald du eine Anfrage bestätigst, steht der Termin hier und in deinem Kalender." klein>
            <Button asChild variant="outline">
              <Link href="/kalender">Zum Kalender</Link>
            </Button>
          </Leer>
        )}
      </Panel>

      {/* ---------- Erledigt und abgesagt ---------- */}
      {/* „Erledigt und abgesagt“ statt „Vergangene Termine“: Hier stehen auch abgesagte Termine, deren Tag erst kommt */}
      <Panel title="Erledigt und abgesagt" description="Vergangene Termine, Abgesagtes und Termine, bei denen noch eine Antwort fehlt.">
        {vergangen.length ? (
          // @container: Ob die Spalten nebeneinander Platz haben, hängt von der Breite der Karte ab (am Tablet
          // nimmt die Seitenleiste ein Drittel weg), nicht vom Fenster
          <div className="@container grid grid-cols-1 gap-3">
            {/* Ist die Karte breit genug, eine Tabelle ohne Tabelle: Die Zeilen teilen sich die Spalten (subgrid), so
                stehen Fach, Name und Status untereinander, egal wie lang das Fach heißt. Schmal bricht jede Zeile frei um. */}
            <ul className="grid grid-cols-1 divide-y divide-linie/70 @xl:grid-cols-[5.5rem_auto_minmax(0,1fr)_auto] @xl:gap-x-3">
              {gezeigt.map((t) => {
                const s = vergangenStatus(t)
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 @xl:col-span-4 @xl:grid @xl:grid-cols-subgrid">
                    <span className="w-[5.5rem] shrink-0 text-small font-bold tabular-nums @xl:w-auto">{datumKurz(t.datum)}</span>
                    <FachTag fach={t.fach} className="justify-self-start" />
                    <span className="min-w-0 flex-1 basis-44 text-small break-words">
                      mit {name(t)}
                      <span className="text-muted-foreground tabular-nums">
                        {" "}
                        · {zeitspanne(t.von, t.bis)}
                        {t.status === "abgeschlossen" ? ` · ${dauerText(dauer(t))}` : ""}
                      </span>
                    </span>
                    <StatusBadge status={s.status} label={s.label} className="justify-self-end" />
                  </li>
                )
              })}
            </ul>
            {vergangen.length > 6 ? (
              <Button variant="outline" className="justify-self-start" aria-expanded={alleVergangenen} onClick={() => setAlleVergangenen((v) => !v)}>
                {alleVergangenen ? "Weniger anzeigen" : `Alle ${vergangen.length} anzeigen`}
              </Button>
            ) : null}
          </div>
        ) : (
          <Leer icon={History} titel="Noch nichts erledigt" text="Hier sammeln sich deine Stunden, sobald die ersten Termine vorbei sind." klein />
        )}
      </Panel>

      {/* ---------- Dialoge ---------- */}
      <RaumDialog
        key={`raum-${raumDialog.nr}`}
        offen={raumDialog.offen}
        onOpenChange={raumDialog.setOffen}
        ziel={raumDialog.ziel}
        name={raumDialog.ziel ? name(raumDialog.ziel.termin) : ""}
        heute={d.heute}
        vorschlaege={meineRaeume}
        onFertig={(raum) => {
          const z = raumDialog.ziel
          if (!z) return
          if (z.art === "bestaetigen") bestaetige(z.termin, raum)
          // Raum nachtragen oder ändern: eigene Aktion (nicht „bestätigen“), sie meldet genau das, was neu ist
          else if (terminRaumSetzen(z.termin.id, raum)) {
            toast.success("Raum gespeichert", { description: `${vorname(z.termin)} bekommt Bescheid und sieht ihn bei den Buchungen.` })
          }
        }}
      />

      <VorschlagDialog
        key={`vorschlag-${vorschlagDialog.nr}`}
        offen={vorschlagDialog.offen}
        onOpenChange={vorschlagDialog.setOffen}
        termin={vorschlagDialog.ziel}
        name={vorschlagDialog.ziel ? vorname(vorschlagDialog.ziel) : ""}
        tage={vorschlagDialog.ziel ? freieSlots(d, ich, vorschlagDialog.ziel) : []}
        heute={d.heute}
        onFertig={(s) => {
          const t = vorschlagDialog.ziel
          if (!t) return
          gegenvorschlagMachen(t.id, s)
          toast.success("Vorschlag gesendet", { description: `${vorname(t)} kann ${tagText(s.datum, d.heute)}, ${zeitspanne(s.von, s.bis)} annehmen oder ablehnen.` })
        }}
      />

      <Rueckfrage
        open={ablehnen.offen}
        onOpenChange={ablehnen.setOffen}
        icon={ablehnen.ziel?.art === "zurueckziehen" ? Undo2 : X}
        titel={ablehnen.ziel?.art === "zurueckziehen" ? "Vorschlag zurückziehen?" : "Anfrage ablehnen?"}
        text={
          ablehnen.ziel ? (
            ablehnen.ziel.art === "zurueckziehen" ? (
              <>Die Anfrage von {name(ablehnen.ziel.termin)} ist damit abgelehnt. Für einen neuen Termin muss neu angefragt werden.</>
            ) : (
              <>
                {name(ablehnen.ziel.termin)} bekommt Bescheid, dass du am {datumKurz(ablehnen.ziel.termin.datum)} nicht kannst. Einen Grund musst du nicht nennen. Passt dir nur die Zeit
                nicht, schlag lieber eine andere vor.
              </>
            )
          ) : undefined
        }
        bestaetigen={ablehnen.ziel?.art === "zurueckziehen" ? "Zurückziehen" : "Ablehnen"}
        gefaehrlich
        onBestaetigen={() => {
          const z = ablehnen.ziel
          if (!z) return
          terminAblehnen(z.termin.id)
          toast.success(z.art === "zurueckziehen" ? "Vorschlag zurückgezogen" : "Anfrage abgelehnt", { description: `${vorname(z.termin)} bekommt Bescheid.` })
        }}
      />

      <Rueckfrage
        open={absagen.offen}
        onOpenChange={absagen.setOffen}
        icon={CalendarX}
        titel="Termin absagen?"
        text={
          absagen.ziel ? (
            <>
              {absagen.ziel.termin.fach} mit {name(absagen.ziel.termin)} am {datumKurz(absagen.ziel.termin.datum)}, {zeitspanne(absagen.ziel.termin.von, absagen.ziel.termin.bis)}.{" "}
              {vorname(absagen.ziel.termin)} bekommt sofort Bescheid.
            </>
          ) : undefined
        }
        bestaetigen="Termin absagen"
        gefaehrlich
        gesperrt={grund === null}
        onBestaetigen={() => {
          const z = absagen.ziel
          if (!z || !grund) return
          terminAbsagen(z.termin.id, "tutor", grund)
          toast.success("Termin abgesagt", { description: `${vorname(z.termin)} bekommt Bescheid und kann neu buchen.` })
        }}
      >
        <div className="grid grid-cols-1 gap-3">
          <GrundAuswahl wert={grund} onChange={setGrund} />
          {absagen.ziel?.kurzfristig ? (
            <Hinweis art="achtung" titel="Das ist kurzfristig">
              <p>
                Bis zum Termin sind es weniger als {frist} Stunden. Kurzfristige Absagen sieht die Verwaltung. Wenn es geht, schreib {vorname(absagen.ziel.termin)} kurz dazu.
              </p>
            </Hinweis>
          ) : null}
        </div>
      </Rueckfrage>

      <Rueckfrage
        open={nein.offen}
        onOpenChange={nein.setOffen}
        icon={CalendarX}
        ton="butter"
        titel="Hat nicht stattgefunden?"
        text={
          nein.ziel ? (
            <>
              {nein.ziel.fach} mit {name(nein.ziel)} am {datumKurz(nein.ziel.datum)}, {zeitspanne(nein.ziel.von, nein.ziel.bis)}.{" "}
              {/* Die Antwort der anderen Seite steht bewusst nicht da: Jede Seite soll unbeeinflusst melden */}
              Sagt ihr beide Nein, zählen für diesen Termin keine Stunden. Meldet ihr Verschiedenes, klärt das die Verwaltung mit euch. Deine Antwort lässt sich danach nicht mehr
              ändern.
            </>
          ) : undefined
        }
        bestaetigen="Nein, hat nicht stattgefunden"
        onBestaetigen={() => {
          if (nein.ziel) melde(nein.ziel, "nein")
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Bausteine dieses Screens
// ---------------------------------------------------------------------------

/** Wann und wo, mit Symbolen. `kompakt`: in einer Zeile für Listen */
function WannWo({ t, heute, kompakt = false }: { t: Termin; heute: ISODatum; kompakt?: boolean }) {
  const OrtIcon = t.ort === "online" ? Video : MapPin
  return (
    <ul className={cn("text-small", kompakt ? "flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground" : "grid grid-cols-1 gap-1.5")}>
      <li className="flex items-start gap-2">
        <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="tabular-nums">
          {kompakt ? null : <b className="font-bold">{tagText(t.datum, heute)} · </b>}
          {zeitspanne(t.von, t.bis)} <span className="text-muted-foreground">({dauerText(dauer(t))})</span>
        </span>
      </li>
      <li className="flex items-start gap-2">
        <OrtIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="break-words">{ortText(t)}</span>
      </li>
    </ul>
  )
}

/** Absagegrund als feste Auswahl: Niemand soll hier Privates eintippen müssen */
function GrundAuswahl({ wert, onChange }: { wert: AbsageGrund | null; onChange: (g: AbsageGrund) => void }) {
  const id = useId()
  return (
    <fieldset className="grid grid-cols-1 gap-2">
      <legend className="mb-2 text-label text-muted-foreground uppercase">Grund (bitte wählen)</legend>
      {(Object.entries(absageGruende) as [AbsageGrund, string][])
        .filter(([key]) => key !== "nicht-mehr-noetig")
        .map(([key, text]) => (
        <label
          key={key}
          className={cn(
            "flex min-h-11 cursor-pointer items-center gap-3 rounded-[12px] border-2 px-3 py-2 text-small font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            wert === key ? "border-marke bg-marke-hell text-marke-tief" : "border-linie bg-card"
          )}
        >
          <input type="radio" name={`${id}-grund`} className="size-4 shrink-0 accent-(--ds-primaer)" checked={wert === key} onChange={() => onChange(key)} />
          {text}
        </label>
      ))}
      <p className="text-xs text-muted-foreground">Mehr als diese Auswahl wird nicht gespeichert.</p>
    </fieldset>
  )
}

/** Bestätigen eines Vor-Ort-Termins (Raum freiwillig) oder Raum nachtragen (Raum nötig) */
function RaumDialog({
  offen,
  onOpenChange,
  ziel,
  name,
  heute,
  vorschlaege,
  onFertig,
}: {
  offen: boolean
  onOpenChange: (offen: boolean) => void
  ziel: { termin: Termin; art: "bestaetigen" | "raum" } | null
  name: string
  heute: ISODatum
  vorschlaege: string[]
  onFertig: (raum: string) => void
}) {
  const [raum, setRaum] = useState(ziel?.termin.raum ?? "")
  const nurRaum = ziel?.art === "raum"
  // Raum nachtragen: Ohne Eingabe oder mit demselben Raum gäbe es nichts zu melden
  const nichtsNeu = nurRaum && (!raum.trim() || raum.trim() === (ziel?.termin.raum ?? ""))
  return (
    <Dialog open={offen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        {ziel ? (
          <form
            className="grid grid-cols-1 gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (nichtsNeu) return
              onFertig(raum)
              onOpenChange(false)
            }}
          >
            <FensterKopf
              personId={ziel.termin.schuelerId}
              titel={nurRaum ? "Wo trefft ihr euch?" : "Termin bestätigen"}
              text={`${ziel.termin.fach} mit ${name}, ${tagText(ziel.termin.datum, heute)}, ${zeitspanne(ziel.termin.von, ziel.termin.bis)}, vor Ort in der Schule.`}
            />
            <Feld label={nurRaum ? "Raum" : "Raum (freiwillig)"} hinweis={nurRaum ? undefined : "Weißt du den Raum noch nicht, trag ihn später nach."}>
              {(id) => <Input id={id} value={raum} onChange={(e) => setRaum(e.target.value)} maxLength={40} placeholder="z. B. Bibliothek oder Raum 2.14" autoComplete="off" />}
            </Feld>
            {vorschlaege.length ? (
              <div role="group" aria-label="Zuletzt verwendete Räume" className="flex flex-wrap gap-2">
                {vorschlaege.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={raum === r}
                    onClick={() => setRaum(r)}
                    className={cn(
                      "h-10 rounded-[8px] px-3 text-small font-bold ring-2 transition-colors outline-none focus-visible:ring-ring",
                      raum === r ? "bg-marke-hell text-marke-tief ring-marke/60 hover:ring-marke" : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Zurück
              </Button>
              <Button type="submit" variant={nurRaum ? "default" : "success"} disabled={nichtsNeu}>
                <Check />
                {nurRaum ? "Raum speichern" : "Termin bestätigen"}
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

/** Andere Zeit vorschlagen: echte freie Zeiten aus dem eigenen Profil */
function VorschlagDialog({
  offen,
  onOpenChange,
  termin,
  name,
  tage,
  heute,
  onFertig,
}: {
  offen: boolean
  onOpenChange: (offen: boolean) => void
  termin: Termin | null
  name: string
  tage: { datum: ISODatum; slots: Slot[] }[]
  heute: ISODatum
  onFertig: (s: Slot) => void
}) {
  const id = useId()
  const [wahl, setWahl] = useState<string | null>(null)
  const schluessel = (s: Slot) => `${s.datum}-${s.von}`
  const gewaehlt = tage.flatMap((t) => t.slots).find((s) => schluessel(s) === wahl)
  return (
    <Dialog open={offen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        {termin ? (
          <form
            className="grid grid-cols-1 gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (!gewaehlt) return
              onFertig(gewaehlt)
              onOpenChange(false)
            }}
          >
            <FensterKopf
              personId={termin.schuelerId}
              titel="Andere Zeit vorschlagen"
              text={`${name} hat ${termin.fach} am ${datumKurz(termin.datum)}, ${zeitspanne(termin.von, termin.bis)} angefragt. Such eine Zeit aus, die dir besser passt (${dauerText(dauer(termin))}).`}
            />

            {tage.length ? (
              <fieldset className="grid grid-cols-1 gap-2.5">
                <legend className="mb-3 text-label text-muted-foreground uppercase">Deine freien Zeiten an den nächsten zehn Schultagen</legend>
                {tage.map((tag) => (
                  <div key={tag.datum} className="flex items-center gap-3 rounded-tile bg-vertieft/45 p-2 ring-1 ring-linie/70">
                    <p className="sr-only">
                      {tageZwischen(heute, tag.datum) === 1 ? "Morgen, " : ""}
                      {/* Tag und Monat aus datumKurz („Mo, 30. Nov.“): So stimmt der Punkt auch bei „Mai“ oder „März“ */}
                      {wochentagLang(tag.datum)}, {datumKurz(tag.datum).split(", ")[1]}
                    </p>
                    <span aria-hidden="true">
                      <DatumBlock datum={tag.datum} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                      {tag.slots.map((s) => {
                        const an = wahl === schluessel(s)
                        return (
                          <label
                            key={schluessel(s)}
                            className={cn(
                              "flex h-10 cursor-pointer items-center rounded-[10px] border-2 px-3 text-small font-bold tabular-nums transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                              an ? "border-marke bg-marke-hell text-marke-tief" : "border-linie bg-card hover:bg-vertieft"
                            )}
                          >
                            <input type="radio" name={`${id}-zeit`} className="sr-only" checked={an} onChange={() => setWahl(schluessel(s))} />
                            {zeitspanne(s.von, s.bis)}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </fieldset>
            ) : (
              <Leer
                icon={CalendarClock}
                titel="Keine freie Zeit gefunden"
                text={`An den nächsten zehn Schultagen ist in deinen freien Zeiten kein Platz für ${dauerText(dauer(termin))}. Trag im Profil weitere Zeiten ein.`}
                klein
              >
                <Button asChild variant="outline">
                  {/* Dialog vor dem Seitenwechsel schließen: Die Seite bleibt im Hintergrund erhalten */}
                  <Link href="/profil" onClick={() => onOpenChange(false)}>
                    Freie Zeiten ändern
                  </Link>
                </Button>
              </Leer>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Zurück
              </Button>
              <Button type="submit" disabled={!gewaehlt}>
                <CalendarClock />
                Vorschlag senden
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
