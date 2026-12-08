// Das kleine Skript für den <head> und die Namen, die es braucht. Es läuft beim Laden der Seite, noch bevor der
// Browser zeichnet. Was es abdeckt und wer die Merkmale wieder löst, steht in components/shell/erst-besuch.tsx.
//
// Diese Datei hat bewusst KEIN "use client". Das Root-Layout läuft am Server und setzt den Text direkt ins HTML.
// Käme der Text aus einer "use client"-Datei, bekäme der Server statt des Textes nur einen Verweis darauf. Der
// Browser müsste dann beim Einlesen der Seite mitten im <head> auf das Nachladen warten. Dabei verliert React
// (19.3-Canary in Next 16.4) die Stelle im Dokument, verwirft die fertige Seite und baut sie neu auf
// (Fehler #418, zu sehen als kurzes Flackern, bei schnellem Laden bei etwa jedem 15. Aufruf).
// Darum: hier nur feste Werte, keine Hooks, keine Importe aus "use client"-Dateien.

import { einstellungenStandard } from "@/lib/beispiel"

/** Unter diesem Namen liegt der Stand der App im Browser (localStorage) */
export const SPEICHER_NAME = "nachhilfe-prototyp-v3"

/**
 * Bis Dezember 2026 war das Orange der App #F59B15, jetzt ist es genau das CHS-Orange #F59D15. Ein früher
 * gespeichertes Erscheinungsbild mit dem alten Wert gilt darum als Standard und nicht als eigene Farbe.
 */
export const ALTES_ORANGE = "#F59B15"

/** Merkmal am <html>: erster Besuch der Startseite, gleich geht es zur Begrüßung */
export const ERSTBESUCH = "data-erstbesuch"
/** Merkmal am <html>: Es gibt einen gespeicherten Stand, der Inhalt wartet kurz darauf */
export const LOKAL = "data-lokal"
/** Merkmal „eigenes Erscheinungsbild gespeichert“ (gelöst von shell/erscheinungsbild.tsx) */
export const AUSSEHEN_MERKMAL = "data-aussehen"

const standard = einstellungenStandard.aussehen

/**
 * Läuft beim Laden der Seite, bevor etwas gezeichnet wird. Liest nur, schreibt nichts in den Speicher.
 * Eigenes Aussehen = andere Haupt- oder Akzentfarbe, andere Rundung oder Experten-Einstellungen (gespeichert wird
 * aufgeräumt, „experte“ gibt es also nur, wenn etwas vom Standard abweicht).
 */
export const START_SKRIPT = `(function(){try{var h=document.documentElement,r=localStorage.getItem(${JSON.stringify(SPEICHER_NAME)}),g=r?JSON.parse(r):null;var b=${JSON.stringify(process.env.NEXT_PUBLIC_BASIS ?? "")},p=location.pathname;if((p==="/"||p===b||p===b+"/")&&(!g||g.begruesst!==true))h.setAttribute("${ERSTBESUCH}","");if(g)h.setAttribute("${LOKAL}","");var a=g&&g.einstellungen&&g.einstellungen.aussehen,o=(b&&p.indexOf(b)===0?p.slice(b.length):p).split("/")[1],f=function(w,s){return typeof w==="string"&&w.toUpperCase()!==s};if(a&&typeof a==="object"&&o!=="plattform"&&o!=="willkommen"&&(a.experte||f(a.hauptfarbe,${JSON.stringify(standard.hauptfarbe.toUpperCase())})||(f(a.akzentfarbe,${JSON.stringify(standard.akzentfarbe.toUpperCase())})&&f(a.akzentfarbe,${JSON.stringify(ALTES_ORANGE)}))||(typeof a.radius==="number"&&a.radius!==${standard.radius})))h.setAttribute("${AUSSEHEN_MERKMAL}","")}catch(e){}})()`
