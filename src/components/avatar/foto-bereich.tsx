"use client"

// Eigenes Profilfoto hochladen, ändern und entfernen. `useFotoVerwaltung` bündelt Dateiauswahl, Zuschnitt und
// Rückfrage; die Bausteine darunter zeigen sie in „Dein Look“ (FotoBereich) und im Profil (Bild, Knöpfe, Hinweis).
//
// Wann es nicht geht, sagt die App ehrlich warum: Die Schule hat Fotos ausgeschaltet, unter 14 fehlt noch das
// Okay der Eltern (ein Foto sehen alle an der Schule), oder das Konto ist gesperrt. Ein schon gespeichertes,
// gerade verborgenes Foto lässt sich trotzdem löschen.

import { useId, useRef, useState } from "react"
import { motion } from "motion/react"
import { Camera, CameraOff, ImagePlus, LoaderCircle, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { FotoZuschnitt, fotoLaden, type FotoQuelle } from "@/components/avatar/foto-zuschnitt"
import { Rueckfrage } from "@/components/bausteine"
import { PersonAvatar } from "@/components/person-avatar"
import { KartenBild } from "@/components/tutors/karten-bild"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { elternOkOffen, kontoGesperrt } from "@/lib/abfragen"
import { fotoEntfernen, fotoSpeichern, useEigenesFoto } from "@/lib/fotos"
import { useDaten } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

/** da = Foto vorhanden und sichtbar · leer = noch keins · aus = Schule hat Fotos ausgeschaltet · eltern = unter 14 ohne Okay · gesperrt = Konto gelöscht */
export type FotoZustand = "da" | "leer" | "aus" | "eltern" | "gesperrt"

/** So lange bleibt die Arbeitskopie nach dem Schließen, bis der Zuschnitt sicher ausgeblendet ist (das dauert 0,1 s) */
const AUFRAEUMEN_MS = 1000

/** Feder für Fotos, die man anklicken kann (hier und in „Dein Look“) */
const FEDER = { type: "spring", stiffness: 520, damping: 24 } as const

export function useFotoVerwaltung(personId: string) {
  const d = useDaten()
  const { foto, erlaubt } = useEigenesFoto(personId)
  const eingabe = useRef<HTMLInputElement>(null)
  // Der beschriftete Foto-Knopf: Nach dem Zuschneiden und nach dem Entfernen landet der Fokus hier (statt am Seitenanfang)
  const knopfId = useId()
  const [quelle, setQuelle] = useState<FotoQuelle | null>(null)
  const [zuschnitt, setZuschnitt] = useState(false)
  // Rückfrage „Foto entfernen?“. `sichtbar` wird beim Öffnen festgehalten: Der Zustand wechselt schon beim Bestätigen,
  // der Dialog blendet aber erst danach aus. Sonst stünde beim Ausblenden kurz der Text für ein verborgenes Foto da.
  const [entfernen, setEntfernen] = useState({ offen: false, sichtbar: true })
  const [laedt, setLaedt] = useState(false)
  const aufraeumen = useRef<number | undefined>(undefined)

  const zustand: FotoZustand = kontoGesperrt(d, personId) ? "gesperrt" : !erlaubt ? "aus" : elternOkOffen(d, personId) ? "eltern" : foto ? "da" : "leer"
  const aenderbar = zustand === "da" || zustand === "leer"
  // Gibt es überhaupt einen Knopf? Hochladen oder ändern, sonst ein verborgenes Foto löschen (nach einer Löschung nichts mehr)
  const hatKnoepfe = aenderbar || (!!foto && zustand !== "gesperrt")

  function waehlen() {
    if (!laedt && aenderbar) eingabe.current?.click()
  }

  async function onDatei(e: React.ChangeEvent<HTMLInputElement>) {
    const datei = e.target.files?.[0]
    // Leeren, damit dieselbe Datei gleich noch einmal gewählt werden kann
    e.target.value = ""
    if (!datei) return
    setLaedt(true)
    const ergebnis = await fotoLaden(datei)
    setLaedt(false)
    if ("titel" in ergebnis) {
      toast.error(ergebnis.titel, { description: ergebnis.text })
      return
    }
    window.clearTimeout(aufraeumen.current)
    setQuelle(ergebnis)
    setZuschnitt(true)
  }

  function zuschnittOffen(offen: boolean) {
    setZuschnitt(offen)
    window.clearTimeout(aufraeumen.current)
    // Nach dem Ausblenden die Arbeitskopie (bis zu 2048 Pixel, rund 16 MB) loslassen, dann räumt der Browser sie weg.
    // Sonst bliebe sie bis zum Seitenwechsel im Speicher, und auf iPhones ist der Platz für Leinwände knapp.
    // Nicht selbst auf 0 Pixel setzen: Eine im Hintergrund behaltene Seite könnte den Zuschnitt sonst mit einer
    // leeren Leinwand wieder zeigen. Läuft der Zeitgeber erst nach dem Verlassen der Seite ab, passiert nichts.
    if (!offen) aufraeumen.current = window.setTimeout(() => setQuelle(null), AUFRAEUMEN_MS)
  }

  // Nach dem Zuschneiden (gespeichert, abgebrochen, Escape) zurück auf den beschrifteten Foto-Knopf. Geöffnet hat den
  // Zuschnitt die Dateiauswahl und nicht ein Knopf: Ohne das stünde man mit der Tastatur danach am Seitenanfang.
  function fokusZurueck(e: Event) {
    const knopf = document.getElementById(knopfId)
    if (!knopf) return
    e.preventDefault()
    knopf.focus({ preventScroll: true })
  }

  function speichern(neu: string) {
    if (fotoSpeichern(personId, neu) === "voll") {
      toast.error("Das Foto konnte nicht gespeichert werden", {
        description: "Der Speicher dieses Browsers ist voll. Unter „Cookies und Speicher“ siehst du, was dort liegt, und kannst Platz schaffen.",
      })
      return false
    }
    toast.success(foto ? "Neues Foto gespeichert" : "Foto gespeichert", { description: "Ab jetzt erscheinst du überall mit deinem Foto. Entfernen kannst du es jederzeit." })
    return true
  }

  const elemente = (
    <>
      <input ref={eingabe} type="file" accept="image/*" hidden data-foto-eingabe="" onChange={onDatei} />
      <FotoZuschnitt quelle={quelle} open={zuschnitt} onOpenChange={zuschnittOffen} onSpeichern={speichern} onAnderes={waehlen} onCloseAutoFocus={fokusZurueck} />
      <Rueckfrage
        open={entfernen.offen}
        onOpenChange={(offen) => setEntfernen((r) => ({ ...r, offen }))}
        icon={Trash2}
        ton="rosa"
        titel="Foto entfernen?"
        text={
          entfernen.sichtbar
            ? "Du erscheinst dann überall wieder mit deiner Figur. Das Foto wird gelöscht; willst du später wieder eins, lädst du es neu hoch."
            : "Das Foto ist gerade für niemanden sichtbar. Es wird gelöscht; willst du später wieder eins, lädst du es neu hoch."
        }
        bestaetigen="Foto entfernen"
        gefaehrlich
        onBestaetigen={() => {
          fotoEntfernen(personId)
          toast.success("Foto entfernt", { description: entfernen.sichtbar ? "Du erscheinst wieder mit deiner Figur." : "Es ist gelöscht." })
          window.setTimeout(() => document.getElementById(knopfId)?.focus({ preventScroll: true }), 0)
        }}
      />
    </>
  )

  return {
    personId,
    zustand,
    foto,
    aenderbar,
    hatKnoepfe,
    laedt,
    knopfId,
    waehlen,
    entfernen: () => setEntfernen({ offen: true, sichtbar: zustand === "da" }),
    elemente,
  }
}

export type FotoVerwaltung = ReturnType<typeof useFotoVerwaltung>

/** Ein Satz dazu, was gerade gilt (für den Profil-Kopf). `plattform`: das Konto im Plattform-Bereich */
export function fotoHinweis(f: FotoVerwaltung, plattform = false) {
  const verborgen = f.foto ? " Dein hochgeladenes Foto bleibt so lange verborgen." : ""
  switch (f.zustand) {
    case "da":
      return "Andere sehen dein Foto. Entfernst du es, erscheint wieder deine Figur."
    case "leer":
      return plattform
        ? "Ein Profilfoto ist freiwillig. Lädst du eins hoch, sehen alle, die dir in der App begegnen, dein Foto statt deiner Figur. Entfernen kannst du es jederzeit."
        : "Ein Profilfoto ist freiwillig. Lädst du eins hoch, sehen alle an deiner Schule überall dein Foto statt deiner Figur. Entfernen kannst du es jederzeit."
    case "aus":
      // Im Prototyp gibt es nur eine Schule: Ihr Schalter gilt für alle Konten, auch für das Plattform-Konto
      return plattform
        ? `Profilfotos sind an der Schule ausgeschaltet. Im Prototyp gilt das auch für dein Plattform-Konto: Du erscheinst mit deiner Figur.${verborgen}`
        : `Deine Schule hat Profilfotos ausgeschaltet: Alle erscheinen mit ihrer Figur.${verborgen}`
    case "eltern":
      return f.foto
        ? "Ein Foto sehen alle an deiner Schule. Darum bleibt dein hochgeladenes Foto verborgen, bis deine Eltern zugestimmt haben. Löschen kannst du es jederzeit."
        : "Ein Foto sehen alle an deiner Schule. Darum kannst du eins hochladen, sobald deine Eltern zugestimmt haben."
    default:
      return null
  }
}

/**
 * Knöpfe zum Foto: hochladen, oder ändern und entfernen. `kompakt`: Entfernen nur als Symbol.
 * `knapp`: kurze Beschriftung („Hochladen“), wenn „Profilfoto“ schon gleich daneben steht.
 */
export function FotoKnoepfe({ f, kompakt = false, knapp = false }: { f: FotoVerwaltung; kompakt?: boolean; knapp?: boolean }) {
  if (!f.hatKnoepfe) return null
  if (f.aenderbar) {
    const da = f.zustand === "da"
    const lang = da ? "Foto ändern" : "Foto hochladen"
    return (
      <>
        <Button
          id={f.knopfId}
          type="button"
          variant="outline"
          onClick={f.waehlen}
          // Beim Einlesen nicht „disabled“: Ein gesperrter Knopf verliert den Fokus, dann stünde man nach dem Zuschneiden
          // am Seitenanfang. Ein zweiter Klick tut währenddessen nichts (siehe waehlen).
          aria-disabled={f.laedt || undefined}
          aria-busy={f.laedt || undefined}
          aria-label={knapp && !f.laedt ? (da ? "Profilfoto ändern" : "Profilfoto hochladen") : undefined}
          className="aria-busy:cursor-progress"
        >
          {f.laedt ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : da ? <Camera /> : <ImagePlus />}
          {f.laedt ? "Wird geöffnet …" : knapp ? (da ? "Ändern" : "Hochladen") : lang}
        </Button>
        {da ? (
          <Button type="button" variant="destructive" onClick={f.entfernen} data-tipp="Foto entfernen" className={kompakt ? "size-10 px-0" : undefined}>
            <Trash2 />
            <span className={kompakt ? "sr-only" : undefined}>Foto entfernen</span>
          </Button>
        ) : null}
      </>
    )
  }
  // Verborgen, aber gespeichert: löschen geht immer (außer nach einer Löschung, dann gibt es keine Knöpfe)
  return (
    <Button type="button" variant="destructive" onClick={f.entfernen} aria-label={knapp ? "Verborgenes Foto löschen" : undefined}>
      <Trash2 />
      {knapp ? "Löschen" : "Verborgenes Foto löschen"}
    </Button>
  )
}

/**
 * Das eigene Bild groß im Farbband des Profils: das Foto als Porträt, sonst die winkende Figur. Mit Foto ist es zugleich
 * ein Knopf zum Ändern, wie man es von Profilseiten kennt (Maus und Finger; es hebt und neigt sich beim Darüberfahren wie
 * in „Dein Look“). Mit Tastatur und Screenreader geht es über den beschrifteten Knopf darunter, darum hier kein Tab-Halt.
 */
export function FotoBuehne({ f, className }: { f: FotoVerwaltung; className?: string }) {
  const reduce = useWenigerBewegung()
  const bild = <KartenBild tutorId={f.personId} />
  if (f.zustand !== "da") {
    return (
      <span aria-hidden="true" className={cn("relative block", className)}>
        {bild}
      </span>
    )
  }
  return (
    <motion.button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-tipp="Foto ändern"
      onClick={f.waehlen}
      whileHover={reduce ? undefined : { y: -3, rotate: -3 }}
      whileTap={reduce ? undefined : { scale: 0.95 }}
      transition={FEDER}
      className={cn("relative block outline-none", className)}
    >
      {bild}
    </motion.button>
  )
}

// ---------------------------------------------------------------------------
// Fertiger Bereich für „Dein Look“: Vorschau, Titel, Erklärung und Knöpfe
// ---------------------------------------------------------------------------

/**
 * Titel und Satz je Zustand. Die Sätze bleiben bewusst kurz (höchstens zwei Zeilen): Am Computer passt die Karte sonst
 * nicht mehr ganz unter die Bühne. Was andere gerade sehen, sagt in „Dein Look“ schon der Satz über dem Bereich.
 */
function bereichText(zustand: FotoZustand, verborgenesFoto: boolean) {
  switch (zustand) {
    case "leer":
      return { titel: "Profilfoto", text: "Freiwillig. Lädst du eins hoch, sehen andere überall dein Foto statt deiner Figur." }
    case "da":
      return { titel: "Dein Profilfoto", text: "Ändern oder entfernen kannst du es jederzeit." }
    case "aus":
      return {
        titel: "Profilfotos sind aus",
        text: verborgenesFoto ? "Deine Schule hat Fotos ausgeschaltet. Dein Foto bleibt so lange verborgen." : "Deine Schule hat Fotos ausgeschaltet: Alle zeigen sich mit ihrer Figur.",
      }
    case "eltern":
      return {
        titel: "Profilfoto",
        text: verborgenesFoto ? "Dein Foto bleibt verborgen, bis deine Eltern zustimmen. Löschen geht jederzeit." : "Geht erst mit dem Okay deiner Eltern: Ein Foto sehen alle an deiner Schule.",
      }
    case "gesperrt":
      return { titel: "Profilfoto", text: "Nach einer Löschung lässt sich kein Foto mehr hochladen." }
  }
}

/**
 * Bereich für „Dein Look“. Bewusst kompakt (Knöpfe in der Titelzeile): Am Computer passen Bühne und diese Karte
 * zusammen in die Fensterhöhe, die Bühne rechnet mit wenig Platz darunter.
 */
export function FotoBereich({ personId, className }: { personId: string; className?: string }) {
  const f = useFotoVerwaltung(personId)
  const reduce = useWenigerBewegung()
  const t = bereichText(f.zustand, !!f.foto)

  return (
    <div className={cn("flex items-start gap-3", className)}>
      {f.zustand === "da" ? (
        // Das Foto selbst ist auch ein Knopf zum Ändern (Maus und Finger; mit Tastatur der beschriftete Knopf daneben)
        <motion.button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-tipp="Foto ändern"
          onClick={f.waehlen}
          whileHover={reduce ? undefined : { y: -2, rotate: -3 }}
          whileTap={reduce ? undefined : { scale: 0.94 }}
          transition={FEDER}
          className="shrink-0 rounded-[14px] outline-none"
        >
          <PersonAvatar id={personId} size="lg" className="[&>span:first-child]:size-12 [&>span:first-child]:rounded-[14px]" />
        </motion.button>
      ) : f.zustand === "leer" ? (
        <motion.button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          data-tipp="Foto hochladen"
          onClick={f.waehlen}
          whileHover={reduce ? undefined : { y: -2 }}
          whileTap={reduce ? undefined : { scale: 0.94 }}
          transition={FEDER}
          className="flex size-12 shrink-0 items-center justify-center rounded-[14px] border-2 border-dashed border-gedaempft/40 bg-vertieft/60 text-muted-foreground transition-colors outline-none hover:border-marke/70 hover:text-marke-tief"
        >
          {f.laedt ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" /> : <Camera className="size-5" />}
        </motion.button>
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-vertieft text-muted-foreground" aria-hidden="true">
          {f.zustand === "aus" || f.zustand === "gesperrt" ? <CameraOff className="size-5" /> : <Camera className="size-5" />}
        </span>
      )}
      <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="text-small font-bold">{t.titel}</p>
          <div className="flex gap-1.5 empty:hidden">
            <FotoKnoepfe f={f} kompakt knapp />
          </div>
        </div>
        <p className="text-small text-muted-foreground">{t.text}</p>
      </div>
      {f.elemente}
    </div>
  )
}
