"use client"

// ===== KI START: Glas-Ebene der Begrüßung (ganze Datei) =====
// Macht aus den Blasen der Begrüßung echte Seifenblasen und aus der Kugel eine Glaskugel: eine durchsichtige
// Zeichenfläche (WebGL) liegt über dem Blasenfeld und malt über jede Blase nur das, was Glas ausmacht. Der Inhalt
// (Figur, Foto, Fach-Symbol, Logo) bleibt gewöhnliches HTML darunter und scheint durch die Mitte.
//
// Gerechnet wird je Bildpunkt wie bei einer echten Kugel (kein Bild, keine Textur, nichts wird geladen):
//  - Fresnel: Am Rand spiegelt eine Blase stark, in der Mitte fast gar nicht.
//  - Umgebung: ein heller Raum mit einem großen Fenster links oben (mit Fensterkreuz) und einem kleinen Licht
//    rechts unten. Vorne spiegelt sich das Fenster aufrecht, an der Rückseite der Blase noch einmal kopfüber.
//  - Dünner Film: Der Seifenfilm ist unten dicker als oben und in Bewegung. Aus der Dicke ergeben sich die
//    schillernden Farben (Interferenz für Rot, Grün und Blau getrennt gerechnet).
//  - Ein feiner dunkler Rand, damit die Blase auch auf dem hellen Grund Körper hat.
// Echtes „Path Tracing“ (jeden Lichtweg verfolgen) wäre am Handy viel zu langsam; diese Rechnung sieht für Kugeln
// praktisch gleich aus und läuft flüssig, weil nur die Flächen der Blasen gezeichnet werden.
//
// Wo jede Blase gerade ist, liest die Ebene bei jedem Bild aus dem Dokument (Elemente mit `data-glas`). So folgt
// das Glas allem, was Motion bewegt: Aufsteigen, Schweben, Maus-Neigung, Wechsel des Schritts.
// Ohne WebGL (oder wenn der Browser es verliert) meldet die Ebene `false`: Dann zeigt die Begrüßung wieder die
// gemalten Glanzpunkte. Bei „Weniger Bewegung“ steht der Film still und es wird nur bei Änderungen neu gezeichnet.

import { useEffect, useRef } from "react"
import type { MotionValue } from "motion/react"

const ECKEN = `
attribute vec2 aEcke;
uniform vec2 uMitte;
uniform float uRadius;
uniform vec2 uGroesse;
varying vec2 vUv;
void main() {
  vUv = aEcke * 1.04;
  vec2 p = uMitte + aEcke * uRadius * 1.04;
  gl_Position = vec4(p.x / uGroesse.x * 2.0 - 1.0, 1.0 - p.y / uGroesse.y * 2.0, 0.0, 1.0);
}`

const GLAS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uZeit;
uniform float uSaat;
uniform float uDeck;
uniform float uPx;
uniform float uKugel;
uniform vec2 uBlick;

float zufall(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(zufall(i), zufall(i + vec2(1.0, 0.0)), f.x), mix(zufall(i + vec2(0.0, 1.0)), zufall(i + vec2(1.0, 1.0)), f.x), f.y);
}
float wolke(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * rauschen(p); p = p * 2.03 + vec2(11.3, 7.1); a *= 0.5; }
  return s;
}

// Ein rechteckiges Licht (Fenster) in Richtung "mitte"; "halb" ist seine halbe Größe, mit Fensterkreuz
float fenster(vec3 d, vec3 mitte, vec2 halb, float weich, float kreuz) {
  float vorn = dot(d, mitte);
  if (vorn <= 0.02) return 0.0;
  vec3 rechts = normalize(cross(vec3(0.0, 1.0, 0.0), mitte));
  vec3 oben = cross(mitte, rechts);
  vec2 q = vec2(dot(d, rechts), dot(d, oben)) / vorn;
  vec2 a = smoothstep(halb + weich, halb - weich, abs(q));
  float steg = smoothstep(0.0, weich * 1.4, abs(q.x) - 0.022) * smoothstep(0.0, weich * 1.4, abs(q.y) - 0.022);
  return a.x * a.y * mix(1.0, steg, kreuz);
}

