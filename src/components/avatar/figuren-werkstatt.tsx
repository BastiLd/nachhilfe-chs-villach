"use client"

// Prüfseite für die Figuren: jede Auswahl einmal, in allen Ausschnitten und auch ganz klein.
// So sieht man auf einen Blick, ob etwas nicht zusammenpasst (Haaransatz, Hut auf Frisur, Schuh am Bein).
// Oben: Bewegung (Hereinlaufen zum Wiederholen, Hand heben und Gang als Filmstreifen, Gang und Winken live).

import { useState } from "react"
import { RotateCcw } from "lucide-react"

import { AvatarFigure, type AvatarCrop, type AvatarTeil } from "@/components/avatar/avatar-figure"
import { HereinLaufen } from "@/components/avatar/herein-laufen"
import { Button } from "@/components/ui/button"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import {
  augenfarben,
  avatarFor,
  brillen,
  details,
  frisuren,
  gesichter,
  haarfarben,
  hautfarben,
  hintergruende,
  hosen,
  koerperbauten,
  kopfbedeckungen,
  kopfformen,
  labels,
  oberteile,
  outfits,
  schuhe,
  standardAvatar,
  type AvatarConfig,
  type Hintergrund,
} from "@/lib/avatar"
import { tutoren } from "@/lib/data"

/** Feste Farben (hell), damit die Prüfbilder unabhängig von Hell/Dunkel gleich aussehen */
const hintergrundHex: Record<Hintergrund, string> = {
  minze: "#C7EEDD",
  pfirsich: "#FFDCC8",
  lila: "#DFD8FF",
  himmel: "#CFE6FF",
  butter: "#FFF0B8",
  rosa: "#FFD3DE",
}

type Kachel = {
  label: string
  config: AvatarConfig
  crop?: AvatarCrop
  winken?: boolean
  silhouette?: AvatarTeil
  /** Kantenlänge in px (für die Mini-Prüfung) */
  px?: number
  /** Bewegt: geht auf der Stelle bzw. blinzelt, atmet und winkt */
  gehen?: boolean
  lebendig?: boolean
  /** Eine Haltung aus dem Gang still gezeichnet */
  gehBild?: { takt: number; kraft?: number; richtung?: number }
  /** Mit `winken`: ein Zeitpunkt beim Heben der Hand (0 = hängt, 1 = winkt) */
  hebBild?: number
}

const basis: AvatarConfig = { ...standardAvatar, frisur: "kurz", haarfarbe: 1, oberteil: "shirt", hintergrund: "himmel" }
const mit = (teil: Partial<AvatarConfig>): AvatarConfig => ({ ...basis, ...teil })

const personenIds = ["lena-moser", "bastian-klaus", "andrea-kofler", "petra-url", "paul-hafner", "selina-wutte", ...tutoren.map((t) => t.id)]

/** Figuren für die Gang-Prüfung: verschiedene Hosen, Schuhe, Ärmel und Körperbau */
const gehFiguren: { name: string; config: AvatarConfig }[] = [
  { name: "Jeans · Sneaker", config: avatarFor("lena-moser") },
  { name: "Rock · Zopf", config: mit({ hose: "rock", oberteil: "streifen", frisur: "zopf", haut: 4, koerper: "schmal", hintergrund: "rosa" }) },
  { name: "Shorts · breit", config: mit({ hose: "shorts", oberteil: "shirt", haut: 2, koerper: "breit", frisur: "lang", hintergrund: "minze" }) },
  { name: "Stiefel · Pulli", config: mit({ hose: "jeans", schuhe: "stiefel", oberteil: "pulli", haut: 5, frisur: "afro", hintergrund: "butter" }) },
]

const bewegung: { id: string; titel: string; crop: AvatarCrop; kacheln: Kachel[] }[] = [
  {
    id: "gang-bilder",
    titel: "Gang: ein Doppelschritt in 8 Bildern",
    crop: "figur",
    kacheln: gehFiguren.slice(0, 2).flatMap(({ name, config }) =>
      Array.from({ length: 8 }, (_, i) => ({ label: `${name} · ${i}/8`, config, gehBild: { takt: i / 8 } }))
    ),
  },
  {
    id: "heben-bilder",
    titel: "Hand heben nach dem Hereinlaufen (hängt, dann 8 Bilder bis zum Winken)",
    crop: "ganz",
    kacheln: gehFiguren.slice(0, 2).flatMap(({ name, config }) => [
      { label: `${name} · hängt`, config },
      ...Array.from({ length: 8 }, (_, i) => ({ label: `${name} · ${(i + 1) / 8}`, config, winken: true, hebBild: (i + 1) / 8 })),
    ]),
  },
  {
    id: "gang-live",
    titel: "Gang live (auf der Stelle)",
    crop: "figur",
    kacheln: gehFiguren.map(({ name, config }) => ({ label: name, config, gehen: true })),
  },
  {
    id: "winken-live",
    titel: "Winken live (kurzer und langer Ärmel)",
    crop: "ganz",
    kacheln: [
      { label: "T-Shirt", config: mit({ oberteil: "shirt", haut: 3 }), winken: true, lebendig: true },
      { label: "Pulli", config: mit({ oberteil: "pulli", oberteilfarbe: 2, haut: 0 }), winken: true, lebendig: true },
      { label: "Hemd", config: mit({ oberteil: "hemd", oberteilfarbe: 6, haut: 5 }), winken: true, lebendig: true },
    ],
  },
]

