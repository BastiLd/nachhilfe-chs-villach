"use client"

// Plattform → Übersicht: Was ist offen, und der schnelle Weg zu jeder Einstellung. Darunter die Schulen.
// Absichtlich ruhig: vier Zahlen, sechs Kacheln, fertig. Alles Weitere liegt auf den eigenen Seiten.

import Link from "next/link"
import { ArrowRight, BellRing, ClipboardCheck, FileSignature, GraduationCap, MessagesSquare, PanelLeft, QrCode, Send, Users, UsersRound, type LucideIcon } from "lucide-react"

import { StatTile } from "@/components/dashboard/stat-tile"
import { Erscheinen } from "@/components/erscheinen"
import { SchulenScreen } from "@/components/screens/plattform"
import { schulenAn } from "@/lib/funktionen"
import { useDaten } from "@/lib/prototype-store"
import { tutorenListe } from "@/lib/abfragen"
import { cn } from "@/lib/utils"

type Kachel = { href: string; icon: LucideIcon; titel: string; text: string; farbe: string }

export function PlattformUebersicht() {
  const d = useDaten()
  const p = d.plattform
  const offen = d.bewerbungen.filter((b) => b.status === "offen" || b.status === "rueckfrage").length
  const blatt = d.bewerbungen.filter((b) => b.status === "blatt").length
  const geaenderteTabs = Object.values(p.tabs).reduce((s, jeBereich) => s + Object.values(jeBereich).reduce((t, e) => t + Object.keys(e ?? {}).length, 0), 0)

  const kacheln: Kachel[] = [
    { href: "/plattform/freigaben", icon: ClipboardCheck, titel: "Freigaben", text: offen ? `${offen} warten auf eine Entscheidung` : "Gerade wartet nichts", farbe: "bg-lila text-marke-tief" },
    { href: "/plattform/personen", icon: UsersRound, titel: "Personen & Rollen", text: "Rollen geben und nehmen, pausieren", farbe: "bg-himmel text-[#1f5d99]" },
    { href: "/plattform/tabs", icon: PanelLeft, titel: "Menüs & Tabs", text: geaenderteTabs ? `${geaenderteTabs} Änderungen am Standard` : "Alles wie im Standard", farbe: "bg-minze text-gut-text" },
    { href: "/plattform/regeln", icon: BellRing, titel: "Regeln & Benachrichtigungen", text: `Tutor ab der ${p.tutorAbStufe}. Klasse · Beispieldaten ${p.beispieldaten ? "an" : "aus"}`, farbe: "bg-butter text-[#7a5a00]" },
    { href: "/plattform/neuigkeiten", icon: Send, titel: "Neuigkeiten senden", text: d.neuigkeiten.length ? `${d.neuigkeiten.length} gesendet. Neuerungen und Infos an alle, mit Bildern` : "Neuerungen und Infos an alle, mit Bildern", farbe: "bg-himmel text-[#1f5d99]" },
    { href: "/plattform/nachrichten", icon: MessagesSquare, titel: "Team-Chat", text: p.teamChat.an ? `„${p.teamChat.name}“ ist an` : "Aus (ihr schreibt über Teams)", farbe: "bg-rosa text-[#a3304f]" },
    { href: "/plattform/qr", icon: QrCode, titel: "QR-Code & Teilen", text: "QR-Code gestalten, Texte für Insta, TikTok und Gruppen", farbe: "bg-pfirsich text-cta-tief" },
  ]

  return (
    <div className="grid grid-cols-1 gap-gross">
      <section aria-label="Kennzahlen" className="grid grid-cols-2 gap-klein xl:grid-cols-4">
        <StatTile label="Warten auf Freigabe" value={offen} icon={ClipboardCheck} farbe="lila" emphasis={offen > 0} hint="unterschrieben gesendet" />
        <StatTile nr={1} label="Blatt erstellt" value={blatt} icon={FileSignature} farbe="butter" hint="Unterschrift fehlt noch" />
        <StatTile nr={2} label="Tutorinnen und Tutoren" value={tutorenListe(d).length} icon={GraduationCap} farbe="minze" hint="in der Übersicht sichtbar" />
        <StatTile nr={3} label="Personen" value={d.personen.filter((x) => x.status !== "deaktiviert").length} icon={Users} farbe="himmel" hint="an der CHS Villach" />
      </section>

      {/* Spalten nach der Breite des Inhalts (@container): Am Tablet steht die Seitenleiste daneben, zwei Spalten wären dort zu schmal */}
      <section aria-labelledby="einstellen" className="@container grid grid-cols-1 gap-4">
        <h2 id="einstellen" className="font-heading text-h2">
          Verwalten und einstellen
        </h2>
        <ul className="grid grid-cols-1 gap-klein @xl:grid-cols-2 @4xl:grid-cols-3">
          {kacheln.map((k, i) => (
            <Erscheinen as="li" key={k.href} nr={i}>
              <Link
                href={k.href}
                className="group flex h-full items-start gap-3.5 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 outline-none transition-[transform,box-shadow] hover:ring-marke/40 focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:hover:-translate-y-0.5"
              >
                <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-[12px] dark:bg-vertieft dark:text-foreground", k.farbe)}>
                  <k.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                  <span className="font-heading text-h3">{k.titel}</span>
                  <span className="text-small text-muted-foreground">{k.text}</span>
                </span>
                <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </Erscheinen>
          ))}
        </ul>
      </section>

      {/* Weitere Schulen, Lizenzen und Geld sind zum Start versteckt (Plattform → Menüs & Tabs blendet sie ein) */}
      {schulenAn(d) ? (
        <section aria-labelledby="schulen" className="grid grid-cols-1 gap-4">
          <h2 id="schulen" className="font-heading text-h2">
            Schulen
          </h2>
          <SchulenScreen />
        </section>
      ) : null}
    </div>
  )
}
