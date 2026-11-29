"use client"

/** Letzte Auffangseite, falls sogar das Grundgerüst ausfällt (eigene html/body, ohne Design-System) */
export default function GlobalerFehler({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="de">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#FAF7F2", color: "#1B1F3B", padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Die App konnte nicht starten</h1>
          <p style={{ margin: "0 0 20px", color: "#6B6F86" }}>Bitte lade die Seite neu. Deine Einstellungen bleiben erhalten.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ height: 48, padding: "0 20px", borderRadius: 12, border: 0, background: "#5B5BF7", color: "#fff", fontWeight: 700, fontSize: 15, cursor: "pointer" }}
          >
            Neu laden
          </button>
        </div>
      </body>
    </html>
  )
}
