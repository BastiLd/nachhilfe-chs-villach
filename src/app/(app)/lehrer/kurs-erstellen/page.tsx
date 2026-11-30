import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { PageHeader } from "@/components/dashboard/page-header"
import { KursFormular } from "@/components/screens/kurs-formular"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Förderkurs erstellen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Lehrperson"
        title="Förderkurs erstellen"
        description="Titel, Ort und Termine eintragen. Die gewählten Klassen finden den Kurs dann unter „Kursangebote“ und können sich anmelden."
        actions={
          <Button asChild variant="outline">
            <Link href="/lehrer/kurse">
              <ArrowLeft />
              Zu meinen Kursen
            </Link>
          </Button>
        }
      />
      <KursFormular variante="lehrperson" />
    </div>
  )
}
