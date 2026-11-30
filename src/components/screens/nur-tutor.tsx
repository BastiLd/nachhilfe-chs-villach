"use client"

import Link from "next/link"
import { GraduationCap } from "lucide-react"

import { Leer } from "@/components/bausteine"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { Button } from "@/components/ui/button"
import { hatZertifikat } from "@/lib/abfragen"

/**
 * Wache für die Tutor-Seiten (Meine Schüler, Meine Sessions, Zertifikat): Wer keine Nachhilfe gibt,
 * sieht statt leerer Listen eine freundliche Erklärung und den Weg zur Bewerbung.
 */
export function NurTutor({ children, auchMitStunden = false }: { children: React.ReactNode; auchMitStunden?: boolean }) {
  const { istTutor, ich, daten } = useAnsicht()
  // Das Zertifikat bleibt, wer früher Nachhilfe gegeben hat, auch ohne Tutor-Rolle (die Stunden gehen nicht verloren)
  if (istTutor || (auchMitStunden && hatZertifikat(daten, ich))) return <>{children}</>
  return (
    <Leer
      icon={GraduationCap}
      titel="Dieser Bereich ist für Tutorinnen und Tutoren"
      text="Hier stehen Anfragen, deine Schülerinnen und Schüler und dein Zertifikat, sobald du selbst Nachhilfe gibst. Lust darauf? Die Bewerbung dauert zwei Minuten."
    >
      <Button asChild>
        <Link href="/tutor-werden">
          <GraduationCap />
          Tutor werden
        </Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/">Zur Startseite</Link>
      </Button>
    </Leer>
  )
}
