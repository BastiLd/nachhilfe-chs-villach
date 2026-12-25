"use client"

// Session-Raum für einen Online-Termin (?termin=<id>): erst der Vorraum, dann der Raum mit Whiteboard.
// Datenschutz: Es wird nichts aufgezeichnet, Kamera und Mikrofon werden im Prototyp gar nicht benutzt.
// Gemerkt wird beim Verlassen nur die Dauer im Raum; die sieht die Verwaltung ausschließlich in einem Klärungsfall.

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  CalendarOff,
  Clock,
  DoorOpen,
  Eraser,
  FileText,
  Hand,
  LogOut,
  Mic,
  MicOff,
  Minus,
  MonitorOff,
  MonitorUp,
  PenLine,
  SendHorizontal,
  Square,
  Undo2,
  Upload,
  Video,
  VideoOff,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { Hinweis, Leer, Rueckfrage, SchalterZeile, Segmente } from "@/components/bausteine"
import { wenigerBewegung } from "@/components/bewegung/feder"
import { SymbolWechsel } from "@/components/bewegung/symbol-wechsel"
import { PageHeader } from "@/components/dashboard/page-header"
import { FachTag, Panel } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { gegenueber, nameFuer, rolleIn, vornameVon } from "@/lib/abfragen"
import { raumZeitMerken } from "@/lib/aktionen"
import { datumLang, relativerTag, uhrzeitVon, zeitspanne } from "@/lib/dates"
import type { Daten, Termin } from "@/lib/modell"
import { RAUMZEIT_TAGE } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/** Platzhalter, solange die Adresse (?termin=…) noch gelesen wird */
export function SessionRaumLaden() {
  return <div className="h-80 rounded-card bg-vertieft/60 motion-safe:animate-pulse" aria-hidden="true" />
}

