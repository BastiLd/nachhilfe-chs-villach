// ===== KI START: Bewegung der Dekoration (ganze Datei) =====
// Die Physik hinter der Girlande und dem Wetter im Hintergrund. Ohne React, damit nichts neu gezeichnet werden muss:
// Gerechnet wird direkt auf den Elementen, und nur solange sich wirklich etwas bewegt.
//
//  - Jeder Anhänger ist ein Pendel mit Feder und Dämpfung. Fährt die Maus an ihm vorbei, nimmt sie ihn ein Stück mit,
//    danach schwingt er aus. Nachbarn ziehen leicht aneinander: So läuft eine kleine Welle durch die Girlande.
//    Jeder hat seinen eigenen Spielraum: Bevor er einen Knopf daneben verdecken würde, prallt er weich zurück.
//  - Am Handy gibt es keine Maus: Dort stößt ein Tipp in die Nähe die Anhänger an, und beim Rollen der Seite wehen
//    sie kurz mit.
//  - Ab und zu weht ein leiser Windstoß durch die Girlande: Er läuft als Welle von einer Seite zur anderen und stößt
//    jeden Anhänger an, den er erreicht. Danach schwingt jeder in seinem eigenen Takt aus.
//  - Was im Hintergrund fällt (Schnee, Laub, Blütenblätter …), weicht der Maus aus.
//
// Am Anhänger kommen drei Bewegungen zusammen, ohne sich zu überschreiben:
//  1. Das leise Schaukeln im Ruhezustand macht CSS, auf einem eigenen Element IM Pendel (die Drehungen addieren sich).
//  2. Der Windstoß ist eine fertig vorausberechnete Animation (Web Animations) auf dem Pendel selbst: Wie ein
//     angestoßenes Pendel ausschwingt, lässt sich ausrechnen. So bewegt es die Grafikkarte allein, gerechnet wird
//     hier dabei nichts.
//  3. Maus, Finger und Rollen rechnet die Physik hier Bild für Bild und dreht das Pendel über `transform`. Das kostet
//     Rechenzeit, solange etwas schwingt (Chrome setzt dann in jedem Bild alle Ebenen der Seite neu zusammen, gemessen
//     rund 0,8 ms je Bild): darum nur, wenn wirklich jemand die Girlande anstößt.
// Erreicht die Maus einen Anhänger mitten im Windstoß, übernimmt die Physik seinen Winkel und Schwung nahtlos.

/** Ein Anhänger: wo er hängt (Bildschirm-Koordinaten des Aufhängepunkts) und wie lang er ist */
export type PendelAngabe = {
  /** Bleibt gleich, solange es derselbe Anhänger ist: So schwingt er nach einem neuen Vermessen weiter */
  id: string
  /** Wird gedreht (Drehpunkt oben in der Mitte) */
  el: HTMLElement
  x: number
  y: number
  /** Vom Aufhängepunkt bis zur Mitte des Anhängers, in Pixeln */
  laenge: number
  /** Halbe Breite des Anhängers: so nah muss die Maus kommen */
  breite: number
  /** So weit darf er nach links und nach rechts ausschwingen (Bogenmaß): Daneben steht etwas, das frei bleiben soll */
  links: number
  rechts: number
  /** So weit schwingt er bei einem Windstoß etwa aus (Bogenmaß): leichte kleine Teile mehr als schwere große */
  wind: number
}

type Pendel = PendelAngabe & {
  w: number
  v: number
  k: number
  d: number
  nah: boolean
  /** Kreisfrequenz, mit der er von selbst schwingt (Bogenmaß je Sekunde) */
  omega: number
  /** Darunter gilt er als ruhig (Bogenmaß): Seine Spitze bewegt sich dann nur noch um einen Bruchteil eines Pixels */
  ruhe: number
  /** So viele Bilder bleibt er nach einem Stoß noch wach, auch wenn er sich kaum bewegt (siehe `fasse`) */
  frisch: number
}

/**
 * Ein Anhänger, der gerade vom Wind schwingt. Sein Winkel t Sekunden nach dem Stoß: a · e^(−abkling · t) · sin(takt · t),
 * genau wie die Physik unten ein angestoßenes Pendel rechnen würde.
 */
