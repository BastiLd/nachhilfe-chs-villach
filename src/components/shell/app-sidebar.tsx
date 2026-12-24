"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { motion } from "motion/react"

import { AppLogo } from "@/components/app-logo"
import { Spruch } from "@/components/spruch"
import { useAnsicht } from "@/components/shell/use-ansicht"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { zaehler } from "@/lib/abfragen"
import { appConfig } from "@/lib/config"
import { aktiverEintrag, ansichten, footerLinks } from "@/lib/nav"
import { useBereit } from "@/lib/prototype-store"

const untertitel = {
  student: appConfig.schoolName,
  sv: `Schülervertretung · ${appConfig.schoolName}`,
  lehrperson: `Lehrpersonen · ${appConfig.schoolName}`,
  schuladmin: `Verwaltung · ${appConfig.schoolName}`,
  plattform: "Plattform · alle Schulen",
} as const

export function AppSidebar() {
  const { nav, ansicht, bereich, pathname, ich, daten } = useAnsicht()
  const home = ansichten[ansicht].home
  const { setOpenMobile } = useSidebar()
  // Rote Zähler kommen aus dem Bestand: Sie ändern sich, sobald etwas erledigt ist.
  // Auf dem Server (und bis der Browser übernommen hat) gibt es noch keine: Dort wäre nur der Stand der
  // Beispieldaten bekannt, und die Zahlen würden nach dem Laden sichtbar umspringen.
  const bereit = useBereit()
  const offen: Record<string, number> = bereit ? zaehler(daten, ich) : {}

  // Aktiv ist der längste passende Eintrag (z. B. /admin/nutzer statt /admin)
  const alle = nav.flatMap((g) => g.items.map((i) => i.href))
  const aktiv = aktiverEintrag(alle, pathname, home)

  // Lange Menüs (Plattform, Schuladmin) sind höher als der Bildschirm: Steht der aktive Eintrag weiter unten,
  // rollt die Leiste ihn ins Bild, zum Beispiel nach dem Neuladen. Sonst sieht man nicht, wo man gerade ist.
  const menue = useRef<HTMLElement>(null)
  useEffect(() => {
    const eintrag = menue.current?.querySelector<HTMLElement>("[aria-current=page]")
    const rahmen = menue.current?.closest<HTMLElement>("[data-slot=sidebar-content]")
    if (!eintrag || !rahmen) return
    const e = eintrag.getBoundingClientRect()
    const r = rahmen.getBoundingClientRect()
    // 32 px Rand: Dort blendet die Leiste ihren Inhalt schon aus
    if (e.top < r.top + 32 || e.bottom > r.bottom - 32) rahmen.scrollTop += e.top - r.top - (r.height - e.height) / 2
  }, [aktiv, alle.length, bereit])

  return (
    // Am Computer ein eigener Bereich für Vorlese-Programme: Logo, Menü und Projekt-Hinweis stehen darin
    // (am Handy ist die Leiste ein Dialog mit eigenem Titel)
    <Sidebar collapsible="icon" className="border-r-0" role="complementary" aria-label="Seitenleiste">
      <SidebarHeader className="px-3 pt-5 pb-3 group-data-[collapsible=icon]:px-1.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={`${appConfig.appName} · ${appConfig.schoolName}`} className="group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!">
              <Link href={home} onClick={() => setOpenMobile(false)}>
                <AppLogo className="size-9!" />
                <span className="grid grid-cols-1 leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="font-heading text-h3">{appConfig.appName}</span>
                  <span className="text-xs text-white/60">{untertitel[bereich]}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-0">
        <nav ref={menue} aria-label="Hauptmenü">
          {nav.map((group, index) => (
            <SidebarGroup key={group.label ?? index} className="py-1.5 pr-3 pl-0 group-data-[collapsible=icon]:pr-1.5 group-data-[collapsible=icon]:pl-1.5">
              {group.label ? <SidebarGroupLabel className="h-auto min-h-8 py-1.5 pl-5 text-label tracking-[0.1em] text-white/55 uppercase">{group.label}</SidebarGroupLabel> : null}
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const active = aktiv === item.href
                  const zahl = offen[item.href] ?? 0
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.title}
                        // Fokus-Ring nach innen: Die Einträge stehen bündig am Rand der Leiste, außen würde er links abgeschnitten.
                        // Lange Namen („Regeln & Benachrichtigungen“) brechen in eine zweite Zeile um, statt abgeschnitten zu werden
                        className="relative h-auto min-h-11 ring-inset rounded-none rounded-r-[8px] py-2 pr-1 pl-5 leading-tight font-semibold text-white/75 hover:bg-white/6 hover:text-white data-[active=true]:bg-transparent data-[active=true]:font-bold data-[active=true]:text-white group-data-[collapsible=icon]:min-h-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-[8px] group-data-[collapsible=icon]:p-0! [&>span:last-child]:whitespace-normal"
                      >
                        <Link href={item.href} data-tour-nav={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                          {/* ===== KI START: gleitende Markierung ===== */}
                          {active ? (
                            <motion.span
                              layoutId="nav-markierung"
                              className="absolute inset-0 -z-0 rounded-r-[8px] bg-white/10 shadow-[inset_4px_0_0_var(--ds-akzent)] group-data-[collapsible=icon]:rounded-[8px]"
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            />
                          ) : null}
                          {/* ===== KI ENDE: gleitende Markierung ===== */}
                          <item.icon className="relative" />
                          <span className="relative group-data-[collapsible=icon]:hidden">
                            {item.title}
                            {zahl ? <span className="sr-only"> ({zahl} offen)</span> : null}
                          </span>
                        </Link>
                      </SidebarMenuButton>
                      {zahl ? (
                        <>
                          <SidebarMenuBadge className="top-1/2! right-2 -translate-y-1/2 rounded-[6px] bg-gefahr font-bold text-white peer-hover/menu-button:text-white peer-data-active/menu-button:text-white">{zahl}</SidebarMenuBadge>
                          <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 hidden size-2 rounded-[3px] bg-gefahr ring-2 ring-sidebar group-data-[collapsible=icon]:block" />
                        </>
                      ) : null}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
        <div className="rounded-[10px] bg-white/6 p-3 text-xs text-white/65">
          <Spruch className="mb-2 h-7 text-white" />
          <p className="font-bold text-white">{appConfig.providedBy}</p>
          <p>{appConfig.schoolName}</p>
          {/* Eigener Name: Die Fußzeile der Seite hat dieselben Links als „Rechtliches“ */}
          <nav aria-label="Rechtliches in der Seitenleiste" className="-mx-1.5 mt-2 flex flex-wrap gap-y-1">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpenMobile(false)}
                className="inline-flex min-h-10 items-center rounded-[6px] px-1.5 underline-offset-2 outline-none transition-colors hover:text-white hover:underline focus-visible:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              >
                {link.title}
              </Link>
            ))}
          </nav>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
