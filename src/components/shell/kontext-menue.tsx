"use client"

// ===== KI START: Eigenes Rechtsklick-Menü (ganze Datei) =====
// Ein Rechtsklick öffnet überall ein Menü im Aussehen der App statt des grauen Menüs des Browsers.
//
// Was es kann:
//  - das Übliche: Zurück, Vorwärts, Neu laden, Drucken; Links und Bilder öffnen, speichern, kopieren; markierten Text
//    kopieren; in Feldern Rückgängig, Wiederholen, Ausschneiden, Kopieren, Einfügen, Alles auswählen
//  - Eigenes der App: zu einer Seite der eigenen Rolle gehen, die Ansicht wechseln, Hell/Dunkel, eine Tabelle für Excel
//    kopieren, den Link zu einem Abschnitt kopieren, nach oben gleiten
//
// Was es bewusst nicht ersetzt:
//  - Umschalt + Rechtsklick öffnet weiter das Menü des Browsers. Nur dort gibt es, was eine Webseite nicht darf:
//    Rechtschreib-Vorschläge, „Speichern unter“, „Untersuchen“, Übersetzen.
//  - Langes Drücken am Handy bleibt, wie das Handy es macht (Text markieren, Vorschau eines Links).
//  - Auf Videos bleibt das Menü des Browsers (Bild-in-Bild, Tempo).
//
// Aufbau:
//  - Ein Lauscher für die ganze Seite (`contextmenu`). `lies` schaut, worauf geklickt wurde (Link, Bild, markierter
//    Text, Feld, Tabelle, Abschnitt) und merkt es sich. Daraus ergibt sich, was im Menü steht.
//  - Das Menü selbst ist das Menü der App (ui/dropdown-menu.tsx), aufgehängt an einem unsichtbaren Punkt unter der Maus.
//    So gelten Aussehen, Tastatur und Bewegungen (Einträge fallen ein, Symbole federn) wie in jedem anderen Menü.
//  - Es hängt in einer eigenen Hülle am Ende der Seite. Die Hülle ist bei allen offenen Fenstern als „gehört dazu“
//    angemeldet (DismissableLayer.Branch): Sonst würde ein Klick ins Menü das Fenster darunter schließen.
//  - Einträge der App (Gehe zu, Ansicht als, Hilfe) gibt es nur in der App-Hülle (`data-app-huelle`), nicht in der
//    Begrüßung, auf der 404-Seite oder in der echten App vor der Anmeldung.
//  - Schmales Fenster (`lageplan`): Passt das Menü weder rechts noch links neben die Maus, geht es unter ihr auf und
//    rückt zur Seite. Hat ein Untermenü daneben keinen Platz, zeigt das Menü die Liste in sich selbst, mit einer Zeile
//    „Zurück zum Menü“. Abgeschnitten wird nichts.
//
// Neuer Eintrag: in `lies` feststellen, ob er hier passt (Feld in `Lage`), und in `Inhalt` die Zeile dazuschreiben.

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent as TastenEreignis, type ReactNode, type RefObject } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useTheme } from "next-themes"
import { DismissableLayer } from "radix-ui/internal"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  CircleQuestionMark,
  ClipboardPaste,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Hash,
  Image as BildSymbol,
  Link2,
  Mail,
  Moon,
  Phone,
  Printer,
  Redo2,
  RotateCw,
  Scissors,
  Sun,
  Table2,
  TextSelect,
  Undo2,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ring } from "@/components/bewegung/klick-welle"
import { kreisWechsel } from "@/components/bewegung/kreis-wechsel"
import { gleiteZu } from "@/components/bewegung/sprung"
import { useAnsicht } from "@/components/shell/use-ansicht"
import { useAnsichtWahl } from "@/components/shell/use-ansicht-wahl"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePfad } from "@/hooks/use-pfad"
import { ECHT } from "@/lib/fassung"
import { aktiverEintrag, ansichten, type Ansicht } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** Die Hülle des Menüs am Ende der Seite */
const HUELLE = "[data-kontext-huelle]"

/** Ein Textfeld, so wie es beim Rechtsklick war: Solange das Menü offen ist, hat es den Fokus nicht */
type Feld = {
  el: HTMLInputElement | HTMLTextAreaElement
  von: number | null
  bis: number | null
  richtung: "forward" | "backward" | "none"
  /** Etwas ist markiert. Bei Feldern, die das nicht verraten (E-Mail, Zahl): sobald etwas drinsteht */
  auswahl: boolean
  leer: boolean
  /** Nur lesen: nichts ausschneiden oder einfügen */
  gesperrt: boolean
  /** Passwort: weder ausschneiden noch kopieren */
  geheim: boolean
  rueck: boolean
  wieder: boolean
}

type Verweis = { art: "seite" | "mail" | "telefon"; href: string; wert: string }

/** Alles, was beim Rechtsklick galt */
type Lage = {
  nr: number
  x: number
  y: number
  tastatur: boolean
  /** Was vorher den Fokus hatte: Dorthin geht er zurück, wenn das Menü schließt */
  vorher: HTMLElement | null
  feld: Feld | null
  verweis: Verweis | null
  bild: HTMLImageElement | null
  /** Markierter Text, auf den geklickt wurde */
  text: string
  tabelle: HTMLTableElement | null
  /** Sprungmarke des Abschnitts unter der Maus */
  abschnitt: string | null
  gerollt: boolean
  /** In der App-Hülle: mit den Einträgen der App */
  app: boolean
  zurueck: boolean
  vor: boolean
}

// ---------------------------------------------------------------- Was liegt unter der Maus?

const TEXT_FELDER = new Set(["text", "search", "url", "tel", "email", "password", "number"])

