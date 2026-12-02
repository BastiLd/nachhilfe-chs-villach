"use client"

import { useSearchParams } from "next/navigation"

import { WillkommenScreen } from "@/components/screens/willkommen"

/** ?schritt=1 … 5 springt direkt zu einem Schritt (für Vorführungen und Fotos); alles andere beginnt vorne */
export function WillkommenMitSchritt() {
  const roh = useSearchParams().get("schritt")
  const start = roh && /^[1-5]$/.test(roh) ? Number(roh) - 1 : 0
  return <WillkommenScreen key={start} start={start} />
}
