import type { Metadata, Viewport } from "next"
import { Suspense } from "react"
import { Bricolage_Grotesque, Open_Sans, Plus_Jakarta_Sans } from "next/font/google"

import { Bewegung } from "@/components/bewegung/bewegung"
import { HeuteProvider } from "@/components/heute-provider"
import { MotionProvider } from "@/components/motion-provider"
import { MerkmaleOhneHuelle } from "@/components/shell/erst-besuch"
import { KontextMenue } from "@/components/shell/kontext-menue"
import { NeuLaden } from "@/components/shell/neu-laden"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { appConfig } from "@/lib/config"
import { ECHT } from "@/lib/fassung"
import { heuteServer } from "@/lib/heute-server"
import { START_SKRIPT } from "@/lib/start-skript"
import "./globals.css"

// Schrift: Open Sans, wie auf der Seite der CHS Villach, für Text und Überschriften.
// Bricolage Grotesque und Plus Jakarta Sans bleiben als Auswahl für Überschriften (Erscheinungsbild der Schule,
// Vorlage „Klassik“). next/font lädt alles beim Bauen und liefert es vom eigenen Server: Der Browser fragt nie bei Google an.
const openSans = Open_Sans({
  variable: "--font-opensans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
})

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
})

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
})

export const metadata: Metadata = {
  title: {
    default: `${appConfig.appName} · ${appConfig.schoolName}`,
    template: `%s · ${appConfig.appName} ${appConfig.schoolName}`,
  },
  description: ECHT ? "Schüler-helfen-Schülern: Nachhilfe an der CHS Villach, ein Projekt der Schülervertretung." : "Schulinterne Nachhilfe: Schüler finden Tutoren aus der eigenen Schule (Design-Prototyp mit erfundenen Daten).",
  // Web-App-Manifest (public/manifest.webmanifest): Damit lässt sich die Seite wie eine App installieren. Die Adressen
  // darin sind relativ, darum stimmt die Datei unter jeder Unteradresse (auf GitHub Pages z. B. /nachhilfe-chs-villach).
  // Name und Beschreibung stehen dort fest: Ändert sich appConfig.appName, gehört es auch dort geändert.
  manifest: `${process.env.NEXT_PUBLIC_BASIS ?? ""}/manifest.webmanifest`,
  // Am iPhone öffnet sich die Seite vom Home-Bildschirm wie eine App (ohne Adresszeile)
  appleWebApp: { capable: true, title: appConfig.appName, statusBarStyle: "default" },
  // Schulinterne App: Suchmaschinen sollen nichts davon aufnehmen
  robots: { index: false, follow: false, nocache: true },
  referrer: "same-origin",
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F4F6" },
    { media: "(prefers-color-scheme: dark)", color: "#121A24" },
  ],
  viewportFit: "cover",
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const heute = await heuteServer()
  return (
    <html lang="de" suppressHydrationWarning className={`${openSans.variable} ${bricolage.variable} ${jakarta.variable} antialiased`}>
      <head>
        {/* Vor dem ersten Zeichnen: erster Besuch (gleich geht es zur Begrüßung) und gespeicherter Stand (Inhalt wartet kurz) */}
        {/* Die echte App hat (noch) keine Begrüßung als Testperson: Dort gibt es nichts abzudecken */}
        {ECHT ? null : <script dangerouslySetInnerHTML={{ __html: START_SKRIPT }} />}
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <MotionProvider>
            <HeuteProvider heute={heute}>
              <TooltipProvider delayDuration={300}>
                {children}
                {/* Gegenstück zum Skript im <head>: Seiten ohne App-Hülle lösen dessen Merkmale gleich wieder */}
                {ECHT ? null : <MerkmaleOhneHuelle />}
                <Bewegung />
                {/* Rechtsklick: eigenes Menü im Aussehen der App (Umschalt + Rechtsklick bleibt das Menü des Browsers) */}
                <KontextMenue />
                {/* Herunterziehen am Handy: prüft auf eine neue Version und lädt neu */}
                <Suspense fallback={null}>
                  <NeuLaden />
                </Suspense>
                {/* Oben, damit Meldungen am Handy nicht über der unteren Leiste liegen. Im Prototyp rücken sie unter das
                    Band mit den Schaltern (shell/prototyp-band.tsx setzt --meldung-oben), sonst knapp unter die Kopfzeile. */}
                <Toaster
                  position="top-center"
                  offset={{ top: "var(--meldung-oben, 84px)", right: 84, bottom: 84, left: 84 }}
                  mobileOffset={{ top: "var(--meldung-oben, 76px)" }}
                />
              </TooltipProvider>
            </HeuteProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
