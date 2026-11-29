import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { CookiesText } from "@/components/screens/datenschutz"

export const metadata: Metadata = { title: "Cookies und Speicher" }

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader eyebrow="Rechtliches" title="Cookies und Speicher" description="Die App setzt keine Cookies. Hier steht, was dein Browser stattdessen speichert, und wie du es löschst." />
      <CookiesText />
    </div>
  )
}