const saetze: { id: string; titel: string; crop: AvatarCrop; kacheln: Kachel[] }[] = [
  {
    id: "personen-figur",
    titel: "Personen (ganze Figur)",
    crop: "figur",
    kacheln: personenIds.map((id) => ({ label: id, config: avatarFor(id) })),
  },
  {
    id: "personen-ganz",
    titel: "Personen (Karte, winkend)",
    crop: "ganz",
    kacheln: personenIds.map((id) => ({ label: id, config: avatarFor(id), winken: true })),
  },
  {
    id: "personen-buste",
    titel: "Personen (Profilbild)",
    crop: "buste",
    kacheln: personenIds.map((id) => ({ label: id, config: avatarFor(id) })),
  },
  {
    id: "frisuren",
    titel: "Frisuren × Kopfformen",
    crop: "kopf",
    kacheln: frisuren.flatMap((frisur, i) =>
      kopfformen.map((kopf, j) => ({
        label: `${labels.frisur[frisur]} · ${labels.kopf[kopf]}`,
        config: mit({ frisur, kopf, haarfarbe: (i + j) % haarfarben.length, haut: (i * 2 + j) % 6, hintergrund: hintergruende[(i + j) % 6] }),
      }))
    ),
  },
  {
    id: "haarfarben",
    titel: "Haarfarben",
    crop: "kopf",
    kacheln: haarfarben.flatMap((_, i) =>
      (["lang", "locken"] as const).map((frisur) => ({ label: `Farbe ${i + 1} · ${labels.frisur[frisur]}`, config: mit({ frisur, haarfarbe: i, haut: i % 6 }) }))
    ),
  },
  {
    id: "gesichter",
    titel: "Gesichter × Hauttöne",
    crop: "kopf",
    kacheln: gesichter.flatMap((gesicht, i) =>
      hautfarben.map((_, haut) => ({
        label: `${labels.gesicht[gesicht]} · Haut ${haut + 1}`,
        config: mit({ gesicht, haut, frisur: frisuren[(i + haut) % frisuren.length], haarfarbe: haut % haarfarben.length }),
      }))
    ),
  },
  {
    id: "augen",
    titel: "Augenfarben × Gesichter",
    crop: "kopf",
    kacheln: augenfarben.flatMap((_, augen) =>
      gesichter.map((gesicht, j) => ({
        label: `Augen ${augen + 1} · ${labels.gesicht[gesicht]}`,
        config: mit({ augen, gesicht, haut: (augen + j) % 6, frisur: frisuren[(augen * 2 + j) % frisuren.length], haarfarbe: (augen + j) % haarfarben.length, hintergrund: hintergruende[augen % 6] }),
      }))
    ),
  },
  {
    id: "brillen",
    titel: "Brillen und Details",
    crop: "kopf",
    kacheln: [
      ...brillen.flatMap((brille) => kopfformen.map((kopf) => ({ label: `Brille ${labels.brille[brille]} · ${labels.kopf[kopf]}`, config: mit({ brille, kopf, frisur: "scheitel" }) }))),
      ...details.map((detail) => ({ label: labels.detail[detail], config: mit({ detail, frisur: "dutt", haut: 0 }) })),
    ],
  },
  {
    id: "huete",
    titel: "Kopfbedeckungen × Frisuren",
    crop: "kopf",
    kacheln: kopfbedeckungen.flatMap((hut, i) =>
      frisuren.map((frisur, j) => ({
        label: `${labels.hut[hut]} · ${labels.frisur[frisur]}`,
        config: mit({ hut, frisur, hutfarbe: (i + j) % 8, kopf: kopfformen[j % 4], haarfarbe: j % haarfarben.length }),
      }))
    ),
  },
  {
    id: "oberteile",
    titel: "Oberteile × Körperbau",
    crop: "figur",
    kacheln: oberteile.flatMap((oberteil, i) =>
      koerperbauten.map((koerper) => ({
        label: `${labels.oberteil[oberteil]} · ${labels.koerper[koerper]}`,
        config: mit({ oberteil, koerper, oberteilfarbe: i % 8, hosenfarbe: (i + 1) % 8 }),
        winken: i % 2 === 0,
      }))
    ),
  },
  {
    id: "hosen",
    titel: "Hosen × Schuhe",
    crop: "figur",
    kacheln: hosen.flatMap((hose, i) =>
      schuhe.map((schuh, j) => ({
        label: `${labels.hose[hose]} · ${labels.schuhe[schuh]}`,
        config: mit({ hose, schuhe: schuh, hosenfarbe: (i * 2 + j) % 8, schuhfarbe: (i + j) % 6, oberteilfarbe: (i + 3) % 8 }),
      }))
    ),
  },
  {
    id: "outfits",
    titel: "Outfits",
    crop: "figur",
    kacheln: outfits.map((o, i) => ({ label: o.name, config: { ...avatarFor(personenIds[i % personenIds.length]), ...o.teile } })),
  },
  {
    id: "vorschau",
    titel: "Laden-Vorschau (nur ein Teil farbig)",
    crop: "figur",
    kacheln: (["haut", "gesicht", "haar", "brille", "hut", "oberteil", "hose", "schuhe"] as const).map((silhouette) => ({
      label: silhouette,
      config: mit({ brille: "rund", hut: "cap", frisur: "lang" }),
      silhouette,
    })),
  },
  {
    id: "klein",
    titel: "Ganz klein (24, 32, 40 px)",
    crop: "buste",
    kacheln: personenIds.slice(0, 10).flatMap((id) => [24, 32, 40].map((px) => ({ label: `${id} ${px}`, config: avatarFor(id), px }))),
  },
]