function feldVon(ziel: Element): Feld | null {
  const el = ziel.closest("input, textarea")
  if (!(el instanceof HTMLTextAreaElement) && !(el instanceof HTMLInputElement && TEXT_FELDER.has(el.type))) return null
  // E-Mail- und Zahlenfelder verraten ihre Markierung nicht (null)
  const von = el.selectionStart
  const bis = el.selectionEnd
  const gesperrt = el.disabled || el.readOnly
  const fokus = document.activeElement === el
  // Nur Chromium weiß verlässlich, ob es etwas zurückzunehmen gibt. Sonst bleiben die Einträge einfach wählbar.
  const genau = "userAgentData" in navigator
  const geht = (befehl: string) => {
    if (!genau) return true
    try {
      return fokus && document.queryCommandEnabled(befehl)
    } catch {
      return true
    }
  }
  return {
    el,
    von,
    bis,
    richtung: el.selectionDirection ?? "none",
    auswahl: von === null || bis === null ? el.value.length > 0 : von !== bis,
    leer: el.value.length === 0,
    gesperrt,
    geheim: el.type === "password",
    rueck: !gesperrt && geht("undo"),
    wieder: !gesperrt && geht("redo"),
  }
}

function verweisVon(ziel: Element): Verweis | null {
  const a = ziel.closest("a[href]")
  if (!(a instanceof HTMLAnchorElement)) return null
  if (a.protocol === "mailto:" || a.protocol === "tel:") {
    let wert = a.href.slice(a.protocol.length).split("?")[0]
    try {
      wert = decodeURIComponent(wert)
    } catch {
      // Schräg geschriebene Adresse: so lassen, wie sie dasteht
    }
    return wert ? { art: a.protocol === "tel:" ? "telefon" : "mail", href: a.href, wert } : null
  }
  if (a.protocol !== "http:" && a.protocol !== "https:") return null
  return { art: "seite", href: a.href, wert: a.href }
}

function bildVon(ziel: Element): HTMLImageElement | null {
  const bild = ziel.closest("img")
  return bild && (bild.currentSrc || bild.src) ? bild : null
}

/** Markierter Text, aber nur, wenn der Klick darauf liegt (wie im Browser): Sonst wüsste man nicht, was „Kopieren“ kopiert */
function markierterText(x: number, y: number, tastatur: boolean): string {
  const auswahl = window.getSelection()
  if (!auswahl || auswahl.isCollapsed || !auswahl.rangeCount) return ""
  const text = auswahl.toString()
  if (!text.trim()) return ""
  if (tastatur) return text
  for (let i = 0; i < auswahl.rangeCount; i++) {
    for (const r of auswahl.getRangeAt(i).getClientRects()) {
      if (x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 3 && y <= r.bottom + 3) return text
    }
  }
  return ""
}

function tabelleVon(ziel: Element): HTMLTableElement | null {
  const tabelle = ziel.closest("table")
  // Kalender sind auch Tabellen (role="grid"): Die kopiert niemand nach Excel
  if (!tabelle || tabelle.rows.length < 2 || tabelle.matches("[role='grid'], [role='presentation']") || tabelle.closest("[data-slot='calendar']")) return null
  return tabelle
}

const TRAEGT_MARKE = "section, article, aside, div, li, details, figure, tr, h1, h2, h3, h4, h5, h6"

/**
 * Sprungmarke des Abschnitts, in dem geklickt wurde: ein Element mit eigener Kennung (Profil: „Mein Konto“) oder ein
 * Abschnitt, der auf seine Überschrift zeigt (aria-labelledby). Kennungen, die React oder Radix selbst vergeben
 * (sie wechseln bei jedem Laden), zählen nicht.
 */
function abschnittVon(ziel: Element): string | null {
  const inhalt = ziel.closest("main")
  if (!inhalt) return null
  const taugt = (id: string | null): id is string => !!id && /^[A-Za-z0-9][\w-]*$/.test(id) && !id.startsWith("radix-")
  for (let el: Element | null = ziel; el && el !== inhalt; el = el.parentElement) {
    if (el.matches(TRAEGT_MARKE) && taugt(el.id)) return el.id
    const titel = el.getAttribute("aria-labelledby")
    if (taugt(titel) && el.matches("section, article, aside") && document.getElementById(titel)) return titel
  }
  return null
}

function lies(e: MouseEvent, ziel: Element, tastatur: boolean, nr: number): Lage {
  const aktiv = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
  let x = e.clientX
  let y = e.clientY
  if (tastatur) {
    // Mit der Tastatur gibt es keine Maus: Das Menü geht beim Element auf, das den Fokus hat (im Feld: beim Cursor)
    const anker = aktiv ?? (ziel === document.body || ziel === document.documentElement ? null : ziel)
    const r = anker?.getBoundingClientRect()
    if (!r) {
      x = window.innerWidth / 2 - 144
      y = window.innerHeight / 3
    } else if (!(x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) || !(x || y)) {
      x = r.left + Math.min(r.width / 2, 28)
      y = r.top + Math.min(r.height / 2, 22)
    }
  }
  const feld = feldVon(ziel)
  const verlauf = (window as Window & { navigation?: { canGoBack: boolean; canGoForward: boolean } }).navigation
  return {
    nr,
    x: Math.round(Math.min(Math.max(x, 4), window.innerWidth - 4)),
    y: Math.round(Math.min(Math.max(y, 4), window.innerHeight - 4)),
    tastatur,
    vorher: aktiv,
    feld,
    // Im Feld zählt nur das Feld: Dort will man schreiben, nicht aus Versehen die Seite neu laden
    verweis: feld ? null : verweisVon(ziel),
    bild: feld ? null : bildVon(ziel),
    text: feld ? "" : markierterText(e.clientX, e.clientY, tastatur),
    tabelle: feld ? null : tabelleVon(ziel),
    abschnitt: feld ? null : abschnittVon(ziel),
    // Nicht über einem offenen Fenster: Dort ist die Seite dahinter festgehalten
    gerollt: window.scrollY > 400 && !document.body.hasAttribute("data-scroll-locked"),
    app: !ECHT && !!document.querySelector("[data-app-huelle]"),
    // Ohne die neue Schnittstelle weiß die Seite nicht, ob es vorwärts geht: Dann bleibt der Knopf wählbar
    zurueck: verlauf ? verlauf.canGoBack : window.history.length > 1,
    vor: verlauf ? verlauf.canGoForward : true,
  }
}

/** Eine Liste, die zu einem Eintrag gehört: die Seiten der Rolle oder die Ansichten */
type Blatt = "seiten" | "ansicht"
/** Öffnet eine Liste oder schließt sie (null) */
type Zeige = (blatt: Blatt | null | ((jetzt: Blatt | null) => Blatt | null)) => void

