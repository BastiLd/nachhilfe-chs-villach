import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { QrStudio } from "@/components/plattform/qr-studio"

export const metadata: Metadata = { title: "QR-Code & Teilen" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Plattform-Admin" title="QR-Code & Teilen" description="Link eingeben, Design wählen oder selbst gestalten, herunterladen. Dazu Texte für Instagram, TikTok, Gruppen und Lehrpersonen." />
      <QrStudio />
    </div>
  )
}
