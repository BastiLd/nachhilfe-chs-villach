"use client"

// Termin anfragen: Fach, freie Stunde, Ort und (freiwillig) worum es geht.
// Angeboten werden nur Stunden, die wirklich frei sind: aus den freien Zeiten der Tutorin oder des Tutors
// für die nächsten zwei Schulwochen, ohne alles, was bei einer der beiden Seiten schon belegt ist.

import { useId, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "motion/react"
import { CalendarX, CircleCheck, Hourglass, MapPin, MessageCircle, SearchX, Send, Smile, Video, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { FensterTitel, Hinweis, Leer } from "@/components/bausteine"
import { abheben } from "@/components/bewegung/jubel"
import { DatumBlock, type KachelTon } from "@/components/ds"
import { FachZeichen } from "@/components/fach-zeichen"
import { FensterKopf } from "@/components/fenster-kopf"
import { elternOkOffen } from "@/components/shell/datenschutz-wache"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { BUCHBAR_TAGE, darfNachricht, freieTage, istMorgen, offeneAnfragen, orteVon, ortText } from "@/components/tutors/tutor-daten"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { nameFuer, personVon, tutorenListe, vornameVon } from "@/lib/abfragen"
import { terminAnfragen } from "@/lib/aktionen"
import { fachFarbKlasse, fachFarbe } from "@/lib/data-design"
import { datumKurz, zeitspanne } from "@/lib/dates"
import type { Ort } from "@/lib/modell"
import { cn } from "@/lib/utils"

type Props = {
  /** Kennung der Tutorin oder des Tutors, z. B. "jakob-wieser" */
  tutorId: string
  /** Fach, das schon ausgewählt sein soll (z. B. der Filter der Suche) */
  fach?: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Fokus nach dem Schließen zurück auf den Knopf, der den Dialog geöffnet hat. Ohne das landet er am Seitenanfang:
 * Der Dialog-Baustein kennt nur seinen eigenen „Trigger“, und den gibt es bei von außen gesteuerten Dialogen nicht.
 * Beide Funktionen laufen nur als Ereignis-Handler (nie beim Zeichnen).
 */
export function useFokusZurueck() {
  const ausloeser = useRef<HTMLElement | null>(null)
  return {
    // Läuft, bevor der Fokus in den Dialog wandert: Jetzt ist noch der auslösende Knopf aktiv
    onOpenAutoFocus: () => {
      const aktiv = document.activeElement
      ausloeser.current = aktiv instanceof HTMLElement && aktiv !== document.body ? aktiv : null
    },
    onCloseAutoFocus: () => {
      if (ausloeser.current?.isConnected) ausloeser.current.focus()
      ausloeser.current = null
    },
  }
}

/** Dialog „Termin anfragen“. Der Inhalt entsteht bei jedem Öffnen neu, alte Eingaben bleiben nicht stehen. */
export function BookingDialog({ tutorId, fach, open, onOpenChange }: Props) {
  const fokus = useFokusZurueck()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* pb-0: Der Fuß klebt beim Rollen unten. Mit einem Rand darunter bliebe dort ein weißer Streifen. */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto pb-0 sm:max-w-lg" {...fokus}>
        <Inhalt key={tutorId} tutorId={tutorId} wunschFach={fach} schliessen={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function Inhalt({ tutorId, wunschFach, schliessen }: { tutorId: string; wunschFach?: string; schliessen: () => void }) {
  const id = useId()
  const router = useRouter()
  const { ich, daten: d } = useAnsicht()
  const eintrag = tutorenListe(d).find((t) => t.person.id === tutorId)
  const vorname = vornameVon(d, tutorId)
  const name = nameFuer(d, tutorId, ich)

  const [fach, setFach] = useState(wunschFach)
  const [slotKey, setSlotKey] = useState<string | null>(null)
  const [ort, setOrt] = useState<Ort | null>(null)
  const [thema, setThema] = useState("")
  const [gesendet, setGesendet] = useState(false)

  // Nach dem Absenden schließt der Dialog. Bis er weg ist, bleibt die Bestätigung stehen
  // (sonst würde kurz „Stunde belegt“ oder die Grenze für offene Anfragen aufblitzen).
  if (gesendet) {
    return <Sperre icon={CircleCheck} ton="minze" titel="Anfrage gesendet" text={`${vorname} bekommt jetzt Bescheid.`} schliessen={schliessen} />
  }

  // Kennung aus der Adresse (?buchen=…), die es nicht (mehr) gibt: kein „Unbekannt“ als Name zeigen
  if (!personVon(d, tutorId)) {
    return <Sperre icon={SearchX} ton="himmel" titel="Niemanden gefunden" text="Diese Person gibt es hier nicht (mehr). In der Suche findest du alle, die gerade Nachhilfe geben." schliessen={schliessen} />
  }
  if (tutorId === ich) {
    return <Sperre icon={Smile} ton="himmel" titel="Das bist du" text="Bei dir selbst kannst du keinen Termin buchen. Andere finden dich mit diesem Profil in der Suche." schliessen={schliessen} />
  }
  if (!eintrag) {
    return <Sperre titel="Gerade nicht buchbar" text={`${name} gibt im Moment keine Nachhilfe. Such dir gern jemand anderen für dein Fach.`} schliessen={schliessen} />
  }
  if (elternOkOffen(d, ich)) {
    return (
      <Sperre icon={Hourglass} titel="Buchen geht noch nicht" schliessen={schliessen}>
        <Hinweis art="achtung" titel="Das Okay deiner Eltern fehlt noch">
          <p>Du kannst dich schon umsehen. Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben.</p>
        </Hinweis>
      </Sperre>
    )
  }

  const profil = eintrag.profil
  const orte = orteVon(d, profil)
  if (!orte.length) {
    return (
      <Sperre
        titel="Gerade nicht buchbar"
        text={`${vorname} gibt nur online Nachhilfe, und Online-Termine sind an deiner Schule zurzeit ausgeschaltet.`}
        schliessen={schliessen}
      />
    )
  }

  const grenze = d.einstellungen.regeln.maxOffeneAnfragen
  const offene = offeneAnfragen(d, ich).length
  if (offene >= grenze) {
    return (
      <Sperre icon={Hourglass} titel="Zu viele offene Anfragen" schliessen={schliessen}>
        <Hinweis art="achtung" titel={`Du hast schon ${offene} offene Anfragen`}>
          <p>
            An deiner Schule sind höchstens {grenze} gleichzeitig erlaubt, damit Termine für alle frei bleiben. Warte auf eine Antwort oder zieh eine Anfrage zurück.
          </p>
          <p>
            <Link href="/buchungen" onClick={schliessen}>
              Zu meinen Buchungen
            </Link>
          </p>
        </Hinweis>
      </Sperre>
    )
  }

  const tage = freieTage(d, tutorId, ich)
  const schreiben = darfNachricht(d, ich, tutorId)
  if (!tage.length) {
    return (
      <Sperre titel={`Termin bei ${vorname}`} schliessen={schliessen}>
        <Leer
          icon={CalendarX}
          titel="Gerade ist nichts frei"
          text={
            schreiben
              ? `In den nächsten zwei Schulwochen hat ${vorname} keine freie Stunde, die auch bei dir passt. Schreib ${vorname} einfach, vielleicht findet ihr eine andere Zeit.`
              : `In den nächsten zwei Schulwochen hat ${vorname} keine freie Stunde, die auch bei dir passt. Schau in ein paar Tagen wieder vorbei.`
          }
          klein
        >
          {schreiben ? (
            <Button asChild>
              <Link href={`/nachrichten?mit=${tutorId}`} onClick={schliessen}>
                <MessageCircle />
                Nachricht schreiben
              </Link>
            </Button>
          ) : null}
        </Leer>
      </Sperre>
    )
  }

  // Auswahl immer gegen den aktuellen Stand prüfen: Wird eine Stunde inzwischen belegt, ist sie nicht mehr gewählt
  const gewaehltesFach = fach && profil.faecher.includes(fach) ? fach : profil.faecher[0]
  const gewaehlterOrt = ort && orte.includes(ort) ? ort : orte[0]
  const slot = tage.flatMap((t) => t.slots).find((s) => s.key === slotKey)

  function senden(event: React.FormEvent) {
    event.preventDefault()
    if (!slot) return
    terminAnfragen({ schuelerId: ich, tutorId, fach: gewaehltesFach, datum: slot.datum, von: slot.von, bis: slot.bis, ort: gewaehlterOrt, thema })
    abheben()
    setGesendet(true)
    schliessen()
    toast.success(`Anfrage an ${vorname} gesendet`, {
      description: `${gewaehltesFach} · ${datumKurz(slot.datum)}, ${zeitspanne(slot.von, slot.bis)} · ${ortText[gewaehlterOrt]}`,
      action: { label: "Zu den Buchungen", onClick: () => router.push("/buchungen") },
    })
  }

  return (
    <form onSubmit={senden} className="grid grid-cols-1 gap-5">
      <FensterKopf personId={tutorId} titel={`Termin bei ${vorname} anfragen`} text={`${vorname} sagt zu, ab oder schlägt eine andere Zeit vor. Erst mit der Zusage steht der Termin fest.`} />

      <Auswahl legend="Fach">
        <div className="flex flex-wrap gap-2">
          {profil.faecher.map((f) => (
            <Chip key={f} name={`${id}-fach`} checked={gewaehltesFach === f} onChange={() => setFach(f)} farbe={fachFarbKlasse[fachFarbe(f)]}>
              <FachZeichen fach={f} className={cn("transition-colors", gewaehltesFach === f && "bg-card")} />
              {f}
            </Chip>
          ))}
        </div>
      </Auswahl>

      <Auswahl legend="Wann?" hinweis={`Freie Stunden in den nächsten ${BUCHBAR_TAGE} Schultagen, je 60 Minuten.`}>
        <ul className={cn("grid grid-cols-1 gap-2.5", tage.length > 1 && "sm:grid-cols-2")}>
          {tage.map((tag) => (
            <li key={tag.datum} className="flex items-center gap-3 rounded-tile bg-vertieft/45 p-2 ring-1 ring-linie/70">
              <p className="sr-only">
                {datumKurz(tag.datum)}
                {istMorgen(tag.datum, d.heute) ? ", morgen" : ""}
              </p>
              <span aria-hidden="true">
                <DatumBlock datum={tag.datum} />
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                {tag.slots.map((s) => (
                  <Karte key={s.key} name={`${id}-slot`} checked={slotKey === s.key} onChange={() => setSlotKey(s.key)} className="h-11 justify-center bg-card px-3.5 py-0">
                    <span className="sr-only">{datumKurz(s.datum)}, </span>
                    <span className="font-bold tabular-nums">{zeitspanne(s.von, s.bis)}</span>
                  </Karte>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Auswahl>

      <Auswahl legend="Wo?">
        <div className={cn("grid grid-cols-1 gap-2", orte.length > 1 && "grid-cols-2")}>
          {orte.map((o) => (
            <Karte key={o} name={`${id}-ort`} checked={gewaehlterOrt === o} onChange={() => setOrt(o)}>
              {o === "online" ? <Video className="size-5 text-marke" aria-hidden="true" /> : <MapPin className="size-5 text-marke" aria-hidden="true" />}
              <span className="font-bold">{ortText[o]}</span>
              <span className="text-small text-muted-foreground">{o === "online" ? "im Session-Raum" : "in der Schule, Raum folgt"}</span>
            </Karte>
          ))}
        </div>
      </Auswahl>

      <div className="grid grid-cols-1 gap-1.5">
        <label htmlFor={`${id}-thema`} className="text-label uppercase">
          Worum geht es? <span className="font-medium tracking-normal text-muted-foreground normal-case">(freiwillig)</span>
        </label>
        <Textarea
          id={`${id}-thema`}
          value={thema}
          onChange={(e) => setThema(e.target.value)}
          placeholder="Zum Beispiel: Kapitel 4, Schularbeit am Freitag"
          rows={2}
          maxLength={200}
          aria-describedby={`${id}-thema-hinweis`}
        />
        <p id={`${id}-thema-hinweis`} className="text-xs text-muted-foreground">
          Das liest nur {vorname}. Bitte keine Gesundheits- oder Familienangaben.
        </p>
      </div>

      {/* Bleibt beim Rollen unten stehen: Am Handy ist das Formular höher als der Bildschirm, und so sieht man immer,
          was gerade gewählt ist und wo es weitergeht. */}
      <DialogFooter className="sticky bottom-0 z-10 mb-0 flex-col gap-3 sm:items-center">
        <p className="min-w-0 flex-1 text-small" aria-live="polite">
          {slot ? (
            <>
              <span className="font-bold">
                {datumKurz(slot.datum)}, {zeitspanne(slot.von, slot.bis)}
              </span>
              <br />
              {gewaehltesFach} · {ortText[gewaehlterOrt]}
            </>
          ) : (
            <span className="text-muted-foreground">Wähl oben noch eine Stunde aus, dann kannst du anfragen.</span>
          )}
        </p>
        <div className="flex shrink-0 gap-2.5">
          <Button type="button" variant="outline" onClick={schliessen}>
            Abbrechen
          </Button>
          <Button type="submit" variant="cta" disabled={!slot} className="max-sm:flex-1">
            <Send />
            Anfrage senden
          </Button>
        </div>
      </DialogFooter>
    </form>
  )
}

/** Dialog-Inhalt, wenn (noch) nicht gebucht werden kann: Titel, Erklärung, Schließen */
function Sperre({ icon = CalendarX, ton = "butter", titel, text, schliessen, children }: { icon?: LucideIcon; ton?: KachelTon; titel: string; text?: string; schliessen: () => void; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5">
      <FensterTitel icon={icon} ton={ton} titel={titel} text={text ?? <span className="sr-only">Hinweis zur Buchung</span>} />
      {children}
      <DialogFooter className="mb-0">
        <Button type="button" variant="outline" onClick={schliessen}>
          Schließen
        </Button>
      </DialogFooter>
    </div>
  )
}

function Auswahl({ legend, hinweis, children }: { legend: string; hinweis?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid min-w-0 grid-cols-1 gap-2">
      <legend className="mb-2 text-label uppercase">{legend}</legend>
      {hinweis ? <p className="-mt-1 text-xs text-muted-foreground">{hinweis}</p> : null}
      {children}
    </fieldset>
  )
}

function Chip({ name, checked, onChange, farbe, children }: { name: string; checked: boolean; onChange: () => void; farbe: string; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "flex h-11 cursor-pointer items-center gap-2 rounded-[12px] pr-3.5 pl-2 text-small font-bold ring-2 transition-[box-shadow,background-color] has-focus-visible:ring-marke",
        checked ? cn(farbe, "text-tinte ring-tinte/80 dark:text-foreground dark:ring-foreground/60") : "bg-vertieft text-muted-foreground ring-transparent hover:text-foreground hover:ring-linie"
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  )
}

/** Auswahl-Karte (eine von mehreren); die Markierung gleitet zur gewählten Karte */
function Karte({ name, checked, onChange, className, children }: { name: string; checked: boolean; onChange: () => void; className?: string; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col gap-0.5 rounded-ctl border-2 border-linie p-3 transition-colors hover:border-marke/40 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        className
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {checked ? (
        <motion.span
          layoutId={`${name}-auswahl`}
          className="absolute -inset-0.5 rounded-ctl border-2 border-marke bg-marke-hell/70"
          transition={{ type: "spring", stiffness: 500, damping: 36 }}
        />
      ) : null}
      <span className="relative flex flex-col gap-0.5">{children}</span>
    </label>
  )
}

/**
 * Knopf „Termin buchen“, der den Dialog selbst öffnet.
 * Beim eigenen Profil steht stattdessen „Das bist du“; fehlt das Okay der Eltern, ist der Knopf gesperrt.
 */
export function BookTutorButton({
  tutorId,
  fach,
  label = "Termin buchen",
  children,
  ...buttonProps
}: { tutorId: string; fach?: string; label?: string } & Omit<React.ComponentProps<typeof Button>, "onClick">) {
  const { ich, daten: d } = useAnsicht()
  const [open, setOpen] = useState(false)
  if (tutorId === ich) {
    return <span className="inline-flex h-8 items-center rounded-[8px] bg-marke-hell px-2.5 text-xs font-bold text-marke-tief">Das bist du</span>
  }
  return (
    <>
      <Button {...buttonProps} disabled={buttonProps.disabled || elternOkOffen(d, ich)} onClick={() => setOpen(true)}>
        {children}
        {label}
        <span className="sr-only"> bei {nameFuer(d, tutorId, ich)}</span>
      </Button>
      <BookingDialog tutorId={tutorId} fach={fach} open={open} onOpenChange={setOpen} />
    </>
  )
}
