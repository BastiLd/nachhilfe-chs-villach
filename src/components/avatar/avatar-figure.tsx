"use client"

// ===== KI START: Avatar-Figur im Stil „Knete“ (ganze Datei) =====
// Eigener, verspielter Figuren-Stil (bewusst NICHT realistisch):
//  - weiche Farbverläufe statt harter Schattenkanten; jede Form bekommt Licht von links oben
//  - großer Kopf, kurzer Hals, kompakter Körper, ca. 2,4 Köpfe hoch
//  - große Augen mit farbiger Iris, Pupille und Lichtpunkt, kräftige Brauen, Wangen
//  - Haar und Hüte folgen dem Kopfumriss; Locken und Afro bestehen aus Kreisen (nichts Spitzes)
//  - Arme und Beine sind weiche Schläuche; das Bein endet IN der Schuhöffnung
//  - Hände: ruhend ein weicher Fäustling mit Daumenballen, winkend eine offene Hand mit vier runden Fingern
//
// Ebenen (hinten → vorne):
//   Haar hinten · Bodenschatten · Beine/Schuhe/Hose · [Oberkörper: Rock · Hals · Oberteil · Arme · Schal ·
//   [Kopf: Ohren · Kopf · Gesicht · Haar vorne · Brille · Kopfbedeckung] · winkender Arm]
//   Die Beine liegen bewusst NICHT im Oberkörper: Beim Gehen bleibt der Standfuß am Boden, während der Körper wippt.
//
// Bewegung (Motion, unterbrechbar), nur wenn `lebendig`, `winken` oder `gehen` gesetzt ist:
//  - Kopfform, Körperbau, Arme, Hände und Beine verwandeln sich weich (gleiche Punktzahl, Feder)
//  - Hut fällt mit Stauchen und Nachfedern; Brille rutscht auf die Nase; neue Frisur ploppt auf
//  - Ruhezustand: blinzeln und atmen (nur der Oberkörper, die Füße bleiben stehen)
//  - `winken`: der Arm schwingt hoch, der Unterarm winkt, die Hand schwingt ein wenig nach
//  - `gehen`: Gang aus `gangPose` (avatar-form.ts). Motion ruft in jedem Bild den Gang-Motor auf, der die Formen
//    direkt am SVG setzt, ohne dass React neu zeichnet. Takt und Kraft kommen von außen (`gang`, z. B. beim
//    Hereinlaufen passend zum Weg) oder laufen gleichmäßig auf der Stelle.
//  - „Weniger Bewegung“: keine Schleifen, Formen wechseln ohne Feder, die Figur steht
// Ohne diese Angaben wird ein ruhiges, leichtes SVG ohne Motion gezeichnet (Listen, kleine Profilbilder).

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react"
import { animate, AnimatePresence, motion, useAnimationFrame, type MotionValue, type Transition } from "motion/react"

import { useWenigerBewegung } from "@/hooks/use-weniger-bewegung"
import {
  augenfarben,
  haarfarben,
  hautfarben,
  helligkeit,
  hosenfarben,
  mix,
  schuhfarben,
  shade,
  stofffarben,
  type AvatarConfig,
} from "@/lib/avatar"
import {
  armMitFaust,
  armMitOffenerHand,
  armPunkte,
  band,
  beinLage,
  beinPunkte,
  blickTransform,
  BODEN,
  faust,
  GANG,
  gangPose,
  gesichtMasse,
  glied,
  haarForm,
  haarTransform,
  HANDGELENK,
  handLage,
  KINN,
  koerperMasse,
  kopfMasse,
  kopfRand,
  kopfTransform,
  norm,
  offeneHand,
  querLinie,
  RUHE,
  rumpfPfad,
  rumpfTransform,
  SAUM,
  schattenTransform,
  schuhForm,
  teilKurve,
  umriss,
  unterRand,
  winkHub,
  winkPunkte,
  type GangPose,
  type Koerper,
  type Kopf,
  type Laufplan,
  type Pt,
} from "@/lib/avatar-form"

export type AvatarCrop = "ganz" | "buste" | "kopf" | "figur"

/** Teil, das in der Laden-Vorschau farbig bleibt (alles andere wird grau) */
export type AvatarTeil = "haut" | "gesicht" | "haar" | "brille" | "hut" | "oberteil" | "hose" | "schuhe"

const GRAU: Record<AvatarTeil, string> = {
  haut: "#DCD8E4",
  gesicht: "#DCD8E4",
  haar: "#C4BFD0",
  brille: "#A8A2B8",
  hut: "#CDC8D8",
  oberteil: "#E6E2EC",
  hose: "#CFCAD9",
  schuhe: "#BBB5C8",
}

/** Ausschnitte. Über dem Kopf bleibt Platz für Dutt, Bommel und Bleistiftspitze. */
const viewBoxes: Record<AvatarCrop, string> = {
  figur: "-8 -8 136 168",
  ganz: "1 -4 118 118",
  buste: "13 -3 94 94",
  kopf: "18 -4 84 84",
}

const FORM_FEDER: Transition = { type: "spring", stiffness: 170, damping: 19, mass: 1 }
const TINTE = "#231B33"
const LID = "#3A2733"
const MUND = "#6A2438"
const SCHATTEN = "#2B1846" // Schattenton (dunkles Violett statt Schwarz)

const z = (v: number) => Math.round(v * 100) / 100

type Ton = { h: string; m: string; d: string }

/** Drei Töne einer Farbe: Licht, Grundton, Schatten */
function toene(farbe: string, hell = 0.16, dunkel = 0.2): Ton {
  return { h: shade(farbe, hell), m: farbe, d: mix(shade(farbe, -dunkel), SCHATTEN, 0.14) }
}

function hautToene(farbe: string): Ton {
  return { h: mix(farbe, "#FFF6EC", 0.34), m: farbe, d: mix(shade(farbe, -0.14), "#A23A5C", 0.16) }
}

type Farben = {
  haut: Ton
  haar: Ton
  stoff: Ton
  hose: Ton
  schuh: Ton
  hut: Ton
  auge: string
  braue: string
}

type Url = (name: string) => string
type Id = (name: string) => string

/** Gehen von außen steuern (z. B. beim Hereinlaufen), damit Schritte und zurückgelegter Weg zusammenpassen */
export type GangSteuerung = {
  /** Doppelschritte seit dem Losgehen (0,5 = ein Schritt) */
  takt: MotionValue<number>
  /** 0 = steht still, 1 = volles Gehen (Anlaufen und Abbremsen dazwischen) */
  kraft: MotionValue<number>
  /** Laufrichtung im Bild: Die Figur schaut dorthin und lehnt sich leicht hinein */
  richtung?: -1 | 0 | 1
  /** Gehen mit Weg (wird beim Start gemessen): Dann stehen die Füße am Boden fest, während der Rahmen weiterzieht */
  plan?: { readonly current: Laufplan | null }
}

type Props = {
  config: AvatarConfig
  crop?: AvatarCrop
  /** Blinzeln und Atmen im Ruhezustand; Formen wechseln weich */
  lebendig?: boolean
  className?: string
  /** Beschriftung für Screenreader; ohne Titel ist die Figur Dekoration */
  title?: string
  /** Eine Hand ist zum Winken gehoben */
  winken?: boolean
  /** Geht: ohne `gang` gleichmäßig auf der Stelle */
  gehen?: boolean
  /** Takt und Kraft des Gehens von außen (nur zusammen mit `gehen`) */
  gang?: GangSteuerung
  /** Eine Haltung aus dem Gang still zeichnen (Prüfbilder): Takt, Kraft 0 … 1, Richtung, Weg */
  gehBild?: { takt: number; kraft?: number; richtung?: number; plan?: Laufplan }
  /** Mit `winken`: einen Zeitpunkt beim Heben der Hand still zeichnen (0 = Arm hängt, 1 = winkt; Prüfbilder) */
  hebBild?: number
  /** Vorschau wie im Laden: nur dieses Teil farbig, der Rest als graue Figur */
  silhouette?: AvatarTeil
}

