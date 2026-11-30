import type { Metadata } from "next"

import { StatistikScreen } from "@/components/plattform/statistik"

export const metadata: Metadata = { title: "Statistik" }

export default function Page() {
  return <StatistikScreen />
}