type Flug = { animation: Animation; /** Millisekunden, bis die Welle ihn erreicht */ verzug: number; /** Sekunden, die er danach schwingt */ dauer: number; a: number; abkling: number; takt: number }

/**
 * So viele Schwünge (hin ODER her) fasst ein Durchlauf einer endlosen CSS-Animation der Dekoration zusammen.
 *
 * Der Grund: React hört am Dokument auf `animationiteration`. Darum weckt jeder neue Durchlauf einer CSS-Animation den
 * Hauptfaden, auch wenn sie sonst allein auf der Grafikkarte läuft, und der rechnet dann alle laufenden Animationen
 * der Seite einmal durch. Bei rund 70 Animationen mit einem Durchlauf alle 2 bis 4 Sekunden (`alternate`) arbeitete er
 * so fast in jedem Bild (gemessen im Herbst: 54 Stil-Läufe je Sekunde, 7 bis 10 % eines Prozessorkerns, obwohl sonst
 * nichts auf der Seite lief). Dieselbe Bewegung als EIN langer Durchlauf mit vielen Schwüngen weckt ihn kaum noch.
 *
 * Jedes Wecken kostet gemessen vier bis fünf Stil-Läufe. Mit 16 Schwüngen und einem Durchlauf je Weg durchs Bild kam
 * der Frühling (22 Blütenblätter) noch auf 3,7 Wechsel in der Sekunde und 37 ms Rechenzeit je Sekunde. Darum 64
 * Schwünge, und darum fasst auch ein Weg durchs Bild mehrere zusammen (siehe WEGE): im selben Bau gemessen 0,7 Wechsel
 * und 10 ms. Die Bewegung selbst ist dieselbe, die Keyframes zählen nur mehr Stellen auf.
 */
export const SCHWUENGE = 64

/** So oft legt ein Teil des Wetters seinen Weg durchs Bild in EINEM Durchlauf zurück (Grund wie bei SCHWUENGE) */
export const WEGE = 8

const prozent = (anteil: number) => `${Number((anteil * 100).toFixed(3))}%`

/**
 * Keyframes für ein endloses Hin und Her zwischen zwei Zuständen (statt `alternate`, siehe SCHWUENGE).
 * Die Dauer der Animation ist dann `schwuenge` mal die Zeit für einen Schwung, die Richtung bleibt `normal`.
 * Sehr schnelle Bewegungen (der Flügelschlag der Fledermäuse) nehmen mehr Schwünge als üblich.
 */
export function hinUndHer(name: string, von: string, bis: string, schwuenge = SCHWUENGE) {
  const stellen = (erste: number) => {
    const liste: string[] = []
    for (let i = erste; i <= schwuenge; i += 2) liste.push(prozent(i / schwuenge))
    return liste.join(",")
  }
  return `@keyframes ${name}{${stellen(0)}{${von}}${stellen(1)}{${bis}}}`
}

/**
 * Keyframes für einen Weg in EINE Richtung, der immer wieder von vorn beginnt (ein Blatt fällt durchs Bild und kommt
 * oben neu). Ein Durchlauf fasst WEGE solche Wege zusammen, die Dauer der Animation ist WEGE mal die Zeit für einen.
 * Am Ende jedes Wegs springt das Teil in einem Schritt zurück (`step-end`): Es gibt nie ein Bild auf halber Strecke.
 * Anfang und Ende müssen deshalb außerhalb des Bildes liegen oder gleich aussehen (die Schichten des Schnees).
 */
export function vonVorn(name: string, von: string, bis: string) {
  const anfang: string[] = []
  const ende: string[] = []
  for (let j = 0; j < WEGE; j++) {
    anfang.push(prozent(j / WEGE))
    if (j) ende.push(prozent(j / WEGE - 0.00001))
  }
  return `@keyframes ${name}{${anfang.join(",")}{${von}}${ende.join(",")}{${bis};animation-timing-function:step-end}100%{${bis}}}`
}

