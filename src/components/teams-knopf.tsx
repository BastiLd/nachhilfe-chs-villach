"use client"

// „In Teams schreiben“: öffnet Microsoft Teams und beginnt gleich den Chat mit der richtigen Person
// (am Handy die Teams-App, am Computer die App oder Teams im Browser).
//
// Nachrichten und Termine laufen an der CHS privat über Teams, nicht über diese App. Die Adresse kommt in der echten
// App aus der Anmeldung mit dem Schulkonto. Im Prototyp haben die erfundenen Personen erfundene Adressen: Dort
// öffnet sich Teams nicht, stattdessen erklärt ein Hinweis, was bei einer echten Person passiert.

import { MessagesSquare } from "lucide-react"
import { toast } from "sonner"
import type { VariantProps } from "class-variance-authority"

import { Button, type buttonVariants } from "@/components/ui/button"
import { istBeispielAdresse, teamsChatLink } from "@/lib/tutor-anmeldung"

type Props = {
  email: string | undefined
  /** Name der Person (für Screenreader und den Hinweis) */
  name: string
  /** Vorgeschlagener Anfang der Nachricht */
  text?: string
  /** Beschriftung, Standard „In Teams schreiben“ */
  label?: string
  /** Eigene Klasse für die Beschriftung, z. B. um am Handy nur das Symbol zu zeigen */
  labelKlasse?: string
  className?: string
} & Pick<VariantProps<typeof buttonVariants>, "variant" | "size">

export function TeamsKnopf({ email, name, text, label = "In Teams schreiben", labelKlasse, variant = "default", size = "default", className }: Props) {
  const beispiel = istBeispielAdresse(email)
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <a
        href={teamsChatLink(email, text)}
        target="_blank"
        data-statistik="teams"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (!beispiel && email) return
          e.preventDefault()
          toast(beispiel ? `${name} ist eine erfundene Beispielperson` : "Für diese Person ist keine Schul-Adresse hinterlegt", {
            description: beispiel ? "Bei einer echten Person öffnet sich hier Teams, und der Chat mit ihr ist schon ausgewählt." : "Such die Person bitte direkt in Teams.",
          })
        }}
      >
        <MessagesSquare />
        <span className={labelKlasse}>{label}</span>
        <span className="sr-only">: {name} (öffnet Microsoft Teams)</span>
      </a>
    </Button>
  )
}
