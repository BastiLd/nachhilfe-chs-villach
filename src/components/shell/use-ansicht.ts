"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

import { personVon, vollerName } from "@/lib/abfragen"
import { SCHULE_ID, TESTPERSONEN, type Daten, type Person } from "@/lib/modell"
import { alleTabs, bereichFuer, menueFuer, modulSeiten, tabAn, tabBereichVon, type Ansicht, type Bereich } from "@/lib/nav"
import { merkeBereichVonAdresse, useBereit, useDaten, useZuletztBereich } from "@/lib/prototype-store"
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
  // SV-Mitglieder und der Plattform-Admin sind selbst Schülerinnen und Schüler: Öffnen sie eine Schüler-Seite
  // (Startseite, Tutoren, Tutor werden), bleiben sie dieselbe Person und nutzen die App ganz normal.
  // Lehrpersonen und Schuladmins sind Erwachsene der Schule; dort führt eine Schüler-Seite zur Test-Schülerin.
  const auchSchueler = gemerkt === "sv" || gemerkt === "plattform"
  // Erst wenn der Browser den gespeicherten Stand eingelesen hat: Vorher ist „gemerkt“ noch der Standard,
  // und eine Schüler-Seite würde die gemerkte Rolle (SV, Plattform) überschreiben.
  // Nur wenn sich die Adresse ändert: Wählt man oben „Schüler“, gilt das sofort, auch solange die alte Seite noch zu sehen ist.
  const bereit = useBereit()
  useEffect(() => {
    if (!bereit || ausAdresse === "gemeinsam") return
    merkeBereichVonAdresse(ausAdresse)
  }, [bereit, ausAdresse])
  /** Wer man ist (Rolle der Testperson) */
  const wer: Bereich = ausAdresse === "gemeinsam" || (ausAdresse === "student" && auchSchueler) ? gemerkt : ausAdresse
  /** Welche Art Seite offen ist: Auf Schüler-Seiten gilt die Schüler-Oberfläche (untere Leiste, Führung …) */
  const bereich: Bereich = ausAdresse === "gemeinsam" ? gemerkt : ausAdresse

  const ichId = wer === "student" ? TESTPERSONEN.schueler : testperson[wer]
  const ichPerson = personVon(d, ichId)
  const istTutor = !!ichPerson?.rollen.includes("tutor") && !(wer === "student" && d.nurSchueler)
  const ansicht: Ansicht = wer === "student" ? (istTutor ? "tutor" : "schueler") : wer
  const persona = personaFuer(d, ansicht)
  const tabBereich = tabBereichVon[ansicht]
  const mitSchuelerMenue = wer === "sv" || wer === "plattform"

  // Schaltet die Schule ein Modul aus, verschwinden auch seine Menüpunkte (die Seiten zeigen dann einen Hinweis)
  const moduleAn = d.einstellungen.module
  const aus = new Set<string>([
    ...(moduleAn.foerderkurse ? [] : modulSeiten.foerderkurse),
    ...(moduleAn.chat ? [] : modulSeiten.chat),
    ...(moduleAn.zertifikat ? [] : modulSeiten.zertifikat),
  ])
  const lage = { tutor: istTutor, teamChat: istTeamMitglied(d, persona.id), freigabe: darfFreigeben(d, persona.id), datenanfragen: d.plattform.verwaltung.datenanfragenSv, regelnSeite: d.plattform.regelnSeite.an, aus }
  const eigenes = menueFuer(d.plattform, SCHULE_ID, tabBereich, lage)
  let nav = eigenes
  if (mitSchuelerMenue) {
    // Zuerst das normale Schüler-Menü (ohne „Allgemein“, das steht schon im eigenen Menü), dann die eigene Aufgabe
    const schueler = menueFuer(d.plattform, SCHULE_ID, "schueler", lage).filter((g) => g.label !== "Allgemein")
    const titel = wer === "sv" ? "Schülervertretung" : "Plattform"
    // Gleich benannte Gruppen hintereinander werden eine („Schülervertretung“: Freigaben und Tutoren verwalten)
    nav = [...schueler, ...eigenes.map((g, i) => (i === 0 && !g.label ? { ...g, label: titel } : g))].reduce<typeof eigenes>((liste, g) => {
      const letzte = liste.at(-1)
      if (letzte && letzte.label === g.label) liste[liste.length - 1] = { ...letzte, items: [...letzte.items, ...g.items] }
      else liste.push(g)
      return liste
    }, [])
  }
  const istSchuelerTab = (href: string) => alleTabs.schueler.some((t) => t.href === href)
  const tab = (href: string) => {
    if (aus.has(href)) return false
    if (mitSchuelerMenue && istSchuelerTab(href) && tabAn(d.plattform, SCHULE_ID, "schueler", href)) return true
    return tabAn(d.plattform, SCHULE_ID, tabBereich, href)
  }

  return { ansicht, bereich, wer, tabBereich, persona, ich: persona.id, istTutor, nav, tab, pathname, daten: d }
}
