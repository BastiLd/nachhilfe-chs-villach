"use client"

// Datenschutz beim ersten Start: kurze Info in drei Punkten, Frage nach dem Alter (nur Schüler) und
// eine Kenntnisnahme. Das ist KEINE Einwilligung: Freiwilliges (Foto, Online-Status, Tutor-Profil)
// wird einzeln dort eingeschaltet, wo man es braucht. Ändert sich der Text (neue Version), wird neu gefragt.

import { useEffect, useId, useState } from "react"
import Link from "next/link"
import { Check, EyeOff, IdCard, ShieldCheck, UsersRound } from "lucide-react"

import { Hinweis } from "@/components/bausteine"
import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { kenntnisAktuell, kontoGesperrt } from "@/lib/abfragen"
import { kenntnisnahmeSetzen } from "@/lib/aktionen"
import { DATENSCHUTZ_VERSION } from "@/lib/modell"
import { useBereit } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

const rechtsseiten = ["/datenschutz", "/cookies", "/impressum"]

// Die Regeln selbst stehen bei den Abfragen (auch die Aktionen prüfen sie); hier nur weitergereicht
export { elternOkOffen, kenntnisAktuell } from "@/lib/abfragen"

/** Zeigt die Datenschutz-Info, solange sie für die aktuelle Testperson nicht bestätigt ist */
export function DatenschutzWache() {
  const { ich, bereich, pathname, daten } = useAnsicht()
  const bereit = useBereit()
  // Der Dialog blendet beim Öffnen den Rest der Seite für Screenreader aus (aria-hidden). Geschieht das,
  // während React nachgeladene Teile der Seite noch übernimmt, meldet React einen Unterschied. Darum erst
  // öffnen, wenn der Seiteninhalt übernommen ist: Jedes Element, das React übernommen hat, trägt einen internen
  // Schlüssel „__reactFiber$…“. Große Seiten (z. B. Finanzen) brauchen dafür länger als ein fester Puffer.
  // Sicherheitsnetz: spätestens nach etwa 4 Sekunden öffnet der Dialog trotzdem.
  const [geladen, setGeladen] = useState(false)
  useEffect(() => {
    let t = 0
    let versuche = 0
    const uebernommen = () => {
      const inhalt = document.getElementById("inhalt")
      if (!inhalt) return true
      return Array.from(inhalt.querySelectorAll("*")).every((el) => Object.keys(el).some((k) => k.startsWith("__reactFiber$")))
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
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-h2">Kurz zu deinen Daten</DialogTitle>
          <DialogDescription>Bevor es losgeht, drei Dinge, die du wissen sollst.</DialogDescription>
        </DialogHeader>
        <KenntnisFormular personId={ich} mitAlter={bereich === "student"} />
      </DialogContent>
    </Dialog>
  )
}

const punkte = [
  { icon: IdCard, titel: "Nur das Nötige", text: "Dein Name und deine Klasse kommen vom Schulkonto. Mehr braucht die App nicht von dir." },
  { icon: UsersRound, titel: "Du bestimmst, was andere sehen", text: "Andere sehen nur, was sie für einen Termin brauchen. Den Rest stellst du unter „Profil & Privatsphäre“ ein." },
  { icon: EyeOff, titel: "Niemand schaut mit", text: "Keine Statistik, kein Tracking, keine Weitergabe an Werbung. Verwaltung und Lehrpersonen lesen keine Chats." },
]

type Entwurf = { alter: "ja" | "nein" | null; gelesen: boolean }

// Antworten, solange das Formular noch nicht abgeschickt ist: Wer in der Begrüßung von Schritt 4 kurz zurückblättert,
// findet Altersfrage und Häkchen so vor, wie er sie verlassen hat. Liegt nur im Speicher dieses Tabs, nie im Browser.
const entwuerfe = new Map<string, Entwurf>()

/** Die drei Punkte, die Altersfrage und das Häkchen. Wird im Dialog und in der Begrüßung verwendet. */
export function KenntnisFormular({ personId, mitAlter, onFertig, hell = false }: { personId: string; mitAlter: boolean; onFertig?: () => void; hell?: boolean }) {
  const id = useId()
  const [alter, setAlterRoh] = useState<Entwurf["alter"]>(() => (mitAlter ? (entwuerfe.get(personId)?.alter ?? null) : "ja"))
  const [gelesen, setGelesenRoh] = useState(() => entwuerfe.get(personId)?.gelesen ?? false)
  const setAlter = (wert: Entwurf["alter"]) => {
    setAlterRoh(wert)
    entwuerfe.set(personId, { alter: wert, gelesen })
  }
  const setGelesen = (wert: boolean) => {
    setGelesenRoh(wert)
    entwuerfe.set(personId, { alter, gelesen: wert })
  }
  const bereit = gelesen && alter !== null

  return (
    <div className={cn("grid grid-cols-1 gap-4", hell && "text-tinte")}>
      <ul className="grid grid-cols-1 gap-3">
        {punkte.map((p) => (
          <li key={p.titel} className="flex gap-3">
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-minze text-gut-text", !hell && "dark:bg-vertieft dark:text-foreground")}>
              <p.icon className="size-5" aria-hidden="true" />
            </span>
            <span className="grid grid-cols-1 gap-0.5">
              <span className="font-bold">{p.titel}</span>
              <span className={cn("text-small", hell ? "text-tinte/70" : "text-muted-foreground")}>{p.text}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="text-small">
        <Link href="/datenschutz" className="font-bold text-marke underline underline-offset-2">
          Alles genau nachlesen
        </Link>{" "}
        (Datenschutz-Info, <span className="whitespace-nowrap">Stand {DATENSCHUTZ_VERSION}</span>)
      </p>

      {mitAlter ? (
        <fieldset className="grid grid-cols-1 gap-2">
          <legend className="mb-2 font-bold">Bist du schon 14 Jahre alt?</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["ja", "Ja, 14 oder älter"],
                ["nein", "Noch nicht"],
              ] as const
            ).map(([wert, text]) => (
              <label
                key={wert}
                className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-[12px] border-2 px-3 text-small font-bold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  alter === wert ? "border-marke bg-marke-hell text-marke-tief" : hell ? "border-tinte/15 bg-white/60" : "border-linie bg-card"
                )}
              >
                <input type="radio" name={`${id}-alter`} className="sr-only" checked={alter === wert} onChange={() => setAlter(wert)} />
                {text}
              </label>
            ))}
          </div>
          <p className={cn("text-xs", hell ? "text-tinte/65" : "text-muted-foreground")}>
            Unter 14 braucht es das Okay deiner Eltern. Wir speichern nur „14 oder älter: ja oder nein“, kein Geburtsdatum.
          </p>
          {alter === "nein" ? (
            <Hinweis art="achtung" titel="Wir brauchen noch das Okay deiner Eltern">
              <p>
                Du kannst dich schon umsehen. Buchen und Schreiben geht, sobald deine Eltern im Sekretariat zugestimmt haben. Die Verwaltung bekommt jetzt Bescheid und
                gibt dir das Formular mit.
              </p>
            </Hinweis>
          ) : null}
        </fieldset>
      ) : null}

      <label className="flex cursor-pointer items-start gap-3 rounded-tile p-1">
        <input type="checkbox" checked={gelesen} onChange={(e) => setGelesen(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-(--ds-primaer)" />
        <span className="text-small">
          <span className="font-bold">Ich habe die Datenschutz-Info gelesen.</span>{" "}
          <span className={hell ? "text-tinte/65" : "text-muted-foreground"}>Das ist nur eine Kenntnisnahme. Freiwilliges wie ein Foto schaltest du später einzeln ein oder aus.</span>
        </span>
      </label>

      <Button
        size="lg"
        disabled={!bereit}
        onClick={() => {
          kenntnisnahmeSetzen(personId, alter !== "nein")
          entwuerfe.delete(personId)
          onFertig?.()
        }}
      >
        {bereit ? <Check /> : <ShieldCheck />}
        Verstanden, weiter
      </Button>
    </div>
  )
}
