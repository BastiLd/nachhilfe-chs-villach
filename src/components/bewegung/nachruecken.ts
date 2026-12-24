// ===== KI START: Alles rückt weich nach (ganze Datei) =====
// Ändert sich auf einer Seite etwas durch eine Bedienung (Eintrag weg, Filter gewechselt, Bereich aufgeklappt, Fehler
// unter einem Feld), springt sonst alles darunter an seinen neuen Platz. Hier gleitet es:
//  - Karten wachsen und schrumpfen mit einer weichen Feder. Was darunter steht, wird dabei von selbst mitgeschoben.
//  - Alles andere, was danach woanders steht, läuft vom alten Platz zum neuen.
//  - Was wegfällt, blendet kurz aus (eine Kopie an der alten Stelle, das Original ist schon weg).
//
// So geht es: Bei jeder Bedienung (Klick, Taste, Eingabe) wird gemerkt, wo alles steht. Ändert React danach die Seite,
// wird noch vor dem Zeichnen verglichen. Ohne Bedienung passiert nichts, Daten im Hintergrund bewegen also keine Karten.
// Gerechnet wird mit offsetTop & Co.: Laufende Verschiebungen (Welle, Neigen, Drücken) stören dabei nicht.
// Listen, die Motion selbst bewegt (`layout`), erkennt man an ihrem eigenen transform: Die bleiben in Ruhe.
// Dasselbe gilt in Fenstern und Blättern (components/ui/dialog.tsx, sheet.tsx): Auch sie wachsen und schrumpfen weich.

import { feder } from "@/components/bewegung/feder"
import { kopieVon } from "@/components/bewegung/kopie"

/** Lage im Dokument, ohne transform */
type Ort = { x: number; y: number; b: number; h: number }

/** So lange nach einer Bedienung gilt eine Änderung als ihre Folge (auch was erst nach einem Ausblenden verschwindet) */
const GUELTIG = 900
const DAUER = 640
/** Mehr Abschiede auf einmal sieht man nicht einzeln */
const KOPIEN = 12

function ortVon(el: HTMLElement): Ort {
  let x = 0
  let y = 0
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft
    y += e.offsetTop
  }
  return { x, y, b: el.offsetWidth, h: el.offsetHeight }
}

/** Bewegt Motion dieses Element gerade? (Das Neigen zur Maus schreibt auch ein transform, zählt aber nicht.) */
const vonMotion = (el: HTMLElement) => {
  const t = el.style.transform
  return t !== "" && t !== "none" && !t.startsWith("perspective(900px)")
}

function tiefe(el: Element) {
  let n = 0
  for (let e = el.parentElement; e; e = e.parentElement) n++
  return n
}

export type Nachruecker = {
  /** Nach einer Änderung der Seite aufrufen (vor dem Zeichnen), mit allem, was entfernt wurde */
  geaendert: (entfernt: HTMLElement[]) => void
  ende: () => void
}

/**
 * @param bereich Seite oder Fenster, um das es geht
 * @param stuecke liefert alle Stücke, die sich bewegen dürfen; `karte`: hat eine eigene Fläche und wächst weich
 * @param fenster Der Bereich ist ein Fenster: Es klebt am Bildschirm, darum zählt der Rollstand der Seite nicht
 */
