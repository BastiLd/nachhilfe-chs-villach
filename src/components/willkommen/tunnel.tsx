"use client"

// ===== KI START: Tunnel der Begrüßung (ganze Datei) =====
// Der Hintergrund aller Schritte: ein Tunnel aus Punkt-Ringen, durch den man langsam fliegt (WebGL, eigene
// Zeichenfläche hinter dem Inhalt). Jeder Ring ist ein abgerundetes Viereck aus Punkten; nahe Ringe sind groß und
// weit auseinander, ferne klein und dicht, so entsteht die Tiefe.
//  - Der Fluchtpunkt folgt der Maus und, wo das Handy seine Lage von selbst meldet, dem Neigen des Handys.
//  - Beim Wechsel des Schritts gibt es einen kurzen Rausch: Der Tunnel beschleunigt, die Punkte ziehen sich zu
//    Strichen, die Farbe läuft zur Farbe des neuen Schritts.
// Die Idee stammt aus einem Video über eine Begrüßung als 3D-Tunnel, hier in den hellen Farben der Bühne.
// Ohne WebGL bleibt die Fläche leer. „Weniger Bewegung“: Der Tunnel steht still (ein ruhiges Muster).

import { useEffect, useRef } from "react"
import type { MotionValue } from "motion/react"

const ECKEN = `attribute vec2 aEcke; void main() { gl_Position = vec4(aEcke, 0.0, 1.0); }`

