"use client"

// Datenschutz beim ersten Start: kurze Info in drei Punkten und die Einwilligung, aufgebaut wie ein ehrliches
// Cookie-Banner (eine Frage nach dem Alter gibt es seit 8.12.2026 nicht mehr: An der CHS sind alle 14 oder älter):
//   - Nötig (ohne das geht die App nicht): Name und Klasse werden Angemeldeten der Schule gezeigt.
//   - Einzeln wählbar: Profilbild zeigen, anonyme Nutzungs-Statistik (vorangehakt, abwählbar: Entscheidung vom 2.12.2026).
// „Alle akzeptieren“ und „Nur das Nötige“ sind gleich groß und gleich leicht zu erreichen. Jede Wahl lässt sich
// später unter „Profil & Privatsphäre“ ändern. Ändert sich der Text (neue Version), wird neu gefragt.

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion } from "motion/react"
import { Check, EyeOff, IdCard, ShieldCheck, UsersRound, type LucideIcon } from "lucide-react"

import { FensterTitel, SchalterZeile } from "@/components/bausteine"
import { SymbolKachel, type KachelTon } from "@/components/ds"
import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { kenntnisAktuell, kontoGesperrt } from "@/lib/abfragen"
import { einwilligungSetzen, kenntnisnahmeSetzen } from "@/lib/aktionen"
import { DATENSCHUTZ_VERSION } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const rechtsseiten = ["/datenschutz", "/cookies", "/impressum", "/lizenzen"]

// Die Regeln selbst stehen bei den Abfragen (auch die Aktionen prüfen sie); hier nur weitergereicht
export { elternOkOffen, kenntnisAktuell } from "@/lib/abfragen"

/** Zeigt die Datenschutz-Info, solange sie für die aktuelle Testperson nicht bestätigt ist */
export function DatenschutzWache() {
  const { ich, pathname, daten } = useAnsicht()
  const bereit = useBereit()
  // Der Dialog blendet beim Öffnen den Rest der Seite für Screenreader aus (aria-hidden). Geschieht das,
  // während React nachgeladene Teile der Seite noch übernimmt, meldet React einen Unterschied. Darum erst
  // öffnen, wenn die ganze Hülle übernommen ist (Seitenleiste, Kopfzeile und Fußzeile kommen in eigenen Teilen
  // und manchmal erst nach dem Inhalt): Jedes Element, das React übernommen hat, trägt einen internen
  // Schlüssel „__reactFiber$…“. Große Seiten (z. B. Finanzen) brauchen dafür länger als ein fester Puffer.
  // Sicherheitsnetz: spätestens nach etwa 4 Sekunden öffnet der Dialog trotzdem.
  const [geladen, setGeladen] = useState(false)
  useEffect(() => {
    let t = 0
    let versuche = 0
    const uebernommen = () => {
      const huelle = document.querySelector("[data-app-huelle]") ?? document.getElementById("inhalt")
      if (!huelle) return true
      return Array.from(huelle.querySelectorAll("*")).every((el) => Object.keys(el).some((k) => k.startsWith("__reactFiber$")))
    }
    const pruefe = () => {
      versuche++
      if (uebernommen() || versuche > 40) t = window.setTimeout(() => setGeladen(true), 120)
      else t = window.setTimeout(pruefe, 100)
    }
    if (document.readyState === "complete") pruefe()
    else window.addEventListener("load", pruefe, { once: true })
    return () => {
      window.removeEventListener("load", pruefe)
      window.clearTimeout(t)
    }
  }, [])
  // Auf den Rechtsseiten selbst nicht stören: Dort liest man gerade nach.
  // Beim allerersten Besuch der Startseite übernimmt die Begrüßung (dort steht dieselbe Info als letzter Schritt).
  if (!bereit || !geladen || kontoGesperrt(daten, ich) || kenntnisAktuell(daten, ich) || rechtsseiten.includes(pathname) || wirdBegruesst(daten.begruesst, pathname)) return null
  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        // z-[56]: über jeder anderen Dialog-Schicht (z-50). Dieser Dialog lässt sich nicht wegklicken, er darf darum nie verdeckt sein.
        className="z-[56] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <FensterTitel icon={ShieldCheck} ton="minze" titel="Kurz zu deinen Daten" text="Bevor es losgeht, drei Dinge, die du wissen sollst." />
        {/* Neu anfangen, wenn die Person wechselt (z. B. nach dem Anmelden auf der Startseite geht es gleich weiter in den Plattform-Bereich) */}
        <KenntnisFormular key={ich} personId={ich} />
      </DialogContent>
    </Dialog>
  )
}

