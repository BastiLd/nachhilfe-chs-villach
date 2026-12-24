"use client"

// Nachrichten: Jede Rolle sieht nur die eigenen Unterhaltungen (die der Testperson, als die man gerade schaut).
// Verwaltung und Lehrpersonen lesen bei anderen nicht mit; die Verwaltung sieht nur einzeln gemeldete Nachrichten.
// Welcher Chat offen ist, steht in der Adresse (?mit=<Person>): So führen Benachrichtigungen direkt in den
// richtigen Chat, und am Handy schließt „Zurück“ den Chat wieder.

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeft,
  Ban,
  CalendarPlus,
  CheckCheck,
  EllipsisVertical,
  Flag,
  MapPin,
  MessageCircle,
  MessageCircleOff,
  Paperclip,
  Search,
  Send,
  ShieldCheck,
  SquarePen,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { Feld, Hinweis, Leer, Rueckfrage, Segmente, useRueckfrage } from "@/components/bausteine"
import { Abflug } from "@/components/bewegung/abflug"
import { wenigerBewegung } from "@/components/bewegung/feder"
import { GleitMarke, GleitZiel } from "@/components/bewegung/gleit-marke"
import { hinausschieben } from "@/components/bewegung/hinaus"
import { FachTag, StatusBadge } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useIsMobile } from "@/hooks/use-mobile"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  darfSchreiben,
  elternOkOffen,
  istBelegt,
  klasseFuer,
  meineSchueler,
  meineTutoren,
  nachrichtenIn,
  nameFuer,
  personVon,
  profilVon,
  unterhaltungenVon,
  vornameVon,
} from "@/lib/abfragen"
import { blockieren, nachrichtMelden, nachrichtSenden, unterhaltungGelesen, unterhaltungMit, vorschlagBeantworten } from "@/lib/aktionen"
import { chatZeit, datumKurz, relativerTag, schultag, zeitspanne, type ISODatum, type Uhrzeit } from "@/lib/dates"
import { TESTPERSONEN, type Daten, type Nachricht, type Ort, type Person } from "@/lib/modell"
import { aendere, gespeichert, schreibe } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"
import { deutsch, passtZu } from "@/lib/suche"

// ---------------------------------------------------------------------------
// Kleine Helfer
// ---------------------------------------------------------------------------

/** Kurzer Hinweis, wer das ist: aus den Rollen der Person */
function rollenHinweis(p: Person | undefined) {
  if (!p) return ""
  if (p.rollen.includes("schuladmin")) return "Verwaltung"
  if (p.rollen.includes("lehrperson")) return "Lehrperson"
  if (p.rollen.includes("tutor")) return "Tutor"
  return "Schüler"
}

const istPersonal = (p: Person | undefined) => !!p && (p.rollen.includes("lehrperson") || p.rollen.includes("schuladmin"))

type Eintrag = { n: Nachricht; zeit: string }

/** Nachrichten eines Chats, die älteste zuerst (mit der Zeit für Reihenfolge und Tages-Trenner) */
function verlaufVon(d: Daten, unterhaltungId: string): Eintrag[] {
  return nachrichtenIn(d, unterhaltungId).map((n) => ({ n, zeit: n.zeit }))
}

/** Text für die Vorschau in der Liste */
function vorschau(n: Nachricht, eigene: boolean) {
  const inhalt = n.vorschlag ? "Terminvorschlag" : n.datei && !n.text ? `Datei: ${n.datei}` : n.text
  return eigene ? `Du: ${inhalt}` : inhalt
}

/** Wem darf ich eine neue Nachricht schreiben? Lehrpersonen und Verwaltung allen, Schüler nur ihrem Umfeld. */
function erreichbare(d: Daten, ich: string): Person[] {
  const selbst = personVon(d, ich)
  let ids: string[]
  if (istPersonal(selbst)) {
    ids = d.personen.map((p) => p.id)
  } else {
    const kursLehrer = d.anmeldungen
      .filter((a) => a.schuelerId === ich)
      .map((a) => d.kurse.find((k) => k.id === a.kursId && k.status === "aktiv")?.lehrpersonId)
      .filter((id): id is string => !!id)
    ids = [
      ...meineTutoren(d, ich).map((t) => t.person.id),
      ...meineSchueler(d, ich).map((s) => s.person.id),
      ...kursLehrer,
      ...d.personen.filter((p) => p.rollen.includes("schuladmin")).map((p) => p.id),
      ...unterhaltungenVon(d, ich).map((c) => c.partnerId),
    ]
  }
  return [...new Set(ids)]
    .map((id) => personVon(d, id))
    .filter((p): p is Person => !!p && p.id !== ich && p.status === "aktiv" && darfSchreiben(d, ich, p.id))
    .sort((a, b) => deutsch.compare(a.nachname, b.nachname) || deutsch.compare(a.vorname, b.vorname))
}

/** Grüner Punkt nur, wenn die Person es eingeschaltet hat UND die Schule es erlaubt */
const zeigtOnline = (d: Daten, id: string) => d.einstellungen.datenschutz.onlineStatusErlaubt && d.privatsphaere[id]?.onlineStatus === true

function plusMinuten(von: Uhrzeit, minuten: number): Uhrzeit {
  const [h, m] = von.split(":").map(Number)
  const gesamt = h * 60 + m + minuten
  return `${String(Math.floor(gesamt / 60)).padStart(2, "0")}:${String(gesamt % 60).padStart(2, "0")}`
}

/** Chat öffnen oder schließen, ohne die Seite neu zu laden: Die Adresse ist die einzige Quelle */
function setzeAdresse(partnerId: string | null, neuerEintrag: boolean) {
  const ziel = partnerId ? `?mit=${encodeURIComponent(partnerId)}` : window.location.pathname
  if (neuerEintrag) window.history.pushState(null, "", ziel)
  else window.history.replaceState(null, "", ziel)
}

const kartenRahmen = "overflow-hidden rounded-card bg-card shadow-weich ring-1 ring-linie/70"

/** Anker der Chat-Karte: Die Meldungen der Verwaltung rollen nach „Anschreiben“ hierher */
export const CHATS_ID = "chats"

/**
 * Chat mit einer Person beginnen (nur aus Klick-Handlern): legt die Unterhaltung an, falls es sie noch nicht gibt.
 * Die Unterhaltung merkt sich, wer sie begonnen hat (begonnenVon): Ein Chat ohne Nachricht steht nur bei dieser
 * Person in der Liste. Die andere Seite erfährt erst mit der ersten Nachricht davon, sonst sähe sie, dass jemand
 * sie „fast“ angeschrieben hat.
 */
