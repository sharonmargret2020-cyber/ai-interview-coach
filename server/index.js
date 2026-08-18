// Express backend for the AI Interview Coach.
//
// The only reason this server exists is to keep API keys out of the browser —
// anyone can read a key in DevTools. The React app talks only to /api/*, and
// Vite proxies those calls here in development.
//
// Provider selection (Claude → free Gemini → canned demo) lives in llm.js.
// The interview routes themselves live in coach.js.
import 'dotenv/config'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { coach } from './coach.js'
import { DEMO_MODE, provider } from './llm.js'

const PORT = process.env.PORT || 8787
const here = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(here, '..', 'dist')

const app = express()
// Generous limit: the Coach posts a base64 résumé PDF (Express defaults to 100kb).
app.use(express.json({ limit: '12mb' }))

// Résumé + job description → adaptive interview → candidate report.
app.use('/api/coach', coach)

// Lets the UI show which engine is answering (claude | gemini | demo).
app.get('/api/status', (_req, res) => {
  res.json({ provider: provider(), demoMode: DEMO_MODE })
})

// In development Vite serves the UI on :5173 and proxies /api here. In
// production there's no Vite, so this one process serves the built frontend too
// — that's what lets the whole app deploy as a single service.
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  // SPA fallback: anything that isn't /api and isn't a real file gets index.html.
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.listen(PORT, () => {
  const who = provider()
  const banner = {
    claude: '✓ Live AI on Claude (claude-opus-5).',
    gemini: '✓ Live AI on the free Google Gemini tier — costs nothing.',
    demo: '⚠ DEMO MODE — canned placeholder data. Add a free GEMINI_API_KEY to .env\n     (https://aistudio.google.com/app/apikey) and restart for real AI.',
  }
  console.log(`\n  AI Interview Coach API → http://localhost:${PORT}`)
  console.log(`  ${banner[who]}\n`)
})