// Die Umgebung, die sich spiegelt: oben hell, unten dunkler, dazu zwei Lichter
vec3 umgebung(vec3 d) {
  float h = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.30, 0.34, 0.42), vec3(0.86, 0.92, 1.0), smoothstep(0.05, 0.95, h)) * 0.5;
  // Das Fenster steht flach seitlich oben: So liegt seine Spiegelung nahe am Rand und nicht auf dem Gesicht
  c += vec3(1.0, 0.99, 0.96) * fenster(d, normalize(vec3(-0.70, 0.72, 0.10)), vec2(0.34, 0.46), 0.05, 0.8) * 14.0;
  c += vec3(1.0, 0.93, 0.80) * fenster(d, normalize(vec3(0.74, -0.52, 0.30)), vec2(0.16, 0.22), 0.08, 0.0) * 5.0;
  return c;
}

// Farbe eines dünnen Films: Dicke in Nanometern, Einfallswinkel als Kosinus. Sehr dünn = fast schwarz, dann Farbbänder.
vec3 film(float dicke, float cosT) {
  float n = 1.33;
  float weg = 2.0 * n * dicke * sqrt(1.0 - (1.0 - cosT * cosT) / (n * n));
  return 0.5 - 0.5 * cos(6.2831853 * weg / vec3(650.0, 532.0, 460.0));
}