/**
 * Wo das Menü Platz hat. Üblich ist: neben der Maus, Untermenüs daneben. Im schmalen Fenster geht das nicht immer.
 * Gerechnet wird wie beim Aufhängen selbst (rechts, sonst links, sonst darunter), mit den Maßen aus den Klassen:
 * Menü `w-72`, breitestes Untermenü `w-64`, 10 px Abstand zum Rand.
 */
function lageplan(x: number) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const breite = 18 * rem
  const unter = 16 * rem
  const fenster = document.documentElement.clientWidth
  const rechts = x + 2 + breite <= fenster - 10
  const links = x - 2 - breite >= 10
  const kante = rechts ? x + 2 : links ? x - 2 - breite : Math.min(Math.max(x - 2, 10), fenster - 10 - breite)
  const frei = Math.max(kante - 10, fenster - 10 - (kante + breite))
  return {
    /** Das Menü passt neben die Maus. Sonst geht es unter ihr auf. */
    daneben: rechts || links,
    /** Ein Untermenü passt daneben (es beginnt knapp über dem Rand des Menüs). Sonst steht seine Liste im Menü selbst. */
    unterDaneben: frei >= unter,
  }
}

// ---------------------------------------------------------------- Was die Einträge tun

const amMac = () => /Mac|iPhone|iPad/.test(navigator.platform)
/** Tastenkürzel, wie es auf diesem Gerät heißt */
const kuerzel = (taste: string, umschalt = false) => (amMac() ? `${umschalt ? "⇧" : ""}⌘${taste}` : `Strg + ${umschalt ? "Umschalt + " : ""}${taste}`)

const kopierFehler = () => toast.error("Kopieren ging nicht", { description: "Der Browser hat die Zwischenablage nicht freigegeben." })

async function kopiere(text: string, meldung: string, dazu?: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success(meldung, dazu ? { description: dazu } : undefined)
  } catch {
    kopierFehler()
  }
}

/** Wie Strg + C, also mit Formatierung. Steht die Markierung nicht mehr, wird der gemerkte Text kopiert. */
function textKopieren(text: string) {
  let ok = false
  try {
    ok = window.getSelection()?.toString() === text && document.execCommand("copy")
  } catch {
    ok = false
  }
  if (ok) toast.success("Text kopiert")
  else void kopiere(text, "Text kopiert")
}

/** Läuft, sobald das Menü ganz verschwunden ist (es blendet kurz aus): fürs Drucken und für den Kreis von Hell/Dunkel */
function wennZu(dann: () => void) {
  const start = performance.now()
  const schau = () => {
    if (!document.querySelector("[data-kontext-menue]") || performance.now() - start > 600) dann()
    else requestAnimationFrame(schau)
  }
  requestAnimationFrame(schau)
}

/** Fokus und Markierung zurück ins Feld. Erst dann wirken Ausschneiden, Kopieren und Einfügen dort. */
function insFeld(f: Feld) {
  if (!f.el.isConnected) return false
  f.el.focus({ preventScroll: true })
  if (f.von !== null && f.bis !== null) {
    try {
      f.el.setSelectionRange(f.von, f.bis, f.richtung)
    } catch {
      // Feld, das keine Markierung setzen lässt: Der Browser nimmt seine eigene
    }
  }
  return document.activeElement === f.el
}

function imFeld(f: Feld, befehl: "undo" | "redo" | "cut" | "copy") {
  if (!insFeld(f)) return
  let ok = false
  try {
    ok = document.execCommand(befehl)
  } catch {
    ok = false
  }
  if (befehl === "copy" && ok) toast.success("Text kopiert")
  if ((befehl === "copy" || befehl === "cut") && !ok) kopierFehler()
}

/** Text an der Markierung einsetzen, wenn der Browser es nicht selbst kann. So bekommt auch React die Änderung mit. */
function setzeEin(el: Feld["el"], text: string) {
  const von = el.selectionStart ?? el.value.length
  const bis = el.selectionEnd ?? el.value.length
  const vorlage = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  const setzen = Object.getOwnPropertyDescriptor(vorlage, "value")?.set
  const neu = el.value.slice(0, von) + text + el.value.slice(bis)
  if (setzen) setzen.call(el, neu)
  else el.value = neu
  el.dispatchEvent(new Event("input", { bubbles: true }))
  try {
    el.setSelectionRange(von + text.length, von + text.length)
  } catch {
    // Feld ohne setzbare Markierung
  }
}

async function einfuegen(f: Feld) {
  let text: string
  try {
    text = await navigator.clipboard.readText()
  } catch {
    insFeld(f)
    toast.error("Einfügen ging nicht", { description: `Der Browser hat die Zwischenablage nicht freigegeben. Mit ${kuerzel("V")} geht es immer.` })
    return
  }
  if (!insFeld(f) || !text) return
  let ok = false
  try {
    ok = document.execCommand("insertText", false, f.el instanceof HTMLTextAreaElement ? text : text.replace(/[\r\n]+/g, " "))
  } catch {
    ok = false
  }
  if (!ok) setzeEin(f.el, text)
}

function allesMarkieren(f: Feld) {
  if (!f.el.isConnected) return
  f.el.focus({ preventScroll: true })
  f.el.select()
}

/** Liegt die Datei bei der App selbst (oder schon im Speicher des Browsers)? Nur dann speichert er sie unter dem gewünschten Namen. */
const eigeneAdresse = (adresse: string) => adresse.startsWith("blob:") || (!adresse.startsWith("data:") && new URL(adresse, window.location.href).origin === window.location.origin)

function bildName(bild: HTMLImageElement, adresse: string, art?: string) {
  if (!/^(data|blob):/.test(adresse)) {
    const datei = decodeURIComponent(new URL(adresse, window.location.href).pathname.split("/").pop() ?? "")
    if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(datei)) return datei
  }
  // Aus der Beschreibung des Bildes (fehlt sie: aus der Beschriftung des Knopfs oder Links, in dem es sitzt), auf ganze
  // Wörter gekürzt und ohne Umlaute (manche Systeme verschlucken sie im Dateinamen)
  const woerter = (bild.alt.trim() || bild.closest("button, a, figure")?.textContent || "")
    .trim()
    .toLowerCase()
    .replace(/[äöüß]/g, (z) => ({ ä: "ae", ö: "oe", ü: "ue", ß: "ss" })[z] ?? z)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
  let name = ""
  for (const wort of woerter) {
    if (name && name.length + wort.length + 1 > 40) break
    name = name ? `${name}-${wort}` : wort.slice(0, 40)
  }
  name ||= "bild"
  // „image/svg+xml;charset=utf-8“ wird „svg“
  const endung = /image\/([a-z0-9]+)/i.exec(art ?? adresse.slice(0, 40))?.[1]?.toLowerCase() ?? "png"
  return `${name}.${endung === "jpeg" ? "jpg" : endung}`
}