/**
 * Keyframes für ein Muster, das sich in EINEM langen Durchlauf mehrmals wiederholt (Grund wie oben).
 * `punkte`: Anteil am Muster (0 bis 1) und der Zustand dort. Der erste Punkt liegt bei 0 und schließt auch den Kreis.
 */
export function mehrmals(name: string, punkte: [number, string][], mal: number) {
  let css = ""
  for (let j = 0; j < mal; j++) for (const [anteil, zustand] of punkte) css += `${prozent((j + anteil) / mal)}{${zustand}}`
  return `@keyframes ${name}{${css}100%{${punkte[0][1]}}}`
}

const DAEMPFUNG = 0.085
const KOPPLUNG = 7
const NACHBAR = 100 // nur was so nah (Pixel) nebeneinander hängt, zieht aneinander
const WIND = 70 // so weit seitlich (Pixel) spürt ein Anhänger die Maus noch als Luftzug
const begrenze = (wert: number, min: number, max: number) => Math.min(max, Math.max(min, wert))

export type DekoBewegung = {
  /** Die aktuellen Anhänger (nach jedem Vermessen neu melden) */
  setze: (liste: PendelAngabe[], bandUnten: number) => void
  /** Die Ebene mit den fallenden Teilen (oder null, wenn es keine gibt) */
  setzeWetter: (ebene: HTMLElement | null) => void
  /** Alle Anhänger leicht anstoßen (beim Erscheinen) */
  anstossen: (staerke: number) => void
  ende: () => void
}