export function AvatarFigure({
  config,
  crop = "ganz",
  lebendig = false,
  className,
  title,
  winken = false,
  gehen = false,
  gang,
  gehBild,
  hebBild,
  silhouette,
}: Props) {
  // Auf dem Server und beim ersten Zeichnen im Browser gleich (false), damit das HTML zusammenpasst
  const reduce = useWenigerBewegung()
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const id: Id = (name) => `${uid}-${name}`
  const url: Url = (name) => `url(#${uid}-${name})`

  const K = kopfMasse[config.kopf]
  const Bk = koerperMasse[config.koerper]
  const G = gesichtMasse(K)
  const { L, R, T } = kopfRand(K)

  const grau = (teil: AvatarTeil, farbe: string) => (silhouette && silhouette !== teil ? GRAU[teil] : farbe)
  const hautFarbe = grau(silhouette === "gesicht" ? "gesicht" : "haut", hautfarben[config.haut] ?? hautfarben[1])
  const haarFarbe = grau("haar", haarfarben[config.haarfarbe] ?? haarfarben[1])
  const stoffFarbe = grau("oberteil", stofffarben[config.oberteilfarbe] ?? stofffarben[0])
  const F: Farben = {
    haut: hautToene(hautFarbe),
    haar: toene(haarFarbe, 0.2, 0.24),
    stoff: toene(stoffFarbe),
    hose: toene(grau("hose", hosenfarben[config.hosenfarbe] ?? hosenfarben[0])),
    schuh: toene(grau("schuhe", schuhfarben[config.schuhfarbe] ?? schuhfarben[0])),
    hut: toene(grau("hut", stofffarben[config.hutfarbe] ?? stofffarben[0])),
    auge: augenfarben[config.augen] ?? augenfarben[0],
    braue: mix(shade(haarfarben[config.haarfarbe] ?? haarfarben[1], -0.28), "#3A2530", 0.25),
  }
  const mitGesicht = !silhouette || silhouette === "gesicht" || silhouette === "haut"
  const mitBrille = config.brille !== "keine" && (!silhouette || silhouette === "brille")
  const mitHut = config.hut !== "keine" && (!silhouette || silhouette === "hut")
  const mitBeinen = crop === "figur"

  // Motion nur, wenn sich wirklich etwas bewegt
  const bewegt = (lebendig || gehen || winken) && !reduce
  const weich = lebendig && !reduce
  const laufen = gehen && !reduce
  // Beim Gehen setzt der Gang-Motor die Formen von Armen und Beinen, nicht die Feder
  const weichGlieder = weich && !laufen
  const atmen = lebendig && !reduce && !laufen
  // Haltung beim Zeichnen: Ruhe oder ein still gezeichnetes Bild aus dem Gang
  const pose = gehBild ? gangPose(gehBild.takt, gehBild.kraft ?? 1, gehBild.richtung ?? 0, gehBild.plan) : RUHE
  // Winkt die Figur schon beim ersten Zeichnen, ist die Hand gleich oben; kommt das Winken später, hebt sie sich
  const [winkenAnfang] = useState(winken)

  // Teile, die beim Gehen mitlaufen, melden sich hier an; der Motor ruft sie in jedem Bild auf
  const [schreiber] = useState(() => new Set<Schreiber>())
  const register = useMemo<GangRegister | null>(
    () =>
      laufen
        ? {
            an: (s) => {
              schreiber.add(s)
              return () => {
                schreiber.delete(s)
              }
            },
          }
        : null,
    [laufen, schreiber]
  )
  // Oberkörper, Kopf, Blick, Haar hinten und Bodenschatten
  const svgRef = useRef<SVGSVGElement>(null)
  const ganzWerte = useCallback(
    (p: GangPose): Werte => ({
      "t:rumpf": rumpfTransform(p),
      "t:kopf": kopfTransform(p),
      "t:haar": haarTransform(p, T),
      "t:blick": blickTransform(p),
      "t:schatten": schattenTransform(p),
    }),
    [T]
  )
  useGangTeil(svgRef, ganzWerte, register, pose)
  const ganz = ganzWerte(pose)

  // Unter Mützen schaut oben kein Haar heraus
  const kuppel = mitHut && config.hut !== "kopfhoerer"
  const haar = haarForm(config.frisur, K)
  const haarClip = kuppel ? url("unterhut") : undefined
  const kopfPfad = umriss(K)
  const kittel = config.oberteil === "kittel"
  const oben: Ton = kittel
    ? toene(silhouette && silhouette !== "oberteil" ? GRAU.oberteil : "#F7F6F2", 0.02, 0.12)
    : config.oberteil === "schal"
      ? // Pulli unter dem Schal: heller (bei hellem Schal dunkler), damit sich der Schal abhebt
        toene(helligkeit(stoffFarbe) > 0.8 ? mix(stoffFarbe, "#7F88B0", 0.4) : mix(stoffFarbe, "#FFFFFF", 0.58))
      : F.stoff
  const kurzarm = config.oberteil === "shirt" || config.oberteil === "streifen" || config.oberteil === "rechner"
  const ohren = !haar.ohneOhren
  const armProps = { Bk, url, kurzarm, oberteil: config.oberteil, weich: weichGlieder, falte: F.haut.d }

  return (
    <svg
      ref={svgRef}
      viewBox={viewBoxes[crop]}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      overflow="visible"
    >
      <defs>
        <Verlauf id={id("haut")} ton={F.haut} x1={60 - K.w * 0.32} y1={T} x2={60 + K.w * 0.3} y2={KINN + 8} />
        <Verlauf id={id("hautteil")} ton={F.haut} />
        {/* Arm und Hand teilen sich einen Verlauf: So gibt es am Handgelenk keine Naht */}
        <Verlauf id={id("armhaut-l")} ton={F.haut} {...armLicht(Bk, -1)} />
        <Verlauf id={id("armhaut-r")} ton={F.haut} {...armLicht(Bk, 1)} />
        {winken ? <Verlauf id={id("winkhaut")} ton={F.haut} {...winkLicht(Bk)} /> : null}
        <Verlauf id={id("haar")} ton={F.haar} x1={60 - K.w * 0.42} y1={T - 8} x2={60 + K.w * 0.42} y2={KINN + 24} />
        <Verlauf id={id("stoff")} ton={oben} x1={60 - Bk.s - 6} y1={78} x2={60 + Bk.s + 8} y2={SAUM + 4} />
        <Verlauf id={id("hose")} ton={F.hose} x1={60 - Bk.p} y1={108} x2={60 + Bk.p} y2={146} />
        <Verlauf id={id("schuh")} ton={F.schuh} />
        <Verlauf id={id("hut")} ton={F.hut} x1={60 - K.w * 0.42} y1={T - 10} x2={60 + K.w * 0.4} y2={T + K.h * 0.5} />
        {/* Kugel-Licht: heller Fleck links oben, weicher Schatten rechts unten */}
        <radialGradient id={id("licht")} cx="0.32" cy="0.25" r="0.92">
          <Lichtstufen />
        </radialGradient>
        {/* Weicher Glanz auf der Hand (im hellen Hautton, nicht weiß). Er endet, bevor die Hand im Unterarm steckt:
            So entsteht am Handgelenk keine Kante. Ruhende Hand: Handgelenk oben, winkende Hand: Handgelenk unten. */}
        <radialGradient id={id("handglanz")} cx="0.42" cy="0.6" r="0.4">
          <stop offset="0" stopColor={F.haut.h} stopOpacity="0.55" />
          <stop offset="1" stopColor={F.haut.h} stopOpacity="0" />
        </radialGradient>
        {winken ? (
          <radialGradient id={id("winkglanz")} cx="0.45" cy="0.45" r="0.38">
            <stop offset="0" stopColor={F.haut.h} stopOpacity="0.55" />
            <stop offset="1" stopColor={F.haut.h} stopOpacity="0" />
          </radialGradient>
        ) : null}
        {/* dasselbe Licht für Oberteil und Ärmel gemeinsam, damit keine Naht entsteht */}
        <radialGradient id={id("lichtk")} gradientUnits="userSpaceOnUse" cx={60 - Bk.s * 0.5} cy={88} r={47}>
          <Lichtstufen />
        </radialGradient>
        <radialGradient id={id("wange")}>
          <stop offset="0" stopColor="#FF6F91" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#FF6F91" stopOpacity="0.22" />
          <stop offset="1" stopColor="#FF6F91" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("boden")}>
          <stop offset="0" stopColor={SCHATTEN} stopOpacity="0.26" />
          <stop offset="0.7" stopColor={SCHATTEN} stopOpacity="0.1" />
          <stop offset="1" stopColor={SCHATTEN} stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("kopf")}>
          <Form d={kopfPfad} weich={weich} />
        </clipPath>
        <clipPath id={id("rumpf")}>
          <Form d={rumpfPfad(Bk)} weich={weich} />
        </clipPath>
        {kuppel ? (
          <clipPath id={id("unterhut")}>
            <path d={unterRand(K, hutRand[config.hut] ?? 0.3)} />
          </clipPath>
        ) : null}
      </defs>

      <GangKontext value={register}>
        {/* Ohne Beine atmet die ganze Figur; mit Beinen nur der Oberkörper (die Füße bleiben am Boden) */}
        <Atmen bewegt={bewegt} an={atmen && !mitBeinen}>
          {/* Haar hinter Kopf und Körper: folgt beim Gehen Oberkörper und Kopf und schwingt nach */}
          <Atmen bewegt={bewegt} an={atmen && mitBeinen}>
            <g data-g="t:haar" transform={ganz["t:haar"]}>
              <g clipPath={haarClip}>
                <Plopp name={`h-${config.frisur}`} an={weich} x={60} y={K.cy}>
                  {haar.kreiseHinten.map(([cx, cy, r], i) => (
                    <circle key={i} cx={z(cx)} cy={z(cy)} r={z(r)} fill={url("haar")} />
                  ))}
                  {haar.hinten.map((d, i) => (
                    <path key={i} d={d} fill={url("haar")} />
                  ))}
                  {haar.gummi ? (
                    <g transform={`rotate(${haar.gummi.winkel} ${z(haar.gummi.cx)} ${z(haar.gummi.cy)})`}>
                      <ellipse cx={z(haar.gummi.cx)} cy={z(haar.gummi.cy)} rx={haar.gummi.rx} ry={haar.gummi.ry} fill={silhouette ? shade(F.haar.m, -0.2) : F.stoff.m} />
                      <ellipse cx={z(haar.gummi.cx - 1)} cy={z(haar.gummi.cy - 0.8)} rx={z(haar.gummi.rx * 0.5)} ry={z(haar.gummi.ry * 0.35)} fill="#fff" opacity={0.35} />
                    </g>
                  ) : null}
                  {haar.knoten && !kuppel ? (
                    <g>
                      <circle cx={z(haar.knoten[0])} cy={z(haar.knoten[1])} r={z(haar.knoten[2])} fill={url("haar")} />
                      <circle cx={z(haar.knoten[0])} cy={z(haar.knoten[1])} r={z(haar.knoten[2])} fill={url("licht")} />
                    </g>
                  ) : null}
                </Plopp>
              </g>
            </g>
          </Atmen>

          {mitBeinen ? (
            <>
              <ellipse data-g="t:schatten" transform={ganz["t:schatten"]} cx={60} cy={BODEN + 0.6} rx={29} ry={4.2} fill={url("boden")} />
              <Bein seite={-1} Bk={Bk} config={config} F={F} url={url} weich={weichGlieder} pose={pose} />
              <Bein seite={1} Bk={Bk} config={config} F={F} url={url} weich={weichGlieder} pose={pose} />
            </>
          ) : null}

          <g data-g="t:rumpf" transform={ganz["t:rumpf"]}>
            <Atmen bewegt={bewegt} an={atmen && mitBeinen}>
              {mitBeinen && config.hose === "rock" ? <Rock Bk={Bk} F={F} url={url} weich={weichGlieder} pose={pose} /> : null}

              {/* Kapuze des Hoodies liegt hinter dem Hals */}
              {config.oberteil === "hoodie" ? <ellipse cx={60} cy={80.6} rx={11.2} ry={5.4} fill={oben.d} /> : null}

              {/* Hals, im Schatten des Kinns */}
              <path d="M53.6 68 L66.4 68 L67 83 L53 83 Z" fill={url("haut")} />
              <path d="M53.6 68 L66.4 68 L67 83 L53 83 Z" fill={F.haut.d} opacity={0.5} />

              <Oberteil config={config} Bk={Bk} F={F} oben={oben} url={url} weich={weich} silhouette={silhouette} />

              {/* Arme: links hängt, rechts hängt oder winkt */}
              <Arm seite={-1} {...armProps} pose={pose} />
              {winken ? null : <Arm seite={1} {...armProps} pose={pose} />}

              {config.oberteil === "schal" ? <Schal F={F} /> : null}

              <g data-g="t:kopf" transform={ganz["t:kopf"]}>
                {/* Ohren */}
                {ohren
                  ? ([-1, 1] as const).map((s) => (
                      <Ort key={s} x={s < 0 ? L - 0.4 : R + 0.4} y={G.ohrY} weich={weich}>
                        <circle r={5.3} fill={url("hautteil")} />
                        <circle cx={-s * 0.8} cy={0.3} r={2.7} fill={F.haut.d} opacity={0.55} />
                      </Ort>
                    ))
                  : null}

                {/* Kopf mit weichem Licht */}
                <Form d={kopfPfad} weich={weich} fill={url("haut")} />
                <Form d={kopfPfad} weich={weich} fill={url("licht")} />

                {/* Schatten des Haars auf der Stirn */}
                {haar.vorne && !haar.stoppel ? (
                  <g clipPath={url("kopf")}>
                    <path d={haar.vorne.bereich} fill={F.haut.d} opacity={0.55} transform="translate(0 1.7)" />
                  </g>
                ) : null}

                {/* Gesicht (gezeichnet für eine Augenlinie bei y = 50, dann an den Kopf geschoben). Beim Gehen schaut
                    es in die Laufrichtung; der Kopf schneidet es ab, damit die Wangen nie über den Rand ragen. */}
                {mitGesicht ? (
                  <g clipPath={url("kopf")}>
                    <Ort y={G.augeY - 50} weich={weich}>
                      <g data-g="t:blick" transform={ganz["t:blick"]}>
                        <Gesicht config={config} F={F} ax={G.augeX} url={url} id={id} blinzeln={lebendig && !reduce} />
                      </g>
                    </Ort>
                  </g>
                ) : null}

                {/* Haar vor dem Kopf */}
                <g clipPath={haarClip}>
                  <Plopp name={`v-${config.frisur}`} an={weich} x={60} y={T + 6}>
                    {haar.vorne ? (
                      <>
                        <clipPath id={id("ansatz")}>
                          <path d={haar.vorne.bereich} />
                        </clipPath>
                        <g clipPath={url("ansatz")}>
                          <path d={haar.vorne.d} fill={haar.stoppel ? F.haar.m : url("haar")} opacity={haar.stoppel ? 0.5 : 1} />
                        </g>
                      </>
                    ) : null}
                    {haar.kreiseVorne.map(([cx, cy, r], i) => (
                      <circle key={i} cx={z(cx)} cy={z(cy)} r={z(r)} fill={url("haar")} />
                    ))}
                    {haar.linien.map((d, i) => (
                      <path key={i} d={d} stroke={F.haar.d} strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" fill="none" />
                    ))}
                    {haar.glanz.map((d, i) => (
                      <path key={i} d={d} stroke="#fff" strokeOpacity={helligkeit(F.haar.m) > 0.6 ? 0.5 : 0.22} strokeWidth={2.4} strokeLinecap="round" fill="none" />
                    ))}
                  </Plopp>
                </g>

                {/* Brille (schaut mit dem Gesicht) */}
                <Ort y={G.augeY - 50} weich={weich}>
                  <g data-g="t:blick" transform={ganz["t:blick"]}>
                    <Auftritt name={mitBrille ? config.brille : null} an={weich} von={{ opacity: 0, y: -7 }} feder={{ type: "spring", stiffness: 420, damping: 18 }}>
                      <Brille art={config.brille} ax={G.augeX} farbe={silhouette && silhouette !== "brille" ? GRAU.brille : TINTE} />
                    </Auftritt>
                  </g>
                </Ort>

                {/* Kopfbedeckung */}
                <Hutfall name={mitHut ? `${config.hut}-${config.kopf}` : null} an={weich} x={60} y={T + K.h * 0.3}>
                  <Kopfbedeckung art={config.hut} K={K} F={F} url={url} id={id} ohrY={G.ohrY} haarHoehe={haar.hoehe} />
                </Hutfall>
              </g>

              {/* Winkender Arm: hebt sich aus der hängenden Haltung, wenn das Winken später beginnt (nach dem Hereinlaufen) */}
              {winken ? (
                <WinkeArm {...armProps} weich={weich} bewegt={bewegt} winkt={lebendig && !reduce} heben={bewegt && !winkenAnfang} hebBild={hebBild} />
              ) : null}
            </Atmen>
          </g>
        </Atmen>
        {laufen ? <GangMotor schreiber={schreiber} gang={gang} /> : null}
      </GangKontext>
    </svg>
  )
}

