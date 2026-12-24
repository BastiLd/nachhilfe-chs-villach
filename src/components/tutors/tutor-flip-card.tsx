"use client"

// ===== KI START: Flip-Karte (ganze Datei) =====
// Vorne: Profilfoto (sonst die Figur) auf Pastell-Fläche, Name, Klasse, Fach-Tags, nächste freie Stunde.
// Hinten: Beschreibung, Sprachen, freie Zeiten, Ort.
// Der Hauptknopf steht auf beiden Seiten: Standard „In Teams schreiben“ (Termine und Nachrichten laufen privat über
// Teams). Hat der Plattform-Admin das Buchen in der App eingeschaltet, heißt er „Termin buchen“, daneben die Nachricht.
//
// Bedienung:
//  - Computer: Darüberfahren dreht die Karte, ein Klick hält sie umgedreht.
//  - Handy: Antippen dreht, nochmal Antippen dreht zurück.
//  - Tastatur: Tab bis zum Dreh-Knopf (oben rechts), Enter dreht; Escape dreht zurück.
//  - Drehen mit Motion-Feder (federt beim Umdrehen leicht nach, jederzeit unterbrechbar).
//  - „Weniger Bewegung“ am Gerät: Die Seiten werden überblendet statt gedreht.
//
// Datenschutz: Gegebene Stunden und der Online-Punkt erscheinen nur, wenn die Person das freigegeben hat.
// Die eigene Karte („Das bist du“) lässt sich nicht buchen.
//
// Tempo: Die Figuren sind aufwendig gezeichnet. Darum werden sie beim Drehen nicht neu berechnet (memo),
// und der kleine Avatar der Rückseite entsteht erst, wenn die Karte zum ersten Mal umgedreht wird.

import { memo, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { CalendarClock, CalendarPlus, Clock, Languages, MapPin, MessageCircle, RotateCcw, RotateCw, UserRoundCog } from "lucide-react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { FotoBild, useAnzeigeFoto } from "@/components/avatar/foto-bild"
import { fokusZeigen } from "@/components/bewegung/sprung"
import { FachTags } from "@/components/ds"
import { PersonAvatar } from "@/components/person-avatar"
import { TeamsKnopf } from "@/components/teams-knopf"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BookingDialog } from "@/components/tutors/booking-dialog"
import { darfNachricht, freieTage, freieZeitenText, orteVon, ortText, slotText, stundenGegeben, zeigtOnline, zeigtStunden } from "@/components/tutors/tutor-daten"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { klasseFuer, nameFuer, type TutorEintrag } from "@/lib/abfragen"
import { hintergrundFarbe } from "@/lib/avatar"
import { wochentagLang } from "@/lib/data"
import { useAvatar } from "@/lib/prototype-store"

/** Kurze Pause, bevor sich die Karte beim Darüberfahren dreht (verhindert Flackern beim Drüberwischen) */
const HOVER_DELAY_MS = 120

type Props = {
  tutor: TutorEintrag
  /** Zusatzzeile auf der Vorderseite, z. B. „Nächster Termin: Mo, 30. Nov.“ */
  hinweis?: string
  /**
   * Öffnet die Buchung an anderer Stelle (die Suche hat EINEN Dialog für alle Karten und kennt das gewählte Fach).
   * Ohne diese Angabe bringt die Karte ihren eigenen Dialog mit.
   */
  onBuchen?: (tutorId: string) => void
}

/**
 * Großes Bild der Vorderseite: das Profilfoto, sonst die winkende Figur. Eigener Baustein, damit es beim Drehen
 * und Darüberfahren nicht neu gezeichnet wird.
 */
const KartenBild = memo(function KartenBild({ tutorId }: { tutorId: string }) {
  const avatar = useAvatar(tutorId)
  const { foto, fehler } = useAnzeigeFoto(tutorId)
  return (
    // content-visibility: Karten außerhalb des Bildschirms kosten den Browser fast nichts (eine Figur hat rund 200 Teile)
    <div className="absolute inset-0 flex items-end justify-center overflow-hidden [content-visibility:auto]" style={{ background: hintergrundFarbe[avatar.hintergrund] }}>
      {foto ? <KartenFoto src={foto} onFehler={fehler} /> : <AvatarFigure config={avatar} crop="ganz" winken className="h-[96%] w-auto translate-y-[2%]" />}
    </div>
  )
})

