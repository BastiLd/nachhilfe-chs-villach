"use client"

// Schritt „Wer bist du?“ in der Begrüßung. Solange es keine Anmeldung mit dem Schulkonto gibt, trägt man hier
// Vor- und Nachname und (bei Schülerinnen und Schülern) die Klasse ein. Das ersetzt Name und Klasse der Testperson:
// So steht der richtige Name auf dem Tutor-Blatt, in den Klassenlisten und überall in der App.
// „Weiter“ unten im Fuß schickt dieses Formular ab (siehe FORMULAR_ID): Erst wenn alles passt, geht es weiter.
// Das Formular sieht aus wie ein Ausweis, der an einem Haken hängt (willkommen/am-haken.tsx): Er pendelt beim
// Erscheinen aus und lässt sich an Haken und Kopfzeile anstoßen. In der Kopfzeile füllt er sich beim Tippen
// (Name, Klasse), die eigene Figur winkt und freut sich, zum Schluss kommt ein schillerndes Siegel dazu.

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Check } from "lucide-react"

import { AvatarFigure } from "@/components/avatar/avatar-figure"
import { Feld } from "@/components/bausteine"
import { fokusZeigen } from "@/components/bewegung/sprung"
import { AmHaken } from "@/components/willkommen/am-haken"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { selbstAngeben } from "@/lib/aktionen"
import { hintergrundFarbe } from "@/lib/avatar"
import { appConfig } from "@/lib/config"
import type { Person } from "@/lib/modell"
import { useAvatar } from "@/lib/prototype-store"
import { cn } from "@/lib/utils"

import { spalten, Titel } from "./teile"

export const FORMULAR_ID = "wer-bist-du"

const klassenFolge = new Intl.Collator("de", { numeric: true })

