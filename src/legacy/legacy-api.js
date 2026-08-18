// LEGACY / UNUSED — the fetch helpers the old classic-mode screens used.
// These hit routes that are no longer mounted; see server/legacy/classic.js.
async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return res.json()
}

export function fetchQuestions({ category, level, name, count = 5 }) {
  return post('/api/questions', { category, level, name, count })
}

export function fetchFeedback({ category, level, question, answer }) {
  return post('/api/feedback', { category, level, question, answer })
}

// `history` is [{ role: 'user'|'model', text }].
export function fetchTutorReply({ role, level, history }) {
  return post('/api/tutor', { role, level, history })
}
