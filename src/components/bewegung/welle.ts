// ===== KI START: Seiten blenden von oben nach unten ein (ganze Datei) =====
// Öffnet man eine Seite, kommt ihr Inhalt als Welle: Überschrift, Knöpfe und Karten blenden der Reihe nach von oben nach
// unten ein und setzen sich mit einer weichen Feder. Was weiter unten liegt, wartet und kommt beim Hinscrollen von unten
// nach. Was erst nach einem Klick dazukommt (Filter, „Mehr anzeigen“, neue Einträge), blendet genauso ein.
//
// Was schon da ist und dadurch woanders landet, gleitet an seinen neuen Platz (bewegung/nachruecken.ts).
//
// Die Seiten müssen dafür nichts tun: `sammeln` geht den Seiteninhalt durch, steigt durch reine Rahmen (Raster, Spalten)
// hinunter und nimmt alles, was man als ein Stück sieht (Karte, Überschrift, Knopf, Tabelle).
//
// Wichtig:
//  - Bewegt werden nur die Stücke selbst, nie der Rahmen der Seite: Ein verschobener Rahmen wäre der Bezug für alles,
//    was am Bildschirm klebt (Vollbild-Chat am Handy), und das säße dann kurz falsch.
//  - Alles sind Animationen, die von selbst enden (Web Animations, fill „backwards“). Bleibt etwas hängen, ist der Inhalt
//    trotzdem zu sehen. Nur wartende Stücke unterhalb des Bildschirms sind mit data-wartet wirklich versteckt; beim
//    Drucken zeigt globals.css auch sie.
//  - „Weniger Bewegung“: Es passiert gar nichts, alles steht sofort da.
//  - Wer etwas selbst bewegt (Motion mit eigener Deckkraft), wird in Ruhe gelassen. Ganz ausnehmen: data-ohne-welle.

import { feder, wenigerBewegung } from "@/components/bewegung/feder"
import { nachruecker } from "@/components/bewegung/nachruecken"
import { AUSSEHEN_MERKMAL, ERSTBESUCH, LOKAL } from "@/lib/start-skript"

const WARTET = "data-wartet"
/** Macht nie mit, auch der Inhalt nicht (Chatverläufe wachsen ständig, das Ziel der gleitenden Markierung ist unsichtbar) */
const AUSSEN_VOR = "[data-ohne-welle], [data-gleit], [role='log'], script, style, template"
/** Immer ein Stück, auch ohne eigene Fläche: Hier wird nicht weiter hineingeschaut */
const GANZ = "p, h1, h2, h3, h4, h5, h6, a, button, label, input, select, textarea, table, details, svg, img, video, canvas, iframe, pre, blockquote, dl, [data-ein-stueck]"
const TIEFSTENS = 9
/** Höchstens so viele Stücke auf einmal: Mehr sieht man nicht einzeln, und jedes kostet eine eigene Ebene */
const HOECHSTENS = 70

type Stueck = { el: HTMLElement; kasten: DOMRect; /** hat eine eigene Fläche */ karte: boolean }
type Richtung = "oben" | "unten"

const durchsichtig = (farbe: string) => farbe === "transparent" || /[,/]\s*0(\.0+)?\s*\)$/.test(farbe)

