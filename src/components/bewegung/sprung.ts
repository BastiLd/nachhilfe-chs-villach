// ===== KI START: Sprünge gleiten, das Ziel leuchtet auf (ganze Datei) =====
// Ein Sprung innerhalb der Seite (Sprungmarke wie „Mein Konto“, Inhaltsverzeichnis, „nach oben“) teleportiert nicht mehr:
// Die Seite gleitet hin, und das Ziel leuchtet kurz auf, damit man sieht, wo man gelandet ist. Wer von einer anderen
// Seite direkt an eine Stelle kommt (…/profil#daten), sieht sie ebenfalls aufleuchten.
//
//  - Die Adresse bekommt die Marke wie beim normalen Sprung (zurück und vor gehen weiter), der Fokus folgt dem Ziel.
//  - Mausrad, Taste oder Finger brechen das Gleiten sofort ab: Die Seite gehört dem Menschen.
//  - Rückt unterwegs etwas nach (Inhalt blendet ein, ein Bild lädt), wird das Ziel bei jedem Bild neu angepeilt.
//  - „Weniger Bewegung“: Es wird gesprungen wie bisher, das Ziel bekommt nur einen ruhigen Rahmen.
//  - Das Aufleuchten selbst steht in globals.css bei [data-angekommen].

import { wenigerBewegung } from "@/components/bewegung/feder"
import { ohneSchraegstrich } from "@/hooks/use-pfad"

/** Abstand zum oberen Rand, wenn das Ziel selbst keinen nennt (scroll-mt-…): Höhe der Kopfzeile plus etwas Luft */
const ABSTAND = 88
/** Abstand zum unteren Rand: Am Handy liegt dort die Leiste mit dem Hauptknopf über der Seite */
const abstandUnten = () => (window.matchMedia("(max-width: 767px)").matches ? 104 : 24)

/** Liegt das Element in einem eigenen Rollbereich (einem Fenster über der Seite)? Dort kennt nur der Browser den Weg. */
function rolltFuerSich(el: Element) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const rollen = getComputedStyle(p).overflowY
    if ((rollen === "auto" || rollen === "scroll") && p.scrollHeight > p.clientHeight + 1) return true
  }
  return false
}

let lauf = 0
let abbruch: (() => void) | null = null

const ganzUnten = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

function ortVon(ziel: Element | number) {
  if (typeof ziel === "number") return ziel
  const rand = Number.parseFloat(getComputedStyle(ziel).scrollMarginTop) || ABSTAND
  return ziel.getBoundingClientRect().top + window.scrollY - rand
}

/**
 * Gleitet zu einer Stelle der Seite (Element oder Abstand von oben in px). `fertig` läuft, wenn die Seite steht,
 * auch wenn sie schon dort war. Nach einem Abbruch durch den Menschen läuft es nicht.
 */
export function gleiteZu(ziel: Element | number, fertig?: () => void) {
  abbruch?.()
  const start = window.scrollY
  const wohin = () => Math.min(Math.max(0, ortVon(ziel)), ganzUnten())
  const weg = wohin() - start
  if (wenigerBewegung() || Math.abs(weg) < 2) {
    if (Math.abs(weg) >= 2) window.scrollTo({ top: wohin(), behavior: "instant" })
    fertig?.()
    return
  }
  // Weite Wege dauern länger, aber nie so lang, dass man wartet
  const dauer = Math.min(1100, 420 + Math.abs(weg) * 0.25)
  const nr = ++lauf
  let zuletzt = 0
  let zeit = 0
  const ereignisse = ["wheel", "touchstart", "keydown", "pointerdown"] as const
  const ende = () => {
    for (const art of ereignisse) window.removeEventListener(art, stopp, { capture: true })
    abbruch = null
  }
  const stopp = () => {
    lauf++
    ende()
  }
  abbruch = stopp
  for (const art of ereignisse) window.addEventListener(art, stopp, { capture: true, passive: true })

  const schritt = (jetzt: number) => {
    if (nr !== lauf) return
    // Die Uhr zählt Bilder, nicht Sekunden: Stockt die Seite kurz (sie zeichnet gerade etwas Großes), holt das Gleiten
    // den Rückstand nicht mit einem Satz auf. Sie beginnt beim ersten Bild, also erst, wenn der Klick verarbeitet ist.
    if (zuletzt) zeit += Math.min(jetzt - zuletzt, 34)
    zuletzt = jetzt
    const t = Math.min(1, zeit / dauer)
    // Sanft anfahren, zügig laufen, lang und weich ausrollen
    const anteil = 1 - Math.pow(1 - t * t, 3)
    window.scrollTo({ top: start + (wohin() - start) * anteil, behavior: "instant" })
    if (t < 1) requestAnimationFrame(schritt)
    else {
      ende()
      fertig?.()
    }
  }
  requestAnimationFrame(schritt)
}