export function SessionRaumScreen() {
  const router = useRouter()
  const { ich, istTutor, daten: d } = useAnsicht()
  const terminId = useSearchParams().get("termin")
  // Wann man welchen Raum betreten hat (Uhr nur im Klick gelesen)
  const [drin, setDrin] = useState<{ terminId: string; seit: number } | null>(null)
  // null = Voreinstellung aus der Privatsphäre (Standard: beides aus)
  const [kameraWahl, setKameraWahl] = useState<boolean | null>(null)
  const [mikroWahl, setMikroWahl] = useState<boolean | null>(null)

  const t = d.termine.find((x) => x.id === terminId)
  const meiner = !!t && (t.schuelerId === ich || t.tutorId === ich)

  const grund = !d.einstellungen.module.online
    ? { titel: "Online-Sessions sind ausgeschaltet", text: "An deiner Schule findet Nachhilfe gerade nur vor Ort statt. Die Verwaltung kann das in den Einstellungen ändern." }
    : !terminId
      ? { titel: "Kein Termin gewählt", text: "Den Session-Raum öffnest du bei einem bestätigten Online-Termin: bei deinen Buchungen oder im Kalender." }
      : !t || !meiner
        ? { titel: "Diesen Termin gibt es bei dir nicht", text: "Vielleicht wurde er abgesagt, oder der Link gehört zu einem anderen Termin." }
        : t.ort !== "online"
          ? { titel: "Dieser Termin findet vor Ort statt", text: `Ihr trefft euch in der Schule${t.raum ? ` (${t.raum})` : ""}. Einen Session-Raum gibt es nur für Online-Termine.` }
          : t.status !== "bestaetigt"
            ? { titel: "Für diesen Termin gibt es keinen Raum", text: "Der Raum öffnet nur für bestätigte Termine, die noch nicht abgeschlossen oder abgesagt sind." }
            : t.datum < d.heute
              ? { titel: "Dieser Termin ist schon vorbei", text: "Sag uns bitte kurz, ob er stattgefunden hat. Die Frage findest du bei deinem Termin." }
              : null

  if (grund || !t) {
    return (
      <div className="grid grid-cols-1 gap-gross">
        <PageHeader eyebrow="Online-Session" title="Session-Raum" />
        <Leer icon={CalendarOff} titel={grund?.titel ?? "Kein Termin gewählt"} text={grund?.text}>
          <Button asChild>
            <Link href="/buchungen">Meine Buchungen</Link>
          </Button>
          {istTutor ? (
            <Button asChild variant="outline">
              <Link href="/sessions">Meine Sessions</Link>
            </Button>
          ) : null}
        </Leer>
      </div>
    )
  }

  const rolle = rolleIn(t, ich)
  const kamera = kameraWahl ?? d.privatsphaere[ich]?.kameraAn ?? false
  const mikro = mikroWahl ?? d.privatsphaere[ich]?.mikroAn ?? false

  if (drin?.terminId === t.id) {
    return (
      <Raum
        key={`${t.id}-${drin.seit}`}
        d={d}
        ich={ich}
        t={t}
        seit={drin.seit}
        kamera={kamera}
        mikro={mikro}
        onKamera={setKameraWahl}
        onMikro={setMikroWahl}
        onVerlassen={(minuten) => {
          // Gemerkt wird nur am Tag des Termins: Wer den Raum vorher ausprobiert, hinterlässt nichts
          if (t.datum === d.heute) raumZeitMerken(t.id, rolle, minuten)
          setDrin(null)
          setKameraWahl(null)
          setMikroWahl(null)
          toast("Du hast den Raum verlassen", { description: "Nach dem Termin fragen wir euch beide: Hat es stattgefunden?" })
          router.push(rolle === "tutor" ? "/sessions" : "/buchungen")
        }}
      />
    )
  }

  const partnerId = gegenueber(t, ich)
  const partnerName = nameFuer(d, partnerId, ich)

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Online-Session" title="Vorraum" description="Schau kurz, ob alles passt. Dann geht es los." />
      <div className="grid grid-cols-1 gap-gross lg:grid-cols-2">
        <Panel title="Dein Termin">
          <div className="grid grid-cols-1 gap-4">
            <div className="flex items-center gap-3">
              <div className="flex shrink-0">
                <PersonAvatar id={ich} size="xl" lebendig />
                <PersonAvatar id={partnerId} size="xl" lebendig className="-ml-4 rounded-[22px] ring-4 ring-card" />
              </div>
              <div className="grid min-w-0 grid-cols-1 gap-1">
                <p className="font-heading text-h3">
                  {rolle === "tutor" ? `Du unterrichtest ${partnerName}` : `Du lernst mit ${partnerName}`}
                </p>
                <FachTag fach={t.fach} className="justify-self-start" />
              </div>
            </div>
            <p className="flex items-center gap-2 font-bold">
              <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              {relativerTag(t.datum, d.heute)}, {zeitspanne(t.von, t.bis)} Uhr
            </p>
            {t.thema ? (
              <p className="rounded-tile bg-vertieft/70 p-3 text-small">
                <span className="font-bold">Thema: </span>
                {t.thema}
              </p>
            ) : null}
            {t.datum > d.heute ? (
              <Hinweis>
                <p>Der Termin ist erst am {datumLang(t.datum)}. Du kannst den Raum schon jetzt ausprobieren; deine Zeit im Raum wird erst am Tag des Termins gemerkt.</p>
              </Hinweis>
            ) : null}
          </div>
        </Panel>

        <Panel title="So gehst du hinein" description="Die Voreinstellung kommt aus „Profil & Privatsphäre“. Im Raum kannst du jederzeit umschalten.">
          <div className="grid grid-cols-1 gap-4">
            <SchalterZeile titel="Kamera" text={kamera ? "Die anderen sehen dich." : "Aus: Die anderen sehen deinen Avatar."} an={kamera} onChange={setKameraWahl} />
            <SchalterZeile titel="Mikrofon" text={mikro ? "Die anderen hören dich." : "Aus: Du bist stumm."} an={mikro} onChange={setMikroWahl} />
            <p className="text-xs text-muted-foreground">Im Prototyp bleiben Kamera und Mikrofon deines Geräts aus: Die Schalter zeigen nur, wie es später ist.</p>
            <Hinweis art="datenschutz">
              <p>
                Es wird nichts aufgezeichnet. Gespeichert wird nur, von wann bis wann du im Raum warst. Das sieht die Verwaltung nur, wenn eure Rückmeldungen nicht
                zusammenpassen, und es wird {RAUMZEIT_TAGE} Tage nach dem Termin gelöscht.
              </p>
            </Hinweis>
            <Button
              size="lg"
              onClick={() => {
                setDrin({ terminId: t.id, seit: Date.now() })
              }}
            >
              <DoorOpen />
              Raum betreten
            </Button>
            <Button asChild variant="ghost">
              <Link href={rolle === "tutor" ? "/sessions" : "/buchungen"}>Zurück zu {rolle === "tutor" ? "meinen Sessions" : "meinen Buchungen"}</Link>
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Der Raum
// ---------------------------------------------------------------------------

function uhr(sekunden: number) {
  const zwei = (n: number) => String(n).padStart(2, "0")
  const h = Math.floor(sekunden / 3600)
  const rest = `${zwei(Math.floor((sekunden % 3600) / 60))}:${zwei(sekunden % 60)}`
  return h ? `${h}:${rest}` : rest
}

type RaumNachricht = { id: number; text: string; zeit: string }

function Raum({
  d,
  ich,
  t,
  seit,
  kamera,
  mikro,
  onKamera,
  onMikro,
  onVerlassen,
}: {
  d: Daten
  ich: string
  t: Termin
  seit: number
  kamera: boolean
  mikro: boolean
  onKamera: (an: boolean) => void
  onMikro: (an: boolean) => void
  /** Bekommt die Minuten im Raum (aus der Uhr oben) */
  onVerlassen: (minuten: number) => void
}) {
  const partnerId = gegenueber(t, ich)
  const partnerVorname = vornameVon(d, partnerId)
  const [sekunden, setSekunden] = useState(0)
  const [hand, setHand] = useState(false)
  const [seite, setSeite] = useState<"chat" | "dateien">("chat")
  const [nachrichten, setNachrichten] = useState<RaumNachricht[]>([])
  const [text, setText] = useState("")
  const [dateien, setDateien] = useState<{ id: number; name: string }[]>([])
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [teilenHinweis, setTeilenHinweis] = useState<string | null>(null)
  const [frage, setFrage] = useState(false)
  const chatHinweisId = useId()
  const nummer = useRef(0)
  const video = useRef<HTMLVideoElement>(null)
  const chatBox = useRef<HTMLUListElement>(null)
  const dateiFeld = useRef<HTMLInputElement>(null)
  // Ist der Raum noch zu sehen? Die Bildschirm-Auswahl des Browsers kann antworten, wenn man schon weg ist.
  const sichtbar = useRef(false)
  useEffect(() => {
    sichtbar.current = true
    return () => {
      sichtbar.current = false
    }
  }, [])

  // Uhr seit dem Betreten: Der Taktgeber läuft nur, solange der Raum zu sehen ist
  useEffect(() => {
    const timer = window.setInterval(() => setSekunden(Math.floor((Date.now() - seit) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [seit])

  // Geteilter Bildschirm: Vorschau anzeigen und beim Beenden, Verlassen oder Wegklicken der Seite sicher stoppen
  useEffect(() => {
    if (!stream) return
    if (!stream.active) {
      // Wurde im Hintergrund schon gestoppt: Kachel wieder ausblenden
      const timer = window.setTimeout(() => setStream(null), 0)
      return () => window.clearTimeout(timer)
    }
    if (video.current) video.current.srcObject = stream
    const spur = stream.getVideoTracks()[0]
    const beendet = () => setStream(null)
    spur?.addEventListener("ended", beendet)
    return () => {
      spur?.removeEventListener("ended", beendet)
      stream.getTracks().forEach((s) => s.stop())
    }
  }, [stream])

  // Beim Öffnen steht der Chat gleich unten; kommt später eine Nachricht dazu, rollt er weich nach
  const chatOffen = useRef(false)
  useEffect(() => {
    chatBox.current?.scrollTo({ top: chatBox.current.scrollHeight, behavior: chatOffen.current && !wenigerBewegung() ? "smooth" : "instant" })
    chatOffen.current = true
  }, [nachrichten.length])

  async function teilen() {
    if (stream) {
      setStream(null)
      return
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setTeilenHinweis("Dein Browser kann hier keinen Bildschirm teilen. An einem Computer mit aktuellem Browser klappt es.")
      return
    }
    try {
      const neu = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      if (!sichtbar.current) {
        // Raum inzwischen verlassen: sofort wieder stoppen, sonst liefe die Aufnahme unbemerkt weiter
        neu.getTracks().forEach((s) => s.stop())
        return
      }
      setTeilenHinweis(null)
      setStream(neu)
    } catch {
      setTeilenHinweis("Es wird nichts geteilt: Die Auswahl wurde abgebrochen oder der Browser hat es nicht erlaubt.")
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid min-w-0 grid-cols-1 gap-0.5">
          <p className="text-label text-marke uppercase">Online-Session · {t.fach}</p>
          <h1 className="font-heading text-h2 md:text-h1">
            {t.fach} mit {partnerVorname}
          </h1>
          {t.thema ? <p className="text-small text-muted-foreground">{t.thema}</p> : null}
        </div>
        <p className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-card px-3 text-small font-bold shadow-klein ring-1 ring-linie/70">
          <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>läuft</span>
          <span className="sr-only">seit</span>
          <span className="tabular-nums">{uhr(sekunden)}</span>
        </p>
      </div>

      {/* Zwei Spalten erst ab breiten Bildschirmen: Mit offener Seitenleiste bliebe dem Whiteboard sonst kaum Platz
          zum Zeichnen. Darunter steht alles untereinander, das Whiteboard in voller Breite. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:grid-rows-[auto_minmax(0,1fr)_auto]">
        <Whiteboard className="xl:row-span-2" />

        {/* Steuerleiste: gleich unter dem Whiteboard. Ab Tablet-Breite bleibt sie beim Rollen unten am Rand stehen,
            damit Mikrofon und „Verlassen“ erreichbar sind, auch wenn das große Whiteboard den Bildschirm füllt.
            (Am Handy liegt dort schon die untere Leiste.) */}
        <div className="flex flex-wrap items-center justify-center gap-2 rounded-card bg-card p-2 shadow-weich ring-1 ring-linie/70 md:sticky md:bottom-4 md:z-10 md:shadow-schwebend xl:col-start-1 xl:row-start-3 xl:justify-self-center">
          {/* Mikrofon und Kamera zeigen im Symbol den Stand (so kennt man es aus Teams), der Hinweis sagt, was der Druck macht */}
          <RaumKnopf icon={mikro ? Mic : MicOff} label="Mikrofon" tipp={mikro ? "Mikrofon ausschalten" : "Mikrofon einschalten"} an={mikro} onClick={() => onMikro(!mikro)} />
          <RaumKnopf icon={kamera ? Video : VideoOff} label="Kamera" tipp={kamera ? "Kamera ausschalten" : "Kamera einschalten"} an={kamera} onClick={() => onKamera(!kamera)} />
          <RaumKnopf icon={stream ? MonitorOff : MonitorUp} label={stream ? "Beenden" : "Teilen"} tipp={stream ? "Teilen beenden" : "Bildschirm teilen"} an={!!stream} onClick={teilen} />
          <RaumKnopf icon={Hand} label="Hand" tipp={hand ? "Hand senken" : "Hand heben"} an={hand} onClick={() => setHand((h) => !h)} />
          <Button variant="gefahr" size="lg" className="h-14 max-sm:w-full" onClick={() => setFrage(true)}>
            <LogOut />
            Verlassen
          </Button>
        </div>

        {/* Kacheln: stehen nie über dem Whiteboard */}
        <div className="grid grid-cols-1 content-start gap-2 xl:col-start-2 xl:row-start-1">
          <ul className="grid grid-cols-2 gap-3" aria-label="Im Raum">
            <li>
              <Kachel id={partnerId} name={partnerVorname} kamera={d.privatsphaere[partnerId]?.kameraAn === true} mikro={d.privatsphaere[partnerId]?.mikroAn === true} />
            </li>
            <li>
              <Kachel id={ich} name="Du" kamera={kamera} mikro={mikro} hand={hand} />
            </li>
            {stream ? (
              <li className="relative col-span-2 aspect-video overflow-hidden rounded-tile bg-black ring-1 ring-linie/70">
                <video ref={video} autoPlay muted playsInline className="size-full object-contain" aria-label="Vorschau deines geteilten Bildschirms" />
                <span className="absolute bottom-1.5 left-1.5 rounded-[8px] bg-black/60 px-2 py-0.5 text-xs font-bold text-white">Dein Bildschirm</span>
                <Button variant="gefahr" className="absolute top-2 right-2" onClick={() => setStream(null)}>
                  Teilen beenden
                </Button>
              </li>
            ) : null}
          </ul>
          {stream ? <p className="text-xs text-muted-foreground">Das ist nur eine Vorschau auf deinem Gerät: Der Prototyp überträgt den Bildschirm nicht.</p> : null}
          {teilenHinweis ? (
            <p className="text-xs font-bold text-muted-foreground" role="status">
              {teilenHinweis}
            </p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Im Prototyp ist niemand sonst im Raum, und Kamera und Mikrofon werden nicht benutzt: Die Kacheln zeigen eure Avatare.
          </p>
        </div>

        {/* Seitenleiste: Raum-Chat und Dateien */}
        <aside className="flex min-h-0 flex-col gap-3 rounded-card bg-card p-4 shadow-weich ring-1 ring-linie/70 xl:col-start-2 xl:row-span-2 xl:row-start-2" aria-label="Raum-Chat und Dateien">
          <Segmente
            label="Seitenleiste"
            aktiv={seite}
            onChange={setSeite}
            werte={[
              { key: "chat", label: "Chat" },
              { key: "dateien", label: "Dateien", zahl: dateien.length || undefined },
            ]}
          />
          {seite === "chat" ? (
            <>
              <ul ref={chatBox} role="log" aria-live="polite" aria-label="Raum-Chat" className="flex h-48 flex-col gap-2 overflow-y-auto overscroll-contain text-small xl:h-auto xl:min-h-40 xl:flex-[1_1_0]">
                {nachrichten.length === 0 ? (
                  <li className="m-auto max-w-[16rem] text-center text-muted-foreground">Noch nichts geschrieben. Der Raum-Chat ist für schnelle Hinweise während der Session.</li>
                ) : (
                  nachrichten.map((n) => (
                    <motion.li
                      key={n.id}
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      className="ml-6 self-end rounded-[14px] rounded-br-[6px] bg-marke px-3 py-2 text-primary-foreground"
                    >
                      <span className="sr-only">Du: </span>
                      <span className="[overflow-wrap:anywhere] whitespace-pre-wrap">{n.text}</span>
                      <span className="ml-2 text-[0.7rem] tabular-nums opacity-75">{n.zeit}</span>
                    </motion.li>
                  ))
                )}
              </ul>
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  const inhalt = text.trim()
                  if (!inhalt) return
                  nummer.current += 1
                  const id = nummer.current
                  setNachrichten((liste) => [...liste, { id, text: inhalt, zeit: uhrzeitVon(new Date()) }])
                  setText("")
                }}
              >
                <Input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="In den Raum schreiben"
                  aria-label="Nachricht in den Raum-Chat"
                  aria-describedby={chatHinweisId}
                  maxLength={500}
                  autoComplete="off"
                  enterKeyHint="send"
                  className="min-w-0 flex-1"
                />
                <Button type="submit" size="icon" aria-label="Senden" disabled={!text.trim()}>
                  <SendHorizontal />
                </Button>
              </form>
              <p id={chatHinweisId} className="text-xs text-muted-foreground">
                Der Raum-Chat wird nicht gespeichert und ist weg, sobald du den Raum verlässt. Bitte keine Gesundheits- oder Familienangaben.
              </p>
            </>
          ) : (
            <>
              {dateien.length === 0 ? (
                <p className="py-6 text-center text-small text-muted-foreground xl:flex-1">Noch keine Datei. Füge zum Beispiel ein Übungsblatt oder die letzte Schularbeit hinzu.</p>
              ) : (
                <ul className="grid grid-cols-1 content-start gap-2 xl:flex-1">
                  <AnimatePresence initial={false}>
                    {dateien.map((datei) => (
                      <motion.li
                        key={datei.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex items-center gap-2 rounded-tile bg-vertieft/70 py-1 pr-1 pl-3 text-small font-bold"
                      >
                        <FileText className="size-5 shrink-0 text-marke" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{datei.name}</span>
                        <Button variant="ghost" size="icon" aria-label={`${datei.name} entfernen`} onClick={() => setDateien((liste) => liste.filter((x) => x.id !== datei.id))}>
                          <X />
                        </Button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
              <input
                ref={dateiFeld}
                type="file"
                hidden
                aria-label="Datei auswählen"
                onChange={(e) => {
                  const datei = e.target.files?.[0]
                  e.target.value = ""
                  if (!datei) return
                  nummer.current += 1
                  const id = nummer.current
                  setDateien((liste) => [...liste, { id, name: datei.name.slice(0, 80) }])
                }}
              />
              <Button variant="secondary" onClick={() => dateiFeld.current?.click()}>
                <Upload />
                Datei hinzufügen
              </Button>
              <p className="text-xs text-muted-foreground">Im Prototyp erscheint nur der Dateiname. Der Inhalt bleibt auf deinem Gerät, und die Liste ist weg, sobald du den Raum verlässt.</p>
            </>
          )}
        </aside>
      </div>

      <Rueckfrage
        open={frage}
        onOpenChange={setFrage}
        icon={LogOut}
        titel="Raum verlassen?"
        text={`Whiteboard, Raum-Chat und Dateiliste werden dabei geleert. ${t.datum === d.heute ? "Gespeichert wird nur, wie lange du im Raum warst." : "Weil der Termin nicht heute ist, wird nichts gespeichert."}`}
        bestaetigen="Verlassen"
        gefaehrlich
        onBestaetigen={() => onVerlassen(Math.round(sekunden / 60))}
      />
    </div>
  )
}

/** `tipp`: was der nächste Druck macht (Hinweisblase und Name für Vorlese-Programme) */
function RaumKnopf({ icon, label, tipp, an, onClick }: { icon: LucideIcon; label: string; tipp: string; an: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={tipp}
      data-tipp={tipp}
      onClick={onClick}
      className={cn(
        "flex h-14 w-[4.25rem] flex-col items-center justify-center gap-0.5 rounded-ctl text-[0.7rem] font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        an ? "bg-marke-hell text-marke-tief" : "bg-vertieft text-muted-foreground hover:text-foreground"
      )}
    >
      <SymbolWechsel icon={icon} className="size-5" />
      {label}
    </button>
  )
}

/**
 * Kachel einer Person. Es gibt kein echtes Bild: Bei „Kamera an“ ist die Figur groß und lebendig, ein Profilfoto
 * steht als Porträt in der Mitte (KachelFoto).
 */
function Kachel({ id, name, kamera, mikro, hand = false }: { id: string; name: string; kamera: boolean; mikro: boolean; hand?: boolean }) {
  const { foto, fehler } = useAnzeigeFoto(id)
  return (
    <div className="relative flex h-36 items-center justify-center overflow-hidden rounded-tile bg-[#22303f] text-white ring-1 ring-linie/70">
      {kamera && foto ? (
        <KachelFoto src={foto} onFehler={fehler} />
      ) : kamera ? (
        <PersonAvatar id={id} size="2xl" crop="buste" lebendig className="size-full [&>span:first-child]:size-full! [&>span:first-child]:rounded-none!" />
      ) : (
        <span className="-mt-5 grid grid-cols-1 justify-items-center gap-1.5">
          <PersonAvatar id={id} size="lg" className="opacity-70 grayscale" />
          <span className="text-xs font-bold text-white/75">Kamera aus</span>
        </span>
      )}
      <span className="absolute bottom-1.5 left-1.5 inline-flex max-w-[calc(100%-0.75rem)] items-center gap-1 rounded-[8px] bg-black/60 px-2 py-0.5 text-xs font-bold">
        {mikro ? <Mic className="size-3 shrink-0" aria-hidden="true" /> : <MicOff className="size-3 shrink-0 text-[#ff8a99]" aria-hidden="true" />}
        <span className="truncate">{name}</span>
        <span className="sr-only">, Mikrofon {mikro ? "an" : "aus"}</span>
      </span>
      <AnimatePresence>
        {hand ? (
          <motion.span
            key="hand"
            initial={{ opacity: 0, y: 8, scale: 0.6, rotate: -20 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: [0, -14, 10, 0] }}
            exit={{ opacity: 0, scale: 0.6 }}
            // Das Winken hat mehrere Stationen, deshalb läuft die Drehung ohne Feder
            transition={{ type: "spring", stiffness: 420, damping: 22, rotate: { type: "tween", duration: 0.5, ease: "easeInOut" } }}
            className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-[8px] bg-butter px-2 py-1 text-xs font-bold text-auf-butter"
          >
            <Hand className="size-3.5" aria-hidden="true" />
            <span role="status">Hand gehoben</span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

// ===== KI START: Foto in der Kamera-Kachel =====
// Über die ganze, breite Kachel gezogen wäre das Foto (gespeichert mit 256 × 256 Pixeln) unscharf, und Stirn und
// Kinn wären abgeschnitten. Darum steht es wie bei einem Videoanruf als scharfes Quadrat in der Mitte, etwas über
// dem Namen. Dahinter füllt dasselbe Foto stark weichgezeichnet und abgedunkelt die Kachel, damit sie nicht leer wirkt.
// Lädt das Foto nicht, übernimmt die Figur (onFehler).
function KachelFoto({ src, onFehler }: { src: string; onFehler: () => void }) {
  return (
    <>
      <span aria-hidden="true" className="absolute inset-0 scale-125 opacity-55 blur-2xl">
        <FotoBild src={src} onFehler={onFehler} />
      </span>
      <span aria-hidden="true" className="absolute inset-0 bg-[#22303f]/30" />
      <span className="relative aspect-square h-[70%] -translate-y-1.5 overflow-hidden rounded-[20px] bg-[#22303f] shadow-[0_10px_24px_rgb(0_0_0/0.4)] ring-2 ring-white/85">
        <FotoBild src={src} onFehler={onFehler} />
      </span>
    </>
  )
}
// ===== KI ENDE: Foto in der Kamera-Kachel =====

// ---------------------------------------------------------------------------
// ===== KI START: Whiteboard zum freien Zeichnen =====
// Zeichenfläche als SVG (800 × 500 Einheiten, skaliert mit der Breite). Stift, Linie und Rechteck in vier
// Farben, Rückgängig und Leeren (Leeren lässt sich mit Rückgängig zurückholen).
// Es zeichnet immer nur der erste Finger bzw. die linke Maustaste: Zweiter Finger und Rechtsklick tun nichts,
// und wenn der Browser die Berührung abbricht, endet der Strich sauber.
// Das Blatt ist in beiden Farbschemata hell, damit dunkle Tinte lesbar bleibt.
// ---------------------------------------------------------------------------

const STIFTE = [
  { wert: "#22303f", name: "Dunkelblau" },
  { wert: "#007987", name: "Violett" },
  { wert: "#e8590c", name: "Orange" },
  { wert: "#17804d", name: "Grün" },
] as const

type Werkzeug = "stift" | "linie" | "rechteck"
type Punkt = [number, number]
type Form = { id: number; art: Werkzeug; farbe: string; punkte: Punkt[] }

const werkzeuge: { key: Werkzeug; label: string; icon: LucideIcon }[] = [
  { key: "stift", label: "Stift", icon: PenLine },
  { key: "linie", label: "Linie", icon: Minus },
  { key: "rechteck", label: "Rechteck", icon: Square },
]

function Whiteboard({ className }: { className?: string }) {
  const [werkzeug, setWerkzeug] = useState<Werkzeug>("stift")
  const [farbe, setFarbe] = useState<string>(STIFTE[1].wert)
  const [formen, setFormen] = useState<Form[]>([])
  // Nach „Leeren“: der alte Stand, damit Rückgängig ihn zurückholt
  const [geleert, setGeleert] = useState<Form[] | null>(null)
  const zeiger = useRef<number | null>(null)
  const nummer = useRef(0)

  function punkt(e: React.PointerEvent<SVGSVGElement>): Punkt {
    const r = e.currentTarget.getBoundingClientRect()
    const grenze = (wert: number, max: number) => Math.min(max, Math.max(0, wert))
    return [grenze(((e.clientX - r.left) / r.width) * 800, 800), grenze(((e.clientY - r.top) / r.height) * 500, 500)]
  }

  function ende(e: React.PointerEvent<SVGSVGElement>) {
    if (zeiger.current === e.pointerId) zeiger.current = null
  }

  return (
    <section className={cn("overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70", className)} aria-label="Whiteboard">
      <div className="flex flex-wrap items-center gap-1 border-b border-linie p-2">
        {/* Am Handy steht die Überschrift nur für Screenreader da: So passen alle Werkzeuge in eine Zeile, die Farben in die zweite */}
        <h2 className="px-2 text-label text-muted-foreground uppercase max-sm:sr-only">Whiteboard</h2>
        <div role="group" aria-label="Werkzeug" className="flex gap-1">
          {werkzeuge.map((w) => (
            <Button key={w.key} variant={werkzeug === w.key ? "secondary" : "ghost"} size="icon" aria-label={w.label} aria-pressed={werkzeug === w.key} onClick={() => setWerkzeug(w.key)}>
              <w.icon className="size-5" />
            </Button>
          ))}
        </div>
        <span className="mx-1 h-6 w-px bg-linie" aria-hidden="true" />
        <div role="group" aria-label="Verlauf" className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Rückgängig"
            disabled={!formen.length && !geleert}
            onClick={() => {
              if (geleert) {
                setFormen(geleert)
                setGeleert(null)
              } else setFormen((f) => f.slice(0, -1))
            }}
          >
            <Undo2 className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alles löschen"
            disabled={!formen.length}
            onClick={() => {
              setGeleert(formen)
              setFormen([])
            }}
          >
            <Eraser className="size-5" />
          </Button>
        </div>
        <span className="mx-1 h-6 w-px bg-linie max-sm:hidden" aria-hidden="true" />
        <div role="group" aria-label="Farbe" className="flex">
          {STIFTE.map((s) => (
            <button
              key={s.wert}
              type="button"
              aria-label={s.name}
              aria-pressed={farbe === s.wert}
              onClick={() => setFarbe(s.wert)}
              className="group flex size-10 items-center justify-center rounded-ctl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                // Der feine Rand hält die dunkle Farbe auch auf der dunklen Karte sichtbar
                className={cn("size-6 rounded-[8px] ring-2 ring-offset-2 ring-offset-card transition-transform group-active:scale-90 dark:border dark:border-white/50", farbe === s.wert ? "scale-110 ring-foreground" : "ring-transparent")}
                style={{ background: s.wert }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox="0 0 800 500"
          role="img"
          aria-label={formen.length ? `Whiteboard mit ${formen.length} ${formen.length === 1 ? "Strich" : "Strichen"}` : "Leeres Whiteboard"}
          className="block aspect-[8/5] w-full cursor-crosshair touch-none bg-[#fffdf8] bg-[radial-gradient(circle,#e3dccf_1.2px,transparent_1.3px)] bg-[length:24px_24px] select-none"
          onPointerDown={(e) => {
            // Nur der erste Finger bzw. die linke Maustaste zeichnet
            if (!e.isPrimary || e.button !== 0 || zeiger.current !== null) return
            zeiger.current = e.pointerId
            e.currentTarget.setPointerCapture(e.pointerId)
            nummer.current += 1
            const neu: Form = { id: nummer.current, art: werkzeug, farbe, punkte: [punkt(e)] }
            setFormen((f) => [...f, neu])
            setGeleert(null)
          }}
          onPointerMove={(e) => {
            if (zeiger.current !== e.pointerId) return
            const p = punkt(e)
            setFormen((f) => {
              const letzte = f.at(-1)
              if (!letzte) return f
              const vorher = letzte.punkte.at(-1)
              // Winzige Bewegungen überspringen: hält die Striche leicht
              if (letzte.art === "stift" && vorher && Math.hypot(p[0] - vorher[0], p[1] - vorher[1]) < 1.5) return f
              const punkte = letzte.art === "stift" ? [...letzte.punkte, p] : [letzte.punkte[0], p]
              return [...f.slice(0, -1), { ...letzte, punkte }]
            })
          }}
          onPointerUp={ende}
          onPointerCancel={ende}
          onPointerLeave={ende}
          onLostPointerCapture={ende}
        >
          {formen.map((f) => (
            <FormZeichnung key={f.id} form={f} />
          ))}
        </svg>
        {formen.length === 0 ? (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center text-small font-bold text-[#6b6f86]">Zeichne mit Finger, Stift oder Maus.</p>
        ) : null}
      </div>
    </section>
  )
}

function FormZeichnung({ form }: { form: Form }) {
  const [a, b] = [form.punkte[0], form.punkte.at(-1) ?? form.punkte[0]]
  const strich = { fill: "none", stroke: form.farbe, strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const
  if (form.punkte.length === 1) return <circle cx={a[0]} cy={a[1]} r={2.5} fill={form.farbe} />
  if (form.art === "linie") return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...strich} />
  if (form.art === "rechteck") return <rect x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(b[0] - a[0])} height={Math.abs(b[1] - a[1])} rx={6} {...strich} />
  return <polyline points={form.punkte.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} {...strich} />
}
// ===== KI ENDE: Whiteboard zum freien Zeichnen =====