// ===== KI START: Foto auf der Karte als Porträt =====
// Über die ganze Kartenbreite wäre das Foto unscharf (gespeichert sind 256 × 256 Pixel). Darum steht es als Porträt
// mit weißem Rand und leicht schräg auf der Pastell-Fläche der Person, mit weichem Licht dahinter: So bleibt es
// scharf, wirkt gewollt, und Karten mit Foto und mit Figur passen nebeneinander.
function KartenFoto({ src, onFehler }: { src: string; onFehler: () => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pt-[7%]">
      <span aria-hidden="true" className="absolute size-[72%] rounded-full bg-white/40 blur-2xl dark:bg-white/10" />
      <span className="relative aspect-square h-[64%] -rotate-3 overflow-hidden rounded-[26px] bg-card shadow-[0_16px_30px_rgb(34_48_63/0.22),0_3px_0_rgb(34_48_63/0.14)] ring-[5px] ring-white dark:shadow-[0_16px_30px_rgb(0_0_0/0.45)] dark:ring-white/85">
        <FotoBild src={src} onFehler={onFehler} />
      </span>
    </div>
  )
}
// ===== KI ENDE: Foto auf der Karte als Porträt =====

const KleinerAvatar = memo(PersonAvatar)

export const TutorFlipCard = memo(function TutorFlipCard({ tutor, hinweis, onBuchen }: Props) {
  // Auf Server und Browser beim ersten Zeichnen gleich (anders als useReducedMotion von Motion)
  const reduce = useWenigerBewegung()
  const { ich, daten: d, tab } = useAnsicht()
  // Buchen und Chat in der App nur, wenn der Plattform-Admin die Menüpunkte für diese Schule eingeschaltet hat
  const buchen = tab("/buchungen")
  const chat = tab("/nachrichten")
  const [pinned, setPinned] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [bookingOpen, setBookingOpen] = useState(false)
  // Wurde die Rückseite schon einmal gezeigt? Erst dann lohnt sich ihr Avatar.
  const [rueckseiteGesehen, setRueckseiteGesehen] = useState(false)
  const flipped = pinned || hovered
  const tutorId = tutor.person.id

  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const frontToggle = useRef<HTMLButtonElement>(null)
  const backFace = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<"front" | "back" | null>(null)

  const profil = tutor.profil
  const name = nameFuer(d, tutorId, ich)
  const klasse = klasseFuer(d, tutorId, ich)
  const binIch = tutorId === ich
  const online = zeigtOnline(d, tutorId)
  const orte = orteVon(d, profil)
  const naechster = binIch || !buchen ? undefined : freieTage(d, tutorId, ich)[0]?.slots[0]
  const gesperrt = elternOkOffen(d, ich)
  const schreiben = chat && !binIch && darfNachricht(d, ich, tutorId)
  const zeiten = freieZeitenText(profil)
  // Zeile unter dem Namen: Stunden nur mit Freigabe, dazu wo die Nachhilfe stattfindet
  const kurz = [zeigtStunden(d, tutorId) ? stundenGegeben(tutor.minuten) : null, ...orte.map((o) => ortText[o])].filter(Boolean).join(" · ")

  useEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    // Ohne Sprung: Ragt die Karte aus dem Bild, rückt die Seite weich nur so weit, bis man sie ganz sieht
    if (target === "back") fokusZeigen(backFace.current)
    if (target === "front") fokusZeigen(frontToggle.current)
  }, [flipped])

  useEffect(() => {
    const timer = hoverTimer
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  function clearHoverTimer() {
    if (hoverTimer.current) clearTimeout(hoverTimer.current)
    hoverTimer.current = null
  }

  function showBack(moveFocus = false) {
    if (moveFocus) pendingFocus.current = "back"
    setRueckseiteGesehen(true)
    setPinned(true)
  }

  function showFront(moveFocus = false) {
    if (moveFocus) pendingFocus.current = "front"
    clearHoverTimer()
    setPinned(false)
    setHovered(false)
  }

  function handlePointerEnter(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return
    clearHoverTimer()
    hoverTimer.current = setTimeout(() => {
      setRueckseiteGesehen(true)
      setHovered(true)
    }, HOVER_DELAY_MS)
  }

  function handlePointerLeave(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return
    clearHoverTimer()
    setHovered(false)
  }

  function handleCardClick(event: React.MouseEvent) {
    if ((event.target as HTMLElement).closest("a, button")) return
    if (pinned) showFront()
    else showBack()
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape" && flipped) {
      event.stopPropagation()
      showFront(true)
    }
  }

  function openBooking(fromBack: boolean) {
    if (fromBack) setPinned(true)
    if (onBuchen) onBuchen(tutorId)
    else setBookingOpen(true)
  }

  const dreh = flipped ? { type: "spring" as const, stiffness: 230, damping: 19 } : { type: "spring" as const, stiffness: 280, damping: 30 }
  const blende = { duration: 0.22 }

  const aktionen = (fromBack: boolean) =>
    binIch ? (
      <div className="mt-auto pt-1">
        <Button asChild variant="outline" className="w-full">
          <Link href="/profil">
            <UserRoundCog />
            Mein Profil ansehen
          </Link>
        </Button>
      </div>
    ) : !buchen ? (
      <div className="mt-auto pt-1">
        <TeamsKnopf email={tutor.person.email} name={name} text={`Hallo ${tutor.person.vorname}, ich habe dich auf der Nachhilfe-Seite gefunden. Hast du Zeit für Nachhilfe?`} className="w-full" />
      </div>
    ) : (
      <div className="mt-auto flex items-center gap-2 pt-1">
        <Button type="button" className="min-w-0 flex-1 px-3" disabled={gesperrt} onClick={() => openBooking(fromBack)}>
          <CalendarPlus />
          <span className="truncate">Termin buchen</span>
          <span className="sr-only"> bei {name}</span>
        </Button>
        {schreiben ? (
          <Button asChild variant="outline" size="icon">
            <Link href={`/nachrichten?mit=${tutorId}`} aria-label={`Nachricht an ${name}`}>
              <MessageCircle />
            </Link>
          </Button>
        ) : null}
      </div>
    )

  return (
    <>
      <div
        className="h-full cursor-pointer [perspective:1400px]"
        data-flipped={flipped}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onClick={handleCardClick}
        onKeyDown={handleKeyDown}
      >
        <motion.div className="grid h-full grid-cols-1 [transform-style:preserve-3d]" initial={false} animate={{ rotateY: reduce ? 0 : flipped ? 180 : 0 }} transition={dreh}>
          {/* ---------- Vorderseite ---------- */}
          <motion.div
            className="relative [grid-area:1/1] [backface-visibility:hidden]"
            inert={flipped}
            initial={false}
            animate={{ opacity: reduce && flipped ? 0 : 1 }}
            transition={blende}
          >
            <CardShell>
              <div className="relative aspect-[16/12] w-full overflow-hidden">
                <KartenBild tutorId={tutorId} />
                <div className="absolute top-3 left-3 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
                  {klasse ? <Marke>Klasse {klasse}</Marke> : null}
                  {binIch ? <Marke className="bg-marke text-white dark:text-[#12142a]">Das bist du</Marke> : null}
                  {online ? (
                    <Marke>
                      <span className="size-2 rounded-full bg-gut" aria-hidden="true" />
                      online
                    </Marke>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="grid grid-cols-1 gap-0.5">
                  <h3 className="font-heading text-h3">{name}</h3>
                  {kurz ? <p className="text-small text-muted-foreground">{kurz}</p> : null}
                </div>
                <FachTags faecher={profil.faecher} />
                {hinweis ? <p className="text-small font-semibold">{hinweis}</p> : null}
                {binIch ? (
                  <p className="text-small text-muted-foreground">So sehen dich andere in der Übersicht.</p>
                ) : !buchen ? (
                  <p className="flex items-start gap-1.5 text-small text-muted-foreground">
                    <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="sr-only">Hat Zeit: </span>
                      <span className="font-bold text-foreground">{zeiten.slice(0, 2).join(" · ") || "Zeiten auf Anfrage"}</span>
                      {zeiten.length > 2 ? ` · +${zeiten.length - 2}` : ""}
                    </span>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-small text-muted-foreground">
                    <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
                    {naechster ? (
                      <span>
                        Frei ab <span className="font-bold text-foreground">{slotText(naechster, d.heute)}</span>
                      </span>
                    ) : (
                      "In den nächsten zwei Wochen ausgebucht"
                    )}
                  </p>
                )}
                {aktionen(false)}
              </div>
            </CardShell>
            {/* Dreh-Knopf oben rechts: liegt über dem Bild und wird nie abgeschnitten */}
            <DrehKnopf ref={frontToggle} label={`Mehr über ${name} anzeigen`} onClick={() => showBack(true)}>
              <RotateCw />
            </DrehKnopf>
          </motion.div>

          {/* ---------- Rückseite ---------- */}
          <motion.div
            ref={backFace}
            className="relative outline-none [grid-area:1/1] [backface-visibility:hidden]"
            style={{ rotateY: reduce ? 0 : 180 }}
            inert={!flipped}
            role="group"
            aria-label={`Details zu ${name}`}
            tabIndex={-1}
            initial={false}
            animate={{ opacity: reduce ? (flipped ? 1 : 0) : 1 }}
            transition={blende}
          >
            <CardShell>
              <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex items-center gap-3 pr-12">
                  {rueckseiteGesehen ? <KleinerAvatar id={tutorId} size="lg" online={online} /> : <span className="size-14 shrink-0 rounded-[16px] bg-vertieft" aria-hidden="true" />}
                  <div className="min-w-0">
                    <p className="truncate font-heading text-h3">{name}</p>
                    {klasse ? <p className="text-small text-muted-foreground">Klasse {klasse}</p> : null}
                  </div>
                </div>

                <FachTags faecher={profil.faecher} />

                <BackSection title="Über mich">
                  <p className="text-small leading-relaxed font-normal">{profil.beschreibung}</p>
                </BackSection>

                <BackSection title="Freie Zeiten">
                  <ul className="grid grid-cols-1 gap-1 text-small">
                    {profil.freieZeiten.map((z) => (
                      <li key={`${z.tag}-${z.von}`} className="flex items-center gap-2">
                        <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                        <abbr title={wochentagLang[z.tag]} className="w-6 font-bold no-underline">
                          {z.tag}
                        </abbr>
                        <span className="tabular-nums">
                          {z.von}–{z.bis}
                        </span>
                      </li>
                    ))}
                  </ul>
                </BackSection>

                <ul className="grid grid-cols-1 gap-1.5 text-small">
                  <li className="flex items-center gap-2">
                    <Languages className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>
                      <span className="sr-only">Sprachen: </span>
                      {profil.sprachen.join(", ")}
                    </span>
                  </li>
                  {orte.length ? (
                    <li className="flex items-center gap-2">
                      <MapPin className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span>
                        <span className="sr-only">Ort: </span>
                        {orte.map((o) => ortText[o]).join(" oder ")}
                      </span>
                    </li>
                  ) : null}
                </ul>

                {aktionen(true)}
              </div>
            </CardShell>
            <DrehKnopf label="Zurück zur Vorderseite" onClick={() => showFront(true)}>
              <RotateCcw />
            </DrehKnopf>
          </motion.div>
        </motion.div>
      </div>

      {binIch || onBuchen || !buchen ? null : <BookingDialog tutorId={tutorId} open={bookingOpen} onOpenChange={setBookingOpen} />}
    </>
  )
})

function CardShell({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col overflow-hidden rounded-card bg-card text-card-foreground shadow-weich ring-1 ring-linie/70">{children}</div>
}

/** Kleines Schild auf dem Bild (Klasse, „Das bist du“, online) */
function Marke({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-card/90 px-2.5 text-xs font-bold ${className ?? ""}`}>{children}</span>
}

function DrehKnopf({ ref, label, onClick, children }: { ref?: React.Ref<HTMLButtonElement>; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      onClick={onClick}
      className="absolute top-2.5 right-2.5 flex size-10 items-center justify-center rounded-[12px] bg-card/90 text-foreground shadow-[0_2px_0_rgb(34_48_63/0.12)] ring-1 ring-linie/70 transition-transform outline-none hover:rotate-12 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px [&_svg]:size-[18px]"
    >
      {children}
    </button>
  )
}

function BackSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-1.5">
      <h4 className="font-sans text-label text-muted-foreground uppercase">{title}</h4>
      {children}
    </section>
  )
}
// ===== KI ENDE: Flip-Karte (ganze Datei) =====
