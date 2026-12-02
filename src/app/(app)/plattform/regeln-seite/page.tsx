import type { Metadata } from "next"

import { SeitenEditor } from "@/components/plattform/seiten-editor"

export const metadata: Metadata = { title: "Regeln-Seite" }

export default function Page() {
  return <SeitenEditor />
}