async function bildOeffnen(bild: HTMLImageElement) {
  const adresse = bild.currentSrc || bild.src
  if (!adresse.startsWith("data:")) {
    window.open(adresse, "_blank", "noopener")
    return
  }
  // Der Browser öffnet keine „data:“-Adressen in einem neuen Tab. Den Tab gleich öffnen (später gälte er als
  // unerwünschtes Fenster) und das Bild als Datei im Speicher nachreichen.
  const tab = window.open("", "_blank")
  try {
    const url = URL.createObjectURL(await (await fetch(adresse)).blob())
    if (tab) tab.location.href = url
    window.setTimeout(() => URL.revokeObjectURL(url), 300_000)
  } catch {
    tab?.close()
    toast.error("Das Bild lässt sich nicht öffnen")
  }
}

async function bildSpeichern(bild: HTMLImageElement) {
  const adresse = bild.currentSrc || bild.src
  const link = document.createElement("a")
  let frei = ""
  try {
    if (eigeneAdresse(adresse)) {
      link.href = adresse
      link.download = bildName(bild, adresse)
    } else {
      // Fremde Adresse oder Bild, das in der Seite selbst steckt („data:“): erst holen, dann unter dem Namen speichern
      const datei = await (await fetch(adresse)).blob()
      frei = URL.createObjectURL(datei)
      link.href = frei
      link.download = bildName(bild, adresse, datei.type)
    }
    document.body.append(link)
    link.click()
    link.remove()
  } catch {
    window.open(adresse, "_blank", "noopener")
  } finally {
    if (frei) window.setTimeout(() => URL.revokeObjectURL(frei), 10_000)
  }
}

const kannBildKopieren = () => typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write

async function bildKopieren(bild: HTMLImageElement) {
  // Die Zwischenablage nimmt Bilder nur als PNG: einmal auf eine Zeichenfläche und von dort als Datei
  const alsPng = new Promise<Blob>((fertig, fehler) => {
    const flaeche = document.createElement("canvas")
    flaeche.width = bild.naturalWidth || Math.round(bild.width * window.devicePixelRatio)
    flaeche.height = bild.naturalHeight || Math.round(bild.height * window.devicePixelRatio)
    const stift = flaeche.getContext("2d")
    if (!stift || !flaeche.width || !flaeche.height) return fehler(new Error("kein Bild"))
    stift.drawImage(bild, 0, 0, flaeche.width, flaeche.height)
    flaeche.toBlob((datei) => (datei ? fertig(datei) : fehler(new Error("kein Bild"))), "image/png")
  })
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": alsPng })])
    toast.success("Bild kopiert")
  } catch {
    toast.error("Das Bild lässt sich nicht kopieren", { description: "„Bild speichern“ geht trotzdem." })
  }
}

const sauber = (text: string) => text.replace(/\s+/g, " ").trim()
const alsHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Als Text mit Tabulatoren (so fügt Excel Spalten ein) und als schlichte Tabelle (für Word und Mail) */
async function tabelleKopieren(tabelle: HTMLTableElement) {
  const zeilen = [...tabelle.rows].filter((zeile) => zeile.getClientRects().length > 0)
  const text = zeilen.map((zeile) => [...zeile.cells].map((zelle) => [sauber(zelle.innerText), ...Array<string>(Math.max(0, zelle.colSpan - 1)).fill("")].join("\t")).join("\t")).join("\n")
  const html = `<table>${zeilen
    .map((zeile) => {
      const zellen = [...zeile.cells].map((zelle) => {
        const art = zelle.tagName === "TH" ? "th" : "td"
        const breit = zelle.colSpan > 1 ? ` colspan="${zelle.colSpan}"` : ""
        const hoch = zelle.rowSpan > 1 ? ` rowspan="${zelle.rowSpan}"` : ""
        return `<${art}${breit}${hoch}>${alsHtml(sauber(zelle.innerText))}</${art}>`
      })
      return `<tr>${zellen.join("")}</tr>`
    })
    .join("")}</table>`
  try {
    if (kannBildKopieren()) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })])
    } else {
      await navigator.clipboard.writeText(text)
    }
    toast.success("Tabelle kopiert", { description: "Jetzt in Excel oder Word einfügen." })
  } catch {
    kopierFehler()
  }
}

// ---------------------------------------------------------------- Bausteine des Menüs

/** Symbol in einem Feld in der Farbe der Schule. Unter der Maus füllt es sich. */
function Zeichen({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-marke-hell transition-colors duration-150 group-focus/dropdown-menu-item:bg-marke group-data-[state=open]/dropdown-menu-item:bg-marke"
    >
      {/* Mit „!“: Das Menü färbt sonst alles in einem gewählten Eintrag gleich ein */}
      <Icon className="size-4 text-marke-tief! group-focus/dropdown-menu-item:text-primary-foreground! group-data-[state=open]/dropdown-menu-item:text-primary-foreground!" />
    </span>
  )
}

function Eintrag({ icon, taste, children, className, ...props }: ComponentProps<typeof DropdownMenuItem> & { icon: LucideIcon; taste?: string }) {
  return (
    <DropdownMenuItem className={cn("gap-2.5 px-2 py-1.5 font-medium", className)} {...props}>
      <Zeichen icon={icon} />
      <span className="min-w-0 flex-1 leading-tight">{children}</span>
      {taste ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{taste}</span> : null}
    </DropdownMenuItem>
  )
}

