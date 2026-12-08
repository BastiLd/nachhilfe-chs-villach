import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/dashboard/page-header"

export const metadata: Metadata = { title: "Verwendete Programme" }

// Freie Programme und Schriften, die in der App stecken. Die Lizenzen MIT und ISC verlangen, dass Urheber-Vermerk
// und Lizenztext mitgegeben werden; Apache 2.0 und die Open Font License verlangen einen Hinweis auf die Lizenz.
// Kommt ein Paket in package.json dazu (oder fällt eines weg), gehört es auch hier eingetragen.

type Eintrag = { name: string; wozu: string; von: string; lizenz: "MIT" | "ISC" | "Apache 2.0" | "OFL 1.1"; link: string }

const programme: Eintrag[] = [
  { name: "Next.js", wozu: "Grundgerüst der App", von: "Vercel, Inc.", lizenz: "MIT", link: "https://nextjs.org" },
  { name: "React und React DOM", wozu: "Oberfläche", von: "Meta Platforms, Inc. and affiliates", lizenz: "MIT", link: "https://react.dev" },
  { name: "Tailwind CSS", wozu: "Gestaltung", von: "Tailwind Labs, Inc.", lizenz: "MIT", link: "https://tailwindcss.com" },
  { name: "tw-animate-css", wozu: "kleine Animationen", von: "Luca Bosin", lizenz: "MIT", link: "https://github.com/Wombosvideo/tw-animate-css" },
  { name: "shadcn/ui und cn", wozu: "Bausteine wie Dialoge und Menüs", von: "shadcn", lizenz: "MIT", link: "https://ui.shadcn.com" },
  { name: "Radix UI", wozu: "zugängliche Grundbausteine", von: "WorkOS", lizenz: "MIT", link: "https://www.radix-ui.com" },
  { name: "Motion", wozu: "Bewegung", von: "Framer B.V. und Motion Division Ltd.", lizenz: "MIT", link: "https://motion.dev" },
  { name: "Lucide", wozu: "Symbole", von: "Lucide Contributors (Teile: Cole Bemis, Feather Icons, MIT)", lizenz: "ISC", link: "https://lucide.dev" },
  { name: "next-themes", wozu: "helles und dunkles Design", von: "Paco Coursey", lizenz: "MIT", link: "https://github.com/pacocoursey/next-themes" },
  { name: "Sonner", wozu: "kurze Meldungen", von: "Emil Kowalski", lizenz: "MIT", link: "https://sonner.emilkowal.ski" },
  { name: "pdf-lib", wozu: "Blätter und Plakate als PDF", von: "Andrew Dillon", lizenz: "MIT", link: "https://pdf-lib.js.org" },
  { name: "Matter.js", wozu: "Physik in der Begrüßung (App-Symbole zum Werfen)", von: "Liam Brummitt", lizenz: "MIT", link: "https://brm.io/matter-js" },
  { name: "qrcode-generator", wozu: "QR-Codes erzeugen", von: "Kazuhiko Arase", lizenz: "MIT", link: "https://github.com/kazuhikoarase/qrcode-generator" },
  { name: "jsQR", wozu: "QR-Codes zur Probe lesen", von: "Cosmo Wolfe", lizenz: "Apache 2.0", link: "https://github.com/cozmo/jsQR" },
  { name: "class-variance-authority", wozu: "Varianten von Knöpfen", von: "Joe Bell", lizenz: "Apache 2.0", link: "https://cva.style" },
]