const FLAECHE = ".rounded-card, .rounded-tile, .rounded-band"
/** Uhr je Ziel, die das Aufleuchten in jedem Fall wieder abräumt */
const raeumtAb = new WeakMap<HTMLElement, number>()

/** Das Ziel leuchtet kurz auf (Rahmen läuft nach außen, Licht fällt darauf). Mehrmals hintereinander beginnt es neu. */
export function leuchte(marke: HTMLElement) {
  // Der ganze Inhalt der Seite ist kein Ziel, das man zeigen müsste (Sprung „Zum Inhalt“)
  if (marke.matches("main, body, [data-ohne-leuchten]")) return
  // Die Marke sitzt oft an einer unsichtbaren Hülle um genau eine Karte: Dann leuchtet die Karte, mit ihren runden Ecken
  const kind = marke.children.length === 1 ? marke.firstElementChild : null
  const ziel = !marke.matches(FLAECHE) && kind instanceof HTMLElement && kind.matches(FLAECHE) ? kind : marke
  ziel.removeAttribute("data-angekommen")
  // Neu zeichnen lassen, sonst beginnt dieselbe Animation nicht von vorn
  void ziel.offsetWidth
  ziel.setAttribute("data-angekommen", "")
  const fertig = (e: AnimationEvent) => {
    if (e.target !== ziel || !e.animationName.startsWith("angekommen")) return
    ziel.removeAttribute("data-angekommen")
    ziel.removeEventListener("animationend", fertig)
  }
  ziel.addEventListener("animationend", fertig)
  // Läuft die Animation nie zu Ende (das Ziel wird ausgeblendet), bliebe das Merkmal stehen und leuchtete später
  window.clearTimeout(raeumtAb.get(ziel))
  raeumtAb.set(
    ziel,
    window.setTimeout(() => {
      ziel.removeAttribute("data-angekommen")
      ziel.removeEventListener("animationend", fertig)
    }, 2200)
  )
}

/**
 * Rollt weich zu einem Element, das nicht ganz zu sehen ist (in die Mitte des Fensters), und lässt es aufleuchten.
 * Für Stellen, an die ein Knopf führt: die wieder eingeblendete Kachel, der geöffnete Chat, die erste Fehlermeldung.
 */
export function zeige(ziel: HTMLElement | null | undefined) {
  if (!ziel) return
  const r = ziel.getBoundingClientRect()
  const unten = window.innerHeight - abstandUnten()
  const zuSehen = r.top >= ABSTAND && r.bottom <= unten
  if (!zuSehen) {
    const weich = wenigerBewegung() ? "auto" : "smooth"
    // Passt das Ziel nicht ins Fenster, beginnt es unter der Kopfzeile. Sonst steht es in der Mitte.
    if (r.height <= unten - ABSTAND) ziel.scrollIntoView({ block: "center", behavior: weich })
    else if (rolltFuerSich(ziel)) ziel.scrollIntoView({ block: "start", behavior: weich })
    else gleiteZu(ziel)
  }
  // Erst aufleuchten, wenn die Seite fast da ist: Sonst ist es vorbei, bevor man es sieht
  window.setTimeout(() => leuchte(ziel), zuSehen || wenigerBewegung() ? 0 : 380)
}

/**
 * Fokus auf ein Feld oder eine Karte (das erste Feld mit einem Fehler, die Rückseite einer Tutor-Karte), ohne den
 * harten Sprung des Browsers: Die Seite rückt weich nur so weit, bis man das Ziel ganz sieht. Ist es schon zu sehen,
 * bleibt sie stehen, und was man gerade unter der Maus hat, rutscht nicht weg.
 */
export function fokusZeigen(feld: HTMLElement | null | undefined) {
  if (!feld) return
  feld.focus({ preventScroll: true })
  const r = feld.getBoundingClientRect()
  // Über einem Feld steht meist sein Name: etwas mehr Luft nach oben
  const oben = ABSTAND + 24
  const unten = window.innerHeight - abstandUnten()
  // Nach unten nie weiter, als dass der Anfang noch zu sehen ist
  const weg = r.top < oben ? r.top - oben : r.bottom > unten ? Math.min(r.bottom - unten, r.top - oben) : 0
  if (Math.abs(weg) < 2) return
  if (rolltFuerSich(feld)) feld.scrollIntoView({ block: "nearest", behavior: wenigerBewegung() ? "auto" : "smooth" })
  else gleiteZu(window.scrollY + weg)
}