/** Eine der vier Tasten ganz oben: nur ein Symbol, der Name steht in der Hinweisblase */
function Taste({ icon: Icon, name, ...props }: ComponentProps<typeof DropdownMenuItem> & { icon: LucideIcon; name: string }) {
  return (
    <DropdownMenuItem
      aria-label={name}
      data-tipp={name}
      className="h-10 min-h-0 flex-1 justify-center rounded-[10px] border border-border bg-card p-0 shadow-[0_2px_0_var(--ds-linie)] feder-knopf active:translate-y-[2px] active:shadow-none data-disabled:shadow-none"
      {...props}
    >
      <Icon className="size-[1.125rem]" />
    </DropdownMenuItem>
  )
}

/** Pfeil links und rechts wandern durch die Tasten, Pfeil ab geht zum ersten Eintrag darunter */
function tastenReihe(e: TastenEreignis<HTMLDivElement>) {
  if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)) return
  const menue = e.currentTarget.closest("[role='menu']")
  const waehlbar = (wo: Element | null | undefined) => [...(wo?.querySelectorAll<HTMLElement>(":scope [role^='menuitem']:not([data-disabled])") ?? [])]
  const tasten = waehlbar(e.currentTarget)
  const hier = tasten.indexOf(document.activeElement as HTMLElement)
  if (hier < 0) return
  const rest = waehlbar(menue).filter((el) => !tasten.includes(el) && el.closest("[role='menu']") === menue)
  const neu = e.key === "ArrowLeft" ? tasten[hier - 1] : e.key === "ArrowRight" ? tasten[hier + 1] : e.key === "ArrowDown" ? rest[0] : rest.at(-1)
  // Auch am Rand der Reihe: Die Tasten gehören zusammen, Pfeil ab soll nicht zur nächsten Taste daneben führen
  e.preventDefault()
  e.stopPropagation()
  neu?.focus()
}

const Trenner = () => <DropdownMenuSeparator className="-mx-2 my-1.5" />

const kopf = "px-2 pt-1 pb-0.5 text-label text-muted-foreground uppercase"

// ---------------------------------------------------------------- Inhalt

function FeldTeil({ feld }: { feld: Feld }) {
  return (
    <>
      <Eintrag icon={Undo2} taste={kuerzel("Z")} disabled={!feld.rueck} onSelect={() => imFeld(feld, "undo")}>
        Rückgängig
      </Eintrag>
      <Eintrag icon={Redo2} taste={amMac() ? kuerzel("Z", true) : kuerzel("Y")} disabled={!feld.wieder} onSelect={() => imFeld(feld, "redo")}>
        Wiederholen
      </Eintrag>
      <Trenner />
      <Eintrag icon={Scissors} taste={kuerzel("X")} disabled={!feld.auswahl || feld.gesperrt || feld.geheim} onSelect={() => imFeld(feld, "cut")}>
        Ausschneiden
      </Eintrag>
      <Eintrag icon={Copy} taste={kuerzel("C")} disabled={!feld.auswahl || feld.geheim} onSelect={() => imFeld(feld, "copy")}>
        Kopieren
      </Eintrag>
      <Eintrag icon={ClipboardPaste} taste={kuerzel("V")} disabled={feld.gesperrt} onSelect={() => void einfuegen(feld)}>
        Einfügen
      </Eintrag>
      <Eintrag icon={TextSelect} taste={kuerzel("A")} disabled={feld.leer} onSelect={() => allesMarkieren(feld)}>
        Alles auswählen
      </Eintrag>
    </>
  )
}

/** Hell und Dunkel. Der Eintrag nennt, was der Klick tut; das neue Aussehen wächst als Kreis aus ihm heraus. */
function Darstellung() {
  const { resolvedTheme, setTheme } = useTheme()
  const dunkel = resolvedTheme === "dark"
  return (
    <Eintrag
      icon={dunkel ? Sun : Moon}
      onSelect={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
        const punkt = { x: r.left + 22, y: r.top + r.height / 2 }
        // Erst wenn das Menü weg ist: Sonst stünde es im alten Bild noch da, bis der Kreis fertig ist
        wennZu(() => kreisWechsel(punkt, () => setTheme(dunkel ? "light" : "dark")))
      }}
    >
      {dunkel ? "Zum hellen Modus wechseln" : "Zum dunklen Modus wechseln"}
    </Eintrag>
  )
}

/** Die Seiten der eigenen Rolle, geordnet wie in der Seitenleiste. Die Seite, auf der man steht, ist markiert. */
function SeitenListe() {
  const { ansicht, nav, pathname } = useAnsicht()
  const aktiv = aktiverEintrag(
    nav.flatMap((g) => g.items.map((i) => i.href)),
    pathname,
    ansichten[ansicht].home
  )
  return nav.map((gruppe, i) => (
    <Fragment key={gruppe.label ?? `gruppe-${i}`}>
      {i > 0 ? <Trenner /> : null}
      {gruppe.label ? <DropdownMenuLabel className={kopf}>{gruppe.label}</DropdownMenuLabel> : null}
      {gruppe.items.map((seite) => (
        <DropdownMenuItem key={seite.href} asChild className={cn("min-h-9 gap-2.5 px-2 py-1.5", aktiv === seite.href && "bg-marke-hell font-bold text-marke-tief")}>
          <Link href={seite.href} aria-current={aktiv === seite.href ? "page" : undefined}>
            <seite.icon className="text-muted-foreground" />
            <span className="min-w-0 flex-1 leading-tight">{seite.title}</span>
          </Link>
        </DropdownMenuItem>
      ))}
    </Fragment>
  ))
}

