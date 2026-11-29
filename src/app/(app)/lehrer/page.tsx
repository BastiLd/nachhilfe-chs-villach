import type { Metadata } from "next"
import Link from "next/link"
import { CirclePlus } from "lucide-react"

import { PageHeader } from "@/components/dashboard/page-header"
import { LehrerKurseScreen } from "@/components/screens/lehrer-kurse"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Meine Förderkurse" }

export default function LehrerStartPage() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Lehrperson"
        title="Meine Förderkurse"
        description="Termine, Anmeldungen und Wartelisten deiner Kurse auf einen Blick."
        actions={
          <Button asChild size="lg">
            <Link href="/lehrer/kurs-erstellen">
              <CirclePlus />
              Förderkurs erstellen
            </Link>
          </Button>
        }
      />
      <LehrerKurseScreen />
    </div>
  )
}