/** Eigene Fläche: Hintergrund, Rand, Schatten oder abgeschnittener Inhalt */
function hatFlaeche(cs: CSSStyleDeclaration) {
  if (cs.backgroundImage !== "none" || cs.boxShadow !== "none" || !durchsichtig(cs.backgroundColor)) return true
  return (["Top", "Right", "Bottom", "Left"] as const).some((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none" && !durchsichtig(cs[`border${s}Color`]))
}

/** Nur ein Rahmen um andere Stücke? Dann werden die Kinder einzeln genommen. */
function istRahmen(el: HTMLElement, cs: CSSStyleDeclaration, kasten: DOMRect) {
  if (!el.childElementCount || el.matches(GANZ) || !/^(block|flex|grid|flow-root|list-item)$/.test(cs.display)) return false
  // Niedrige Zeilen (Filter, Schilder) kommen als Ganzes
  if (kasten.height < 52) return false
  if (cs.overflowX !== "visible" || cs.transform !== "none" || cs.perspective !== "none" || cs.transformStyle === "preserve-3d" || Number(cs.opacity) < 1) return false
  for (const k of el.childNodes) if (k.nodeType === Node.TEXT_NODE && k.textContent?.trim()) return false
  for (const k of el.children) if (getComputedStyle(k).display.startsWith("inline")) return false
  return true
}

/** Alle Stücke ab hier, in der Reihenfolge des Dokuments. `innen`: Das Element selbst zählt nicht, nur sein Inhalt. */
function sammeln(start: Element, innen = false): Stueck[] {
  const liste: Stueck[] = []
  const geh = (el: Element, tiefe: number) => {
    if (!(el instanceof HTMLElement) || el.matches(AUSSEN_VOR)) return
    const cs = getComputedStyle(el)
    if (cs.display === "none" || cs.position === "fixed") return
    if (cs.display === "contents") {
      for (const k of el.children) geh(k, tiefe)
      return
    }
    if (cs.display === "inline") return
    // Motion steht am Anfang einer eigenen Animation: nicht dazwischenfunken
    if (el.style.opacity !== "" && Number(el.style.opacity) < 1) return
    const kasten = el.getBoundingClientRect()
    if (kasten.width < 2 || kasten.height < 2) return
    const karte = hatFlaeche(cs)
    if (!karte && tiefe < TIEFSTENS && istRahmen(el, cs, kasten)) for (const k of el.children) geh(k, tiefe + 1)
    else liste.push({ el, kasten, karte })
  }
  if (innen) for (const k of start.children) geh(k, 0)
  else geh(start, 0)
  return liste
}

// ---------------------------------------------------------------------------
// Auftritt eines Stücks
// ---------------------------------------------------------------------------

/** Wann ein Stück auftritt (performance.now); Infinity: wartet noch unter dem Bildschirm */
const auftritte = new WeakMap<Element, number>()
type Anmeldung = { el: HTMLElement; los: (ms: number) => void }
const angemeldet = new Set<Anmeldung>()
/** Kleine Bewegungen, die sich in globals.css nach --welle richten */
const KLEINES = ".waechst, .faellt-ein, .blendet-ein, .springt-auf, .schnellt-heraus, .zeichnet-sich, .ring-stueck, [data-schild], [data-guckt]"

function auftreten({ el, karte }: Stueck, ms: number, aus: Richtung, klein = false) {
  auftritte.set(el, performance.now() + ms)
  // Kleine Bewegungen im Stück (Symbole, Balken, Linien) richten sich in globals.css nach diesem Wert. Nur wo es welche
  // gibt: Der Wert vererbt sich, der Browser müsste sonst jede Figur mit ihren 200 Teilen neu berechnen.
  if (el.matches(KLEINES) || el.querySelector(KLEINES)) {
    el.style.setProperty("--welle", `${Math.round(ms)}ms`)
    // Danach wieder weg: Was später in der Karte neu dazukommt (Tabelle statt Diagramm), soll nicht noch einmal warten
    window.setTimeout(() => el.style.removeProperty("--welle"), ms + 2600)
  }
  el.removeAttribute(WARTET)
  const weg = klein ? 8 : karte ? 18 : 12
  const y = aus === "oben" ? -weg : weg * 1.5
  el.animate([{ opacity: 0, offset: 0 }], { duration: 420, delay: ms, fill: "backwards", easing: "cubic-bezier(0.3, 0, 0.3, 1)" })
  el.animate(
    [
      { transform: `translateY(${y}px)${karte && !klein ? " scale(0.97)" : ""}`, offset: 0 },
      { transform: "none", offset: 1 },
    ],
    // „add“: Eine eigene Lage des Elements (gekippte Karte) bleibt erhalten
    { duration: 760, delay: ms, fill: "backwards", easing: feder("feder-weich"), composite: "add" }
  )
  for (const a of [...angemeldet]) {
    if (!el.contains(a.el)) continue
    angemeldet.delete(a)
    a.los(ms)
  }
}

/**
 * Ruft `los` auf, sobald das Element wirklich auftritt, mit der Verzögerung in ms (für Zahlen, die hochzählen).
 * `null`: Es war schon zu sehen (Seite kam fertig vom Server), dann soll nichts mehr anlaufen.
 * Nur in Effekten aufrufen; gibt das Aufräumen zurück.
 */
export function beimAuftritt(el: HTMLElement, los: (ms: number | null) => void): () => void {
  const eintrag: Anmeldung = { el, los }
  let zu = false
  let sicht: IntersectionObserver | null = null
  const schau = () => {
    if (zu) return
    for (let e: HTMLElement | null = el; e; e = e.parentElement) {
      const wann = auftritte.get(e)
      if (wann === undefined) continue
      if (wann === Infinity) angemeldet.add(eintrag)
      else los(Math.max(0, wann - performance.now()))
      return
    }
    // Kein Teil einer Welle: in einem Fenster (gleich anfangen, sobald es zu sehen ist) oder schon länger da
    if (el.closest("[data-seite][data-html]")) return los(null)
    sicht = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      sicht?.disconnect()
      los(0)
    })
    sicht.observe(el)
  }
  // Zwei Schritte später: Aus einem Layout-Effekt gerufen, legt erst danach die Welle der Seite fest, wann was auftritt
  queueMicrotask(() => queueMicrotask(() => wennAufgedeckt(schau)))
  return () => {
    zu = true
    sicht?.disconnect()
    angemeldet.delete(eintrag)
  }
}