/** Fokus ans Ziel, ohne dass die Seite dabei springt: Die Tabulator-Taste geht dort weiter, wie nach einem normalen Sprung */
function fokusAuf(ziel: HTMLElement) {
  if (ziel.matches("a[href], button, input, textarea, select, summary, [tabindex]")) {
    ziel.focus({ preventScroll: true })
    return
  }
  // Nur für diesen Sprung fokussierbar. Der Rahmen des Browsers bleibt weg: Das Ziel zeigt das Aufleuchten.
  ziel.setAttribute("tabindex", "-1")
  ziel.setAttribute("data-sprungziel", "")
  ziel.focus({ preventScroll: true })
  ziel.addEventListener(
    "blur",
    () => {
      ziel.removeAttribute("tabindex")
      ziel.removeAttribute("data-sprungziel")
    },
    { once: true }
  )
}

const zielVon = (marke: string) => {
  try {
    return marke.length > 1 ? document.getElementById(decodeURIComponent(marke.slice(1))) : null
  } catch {
    return null
  }
}

/** Wann zuletzt im Verlauf geblättert wurde (zurück oder vor) */
let geblaettert = -Infinity
let ersterAufruf = true

/**
 * Die Seite ist da (erster Aufruf oder Wechsel von einer anderen Seite) und die Adresse nennt eine Stelle: Sobald es
 * die Stelle gibt, rückt die Seite genau hin (falls beim Laden noch etwas verrutscht ist) und die Stelle leuchtet auf.
 */
export function angekommen() {
  const erster = ersterAufruf
  ersterAufruf = false
  const marke = window.location.hash
  if (marke.length < 2) return () => {}
  // Zurück, vor oder neu geladen: Der Browser stellt die Stelle wieder her, an der man war. Dort bleibt die Seite.
  const art = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type
  if (performance.now() - geblaettert < 1500 || (erster && art !== undefined && art !== "navigate")) return () => {}
  let versuche = 0
  let uhr = 0
  const suche = () => {
    const ziel = zielVon(marke)
    if (ziel && ziel.offsetParent !== null) {
      // Kurz warten: Erst setzt der Browser die Seite an die Stelle, dann blendet der Inhalt ein
      uhr = window.setTimeout(() => {
        if (window.location.hash !== marke) return
        gleiteZu(ziel, () => leuchte(ziel))
      }, 420)
    } else if (++versuche < 40) uhr = window.setTimeout(suche, 100)
  }
  suche()
  return () => window.clearTimeout(uhr)
}

/** Startet den Lauscher für Sprünge auf derselben Seite. Gibt das Aufräumen zurück. */
export function sprung(): () => void {
  const klick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return
    let url: URL
    try {
      url = new URL(a.href, window.location.href)
    } catch {
      return
    }
    const hier = window.location
    if (url.origin !== hier.origin || ohneSchraegstrich(url.pathname) !== ohneSchraegstrich(hier.pathname) || url.search !== hier.search) return

    if (url.hash.length > 1) {
      const ziel = zielVon(url.hash)
      // Ein Ziel ohne Ort (in einem zugeklappten Bereich) überlässt man dem Browser: Er klappt es auf
      if (!ziel || ziel.getClientRects().length === 0) return
      // Den harten Sprung des Browsers (und von next/link) verhindern, die Adresse selbst nachziehen
      e.preventDefault()
      if (hier.hash !== url.hash) window.history.pushState(null, "", url.hash)
      fokusAuf(ziel)
      gleiteZu(ziel, () => leuchte(ziel))
      return
    }
    // Link auf die Seite, auf der man schon ist (Menü, Leiste): weich nach oben statt eines Rucks
    if (window.scrollY > 8) {
      e.preventDefault()
      if (hier.hash) window.history.pushState(null, "", hier.pathname + hier.search)
      gleiteZu(0)
    }
  }

  // Zurück und vor im Browser oder eine von Hand geänderte Adresse: Der Browser ist schon gesprungen, das Ziel leuchtet
  // auf. (Der eigene Sprung oben löst dieses Ereignis nicht aus: pushState meldet keine neue Marke.)
  const marke = () => {
    const ziel = zielVon(window.location.hash)
    if (ziel) leuchte(ziel)
  }

  const blaettert = () => {
    geblaettert = performance.now()
  }

  window.addEventListener("click", klick, { capture: true })
  window.addEventListener("hashchange", marke)
  window.addEventListener("popstate", blaettert)
  return () => {
    abbruch?.()
    window.removeEventListener("click", klick, { capture: true })
    window.removeEventListener("hashchange", marke)
    window.removeEventListener("popstate", blaettert)
  }
}
// ===== KI ENDE: Sprünge gleiten, das Ziel leuchtet auf (ganze Datei) =====
