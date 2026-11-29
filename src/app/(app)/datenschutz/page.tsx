import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { DatenschutzText } from "@/components/screens/datenschutz"

export const metadata: Metadata = { title: "Datenschutz" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Rechtliches" title="Datenschutz" description="Was mit deinen Daten passiert, wer sie sieht und was du tun kannst. In einfachen Worten." />
      <DatenschutzText />
    </div>
  )
}