// ---------------------------------------------------------------------------
// Verdeckter Inhalt beim Laden (siehe shell/erst-besuch.tsx)
// ---------------------------------------------------------------------------

const DECKEN = [LOKAL, AUSSEHEN_MERKMAL, ERSTBESUCH]
const verdeckt = () => DECKEN.some((m) => document.documentElement.hasAttribute(m))

/** Sofort, oder sobald nichts mehr den Inhalt verdeckt: noch bevor der Browser ihn das erste Mal zeichnet */
function wennAufgedeckt(los: () => void) {
  if (!verdeckt()) return los()
  const waechter = new MutationObserver(() => {
    if (verdeckt()) return
    waechter.disconnect()
    los()
  })
  waechter.observe(document.documentElement, { attributes: true, attributeFilter: DECKEN })
}

// ---------------------------------------------------------------------------
// Die Welle
// ---------------------------------------------------------------------------

/** So viel Inhalt einer Karte wird höchstens einzeln verfolgt (lange Listen) */
const INNEN = 150

/**
 * Startet die Welle für eine Seite und bleibt dran, solange sie offen ist. Gibt das Aufräumen zurück.
 * `fenster`: für Dialoge und Blätter. Deren Auftritt macht globals.css, hier geht es nur um das, was sich danach ändert.
 */