export function chatBeginnen(ich: string, partnerId: string) {
  const uid = unterhaltungMit(ich, partnerId)
  // Seltener Rest-Fall: Die andere Person hat denselben Chat schon leer begonnen (begonnenVon ist sie), und jetzt
  // beginnt man ihn selbst, etwa die Verwaltung über „Beide anschreiben“. Die Unterhaltung kennt nur EINE Person,
  // die begonnen hat, also bliebe der Chat in der eigenen Liste verborgen, auch nach dem Neuladen. Haben ihn beide
  // begonnen, darf er bei beiden stehen: begonnenVon fällt weg. (Leere Chats gibt es nur unter den neu angelegten.)
  const g = gespeichert()
  const u = g.neu.unterhaltungen?.find((x) => x.id === uid)
  const leer = !g.neu.nachrichten?.some((n) => n.unterhaltungId === uid)
  if (u?.begonnenVon && u.begonnenVon !== ich && leer) schreibe((neu) => aendere(neu, "unterhaltungen", uid, { begonnenVon: undefined }))
  return uid
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

/** Platzhalter, solange die Adresse (?mit=…) noch gelesen wird */
export function NachrichtenLaden() {
  return <div className={cn(kartenRahmen, "h-80 bg-vertieft/60 motion-safe:animate-pulse md:h-[calc(100dvh-21rem)] md:min-h-[440px]")} aria-hidden="true" />
}

export function NachrichtenScreen() {
  const { ich, bereich, daten: d } = useAnsicht()
  const mit = useSearchParams().get("mit")
  const amHandy = useIsMobile()
  const [suche, setSuche] = useState("")
  const [auswahlOffen, setAuswahlOffen] = useState(false)

  // Auf schmalen Bildschirmen ersetzt der offene Chat die Liste. Schließt man ihn, landet der Fokus wieder auf
  // dem Chat in der Liste, aus dem man kommt (sonst stünde er nach „Zurück“ nirgends).
  // (Gesucht wird nur in der eigenen Liste: Next hält besuchte Seiten verborgen im Dokument, mit denselben Knöpfen.)
  const vorherMit = useRef<string | null>(null)
  const liste = useRef<HTMLElement>(null)
  useEffect(() => {
    const alt = vorherMit.current
    vorherMit.current = mit
    if (!alt || mit || !window.matchMedia("(max-width: 1023px)").matches) return
    liste.current?.querySelector<HTMLElement>(`[data-chat-partner="${CSS.escape(alt)}"]`)?.focus({ preventScroll: true })
  }, [mit])

  if (!d.einstellungen.module.chat) {
    return <Leer icon={MessageCircleOff} titel="Der Chat ist ausgeschaltet" text="An deiner Schule sind Nachrichten in der App gerade nicht freigeschaltet. Die Verwaltung kann das in den Einstellungen ändern." />
  }

  const gesperrt = elternOkOffen(d, ich)
  // Frisch begonnene Chats ohne Nachricht stehen oben, sonst der neueste zuerst (so sortiert die Abfrage).
  // Leere Chats, die jemand anderes begonnen hat, lässt die Abfrage weg, bis darin etwas steht. Nur wenn so ein
  // Chat gerade offen ist (etwa über einen Link mit ?mit=…), steht er in der Liste, damit die Markierung stimmt.
  const ausAbfrage = unterhaltungenVon(d, ich)
  const offenerLeerer = d.unterhaltungen
    .filter((u) => u.teilnehmer.includes(ich) && !!mit && u.teilnehmer.includes(mit) && mit !== ich && !ausAbfrage.some((c) => c.unterhaltung.id === u.id))
    .map((u) => ({ unterhaltung: u, partnerId: mit ?? ich, letzte: undefined, ungelesen: 0 }))
  const chats = [...offenerLeerer, ...ausAbfrage]
  // Umlaute in jeder Schreibweise: „Müller“ findet man auch mit „mueller“ oder „muller“
  const sichtbar = chats.filter((c) => passtZu(nameFuer(d, c.partnerId, ich), suche))

  function oeffnen(partnerId: string) {
    const chat = chats.find((c) => c.partnerId === partnerId)
    if (chat) unterhaltungGelesen(chat.unterhaltung.id, ich)
    setzeAdresse(partnerId, !mit)
  }

  return (
    <>
      {/* Am Handy klebt der offene Chat am Bildschirm: Solange blendet diese Karte nicht ein (eine Karte in Bewegung wäre
          sein Bezug, und er säße kurz an der falschen Stelle) */}
      <div id={CHATS_ID} data-ohne-welle={mit && amHandy ? "" : undefined} className={cn(kartenRahmen, "grid scroll-mt-24 grid-cols-1 md:h-[calc(100dvh-21rem)] md:min-h-[440px] lg:grid-cols-[272px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]")}>
        {/* Liste: auf schmalen Bildschirmen die erste Ansicht, am Computer die linke Spalte. Am Handy bleibt sie unter dem
            offenen Chat stehen: Er schiebt sich darüber und gibt sie beim Schließen an derselben Stelle wieder frei. */}
        <aside ref={liste} className={cn("flex min-h-0 flex-col lg:border-r lg:border-linie", mit && "md:max-lg:hidden")} aria-label="Deine Chats">
          <div className="grid grid-cols-1 gap-2 p-3 md:p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Chats durchsuchen" aria-label="Chats nach Namen durchsuchen" className="pl-9" />
            </div>
            <Button variant="secondary" onClick={() => setAuswahlOffen(true)} disabled={gesperrt}>
              <SquarePen />
              Neue Nachricht
            </Button>
            {gesperrt ? <p className="text-xs text-muted-foreground">Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p> : null}
          </div>

          {chats.length === 0 ? (
            <div className="px-3 pb-4">
              <Leer icon={MessageCircle} titel="Noch keine Chats" text="Sobald du jemandem schreibst oder jemand dir schreibt, steht der Chat hier." className="py-8" />
            </div>
          ) : sichtbar.length === 0 ? (
            <p className="px-4 pb-6 text-small text-muted-foreground" role="status">
              Kein Chat mit „{suche.trim()}“ gefunden.
            </p>
          ) : (
            <ul className="relative grid min-h-0 grid-cols-1 content-start gap-1 overflow-y-auto px-2 pt-1 pb-2">
              <li aria-hidden="true" className="contents">
                <GleitMarke className="rounded-tile bg-marke-hell" />
              </li>
              {sichtbar.map((c) => {
                const partner = personVon(d, c.partnerId)
                const klasse = klasseFuer(d, c.partnerId, ich)
                const aktiv = mit === c.partnerId
                return (
                  <li key={c.unterhaltung.id}>
                    <button
                      type="button"
                      onClick={() => oeffnen(c.partnerId)}
                      aria-current={aktiv ? "true" : undefined}
                      data-chat-partner={c.partnerId}
                      className="relative flex w-full items-center gap-3 rounded-tile p-2.5 text-left outline-none hover:bg-vertieft/70 focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {aktiv ? <GleitZiel className="rounded-tile bg-marke-hell" /> : null}
                      <PersonAvatar id={c.partnerId} online={zeigtOnline(d, c.partnerId)} className="relative" />
                      <span className="relative grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-bold">{nameFuer(d, c.partnerId, ich)}</span>
                          {c.letzte ? <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{chatZeit(c.letzte.zeit, d.heute)}</span> : null}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {rollenHinweis(partner)}
                          {klasse ? ` · ${klasse}` : ""}
                          {c.unterhaltung.blockiertVon === ich ? " · blockiert" : ""}
                        </span>
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn("truncate text-small", c.ungelesen ? "font-bold text-foreground" : "text-muted-foreground")}>
                            {c.letzte ? vorschau(c.letzte, c.letzte.von === ich) : "Noch keine Nachricht"}
                          </span>
                          {c.ungelesen ? (
                            <span className="shrink-0 rounded-[8px] bg-marke px-1.5 text-xs font-bold text-primary-foreground tabular-nums">
                              {c.ungelesen}
                              <span className="sr-only"> ungelesen</span>
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        {mit ? (
          <ChatBereich key={mit} d={d} ich={ich} partnerId={mit} mitLeiste={bereich === "student"} gesperrt={gesperrt} />
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center max-lg:hidden">
            <span className="flex size-16 items-center justify-center rounded-card bg-lila text-marke-tief">
              <MessageCircle className="size-8" aria-hidden="true" />
            </span>
            <p className="font-heading text-h3">Wähle links einen Chat</p>
            <p className="max-w-sm text-small text-muted-foreground">Oder beginne mit „Neue Nachricht“ einen neuen. Ungelesene Nachrichten erkennst du an der Zahl neben dem Namen.</p>
          </div>
        )}
      </div>

      <PersonenAuswahl
        d={d}
        ich={ich}
        open={auswahlOffen}
        onOpenChange={setAuswahlOffen}
        onWahl={(id) => {
          // Die Unterhaltung wird gleich hier angelegt, nicht erst beim Zeichnen des Chats
          const uid = chatBeginnen(ich, id)
          unterhaltungGelesen(uid, ich)
          setAuswahlOffen(false)
          setSuche("")
          setzeAdresse(id, !mit)
        }}
      />
    </>
  )
}

// ---------------------------------------------------------------------------
// Neue Nachricht: Person auswählen
// ---------------------------------------------------------------------------

const gruppen = ["Verwaltung", "Lehrperson", "Tutor", "Schüler"] as const
const gruppenTitel: Record<(typeof gruppen)[number], string> = { Verwaltung: "Verwaltung", Lehrperson: "Lehrpersonen", Tutor: "Tutorinnen und Tutoren", Schüler: "Schülerinnen und Schüler" }

function PersonenAuswahl({ d, ich, open, onOpenChange, onWahl }: { d: Daten; ich: string; open: boolean; onOpenChange: (o: boolean) => void; onWahl: (id: string) => void }) {
  const [suche, setSuche] = useState("")
  const personal = istPersonal(personVon(d, ich))
  const alle = open ? erreichbare(d, ich) : []
  // Name und Klasse zusammen: „Lena 4b“ findet man so, „Müller“ auch mit „mueller“ oder „muller“
  const treffer = alle.filter((p) => passtZu(`${nameFuer(d, p.id, ich)} ${klasseFuer(d, p.id, ich) ?? ""}`, suche))

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setSuche("")
        onOpenChange(o)
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_auto_minmax(0,1fr)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Neue Nachricht</DialogTitle>
          <DialogDescription>
            {personal
              ? "Du kannst allen aktiven Personen der Schule schreiben."
              : "Du kannst deinen Tutorinnen und Tutoren, deinen Schülerinnen und Schülern, den Lehrpersonen deiner Förderkurse und der Verwaltung schreiben."}
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Name oder Klasse" aria-label="Person suchen" className="pl-9" />
        </div>
        <div className="-mx-2 min-h-0 overflow-y-auto px-2 py-1" style={{ maxHeight: "50dvh" }}>
          {treffer.length === 0 ? (
            <p className="py-6 text-center text-small text-muted-foreground" role="status">
              {alle.length === 0 ? "Im Moment gibt es niemanden, dem du schreiben kannst." : "Niemand gefunden."}
            </p>
          ) : (
            gruppen.map((g) => {
              const liste = treffer.filter((p) => rollenHinweis(p) === g)
              if (!liste.length) return null
              return (
                <section key={g} className="grid grid-cols-1 gap-1 pb-3">
                  <h3 className="px-2 text-label text-muted-foreground uppercase">{gruppenTitel[g]}</h3>
                  <ul className="grid grid-cols-1 gap-0.5">
                    {liste.map((p) => {
                      const klasse = klasseFuer(d, p.id, ich)
                      return (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSuche("")
                              onWahl(p.id)
                            }}
                            className="flex w-full items-center gap-3 rounded-ctl p-2 text-left outline-none hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <PersonAvatar id={p.id} size="sm" />
                            <span className="min-w-0 flex-1 truncate font-bold">{nameFuer(d, p.id, ich)}</span>
                            {klasse ? <span className="shrink-0 text-xs text-muted-foreground">{klasse}</span> : null}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Ein Chat
// ---------------------------------------------------------------------------

const meldeGruende = ["Beleidigung", "Belästigung", "Spam", "Sonstiges"] as const

// Dass nur der Dateiname gesendet wird, erklären wir einmal pro Besuch, nicht bei jeder Datei (nur im Klick gesetzt)
let dateiErklaert = false

function ChatBereich({ d, ich, partnerId, mitLeiste, gesperrt }: { d: Daten; ich: string; partnerId: string; mitLeiste: boolean; gesperrt: boolean }) {
  const hinweisId = useId()
  const partner = personVon(d, partnerId)
  const selbst = personVon(d, ich)
  const unterhaltung = d.unterhaltungen.find((u) => u.teilnehmer.includes(ich) && u.teilnehmer.includes(partnerId))
  const uid = unterhaltung?.id
  const verlauf = uid ? verlaufVon(d, uid) : []
  const ungelesen = verlauf.filter((e) => e.n.von !== ich && e.n.zeit > (unterhaltung?.gelesenBis[ich] ?? "")).length

  // Was beim Öffnen schon da war, springt am Computer der Reihe nach auf. Neues kommt mit eigener Feder.
  const [schonDa] = useState(verlauf.length)

  const [text, setText] = useState("")
  const [gesendet, setGesendet] = useState(0)
  const [infoOffen, setInfoOffen] = useState(false)
  const [vorschlagOffen, setVorschlagOffen] = useState(false)
  // Die gemeldete Nachricht bleibt beim Schließen stehen, damit der Dialog nicht mitten im Ausblenden springt
  const melden = useRueckfrage<Nachricht>()
  const meldeZiel = melden.ziel
  const [meldeGrund, setMeldeGrund] = useState<string | null>(null)
  const [blockFrage, setBlockFrage] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const dateiFeld = useRef<HTMLInputElement>(null)
  const bereichRef = useRef<HTMLElement>(null)
  const zurueckRef = useRef<HTMLButtonElement>(null)
  const amHandy = useIsMobile()

  // Am Handy liegt der offene Chat über der ganzen Seite. Damit Tastatur und Screenreader nicht in die verdeckte
  // Seite dahinter geraten, wird alles andere so lange stillgelegt (inert): Kopfzeile, Seitenleiste, Überschrift,
  // Fußzeile. Erreichbar bleiben der Chat selbst, die untere Leiste (sie ist weiter zu sehen) und alles, was
  // später über dem Chat aufgeht (Menüs, Dialoge, Meldungen). Beim Schließen wird alles wieder freigegeben.
  useEffect(() => {
    const start = bereichRef.current
    if (!amHandy || !start) return
    const stillgelegt = new Set<HTMLElement>()
    const bleibt = 'nav[aria-label="Schnellzugriff"], [data-sonner-toaster], [data-radix-portal], [data-radix-popper-content-wrapper], [aria-live]'
    // Nur innerhalb der App-Hülle: Was direkt im <body> steht (Dialoge, Menüs und Meldungen hängen sich dort an),
    // bleibt unberührt. Sonst würde ein Dialog, der über dem Chat aufgeht, selbst stillgelegt und schlösse beim
    // ersten Tippen hinein.
    const eltern: HTMLElement[] = []
    for (let el: HTMLElement = start; el.parentElement && el.parentElement !== document.body; el = el.parentElement) eltern.push(el)
    // Nach einem Neuladen übernimmt React Kopfzeile und Seitenleiste erst etwas später (sie kommen nachgeliefert).
    // Bis dahin darf ihr HTML nicht verändert werden, sonst passt es nicht mehr zu dem vom Server. Ob React ein
    // Element schon übernommen hat, erkennt man an seinem internen Schlüssel am DOM-Knoten.
    const uebernommen = (el: HTMLElement) => Object.keys(el).some((k) => k.startsWith("__reactFiber$") || k.startsWith("__reactProps$"))
    let wartet = false
    function stilllegen() {
      wartet = false
      for (const el of eltern) {
        for (const nachbar of Array.from(el.parentElement?.children ?? [])) {
          if (!(nachbar instanceof HTMLElement) || nachbar === el || nachbar.inert) continue
          if (["SCRIPT", "STYLE", "LINK", "TEMPLATE", "NEXT-ROUTE-ANNOUNCER"].includes(nachbar.tagName)) continue
          if (nachbar.matches(bleibt) || nachbar.querySelector('nav[aria-label="Schnellzugriff"], [data-sonner-toaster]')) continue
          if (!uebernommen(nachbar)) {
            wartet = true
            continue
          }
          nachbar.inert = true
          stillgelegt.add(nachbar)
        }
      }
    }
    stilllegen()
    // Kopfzeile und Fußzeile kommen nach einem Neuladen erst etwas später dazu: dann nachziehen
    const waechter = new MutationObserver(stilllegen)
    for (const el of eltern) if (el.parentElement) waechter.observe(el.parentElement, { childList: true })
    // Was React noch nicht übernommen hat, wird kurz darauf noch einmal versucht, so lange der Chat offen ist
    // (ohne Obergrenze: Nachgelieferte Teile können bei langsamer Verbindung spät kommen; wartet nichts, tut der
    // Takt nichts)
    const takt = window.setInterval(() => {
      if (wartet) stilllegen()
    }, 250)
    // Die Liste, aus der man kam, ist jetzt verdeckt: Der Fokus geht in den Chat
    zurueckRef.current?.focus({ preventScroll: true })
    return () => {
      waechter.disconnect()
      window.clearInterval(takt)
      for (const el of stillgelegt) el.inert = false
    }
  }, [amHandy])

  // Kommt man mit offenem Chat auf die Seite (Neuladen, Link aus einer Benachrichtigung), blendet die Seite gerade ein.
  // Solange läge der Chat am Handy (fixed) mit ihr zusammen unter der Kopfzeile. Er deckt die Seite ohnehin ganz ab:
  // das Einblenden darum sofort beenden, noch bevor gezeichnet wird.
  useLayoutEffect(() => {
    if (!amHandy) return
    for (let el = bereichRef.current?.parentElement; el && el !== document.body; el = el.parentElement) {
      for (const a of el.getAnimations()) a.finish()
    }
  }, [amHandy])

  // Am Handy steht die Seite unter dem Chat still (sonst rollte sie unter dem Finger mit, und die Liste stünde nach dem
  // Schließen woanders). Geschlossen wird mit dem Pfeil, mit „Zurück“ am Gerät oder über „Chats“ in der unteren Leiste:
  // Jedes Mal gleitet der Chat nach rechts hinaus.
  useEffect(() => {
    if (!amHandy) return
    const pfad = window.location.pathname
    const hinaus = () => bereichRef.current && hinausschieben(bereichRef.current)
    const zurueckAmGeraet = (e: PopStateEvent) => {
      // Hat der Browser den Wechsel schon selbst gezeigt (Wischen vom Rand), nicht noch einmal
      if (!e.hasUAVisualTransition && window.location.pathname === pfad && !new URLSearchParams(window.location.search).has("mit")) hinaus()
    }
    const geklickt = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null
      if (link && link.pathname === pfad && !link.search) hinaus()
    }
    document.documentElement.style.overflow = "hidden"
    window.addEventListener("popstate", zurueckAmGeraet)
    document.addEventListener("click", geklickt)
    return () => {
      document.documentElement.style.overflow = ""
      window.removeEventListener("popstate", zurueckAmGeraet)
      document.removeEventListener("click", geklickt)
    }
  }, [amHandy])

  // Wer über einen Link (?mit=…) direkt im Chat landet, hat ihn gesehen: als gelesen merken.
  // Läuft erst nach dem Zeichnen, nie währenddessen.
  useEffect(() => {
    if (uid && ungelesen > 0) unterhaltungGelesen(uid, ich)
  }, [uid, ungelesen, ich])

  // Bei neuen Nachrichten nur den Chat-Bereich ans Ende schieben, nicht die ganze Seite. Beim Öffnen steht er sofort
  // dort, danach rollt er weich nach.
  const gezeigt = useRef<string | undefined>(undefined)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: gezeigt.current === uid && !wenigerBewegung() ? "smooth" : "instant" })
    gezeigt.current = uid
  }, [uid, verlauf.length])

  const zurueck = (
    <Button
      ref={zurueckRef}
      variant="ghost"
      size="icon"
      className="lg:hidden"
      aria-label="Zurück zu allen Chats"
      onClick={() => {
        if (amHandy && bereichRef.current) hinausschieben(bereichRef.current)
        setzeAdresse(null, false)
      }}
    >
      <ArrowLeft className="size-5" />
    </Button>
  )
  // Wechselt man am Computer den Chat, bleibt der Rahmen stehen (data-ohne-welle), nur Name und Nachrichten bewegen sich.
  // Am Handy liegt der offene Chat über der ganzen Seite und endet über der unteren Leiste (samt Fassung um
  // den Hauptknopf), damit das Eingabefeld nie verdeckt ist. Auf mittleren Breiten ersetzt er die Liste in der
  // Karte, am Computer ist er die rechte Spalte.
  const rahmen = cn(
    "flex min-h-0 min-w-0 flex-col bg-card max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-[35] max-md:h-dvh max-md:bg-background max-md:pt-[env(safe-area-inset-top)]",
    // Schiebt sich von rechts über die Liste (und beim Schließen wieder hinaus, siehe hinausschieben)
    "max-md:shadow-[-16px_0_40px_rgb(0_0_0/0.22)] max-md:motion-safe:animate-in max-md:motion-safe:duration-480 max-md:motion-safe:ease-feder-satt max-md:motion-safe:slide-in-from-right",
    mitLeiste ? "max-md:pb-[calc(7rem+env(safe-area-inset-bottom))]" : "max-md:pb-[env(safe-area-inset-bottom)]"
  )

  if (!partner || partnerId === ich) {
    return (
      <section ref={bereichRef} data-ohne-welle="" className={rahmen} aria-label="Chat">
        <div className="flex items-center gap-2 border-b border-linie p-3">{zurueck}</div>
        <div className="flex flex-1 items-center justify-center p-6">
          <Leer icon={MessageCircleOff} titel="Diesen Chat gibt es nicht" text="Die Person wurde nicht gefunden. Wähle einen Chat aus deiner Liste." className="border-0" />
        </div>
      </section>
    )
  }

  const name = nameFuer(d, partnerId, ich)
  const vorname = vornameVon(d, partnerId)
  const klasse = klasseFuer(d, partnerId, ich)
  const blockiertVonMir = unterhaltung?.blockiertVon === ich
  const mitPersonal = istPersonal(partner) || istPersonal(selbst)
  const blockiert = !!unterhaltung?.blockiertVon
  const inaktiv = partner.status !== "aktiv"
  const darf = !!unterhaltung || darfSchreiben(d, ich, partnerId)
  // Die Verwaltung muss erreichbar bleiben (Klärungsfälle, Datenanfragen) und blockiert selbst niemanden
  const blockierenMoeglich = !partner.rollen.includes("schuladmin") && !selbst?.rollen.includes("schuladmin")
  // Lesebestätigung nur, wenn BEIDE sie eingeschaltet haben
  const lesebestaetigung = d.privatsphaere[ich]?.lesebestaetigung === true && d.privatsphaere[partnerId]?.lesebestaetigung === true
  const partnerGelesen = unterhaltung?.gelesenBis[partnerId] ?? ""
  const letzteEigene = [...verlauf].reverse().find((e) => e.n.von === ich)
  const gelesenMarke = lesebestaetigung && letzteEigene && partnerGelesen >= letzteEigene.zeit ? letzteEigene.n.id : null

  // Terminvorschlag: nur unter Schülern, und nur in Fächern, in denen eine der beiden Seiten Nachhilfe gibt.
  // Geben beide dasselbe Fach, stehen beide Richtungen zur Wahl; wer Nachhilfe gibt, steht im Vorschlag.
  const ichTutor = !!selbst?.rollen.includes("tutor") && !(d.nurSchueler && ich === TESTPERSONEN.schueler)
  const meineFaecher = ichTutor ? (profilVon(d, ich)?.faecher ?? []) : []
  const partnerFaecher = partner.rollen.includes("tutor") ? (profilVon(d, partnerId)?.faecher ?? []) : []
  const unterSchuelern = !!selbst?.rollen.includes("schueler") && partner.rollen.includes("schueler")
  const meineWahl: VorschlagWahl[] = meineFaecher.map((fach) => ({ fach, tutorId: ich }))
  const partnerWahl: VorschlagWahl[] = partnerFaecher.map((fach) => ({ fach, tutorId: partnerId }))
  // Voreingestellt ist die Richtung, die es zwischen den beiden schon gibt: Wer bisher bei der anderen Person
  // gelernt hat, schlägt zuerst wieder so einen Termin vor.
  const lerneBeiPartner = d.termine.some((t) => t.schuelerId === ich && t.tutorId === partnerId) && !d.termine.some((t) => t.tutorId === ich && t.schuelerId === partnerId)
  const vorschlagWahl = !unterSchuelern ? [] : lerneBeiPartner ? [...partnerWahl, ...meineWahl] : [...meineWahl, ...partnerWahl]
  const schreibenAus = blockiert || inaktiv || !darf || gesperrt

  function senden(inhalt: string, extra: Pick<Nachricht, "vorschlag" | "datei"> = {}) {
    if (schreibenAus) return
    const id = uid ?? unterhaltungMit(ich, partnerId)
    // Erst als gelesen merken (räumt auch die Benachrichtigung weg), dann senden
    unterhaltungGelesen(id, ich)
    nachrichtSenden(id, ich, inhalt, extra)
  }

  return (
    <section ref={bereichRef} data-ohne-welle="" className={rahmen} aria-label={`Chat mit ${name}`}>
      <header className="flex items-center gap-2 border-b border-linie p-3 md:gap-3 md:p-4">
        {zurueck}
        <PersonAvatar id={partnerId} size="default" online={zeigtOnline(d, partnerId)} className="md:motion-safe:animate-in md:motion-safe:duration-500 md:motion-safe:ease-feder md:motion-safe:fade-in-0 md:motion-safe:zoom-in-50" />
        <div className="grid min-w-0 flex-1 grid-cols-1 md:motion-safe:animate-in md:motion-safe:duration-420 md:motion-safe:ease-feder-weich md:motion-safe:fade-in-0 md:motion-safe:slide-in-from-left-3">
          <h2 className="truncate font-heading text-h3">{name}</h2>
          <p className="truncate text-small text-muted-foreground">
            {rollenHinweis(partner)}
            {klasse ? ` · ${klasse}` : ""}
            {zeigtOnline(d, partnerId) ? " · online" : ""}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Mehr zum Chat mit ${name}`}>
              <EllipsisVertical className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" collisionPadding={12} className="w-64">
            {!blockierenMoeglich ? (
              <DropdownMenuLabel className="px-3 py-2 font-medium">Chats mit der Verwaltung können nicht blockiert werden, damit Rückfragen ankommen.</DropdownMenuLabel>
            ) : !unterhaltung ? (
              <DropdownMenuLabel className="px-3 py-2 font-medium">Blockieren kannst du, sobald es hier eine Nachricht gibt.</DropdownMenuLabel>
            ) : blockiertVonMir ? (
              <DropdownMenuItem
                className="h-10 gap-2 px-3 font-semibold"
                onSelect={() => {
                  blockieren(unterhaltung.id, ich, false)
                  toast.success("Blockierung aufgehoben", { description: `Du und ${vorname} könnt euch wieder schreiben.` })
                }}
              >
                <Ban />
                Blockierung aufheben
              </DropdownMenuItem>
            ) : blockiert ? (
              <DropdownMenuLabel className="px-3 py-2 font-medium">Hier kannst du gerade nicht schreiben.</DropdownMenuLabel>
            ) : (
              <DropdownMenuItem variant="destructive" className="h-10 gap-2 px-3 font-semibold" onSelect={() => setBlockFrage(true)}>
                <Ban />
                Blockieren
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Bleibt immer sichtbar: wer mitlesen kann und wie lange Nachrichten bleiben */}
      <div className="flex items-start gap-2 border-b border-linie bg-minze/40 px-3 py-2 text-xs md:px-4">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-gut-text dark:text-foreground" aria-hidden="true" />
        <p className={cn("min-w-0 flex-1", !infoOffen && "max-md:line-clamp-1")}>
          {/* Schreibt man selbst mit Verwaltung oder einer Lehrperson, wäre „lesen nicht mit“ widersprüchlich */}
          Nur ihr zwei seht diesen Chat. {mitPersonal ? "Sonst liest niemand mit" : "Verwaltung und Lehrpersonen lesen nicht mit"}; gemeldete Nachrichten werden geprüft. Nachrichten
          werden nach {d.einstellungen.datenschutz.nachrichtenTage} Tagen ohne gemeinsamen Termin gelöscht.
        </p>
        <button
          type="button"
          aria-expanded={infoOffen}
          onClick={() => setInfoOffen((o) => !o)}
          className="-my-2 shrink-0 rounded-[8px] px-1.5 py-3 font-bold underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
        >
          {infoOffen ? "Weniger" : "Mehr"}
        </button>
      </div>

      <div
        ref={box}
        role="log"
        aria-live="polite"
        aria-label={`Nachrichten mit ${name}`}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain bg-papier/60 p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:p-4"
      >
        {verlauf.length === 0 ? (
          <div className="m-auto grid max-w-xs grid-cols-1 justify-items-center gap-2 text-center">
            <PersonAvatar id={partnerId} size="xl" lebendig />
            <p className="font-heading text-h3">Noch keine Nachricht</p>
            <p className="text-small text-muted-foreground">{darf ? `Schreib ${vorname} die erste Nachricht.` : "Hier wurde noch nichts geschrieben."}</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {verlauf.map(({ n, zeit }, i) => {
              const tag = zeit.slice(0, 10)
              const neuerTag = i === 0 || verlauf[i - 1].zeit.slice(0, 10) !== tag
              const eigene = n.von === ich
              const meinMelden = d.meldungen.find((m) => m.nachrichtId === n.id && m.von === ich)
              const gemeldet = !!meinMelden
              return (
                <motion.div
                  key={n.id}
                  // Springt aus der eigenen Ecke auf: rechts unten von mir, links unten von der anderen Person
                  initial={{ opacity: 0, y: 20, scale: 0.84 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 440, damping: 25, mass: 0.75, opacity: { duration: 0.15 } }}
                  style={{ originX: eigene ? 1 : 0, originY: 1, animationDelay: i < schonDa ? `${Math.min(schonDa - 1 - i, 9) * 32}ms` : undefined }}
                  className={cn(
                    "grid grid-cols-1 gap-3",
                    i < schonDa && "md:motion-safe:animate-in md:motion-safe:duration-420 md:motion-safe:ease-feder-weich md:motion-safe:fill-mode-backwards md:motion-safe:fade-in-0 md:motion-safe:zoom-in-90 md:motion-safe:slide-in-from-bottom-3"
                  )}
                >
                  {neuerTag ? <p className="mx-auto rounded-[8px] bg-vertieft px-3 py-1 text-xs font-bold text-muted-foreground">{relativerTag(tag, d.heute)}</p> : null}
                  <div className={cn("flex items-end gap-2", eigene && "flex-row-reverse")}>
                    {eigene ? null : <PersonAvatar id={n.von} size="sm" />}
                    <div className={cn("grid min-w-0 max-w-[80%] grid-cols-1 gap-1 md:max-w-[70%]", eigene ? "justify-items-end" : "justify-items-start")}>
                      <span className="sr-only">{eigene ? "Du" : name}:</span>
                      {n.vorschlag ? (
                        <VorschlagKarte d={d} ich={ich} n={n} gesperrt={gesperrt || blockiert} />
                      ) : (
                        <div className={cn("rounded-[18px] px-3.5 py-2", eigene ? "rounded-br-[6px] bg-marke text-primary-foreground" : "rounded-bl-[6px] bg-card shadow-weich ring-1 ring-linie/70")}>
                          {n.datei ? (
                            <p className={cn("inline-flex max-w-full items-center gap-1.5 rounded-[8px] px-2 py-1 text-small font-bold", eigene ? "bg-black/15" : "bg-vertieft")}>
                              <Paperclip className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="sr-only">Datei: </span>
                              <span className="truncate">{n.datei}</span>
                            </p>
                          ) : null}
                          {n.text ? <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{n.text}</p> : null}
                          <p className={cn("mt-0.5 text-[0.7rem] tabular-nums", eigene ? "text-right font-semibold" : "text-muted-foreground")}>{n.zeit.slice(11, 16)}</p>
                        </div>
                      )}
                      {n.vorschlag ? <p className="text-[0.7rem] text-muted-foreground tabular-nums">{n.zeit.slice(11, 16)}</p> : null}
                    </div>
                    {eigene ? null : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" aria-label={`Mehr zur Nachricht von ${vorname} um ${n.zeit.slice(11, 16)}`}>
                            <EllipsisVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        {/* Rechtsbündig am Knopf und mit Abstand zum Rand: Am Handy klebte das Menü sonst am Bildschirmrand */}
                        <DropdownMenuContent align="end" collisionPadding={12} className="w-52">
                          <DropdownMenuItem
                            className="h-10 gap-2 px-3 font-semibold"
                            disabled={gemeldet}
                            onSelect={() => {
                              setMeldeGrund(null)
                              melden.oeffnen(n)
                            }}
                          >
                            <Flag />
                            {gemeldet ? "Schon gemeldet" : "Melden"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                  {/* Unter der Blase, damit der Avatar an der Blase bleibt */}
                  {gemeldet ? (
                    <p className="-mt-2 flex items-center gap-1 pl-10 text-[0.7rem] font-bold text-muted-foreground">
                      <Flag className="size-3" aria-hidden="true" />
                      {meinMelden?.status === "erledigt" ? "Gemeldet, die Verwaltung hat sich darum gekümmert" : "Gemeldet, die Verwaltung prüft das"}
                    </p>
                  ) : null}
                  {gelesenMarke === n.id ? (
                    <p className="-mt-2 flex items-center justify-end gap-1 text-[0.7rem] font-bold text-muted-foreground">
                      <CheckCheck className="size-3.5" aria-hidden="true" />
                      gelesen
                    </p>
                  ) : null}
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
      </div>

      {gesperrt ? (
        <div className="border-t border-linie p-3">
          <Hinweis art="achtung">
            <p>Du kannst mitlesen. Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
          </Hinweis>
        </div>
      ) : blockiert ? (
        <div className="grid grid-cols-1 gap-2 border-t border-linie p-3">
          <Hinweis art="achtung" titel={blockiertVonMir ? `Du hast ${vorname} blockiert` : "Hier kannst du gerade nicht schreiben"}>
            <p>{blockiertVonMir ? "Ihr könnt euch gerade nicht schreiben. Du kannst das jederzeit aufheben." : "Hier können gerade keine Nachrichten geschickt werden."}</p>
          </Hinweis>
          {blockiertVonMir && unterhaltung ? (
            <Button
              variant="outline"
              className="justify-self-start"
              onClick={() => {
                blockieren(unterhaltung.id, ich, false)
                toast.success("Blockierung aufgehoben")
              }}
            >
              Blockierung aufheben
            </Button>
          ) : null}
        </div>
      ) : inaktiv ? (
        <p className="border-t border-linie p-4 text-small text-muted-foreground">Dieses Konto ist nicht aktiv. Du kannst hier nichts mehr schreiben.</p>
      ) : !darf ? (
        <div className="border-t border-linie p-3">
          <Hinweis art="datenschutz" titel={`${vorname} möchte nur von bestimmten Personen angeschrieben werden`}>
            <p>Das hat {vorname} in der Privatsphäre so eingestellt. Nach einem gemeinsamen Termin könnt ihr euch schreiben.</p>
          </Hinweis>
        </div>
      ) : (
        <form
          className="grid grid-cols-1 gap-1 border-t border-linie p-2 md:p-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            senden(text)
            setGesendet((n) => n + 1)
            setText("")
          }}
        >
          <div className="flex items-center gap-1 md:gap-2">
            <input
              ref={dateiFeld}
              type="file"
              hidden
              aria-label="Datei auswählen"
              onChange={(e) => {
                const datei = e.target.files?.[0]
                e.target.value = ""
                if (!datei) return
                senden("", { datei: datei.name.slice(0, 80) })
                if (dateiErklaert) return
                dateiErklaert = true
                toast.info("Nur der Dateiname wurde gesendet", { description: "Der Prototyp lädt keine Dateiinhalte hoch. Die Datei selbst bleibt auf deinem Gerät." })
              }}
            />
            <Button type="button" variant="ghost" size="icon" aria-label="Datei anhängen" data-tipp="Datei anhängen (im Prototyp wird nur der Dateiname gesendet)" onClick={() => dateiFeld.current?.click()}>
              <Paperclip className="size-5" />
            </Button>
            {vorschlagWahl.length ? (
              <Button type="button" variant="ghost" size="icon" aria-label="Termin vorschlagen" onClick={() => setVorschlagOffen(true)}>
                <CalendarPlus className="size-5" />
              </Button>
            ) : null}
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Nachricht an ${vorname}`}
              aria-label={`Nachricht an ${name}`}
              aria-describedby={hinweisId}
              maxLength={1000}
              autoComplete="off"
              enterKeyHint="send"
              className="min-w-0 flex-1"
            />
            <Button type="submit" size="icon" aria-label="Senden" disabled={!text.trim()}>
              <Abflug icon={Send} nr={gesendet} />
            </Button>
          </div>
          <p id={hinweisId} className="px-1 text-[0.7rem] text-muted-foreground">
            Bitte keine Gesundheits- oder Familienangaben.
          </p>
        </form>
      )}

      {vorschlagWahl.length ? (
        <VorschlagDialog
          d={d}
          ich={ich}
          partnerId={partnerId}
          wahl={vorschlagWahl}
          open={vorschlagOffen}
          onOpenChange={setVorschlagOffen}
          onSenden={(v) => senden("", { vorschlag: { ...v, status: "offen" } })}
        />
      ) : null}

      <Rueckfrage
        open={melden.offen}
        onOpenChange={(o) => {
          if (!o) melden.schliessen()
        }}
        titel="Nachricht melden"
        text="Die Verwaltung sieht nur diese eine Nachricht, deinen Grund und dass du sie gemeldet hast. Den restlichen Chat sieht sie nicht."
        bestaetigen="Melden"
        gesperrt={!meldeGrund}
        onBestaetigen={() => {
          if (!melden.offen || !meldeZiel || !meldeGrund) return
          nachrichtMelden(meldeZiel.id, ich, meldeGrund)
          toast.success("Nachricht gemeldet", { description: "Die Verwaltung sieht sich das an. Du kannst die Person zusätzlich blockieren." })
        }}
      >
        <fieldset className="grid grid-cols-1 gap-2">
          <legend className="mb-2 font-bold">Was ist das Problem?</legend>
          <div className="grid grid-cols-2 gap-2">
            {meldeGruende.map((g) => (
              <label
                key={g}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-[12px] border-2 px-3 text-small font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  meldeGrund === g ? "border-marke bg-marke-hell text-marke-tief" : "border-linie bg-card"
                )}
              >
                <input type="radio" name={`${hinweisId}-grund`} className="sr-only" checked={meldeGrund === g} onChange={() => setMeldeGrund(g)} />
                {g}
              </label>
            ))}
          </div>
          {meldeZiel ? (
            <blockquote className="mt-1 rounded-tile bg-vertieft p-3 text-small [overflow-wrap:anywhere]">
              {meldeZiel.vorschlag ? "Terminvorschlag" : meldeZiel.text || `Datei: ${meldeZiel.datei}`}
            </blockquote>
          ) : null}
        </fieldset>
      </Rueckfrage>

      <Rueckfrage
        open={blockFrage}
        onOpenChange={setBlockFrage}
        titel={`${vorname} blockieren?`}
        text="Ihr könnt euch dann beide nicht mehr schreiben. Der bisherige Chat bleibt sichtbar, und du kannst die Blockierung jederzeit aufheben. Gemeinsame Termine bleiben bestehen."
        bestaetigen="Blockieren"
        gefaehrlich
        onBestaetigen={() => {
          if (!unterhaltung) return
          blockieren(unterhaltung.id, ich, true)
          toast("Chat blockiert", { description: "Wenn dich jemand belästigt, melde die Nachricht zusätzlich: Dann kümmert sich die Verwaltung." })
        }}
      />
    </section>
  )
}

// ---------------------------------------------------------------------------
// Terminvorschlag: Karte im Chat und Formular
// ---------------------------------------------------------------------------

function VorschlagKarte({ d, ich, n, gesperrt }: { d: Daten; ich: string; n: Nachricht; gesperrt: boolean }) {
  const v = n.vorschlag!
  const eigene = n.von === ich
  // Wie in der Aktion: Wer Nachhilfe gibt, steht im Vorschlag. Fehlt die Angabe (ältere Einträge), ist es
  // die Person mit dem Fach im Tutor-Profil, sonst die andere.
  const vonIstTutor = v.tutorId ? v.tutorId === n.von : d.profile.some((p) => p.personId === n.von && p.faecher.includes(v.fach))
  const tutorIch = vonIstTutor ? eigene : !eigene
  const empfaengerId = d.unterhaltungen.find((u) => u.id === n.unterhaltungId)?.teilnehmer.find((t) => t !== n.von)
  const tutorName = tutorIch ? "Du gibst" : `${vornameVon(d, vonIstTutor ? n.von : (empfaengerId ?? n.von))} gibt`
  const vorbei = v.datum < d.heute
  const belegt = !eigene && v.status === "offen" && istBelegt(d, ich, v.datum, v.von, v.bis)

  return (
    <div className="grid w-full min-w-[13.5rem] grid-cols-1 gap-2 rounded-tile bg-card p-3 text-foreground shadow-weich ring-1 ring-linie/70">
      {/* In der schmalen Chat-Spalte rutscht das Fach unter die Zeile, statt aus der Karte zu ragen */}
      <p className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="text-label text-muted-foreground uppercase">Terminvorschlag</span>
        <FachTag fach={v.fach} />
      </p>
      <p className="font-heading text-h3">
        <span className="whitespace-nowrap">{datumKurz(v.datum)}</span> · <span className="whitespace-nowrap">{zeitspanne(v.von, v.bis)}</span>
      </p>
      <p className="flex items-center gap-1.5 text-small text-muted-foreground">
        {v.ort === "online" ? <Video className="size-4 shrink-0" aria-hidden="true" /> : <MapPin className="size-4 shrink-0" aria-hidden="true" />}
        {v.ort === "online" ? "Online im Session-Raum" : "Vor Ort in der Schule"} · {tutorName} Nachhilfe
      </p>
      {v.status === "angenommen" ? (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status="bestaetigt" label="Angenommen" />
          <Link href={tutorIch ? "/sessions" : "/buchungen"} className="rounded-[8px] text-small font-bold text-marke underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Zum Termin
          </Link>
        </div>
      ) : v.status === "abgelehnt" ? (
        <StatusBadge status="abgelehnt" className="justify-self-start" />
      ) : vorbei ? (
        <StatusBadge status="ausgefallen" label="Abgelaufen" className="justify-self-start" />
      ) : eigene ? (
        <StatusBadge status="offen" label="Wartet auf Antwort" className="justify-self-start" />
      ) : (
        <>
          {belegt ? <p className="text-xs font-bold text-achtung-text">Zu dieser Zeit hast du schon einen Termin.</p> : null}
          {gesperrt ? <p className="text-xs text-muted-foreground">Antworten ist gerade nicht möglich.</p> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="success"
              className="h-10"
              disabled={gesperrt || belegt}
              onClick={() => {
                vorschlagBeantworten(n.id, ich, true)
                toast.success("Termin steht", { description: `${datumKurz(v.datum)}, ${zeitspanne(v.von, v.bis)}. Du findest ihn bei ${tutorIch ? "deinen Sessions" : "deinen Buchungen"} und im Kalender.` })
              }}
            >
              Annehmen
            </Button>
            <Button size="sm" variant="outline" className="h-10" disabled={gesperrt} onClick={() => vorschlagBeantworten(n.id, ich, false)}>
              Ablehnen
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

const beginnZeiten: Uhrzeit[] = Array.from({ length: 12 }, (_, i) => `${String(12 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)
const dauerWerte = [45, 60, 90] as const

/** Ein Fach samt der Person, die darin Nachhilfe gibt */
type VorschlagWahl = { fach: string; tutorId: string }
type VorschlagEingabe = VorschlagWahl & { datum: ISODatum; von: Uhrzeit; bis: Uhrzeit; ort: Ort }

const wahlKey = (w: VorschlagWahl) => `${w.tutorId}|${w.fach}`

function VorschlagDialog({
  d,
  ich,
  partnerId,
  wahl,
  open,
  onOpenChange,
  onSenden,
}: {
  d: Daten
  ich: string
  partnerId: string
  /** Fächer, die zur Wahl stehen, jeweils mit der Person, die Nachhilfe gibt */
  wahl: VorschlagWahl[]
  open: boolean
  onOpenChange: (o: boolean) => void
  onSenden: (v: VorschlagEingabe) => void
}) {
  // Die nächsten zehn Schultage nach heute
  const tage = [...new Set(Array.from({ length: 11 }, (_, i) => schultag(d.heute, i)))].filter((t) => t > d.heute).slice(0, 10)
  const mitOnline = d.einstellungen.module.online
  const [fachKey, setFachKey] = useState<string | null>(null)
  const [tag, setTag] = useState<ISODatum | null>(null)
  // null = Vorschlag des Formulars: die erste Zeit am gewählten Tag, zu der man selbst noch frei ist
  const [vonWahl, setVonWahl] = useState<Uhrzeit | null>(null)
  const [dauer, setDauer] = useState<(typeof dauerWerte)[number]>(60)
  const [ort, setOrt] = useState<Ort>("vor-ort")

  const gewaehlt = wahl.find((w) => wahlKey(w) === fachKey) ?? wahl[0]
  const datum = tag && tage.includes(tag) ? tag : tage[0]
  const von = vonWahl ?? beginnZeiten.find((z) => z >= "14:00" && !istBelegt(d, ich, datum, z, plusMinuten(z, dauer))) ?? "14:00"
  const bis = plusMinuten(von, dauer)
  const gewaehlterOrt: Ort = mitOnline ? ort : "vor-ort"
  const belegt = istBelegt(d, ich, datum, von, bis)
  const vorname = vornameVon(d, partnerId)

  // Beim Schließen alles zurücksetzen: Die Seite bleibt im Hintergrund erhalten
  function schliessen() {
    setFachKey(null)
    setTag(null)
    setVonWahl(null)
    setDauer(60)
    setOrt("vor-ort")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : schliessen())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Termin vorschlagen</DialogTitle>
          <DialogDescription>
            {vorname} sieht den Vorschlag im Chat und kann annehmen oder ablehnen. Erst dann steht der Termin fest.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (belegt) return
            onSenden({ ...gewaehlt, datum, von, bis, ort: gewaehlterOrt })
            toast.success("Vorschlag gesendet", { description: `${gewaehlt.fach} am ${datumKurz(datum)}, ${zeitspanne(von, bis)}.` })
            schliessen()
          }}
        >
          <Feld label="Fach" hinweis={gewaehlt.tutorId === ich ? "Du gibst die Nachhilfe." : `${vorname} gibt die Nachhilfe.`}>
            {(id) => (
              <Select value={wahlKey(gewaehlt)} onValueChange={setFachKey}>
                <SelectTrigger id={id} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {wahl.map((w) => {
                    // Geben beide das Fach, steht dabei, wer hier Nachhilfe gibt
                    const doppelt = wahl.some((x) => x.fach === w.fach && x.tutorId !== w.tutorId)
                    return (
                      <SelectItem key={wahlKey(w)} value={wahlKey(w)} className="h-10 px-3">
                        {w.fach}
                        {doppelt ? (w.tutorId === ich ? " (du gibst Nachhilfe)" : ` (${vorname} gibt Nachhilfe)`) : ""}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            )}
          </Feld>
          <Feld label="Tag">
            {(id) => (
              <Select value={datum} onValueChange={setTag}>
                <SelectTrigger id={id} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tage.map((t) => (
                    <SelectItem key={t} value={t} className="h-10 px-3">
                      {datumKurz(t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Feld>
          <div className="grid grid-cols-2 gap-3">
            <Feld label="Beginn">
              {(id) => (
                <Select value={von} onValueChange={setVonWahl}>
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {beginnZeiten.map((z) => (
                      <SelectItem key={z} value={z} className="h-10 px-3">
                        {z} Uhr
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Feld>
            <Feld label="Dauer" hinweis={`bis ${bis} Uhr`}>
              {(id) => (
                <Select value={String(dauer)} onValueChange={(w) => setDauer(Number(w) as (typeof dauerWerte)[number])}>
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dauerWerte.map((m) => (
                      <SelectItem key={m} value={String(m)} className="h-10 px-3">
                        {m} Minuten
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Feld>
          </div>
          {mitOnline ? (
            <div className="grid grid-cols-1 gap-1.5">
              <span className="text-label text-muted-foreground uppercase">Ort</span>
              <Segmente
                label="Ort des Termins"
                aktiv={gewaehlterOrt}
                onChange={setOrt}
                werte={[
                  { key: "vor-ort", label: "Vor Ort" },
                  { key: "online", label: "Online" },
                ]}
              />
            </div>
          ) : (
            <p className="text-small text-muted-foreground">Der Termin findet vor Ort in der Schule statt.</p>
          )}
          {belegt ? (
            <Hinweis art="achtung">
              <p>Zu dieser Zeit hast du schon einen Termin. Wähle eine andere Zeit.</p>
            </Hinweis>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={schliessen}>
              Zurück
            </Button>
            <Button type="submit" disabled={belegt}>
              <CalendarPlus />
              Vorschlag senden
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
