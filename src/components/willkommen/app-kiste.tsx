"use client"

// ===== KI START: App-Kiste der Begrüßung (ganze Datei) =====
// Kleines Spielzeug im Schritt „Als App“: Ein paar App-Symbole purzeln in eine Kiste, mittendrin unseres.
// Dahinter rechnet eine echte Physik-Engine (Matter.js): Die Symbole fallen, stoßen aneinander, bleiben liegen.
//  - Anfassen: Ein Symbol lässt sich mit Maus oder Finger greifen, ziehen und werfen.
//  - Tippen auf den freien Grund: Alle hüpfen kurz hoch.
//  - Neigen: Meldet das Handy seine Lage von selbst (Android), rutschen die Symbole dorthin, wohin man es kippt.
//    Am iPhone müsste man dafür erst eine Erlaubnis abfragen. Das lassen wir: Eine Begrüßung soll nichts verlangen.
// Die Symbole sind gewöhnliche HTML-Elemente (scharf in jeder Größe), die Engine sagt nur, wo sie liegen.
// Matter.js wird erst geladen, wenn dieser Schritt aufgeht. Nur Dekoration, darum für Vorlese-Programme ausgeblendet.
// „Weniger Bewegung“: Die Symbole stehen ruhig in einer Reihe, nichts wird geladen.

import { useEffect, useRef, useState } from "react"
import { Calculator, Camera, CloudSun, Gamepad2, Mail, MapPin, Music, type LucideIcon } from "lucide-react"

import { AppLogo } from "@/components/app-logo"
import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import { cn } from "@/lib/utils"

const apps: { farbe: string; icon: LucideIcon }[] = [
  { farbe: "#FFD2B9", icon: Camera },
  { farbe: "#BCDCFF", icon: Mail },
  { farbe: "#BDECCF", icon: MapPin },
  { farbe: "#FFEBA0", icon: Music },
  { farbe: "#FFC8D6", icon: Gamepad2 },
  { farbe: "#D9D4FF", icon: Calculator },
  { farbe: "#CFEFF2", icon: CloudSun },
]

const begrenze = (wert: number, min: number, max: number) => Math.min(max, Math.max(min, wert))