const schriften: Eintrag[] = [
  { name: "Open Sans", wozu: "Text und Überschriften", von: "The Open Sans Project Authors", lizenz: "OFL 1.1", link: "https://github.com/googlefonts/opensans" },
  { name: "Plus Jakarta Sans", wozu: "Text in der Vorlage „Klassik“", von: "The Plus Jakarta Sans Project Authors", lizenz: "OFL 1.1", link: "https://github.com/tokotype/PlusJakartaSans" },
  { name: "Bricolage Grotesque", wozu: "Überschriften in der Vorlage „Klassik“", von: "The Bricolage Grotesque Project Authors", lizenz: "OFL 1.1", link: "https://github.com/ateliertriay/bricolage" },
]

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`

const ISC = `Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.`

const farbe: Record<Eintrag["lizenz"], string> = {
  MIT: "bg-minze text-gut-text",
  ISC: "bg-himmel text-[#1f5d99]",
  "Apache 2.0": "bg-butter text-[#7a5a00]",
  "OFL 1.1": "bg-lila text-marke-tief",
}

function Liste({ titel, eintraege }: { titel: string; eintraege: Eintrag[] }) {
  return (
    <section className="grid grid-cols-1 gap-4 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-7">
      <h2 className="font-heading text-h2">{titel}</h2>
      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {eintraege.map((e) => (
          <li key={e.name} className="grid grid-cols-1 gap-1 rounded-tile bg-vertieft/70 p-3.5 transition-transform duration-200 motion-safe:hover:-translate-y-0.5">
            <p className="flex flex-wrap items-center justify-between gap-2">
              <a href={e.link} target="_blank" rel="noreferrer" className="font-bold text-marke-tief underline underline-offset-2">
                {e.name}
              </a>
              <span className={`inline-flex h-6 items-center rounded-[7px] px-2 text-xs font-bold dark:bg-vertieft dark:text-foreground ${farbe[e.lizenz]}`}>{e.lizenz}</span>
            </p>
            <p className="text-small text-muted-foreground">{e.wozu}</p>
            <p className="text-small">Copyright © {e.von}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Lizenztext({ titel, text }: { titel: string; text: string }) {
  return (
    <details className="group rounded-tile bg-vertieft/70 ring-1 ring-linie/70">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-tile px-4 font-bold outline-none transition-colors hover:bg-vertieft focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {titel}
        <span className="text-small font-semibold text-muted-foreground group-open:hidden">anzeigen</span>
        <span className="hidden text-small font-semibold text-muted-foreground group-open:inline">schließen</span>
      </summary>
      <p lang="en" className="px-4 pb-4 text-small leading-relaxed whitespace-pre-line text-muted-foreground">
        {text}
      </p>
    </details>
  )
}

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-gross">
      <PageHeader
        eyebrow="Rechtliches"
        title="Verwendete Programme"
        description="Diese App baut auf freien Programmen und Schriften auf. Hier steht, von wem sie sind und unter welcher Lizenz wir sie nutzen. Danke an alle, die sie gemacht haben."
      />
      <Liste titel="Programme" eintraege={programme} />
      <Liste titel="Schriften" eintraege={schriften} />
      <section className="grid grid-cols-1 gap-3 rounded-card bg-card p-5 shadow-weich ring-1 ring-linie/70 md:p-7">
        <h2 className="font-heading text-h2">Die Lizenztexte</h2>
        <p className="text-muted-foreground">
          Die Lizenzen sind auf Englisch verfasst. Bei MIT und ISC gilt der Text unten zusammen mit dem jeweiligen Copyright-Vermerk aus der Liste oben.
        </p>
        <Lizenztext titel="MIT-Lizenz" text={MIT} />
        <Lizenztext titel="ISC-Lizenz" text={ISC} />
        <ul className="grid list-disc grid-cols-1 gap-1.5 pl-5 marker:text-marke">
          <li>
            Apache-Lizenz 2.0:{" "}
            <a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noreferrer" className="font-bold text-marke-tief underline underline-offset-2">
              apache.org/licenses/LICENSE-2.0
            </a>
          </li>
          <li>
            SIL Open Font License 1.1 (Schriften):{" "}
            <a href="https://openfontlicense.org" target="_blank" rel="noreferrer" className="font-bold text-marke-tief underline underline-offset-2">
              openfontlicense.org
            </a>
          </li>
        </ul>
        <p className="text-small text-muted-foreground">
          „QR Code“ ist eine eingetragene Marke der DENSO WAVE INCORPORATED. Die Schriften liegen bei der App: Dein Browser fragt dafür bei keinem fremden Anbieter an. Mehr unter{" "}
          <Link href="/impressum" className="font-bold text-marke-tief underline underline-offset-2">
            Impressum
          </Link>
          .
        </p>
      </section>
    </div>
  )
}