const punkte: { icon: LucideIcon; ton: KachelTon; titel: string; text: string }[] = [
  { icon: IdCard, ton: "himmel", titel: "Nur das Nötige", text: "Dein Name und deine Klasse kommen vom Schulkonto. Mehr braucht die App nicht von dir." },
  { icon: UsersRound, ton: "lila", titel: "Du bestimmst, was andere sehen", text: "Andere sehen nur, was sie für einen Termin brauchen. Den Rest stellst du unter „Profil & Privatsphäre“ ein." },
  { icon: EyeOff, ton: "pfirsich", titel: "Niemand schaut mit", text: "Kein Tracking von Personen, keine Weitergabe an Werbung. Was ihr in Teams schreibt, sieht die App nie." },
]

// Das Häkchen, solange das Formular noch nicht abgeschickt ist: Wer in der Begrüßung kurz zurückblättert, findet es so
// vor, wie er es verlassen hat. Liegt nur im Speicher dieses Tabs, nie im Browser.
const entwuerfe = new Map<string, boolean>()

/** Die drei Punkte und die Häkchen. Wird im Dialog und in der Begrüßung verwendet. */
export function KenntnisFormular({ personId, onFertig, hell = false }: { personId: string; onFertig?: () => void; hell?: boolean }) {
  const [gelesen, setGelesenRoh] = useState(() => entwuerfe.get(personId) ?? false)
  const setGelesen = (wert: boolean) => {
    setGelesenRoh(wert)
    entwuerfe.set(personId, wert)
  }
  const [foto, setFoto] = useState(true)
  // Vorangehakt: Die Zählung ist anonym und hilft, die Seite zu verbessern. Abwählen geht hier und später im Profil.
  const [statistik, setStatistik] = useState(true)
  const fertig = (einwilligung: { foto: boolean; statistik: boolean }) => {
    kenntnisnahmeSetzen(personId, einwilligung)
    entwuerfe.delete(personId)
    onFertig?.()
  }
  const kasten = cn("rounded-tile p-3 ring-1", hell ? "bg-white/60 ring-tinte/10" : "bg-vertieft/60 ring-linie/70")
  const leise = hell ? "text-tinte/65" : "text-muted-foreground"
  const Fuss = hell ? "div" : DialogFooter

  return (
    <div className={cn("grid grid-cols-1 gap-4", hell && "text-tinte")}>
      <ul className="grid grid-cols-1 gap-3">
        {/* Die drei Punkte kommen nacheinander, jedes Symbol springt dabei kurz auf */}
        {punkte.map((p, i) => (
          <motion.li key={p.titel} className="flex gap-3" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.1 + i * 0.1 }}>
            <motion.span
              initial={{ scale: 0.5, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 460, damping: 14, delay: 0.16 + i * 0.1 }}
              className="shrink-0"
            >
              <SymbolKachel icon={p.icon} ton={p.ton} />
            </motion.span>
            <span className="grid grid-cols-1 gap-0.5">
              <span className="font-bold">{p.titel}</span>
              <span className={cn("text-small", hell ? "text-tinte/70" : "text-muted-foreground")}>{p.text}</span>
            </span>
          </motion.li>
        ))}
      </ul>

      <p className="text-small">
        <Link href="/datenschutz" className="font-bold text-marke underline underline-offset-2">
          Alles genau nachlesen
        </Link>{" "}
        (Datenschutz-Info, <span className="whitespace-nowrap">Stand {DATENSCHUTZ_VERSION}</span>)
      </p>

      <fieldset className="grid grid-cols-1 gap-2">
        <legend className="mb-2 font-bold">Dürfen wir das?</legend>
        <label className={cn(kasten, "flex cursor-pointer items-start gap-3")}>
          <input type="checkbox" checked={gelesen} onChange={(e) => setGelesen(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
          <span className="text-small">
            <span className="font-bold">Meinen Namen und meine Klasse zeigen</span> <span className="rounded-[5px] bg-marke-hell px-1.5 py-0.5 text-xs font-bold text-marke-tief">nötig</span>
            <span className={cn("block", leise)}>Angemeldete deiner Schule sehen, wer du bist, zum Beispiel in der Tutoren-Übersicht. Ohne das funktioniert die App nicht. Ich habe die Datenschutz-Info gelesen.</span>
          </span>
        </label>
        <label className={cn(kasten, "flex cursor-pointer items-start gap-3")}>
          <input type="checkbox" checked={foto} onChange={(e) => setFoto(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
          <span className="text-small">
            <span className="font-bold">Mein Profilbild zeigen</span> <span className={cn("text-xs", leise)}>empfohlen</span>
            <span className={cn("block", leise)}>Ein echtes Foto von dir, das du selbst hochlädst. Für Tutorinnen und Tutoren ist es Pflicht, für alle anderen empfohlen. Ohne Foto sieht man deine gezeichnete Figur.</span>
          </span>
        </label>
        <label className={cn(kasten, "flex cursor-pointer items-start gap-3")}>
          <input type="checkbox" checked={statistik} onChange={(e) => setStatistik(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
          <span className="text-small">
            <span className="font-bold">Anonyme Statistik</span> <span className={cn("text-xs", leise)}>hilft uns, abwählbar</span>
            <span className={cn("block", leise)}>Hilft uns, die Seite zu verbessern: Gezählt wird nur, welche Seiten und Knöpfe genutzt werden. Anonym, ohne Namen, ohne Verlauf, keine Cookies. Du kannst sie jederzeit ausschalten.</span>
          </span>
        </label>
      </fieldset>

      {/* Im Fenster steht das im grauen Fuß, in der Begrüßung einfach darunter */}
      <Fuss className={cn("grid grid-cols-1", hell ? "gap-4" : "gap-3")}>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button size="lg" variant="outline" disabled={!gelesen} onClick={() => fertig({ foto, statistik })}>
            {foto || statistik ? "Auswahl speichern" : "Nur das Nötige"}
          </Button>
          <Button
            size="lg"
            onClick={() => {
              setGelesen(true)
              fertig({ foto: true, statistik: true })
            }}
          >
            <Check />
            Alle akzeptieren
          </Button>
        </div>
        <p className={cn("text-xs", leise)}>
          {!gelesen ? "Für „Auswahl speichern“ braucht es das Häkchen bei „nötig“. " : ""}
          Ändern oder zurücknehmen kannst du alles jederzeit unter „Profil &amp; Privatsphäre“.
        </p>
      </Fuss>
    </div>
  )
}

/** Profil & Privatsphäre: die freiwilligen Einwilligungen später ändern */
export function Einwilligungen({ personId }: { personId: string }) {
  const { daten } = useAnsicht()
  const k = daten.kenntnisnahme[personId]
  const e = { foto: true, statistik: true, ...k?.einwilligung }
  const tutor = daten.profile.some((x) => x.personId === personId)
  return (
    <div className="grid grid-cols-1 gap-3 rounded-tile bg-vertieft/70 p-4 ring-1 ring-linie/70">
      <div className="grid grid-cols-1 gap-0.5">
        <h3 className="font-bold">Deine Einwilligungen</h3>
        <p className="text-small text-muted-foreground">
          Name und Klasse zu zeigen ist nötig, damit die App funktioniert. Das Folgende kannst du wählen. Eine Änderung gilt sofort.
        </p>
      </div>
      <SchalterZeile
        titel="Mein Profilbild zeigen"
        text={tutor ? "Für Tutorinnen und Tutoren Pflicht: Wer Nachhilfe gibt, zeigt ein echtes Foto. Gibst du dein Tutor-Profil zurück, kannst du es wieder ausschalten." : "Empfohlen. Aus: Alle sehen deine gezeichnete Figur, auch wenn ein Foto gespeichert ist."}
        an={tutor || e.foto}
        disabled={!k || tutor}
        onChange={(foto) => einwilligungSetzen(personId, { foto })}
      />
      <SchalterZeile titel="Anonyme Statistik" text="Hilft uns, die Seite zu verbessern: zählt nur, welche Seiten und Knöpfe genutzt werden. Anonym, ohne Namen, ohne Verlauf." an={e.statistik} disabled={!k} onChange={(statistik) => einwilligungSetzen(personId, { statistik })} />
    </div>
  )
}
