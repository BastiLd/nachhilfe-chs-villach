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
        eyebrow="Verwaltung"
        title="Förderkurs erstellen"
        description="Einen Kurs für eine Lehrperson anlegen. Die gewählten Klassen finden ihn dann unter „Kursangebote“ und können sich anmelden."
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/foerderkurse">
              <ArrowLeft />
              Zu allen Kursen
            </Link>
          </Button>
        }
      />
      <KursFormular variante="admin" />
    </div>
  )
}