/** Unterer Rand der Mützen in Kopf-Koordinaten (ab hier ist wieder Haar zu sehen) */
const hutRand: Partial<Record<AvatarConfig["hut"], number>> = { muetze: 0.3, cap: 0.27, globus: 0.3, bleistift: 0.3 }

// ---------------------------------------------------------------------------
// Bausteine
// ---------------------------------------------------------------------------

function Lichtstufen() {
  return (
    <>
      <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
      <stop offset="0.36" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.68" stopColor={SCHATTEN} stopOpacity="0" />
      <stop offset="1" stopColor={SCHATTEN} stopOpacity="0.2" />
    </>
  )
}

/** Farbverlauf Licht → Grundton → Schatten, schräg von links oben nach rechts unten */
function Verlauf({ id, ton, x1, y1, x2, y2 }: { id: string; ton: Ton; x1?: number; y1?: number; x2?: number; y2?: number }) {
  const fest = x1 !== undefined
  return (
    <linearGradient
      id={id}
      gradientUnits={fest ? "userSpaceOnUse" : "objectBoundingBox"}
      x1={fest ? x1 : 0.15}
      y1={fest ? y1 : 0}
      x2={fest ? x2 : 0.85}
      y2={fest ? y2 : 1}
    >
      <stop offset="0" stopColor={ton.h} />
      <stop offset="0.5" stopColor={ton.m} />
      <stop offset="1" stopColor={ton.d} />
    </linearGradient>
  )
}

type FormProps = {
  d: string
  /** Schlüssel für den Gang-Motor (data-g) */
  g?: string
  weich: boolean
  fill?: string
  opacity?: number
  stroke?: string
  strokeWidth?: number
  strokeOpacity?: number
  strokeLinecap?: "round"
}

/** Pfad, der seine Form weich wechselt (nur wenn `weich`) */
function Form({ d, weich, g, ...rest }: FormProps) {
  if (!weich) return <path data-g={g} d={d} {...rest} />
  return <motion.path data-g={g} initial={false} animate={{ d }} transition={FORM_FEDER} {...rest} />
}

/** Gruppe an einem Ort; wandert weich, wenn sich der Ort ändert */
function Ort({ x = 0, y = 0, weich, children }: { x?: number; y?: number; weich: boolean; children: React.ReactNode }) {
  if (!weich) return <g transform={`translate(${z(x)} ${z(y)})`}>{children}</g>
  return (
    <motion.g initial={false} animate={{ x, y }} transition={FORM_FEDER}>
      {children}
    </motion.g>
  )
}

/** Atmet im Ruhezustand leicht (hebt und senkt sich); gleiche Struktur mit und ohne Atmen, damit nichts neu entsteht */
function Atmen({ bewegt, an, children }: { bewegt: boolean; an: boolean; children: React.ReactNode }) {
  if (!bewegt) return <g>{children}</g>
  return (
    <motion.g
      animate={an ? { y: [0, -1.1, 0] } : { y: 0 }}
      transition={an ? { duration: 3.6, ease: "easeInOut", repeat: Infinity } : { duration: 0.3, ease: "easeOut" }}
    >
      {children}
    </motion.g>
  )
}

// ===== KI START: Gang-Motor =====
// Beim Gehen ändern sich in jedem Bild viele Formen (Beine, Arme, Hände) und Gruppen (Oberkörper, Kopf).
// Statt React 60-mal pro Sekunde neu zeichnen zu lassen, melden sich die Teile beim Motor an. Der Motor
// rechnet einmal pro Bild die Haltung (`gangPose`) und jedes Teil setzt seine Attribute direkt am SVG.
// Jedes bewegte Element trägt dafür `data-g="d:name"` (Pfad) oder `data-g="t:name"` (transform).

/** Werte eines Teils je Haltung: "d:…" = Pfad, "t:…" = transform (undefined = keins) */
type Werte = Record<string, string | undefined>
type Schreiber = (pose: GangPose) => void
type GangRegister = { an: (s: Schreiber) => () => void }

const GangKontext = createContext<GangRegister | null>(null)

/** Setzt die Werte an allen passenden Elementen unter `wurzel` (nur Schlüssel, die dieses Teil kennt) */
function setzen(wurzel: Element, werte: Werte) {
  wurzel.querySelectorAll("[data-g]").forEach((el) => {
    const k = el.getAttribute("data-g")
    if (!k || !(k in werte)) return
    const v = werte[k]
    const attr = k.startsWith("t:") ? "transform" : "d"
    if (v === undefined) el.removeAttribute(attr)
    else el.setAttribute(attr, v)
  })
}

/** Ein Teil läuft beim Gehen mit; danach steht wieder die gezeichnete Haltung da (wie im HTML, meist die Ruhe) */
function useGangTeil(ref: React.RefObject<Element | null>, rechne: (p: GangPose) => Werte, register: GangRegister | null, danach: GangPose) {
  useEffect(() => {
    const wurzel = ref.current
    if (!register || !wurzel) return
    const ab = register.an((p) => setzen(wurzel, rechne(p)))
    return () => {
      ab()
      setzen(wurzel, rechne(danach))
    }
  }, [ref, rechne, register, danach])
}

/** Sanftes Anlaufen, wenn die Figur ohne Steuerung auf der Stelle geht */
const anlauf = (s: number) => {
  const t = Math.min(1, s / 0.5)
  return t * t * (3 - 2 * t)
}

/** Treibt den Gang an: in jedem Bild Takt und Kraft lesen, Haltung rechnen, an alle Teile geben */
function GangMotor({ schreiber, gang }: { schreiber: Set<Schreiber>; gang?: GangSteuerung }) {
  const zuletzt = useRef("")
  useAnimationFrame((zeit) => {
    const takt = gang ? gang.takt.get() : zeit / 1000 / GANG.takt
    const kraft = gang ? gang.kraft.get() : anlauf(zeit / 1000)
    // Steht der Takt (z. B. vor dem Losgehen), muss nichts neu gesetzt werden
    const schluessel = `${takt.toFixed(4)}|${kraft.toFixed(4)}`
    if (schluessel === zuletzt.current) return
    zuletzt.current = schluessel
    const pose = gangPose(takt, kraft, gang?.richtung ?? 0, gang?.plan?.current ?? undefined)
    schreiber.forEach((s) => s(pose))
  })
  return null
}
// ===== KI ENDE: Gang-Motor =====

/** Dreht eine Gruppe um einen festen Punkt (Zeichen-Koordinaten) */
function Schwung({
  bewegt,
  punkt,
  winkel,
  dauer,
  pause = 0,
  zeiten,
  children,
}: {
  bewegt: boolean
  punkt: Pt
  /** Schleife durch diese Winkel; null = Ruhe */
  winkel: number[] | null
  dauer: number
  pause?: number
  zeiten?: number[]
  children: React.ReactNode
}) {
  if (!bewegt) return <g>{children}</g>
  return (
    <motion.g
      style={{ transformBox: "view-box", originX: `${z(punkt[0])}px`, originY: `${z(punkt[1])}px` }}
      animate={{ rotate: winkel ?? 0 }}
      transition={
        winkel
          ? { duration: dauer, times: zeiten, repeat: Infinity, repeatDelay: pause, ease: "easeInOut" }
          : { type: "spring", stiffness: 200, damping: 18 }
      }
    >
      {children}
    </motion.g>
  )
}

/** Neues Teil ploppt auf (Frisur); ohne Bewegung einfach da */
function Plopp({ name, an, x, y, children }: { name: string; an: boolean; x: number; y: number; children: React.ReactNode }) {
  if (!an) return <g>{children}</g>
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.g
        key={name}
        style={{ transformBox: "view-box", originX: `${z(x)}px`, originY: `${z(y)}px` }}
        initial={{ scale: 0.86, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.08 } }}
        transition={{ type: "spring", stiffness: 420, damping: 20 }}
      >
        {children}
      </motion.g>
    </AnimatePresence>
  )
}

/** Teil erscheint und verschwindet (Brille) */
function Auftritt({
  name,
  an,
  von,
  feder,
  children,
}: {
  name: string | null
  an: boolean
  von: { opacity: number; y: number }
  feder: Transition
  children: React.ReactNode
}) {
  if (!an) return name ? <g>{children}</g> : null
  return (
    <AnimatePresence initial={false}>
      {name ? (
        <motion.g key={name} initial={von} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }} transition={feder}>
          {children}
        </motion.g>
      ) : null}
    </AnimatePresence>
  )
}

/** Hut fällt von oben, staucht sich und federt nach */
function Hutfall({ name, an, x, y, children }: { name: string | null; an: boolean; x: number; y: number; children: React.ReactNode }) {
  if (!an) return name ? <g>{children}</g> : null
  return (
    <AnimatePresence initial={false}>
      {name ? (
        <motion.g
          key={name}
          style={{ transformBox: "view-box", originX: `${z(x)}px`, originY: `${z(y)}px` }}
          initial={{ opacity: 1, y: -44, scaleX: 1, scaleY: 1 }}
          animate={{
            opacity: 1,
            y: [-44, 0, -3, 0],
            scaleX: [0.96, 1.08, 0.98, 1],
            scaleY: [1.06, 0.86, 1.04, 1],
            transition: { duration: 0.62, times: [0, 0.42, 0.7, 1], ease: ["easeIn", "easeOut", "easeInOut"] },
          }}
          exit={{ y: -16, opacity: 0, transition: { duration: 0.2, ease: "easeIn" } }}
        >
          {children}
        </motion.g>
      ) : null}
    </AnimatePresence>
  )
}

// ---------------------------------------------------------------------------
// Gesicht (Augenlinie bei y = 50; ax = Abstand der Augen von der Mitte)
// ---------------------------------------------------------------------------

type Auge = { offen: number; zu?: boolean; blickX?: number; blickY?: number; gross?: number; iris?: number }

const gesichtArt: Record<
  AvatarConfig["gesicht"],
  { links: Auge; rechts: Auge; braueL: [number, number]; braueR: [number, number] }
> = {
  // braue: [Höhe (negativ = höher), Neigung (positiv = außen höher)]
  froh: { links: { offen: 1 }, rechts: { offen: 1 }, braueL: [0, 0], braueR: [0, 0] },
  lachend: { links: { offen: 1 }, rechts: { offen: 1 }, braueL: [-1.4, 0.6], braueR: [-1.4, 0.6] },
  neugierig: { links: { offen: 1, blickX: 0.9, blickY: -0.7 }, rechts: { offen: 1, blickX: 0.9, blickY: -0.7 }, braueL: [-1, 0.4], braueR: [-3, 1] },
  verschmitzt: { links: { offen: 0.72, blickX: 1.2 }, rechts: { offen: 0.72, blickX: 1.2 }, braueL: [1, -1.2], braueR: [-2.4, 1.6] },
  zwinkernd: { links: { offen: 1 }, rechts: { offen: 1, zu: true }, braueL: [-1.6, 0.8], braueR: [0.8, -0.4] },
  staunend: { links: { offen: 1, gross: 1.08, iris: 4.1 }, rechts: { offen: 1, gross: 1.08, iris: 4.1 }, braueL: [-3.2, 0.8], braueR: [-3.2, 0.8] },
}

