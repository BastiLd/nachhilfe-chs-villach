"use client"

import { useEffect } from "react"

import { knopfPhysik } from "@/components/bewegung/knopf-physik"
import { neigung } from "@/components/bewegung/neigung"
import { Tipps } from "@/components/bewegung/tipps"

/** Bewegungen, die überall gelten: Knöpfe mit Physik, Kacheln, die sich zur Maus neigen, und die Hinweisblase. Einmal im Root-Layout. */
export function Bewegung() {
  useEffect(() => {
    const ohneKnoepfe = knopfPhysik()
    const ohneNeigung = neigung()
    return () => {
      ohneKnoepfe()
      ohneNeigung()
    }
  }, [])
  return <Tipps />
}
