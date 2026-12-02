// Startet Next.js als „echte App“ (ECHT=1), auf jedem Betriebssystem gleich:
//   node scripts/echt.cjs dev -p 3001     (npm run dev:echt)
//   node scripts/echt.cjs build           (npm run build:echt)
// Was die echte Fassung von der Vorschau unterscheidet, steht in src/lib/fassung.ts.
const { spawn } = require("node:child_process")
const path = require("node:path")

const next = path.join(__dirname, "..", "node_modules", "next", "dist", "bin", "next")
const kind = spawn(process.execPath, [next, ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, ECHT: "1" } })
kind.on("exit", (code) => process.exit(code ?? 0))
