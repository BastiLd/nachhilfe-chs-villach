import type { Metadata } from "next"

import { NeuigkeitenSenden } from "@/components/plattform/neuigkeiten"

export const metadata: Metadata = { title: "Neuigkeiten senden" }

export default function Page() {
  return <NeuigkeitenSenden />
}