const TUNNEL = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uGroesse;
uniform vec2 uMitte;
uniform float uFahrt;
uniform float uRausch;
uniform float uDeck;
uniform vec3 uFarbe;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uGroesse.y - gl_FragCoord.y) - uMitte;
  vec2 q = p / (min(uGroesse.x, uGroesse.y) * 0.62);
  // Abstand von der Mitte, gemessen als abgerundetes Viereck
  float r = pow(pow(abs(q.x), 4.0) + pow(abs(q.y), 4.0), 0.25);
  if (r < 0.03) discard;
  // Tiefe: nahe der Mitte ist es weit weg. Die Ringe liegen in gleichen Abständen der Tiefe.
  float dichte = 1.35;
  float ringe = dichte / r + uFahrt;
  float ri = fract(ringe);
  float nummer = floor(ringe);
  float winkel = atan(q.y, q.x) / 6.2831853 + 0.5;
  float anzahl = 40.0;
  float di = fract(winkel * anzahl + nummer * 0.5);
  // Abstand zum nächsten Punkt, zurückgerechnet in Bildmaß (damit die Punkte rund bleiben)
  float dr = (ri - 0.5) * (r * r / dichte);
  float da = (di - 0.5) * (6.2831853 * r / anzahl);
  // Im Rausch werden die Punkte zu Strichen in Flugrichtung
  float streck = 1.0 + uRausch * 8.0;
  float gross = 0.0135 * r * (1.0 + 0.5 * r);
  float punkt = 1.0 - smoothstep(gross * 0.5, gross, length(vec2(dr / streck, da)));
  // In der Ferne und am Rand blendet der Tunnel aus
  float sicht = smoothstep(0.05, 0.32, r) * (1.0 - smoothstep(1.3, 2.2, r));
  float a = punkt * sicht * uDeck;
  gl_FragColor = vec4(uFarbe * a, a);
}`

/** Farbe der Punkte je Schritt (die kräftige Farbe aus der Überschrift des Schritts) */
const FARBEN: [number, number, number][] = [
  [0.36, 0.45, 0.55],
  [0.64, 0.19, 0.31],
  [0.11, 0.35, 0.54],
  [0.58, 0.34, 0.0],
  [0.23, 0.23, 0.65],
  [0.07, 0.44, 0.29],
]

export function Tunnel({
  reduce,
  zeiger,
  schritt,
  ruhe,
}: {
  reduce: boolean
  zeiger: { x: MotionValue<number>; y: MotionValue<number> }
  schritt: number
  /** Vor und während des Vorspanns ist der Tunnel noch nicht zu sehen */
  ruhe: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  // Der laufende Stand für die Zeichenschleife (sie läuft durch, ohne bei jedem Schritt neu zu starten)
  const stand = useRef({ schritt, ruhe, reduce, rausch: 0 })
  const { x, y } = zeiger

  useEffect(() => {
    const s = stand.current
    // Neuer Schritt: kurzer Rausch
    if (s.schritt !== schritt && !reduce) s.rausch = 1
    s.schritt = schritt
    s.ruhe = ruhe
    s.reduce = reduce
  }, [schritt, ruhe, reduce])

  useEffect(() => {
    const flaeche = ref.current
    if (!flaeche) return
    let gl: WebGLRenderingContext | null = null
    try {
      gl = flaeche.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" })
    } catch {
      gl = null
    }
    if (!gl) return
    const g = gl
    const teil = (art: number, quelle: string) => {
      const t = g.createShader(art)
      if (!t) return null
      g.shaderSource(t, quelle)
      g.compileShader(t)
      return g.getShaderParameter(t, g.COMPILE_STATUS) ? t : null
    }
    const v = teil(g.VERTEX_SHADER, ECKEN)
    const f = teil(g.FRAGMENT_SHADER, TUNNEL)
    const p = g.createProgram()
    if (!v || !f || !p) return
    g.attachShader(p, v)
    g.attachShader(p, f)
    g.bindAttribLocation(p, 0, "aEcke")
    g.linkProgram(p)
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return
    g.useProgram(p)
    const puffer = g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER, puffer)
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
    g.enableVertexAttribArray(0)
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
    g.enable(g.BLEND)
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
    g.clearColor(0, 0, 0, 0)
    const ort = (name: string) => g.getUniformLocation(p, name)
    const o = { groesse: ort("uGroesse"), mitte: ort("uMitte"), fahrt: ort("uFahrt"), rausch: ort("uRausch"), deck: ort("uDeck"), farbe: ort("uFarbe") }

    let weg = false
    let bild = 0
    let zuletzt = performance.now()
    let fahrt = 0
    let deck = 0
    let neigX = 0
    let neigY = 0
    const anfang = FARBEN[stand.current.schritt] ?? FARBEN[0]
    const farbe: [number, number, number] = [anfang[0], anfang[1], anfang[2]]

    const zeichne = (jetzt: number) => {
      if (weg) return
      const s = stand.current
      const dt = Math.min(0.05, (jetzt - zuletzt) / 1000)
      zuletzt = jetzt
      // Weiche, schwache Punkte: Mehr als anderthalbfache Auflösung sieht man nicht
      const dichte = Math.min(window.devicePixelRatio || 1, 1.5)
      const b = Math.max(1, Math.round(flaeche.clientWidth * dichte))
      const h = Math.max(1, Math.round(flaeche.clientHeight * dichte))
      if (flaeche.width !== b || flaeche.height !== h) {
        flaeche.width = b
        flaeche.height = h
      }
      s.rausch = Math.max(0, s.rausch - dt * 1.9)
      const rausch = s.rausch * s.rausch
      if (!s.reduce) fahrt += dt * (0.16 + rausch * 5.5)
      deck += ((s.ruhe ? 0 : 1) - deck) * Math.min(1, dt * 2.2)
      const ziel = FARBEN[s.schritt] ?? FARBEN[0]
      for (let i = 0; i < 3; i++) farbe[i] += (ziel[i] - farbe[i]) * Math.min(1, dt * 3.5)
      g.viewport(0, 0, b, h)
      g.clear(g.COLOR_BUFFER_BIT)
      g.uniform2f(o.groesse, b, h)
      // Der Fluchtpunkt liegt im oberen Drittel und wandert mit Maus und Neigung
      g.uniform2f(o.mitte, b * (0.5 + x.get() * 0.07 + neigX), h * (0.37 + y.get() * 0.05 + neigY))
      g.uniform1f(o.fahrt, fahrt)
      g.uniform1f(o.rausch, rausch)
      g.uniform1f(o.deck, deck * (0.42 + rausch * 0.3))
      g.uniform3f(o.farbe, farbe[0], farbe[1], farbe[2])
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
      // Bei „Weniger Bewegung“ reicht ein Bild, sobald alles eingeblendet ist
      if (!s.reduce || deck < 0.98 || s.ruhe) bild = requestAnimationFrame(zeichne)
      else bild = 0
    }
    bild = requestAnimationFrame(zeichne)
    const wecke = () => {
      if (!bild && !weg) {
        zuletzt = performance.now()
        bild = requestAnimationFrame(zeichne)
      }
    }
    const neigen = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || stand.current.reduce) return
      neigX = Math.min(0.12, Math.max(-0.12, e.gamma / 250))
      neigY = Math.min(0.1, Math.max(-0.1, (e.beta - 45) / 300))
    }
    window.addEventListener("deviceorientation", neigen)
    window.addEventListener("resize", wecke)
    const takt = window.setInterval(wecke, 400)
    return () => {
      weg = true
      cancelAnimationFrame(bild)
      window.clearInterval(takt)
      window.removeEventListener("deviceorientation", neigen)
      window.removeEventListener("resize", wecke)
      g.deleteBuffer(puffer)
      g.deleteProgram(p)
    }
  }, [x, y])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 size-full" />
}
// ===== KI ENDE: Tunnel der Begrüßung (ganze Datei) =====