function Gesicht({ config, F, ax, url, id, blinzeln }: { config: AvatarConfig; F: Farben; ax: number; url: Url; id: Id; blinzeln: boolean }) {
  const g = config.gesicht
  const art = gesichtArt[g]
  const my = 63.4 // Mundlinie
  const wx = ax + 7.4 // Wangen

  return (
    <g>
      {/* Wangen */}
      <ellipse cx={z(60 - wx)} cy={58.6} rx={6.2} ry={4.3} fill={url("wange")} />
      <ellipse cx={z(60 + wx)} cy={58.6} rx={6.2} ry={4.3} fill={url("wange")} />

      {config.detail === "sommersprossen" ? (
        <g fill={mix(F.haut.d, "#8A4B2A", 0.45)} opacity={0.7}>
          {[
            [-1.8, 55.6],
            [1.2, 54.2],
            [3.6, 56.8],
          ].flatMap(([dx, y]) => [
            <circle key={`l${dx}`} cx={z(60 - wx + dx)} cy={y} r={0.85} />,
            <circle key={`r${dx}`} cx={z(60 + wx - dx)} cy={y} r={0.85} />,
          ])}
        </g>
      ) : null}
      {config.detail === "muttermal" ? <circle cx={z(60 + ax + 2.4)} cy={62.6} r={1.05} fill={mix(F.haut.d, "#4A2A1E", 0.6)} /> : null}
      {config.detail === "pflaster" ? (
        <g transform={`rotate(-16 ${z(60 + wx)} 58.4)`}>
          <rect x={z(60 + wx - 5.4)} y={55.7} width={10.8} height={5.4} rx={2.7} fill="#F6D2A8" />
          <rect x={z(60 + wx - 1.8)} y={55.7} width={3.6} height={5.4} fill="#EABF8C" />
          <rect x={z(60 + wx - 5.4)} y={55.7} width={10.8} height={5.4} rx={2.7} fill="none" stroke="#C99560" strokeOpacity={0.35} strokeWidth={0.5} />
        </g>
      ) : null}

      {/* Nase: kleiner weicher Bogen */}
      <path d="M58.2 56.2 Q60 58.6 61.8 56.2" stroke={F.haut.d} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <path d="M58.2 56.2 Q60 58.6 61.8 56.2" stroke={SCHATTEN} strokeOpacity={0.14} strokeWidth={1.7} strokeLinecap="round" fill="none" />

      {/* Mund */}
      {g === "froh" ? <path d={`M54.6 ${my - 0.6} Q60 ${my + 5.2} 65.4 ${my - 0.6}`} stroke={MUND} strokeWidth={2.3} strokeLinecap="round" fill="none" /> : null}
      {g === "zwinkernd" ? <path d={`M54.2 ${my - 0.9} Q60.4 ${my + 6.2} 66 ${my - 1.4}`} stroke={MUND} strokeWidth={2.3} strokeLinecap="round" fill="none" /> : null}
      {g === "verschmitzt" ? (
        <g stroke={MUND} strokeLinecap="round" fill="none">
          <path d={`M55.2 ${my + 1.4} Q61 ${my + 4.4} 66 ${my - 1.6}`} strokeWidth={2.3} />
          <path d={`M66.4 ${my - 3.1} Q67.6 ${my - 1.7} 66.8 ${my - 0.2}`} strokeWidth={1.3} />
        </g>
      ) : null}
      {g === "neugierig" ? <ellipse cx={60.5} cy={my + 1.6} rx={2.3} ry={2.7} fill={MUND} /> : null}
      {g === "lachend" ? (
        <g>
          <clipPath id={id("mund")}>
            <path d={`M53.6 ${my - 1.2} Q60 ${my + 1.2} 66.4 ${my - 1.2} C66.4 ${my + 4.6} 63.4 ${my + 7.4} 60 ${my + 7.4} C56.6 ${my + 7.4} 53.6 ${my + 4.6} 53.6 ${my - 1.2} Z`} />
          </clipPath>
          <g clipPath={url("mund")}>
            <rect x={52} y={my - 3} width={16} height={12} fill={MUND} />
            <ellipse cx={60} cy={my + 6.9} rx={3.9} ry={2.7} fill="#F27C96" />
            {/* Zahnreihe folgt der Oberlippe */}
            <path d={`M53 ${my - 2} L67 ${my - 2} L66.4 ${my + 0.9} Q60 ${my + 3.3} 53.6 ${my + 0.9} Z`} fill="#fff" />
          </g>
          <path d={`M53.3 ${my - 1.3} Q60 ${my + 1.2} 66.7 ${my - 1.3}`} stroke={MUND} strokeWidth={1.7} strokeLinecap="round" fill="none" />
        </g>
      ) : null}
      {g === "staunend" ? (
        <g>
          <ellipse cx={60} cy={my + 2.4} rx={3.5} ry={4.3} fill={MUND} />
          <ellipse cx={60} cy={my + 4.9} rx={2.2} ry={1.5} fill="#F27C96" />
        </g>
      ) : null}

      {/* Augenbrauen: kurze, dicke, runde Bögen */}
      {(
        [
          [-1, art.braueL],
          [1, art.braueR],
        ] as const
      ).map(([s, [hoch, neigung]]) => {
        const x = 60 + s * ax
        const y = 39.6 + hoch
        const innen = `${z(x - s * 5)} ${z(y + 0.9 + neigung * 0.5)}`
        const aussen = `${z(x + s * 5.4)} ${z(y + 1.2 - neigung * 0.5)}`
        return <path key={s} d={`M${innen} Q${z(x + s * 0.4)} ${z(y - 2)} ${aussen}`} stroke={F.braue} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      })}

      <Augen links={art.links} rechts={art.rechts} ax={ax} farbe={F.auge} rand={mix(F.haut.d, SCHATTEN, 0.3)} id={id} url={url} blinzeln={blinzeln} />
    </g>
  )
}

