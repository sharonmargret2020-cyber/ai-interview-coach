// Thin client for the Express backend. Every model call goes through /api so no
// API key ever reaches the browser.

// A hard ceiling so a stalled model call can never leave a button spinning
// forever — the server's own retries are bounded well inside this.
const TIMEOUT_MS = 90_000

async function post(path, body) {
  let res
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new Error('That took too long and was cancelled. Please try again.')
    }
    throw new Error('Could not reach the server — is `npm run dev` still running?')
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    // Present on rate limits: seconds to wait before it's worth trying again.
    if (data.retryAfter) err.retryAfter = Number(data.retryAfter)
    throw err
  }
  return res.json()
}

// Which engine is live: 'claude' | 'gemini' | 'demo'.
export async function fetchStatus() {
  const res = await fetch('/api/status')
  if (!res.ok) throw new Error('Could not reach the server.')
  return res.json()
}

// Step 1 — read the résumé + job description and plan the interview.
// `resumeFile` is { mimeType, data } where data is base64 (PDFs only).
export function analyzeApplication({
  name,
  level,
  jobDescription,
  resumeText,
  resumeFile,
  questionCount,
}) {
  return post('/api/coach/analyze', {
    name,
    level,
    jobDescription,
    resumeText,
    resumeFile,
    questionCount,
  })
}

// Step 2 — the next question, adapted to everything answered so far.
export function fetchNextQuestion({ brief, transcript, totalQuestions, name, level }) {
  return post('/api/coach/next-question', { brief, transcript, totalQuestions, name, level })
}

// Step 3 — score one answer across the five dimensions.
export function evaluateAnswer({ brief, question, area, answer, level, name }) {
  return post('/api/coach/evaluate', { brief, question, area, answer, level, name })
}

// Step 4 — the final candidate report.
export function fetchReport({ brief, transcript, name, level }) {
  return post('/api/coach/report', { brief, transcript, name, level })
}
