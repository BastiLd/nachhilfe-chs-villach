// Steuert Google Chrome (oder Microsoft Edge) ohne Zusatzpaket über das DevTools-Protokoll:
// Seite laden, im Browser rechnen, als PDF drucken und Bilder machen. Ersetzt playwright-core.
// Braucht Node.js 22 oder neuer (eingebautes WebSocket). Anderer Browser: Umgebungsvariable CHROME_PFAD setzen.
import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const KANDIDATEN = [
  process.env.CHROME_PFAD,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean)

/** Startet einen unsichtbaren Browser mit leerem Profil. Ergebnis: { neueSeite, schliessen } */
export async function starteChrome() {
  const programm = KANDIDATEN.find((p) => fs.existsSync(p))
  if (!programm) throw new Error("Kein Chrome oder Edge gefunden. Pfad mit der Umgebungsvariable CHROME_PFAD angeben.")
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), "styleguide-chrome-"))
  const kind = spawn(
    programm,
    ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profil}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--hide-scrollbars", "--mute-audio", "--force-color-profile=srgb", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] },
  )
  // Chrome nennt die Adresse seines DevTools-Zugangs auf stderr
  const adresse = await new Promise((ok, fehler) => {
    let puffer = ""
    const zeit = setTimeout(() => fehler(new Error("Chrome antwortet nicht")), 30000)
    kind.stderr.on("data", (d) => {
      puffer += d
      const m = puffer.match(/DevTools listening on (ws:\/\/\S+)/)
      if (m) {
        clearTimeout(zeit)
        ok(m[1])
      }
    })
    kind.on("exit", (code) => fehler(new Error(`Chrome wurde beendet (${code})`)))
  })

  const ws = new WebSocket(adresse)
  await new Promise((ok, fehler) => {
    ws.onopen = ok
    ws.onerror = () => fehler(new Error("Keine Verbindung zu Chrome"))
  })
  let nr = 0
  const offen = new Map()
  const lauscher = new Set()
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && offen.has(m.id)) {
      const { ok, fehler } = offen.get(m.id)
      offen.delete(m.id)
      if (m.error) fehler(new Error(`${m.error.message} ${m.error.data ?? ""}`.trim()))
      else ok(m.result)
    } else for (const l of lauscher) l(m)
  }
  const senden = (method, params = {}, sessionId) =>
    new Promise((ok, fehler) => {
      const id = ++nr
      offen.set(id, { ok, fehler })
      ws.send(JSON.stringify({ id, method, params, sessionId }))
    })
  const warteAuf = (method, sessionId, ms = 60000) =>
    new Promise((ok, fehler) => {
      const zeit = setTimeout(() => {
        lauscher.delete(l)
        fehler(new Error(`Zeit abgelaufen: ${method}`))
      }, ms)
      const l = (m) => {
        if (m.method === method && m.sessionId === sessionId) {
          clearTimeout(zeit)
          lauscher.delete(l)
          ok(m.params)
        }
      }
      lauscher.add(l)
    })

  /**
   * Neue Seite (Tab). breite/hoehe in CSS-Pixeln, skalierung = Pixel je CSS-Pixel (4 für scharfe PNGs),
   * mobil: wie ein Handy (Touch, Seitenbreite aus dem viewport-Tag)
   */
  async function neueSeite({ breite = 1280, hoehe = 800, skalierung = 1, durchsichtig = false, mobil = false } = {}) {
    const { targetId } = await senden("Target.createTarget", { url: "about:blank" })
    const { sessionId } = await senden("Target.attachToTarget", { targetId, flatten: true })
    const s = (method, params) => senden(method, params, sessionId)
    await s("Page.enable")
    await s("Runtime.enable")
    const groesse = (b, h, k = skalierung) => s("Emulation.setDeviceMetricsOverride", { width: Math.ceil(b), height: Math.ceil(h), deviceScaleFactor: k, mobile: mobil })
    await groesse(breite, hoehe)
    if (mobil) await s("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 })
    if (durchsichtig) await s("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } })
    const seite = {
      groesse,
      /** Rechnet einen Ausdruck in der Seite aus (Promises werden abgewartet) und gibt das Ergebnis als Wert zurück */
      async rechne(ausdruck) {
        const r = await s("Runtime.evaluate", { expression: ausdruck, awaitPromise: true, returnByValue: true })
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
        return r.result.value
      },
      /** Lädt eine Adresse und wartet, bis Seite, Bilder und Schriften fertig sind */
      async laden(url) {
        const fertig = warteAuf("Page.loadEventFired", sessionId)
        const r = await s("Page.navigate", { url })
        if (r.errorText) throw new Error(`${url}: ${r.errorText}`)
        await fertig
        await seite.rechne("document.fonts.ready.then(() => true)")
      },
      /** Skript, das vor jedem Laden zuerst läuft (z. B. um gespeicherte Daten vorzubereiten) */
      async vorJedemLaden(quelltext) {
        await s("Page.addScriptToEvaluateOnNewDocument", { source: quelltext })
      },
      /** PDF in genau dieser Größe (Millimeter); hintergrund: false lässt Seitenfarbe und Hintergründe weg */
      async pdf(ziel, { breiteMm, hoeheMm, hintergrund = true }) {
        const zoll = (mm) => mm / 25.4
        const r = await s("Page.printToPDF", { printBackground: hintergrund, preferCSSPageSize: true, paperWidth: zoll(breiteMm), paperHeight: zoll(hoeheMm), marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 })
        fs.writeFileSync(ziel, Buffer.from(r.data, "base64"))
      },
      /** Bild (PNG oder JPEG) eines Ausschnitts in CSS-Pixeln; ohne Ausschnitt das ganze Fenster */
      async bild(ziel, ausschnitt, { format = "png", qualitaet = 88 } = {}) {
        const r = await s("Page.captureScreenshot", {
          format,
          ...(format === "jpeg" ? { quality: qualitaet } : {}),
          ...(ausschnitt ? { clip: { ...ausschnitt, scale: 1 } } : {}),
          captureBeyondViewport: true,
        })
        fs.writeFileSync(ziel, Buffer.from(r.data, "base64"))
      },
      schliessen: () => senden("Target.closeTarget", { targetId }),
    }
    return seite
  }

  async function schliessen() {
    try {
      await senden("Browser.close")
    } catch {
      // Chrome ist schon zu
    }
    ws.close()
    await new Promise((ok) => (kind.exitCode !== null ? ok() : kind.once("exit", ok)))
    fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }

  return { neueSeite, schliessen }
}
