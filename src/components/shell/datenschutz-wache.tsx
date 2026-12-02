"use client"

// Datenschutz beim ersten Start: kurze Info in drei Punkten, Frage nach dem Alter (nur Schüler) und die
// Einwilligung, aufgebaut wie ein ehrliches Cookie-Banner:
//   - Nötig (ohne das geht die App nicht): Name und Klasse werden Angemeldeten der Schule gezeigt.
//   - Einzeln wählbar: Profilbild zeigen, anonyme Nutzungs-Statistik (vorangehakt, abwählbar: Entscheidung vom 2.12.2026).
// „Alle akzeptieren“ und „Nur das Nötige“ sind gleich groß und gleich leicht zu erreichen. Jede Wahl lässt sich
// später unter „Profil & Privatsphäre“ ändern. Ändert sich der Text (neue Version), wird neu gefragt.

import { useEffect, useId, useState } from "react"
import Link from "next/link"
import { Check, EyeOff, IdCard, ShieldCheck, UsersRound } from "lucide-react"

import { Hinweis, SchalterZeile } from "@/components/bausteine"
import { wirdBegruesst } from "@/components/shell/erst-besuch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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
  const { ich, bereich, pathname, daten } = useAnsicht()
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
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-h2">Kurz zu deinen Daten</DialogTitle>
          <DialogDescription>Bevor es losgeht, drei Dinge, die du wissen sollst.</DialogDescription>
        </DialogHeader>
        {/* Neu anfangen, wenn Person oder Altersfrage wechseln (z. B. nach dem Anmelden auf der Startseite geht es
            gleich weiter in den Plattform-Bereich): Sonst bliebe eine ausgeblendete Altersfrage Pflicht */}
        <KenntnisFormular key={`${ich}:${bereich === "student"}`} personId={ich} mitAlter={bereich === "student"} />
      </DialogContent>
    </Dialog>
  )
}

const punkte = [
  { icon: IdCard, titel: "Nur das Nötige", text: "Dein Name und deine Klasse kommen vom Schulkonto. Mehr braucht die App nicht von dir." },
  { icon: UsersRound, titel: "Du bestimmst, was andere sehen", text: "Andere sehen nur, was sie für einen Termin brauchen. Den Rest stellst du unter „Profil & Privatsphäre“ ein." },
  { icon: EyeOff, titel: "Niemand schaut mit", text: "Kein Tracking von Personen, keine Weitergabe an Werbung. Was ihr in Teams schreibt, sieht die App nie." },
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
  const [foto, setFoto] = useState(true)
  // Vorangehakt: Die Zählung ist anonym und hilft, die Seite zu verbessern. Abwählen geht hier und später im Profil.
  const [statistik, setStatistik] = useState(true)
  const bereit = gelesen && alter !== null
  const fertig = (einwilligung: { foto: boolean; statistik: boolean }) => {
    kenntnisnahmeSetzen(personId, alter !== "nein", einwilligung)
    entwuerfe.delete(personId)
    onFertig?.()
  }
  const kasten = cn("rounded-tile p-3 ring-1", hell ? "bg-white/60 ring-tinte/10" : "bg-vertieft/60 ring-linie/70")
  const leise = hell ? "text-tinte/65" : "text-muted-foreground"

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

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button size="lg" variant="outline" disabled={!bereit} onClick={() => fertig({ foto, statistik })}>
          {foto || statistik ? "Auswahl speichern" : "Nur das Nötige"}
        </Button>
        <Button
          size="lg"
          disabled={alter === null}
          onClick={() => {
            setGelesen(true)
            fertig({ foto: true, statistik: true })
          }}
        >
          {alter === null ? <ShieldCheck /> : <Check />}
          Alle akzeptieren
        </Button>
      </div>
      <p className={cn("text-xs", leise)}>
        {alter === null ? "Beantworte zuerst die Frage nach dem Alter. " : !gelesen ? "Für „Auswahl speichern“ braucht es das Häkchen bei „nötig“. " : ""}
        Ändern oder zurücknehmen kannst du alles jederzeit unter „Profil &amp; Privatsphäre“.
      </p>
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
