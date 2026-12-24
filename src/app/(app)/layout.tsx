import { Suspense } from "react"

import { NichtGefunden } from "@/components/nicht-gefunden"
import { AppFooter } from "@/components/shell/app-footer"
import { AppHeader } from "@/components/shell/app-header"
import { BotKnopf } from "@/components/hilfe/hilfe-bot"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { DatenschutzWache } from "@/components/shell/datenschutz-wache"
import { EchtTor } from "@/components/shell/echt-tor"
import { ErstBesuch } from "@/components/shell/erst-besuch"
import { KontoSperre } from "@/components/shell/konto-sperre"
import { Erscheinungsbild } from "@/components/shell/erscheinungsbild"
import { NeuigkeitenMelder } from "@/components/neuigkeiten/start-karte"
import { MobileTabBar } from "@/components/shell/mobile-tab-bar"
import { PrototypBand } from "@/components/shell/prototyp-band"
import { Sperre } from "@/components/shell/sperre"
import { StatusleisteFarbe } from "@/components/shell/statusleiste-farbe"
import { StatistikErfassung } from "@/components/shell/statistik-erfassung"
import { Tour } from "@/components/shell/tour"
import { ZurueckWischen } from "@/components/shell/zurueck-wischen"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { ECHT } from "@/lib/fassung"

/**
 * Hülle der App: Seitenleiste, Kopfzeile, Inhalt, Fußzeile, am Handy die untere Leiste.
 * Die Begrüßung (/willkommen) liegt außerhalb und hat keine Hülle. Beim allerersten Besuch der
 * Startseite leitet <ErstBesuch /> dorthin weiter.
 * Alles, was die Adresse liest, steht in <Suspense>, damit die Hülle sofort da ist.
 * In der öffentlichen Vorschau sehen Schuladmin- und Plattform-Seiten ohne Anmeldung aus wie eine Adresse,
 * die es nicht gibt (<Sperre />).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  // Die echte App vor der Anmeldung: nur Anmeldeseite und offene Seiten (lib/fassung.ts, shell/echt-tor.tsx)
  if (ECHT) {
    return (
      <Suspense fallback={null}>
        <EchtTor>{children}</EchtTor>
        <StatusleisteFarbe />
      </Suspense>
    )
  }
  return (
    <Sperre ersatz={<NichtGefunden />}>
      <SidebarProvider data-app-huelle="">
        {/* Schrift wie auf den Hauptknöpfen: hell weiß, dunkel dunkel (Weiß auf der helleren Hauptfarbe im dunklen
            Modus läge unter 4,5 : 1). Die Lesbarkeits-Prüfung der Schule prüft genau dieses Paar. */}
        <a
          href="#inhalt"
          className="sr-only z-50 rounded-[10px] bg-marke px-4 py-2 font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Zum Inhalt springen
        </a>
        <Suspense fallback={null}>
          <AppSidebar />
        </Suspense>
        <SidebarInset>
          <Suspense fallback={<div className="h-16 shrink-0 border-b border-linie/80 md:h-kopf" />}>
            <AppHeader />
            <PrototypBand />
            <NeuigkeitenMelder />
          </Suspense>
          <main id="inhalt" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 outline-none md:px-rand md:py-gross">
            {children}
          </main>
          <Suspense fallback={null}>
            <AppFooter />
          </Suspense>
        </SidebarInset>
        <Suspense fallback={null}>
          <StatusleisteFarbe />
          <MobileTabBar />
          <DatenschutzWache />
          <KontoSperre />
          <ErstBesuch />
          <Erscheinungsbild />
          <BotKnopf />
          <Tour />
          <StatistikErfassung />
          <ZurueckWischen />
        </Suspense>
      </SidebarProvider>
    </Sperre>
  )
}
