import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { InstallAnleitung } from "@/components/installieren/anleitung"

export const metadata: Metadata = { title: "Als App installieren" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Als App installieren" description="Leg dir die Seite auf den Startbildschirm, ganz ohne App Store. Freiwillig: Im Browser geht alles genauso." />
      <InstallAnleitung />
    </div>
  )
}