export function starteDekoBewegung(): DekoBewegung {
  let pendel: Pendel[] = []
  let bandUnten = 90
  let bild = 0
  let zuletzt = 0
  let maus = { x: 0, y: 0, t: 0 }
  let rollY = window.scrollY
  let teile: HTMLElement[] = []
  let wetterBild = 0
  let wetterRuhe = 0
  let zeiger: { x: number; y: number } | null = null
  let windUhr = 0
  /** Wer gerade vom Wind schwingt (je Element: Es bleibt dasselbe, auch wenn neu vermessen wird) */
  const fluege = new Map<HTMLElement, Flug>()

  // ----- Pendel -----

  const schritt = (jetzt: number) => {
    bild = 0
    const dt = Math.min(0.034, zuletzt ? (jetzt - zuletzt) / 1000 : 0.016)
    zuletzt = jetzt
    let wach = false
    // Erst alle Kräfte aus dem alten Stand rechnen, dann bewegen (sonst zöge die Welle nur in eine Richtung)
    const kraft = pendel.map((p, i) => {
      const links = pendel[i - 1]
      const rechts = pendel[i + 1]
      const nachbarn = (links && p.x - links.x < NACHBAR ? links.w - p.w : 0) + (rechts && rechts.x - p.x < NACHBAR ? rechts.w - p.w : 0)
      return -p.k * p.w - p.d * p.v + KOPPLUNG * nachbarn
    })
    pendel.forEach((p, i) => {
      // Schwingt er gerade vom Wind, bewegt ihn die Animation: Die Physik lässt ihn, bis jemand ihn anstößt
      if (fluege.has(p.el)) return
      p.v += kraft[i] * dt
      p.w += p.v * dt
      // Am Ende seines Spielraums prallt er weich zurück (als stieße er an den Knopf daneben)
      const grenze = p.w > 0 ? p.rechts : p.links
      if (Math.abs(p.w) > grenze) {
        p.w = Math.sign(p.w) * grenze
        p.v *= -0.35
      }
      if (Math.abs(p.w) > p.ruhe || Math.abs(p.v) > p.ruhe * 12 || p.frisch > 0) {
        if (p.frisch > 0) p.frisch--
        wach = true
        p.el.style.transform = `rotate(${(-p.w * 57.2958).toFixed(2)}deg)`
      } else {
        p.w = 0
        p.v = 0
        p.el.style.transform = ""
      }
    })
    if (wach) bild = requestAnimationFrame(schritt)
    else zuletzt = 0
  }
  const wecken = () => {
    if (!bild) bild = requestAnimationFrame(schritt)
  }

  /**
   * Die Physik fasst einen Anhänger an (Maus, Finger, Rollen). Schwingt er gerade vom Wind, übernimmt sie ihn mit dem
   * Winkel und Schwung, den er in dem Moment hat. Danach bleibt er eine Viertelsekunde wach, auch wenn er sich noch
   * kaum bewegt: So summieren sich kleine Stöße (der Fahrtwind der Maus) auf, statt einzeln zu verpuffen.
   */
  const fasse = (p: Pendel) => {
    p.frisch = 15
    const f = fluege.get(p.el)
    if (!f) return
    fluege.delete(p.el)
    const zeit = f.animation.currentTime
    const t = typeof zeit === "number" ? (zeit - f.verzug) / 1000 : 0
    if (t > 0 && t < f.dauer) {
      const e = f.a * Math.exp(-f.abkling * t)
      p.w += e * Math.sin(f.takt * t)
      p.v += e * (f.takt * Math.cos(f.takt * t) - f.abkling * Math.sin(f.takt * t))
    }
    f.animation.cancel()
  }

  const nahLoesen = () => {
    for (const p of pendel) {
      if (p.nah) {
        p.nah = false
        p.el.removeAttribute("data-nah")
      }
    }
  }

  // ----- Maus, Finger, Rollen -----

  const bewegt = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    const dt = e.timeStamp - maus.t
    const frisch = dt > 0 && dt < 90
    const vx = frisch ? ((e.clientX - maus.x) / dt) * 1000 : 0
    const vy = frisch ? ((e.clientY - maus.y) / dt) * 1000 : 0
    maus = { x: e.clientX, y: e.clientY, t: e.timeStamp }

    if (e.clientY > bandUnten + 26) nahLoesen()
    else {
      const anteil = Math.min(1, (frisch ? dt : 16) / 45)
      for (const p of pendel) {
        const bx = p.x + Math.sin(p.w) * p.laenge
        const by = p.y + Math.cos(p.w) * p.laenge
        const dx = e.clientX - bx
        const dy = e.clientY - by
        const reich = p.breite + 12
        const nah = Math.abs(dx) < reich + 10 && dy > -p.laenge - 12 && dy < p.breite + 22
        if (nah !== p.nah) {
          p.nah = nah
          if (nah) p.el.setAttribute("data-nah", "")
          else p.el.removeAttribute("data-nah")
        }
        if (Math.abs(dx) < reich && dy > -p.laenge - 6 && dy < p.breite + 14) {
          fasse(p)
          const naehe = 1 - Math.abs(dx) / reich
          // Die Maus nimmt den Anhänger mit: Seine Geschwindigkeit nähert sich der der Maus
          const ziel = begrenze(vx / Math.max(p.laenge, 16), -5.5, 5.5)
          p.v += (ziel - p.v) * anteil * naehe
          // Fährt sie von oben oder unten hindurch, weicht er zur Seite aus
          p.v += begrenze((-Math.sign(dx || 1) * Math.abs(vy)) / 380, -1.4, 1.4) * anteil * naehe
          wecken()
        } else if (Math.abs(dx) < WIND && Math.abs(vx) > 60) {
          // Fahrtwind: Was in der Nähe hängt, wiegt sich leicht mit, auch wenn die Maus es nicht berührt
          fasse(p)
          p.v += begrenze(vx / 1100, -0.6, 0.6) * anteil * (1 - Math.abs(dx) / WIND) * 0.5
          wecken()
        }
      }
    }

    if (teile.length) {
      zeiger = { x: e.clientX, y: e.clientY }
      if (!wetterBild) wetterBild = requestAnimationFrame(ausweichen)
      window.clearTimeout(wetterRuhe)
      wetterRuhe = window.setTimeout(() => {
        zeiger = null
        for (const t of teile) t.style.translate = ""
      }, 1300)
    }
  }

  const getippt = (e: PointerEvent) => {
    if (e.pointerType !== "touch" || e.clientY > bandUnten + 40) return
    for (const p of pendel) {
      const dx = p.x - e.clientX
      if (Math.abs(dx) >= 80) continue
      fasse(p)
      p.v += Math.sign(dx || 1) * 3.2 * (1 - Math.abs(dx) / 80)
    }
    wecken()
  }

  const gerollt = () => {
    const y = window.scrollY
    const d = y - rollY
    rollY = y
    if (!d || !pendel.length) return
    const stoss = begrenze(d * 0.016, -0.9, 0.9)
    pendel.forEach((p, i) => {
      fasse(p)
      // Nicht alle gleich stark: sonst sähe es aus wie ein Brett
      p.v = begrenze(p.v + stoss * (0.55 + 0.45 * ((i * 7) % 5) / 4), -2.4, 2.4)
    })
    wecken()
  }

  const verlassen = () => nahLoesen()

  // ----- Windstoß: alle 12 bis 24 Sekunden, nur wenn die Seite zu sehen ist -----

  const wehen = () => {
    windUhr = window.setTimeout(wehen, 12000 + Math.random() * 12000)
    if (document.hidden || pendel.length < 3) return
    // Meist kommt er von links (wie die Schrift läuft), manchmal von rechts
    const richtung = Math.random() < 0.7 ? 1 : -1
    const von = richtung > 0 ? pendel[0].x - 24 : pendel[pendel.length - 1].x + 24
    // So schnell wandert die Welle (Pixel je Sekunde)
    const tempo = 520 + Math.random() * 380
    const staerke = 0.7 + Math.random() * 0.5
    // Erst für jeden ausrechnen, wann die Welle ihn erreicht und wie er dann ausschwingt
    const plan: { p: Pendel; a: number; abkling: number; takt: number; verzug: number; dauer: number }[] = []
    for (const p of pendel) {
      // Wen die Maus gerade bewegt oder wer noch vom letzten Stoß schwingt, bleibt, wie er ist
      if (p.w || p.v || fluege.has(p.el)) continue
      // Ausschlag: jeder etwas anders, aber nie weiter, als neben ihm Platz ist
      const a = Math.min(p.wind * staerke * (0.7 + 0.6 * Math.random()), p.links, p.rechts)
      const abkling = DAEMPFUNG * p.omega
      const takt = p.omega * Math.sqrt(1 - DAEMPFUNG * DAEMPFUNG)
      // So lange, bis vom Ausschwingen nichts mehr zu sehen ist
      const dauer = begrenze(Math.log(Math.max(a / p.ruhe, 2)) / abkling, 0.8, 6)
      plan.push({ p, a: richtung * a, abkling, takt, verzug: Math.abs(p.x - von) / tempo, dauer })
    }
    // Alle Animationen eines Windstoßes beginnen und enden im selben Bild, das Warten auf die Welle und die Ruhe danach
    // stehen als Keyframes darin. So hat der Hauptfaden nur zweimal zu tun. Mit `delay` und einzelnen Enden sah er
    // dagegen in jedem Bild nach (gemessen: 156 statt 8 Stil-Läufe für einen Windstoß).
    const gesamt = Math.max(0, ...plan.map((e) => e.verzug + e.dauer))
    for (const { p, a, abkling, takt, verzug, dauer } of plan) {
      const schritte = Math.ceil(dauer / 0.04)
      const bilder: Keyframe[] = [{ transform: "rotate(0deg)", offset: 0 }]
      for (let i = 0; i <= schritte; i++) {
        const t = (i / schritte) * dauer
        const w = i === 0 || i === schritte ? 0 : a * Math.exp(-abkling * t) * Math.sin(takt * t)
        bilder.push({ transform: `rotate(${(-w * 57.2958).toFixed(2)}deg)`, offset: Math.min(1, (verzug + t) / gesamt) })
      }
      bilder.push({ transform: "rotate(0deg)", offset: 1 })
      const el = p.el
      const flug: Flug = { animation: el.animate(bilder, { duration: gesamt * 1000, easing: "linear" }), verzug: verzug * 1000, dauer, a, abkling, takt }
      fluege.set(el, flug)
      const fertig = () => {
        if (fluege.get(el) === flug) fluege.delete(el)
      }
      flug.animation.onfinish = fertig
      flug.animation.oncancel = fertig
    }
  }
  windUhr = window.setTimeout(wehen, 6000 + Math.random() * 3000)

  // ----- Wetter: Teile in der Nähe der Maus weichen aus -----

  const ausweichen = () => {
    wetterBild = 0
    const z = zeiger
    if (!z) return
    const RADIUS = 86
    // Erst alles messen, dann schreiben (sonst müsste der Browser nach jedem Teil neu rechnen)
    // Gemessen wird das fallende Teil innen, verschoben das ruhende Element außen herum
    const lagen = teile.map((t) => (t.firstElementChild ?? t).getBoundingClientRect())
    teile.forEach((t, i) => {
      const r = lagen[i]
      const dx = r.left + r.width / 2 - z.x
      const dy = r.top + r.height / 2 - z.y
      const abstand = Math.hypot(dx, dy)
      const weg = abstand < RADIUS && abstand > 0.5 ? `${((dx / abstand) * (1 - abstand / RADIUS) * 46).toFixed(1)}px ${((dy / abstand) * (1 - abstand / RADIUS) * 34).toFixed(1)}px` : ""
      if (t.style.translate !== weg) t.style.translate = weg
    })
  }

  window.addEventListener("pointermove", bewegt, { passive: true })
  window.addEventListener("pointerdown", getippt, { passive: true })
  window.addEventListener("scroll", gerollt, { passive: true })
  document.documentElement.addEventListener("pointerleave", verlassen)

  return {
    setze(liste, unten) {
      const alt = new Map(pendel.map((p) => [p.id, p]))
      bandUnten = unten
      pendel = liste.map((a) => {
        const vorher = alt.get(a.id)
        // Lange Pendel schwingen langsamer (wie in echt), kurze schneller
        const hertz = begrenze(1.95 - a.laenge / 58, 0.95, 1.8)
        const omega = 2 * Math.PI * hertz
        const p: Pendel = {
          ...a,
          w: vorher?.w ?? 0,
          v: vorher?.v ?? 0,
          k: omega * omega,
          d: 2 * DAEMPFUNG * omega,
          nah: false,
          frisch: vorher?.frisch ?? 0,
          omega,
          // Ruhig, sobald die Spitze weniger als rund 0,3 Pixel ausschlägt: Das sieht niemand, und gerechnet wird nicht mehr
          ruhe: begrenze(0.15 / Math.max(a.laenge, 1), 0.003, 0.02),
        }
        if (vorher?.nah && vorher.el !== a.el) vorher.el.removeAttribute("data-nah")
        return p
      })
      // Von links nach rechts: So sind Nachbarn in der Liste auch Nachbarn an der Schnur (das Schmuckstück hängt ganz rechts)
      pendel.sort((a, b) => a.x - b.x)
      // Anhänger, die es nicht mehr gibt, schwingen auch nicht mehr
      for (const el of fluege.keys()) if (!el.isConnected) fluege.delete(el)
      if (pendel.some((p) => p.w || p.v)) wecken()
    },
    setzeWetter(ebene) {
      for (const t of teile) t.style.translate = ""
      teile = ebene ? Array.from(ebene.querySelectorAll<HTMLElement>("[data-weicht]")) : []
    },
    anstossen(staerke) {
      pendel.forEach((p, i) => {
        fasse(p)
        p.v += staerke * (i % 2 ? -1 : 1) * (0.6 + ((i * 5) % 4) / 5)
      })
      if (pendel.length) wecken()
    },
    ende() {
      window.removeEventListener("pointermove", bewegt)
      window.removeEventListener("pointerdown", getippt)
      window.removeEventListener("scroll", gerollt)
      document.documentElement.removeEventListener("pointerleave", verlassen)
      cancelAnimationFrame(bild)
      cancelAnimationFrame(wetterBild)
      window.clearTimeout(wetterRuhe)
      window.clearTimeout(windUhr)
      for (const f of fluege.values()) f.animation.cancel()
      fluege.clear()
      for (const p of pendel) {
        p.el.style.transform = ""
        p.el.removeAttribute("data-nah")
      }
      for (const t of teile) t.style.translate = ""
      pendel = []
      teile = []
    },
  }
}
// ===== KI ENDE: Bewegung der Dekoration (ganze Datei) =====
