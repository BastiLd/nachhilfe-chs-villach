import type { Metadata } from "next"

import { RegelnScreen } from "@/components/screens/regeln"

export const metadata: Metadata = { title: "So läuft’s" }

export default function Page() {
  return <RegelnScreen />
}
