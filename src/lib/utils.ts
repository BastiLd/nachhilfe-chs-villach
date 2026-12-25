import { createCn } from "cn/config"

/**
 * Klassen zusammenführen: Bei Widersprüchen gewinnt die spätere Klasse („px-4“ + „px-rand“ → „px-rand“).
 *
 * Die eigenen Design-Tokens aus globals.css müssen hier angemeldet sein. Sonst hält das Werkzeug
 * „text-knopf“ für eine Schriftfarbe und wirft die echte Farbe davor weg (weiße Schrift auf gefüllten
 * Knöpfen ging so verloren), und „rounded-ctl“, „shadow-weich“ oder „gap-gross“ würden gar nicht als
 * Radius, Schatten oder Abstand erkannt.
 * Kommt in globals.css ein Token dazu (--text-…, --radius-…, --shadow-…, --spacing-…), gehört es auch hierher.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "body", "small", "label", "knopf"],
      radius: ["ctl", "tile", "card", "band"],
      shadow: ["weich", "gehoben", "klein", "knopf", "knopf-gedrueckt", "schwebend"],
      spacing: ["kopf", "rand", "gross", "klein"],
    },
    // @utility text-label-caps (Schriftgröße „label“ in Großbuchstaben)
    classGroups: { "font-size": [{ text: ["label-caps"] }] },
  },
})