export function WerBistDu({
  schritt,
  fokus,
  person,
  angegeben,
  mitKlasse,
  klassen,
  onWeiter,
}: {
  schritt: number
  fokus: boolean
  person: Person
  /** Schon einmal selbst eingetragen? Dann stehen die eigenen Angaben schon in den Feldern. */
  angegeben: boolean
  mitKlasse: boolean
  klassen: string[]
  onWeiter: () => void
}) {
  const [vorname, setVorname] = useState(angegeben ? person.vorname : "")
  const [nachname, setNachname] = useState(angegeben ? person.nachname : "")
  const [klasse, setKlasse] = useState(angegeben ? (person.klasse ?? "") : "")
  const [geprueft, setGeprueft] = useState(false)

  const fehler = {
    vorname: vorname.trim() ? undefined : "Bitte deinen Vornamen eintragen.",
    nachname: nachname.trim() ? undefined : "Bitte deinen Nachnamen eintragen.",
    klasse: !mitKlasse || klasse ? undefined : "Bitte deine Klasse wählen.",
  }

  function absenden(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setGeprueft(true)
    const erstes = (["vorname", "nachname", "klasse"] as const).find((f) => fehler[f])
    if (erstes) {
      // Der Fokus geht zum ersten Feld, das noch fehlt
      fokusZeigen(e.currentTarget.querySelector<HTMLElement>(`[data-feld="${erstes}"]`))
      return
    }
    if (selbstAngeben(person.id, { vorname, nachname, klasse: mitKlasse ? klasse : undefined })) onWeiter()
  }

  const sortiert = [...klassen].sort(klassenFolge.compare)

  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:py-8 [@media(orientation:landscape)_and_(max-height:31rem)]:items-start [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2")}>
      <div className="lg:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xs [@media(orientation:landscape)_and_(max-height:31rem)]:shrink-0">
        <Titel schritt={schritt} fokus={fokus}>
          Wer <span className="markiert text-[#a3304f]">bist du</span>?
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Die Anmeldung mit dem Schulkonto kommt erst noch. Bis dahin sag uns kurz, wie du heißt{mitKlasse ? " und in welche Klasse du gehst" : ""}.
        </p>
      </div>

      <AmHaken className="w-full lg:max-w-md [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xl">
      <form
        id={FORMULAR_ID}
        noValidate
        onSubmit={absenden}
        className="relative grid w-full grid-cols-1 gap-4 overflow-hidden rounded-[24px] bg-white/92 p-5 pt-7 shadow-[0_18px_40px_rgb(163_48_79/0.14)] ring-1 ring-tinte/5 sm:p-6 sm:pt-8"
      >
        {/* Farbband der Schule und die zwei Ösen, an denen die Schnur hängt */}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 flex h-2">
          <span className="flex-1 bg-[#008c9d]" />
          <span className="flex-1 bg-[#e74131]" />
          <span className="flex-1 bg-[#f59d15]" />
          <span className="flex-1 bg-[#32435d]" />
        </span>
        <span aria-hidden="true" className="absolute top-3 left-[26%] size-2 -translate-x-1/2 rounded-full bg-tinte/15 shadow-[inset_0_1px_1.5px_rgb(0_0_0/0.35)]" />
        <span aria-hidden="true" className="absolute top-3 left-[74%] size-2 -translate-x-1/2 rounded-full bg-tinte/15 shadow-[inset_0_1px_1.5px_rgb(0_0_0/0.35)]" />
        <AusweisKopf personId={person.id} vorname={vorname.trim()} nachname={nachname.trim()} klasse={klasse} mitKlasse={mitKlasse} />
        <p className="text-small text-tinte/75">So steht dein Name auf deinem Tutor-Blatt und in der Klassenliste.</p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Feld label="Vorname" fehler={geprueft ? fehler.vorname : undefined}>
            {(id) => (
              <Input
                id={id}
                data-feld="vorname"
                value={vorname}
                maxLength={40}
                autoComplete="given-name"
                aria-invalid={geprueft && !!fehler.vorname}
                onChange={(e) => setVorname(e.target.value)}
                className="bg-white"
              />
            )}
          </Feld>
          <Feld label="Nachname" fehler={geprueft ? fehler.nachname : undefined}>
            {(id) => (
              <Input
                id={id}
                data-feld="nachname"
                value={nachname}
                maxLength={40}
                autoComplete="family-name"
                aria-invalid={geprueft && !!fehler.nachname}
                onChange={(e) => setNachname(e.target.value)}
                className="bg-white"
              />
            )}
          </Feld>
        </div>

        {mitKlasse ? (
          <Feld label="Klasse" fehler={geprueft ? fehler.klasse : undefined}>
            {(id) => (
              <Select value={klasse} onValueChange={setKlasse}>
                <SelectTrigger id={id} data-feld="klasse" className="w-full bg-white" aria-invalid={geprueft && !!fehler.klasse}>
                  <SelectValue placeholder="Klasse wählen" />
                </SelectTrigger>
                <SelectContent>
                  {sortiert.map((k) => (
                    <SelectItem key={k} value={k} className="min-h-10">
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Feld>
        ) : null}

        {angegeben ? (
          <p className="flex items-center gap-2 text-small font-semibold text-gut-text">
            <Check className="size-4 shrink-0" aria-hidden="true" />
            Gespeichert. Du kannst es hier jederzeit ändern.
          </p>
        ) : (
          <p className="text-xs text-tinte/75">Mit „Weiter“ wird es gespeichert. Es bleibt nur auf diesem Gerät.</p>
        )}
      </form>
      </AmHaken>
    </div>
  )
}

/**
 * Kopfzeile des Ausweises: Er füllt sich, während man tippt. Die eigene Figur winkt erst, dann freut sie sich;
 * ist alles eingetragen, kommt ein schillerndes Siegel dazu. Nur ein Bild der Eingaben darunter, darum für
 * Vorlese-Programme ausgeblendet. An dieser Zeile lässt sich der Ausweis auch anstoßen (`data-griff`).
 */
function AusweisKopf({ personId, vorname, nachname, klasse, mitKlasse }: { personId: string; vorname: string; nachname: string; klasse: string; mitKlasse: boolean }) {
  const config = useAvatar(personId)
  const stufe = vorname.length < 2 ? 0 : !mitKlasse || klasse ? 2 : 1
  const gesicht = (["neugierig", "froh", "lachend"] as const)[stufe]
  const name = [vorname, nachname].filter(Boolean).join(" ")
  return (
    <div data-griff="" className="flex cursor-grab touch-pan-y items-center gap-3 select-none" aria-hidden="true">
      {/* Bei jeder neuen Stufe hüpft die Figur kurz */}
      <motion.span
        key={stufe}
        initial={{ scale: 0.84, rotate: -7 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 13 }}
        className="block size-16 shrink-0 overflow-hidden rounded-[18px] shadow-[0_6px_14px_rgb(163_48_79/0.16),inset_0_-4px_10px_rgb(34_48_63/0.1)]"
        style={{ background: hintergrundFarbe[config.hintergrund] }}
      >
        <AvatarFigure config={{ ...config, gesicht }} crop="buste" lebendig winken={stufe === 0} className="size-full" />
      </motion.span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.65rem] font-bold tracking-[0.08em] text-tinte/60 uppercase">Nachhilfe-Ausweis · {appConfig.schoolName}</p>
        <p className={cn("truncate font-heading text-h3 leading-tight", !name && "text-tinte/35")}>{name || "Dein Name"}</p>
        <p className="mt-1 flex h-6 items-center gap-1.5 text-xs font-bold">
          {mitKlasse ? <span className={cn("rounded-[6px] px-1.5 py-0.5", klasse ? "bg-rosa text-[#7c2340]" : "bg-tinte/8 text-tinte/45")}>{klasse || "Klasse"}</span> : null}
          <AnimatePresence>
            {stufe === 2 ? (
              <motion.span
                key="siegel"
                initial={{ scale: 0, rotate: -50 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 460, damping: 14 }}
                className="relative flex size-6 items-center justify-center overflow-hidden rounded-full shadow-[0_1px_3px_rgb(34_48_63/0.3)]"
              >
                <span className="absolute inset-0 bg-[conic-gradient(from_0deg,#7ad7f0,#c9a7ff,#ffb3d1,#ffe08a,#9af0c0,#7ad7f0)] motion-safe:animate-[spin_5s_linear_infinite]" />
                <Check className="relative size-3.5 text-tinte" strokeWidth={3.5} />
              </motion.span>
            ) : null}
          </AnimatePresence>
        </p>
      </div>
    </div>
  )
}