void main() {
  float r = length(vUv);
  float kante = 1.0 - smoothstep(1.0 - uPx * 1.5, 1.0, r);
  if (kante <= 0.0) discard;
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 n = vec3(vUv.x, -vUv.y, z);
  // Der Blick dreht sich leicht mit der Maus: So wandern die Spiegelungen wie auf einer echten Kugel
  vec3 v = normalize(vec3(uBlick.x * 0.22, -uBlick.y * 0.22, 1.0));
  float cosT = clamp(dot(n, v), 0.0, 1.0);
  float f0 = mix(0.04, 0.09, uKugel);
  float fres = f0 + (1.0 - f0) * pow(1.0 - cosT, 5.0);

  vec3 vorne = umgebung(reflect(-v, n));
  // Rückseite: Die Innenfläche hinten spiegelt dasselbe Fenster kopfüber und kleiner
  vec3 hinten = umgebung(reflect(-v, normalize(vec3(-n.x * 0.82, -n.y * 0.82, z))));

  // Seifenfilm: unten dicker (die Flüssigkeit sinkt), dazu langsam ziehende Schlieren
  float schlieren = wolke(n.xy * 1.7 + vec2(uSaat, uSaat * 0.37) + vec2(uZeit * 0.035, -uZeit * 0.055));
  float dicke = 150.0 + 520.0 * pow(0.5 - 0.5 * n.y, 1.15) + 260.0 * (schlieren - 0.5);
  vec3 farbe = film(dicke, cosT);
  float schillern = mix(1.0, 0.3, uKugel);
  // In der Mitte bleibt die Blase klar und die Spiegelung fast weiß, zum Rand hin nimmt die Farbe des Films zu
  float randnah = smoothstep(0.45, 1.0, r);
  vec3 ton = mix(vec3(1.0), 0.45 + 1.1 * farbe, mix(0.22, 0.9, randnah) * schillern);

  vec3 licht = vorne * (fres + 0.014) * ton;
  licht += hinten * 0.03 * (1.0 - fres) * ton;
  // Schillernder Rand: Dort schaut man schräg durch viel Film
  licht += farbe * pow(r, 5.0) * 0.42 * schillern;
  // Glaskugel: unten rechts sammelt sich das Licht, das durch das Glas fällt
  float brennpunkt = pow(max(dot(normalize(n.xy + 0.0001), normalize(vec2(0.58, -0.62))), 0.0), 6.0) * smoothstep(0.98, 0.55, r) * smoothstep(0.2, 0.7, r);
  licht += vec3(1.0, 0.96, 0.88) * brennpunkt * 0.55 * uKugel;

  licht = 1.0 - exp(-licht * 1.5);
  float a = clamp(max(licht.r, max(licht.g, licht.b)), 0.0, 1.0);
  // Feiner dunkler Rand, damit die Blase auf hellem Grund Körper hat
  float rand = smoothstep(0.84, 0.985, r) * mix(0.20, 0.30, uKugel);
  vec3 randFarbe = vec3(0.10, 0.16, 0.26) * rand * (1.0 - a);
  float deck = kante * uDeck;
  gl_FragColor = vec4((licht + randFarbe) * deck, (a + rand * (1.0 - a)) * deck);
}`

function programm(gl: WebGLRenderingContext) {
  const teil = (art: number, quelle: string) => {
    const s = gl.createShader(art)
    if (!s) return null
    gl.shaderSource(s, quelle)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }
  const v = teil(gl.VERTEX_SHADER, ECKEN)
  const f = teil(gl.FRAGMENT_SHADER, GLAS)
  const p = gl.createProgram()
  if (!v || !f || !p) return null
  gl.attachShader(p, v)
  gl.attachShader(p, f)
  gl.linkProgram(p)
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null
}

/**
 * Die Glas-Ebene. Liegt als letztes Kind im Blasenfeld (das Feld muss `relative` sein) und zeichnet über jedes
 * Element mit `data-glas` ("blase" oder "kugel"). Die Deckkraft kommt von den Vorfahren mit `data-glas-huelle`
 * (dort blendet Motion die Blase ein oder lässt sie zerplatzen). `onGlas(true)` kommt, sobald das erste Bild steht.
 */
export function BlasenGlas({ reduce, zeiger, onGlas }: { reduce: boolean; zeiger: { x: MotionValue<number>; y: MotionValue<number> }; onGlas: (an: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const flaeche = ref.current
    const feld = flaeche?.parentElement
    if (!flaeche || !feld) return
    let gl: WebGLRenderingContext | null = null
    try {
      gl = flaeche.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" })
    } catch {
      gl = null
    }
    const p = gl ? programm(gl) : null
    if (!gl || !p) return
    const g = gl

    g.useProgram(p)
    const puffer = g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER, puffer)
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
    const ecke = g.getAttribLocation(p, "aEcke")
    g.enableVertexAttribArray(ecke)
    g.vertexAttribPointer(ecke, 2, g.FLOAT, false, 0, 0)
    g.enable(g.BLEND)
    // Die Farben sind schon mit der Deckkraft malgenommen (siehe gl_FragColor)
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
    g.clearColor(0, 0, 0, 0)
    const u = (name: string) => g.getUniformLocation(p, name)
    const ort = { mitte: u("uMitte"), radius: u("uRadius"), groesse: u("uGroesse"), zeit: u("uZeit"), saat: u("uSaat"), deck: u("uDeck"), px: u("uPx"), kugel: u("uKugel"), blick: u("uBlick") }

    let weg = false
    let bild = 0
    let gemeldet = false
    let verloren = false
    const beginn = performance.now()

    const anpassen = () => {
      // Höchstens doppelte Auflösung: Mehr sieht man bei weichen Spiegelungen nicht, es kostet aber Akku
      const dichte = Math.min(window.devicePixelRatio || 1, 2)
      const b = Math.max(1, Math.round(flaeche.clientWidth * dichte))
      const h = Math.max(1, Math.round(flaeche.clientHeight * dichte))
      if (flaeche.width !== b || flaeche.height !== h) {
        flaeche.width = b
        flaeche.height = h
      }
    }

    const zeichne = (jetzt: number) => {
      if (weg || verloren) return
      anpassen()
      const rahmen = flaeche.getBoundingClientRect()
      if (rahmen.width < 1 || rahmen.height < 1) return
      const mx = flaeche.width / rahmen.width
      const my = flaeche.height / rahmen.height
      g.viewport(0, 0, flaeche.width, flaeche.height)
      g.clear(g.COLOR_BUFFER_BIT)
      g.uniform2f(ort.groesse, flaeche.width, flaeche.height)
      g.uniform1f(ort.zeit, reduce ? 0 : (jetzt - beginn) / 1000)
      g.uniform2f(ort.blick, zeiger.x.get(), zeiger.y.get())
      const blasen = feld.querySelectorAll<HTMLElement>("[data-glas]")
      for (let i = 0; i < blasen.length; i++) {
        const el = blasen[i]
        const r = el.getBoundingClientRect()
        const radius = (Math.min(r.width, r.height) / 2) * mx
        if (radius < 3) continue
        // Deckkraft: alle Hüllen bis zum Feld malgenommen (Einblenden beim Aufsteigen, Zerplatzen). Der berechnete Wert,
        // nicht der am Element: Motion lässt die Deckkraft vom Browser animieren und schreibt sie erst am Ende hin.
        let deck = 1
        for (let h = el.closest<HTMLElement>("[data-glas-huelle]"); h && h !== feld; h = h.parentElement?.closest<HTMLElement>("[data-glas-huelle]") ?? null) {
          deck *= Number(getComputedStyle(h).opacity)
        }
        if (!(deck > 0.01)) continue
        // Weicher Beginn: Solange eine Blase noch schnell aufsteigt (und erst halb zu sehen ist), bleibt das Glas
        // zurückhaltend. So fällt nicht auf, wenn es der Bewegung um ein Bild nachläuft.
        deck = deck * deck * deck
        g.uniform2f(ort.mitte, (r.left + r.width / 2 - rahmen.left) * mx, (r.top + r.height / 2 - rahmen.top) * my)
        g.uniform1f(ort.radius, radius)
        g.uniform1f(ort.px, 1 / radius)
        g.uniform1f(ort.saat, i * 17.31 + 3.7)
        g.uniform1f(ort.deck, Math.min(1, deck))
        g.uniform1f(ort.kugel, el.dataset.glas === "kugel" ? 1 : 0)
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
      }
      if (!gemeldet) {
        gemeldet = true
        onGlas(true)
      }
    }

    // Mit Bewegung: jedes Bild. Bei „Weniger Bewegung“: nur die ersten zwei Sekunden (Einblenden), danach nur bei Änderungen.
    const schleife = (jetzt: number) => {
      zeichne(jetzt)
      if (weg || verloren) return
      if (!reduce || jetzt - beginn < 2000) bild = requestAnimationFrame(schleife)
    }
    bild = requestAnimationFrame(schleife)

    const neu = () => {
      if (reduce) requestAnimationFrame(zeichne)
    }
    const beobachter = new ResizeObserver(neu)
    beobachter.observe(feld)
    window.addEventListener("resize", neu)

    const kontextWeg = (e: Event) => {
      e.preventDefault()
      verloren = true
      cancelAnimationFrame(bild)
      onGlas(false)
    }
    flaeche.addEventListener("webglcontextlost", kontextWeg)

    return () => {
      weg = true
      cancelAnimationFrame(bild)
      beobachter.disconnect()
      window.removeEventListener("resize", neu)
      flaeche.removeEventListener("webglcontextlost", kontextWeg)
      onGlas(false)
      // Aufräumen, aber den Kontext behalten: Beim Entwickeln läuft dieser Effekt zweimal hintereinander auf
      // derselben Zeichenfläche, und ein verworfener Kontext käme nicht wieder
      g.deleteBuffer(puffer)
      g.deleteProgram(p)
    }
  }, [reduce, zeiger, onGlas])

  // Etwas höher als das Feld: Blasen schweben oben ein Stück hinaus, die Kugel unten
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute -top-12 left-0 h-[calc(100%+4.5rem)] w-full" />
}
// ===== KI ENDE: Glas-Ebene der Begrüßung (ganze Datei) =====
