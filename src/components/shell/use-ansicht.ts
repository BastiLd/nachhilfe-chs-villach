"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { personVon, vollerName } from "@/lib/abfragen"
import { SCHULE_ID, TESTPERSONEN, type Daten, type Person } from "@/lib/modell"
import { bereichFuer, menueFuer, modulSeiten, tabAn, tabBereichVon, type Ansicht, type Bereich } from "@/lib/nav"
import { merkeBereich, useDaten, useZuletztBereich } from "@/lib/prototype-store"
import { darfFreigeben, istTeamMitglied } from "@/lib/tutor-anmeldung"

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
  sv: "SV-Mitglied",
  lehrperson: "Lehrperson",
  schuladmin: "Schuladmin",
  plattform: "Plattform-Admin",
}

const testperson: Record<Ansicht, string> = {
  schueler: TESTPERSONEN.schueler,
  tutor: TESTPERSONEN.schueler,
  sv: TESTPERSONEN.sv,
  lehrperson: TESTPERSONEN.lehrperson,
  schuladmin: TESTPERSONEN.schuladmin,
  plattform: TESTPERSONEN.plattform,
}

function personaFuer(d: Daten, ansicht: Ansicht): Persona {
  const id = testperson[ansicht]
  const person = personVon(d, id)!
  return {
    id,
    vorname: person.vorname,
    nachname: person.nachname,
    name: vollerName(person),
    anrede: ansicht === "lehrperson" ? [person.titel, person.nachname].filter(Boolean).join(" ") : person.vorname,
    rolleLabel: rollenText[ansicht],
    klasse: ansicht === "schueler" || ansicht === "tutor" || ansicht === "sv" ? person.klasse : undefined,
    person,
  }
}

/**
 * Aktuelle Ansicht (aus Adresse und Umschalter) und die Testperson, als die man die App sieht.
 * Im Prototyp gibt es keine Anmeldung: Jede Rolle hat eine Testperson.
 *
 * Das Menü kommt aus der Liste aller möglichen Tabs (lib/nav.ts) und dem, was der Plattform-Admin für diese Schule
 * und diesen Bereich eingestellt hat (Plattform → Menüs & Tabs). `tab("/buchungen")` sagt Screens, ob eine Funktion
 * gerade eingeschaltet ist: Dann zeigen sie den passenden Knopf, sonst den Weg über Teams.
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
  const tabBereich = tabBereichVon[ansicht]

  // Schaltet die Schule ein Modul aus, verschwinden auch seine Menüpunkte (die Seiten zeigen dann einen Hinweis)
  const moduleAn = d.einstellungen.module
  const aus = new Set<string>([
    ...(moduleAn.foerderkurse ? [] : modulSeiten.foerderkurse),
    ...(moduleAn.chat ? [] : modulSeiten.chat),
    ...(moduleAn.zertifikat ? [] : modulSeiten.zertifikat),
  ])
  const nav = menueFuer(d.plattform, SCHULE_ID, tabBereich, { tutor: istTutor, teamChat: istTeamMitglied(d, persona.id), freigabe: darfFreigeben(d, persona.id), aus })
  const tab = (href: string) => tabAn(d.plattform, SCHULE_ID, tabBereich, href) && !aus.has(href)

  return { ansicht, bereich, tabBereich, persona, ich: persona.id, istTutor, nav, tab, pathname, daten: d }
}