function Satz({ satz }: { satz: { id: string; titel: string; crop: AvatarCrop; kacheln: Kachel[] } }) {
  return (
    <section className="grid grid-cols-1 gap-3">
      <h2 className="font-heading text-h2">{satz.titel}</h2>
      <ul className="flex flex-wrap gap-3">
        {satz.kacheln.map((k, i) => {
          const crop = k.crop ?? satz.crop
          const bg = hintergrundHex[k.config.hintergrund]
          const breit = k.px ?? (crop === "figur" ? 136 : 132)
          const hoch = k.px ?? (crop === "figur" ? 168 : 132)
          return (
            <li key={`${satz.id}-${i}`} className="grid grid-cols-1 justify-items-center gap-1">
              <div
                data-kachel={[satz.id, k.label, bg, breit, hoch].join("|")}
                className="overflow-hidden rounded-[14px] [content-visibility:auto]"
                style={{ background: bg, width: breit, height: hoch }}
              >
                <AvatarFigure
                  config={k.config}
                  crop={crop}
                  winken={k.winken}
                  gehen={k.gehen}
                  lebendig={k.lebendig}
                  gehBild={k.gehBild}
                  hebBild={k.hebBild}
                  silhouette={k.silhouette}
                  className="size-full"
                />
              </div>
              {/* Namen ganz zeigen (umbrechen statt abschneiden): Bei einem Fehler muss man die Kombination genau benennen können */}
              {k.px ? null : <span className="max-w-[136px] text-center text-xs text-muted-foreground [overflow-wrap:anywhere]">{k.label}</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Hereinlaufen wie in der Begrüßung und im Look-Editor, beliebig oft wiederholbar */
function HereinlaufenProbe() {
  const reduce = useWenigerBewegung()
  const [runde, setRunde] = useState(0)
  const [figur, setFigur] = useState(0)
  return (
    <section className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-heading text-h2">Hereinlaufen</h2>
        <Button variant="outline" size="sm" onClick={() => setRunde((n) => n + 1)}>
          <RotateCcw aria-hidden="true" />
          Nochmal
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFigur((n) => (n + 1) % gehFiguren.length)
            setRunde((n) => n + 1)
          }}
        >
          Andere Figur
        </Button>
        <span className="text-small text-muted-foreground">{gehFiguren[figur].name}</span>
      </div>
      <div className="relative h-72 w-full max-w-xl overflow-hidden rounded-band bg-vertieft ring-1 ring-linie/70">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-white/35 to-transparent dark:from-white/10" />
        <HereinLaufen
          key={runde}
          config={gehFiguren[figur].config}
          reduce={reduce}
          von="-75%"
          dauer={1.5}
          data-tipp="Figur läuft herein"
          className="absolute inset-x-0 top-[4%] bottom-[3%] flex justify-center"
        />
      </div>
    </section>
  )
}

export function FigurenWerkstatt() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <div>
        <p className="text-label text-marke uppercase">Werkstatt</p>
        <h1 className="font-heading text-h1">Figuren prüfen</h1>
        <p className="text-muted-foreground">Jede Auswahl einmal, in allen Ausschnitten. Diese Seite ist nicht im Menü verlinkt.</p>
      </div>
      <HereinlaufenProbe />
      {bewegung.map((satz) => (
        <Satz key={satz.id} satz={satz} />
      ))}
      {saetze.map((satz) => (
        <Satz key={satz.id} satz={satz} />
      ))}
    </div>
  )
}
