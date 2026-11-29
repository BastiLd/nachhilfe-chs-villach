import type { Metadata } from "next"
import Link from "next/link"
import { CalendarPlus } from "lucide-react"

import { PageHeader } from "@/components/dashboard/page-header"
import { BuchungenScreen } from "@/components/screens/buchungen"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Meine Buchungen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        title="Meine Buchungen"
        description="Deine Anfragen und Termine bei Tutorinnen und Tutoren."
        actions={
          // Erst ab lg: Am Tablet ist neben dem Menü kein Platz für Titel und Knopf, am Handy gibt es den runden Knopf unten
          <Button asChild variant="cta" className="hidden lg:inline-flex">
            <Link href="/tutoren">
              <CalendarPlus />
              Session buchen
            </Link>
          </Button>
        }
      />
      <BuchungenScreen />
    </div>
  )
}
