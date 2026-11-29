import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google"

import { HeuteProvider } from "@/components/heute-provider"
import { MotionProvider } from "@/components/motion-provider"
import { START_SKRIPT } from "@/components/shell/erst-besuch"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { appConfig } from "@/lib/config"
import { heuteServer } from "@/lib/heute-server"
import "./globals.css"

// Schriften laut Design-System: Überschriften Bricolage Grotesque, Text Plus Jakarta Sans.
// next/font lädt sie beim Bauen und liefert sie vom eigenen Server: Der Browser fragt nie bei Google an.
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
  description: "Schulinterne Nachhilfe: Schüler finden Tutoren aus der eigenen Schule (Design-Prototyp mit erfundenen Daten).",
  // Schulinterne App: Suchmaschinen sollen nichts davon aufnehmen
  robots: { index: false, follow: false, nocache: true },
  referrer: "same-origin",
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#12142A" },
  ],
  viewportFit: "cover",
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const heute = await heuteServer()
  return (
    <html lang="de" suppressHydrationWarning className={`${bricolage.variable} ${jakarta.variable} antialiased`}>
      <head>
        {/* Vor dem ersten Zeichnen: erster Besuch (gleich geht es zur Begrüßung) und gespeicherter Stand (Inhalt wartet kurz) */}
        <script dangerouslySetInnerHTML={{ __html: START_SKRIPT }} />
      </head>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <MotionProvider>
            <HeuteProvider heute={heute}>
              <TooltipProvider delayDuration={300}>
                {children}
                {/* Oben, damit Meldungen am Handy nicht über der unteren Leiste liegen */}
                <Toaster position="top-center" offset={84} mobileOffset={{ top: 76 }} />
              </TooltipProvider>
            </HeuteProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
