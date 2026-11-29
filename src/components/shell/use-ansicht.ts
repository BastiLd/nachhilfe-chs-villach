"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { hatZertifikat, personVon, vollerName } from "@/lib/abfragen"
import { TESTPERSONEN, type Daten, type Person } from "@/lib/modell"
import { adminNav, bereichFuer, lehrerNav, modulSeiten, plattformNav, studentNav, type Ansicht, type Bereich } from "@/lib/nav"
import { merkeBereich, useDaten, useZuletztBereich } from "@/lib/prototype-store"

export type Persona = {
  id: string
  vorname: string
  nachname: string
  /** Voller Name mit Titel */
  name: string
  /** Anrede in der Begrüßung: Vorname, bei Lehrpersonen Titel und Nachname */
  anrede: string
  rolleLabel: string
  klasse?: string
  person: Person
}

// Aus welchem Bereich man auf eine gemeinsame Seite (Hilfe, Profil, Datenschutz …) gekommen ist, steht im
// gemeinsamen Speicher (merkeBereich): So bleibt es auch nach dem Neuladen von /profil die richtige Testperson.

const rollenText: Record<Ansicht, string> = {
  schueler: "Schülerin",
  tutor: "Schülerin & Tutorin",
  lehrperson: "Lehrperson",
  schuladmin: "Schuladmin",
  plattform: "Plattform-Admin",
}

function personaFuer(d: Daten, ansicht: Ansicht): Persona {
  const id = ansicht === "plattform" ? TESTPERSONEN.plattform : ansicht === "schuladmin" ? TESTPERSONEN.schuladmin : ansicht === "lehrperson" ? TESTPERSONEN.lehrperson : TESTPERSONEN.schueler
  const person = personVon(d, id)!
  return {
    id,
    vorname: person.vorname,
    nachname: person.nachname,
    name: vollerName(person),
    anrede: ansicht === "lehrperson" ? [person.titel, person.nachname].filter(Boolean).join(" ") : person.vorname,
    rolleLabel: rollenText[ansicht],
    klasse: ansicht === "schueler" || ansicht === "tutor" ? person.klasse : undefined,
    person,
  }
}

/**
 * Aktuelle Ansicht (aus Adresse und Umschalter) und die Testperson, als die man die App sieht.
 * Im Prototyp gibt es keine Anmeldung: Jede Rolle hat eine erfundene Testperson.
 */
export function useAnsicht() {
  const pathname = usePathname()
  const d = useDaten()
  const ausAdresse = bereichFuer(pathname)
  const gemerkt = useZuletztBereich()
  useEffect(() => {
    if (ausAdresse !== "gemeinsam") merkeBereich(ausAdresse)
  }, [ausAdresse])
  const bereich: Bereich = ausAdresse === "gemeinsam" ? gemerkt : ausAdresse

  const lena = personVon(d, TESTPERSONEN.schueler)
  const istTutor = !!lena?.rollen.includes("tutor") && !d.nurSchueler
  const ansicht: Ansicht = bereich === "student" ? (istTutor ? "tutor" : "schueler") : bereich
  const persona = personaFuer(d, ansicht)

  // Schaltet die Schule ein Modul aus, verschwinden auch seine Menüpunkte (die Seiten zeigen dann einen Hinweis)
  const moduleAn = d.einstellungen.module
  const aus = new Set<string>([
    ...(moduleAn.foerderkurse ? [] : modulSeiten.foerderkurse),
    ...(moduleAn.chat ? [] : modulSeiten.chat),
    ...(moduleAn.zertifikat ? [] : modulSeiten.zertifikat),
  ])
  const alleMenues = ansicht === "plattform" ? plattformNav : ansicht === "schuladmin" ? adminNav : ansicht === "lehrperson" ? lehrerNav : studentNav(istTutor, hatZertifikat(d, TESTPERSONEN.schueler))
  const nav = aus.size ? alleMenues.map((g) => ({ ...g, items: g.items.filter((i) => !aus.has(i.href)) })).filter((g) => g.items.length > 0) : alleMenues

  return { ansicht, bereich, persona, ich: persona.id, istTutor, nav, pathname, daten: d }
}