/** Große Augen: weiß, farbige Iris, dunkle Pupille, zwei Lichtpunkte, feine Lidlinie */
function Augen({
  links,
  rechts,
  ax,
  farbe,
  rand,
  id,
  url,
  blinzeln,
}: {
  links: Auge
  rechts: Auge
  ax: number
  farbe: string
  rand: string
  id: Id
  url: Url
  blinzeln: boolean
}) {
  const [zaehler, setZaehler] = useState(0)
  useEffect(() => {
    if (!blinzeln) return
    let timer: ReturnType<typeof setTimeout>
    const naechstes = () => {
      timer = setTimeout(
        () => {
          setZaehler((n) => n + 1)
          naechstes()
        },
        2600 + Math.random() * 3200
      )
    }
    naechstes()
    return () => clearTimeout(timer)
  }, [blinzeln])

  const cy = 50.4
  const inhalt = (
    <>
      <linearGradient id={id("iris")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={shade(farbe, -0.45)} />
        <stop offset="0.55" stopColor={farbe} />
        <stop offset="1" stopColor={shade(farbe, 0.22)} />
      </linearGradient>
      <linearGradient id={id("augweiss")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D5DAEE" />
        <stop offset="0.4" stopColor="#fff" />
      </linearGradient>
      {(
        [
          [-1, links, "al"],
          [1, rechts, "ar"],
        ] as const
      ).map(([s, a, name]) => {
        const x = z(60 + s * ax)
        if (a.zu) {
          return <path key={name} d={`M${z(x - 5.6)} 51.6 Q${x} 45.6 ${z(x + 5.6)} 51.6`} stroke={LID} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        }
        const k = a.gross ?? 1
        const rx = z(6.1 * k)
        const ryU = z(7.3 * k)
        const ryO = z(ryU * a.offen)
        // unten eine halbe Ellipse, oben je nach Lid flacher
        const form = `M${z(x - rx)} ${cy} A${rx} ${ryO} 0 0 1 ${z(x + rx)} ${cy} A${rx} ${ryU} 0 0 1 ${z(x - rx)} ${cy} Z`
        const ix = z(x + (a.blickX ?? 0))
        const iy = z(49.7 + (a.blickY ?? 0) + (a.offen < 1 ? 1.1 : 0))
        const ir = a.iris ?? 5.1
        // Lidlinie: nur der obere Bogen; bei halb geschlossenem Auge die ganze Kante
        const c = a.offen < 1 ? 1 : 0.84
        const sn = Math.sqrt(1 - c * c)
        const lid = `M${z(x - rx * c)} ${z(cy - ryO * sn)} A${rx} ${ryO} 0 0 1 ${z(x + rx * c)} ${z(cy - ryO * sn)}`
        return (
          <g key={name}>
            <clipPath id={id(name)}>
              <path d={form} />
            </clipPath>
            <path d={form} fill={url("augweiss")} stroke={rand} strokeOpacity={0.5} strokeWidth={0.6} />
            <g clipPath={url(name)}>
              <circle cx={ix} cy={iy} r={ir} fill={url("iris")} />
              <circle cx={ix} cy={iy} r={ir} fill="none" stroke={shade(farbe, -0.55)} strokeOpacity={0.5} strokeWidth={0.7} />
              <circle cx={ix} cy={iy} r={2.6} fill="#16101F" />
              <circle cx={z(ix - 1.9)} cy={z(iy - 2)} r={1.65} fill="#fff" />
              <circle cx={z(ix + 2)} cy={z(iy + 2)} r={0.8} fill="#fff" opacity={0.75} />
            </g>
            <path d={lid} stroke={LID} strokeWidth={1.45} strokeLinecap="round" fill="none" />
          </g>
        )
      })}
    </>
  )

  if (!blinzeln) return <g>{inhalt}</g>
  return (
    <motion.g
      key={zaehler}
      style={{ originX: 0.5, originY: 0.55 }}
      animate={zaehler ? { scaleY: [1, 0.08, 1] } : undefined}
      transition={{ duration: 0.18, ease: "easeInOut" }}
    >
      {inhalt}
    </motion.g>
  )
}

function Brille({ art, ax, farbe }: { art: AvatarConfig["brille"]; ax: number; farbe: string }) {
  const l = z(60 - ax - 0.2)
  const r = z(60 + ax + 0.2)
  const rahmen = { stroke: farbe, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  const glanz = (x: number) => <path d={`M${z(x - 4.6)} 49 L${z(x - 2)} 46.4`} stroke="#fff" strokeOpacity={0.75} strokeWidth={1.3} strokeLinecap="round" />
  const buegel = (
    <>
      <path d={`M${z(l - 8.9)} 49.6 L${z(l - 13.4)} 48.6`} {...rahmen} strokeWidth={2} />
      <path d={`M${z(r + 8.9)} 49.6 L${z(r + 13.4)} 48.6`} {...rahmen} strokeWidth={2} />
    </>
  )
  if (art === "rund")
    return (
      <g>
        {buegel}
        <circle cx={l} cy={51} r={8.7} {...rahmen} strokeWidth={2} fill="#fff" fillOpacity={0.14} />
        <circle cx={r} cy={51} r={8.7} {...rahmen} strokeWidth={2} fill="#fff" fillOpacity={0.14} />
        <path d={`M${z(l + 8.7)} 50 Q60 48 ${z(r - 8.7)} 50`} {...rahmen} strokeWidth={2} />
        {glanz(l)}
        {glanz(r)}
      </g>
    )
  if (art === "eckig")
    return (
      <g>
        {buegel}
        <rect x={z(l - 9.2)} y={43.4} width={18.4} height={15} rx={4.6} {...rahmen} strokeWidth={2.1} fill="#fff" fillOpacity={0.14} />
        <rect x={z(r - 9.2)} y={43.4} width={18.4} height={15} rx={4.6} {...rahmen} strokeWidth={2.1} fill="#fff" fillOpacity={0.14} />
        <path d={`M${z(l + 9.2)} 49.4 Q60 47.6 ${z(r - 9.2)} 49.4`} {...rahmen} strokeWidth={2.1} />
        {glanz(l)}
        {glanz(r)}
      </g>
    )
  if (art === "halbrand")
    return (
      <g>
        {buegel}
        {[l, r].map((x) => (
          <g key={x}>
            <path d={`M${z(x - 9.4)} 46.6 C${z(x - 9.4)} 62 ${z(x + 9.4)} 62 ${z(x + 9.4)} 46.6 Z`} fill="#fff" fillOpacity={0.14} stroke={farbe} strokeOpacity={0.45} strokeWidth={1} />
            <path d={`M${z(x - 9.8)} 46.8 C${z(x - 6)} 43.2 ${z(x + 6)} 43.2 ${z(x + 9.8)} 46.8`} {...rahmen} strokeWidth={3.2} />
          </g>
        ))}
        <path d={`M${z(l + 9.6)} 46.4 Q60 45 ${z(r - 9.6)} 46.4`} {...rahmen} strokeWidth={2} />
      </g>
    )
  // Sonnenbrille
  return (
    <g>
      {buegel}
      {[l, r].map((x) => (
        <g key={x}>
          <path
            d={`M${z(x - 9.6)} 45.4 C${z(x - 9.6)} 43.6 ${z(x - 8.4)} 42.8 ${z(x - 6.8)} 42.8 L${z(x + 6.8)} 42.8 C${z(x + 8.4)} 42.8 ${z(x + 9.6)} 43.6 ${z(x + 9.6)} 45.4 C${z(x + 9.6)} 61 ${z(x - 9.6)} 61 ${z(x - 9.6)} 45.4 Z`}
            fill="#2A2140"
            stroke={farbe}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          <path d={`M${z(x - 5.6)} 49.8 L${z(x - 1.6)} 45.6 M${z(x - 1.8)} 51.4 L${z(x + 1.4)} 48`} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.3} strokeLinecap="round" />
        </g>
      ))}
      <path d={`M${z(l + 9.6)} 46.2 Q60 44.6 ${z(r - 9.6)} 46.2`} {...rahmen} strokeWidth={2.4} />
    </g>
  )
}

// ---------------------------------------------------------------------------
// Oberteil
// ---------------------------------------------------------------------------

function Oberteil({
  config,
  Bk,
  F,
  oben,
  url,
  weich,
  silhouette,
}: {
  config: AvatarConfig
  Bk: Koerper
  F: Farben
  oben: Ton
  url: Url
  weich: boolean
  silhouette?: AvatarTeil
}) {
  const art = config.oberteil
  const d = rumpfPfad(Bk)
  const bunt = !silhouette || silhouette === "oberteil"
  const rundhals = art === "shirt" || art === "streifen" || art === "rechner" || art === "pulli" || art === "schal"
  const bund = art === "pulli" || art === "hoodie" || art === "schal"
  const kragenFarbe = silhouette && silhouette !== "oberteil" ? "#F2F0F6" : mix("#FFFFFF", F.stoff.m, 0.1)

  return (
    <g>
      <Form d={d} weich={weich} fill={url("stoff")} />

      {art === "streifen" ? (
        <g clipPath={url("rumpf")}>
          {[86.5, 93.5, 100.5, 107.5, 114.5].map((y) => (
            <rect key={y} x={30} y={y} width={60} height={3.2} fill="#fff" opacity={bunt ? 0.88 : 0.5} />
          ))}
        </g>
      ) : null}

      <Form d={d} weich={weich} fill={url("lichtk")} opacity={0.75} />

      {/* Bund unten */}
      {bund ? (
        <g clipPath={url("rumpf")}>
          <rect x={30} y={SAUM - 4.4} width={60} height={6} fill={oben.d} opacity={0.55} />
        </g>
      ) : null}

      {/* Latzhose: Hose reicht bis zur Brust */}
      {config.hose === "latzhose" ? <Latz Bk={Bk} F={F} url={url} /> : null}

      {/* Halsausschnitt */}
      {rundhals ? (
        <g>
          <path d="M53.2 79 L66.8 79 L66.8 80.6 Q60 88 53.2 80.6 Z" fill={url("haut")} />
          <path d="M53.2 79 L66.8 79 L66.8 80.6 Q60 88 53.2 80.6 Z" fill={F.haut.d} opacity={0.42} />
          <path d="M52.9 80.4 Q60 88.6 67.1 80.4" stroke={art === "pulli" || art === "schal" ? oben.d : oben.h} strokeWidth={art === "pulli" || art === "schal" ? 3.2 : 1.9} strokeLinecap="round" fill="none" />
        </g>
      ) : null}

      {art === "rechner" ? (
        <g opacity={bunt ? 1 : 0.5}>
          <rect x={51.6} y={91.6} width={16.8} height={19} rx={3.4} fill="#2B2F5C" />
          <rect x={54} y={94} width={12} height={4.4} rx={1.4} fill="#BFEBCB" />
          {[0, 1, 2].map((c) =>
            [0, 1, 2].map((r) => (
              <rect key={`${c}-${r}`} x={54 + c * 4.4} y={100.3 + r * 3.2} width={3.2} height={2.2} rx={0.9} fill={c === 2 && r === 2 ? "#FF7A45" : "#E6E5FF"} />
            ))
          )}
        </g>
      ) : null}

      {art === "hoodie" ? (
        <g>
          <path d="M54 79 L66 79 L66 80.2 Q60 86.6 54 80.2 Z" fill={url("haut")} />
          <path d="M54 79 L66 79 L66 80.2 Q60 86.6 54 80.2 Z" fill={F.haut.d} opacity={0.42} />
          {/* Kapuzenrand läuft vorne zusammen */}
          <path d="M50.4 80 C51.6 85.4 56 88.6 60 89.6 C64 88.6 68.4 85.4 69.6 80" stroke={oben.h} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M57.4 90.4 L56.8 100.4 M62.6 90.4 L63.2 100.4" stroke="#fff" strokeOpacity={0.92} strokeWidth={1.4} strokeLinecap="round" />
          <circle cx={56.8} cy={101.4} r={1.3} fill="#fff" />
          <circle cx={63.2} cy={101.4} r={1.3} fill="#fff" />
          <path d="M51 108.4 Q60 105.6 69 108.4 C69.8 108.6 70.3 109.2 70.5 110 L71.3 113.4 C71.5 114.3 70.9 115 70 115.1 Q60 116.6 50 115.1 C49.1 115 48.5 114.3 48.7 113.4 L49.5 110 C49.7 109.2 50.2 108.6 51 108.4 Z" fill={oben.d} opacity={0.5} />
        </g>
      ) : null}

      {art === "hemd" ? (
        <g>
          <path d="M54.4 79 L65.6 79 L60 86.4 Z" fill={url("haut")} />
          <path d="M54.4 79 L65.6 79 L60 86.4 Z" fill={F.haut.d} opacity={0.42} />
          <path d={`M60 87 L60 ${SAUM - 0.6}`} stroke={oben.d} strokeWidth={1.1} strokeLinecap="round" />
          {[94.4, 102.4, 110.4].map((y) => (
            <circle key={y} cx={60} cy={y} r={1.15} fill="#fff" opacity={0.9} />
          ))}
          {/* Kragen */}
          <path d="M53 78.8 L60 86.6 L55.4 91.4 C52.2 88.6 50.8 85 50.8 81.4 Z" fill={kragenFarbe} stroke={oben.d} strokeOpacity={0.35} strokeWidth={0.7} strokeLinejoin="round" />
          <path d="M67 78.8 L60 86.6 L64.6 91.4 C67.8 88.6 69.2 85 69.2 81.4 Z" fill={kragenFarbe} stroke={oben.d} strokeOpacity={0.35} strokeWidth={0.7} strokeLinejoin="round" />
        </g>
      ) : null}

      {art === "kittel" ? (
        <g>
          {/* Shirt im Ausschnitt */}
          <path d="M53.6 79 L66.4 79 L60 101 Z" fill={F.stoff.m} />
          <path d="M55.2 79 L64.8 79 L64.8 80 Q60 85.4 55.2 80 Z" fill={url("haut")} />
          <path d="M55.2 79 L64.8 79 L64.8 80 Q60 85.4 55.2 80 Z" fill={F.haut.d} opacity={0.42} />
          {/* Revers */}
          <path d="M53.4 78.8 L50 84 L55 96.6 L60 101.4 L55.8 88.6 Z" fill="#FFFFFF" stroke="#CFCBC2" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M66.6 78.8 L70 84 L65 96.6 L60 101.4 L64.2 88.6 Z" fill="#FFFFFF" stroke="#CFCBC2" strokeWidth={0.8} strokeLinejoin="round" />
          <path d={`M60 101.4 L60 ${SAUM - 0.6}`} stroke="#CFCBC2" strokeWidth={1} strokeLinecap="round" />
          <circle cx={62.2} cy={106.6} r={1.1} fill="#B9B5AC" />
          <circle cx={62.2} cy={113} r={1.1} fill="#B9B5AC" />
          {/* Brusttasche mit Stiften */}
          <path d="M66.4 94.4 V98.6" stroke="#5B5BF7" strokeWidth={1.5} strokeLinecap="round" />
          <path d="M68.8 95 V98.6" stroke="#FF7A45" strokeWidth={1.5} strokeLinecap="round" />
          <rect x={64.6} y={97.6} width={7} height={6.2} rx={1.5} fill="#FFFFFF" stroke="#CFCBC2" strokeWidth={0.8} />
        </g>
      ) : null}
    </g>
  )
}

function Latz({ Bk, F, url }: { Bk: Koerper; F: Farben; url: Url }) {
  const x = Bk.s - 5.4
  return (
    <g>
      <g clipPath={url("rumpf")}>
        <rect x={30} y={105.6} width={60} height={16} fill={url("hose")} />
      </g>
      {/* Träger */}
      <path d={`M52.4 93.6 L${z(60 - x)} 81.2 M67.6 93.6 L${z(60 + x)} 81.2`} stroke={F.hose.m} strokeWidth={3.6} strokeLinecap="round" />
      {/* Latz */}
      <path d="M51 107 L51 94.6 C51 93 52.2 92 53.8 92 L66.2 92 C67.8 92 69 93 69 94.6 L69 107 Z" fill={url("hose")} />
      <rect x={55.4} y={97.4} width={9.2} height={6.2} rx={2} fill={F.hose.d} opacity={0.6} />
      <circle cx={53.6} cy={94.8} r={1.35} fill="#F2C94C" />
      <circle cx={66.4} cy={94.8} r={1.35} fill="#F2C94C" />
    </g>
  )
}

function Schal({ F }: { F: Farben }) {
  const farbe = F.stoff
  const streifen = helligkeit(farbe.m) > 0.7 ? shade(farbe.m, -0.16) : shade(farbe.m, 0.36)
  return (
    <g>
      {/* Ende hängt vorne herunter */}
      <path d="M63 86 L71.6 85 L72.8 102.6 C72.9 104.2 71.8 105.2 70.4 105.2 L65.6 105.4 C64.2 105.4 63.2 104.4 63.1 103 Z" fill={farbe.d} />
      <path d="M63.4 97.4 L72.5 96.8 M63.5 100.6 L72.7 100" stroke={streifen} strokeWidth={1.5} />
      {/* Wickel um den Hals */}
      <path d="M45.4 81.6 C45.4 74.6 74.6 74.6 74.6 81.6 C74.6 90.4 45.4 90.4 45.4 81.6 Z" fill={farbe.m} />
      <path d="M45.4 81.6 C45.4 90.4 74.6 90.4 74.6 81.6 C74.6 85.6 68 88.4 60 88.4 C52 88.4 45.4 85.6 45.4 81.6 Z" fill={farbe.d} opacity={0.6} />
      <path d="M48.6 80.2 Q60 85.2 71.4 80.2" stroke={streifen} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <path d="M49.6 77.6 Q60 81.2 70.4 77.6" stroke="#fff" strokeOpacity={0.35} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </g>
  )
}

// ===== KI START: Arme und Hände =====
// Ruhende Hand: Fäustling mit schmalem Handgelenk, breiter Hand und rundem Daumenlappen; winkende Hand: offene
// Handfläche mit vier runden Fingern und Daumen als EIN Umriss (runde Täler, keine Spitzen). Arm und Hand teilen
// sich einen Hautverlauf, darum gibt es am Handgelenk keine Naht. Bei langen Ärmeln kommt die Hand unter einem
// deckenden Bündchen hervor, das etwas breiter ist als der Ärmel (so schaut keine Ärmelkante heraus).

type ArmProps = {
  Bk: Koerper
  url: Url
  kurzarm: boolean
  oberteil: AvatarConfig["oberteil"]
  weich: boolean
  /** Farbe der feinen Falte am Daumen */
  falte: string
}

const mitBuendchen = (o: AvatarConfig["oberteil"]) => o === "pulli" || o === "hoodie" || o === "schal" || o === "hemd"
const WINK_ZEITEN = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1]
/** So viel breiter als der Ärmel ist das Bündchen (Radius, Einheiten): Es deckt die Ärmelkante ganz ab */
const BUND_PLUS = 0.35

/** Ärmel (oder ganzer Arm) im Stoff, mit demselben Licht wie das Oberteil */
function Stoffteil({ d, url, weich, g }: { d: string; url: Url; weich: boolean; g?: string }) {
  return (
    <>
      <Form g={g} d={d} weich={weich} fill={url("stoff")} />
      <Form g={g} d={d} weich={weich} fill={url("lichtk")} opacity={0.75} />
    </>
  )
}

/** Bündchen: deckend im Stoff des Oberteils, darüber etwas dunkler (beim Hemd heller) */
function Bund({ d, url, weich, oberteil, g }: { d: string; url: Url; weich: boolean; oberteil: AvatarConfig["oberteil"]; g?: string }) {
  return (
    <>
      <Stoffteil g={g} d={d} url={url} weich={weich} />
      <Form g={g} d={d} weich={weich} fill={oberteil === "hemd" ? "#fff" : SCHATTEN} opacity={oberteil === "hemd" ? 0.55 : 0.2} />
    </>
  )
}

/** Verlauf für die Haut von Arm und Hand: Licht von links oben über den ganzen Arm (wie sonst je Form) */
function armLicht(Bk: Koerper, seite: -1 | 1) {
  const P = armPunkte(Bk, seite)
  const links = Math.min(P.schulter[0], P.gelenk[0]) - 6.5
  const rechts = Math.max(P.schulter[0], P.gelenk[0]) + 6.5
  // Das dunkle Ende liegt unter der Hand: Die Hand bleibt im warmen Mittelton und wirkt nicht schmutzig
  return { x1: links + (rechts - links) * 0.15, y1: 80, x2: links + (rechts - links) * 0.85, y2: P.gelenk[1] + 21 }
}

function winkLicht(Bk: Koerper) {
  const P = winkPunkte(Bk)
  const links = P.schulter[0] - 6
  const rechts = P.gelenk[0] + 8
  return { x1: links + (rechts - links) * 0.15, y1: 62, x2: links + (rechts - links) * 0.85, y2: 100 }
}

/** Alle Formen eines hängenden Arms in einer Haltung (dieselbe Rechnung beim Zeichnen und in jedem Bild beim Gehen) */
function armWerte(Bk: Koerper, seite: -1 | 1, schwung: number, kurzarm: boolean, oberteil: AvatarConfig["oberteil"]): Werte {
  const P = armPunkte(Bk, seite, schwung)
  const m = P.mass
  const lage = handLage(P.mitte, P.gelenk, seite, m)
  const hand = faust(lage, kurzarm)
  const w: Werte = { "d:hand": hand.hand, "d:daumen": hand.daumen }
  if (kurzarm) {
    // Nackter Arm und Hand als ein Umriss (zum Handgelenk hin schmaler, dann die breitere Hand)
    w["d:haut"] = armMitFaust(P.schulter, P.mitte, P.gelenk, 6.1 * m, HANDGELENK * m, lage)
    w["d:aermel"] = glied(...teilKurve(P.schulter, P.mitte, P.gelenk, 0, 0.44), 6.7 * m, 6.4 * m, "flach")
    w["d:naht"] = querLinie(P.schulter, P.mitte, P.gelenk, 0.4, 5.75 * m)
    if (oberteil === "streifen") {
      w["d:streifen1"] = querLinie(P.schulter, P.mitte, P.gelenk, 0.1, (6.7 - 0.3 * (0.1 / 0.44)) * m)
      w["d:streifen2"] = querLinie(P.schulter, P.mitte, P.gelenk, 0.27, (6.7 - 0.3 * (0.27 / 0.44)) * m)
    }
    w["d:schatten"] = w["d:haut"]
  } else {
    // Der Ärmel endet gerade am Handgelenk, die Hand kommt darunter hervor
    w["d:aermel"] = glied(P.schulter, P.mitte, P.gelenk, 6.3 * m, 4.9 * m, "flach")
    w["d:bund"] = band(...teilKurve(P.schulter, P.mitte, P.gelenk, 0.84, 1), (6.3 + (4.9 - 6.3) * 0.84 + BUND_PLUS) * m, (4.9 + BUND_PLUS) * m)
    w["d:schatten"] = w["d:aermel"]
  }
  return w
}

function Arm({ seite, Bk, url, kurzarm, oberteil, weich, falte, pose }: ArmProps & { seite: -1 | 1; pose: GangPose }) {
  const ref = useRef<SVGGElement>(null)
  const rechne = useCallback(
    (p: GangPose) => armWerte(Bk, seite, seite < 0 ? p.arme.l : p.arme.r, kurzarm, oberteil),
    [Bk, seite, kurzarm, oberteil]
  )
  useGangTeil(ref, rechne, useContext(GangKontext), pose)
  const w = rechne(pose)
  const d = (k: string) => w[k] ?? ""
  const haut = url(seite < 0 ? "armhaut-l" : "armhaut-r")
  // Feste Schlüssel: Beim Wechsel zwischen kurzem und langem Ärmel wird der nackte Arm (viele Punkte) nicht in die Hand
  // (wenige Punkte) verwandelt, sondern neu gezeichnet; Ärmel und Handglanz (gleiche Punktzahl) wechseln weiter weich.
  return (
    <g ref={ref}>
      {/* Schatten des Arms auf dem Oberteil */}
      <g clipPath={url("rumpf")}>
        <Form key={kurzarm ? "kurz" : "lang"} g="d:schatten" d={d("d:schatten")} weich={weich} fill={SCHATTEN} opacity={0.16} />
      </g>
      {kurzarm ? (
        <>
          <Form key="armhaut" g="d:haut" d={d("d:haut")} weich={weich} fill={haut} />
          {/* Weicher Glanz auf dem Handrücken */}
          <Form key="glanz" g="d:hand" d={d("d:hand")} weich={weich} fill={url("handglanz")} />
          <Stoffteil key="aermel" g="d:aermel" d={d("d:aermel")} url={url} weich={weich} />
          {oberteil === "streifen"
            ? ["d:streifen1", "d:streifen2"].map((k) => (
                <Form key={k} g={k} d={d(k)} weich={weich} stroke="#fff" strokeOpacity={0.88} strokeWidth={2.6} fill="none" />
              ))
            : null}
          <Form key="naht" g="d:naht" d={d("d:naht")} weich={weich} stroke={SCHATTEN} strokeOpacity={0.2} strokeWidth={1} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          {/* Die Hand liegt hinter dem Ärmel: Sie kommt aus dem Bündchen heraus */}
          <Form key="hand" g="d:hand" d={d("d:hand")} weich={weich} fill={haut} />
          <Form key="glanz" g="d:hand" d={d("d:hand")} weich={weich} fill={url("handglanz")} />
          <Stoffteil key="aermel" g="d:aermel" d={d("d:aermel")} url={url} weich={weich} />
          {mitBuendchen(oberteil) ? <Bund key="bund" g="d:bund" d={d("d:bund")} url={url} weich={weich} oberteil={oberteil} /> : null}
        </>
      )}
      <Form g="d:daumen" d={d("d:daumen")} weich={weich} stroke={falte} strokeOpacity={0.42} strokeWidth={0.7} strokeLinecap="round" fill="none" />
    </g>
  )
}

/** Attribut setzen oder (bei undefined) entfernen */
function setzeAttr(el: Element | null, name: string, wert: string | undefined) {
  if (!el) return
  if (wert === undefined) el.removeAttribute(name)
  else el.setAttribute(name, wert)
}

/**
 * Winkender Arm: Oberarm zur Seite, Unterarm nach oben, offene Hand.
 * `heben`: Das Winken beginnt später (nach dem Hereinlaufen). Dann startet der Arm genau in der Haltung des hängenden
 * Arms und hebt sich mit einer Feder (`winkHub` in avatar-form.ts): Der Ellbogen beugt sich, der Unterarm kommt
 * verkürzt zum Betrachter, die Faust öffnet sich, dann hebt sich der Oberarm. Die Feder setzt die transforms direkt
 * am SVG (ohne React-Render je Bild). `hebBild` zeichnet einen Zeitpunkt davon still (Prüfbilder).
 */
function WinkeArm({
  Bk,
  url,
  kurzarm,
  oberteil,
  weich,
  falte,
  bewegt,
  winkt,
  heben,
  hebBild,
}: ArmProps & { bewegt: boolean; winkt: boolean; heben: boolean; hebBild?: number }) {
  const P = winkPunkte(Bk)
  const ober = glied(P.schulter, P.oberMitte, P.ellbogen, 6.3, 5.7)
  const aermel = glied(...teilKurve(P.schulter, P.oberMitte, P.ellbogen, 0, 0.82), 6.7, 6.4, "flach")
  const lage = handLage(P.unterMitte, P.gelenk, 1)
  const unterStoff = glied(P.ellbogen, P.unterMitte, P.gelenk, 5.7, 4.9, "flach")
  const bund = band(...teilKurve(P.ellbogen, P.unterMitte, P.gelenk, 0.78, 1), 5.7 + (4.9 - 5.7) * 0.78 + BUND_PLUS, 4.9 + BUND_PLUS)
  const hand = offeneHand(lage, kurzarm)
  const haut = url("winkhaut")

  // Hand heben: einmal eine Feder von 0 bis 1
  const [oben, setOben] = useState(!heben)
  const armRef = useRef<SVGGElement>(null)
  const altRef = useRef<SVGGElement>(null)
  const schulterRef = useRef<SVGGElement>(null)
  const unterRef = useRef<SVGGElement>(null)
  const handRef = useRef<SVGGElement>(null)
  const faustRef = useRef<SVGGElement>(null)
  const offenRef = useRef<SVGGElement>(null)
  useEffect(() => {
    if (oben || hebBild !== undefined) return
    const setze = (h: number) => {
      const w = winkHub(Bk, h)
      setzeAttr(armRef.current, "opacity", String(z(w.arm)))
      setzeAttr(altRef.current, "opacity", String(z(w.haengend)))
      setzeAttr(schulterRef.current, "transform", w.schulter)
      setzeAttr(unterRef.current, "transform", w.unterarm)
      setzeAttr(handRef.current, "transform", w.hand)
      setzeAttr(faustRef.current, "opacity", String(z(w.faust)))
      setzeAttr(offenRef.current, "opacity", String(z(w.offen)))
    }
    let aktiv = true
    const feder = animate(0, 1, { type: "spring", stiffness: 190, damping: 17, onUpdate: setze })
    feder.then(() => {
      if (aktiv) setOben(true)
    })
    return () => {
      aktiv = false
      feder.stop()
    }
  }, [oben, hebBild, Bk])

  // Gezeichnet wird der Anfang des Hebens (die Feder übernimmt ab dem ersten Bild), die Winkhaltung oder ein Prüfbild
  const h = hebBild ?? (oben ? 1 : 0)
  const stand = winkHub(Bk, h)
  const hebt = h < 1
  // Faust beim Heben: wie die Hand des hängenden Arms (Daumen zum Körper)
  const zu = hebt ? faust(handLage(P.unterMitte, P.gelenk, -1), kurzarm) : null
  const glanz = <Form d={hand.hand} weich={weich} fill={url("winkglanz")} />
  const faustTeil = zu ? (
    <g ref={faustRef} opacity={z(stand.faust)}>
      <Form d={zu.hand} weich={weich} fill={haut} />
      <Form d={zu.hand} weich={weich} fill={url("handglanz")} />
      <Form d={zu.daumen} weich={weich} stroke={falte} strokeOpacity={0.42} strokeWidth={0.7} strokeLinecap="round" fill="none" />
    </g>
  ) : null

  const unterarm = kurzarm ? (
    hebt ? (
      // Beim Heben Unterarm und Hand getrennt: Die Hand bleibt gleich groß, während der Unterarm verkürzt ist
      <>
        <Form d={glied(P.ellbogen, P.unterMitte, P.gelenk, 5.5, 4.3)} weich={weich} fill={haut} />
        <g ref={handRef} transform={stand.hand}>
          {faustTeil}
          <g ref={offenRef} opacity={z(stand.offen)}>
            <Form d={hand.hand} weich={weich} fill={haut} />
            {glanz}
          </g>
        </g>
      </>
    ) : (
      // Nackter Unterarm und Hand als ein Umriss (ohne Kerbe am Handgelenk)
      <>
        <Form d={armMitOffenerHand(P.ellbogen, P.unterMitte, P.gelenk, 5.5, 4.3, lage)} weich={weich} fill={haut} />
        {glanz}
      </>
    )
  ) : (
    <>
      <g ref={handRef} transform={stand.hand}>
        {faustTeil}
        <g ref={offenRef} opacity={hebt ? z(stand.offen) : undefined}>
          {/* Im Ärmel ist die Hand ein eigenes Teil: Sie schwingt beim Winken ein wenig nach (Drehpunkt Handgelenk) */}
          <Schwung bewegt={bewegt} punkt={P.gelenk} winkel={winkt ? [0, 5, -8, 7.5, -7, 2.5, 0] : null} zeiten={WINK_ZEITEN} dauer={2.4} pause={1.6}>
            <Form d={hand.hand} weich={weich} fill={haut} />
            {glanz}
          </Schwung>
        </g>
      </g>
      <Stoffteil d={unterStoff} url={url} weich={weich} />
      {mitBuendchen(oberteil) ? <Bund d={bund} url={url} weich={weich} oberteil={oberteil} /> : null}
    </>
  )

  return (
    <>
      <g ref={armRef} opacity={hebt ? z(stand.arm) : undefined}>
        <g ref={schulterRef} transform={stand.schulter}>
          <g clipPath={url("rumpf")}>
            <Form d={ober} weich={weich} fill={SCHATTEN} opacity={0.16} />
          </g>
          {kurzarm ? (
            <>
              <Form d={ober} weich={weich} fill={haut} />
              <Stoffteil d={aermel} url={url} weich={weich} />
            </>
          ) : (
            <Stoffteil d={ober} url={url} weich={weich} />
          )}
          <Schwung bewegt={bewegt} punkt={P.ellbogen} winkel={winkt ? [0, -15, 9, -13, 7, 0, 0] : null} zeiten={WINK_ZEITEN} dauer={2.4} pause={1.6}>
            <g ref={unterRef} transform={stand.unterarm}>
              {unterarm}
            </g>
          </Schwung>
        </g>
      </g>
      {/* Am Anfang des Hebens liegt der hängende Arm genau wie vorher obenauf und blendet aus */}
      {hebt ? (
        <g ref={altRef} opacity={z(stand.haengend)}>
          <Arm seite={1} Bk={Bk} url={url} kurzarm={kurzarm} oberteil={oberteil} weich={false} falte={falte} pose={RUHE} />
        </g>
      ) : null}
    </>
  )
}
// ===== KI ENDE: Arme und Hände =====

// ---------------------------------------------------------------------------
// Beine, Hosen, Schuhe
// ---------------------------------------------------------------------------

/** Alle Formen eines Beins in einer Haltung (dieselbe Rechnung beim Zeichnen und in jedem Bild beim Gehen) */
function beinWerte(Bk: Koerper, seite: -1 | 1, art: AvatarConfig["hose"], schuhe: AvatarConfig["schuhe"], P: GangPose): Werte {
  const L = beinLage(Bk, seite, P, art === "rock" ? ROCK_HUB : 1)
  const k = L.breite
  const w: Werte = { "t:schuh": L.schuh }
  if (art === "shorts" || art === "rock" || art === "jogger") {
    w["d:haut"] = glied(L.huefte, L.knie, L.fuss, (Bk.bein - 0.7) * k, 5.1 * k)
    if (schuhe === "sneaker") {
      w["d:socke"] = glied(...teilKurve(L.huefte, L.knie, L.fuss, 0.76, 1), 5.5 * k, 5.4 * k, "flach", "flach")
      w["d:sockenrand"] = querLinie(L.huefte, L.knie, L.fuss, 0.82, 5.4 * k)
    }
  }
  const unten: Pt = [L.fuss[0], L.fuss[1] + 0.8]
  if (art === "jeans" || art === "latzhose") {
    w["d:hose"] = glied(L.huefte, L.knie, unten, Bk.bein * k, 6.2 * k, "flach")
    // Die Linie endet knapp vor dem Rand, damit ihre runden Enden nicht über den Stoff hinausragen
    w["d:saum"] = querLinie(L.huefte, L.knie, unten, 0.93, (Bk.bein + (6.2 - Bk.bein) * 0.93 - 0.75) * k)
  } else if (art === "jogger") {
    // Weites Bein, das sich über einem schmaleren Bündchen am Knöchel bauscht
    w["d:hose"] = glied(...teilKurve(L.huefte, L.knie, L.fuss, 0, 0.87), (Bk.bein + 0.4) * k, 6.7 * k, "flach")
    w["d:bund"] = glied(...teilKurve(L.huefte, L.knie, L.fuss, 0.83, 0.975), 5.6 * k, 5.3 * k, "flach", "flach")
  } else if (art === "shorts") {
    w["d:hose"] = glied(...teilKurve(L.huefte, L.knie, L.fuss, 0, 0.47), (Bk.bein + 0.5) * k, (Bk.bein + 0.9) * k, "flach")
    w["d:saum"] = querLinie(L.huefte, L.knie, L.fuss, 0.42, (Bk.bein + 0.5 + 0.4 * (0.42 / 0.47) - 0.75) * k)
  }
  return w
}

function Bein({
  seite,
  Bk,
  config,
  F,
  url,
  weich,
  pose,
}: {
  seite: -1 | 1
  Bk: Koerper
  config: AvatarConfig
  F: Farben
  url: Url
  weich: boolean
  pose: GangPose
}) {
  const ref = useRef<SVGGElement>(null)
  const art = config.hose
  const rechne = useCallback((p: GangPose) => beinWerte(Bk, seite, art, config.schuhe, p), [Bk, seite, art, config.schuhe])
  useGangTeil(ref, rechne, useContext(GangKontext), pose)
  const w = rechne(pose)
  const d = (k: string) => w[k] ?? ""
  const P = beinPunkte(Bk, seite)
  const stiefel = config.schuhe === "stiefel"
  const nackt = art === "shorts" || art === "rock" || art === "jogger"
  // Der Schuh ist an der Ruhelage gezeichnet; beim Gehen hebt, kippt und vergrößert ihn sein transform
  const schuh = schuhForm(config.schuhe, P.fuss[0], seite)

  const hellerSchuh = helligkeit(F.schuh.m) > 0.75
  const schuhTeil = (
    <g data-g="t:schuh" transform={w["t:schuh"]}>
      <path d={schuh.sohle} fill={config.schuhe === "sneaker" ? "#FFFFFF" : shade(F.schuh.m, -0.5)} />
      {config.schuhe === "sneaker" ? <path d={schuh.sohle} fill={SCHATTEN} opacity={0.1} /> : null}
      <path d={schuh.schaft} fill={url("schuh")} />
      <path d={schuh.schaft} fill={url("licht")} opacity={0.8} />
      {schuh.flaechen.map((f, i) => (
        <path key={i} d={f} fill={SCHATTEN} opacity={0.2} />
      ))}
      {schuh.naehte.map((n, i) => (
        <path key={i} d={n} stroke={SCHATTEN} strokeOpacity={0.24} strokeWidth={1.1} strokeLinecap="round" fill="none" />
      ))}
      <path d={schuh.kragen} stroke={F.schuh.d} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      {schuh.linien.map((l, i) => (
        <path key={i} d={l} stroke={hellerSchuh ? shade(F.schuh.m, -0.3) : "#fff"} strokeOpacity={0.88} strokeWidth={1.3} strokeLinecap="round" fill="none" />
      ))}
    </g>
  )
  const hosenTeil = w["d:hose"] ? (
    <g>
      {/* Bündchen zuerst: Das Hosenbein liegt darüber und bauscht sich leicht */}
      {w["d:bund"] ? (
        <>
          <Form g="d:bund" d={d("d:bund")} weich={weich} fill={url("hose")} />
          <Form g="d:bund" d={d("d:bund")} weich={weich} fill={SCHATTEN} opacity={0.24} />
        </>
      ) : null}
      <Form g="d:hose" d={d("d:hose")} weich={weich} fill={url("hose")} />
      {w["d:saum"] ? <Form g="d:saum" d={d("d:saum")} weich={weich} stroke={SCHATTEN} strokeOpacity={0.26} strokeWidth={1.1} strokeLinecap="round" fill="none" /> : null}
    </g>
  ) : null

  return (
    <g ref={ref}>
      {/* Schuhöffnung hinter dem Bein: das Bein steckt im Schuh */}
      <g data-g="t:schuh" transform={w["t:schuh"]}>
        <ellipse cx={z(schuh.oeffnung.cx)} cy={z(schuh.oeffnung.cy)} rx={schuh.oeffnung.rx} ry={schuh.oeffnung.ry} fill={shade(F.schuh.m, -0.55)} />
      </g>
      {nackt ? (
        <>
          <Form g="d:haut" d={d("d:haut")} weich={weich} fill={url("hautteil")} />
          {w["d:socke"] ? (
            <>
              <Form g="d:socke" d={d("d:socke")} weich={weich} fill="#F7F5F0" />
              <Form g="d:sockenrand" d={d("d:sockenrand")} weich={weich} stroke={F.stoff.m} strokeOpacity={0.9} strokeWidth={1.2} fill="none" />
            </>
          ) : null}
        </>
      ) : null}
      {stiefel ? (
        <>
          {hosenTeil}
          {schuhTeil}
        </>
      ) : (
        <>
          {schuhTeil}
          {hosenTeil}
        </>
      )}
    </g>
  )
}

/** Im Rock sind die Schritte etwas kleiner, und der Saum hebt sich über dem gehobenen Knie */
const ROCK_HUB = 0.85

/** Rock in einer Haltung: Saum links und rechts heben sich, wenn das Knie darunter nach vorne kommt */
function rockWerte(Bk: Koerper, P: GangPose): Werte {
  const p = Bk.p
  const l = 2.4 * ROCK_HUB * P.beine.l.naehe
  const r = 2.4 * ROCK_HUB * P.beine.r.naehe
  return {
    "d:rock": `M${z(60 - p + 1.4)} 111 C${z(60 - p - 2.4)} 118 ${z(60 - p - 6.4)} ${z(125.4 - l * 0.3)} ${z(60 - p - 7.4)} ${z(130.6 - l)} C${z(60 - p - 7.7)} ${z(132.4 - l)} ${z(60 - p - 6.2)} ${z(133.6 - l)} ${z(60 - p - 4.4)} ${z(133.5 - l)} C${z(60 - p * 0.5)} ${z(134.9 - l * 0.6)} ${z(60 + p * 0.5)} ${z(134.9 - r * 0.6)} ${z(60 + p + 4.4)} ${z(133.5 - r)} C${z(60 + p + 6.2)} ${z(133.6 - r)} ${z(60 + p + 7.7)} ${z(132.4 - r)} ${z(60 + p + 7.4)} ${z(130.6 - r)} C${z(60 + p + 6.4)} ${z(125.4 - r * 0.3)} ${z(60 + p + 2.4)} 118 ${z(60 + p - 1.4)} 111 Z`,
    "d:falten": `M${z(60 - p * 0.42)} 121 L${z(60 - p * 0.62)} ${z(133.6 - l * 0.9)} M${z(60 + p * 0.42)} 121 L${z(60 + p * 0.62)} ${z(133.6 - r * 0.9)} M60 122 L60 ${z(134.3 - (l + r) * 0.45)}`,
  }
}

function Rock({ Bk, F, url, weich, pose }: { Bk: Koerper; F: Farben; url: Url; weich: boolean; pose: GangPose }) {
  const ref = useRef<SVGGElement>(null)
  const rechne = useCallback((p: GangPose) => rockWerte(Bk, p), [Bk])
  useGangTeil(ref, rechne, useContext(GangKontext), pose)
  const w = rechne(pose)
  return (
    <g ref={ref}>
      <Form g="d:rock" d={w["d:rock"] ?? ""} weich={weich} fill={url("hose")} />
      <path data-g="d:falten" d={w["d:falten"]} stroke={F.hose.d} strokeOpacity={0.55} strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

// ---------------------------------------------------------------------------
// Kopfbedeckungen: folgen dem Kopfumriss, nichts Spitzes
// ---------------------------------------------------------------------------

function Kopfbedeckung({
  art,
  K,
  F,
  url,
  id,
  ohrY,
  haarHoehe,
}: {
  art: AvatarConfig["hut"]
  K: Kopf
  F: Farben
  url: Url
  id: Id
  ohrY: number
  haarHoehe: number
}) {
  const { L, R, T } = kopfRand(K)
  const hut = F.hut
  const ueberRand = (v: number) => norm(K, `M-2.4 -1 L2.4 -1 L2.4 ${v} L-2.4 ${v} Z`)
  const randY = T + K.h * 0.3
  // Umgeschlagener Rand: dicker Strich mit runden Enden, hängt in der Mitte leicht durch
  const rand = (farbe: string, breite: number, dy = 0) => (
    <path d={`M${z(L - 2.6)} ${z(randY - 2.8 + dy)} Q60 ${z(randY + dy)} ${z(R + 2.6)} ${z(randY - 2.8 + dy)}`} stroke={farbe} strokeWidth={breite} strokeLinecap="round" fill="none" />
  )

  if (art === "muetze") {
    const kuppel = umriss(K, 3.4, 6.6, 0)
    return (
      <g>
        <clipPath id={id("hutclip")}>
          <path d={ueberRand(0.3)} />
        </clipPath>
        <g clipPath={url("hutclip")}>
          <path d={kuppel} fill={url("hut")} />
          <path d={kuppel} fill={url("licht")} opacity={0.7} />
        </g>
        {rand(hut.d, 8, 0.6)}
        {rand(hut.m, 6.8)}
        {[-0.84, -0.6, -0.36, -0.12, 0.12, 0.36, 0.6, 0.84].map((u) => {
          const x = z(60 + (u * K.w) / 2)
          const y = randY - 2.8 + (1 - u * u) * 1.4
          return <path key={u} d={`M${x} ${z(y - 2.2)} L${x} ${z(y + 2.2)}`} stroke={SCHATTEN} strokeOpacity={0.18} strokeWidth={1.3} strokeLinecap="round" />
        })}
        {/* Bommel */}
        <circle cx={60} cy={z(T - 7)} r={6} fill={shade(hut.m, 0.5)} />
        <circle cx={60} cy={z(T - 7)} r={6} fill={url("licht")} />
      </g>
    )
  }

  if (art === "cap") {
    const kuppel = umriss(K, 3, 5.6, 0)
    return (
      <g>
        <clipPath id={id("hutclip")}>
          <path d={ueberRand(0.27)} />
        </clipPath>
        <g clipPath={url("hutclip")}>
          <path d={kuppel} fill={url("hut")} />
          <path d={kuppel} fill={url("licht")} opacity={0.7} />
          <path d={norm(K, "M0 -0.08 C-0.3 0.04 -0.42 0.16 -0.44 0.28 M0 -0.08 C0.3 0.04 0.42 0.16 0.44 0.28")} stroke={SCHATTEN} strokeOpacity={0.16} strokeWidth={1} fill="none" />
        </g>
        <circle cx={60} cy={z(T - 5.2)} r={2.4} fill={hut.d} />
        {/* Schirm: vorne breiter als der Kopf, hängt in der Mitte durch */}
        <path
          d={norm(K, "M-0.92 0.255 C-0.5 0.205 0.5 0.205 0.92 0.255 C1.12 0.275 1.15 0.325 1 0.335 C0.5 0.365 -0.5 0.365 -1 0.335 C-1.15 0.325 -1.12 0.275 -0.92 0.255 Z")}
          fill={hut.d}
        />
        <path d={norm(K, "M-0.86 0.268 C-0.46 0.224 0.46 0.224 0.86 0.268")} stroke="#fff" strokeOpacity={0.3} strokeWidth={1.3} strokeLinecap="round" fill="none" />
      </g>
    )
  }

  if (art === "kopfhoerer") {
    const hoch = haarHoehe + 2.4
    return (
      <g>
        <clipPath id={id("hutclip")}>
          <path d={ueberRand((ohrY - T) / K.h)} />
        </clipPath>
        <g clipPath={url("hutclip")}>
          <path d={umriss(K, 3.6, hoch, 0)} stroke={hut.d} strokeWidth={5} fill="none" />
          <path d={umriss(K, 4, hoch + 0.4, 0)} stroke={hut.m} strokeWidth={3.4} fill="none" />
        </g>
        {([-1, 1] as const).map((s) => {
          const x = z(s < 0 ? L - 7.4 : R - 1.4)
          return (
            <g key={s}>
              <rect x={z(s < 0 ? L - 2.2 : R - 2.2)} y={z(ohrY - 7.4)} width={4.4} height={14.8} rx={2.2} fill={shade(hut.m, -0.5)} />
              <rect x={x} y={z(ohrY - 8.8)} width={8.8} height={17.6} rx={4.2} fill={url("hut")} />
              <rect x={x} y={z(ohrY - 8.8)} width={8.8} height={17.6} rx={4.2} fill={url("licht")} />
            </g>
          )
        })}
      </g>
    )
  }

  if (art === "bleistift") {
    // Mütze als Bleistift: gelber Schaft, Metallring als Rand, oben Holz mit runder Mine
    const gelb = "#F6C945"
    const kuppel = umriss(K, 3.4, 6, 0)
    const fuss = T - 5.4
    return (
      <g>
        <clipPath id={id("hutclip")}>
          <path d={ueberRand(0.3)} />
        </clipPath>
        <linearGradient id={id("stift")} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#FBDD7A" />
          <stop offset="0.5" stopColor={gelb} />
          <stop offset="1" stopColor="#DFA323" />
        </linearGradient>
        {/* Holz und Mine */}
        <path d={`M46.6 ${z(fuss + 2.6)} L56.4 ${z(fuss - 10.4)} Q60 ${z(fuss - 14.6)} 63.6 ${z(fuss - 10.4)} L73.4 ${z(fuss + 2.6)} Z`} fill="#EBC08C" />
        <path d={`M46.6 ${z(fuss + 2.6)} L56.4 ${z(fuss - 10.4)} Q58.2 ${z(fuss - 12.4)} 60 ${z(fuss - 12.6)} L58 ${z(fuss + 2.6)} Z`} fill="#F7DDB6" />
        <path d={`M55.9 ${z(fuss - 9.7)} Q60 ${z(fuss - 15.2)} 64.1 ${z(fuss - 9.7)} Q60 ${z(fuss - 7.6)} 55.9 ${z(fuss - 9.7)} Z`} fill="#3A3550" />
        <g clipPath={url("hutclip")}>
          <path d={kuppel} fill={url("stift")} />
          <path d={norm(K, "M-0.36 0.3 C-0.37 0.12 -0.31 -0.02 -0.19 -0.1 M0.36 0.3 C0.37 0.12 0.31 -0.02 0.19 -0.1")} stroke="#B9831A" strokeOpacity={0.35} strokeWidth={1} fill="none" />
          <path d={kuppel} fill={url("licht")} opacity={0.6} />
        </g>
        {/* gewellter Rand, wo der Lack aufhört */}
        <path
          d={`M47.2 ${z(fuss + 3.4)} Q51.5 ${z(fuss - 1.6)} 55.7 ${z(fuss + 2.6)} Q60 ${z(fuss - 1.8)} 64.3 ${z(fuss + 2.6)} Q68.5 ${z(fuss - 1.6)} 72.8 ${z(fuss + 3.4)} Q60 ${z(fuss + 7)} 47.2 ${z(fuss + 3.4)} Z`}
          fill={gelb}
        />
        {/* Metallring */}
        {rand("#8E96A8", 7.4, 0.6)}
        {rand("#CBD1DD", 6.2)}
        {[-0.6, 0, 0.6].map((u) => {
          const x = z(60 + (u * K.w) / 2)
          const y = randY - 2.8 + (1 - u * u) * 1.4
          return <path key={u} d={`M${x} ${z(y - 2)} L${x} ${z(y + 2)}`} stroke="#6E7689" strokeOpacity={0.45} strokeWidth={1.1} strokeLinecap="round" />
        })}
      </g>
    )
  }

  // Globus-Mütze
  const kuppel = umriss(K, 3.4, 6.6, 0)
  return (
    <g>
      <clipPath id={id("hutclip")}>
        <path d={ueberRand(0.3)} />
      </clipPath>
      <linearGradient id={id("meer")} x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0" stopColor="#7CC2F7" />
        <stop offset="0.55" stopColor="#4FA3E8" />
        <stop offset="1" stopColor="#3577C4" />
      </linearGradient>
      <g clipPath={url("hutclip")}>
        <path d={kuppel} fill={url("meer")} />
        <g fill="#4CC38A">
          <path d={norm(K, "M-0.74 0.12 C-0.7 0 -0.5 -0.04 -0.4 0.04 C-0.3 0.12 -0.36 0.22 -0.5 0.24 C-0.62 0.26 -0.76 0.22 -0.74 0.12 Z")} />
          <path d={norm(K, "M0.02 -0.03 C0.14 -0.09 0.36 -0.06 0.4 0.03 C0.44 0.12 0.3 0.17 0.18 0.14 C0.06 0.12 -0.06 0.03 0.02 -0.03 Z")} />
          <path d={norm(K, "M0.5 0.2 C0.6 0.14 0.82 0.16 0.84 0.24 C0.86 0.3 0.7 0.33 0.58 0.31 C0.48 0.29 0.42 0.25 0.5 0.2 Z")} />
        </g>
        <path d={kuppel} fill={url("licht")} opacity={0.75} />
      </g>
      {rand("#2F6FB0", 5.6, 0.4)}
      <path d={norm(K, "M-1.16 0.22 C-1.2 -0.3 1.2 -0.3 1.16 0.22")} stroke="#E8B84A" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <circle cx={60} cy={z(T - 8.2)} r={3} fill="#E8B84A" />
    </g>
  )
}
// ===== KI ENDE: Avatar-Figur im Stil „Knete“ (ganze Datei) =====
