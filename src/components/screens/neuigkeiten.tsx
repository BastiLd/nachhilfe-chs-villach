"use client"

// ===== KI START: Seite „Neuigkeiten“ (ganze Datei) =====
// Alle Neuigkeiten, die der Plattform-Admin an diese Person geschickt hat, neueste zuerst.
//  - Was beim Öffnen noch ungelesen war, trägt die Marke „Neu“ (sie bleibt stehen, solange man auf der Seite ist).
//    Die Hinweise bei der Glocke gelten mit dem Öffnen als gelesen.
//  - Kommt man über einen Hinweis (Adresse endet auf #kennung), rollt die Seite zu dieser Neuigkeit.
//  - Der Plattform-Admin sieht hier alles so wie die anderen, mit dem Weg zum Schreiben.

import { useEffect, useState } from "react"
import Link from "next/link"
import { Newspaper, Send } from "lucide-react"

import { Leer } from "@/components/bausteine"
import { PageHeader } from "@/components/dashboard/page-header"
import { NeuigkeitKarte } from "@/components/neuigkeiten/karte"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { neuigkeitenFuer, neuigkeitenUngelesen } from "@/lib/abfragen"
import { neuigkeitenGelesen } from "@/lib/aktionen"
import { useBereit } from "@/lib/prototype-store"

export function NeuigkeitenScreen() {
  const { ich } = useAnsicht()
  // Wechselt die Testperson, beginnt die Seite neu (eigene „Neu“-Marken je Person)
  return <Liste key={ich} />
}

function Liste() {
  const { ich, wer, daten: d } = useAnsicht()
  const bereit = useBereit()
  const alle = neuigkeitenFuer(d, ich)
  const schreiben = wer === "plattform"

  // Einmal festhalten, was beim Öffnen neu war; danach die Hinweise bei der Glocke als gelesen markieren
  const [neuBeimOeffnen, setNeuBeimOeffnen] = useState<string[] | null>(null)
  if (bereit && neuBeimOeffnen === null) setNeuBeimOeffnen(neuigkeitenUngelesen(d, ich))
  useEffect(() => {
    if (neuBeimOeffnen?.length) neuigkeitenGelesen(ich)
  }, [neuBeimOeffnen, ich])

  // Über einen Hinweis gekommen: zur genannten Neuigkeit rollen (der Inhalt steht erst da, wenn der Browser so weit ist)
  useEffect(() => {
    if (!bereit) return
    const kennung = decodeURIComponent(window.location.hash.slice(1))
    if (!kennung) return
    const t = window.setTimeout(() => document.getElementById(kennung)?.scrollIntoView({ block: "start" }), 80)
    return () => window.clearTimeout(t)
  }, [bereit])

  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        title="Neuigkeiten"
        description="Neuerungen und wichtige Infos von der Schülervertretung. Neue siehst du auch bei der Glocke oben rechts."
        actions={
          schreiben ? (
            <Button asChild>
              <Link href="/plattform/neuigkeiten">
                <Send />
                Neuigkeit schreiben
              </Link>
            </Button>
          ) : null
        }
      />
      {!bereit ? (
        <div className="h-64" aria-hidden="true" />
      ) : alle.length === 0 ? (
        <Leer icon={Newspaper} titel="Noch keine Neuigkeiten" text="Sobald es etwas Neues gibt, steht es hier, und du bekommst einen Hinweis bei der Glocke." />
      ) : (
        <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-klein">
          {alle.map((n) => (
            <NeuigkeitKarte key={n.id} n={n} neu={neuBeimOeffnen?.includes(n.id)} mitEmpfaenger={schreiben} />
          ))}
        </div>
      )}
    </div>
  )
}
// ===== KI ENDE: Seite „Neuigkeiten“ (ganze Datei) =====