/** Die Rollen zur Wahl (nur im Prototyp): dieselbe Auswahl wie oben in der Kopfzeile */
function AnsichtListe() {
  const { ansicht, zurWahl, wechseln, schuladminRuht } = useAnsichtWahl()
  return (
    <DropdownMenuRadioGroup value={ansicht} onValueChange={(wert) => wechseln(wert as Ansicht)}>
      {zurWahl.map((rolle) => (
        <DropdownMenuRadioItem key={rolle} value={rolle} className="min-h-9 py-1.5 pl-2 font-medium">
          <span className="grid grid-cols-1 leading-tight">
            {ansichten[rolle].label}
            {rolle === "schuladmin" && schuladminRuht ? <span className="text-xs font-normal text-muted-foreground">Vorschau, die Rolle ruht</span> : null}
          </span>
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  )
}

/**
 * Eintrag, der zu einer Liste führt. Mit Platz daneben ist es ein Untermenü. Ohne Platz (schmales Fenster) wechselt das
 * Menü selbst zur Liste, und zwar erst beim Klick: Sonst läge beim bloßen Darüberfahren plötzlich die Liste unter der Maus.
 */
function Weiter({
  blatt,
  icon,
  name,
  wert,
  breite,
  daneben,
  offen,
  zeige,
  huelle,
  children,
}: {
  blatt: Blatt
  icon: LucideIcon
  name: string
  /** Was gerade gilt, klein rechts daneben */
  wert?: string
  breite: string
  daneben: boolean
  /** Diese Liste ist gerade offen (als Untermenü) */
  offen: boolean
  zeige: Zeige
  huelle: HTMLElement
  children: ReactNode
}) {
  const zeile = (
    <>
      <Zeichen icon={icon} />
      <span className="min-w-0 flex-1 leading-tight">{name}</span>
      {wert ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{wert}</span> : null}
    </>
  )
  if (!daneben) {
    return (
      <DropdownMenuItem
        data-blatt={blatt}
        className="gap-2.5 px-2 py-1.5 font-medium"
        onSelect={(e) => {
          // Das Menü bleibt offen und zeigt die Liste
          e.preventDefault()
          zeige(blatt)
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight") return
          e.preventDefault()
          zeige(blatt)
        }}
      >
        {zeile}
        <ChevronRight className="-mr-0.5 text-muted-foreground" />
      </DropdownMenuItem>
    )
  }
  return (
    // Gesteuert von außen: So ist immer nur eine Liste offen (siehe `Offen`)
    <DropdownMenuSub open={offen} onOpenChange={(an) => zeige((jetzt) => (an ? blatt : jetzt === blatt ? null : jetzt))}>
      <DropdownMenuSubTrigger data-blatt={blatt} className="group/dropdown-menu-item gap-2.5 px-2 py-1.5 font-medium">
        {zeile}
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal container={huelle}>
        <DropdownMenuSubContent
          sideOffset={6}
          alignOffset={-8}
          collisionPadding={10}
          className={cn("z-[80] max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto rounded-tile p-2 shadow-schwebend", breite)}
        >
          {children}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  )
}

/** Einträge, die es nur in der App-Hülle gibt: die Seiten der eigenen Rolle, die Ansicht, die Hilfe */
function AppTeil({ huelle, daneben, blatt, zeige }: { huelle: HTMLElement; daneben: boolean; blatt: Blatt | null; zeige: Zeige }) {
  const { ansicht, pathname } = useAnsicht()
  return (
    <>
      <Weiter blatt="seiten" icon={Compass} name="Gehe zu" breite="w-64" daneben={daneben} offen={blatt === "seiten"} zeige={zeige} huelle={huelle}>
        <SeitenListe />
      </Weiter>
      <Weiter blatt="ansicht" icon={Eye} name="Ansicht als" wert={ansichten[ansicht].label} breite="w-60" daneben={daneben} offen={blatt === "ansicht"} zeige={zeige} huelle={huelle}>
        <AnsichtListe />
      </Weiter>
      <Darstellung />
      {pathname === "/hilfe" ? null : (
        <DropdownMenuItem asChild className="gap-2.5 px-2 py-1.5 font-medium">
          <Link href="/hilfe">
            <Zeichen icon={CircleQuestionMark} />
            <span className="min-w-0 flex-1 leading-tight">Hilfe</span>
          </Link>
        </DropdownMenuItem>
      )}
    </>
  )
}

/** Eine Liste im Menü selbst (schmales Fenster): oben geht es zurück zum Menü */
function AppBlatt({ blatt, zurueck }: { blatt: Blatt; zurueck: () => void }) {
  return (
    <>
      <DropdownMenuItem
        data-blatt-zurueck=""
        className="gap-2.5 px-2 py-1.5 font-medium"
        onSelect={(e) => {
          e.preventDefault()
          zurueck()
        }}
      >
        <Zeichen icon={ArrowLeft} />
        <span className="min-w-0 flex-1 leading-tight">Zurück zum Menü</span>
      </DropdownMenuItem>
      <Trenner />
      {blatt === "seiten" ? <SeitenListe /> : <AnsichtListe />}
    </>
  )
}

function Inhalt({
  lage,
  huelle,
  unterDaneben,
  blatt,
  zeige,
}: {
  lage: Lage
  huelle: HTMLElement
  unterDaneben: boolean
  /** Die offene Liste: als Untermenü daneben oder, im schmalen Fenster, statt der Einträge im Menü selbst */
  blatt: Blatt | null
  zeige: Zeige
}) {
  const { feld, verweis, bild, text, tabelle, abschnitt } = lage
  if (feld) {
    return (
      <>
        <FeldTeil feld={feld} />
        {lage.tastatur ? null : (
          <DropdownMenuLabel className="px-2 pt-2 pb-0.5 text-[0.6875rem] leading-snug font-normal text-muted-foreground">
            Rechtschreibung prüfen? <Kappe>Umschalt</Kappe> + Rechtsklick öffnet das Menü des Browsers.
          </DropdownMenuLabel>
        )}
      </>
    )
  }
  if (blatt && lage.app && !unterDaneben) return <AppBlatt blatt={blatt} zurueck={() => zeige(null)} />
  const bildAdresse = bild ? bild.currentSrc || bild.src : ""
  return (
    <>
      <div role="group" aria-label="Seite" data-kontext-tasten="" className="flex gap-1.5 pb-1" onKeyDownCapture={tastenReihe}>
        <Taste icon={ArrowLeft} name="Zurück" disabled={!lage.zurueck} onSelect={() => window.history.back()} />
        <Taste icon={ArrowRight} name="Vorwärts" disabled={!lage.vor} onSelect={() => window.history.forward()} />
        <Taste icon={RotateCw} name="Neu laden" onSelect={() => window.location.reload()} />
        <Taste icon={Printer} name="Drucken" onSelect={() => wennZu(() => window.print())} />
      </div>
      {text ? (
        <>
          <Trenner />
          <Eintrag icon={Copy} taste={kuerzel("C")} onSelect={() => textKopieren(text)}>
            Kopieren
          </Eintrag>
        </>
      ) : null}
      {verweis ? (
        <>
          <Trenner />
          {verweis.art === "seite" ? (
            <>
              <Eintrag icon={ExternalLink} onSelect={() => window.open(verweis.href, "_blank", "noopener")}>
                Link in neuem Tab öffnen
              </Eintrag>
              <Eintrag icon={Copy} onSelect={() => void kopiere(verweis.wert, "Link kopiert")}>
                Link kopieren
              </Eintrag>
            </>
          ) : (
            <Eintrag icon={verweis.art === "mail" ? Mail : Phone} onSelect={() => void kopiere(verweis.wert, verweis.art === "mail" ? "E-Mail-Adresse kopiert" : "Telefonnummer kopiert", verweis.wert)}>
              {verweis.art === "mail" ? "E-Mail-Adresse kopieren" : "Telefonnummer kopieren"}
            </Eintrag>
          )}
        </>
      ) : null}
      {bild ? (
        <>
          <Trenner />
          <Eintrag icon={BildSymbol} onSelect={() => void bildOeffnen(bild)}>
            Bild in neuem Tab öffnen
          </Eintrag>
          <Eintrag icon={Download} onSelect={() => void bildSpeichern(bild)}>
            Bild speichern
          </Eintrag>
          {kannBildKopieren() ? (
            <Eintrag icon={Copy} onSelect={() => void bildKopieren(bild)}>
              Bild kopieren
            </Eintrag>
          ) : null}
          {/^https?:/.test(bildAdresse) ? (
            <Eintrag icon={Link2} onSelect={() => void kopiere(bildAdresse, "Adresse des Bildes kopiert")}>
              Bildadresse kopieren
            </Eintrag>
          ) : null}
        </>
      ) : null}
      {tabelle ? (
        <>
          <Trenner />
          <Eintrag icon={Table2} onSelect={() => void tabelleKopieren(tabelle)}>
            Tabelle kopieren
          </Eintrag>
        </>
      ) : null}
      <Trenner />
      {abschnitt ? (
        <Eintrag
          icon={Hash}
          onSelect={() => {
            const adresse = new URL(window.location.href)
            adresse.hash = abschnitt
            void kopiere(adresse.href, "Link zum Abschnitt kopiert")
          }}
        >
          Link zum Abschnitt kopieren
        </Eintrag>
      ) : null}
      <Eintrag icon={Link2} onSelect={() => void kopiere(window.location.href, "Link zur Seite kopiert")}>
        Link zur Seite kopieren
      </Eintrag>
      {lage.gerollt ? (
        <Eintrag icon={ArrowUp} onSelect={() => gleiteZu(0)}>
          Nach oben
        </Eintrag>
      ) : null}
      <Trenner />
      {lage.app ? <AppTeil huelle={huelle} daneben={unterDaneben} blatt={blatt} zeige={zeige} /> : <Darstellung />}
      {lage.tastatur ? null : (
        <DropdownMenuLabel className="px-2 pt-2 pb-0.5 text-[0.6875rem] leading-snug font-normal text-muted-foreground">
          <Kappe>Umschalt</Kappe> + Rechtsklick: Menü des Browsers
        </DropdownMenuLabel>
      )}
    </>
  )
}

/** Kleine Taste im Text */
function Kappe({ children }: { children: string }) {
  return <kbd className="rounded-[5px] border border-border bg-card px-1 py-px font-sans text-[0.625rem] font-bold text-foreground shadow-[0_1px_0_var(--ds-linie)]">{children}</kbd>
}

// ---------------------------------------------------------------- Das Menü

/** Ein geöffnetes Menü. Jeder Rechtsklick bekommt ein neues (key), damit es am neuen Ort frisch aufspringt. */
function Offen({ lage, offen, zu, offenJetzt }: { lage: Lage; offen: boolean; zu: () => void; offenJetzt: RefObject<boolean> }) {
  const [huelle, setHuelle] = useState<HTMLDivElement | null>(null)
  /** Geschlossen, weil woanders hingeklickt wurde: Dann bleibt der Fokus dort */
  const aussen = useRef(false)
  const [plan] = useState(() => lageplan(lage.x))
  const [blatt, setBlatt] = useState<Blatt | null>(null)
  const menue = useRef<HTMLDivElement>(null)
  /** Zuletzt mit der Tastatur bedient? Dann bekommt nach dem Wechsel zur Liste ein Eintrag den Fokus, sonst nur das Menü */
  const mitTastatur = useRef(lage.tastatur)

  // Schmales Fenster: Wechselt das Menü zur Liste oder zurück, sind die alten Einträge weg und mit ihnen der Fokus. Er
  // kommt wieder ins Menü: mit der Tastatur auf den ersten Eintrag der Liste, beim Rückweg auf den Eintrag, von dem man kam.
  const gezeigt = useRef<Blatt | null>(null)
  useLayoutEffect(() => {
    if (gezeigt.current === blatt) return
    const kam = gezeigt.current
    gezeigt.current = blatt
    const m = menue.current
    if (!m || plan.unterDaneben) return
    m.scrollTop = 0
    const ziel = !mitTastatur.current ? null : blatt ? m.querySelectorAll<HTMLElement>("[role^='menuitem']:not([data-disabled])")[1] : m.querySelector<HTMLElement>(`[data-blatt="${kam}"]`)
    ;(ziel ?? m).focus({ preventScroll: true })
  }, [blatt, plan.unterDaneben])

  // Rollt die Seite, wird das Fenster kleiner oder verliert es den Fokus, geht das Menü zu (wie beim Browser)
  useEffect(() => {
    if (!offen) return
    const rollen = (e: Event) => {
      if (!(e.target instanceof Element && e.target.closest(HUELLE))) zu()
    }
    window.addEventListener("scroll", rollen, { capture: true, passive: true })
    window.addEventListener("resize", zu)
    window.addEventListener("blur", zu)
    return () => {
      window.removeEventListener("scroll", rollen, { capture: true })
      window.removeEventListener("resize", zu)
      window.removeEventListener("blur", zu)
    }
  }, [offen, zu])

  return createPortal(
    <DismissableLayer.Branch ref={setHuelle} data-kontext-huelle="" className="nicht-drucken">
      {huelle ? (
        <DropdownMenu
          open={offen}
          modal={false}
          onOpenChange={(an) => {
            if (!an) zu()
          }}
        >
          <DropdownMenuTrigger asChild>
            <span aria-hidden="true" className="pointer-events-none fixed size-0" style={{ left: lage.x, top: lage.y }} />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            container={huelle}
            data-kontext-menue=""
            aria-label="Rechtsklick-Menü"
            aria-labelledby={undefined}
            ref={menue}
            side={plan.daneben ? "right" : "bottom"}
            align="start"
            sideOffset={2}
            alignOffset={-2}
            collisionPadding={10}
            loop
            className="z-[80] w-72 rounded-tile p-2 shadow-schwebend"
            onPointerDownCapture={() => {
              mitTastatur.current = false
            }}
            onKeyDownCapture={() => {
              mitTastatur.current = true
            }}
            onKeyDown={(e) => {
              // Schmales Fenster: In der Liste führt Pfeil links zurück, wie aus einem Untermenü
              if (plan.unterDaneben || !blatt || e.key !== "ArrowLeft") return
              e.preventDefault()
              setBlatt(null)
            }}
            onFocusCapture={(e) => {
              // Ein Untermenü schließt sich, wenn der Fokus zu einem anderen Eintrag des Menüs geht. Das merkt es hier
              // nicht selbst: Für alle Fenster und Menüs gilt die ganze Hülle als „gehört dazu“ (Branch), also auch der
              // Eintrag daneben. Ohne diese Zeilen blieben zwei Untermenüs übereinander offen.
              if (!blatt || !plan.unterDaneben) return
              const ziel = e.target
              if (ziel.closest("[role='menu']") === e.currentTarget && !ziel.matches(`[data-blatt="${blatt}"]`)) setBlatt(null)
            }}
            onPointerDownOutside={() => {
              aussen.current = true
            }}
            // Wandert der Fokus woandershin, bleibt das Menü offen. Das passiert über einem offenen Menü der App:
            // Verlässt die Maus dort einen Eintrag, holt sich jenes Menü den Fokus zurück, und dieses hier wäre sofort weg.
            // Zu geht es durch Klick daneben, Esc, eine Wahl, Rollen oder wenn das Fenster den Fokus verliert.
            onFocusOutside={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => {
              // Das Menü gäbe den Fokus seinem unsichtbaren Punkt. Er soll dorthin zurück, wo er vorher war. Außer es
              // wurde woanders hingeklickt, es ist schon ein neues Menü offen oder der Fokus steht längst an einer
              // richtigen Stelle (im Feld nach „Einfügen“).
              e.preventDefault()
              if (aussen.current || offenJetzt.current) return
              const jetzt = document.activeElement
              if (jetzt && jetzt !== document.body && !jetzt.closest(HUELLE)) return
              if (lage.vorher?.isConnected) lage.vorher.focus({ preventScroll: true })
            }}
          >
            <Inhalt lage={lage} huelle={huelle} unterDaneben={plan.unterDaneben} blatt={blatt} zeige={setBlatt} />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </DismissableLayer.Branch>,
    document.body
  )
}

/** Einmal im Root-Layout: lauscht auf den Rechtsklick und zeigt das Menü */
export function KontextMenue() {
  const [lage, setLage] = useState<Lage | null>(null)
  const [offen, setOffen] = useState(false)
  /** Ist gerade ein Menü offen? Fragt das Menü davor, bevor es den Fokus zurückgibt */
  const offenJetzt = useRef(false)

  // Neue Seite (zum Beispiel „Zurück“ mit der Tastatur): Das Menü gehört zur alten
  const pfad = usePfad()
  const [gemerkt, setGemerkt] = useState(pfad)
  if (gemerkt !== pfad) {
    setGemerkt(pfad)
    setOffen(false)
  }

  const zu = useCallback(() => {
    offenJetzt.current = false
    setOffen(false)
  }, [])

  useEffect(() => {
    let nr = 0
    /** Zuletzt mit dem Finger getippt: Dann kommt der Rechtsklick vom langen Drücken */
    let finger = false
    /** Wann die Menü-Taste (oder Umschalt + F10) gedrückt wurde, und wann sie mit Umschalt das Menü des Browsers verlangt hat */
    let taste = -Infinity
    let browser = -Infinity

    const zeiger = (e: PointerEvent) => {
      finger = e.pointerType === "touch"
      taste = -Infinity
      browser = -Infinity
    }
    const tasten = (e: KeyboardEvent) => {
      if (e.key === "ContextMenu" && e.shiftKey) browser = performance.now()
      else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) taste = performance.now()
    }
    const rechts = (e: MouseEvent) => {
      if (e.defaultPrevented) return
      const jetzt = performance.now()
      if (jetzt - browser < 1000) return
      const tastatur = jetzt - taste < 1000
      const art = (e as PointerEvent).pointerType
      // Umschalt + Rechtsklick und langes Drücken am Handy: Das macht weiter der Browser
      if (!tastatur && (e.shiftKey || art === "touch" || (!art && finger))) return
      const ziel = e.target instanceof Element ? e.target : null
      // Videos und Ton: Was man dort braucht (Bild-in-Bild, Tempo, Speichern), kann nur das Menü des Browsers
      if (!ziel || ziel.closest("video, audio")) return
      e.preventDefault()
      // Rechtsklick auf das Menü selbst: Es bleibt einfach offen
      if (ziel.closest(HUELLE)) return
      const neu = lies(e, ziel, tastatur, ++nr)
      offenJetzt.current = true
      setLage(neu)
      setOffen(true)
      if (!tastatur) ring(neu.x, neu.y)
    }

    document.addEventListener("pointerdown", zeiger, true)
    document.addEventListener("keydown", tasten, true)
    document.addEventListener("keyup", tasten, true)
    document.addEventListener("contextmenu", rechts)
    return () => {
      document.removeEventListener("pointerdown", zeiger, true)
      document.removeEventListener("keydown", tasten, true)
      document.removeEventListener("keyup", tasten, true)
      document.removeEventListener("contextmenu", rechts)
    }
  }, [])

  return lage ? <Offen key={lage.nr} lage={lage} offen={offen} zu={zu} offenJetzt={offenJetzt} /> : null
}
// ===== KI ENDE: Eigenes Rechtsklick-Menü (ganze Datei) =====
