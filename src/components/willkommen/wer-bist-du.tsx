"use client"

// Schritt „Wer bist du?“ in der Begrüßung. Solange es keine Anmeldung mit dem Schulkonto gibt, trägt man hier
// Vor- und Nachname und (bei Schülerinnen und Schülern) die Klasse ein. Das ersetzt Name und Klasse der Testperson:
// So steht der richtige Name auf dem Tutor-Blatt, in den Klassenlisten und überall in der App.
// „Weiter“ unten im Fuß schickt dieses Formular ab (siehe FORMULAR_ID): Erst wenn alles passt, geht es weiter.

import { useState } from "react"
import { Check, UserRound } from "lucide-react"

import { Feld } from "@/components/bausteine"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { selbstAngeben } from "@/lib/aktionen"
import type { Person } from "@/lib/modell"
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
      e.currentTarget.querySelector<HTMLElement>(`[data-feld="${erstes}"]`)?.focus()
      return
    }
    if (selbstAngeben(person.id, { vorname, nachname, klasse: mitKlasse ? klasse : undefined })) onWeiter()
  }

  const sortiert = [...klassen].sort(klassenFolge.compare)

  return (
    <div className={cn(spalten, "gap-6 pt-4 lg:gap-14 lg:py-8 [@media(orientation:landscape)_and_(max-height:31rem)]:items-start [@media(orientation:landscape)_and_(max-height:31rem)]:pt-2")}>
      <div className="lg:max-w-sm [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xs [@media(orientation:landscape)_and_(max-height:31rem)]:shrink-0">
        <Titel schritt={schritt} fokus={fokus}>
          Wer <span className="text-[#a3304f]">bist du</span>?
        </Titel>
        <p className="mt-3 max-w-xl text-body text-pretty text-tinte/80">
          Die Anmeldung mit dem Schulkonto kommt erst noch. Bis dahin sag uns kurz, wie du heißt{mitKlasse ? " und in welche Klasse du gehst" : ""}.
        </p>
      </div>

      <form
        id={FORMULAR_ID}
        noValidate
        onSubmit={absenden}
        className="grid w-full grid-cols-1 gap-4 rounded-[24px] bg-white/85 p-5 shadow-[0_18px_40px_rgb(163_48_79/0.12)] ring-1 ring-tinte/5 sm:p-6 lg:max-w-md [@media(orientation:landscape)_and_(max-height:31rem)]:max-w-xl"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-rosa text-[#a3304f]">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <p className="text-small text-tinte/75">So steht dein Name auf deinem Tutor-Blatt und in der Klassenliste.</p>
        </div>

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
    </div>
  )
}