export function AppKiste({ className }: { className?: string }) {
  const ruhig = useWenigerBewegung()
  const kiste = useRef<HTMLDivElement>(null)
  // Erst wenn die Engine läuft, sind die Symbole zu sehen (vorher lägen alle übereinander in der Ecke)
  const [laeuft, setLaeuft] = useState(false)

  useEffect(() => {
    const feld = kiste.current
    if (ruhig || !feld) return
    let weg = false
    let aufraeumen = () => {}

    void import("matter-js").then((modul) => {
      if (weg) return
      const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = modul.default ?? modul
      const engine = Engine.create({ enableSleeping: true })
      const elemente = Array.from(feld.querySelectorAll<HTMLElement>("[data-app]"))
      let breite = feld.clientWidth
      let hoehe = feld.clientHeight

      // Boden und Seitenwände (weit nach oben gezogen: Die Symbole fallen von oben herein, die Decke liegt weit darüber)
      let waende: Matter.Body[] = []
      const baueWaende = () => {
        if (waende.length) Composite.remove(engine.world, waende)
        breite = feld.clientWidth
        hoehe = feld.clientHeight
        const fest = { isStatic: true, friction: 0.4 }
        waende = [
          Bodies.rectangle(breite / 2, hoehe + 30, breite + 400, 60, fest),
          Bodies.rectangle(-30, hoehe / 2 - 600, 60, hoehe + 1600, fest),
          Bodies.rectangle(breite + 30, hoehe / 2 - 600, 60, hoehe + 1600, fest),
          // Decke weit oben: Ein hochgeworfenes Symbol kommt nach einem Augenblick zurück
          Bodies.rectangle(breite / 2, -330, breite + 400, 60, fest),
        ]
        Composite.add(engine.world, waende)
      }
      baueWaende()

      // Start über der Kiste, aber unter der Decke (sonst blieben die obersten auf der Decke liegen)
      const teile = elemente.map((el, i) => {
        const seite = el.offsetWidth
        const koerper = Bodies.rectangle(breite * (0.14 + 0.72 * Math.random()), -40 - i * 32, seite, seite, {
          chamfer: { radius: seite * 0.28 },
          restitution: 0.42,
          friction: 0.3,
          frictionAir: 0.012,
          angle: (Math.random() - 0.5) * 1.4,
        })
        return { el, koerper, seite }
      })
      Composite.add(engine.world, teile.map((t) => t.koerper))
      const weckeAlle = () => teile.forEach((t) => Sleeping.set(t.koerper, false))

      // Zeichnen: Die Engine rechnet in festen Schritten, die Elemente folgen ihren Körpern
      let bild = 0
      let zuletzt = performance.now()
      let rest = 0
      const SCHRITT = 1000 / 60
      const zeichne = (jetzt: number) => {
        // Ausgeblendet (Handy quer): nichts rechnen
        if (feld.clientWidth === 0) {
          zuletzt = jetzt
          bild = requestAnimationFrame(zeichne)
          return
        }
        rest = Math.min(rest + jetzt - zuletzt, SCHRITT * 3)
        zuletzt = jetzt
        while (rest >= SCHRITT) {
          Engine.update(engine, SCHRITT)
          rest -= SCHRITT
        }
        for (const t of teile) {
          // Nicht schneller als ein kräftiger Wurf: So bleibt ein Symbol nur kurz außer Sicht und fliegt nie durch eine Wand
          const tempo = Math.hypot(t.koerper.velocity.x, t.koerper.velocity.y)
          if (tempo > 11) Body.setVelocity(t.koerper, { x: (t.koerper.velocity.x / tempo) * 11, y: (t.koerper.velocity.y / tempo) * 11 })
          // Was aus der Kiste geflogen ist, kommt von oben zurück
          if (t.koerper.position.y > hoehe + 200 || t.koerper.position.y < -700 || t.koerper.position.x < -200 || t.koerper.position.x > breite + 200) {
            Body.setPosition(t.koerper, { x: breite * (0.2 + 0.6 * Math.random()), y: -60 })
            Body.setVelocity(t.koerper, { x: 0, y: 0 })
          }
          t.el.style.transform = `translate(${t.koerper.position.x - t.seite / 2}px, ${t.koerper.position.y - t.seite / 2}px) rotate(${t.koerper.angle}rad)`
        }
        bild = requestAnimationFrame(zeichne)
      }
      bild = requestAnimationFrame(zeichne)
      setLaeuft(true)

      // Greifen, ziehen, werfen: Ein Gummiband hält das Symbol am Zeiger
      let griff: { band: Matter.Constraint; zeiger: number; el: HTMLElement } | null = null
      const ort = (e: PointerEvent) => {
        const r = feld.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
      }
      const loslassen = () => {
        if (!griff) return
        Composite.remove(engine.world, griff.band)
        griff.el.style.cursor = ""
        griff = null
      }
      const greifen = (e: PointerEvent) => {
        const t = teile.find((x) => x.el === e.currentTarget)
        if (!t) return
        // Der Griff gehört dem Symbol: Der Schritt soll dabei nicht zur Seite gewischt werden
        e.stopPropagation()
        loslassen()
        const p = ort(e)
        Sleeping.set(t.koerper, false)
        const band = Constraint.create({ pointA: p, bodyB: t.koerper, pointB: { x: p.x - t.koerper.position.x, y: p.y - t.koerper.position.y }, length: 0, stiffness: 0.16, damping: 0.12 })
        Composite.add(engine.world, band)
        griff = { band, zeiger: e.pointerId, el: t.el }
        t.el.style.cursor = "grabbing"
        t.el.setPointerCapture(e.pointerId)
      }
      const ziehen = (e: PointerEvent) => {
        if (!griff || griff.zeiger !== e.pointerId) return
        const p = ort(e)
        // Auch knapp außerhalb der Kiste bleibt das Band am Zeiger, weit draußen nicht (sonst hinge das Symbol in der Wand)
        griff.band.pointA = { x: begrenze(p.x, -20, breite + 20), y: begrenze(p.y, -160, hoehe + 10) }
        weckeAlle()
      }
      for (const t of teile) {
        t.el.addEventListener("pointerdown", greifen)
        t.el.addEventListener("pointermove", ziehen)
        t.el.addEventListener("pointerup", loslassen)
        t.el.addEventListener("pointercancel", loslassen)
      }

      // Tippen auf den freien Grund: Alle hüpfen
      const huepfen = (e: PointerEvent) => {
        if (e.target !== feld) return
        for (const t of teile) {
          Sleeping.set(t.koerper, false)
          Body.setVelocity(t.koerper, { x: (Math.random() - 0.5) * 7, y: -7 - Math.random() * 5 })
          Body.setAngularVelocity(t.koerper, (Math.random() - 0.5) * 0.4)
        }
      }
      feld.addEventListener("pointerdown", huepfen)

      // Neigen des Handys: Die Schwerkraft zeigt dorthin, wohin es gekippt wird
      const neigen = (e: DeviceOrientationEvent) => {
        if (e.gamma === null || e.beta === null) return
        engine.gravity.x = begrenze(e.gamma / 35, -1, 1)
        // Auch flach auf dem Tisch bleibt ein wenig Zug nach unten: Sonst schwebten die Symbole ohne Halt davon
        engine.gravity.y = begrenze(e.beta / 35, 0.3, 1)
        weckeAlle()
      }
      window.addEventListener("deviceorientation", neigen)

      const groesse = new ResizeObserver(() => {
        baueWaende()
        weckeAlle()
      })
      groesse.observe(feld)

      aufraeumen = () => {
        cancelAnimationFrame(bild)
        groesse.disconnect()
        window.removeEventListener("deviceorientation", neigen)
        feld.removeEventListener("pointerdown", huepfen)
        for (const t of teile) {
          t.el.removeEventListener("pointerdown", greifen)
          t.el.removeEventListener("pointermove", ziehen)
          t.el.removeEventListener("pointerup", loslassen)
          t.el.removeEventListener("pointercancel", loslassen)
          t.el.style.transform = ""
        }
        Composite.clear(engine.world, false)
        Engine.clear(engine)
      }
    })

    return () => {
      weg = true
      aufraeumen()
      setLaeuft(false)
    }
  }, [ruhig])

  const symbol = cn("flex items-center justify-center", ruhig ? "relative" : cn("absolute top-0 left-0 cursor-grab touch-none will-change-transform select-none", !laeuft && "opacity-0"))
  return (
    <div className={cn("grid grid-cols-1 gap-1.5", className)} aria-hidden="true">
      <div
        ref={kiste}
        className={cn(
          "relative h-44 w-full overflow-hidden rounded-[22px] bg-white/45 shadow-[inset_0_2px_10px_rgb(59_58_166/0.10)] ring-1 ring-tinte/8 sm:h-56",
          ruhig && "flex flex-wrap content-end items-end gap-2.5 p-3"
        )}
      >
        {apps.map((app, i) => (
          <span key={i} data-app="" className={cn(symbol, "size-11 rounded-[13px] text-tinte/70 shadow-[0_3px_0_rgb(34_48_63/0.14),inset_0_1.5px_0_rgb(255_255_255/0.7)]")} style={{ background: app.farbe }}>
            <app.icon className="pointer-events-none size-5" />
          </span>
        ))}
        <span data-app="" className={cn(symbol, "size-[3.4rem]")}>
          <AppLogo className="pointer-events-none size-full drop-shadow-[0_5px_8px_rgb(59_58_166/0.3)]" />
          <span className="pointer-events-none absolute -top-1 -right-1 flex size-[1.15rem] items-center justify-center rounded-full bg-[#e74131] text-[0.62rem] font-extrabold text-white ring-2 ring-white motion-safe:animate-[plopp_0.45s_cubic-bezier(0.34,1.56,0.64,1)_2.4s_backwards]">1</span>
        </span>
      </div>
      {ruhig ? null : <p className="text-xs text-tinte/75">Zum Ausprobieren: Zieh an einem Symbol und wirf es.</p>}
    </div>
  )
}
// ===== KI ENDE: App-Kiste der Begrüßung (ganze Datei) =====