export function welle(seite: HTMLElement, { fenster = false } = {}): () => void {
  if (wenigerBewegung()) return () => {}
  const wartend = new Map<Element, Stueck>()
  let zu = false

  /** Alle Stücke der Seite, damit sie bei Änderungen weich nachrücken können */
  const bekannt = new Map<HTMLElement, { karte: boolean }>()
  let durchgesehen = false
  const kennen = (s: Stueck) => bekannt.set(s.el, { karte: s.karte && !s.el.matches(GANZ) })
  const hoch = (s: Stueck) => s.karte && s.kasten.height >= 200 && !s.el.matches(GANZ)
  const alleStuecke = () => {
    if (!durchgesehen) {
      // Die Seite kam fertig vom Server (oder es ist ein Fenster): Bisher hat sie noch niemand durchgesehen
      durchgesehen = true
      if (fenster) bekannt.set(seite, { karte: true })
      for (const s of sammeln(seite, true)) {
        kennen(s)
        if (hoch(s)) sammeln(s.el, true).slice(0, INNEN).forEach(kennen)
      }
    }
    for (const el of bekannt.keys()) if (!el.isConnected) bekannt.delete(el)
    return bekannt
  }
  const rueckt = nachruecker(seite, alleStuecke, fenster)

  /** Hohe Karten: Auch ihr Inhalt kommt der Reihe nach, sonst erschiene ein langer Kasten auf einen Schlag */
  const innenleben = (s: Stueck, ms: number, aus: Richtung) => {
    if (!hoch(s)) return
    const alle = sammeln(s.el, true).slice(0, INNEN)
    alle.forEach(kennen)
    const rest = alle.filter((k) => k.kasten.top < window.innerHeight && k.kasten.bottom > 0).slice(0, 40)
    for (const k of rest) auftreten(k, ms + 70 + Math.min(1, Math.max(0, k.kasten.top - s.kasten.top) / window.innerHeight) * 340, aus, true)
  }

  const sicht = new IntersectionObserver(
    (eintraege) => {
      const da = eintraege
        .filter((e) => e.isIntersecting && wartend.has(e.target))
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      da.forEach((e, i) => {
        const s = { ...wartend.get(e.target)!, kasten: e.boundingClientRect }
        wartend.delete(e.target)
        sicht.unobserve(e.target)
        const ms = Math.min(i, 6) * 55
        auftreten(s, ms, "unten")
        innenleben(s, ms, "unten")
      })
    },
    // Ein Stück weit im Bild, damit man das Erscheinen auch sieht
    { rootMargin: "0px 0px -24px 0px" }
  )

  /** `dauer`: So lange braucht die Welle vom obersten bis zum untersten Stück am Bildschirm */
  const behandeln = (stuecke: Stueck[], dauer: number) => {
    const hoehe = window.innerHeight
    stuecke.forEach(kennen)
    const imBild = stuecke.filter((s) => s.kasten.bottom > 0 && s.kasten.top < hoehe)
    const oben = Math.min(...imBild.map((s) => Math.max(0, s.kasten.top)))
    const links = Math.min(...imBild.map((s) => s.kasten.left))
    imBild.slice(0, HOECHSTENS).forEach((s) => {
      const ms = (Math.max(0, s.kasten.top - oben) / hoehe) * dauer + (Math.max(0, s.kasten.left - links) / window.innerWidth) * dauer * 0.3
      auftreten(s, ms, "oben")
      innenleben(s, ms, "oben")
    })
    for (const s of stuecke) {
      if (s.kasten.top < hoehe) continue
      s.el.setAttribute(WARTET, "")
      auftritte.set(s.el, Infinity)
      wartend.set(s.el, s)
      sicht.observe(s.el)
    }
  }

  // Alles, was später dazukommt. Verschobene Einträge (umsortierte Listen) sind nicht neu.
  const waechter = new MutationObserver((alle) => {
    const eintraege = alle.filter((e) => !(e.target as Element).closest?.(AUSSEN_VOR))
    const zaehlt = (n: Node): n is HTMLElement => n instanceof HTMLElement && !n.matches(AUSSEN_VOR)
    const weg = new Set<Node>(eintraege.flatMap((e) => [...e.removedNodes]))
    const neu = new Set<HTMLElement>()
    for (const e of eintraege) for (const n of e.addedNodes) if (zaehlt(n) && n.isConnected && !weg.has(n)) neu.add(n)
    const entfernt = [...weg].filter(zaehlt)
    if (neu.size || entfernt.length) rueckt.geaendert(entfernt.filter((n) => !n.isConnected))
    const stuecke = [...neu].filter((n) => !n.parentElement?.closest(`[${WARTET}]`)).flatMap((n) => sammeln(n))
    if (stuecke.length) behandeln(stuecke, 260)
  })

  // Kam die Seite fertig vom Server und war schon zu sehen, hat sie globals.css bereits eingeblendet (data-html).
  // Dann nichts mehr verstecken, nur noch auf Neues achten. Zu sehen ist sie auch, wenn JavaScript so spät kommt, dass
  // die Abdeckung von selbst weggegangen ist (Sicherheitsnetz in globals.css): Auch dann nicht noch einmal einblenden.
  const schonGezeigt = fenster || (seite.hasAttribute("data-html") && getComputedStyle(seite).visibility === "visible")
  if (schonGezeigt && verdeckt()) seite.removeAttribute("data-html")
  const los = () => {
    if (zu) return
    if (!schonGezeigt) {
      seite.removeAttribute("data-html")
      durchgesehen = true
      behandeln(sammeln(seite, true), 440)
    }
    waechter.observe(seite, { childList: true, subtree: true })
  }
  // Nach allen Layout-Effekten (auch Next, das vorher nach oben scrollt), aber noch vor dem Zeichnen
  queueMicrotask(() => wennAufgedeckt(los))

  return () => {
    zu = true
    rueckt.ende()
    waechter.disconnect()
    sicht.disconnect()
    for (const el of wartend.keys()) el.removeAttribute(WARTET)
  }
}
// ===== KI ENDE: Seiten blenden von oben nach unten ein (ganze Datei) =====
