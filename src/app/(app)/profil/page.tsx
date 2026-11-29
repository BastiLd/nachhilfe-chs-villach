import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { ProfilScreen } from "@/components/screens/profil"

export const metadata: Metadata = { title: "Profil & Privatsphäre" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader title="Profil & Privatsphäre" description="Was andere von dir sehen, was über dich gespeichert ist, und wie du es mitnimmst oder löschen lässt." />
      <ProfilScreen />
    </div>
  )
}
