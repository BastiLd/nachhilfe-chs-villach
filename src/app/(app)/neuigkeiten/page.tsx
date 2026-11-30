import type { Metadata } from "next"

import { NeuigkeitenScreen } from "@/components/screens/neuigkeiten"

export const metadata: Metadata = { title: "Neuigkeiten" }

export default function Page() {
  return <NeuigkeitenScreen />
}
