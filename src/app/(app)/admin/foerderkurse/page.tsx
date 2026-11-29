import type { Metadata } from "next"
import Link from "next/link"
import { CirclePlus } from "lucide-react"

import { PageHeader } from "@/components/dashboard/page-header"
import { LehrerKurseScreen } from "@/components/screens/lehrer-kurse"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Förderkurse" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Verwaltung"
        title="Förderkurse"
        description="Alle Förderkurse der Schule: Termine, Anmeldungen und Wartelisten."
        actions={
          <Button asChild size="lg">
            <Link href="/admin/foerderkurs-erstellen">
              <CirclePlus />
              Förderkurs erstellen
            </Link>
          </Button>
        }
      />
      <LehrerKurseScreen variante="admin" />
    </div>
  )
}