export function nachruecker(bereich: HTMLElement, stuecke: () => Map<HTMLElement, { karte: boolean }>, fenster = false): Nachruecker {
  let vorher: Map<HTMLElement, Ort> | null = null
  let rollstand = 0
  let bis = 0
  let bild = 0
  const hoehen = new WeakMap<HTMLElement, Animation>()
  /** Der leere Rest, der unten gerade zusammengeht: seine Animation, das eigene Polster des Bereichs und die Höhe der Seite, auf die er zuläuft */
  let polster: { lauf: Animation; basis: number; fluss: number } | null = null
  const imBild = (o: Ort) => fenster || (o.y + o.h > window.scrollY - 80 && o.y < window.scrollY + window.innerHeight + 80)

  const merke = () => {
    vorher = new Map()
    for (const el of stuecke().keys()) if (el.isConnected && el.offsetWidth) vorher.set(el, ortVon(el))
    rollstand = window.scrollY
  }
  const bedient = () => {
    // Verborgene Seite (Next hält alte Seiten bereit)
    if (!bereich.offsetWidth) return
    bis = performance.now() + GUELTIG
    merke()
  }
  /** Solange noch etwas nachkommen kann (Ausblenden zu Ende, Karte wächst noch), den Stand in jedem Bild auffrischen */
  const frische = () => {
    bild = 0
    if (performance.now() > bis) return
    merke()
    bild = requestAnimationFrame(frische)
  }

  /** Karten: von der alten zur neuen Höhe. Innen zuerst, denn eine wachsende Karte schiebt ihren Rahmen von selbst mit. */
  const wachsen = (alt: Map<HTMLElement, Ort>) => {
    const alle = stuecke()
    const geaendert = [...alt]
      .filter(([el, a]) => alle.get(el)?.karte && el.isConnected && (hoehen.has(el) || Math.abs(el.offsetHeight - a.h) > 6))
      .filter(([el]) => !vonMotion(el) && !el.querySelector("[data-weiche-hoehe]"))
      .sort(([a], [b]) => tiefe(b) - tiefe(a))
      .slice(0, 12)
    for (const [el, a] of geaendert) {
      const laeuft = hoehen.get(el)
      const von = laeuft ? el.offsetHeight : a.h
      laeuft?.cancel()
      const nach = el.offsetHeight
      if (!nach || Math.abs(nach - von) <= 6 || !imBild(a)) continue
      // Unterwegs ragt der Inhalt über die Karte hinaus: abschneiden. Was selbst scrollt, schneidet schon ab und verlöre sonst seine Stelle.
      const rest = getComputedStyle(el).overflowY === "visible" ? { overflowY: "clip" } : {}
      const lauf = el.animate([{ height: `${von}px`, ...rest }, { height: `${nach}px`, ...rest }], { duration: DAUER, easing: feder("feder-weich") })
      hoehen.set(el, lauf)
      lauf.onfinish = lauf.oncancel = () => {
        if (hoehen.get(el) === lauf) hoehen.delete(el)
      }
    }
  }

  const gleiten = (alt: Map<HTMLElement, Ort>, altRoll: number) => {
    const neu = new Map<HTMLElement, Ort>()
    for (const el of alt.keys()) if (el.isConnected && el.offsetWidth) neu.set(el, ortVon(el))

    // Verschiebt sich das oberste sichtbare Stück, gleicht der Browser das beim Scrollen selbst aus (scroll anchoring)
    let anker = 0
    if (!fenster && window.scrollY > 0 && CSS.supports("overflow-anchor", "auto")) {
      let oben = Infinity
      for (const [el, n] of neu) {
        const a = alt.get(el)!
        if (a.y + a.h > altRoll && a.y < oben) {
          oben = a.y
          anker = a.y - n.y
        }
      }
    }

    for (const [el, n] of neu) {
      const a = alt.get(el)!
      // Bewegt sich ein Rahmen darüber mit, zählt nur der Unterschied zu ihm
      let basisX = 0
      let basisY = anker
      let fremd = vonMotion(el)
      for (let v = el.parentElement; v && v !== bereich && !fremd; v = v.parentElement) {
        if (vonMotion(v)) fremd = true
        const vn = neu.get(v)
        if (!vn) continue
        const va = alt.get(v)!
        basisX = va.x - vn.x
        basisY = va.y - vn.y
        break
      }
      const dx = a.x - n.x - basisX
      const dy = a.y - n.y - basisY
      if (fremd || (Math.abs(dx) < 3 && Math.abs(dy) < 3) || (!imBild(a) && !imBild(n))) continue
      const p = getComputedStyle(el).position
      if (p === "sticky" || p === "fixed") continue
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0px, 0px)" }], { duration: DAUER, easing: feder("feder-weich"), composite: "add" })
    }
  }

  /**
   * Man steht weit unten, und die Seite ist jetzt kürzer: Der Browser spränge sofort ans neue Ende. Stattdessen bleibt unten
   * kurz ein leerer Rest, der zusammengeht, und die Seite rollt dabei von selbst mit. Das läuft im selben Takt wie
   * `gleiten`: Zusammen ist es eine einzige Bewegung, und was unter der Lücke stand, kommt auf geradem Weg an.
   *
   * Gemessen wird die Seite ohne alles, was unten nur noch hinausragt: eine Karte, die Motion an ihrem alten Platz
   * ausblendet, oder Stücke, die gerade vom alten Platz herlaufen. So ein Überhang hielte die Seite sonst noch lang,
   * und sie ruckte erst ein Stück und später, wenn er weg ist, noch einmal. Solange das Polster läuft, schneidet der
   * Bereich darum unten ab. Zu sehen ist das nicht: Die Kante liegt am unteren Rand des Bildschirms.
   */
  const auslaufen = (altRoll: number) => {
    if (fenster) return
    const wurzel = document.documentElement
    const hoch = window.innerHeight
    const jetzt = window.scrollY
    // Der Browser hat die Seite schon ans neue Ende gesetzt (gezeichnet ist das noch nicht)
    const geklemmt = jetzt < altRoll - 1 && jetzt >= wurzel.scrollHeight - hoch - 1
    const schnitt = { overflowY: "clip" }
    const takt = { duration: DAUER, easing: feder("feder-weich") }
    let basis: number
    let fluss: number
    let lauf: Animation | null = null
    if (polster) {
      basis = polster.basis
      fluss = wurzel.scrollHeight - Math.max(0, (Number.parseFloat(getComputedStyle(bereich).paddingBottom) || 0) - basis)
      // Nichts Neues: Das Polster läuft schon auf diese Höhe zu
      if (Math.abs(fluss - polster.fluss) < 2) return
    } else {
      basis = Number.parseFloat(getComputedStyle(bereich).paddingBottom) || 0
      // Erst nur abschneiden und messen, wie hoch die Seite ohne Überhang ist
      lauf = bereich.animate([{ paddingBottom: `${basis}px`, ...schnitt }, { paddingBottom: `${basis}px`, ...schnitt }], takt)
      fluss = wurzel.scrollHeight
    }
    const start = geklemmt ? altRoll : jetzt
    const noetig = start - Math.max(0, fluss - hoch)
    if (noetig < 2) {
      lauf?.cancel()
      // Das Messen kann die Seite um einen Hauch gesetzt haben
      if (Math.abs(window.scrollY - jetzt) > 1) window.scrollTo({ top: jetzt, behavior: "instant" })
      return
    }
    const bilder = [
      { paddingBottom: `${basis + noetig}px`, ...schnitt },
      { paddingBottom: `${basis}px`, ...schnitt },
    ]
    if (lauf) (lauf.effect as KeyframeEffect).setKeyframes(bilder)
    const neu = lauf ?? bereich.animate(bilder, takt)
    const bisher = polster
    polster = { lauf: neu, basis, fluss }
    bisher?.lauf.cancel()
    neu.onfinish = neu.oncancel = () => {
      if (polster?.lauf === neu) polster = null
    }
    if (Math.abs(window.scrollY - start) > 1) window.scrollTo({ top: start, behavior: "instant" })
  }

  /** Kopien von allem, was gerade weggefallen ist: Sie blenden an der alten Stelle aus */
  const verabschieden = (entfernt: HTMLElement[], alt: Map<HTMLElement, Ort>, altRoll: number) => {
    const weg: [HTMLElement, Ort][] = []
    for (const wurzel of entfernt) {
      if (wurzel.isConnected) continue
      for (const [el, o] of alt) {
        if (!wurzel.contains(el) || weg.some(([w]) => w.contains(el))) continue
        if (o.y + o.h < altRoll || o.y > altRoll + window.innerHeight || o.h > window.innerHeight * 1.5) continue
        // Noch gar nicht aufgetreten, oder Motion blendet es selbst aus (erkennbar an seiner eigenen Deckkraft): Das ist dann schon weg
        if (el.closest("[data-wartet], [style*='opacity']") || el.querySelector("video, canvas, iframe")) continue
        weg.push([el, o])
      }
    }
    if (!weg.length || weg.length > KOPIEN) return
    const huelle = document.createElement("div")
    huelle.setAttribute("aria-hidden", "true")
    huelle.setAttribute("data-ohne-welle", "")
    huelle.className = "nicht-drucken"
    huelle.inert = true
    huelle.style.cssText = "position:fixed;inset:0;z-index:1;pointer-events:none;overflow:clip"
    for (const [el, o] of weg) {
      const kopie = kopieVon(el)
      kopie.style.cssText += `;position:absolute;margin:0;left:${o.x - window.scrollX}px;top:${o.y - altRoll}px;width:${o.b}px;height:${o.h}px`
      huelle.append(kopie)
    }
    bereich.append(huelle)
    huelle.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: "ease-out", fill: "forwards" }).onfinish = () => huelle.remove()
  }

  const geaendert = (entfernt: HTMLElement[]) => {
    if (!vorher || performance.now() > bis || !bereich.offsetWidth) return
    const alt = vorher
    const altRoll = rollstand
    // Zwei Schritte später: Motion (`layout`) legt erst dann fest, was es selbst bewegt
    queueMicrotask(() =>
      queueMicrotask(() => {
        if (!fenster) verabschieden(entfernt, alt, altRoll)
        wachsen(alt)
        auslaufen(altRoll)
        gleiten(alt, altRoll)
        merke()
        if (!bild) bild = requestAnimationFrame(frische)
      })
    )
  }

  const arten = ["pointerup", "click", "keydown", "input", "change"] as const
  const auf = { capture: true, passive: true } as const
  for (const a of arten) window.addEventListener(a, bedient, auf)
  return {
    geaendert,
    ende: () => {
      for (const a of arten) window.removeEventListener(a, bedient, auf)
      cancelAnimationFrame(bild)
      polster?.lauf.cancel()
      vorher = null
    },
  }
}
// ===== KI ENDE: Alles rückt weich nach (ganze Datei) =====
