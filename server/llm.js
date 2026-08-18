// One JSON-in / JSON-out helper shared by every AI endpoint.
//
// Why this exists: the Coach needs *real* AI (it can't fake "read this résumé"),
// but the Anthropic account has no credit. Google Gemini's free tier does the
// same job for €0, so this module picks a provider per request:
//
//   1. Claude   — when DEMO_MODE=false and a real sk-ant- key is present
//   2. Gemini   — free tier, whenever GEMINI_API_KEY is set   ← the default today
//   3. demo     — canned sample data, so the UI still runs with no keys at all
//
// Both live providers are asked for schema-constrained JSON, so callers get the
// same object shape back no matter who answered.
import 'dotenv/config'
import Anthropic from '@anthropic-ai/sdk'

// claude-opus-5 is the current Opus: same price as 4.8 ($5/$25 per MTok) and a
// drop-in swap. Thinking is on by default and shares max_tokens with the answer,
// so keep max_tokens generous.
const CLAUDE_MODEL = 'claude-opus-5'

// Free-tier request quotas are PER MODEL, and small. Two consequences:
//   - the default is the fastest model that reliably has headroom
//   - when the primary is out of quota we retry the whole request on the
//     fallback, which has its own separate allowance
// Swap GEMINI_MODEL to gemini-3.6-flash in .env for deeper answers (slower).
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.6-flash'
const GEMINI_MODELS = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL].filter(
  (model, i, all) => model && all.indexOf(model) === i
)

const anthropicKey = process.env.ANTHROPIC_API_KEY || ''
const geminiKey = process.env.GEMINI_API_KEY || ''

export const DEMO_MODE =
  process.env.DEMO_MODE === 'true' || !anthropicKey.startsWith('sk-ant-')

const claudeLive = !DEMO_MODE
const geminiLive = Boolean(geminiKey)

// Built lazily so a missing/broken key can't crash startup.
let claudeClient = null
function claude() {
  if (!claudeClient) claudeClient = new Anthropic({ apiKey: anthropicKey })
  return claudeClient
}

/** Which provider will actually answer: 'claude' | 'gemini' | 'demo'. */
export function provider() {
  if (claudeLive) return 'claude'
  if (geminiLive) return 'gemini'
  return 'demo'
}

/** True when no live model is reachable — callers should return canned data. */
export const isDemo = () => provider() === 'demo'

// ---- Tiny schema builders (JSON Schema, which is what Claude wants) ----------
export function obj(properties, required) {
  return {
    type: 'object',
    properties,
    required: required || Object.keys(properties),
    additionalProperties: false,
  }
}
export const str = (description) => ({ type: 'string', description })
export const int = (description) => ({ type: 'integer', description })
export const bool = (description) => ({ type: 'boolean', description })
export const arr = (items, description) => ({ type: 'array', items, description })
export const strArr = (description) => arr({ type: 'string' }, description)

// Gemini's responseSchema is an OpenAPI subset: UPPERCASE type names, and it
// rejects extras like additionalProperties. Translate on the way out.
function toGeminiSchema(s) {
  if (!s || typeof s !== 'object') return s
  const out = {}
  if (s.type) out.type = String(s.type).toUpperCase()
  if (s.description) out.description = s.description
  if (s.enum) out.enum = s.enum
  if (s.items) out.items = toGeminiSchema(s.items)
  if (s.properties) {
    out.properties = {}
    for (const [key, value] of Object.entries(s.properties)) {
      out.properties[key] = toGeminiSchema(value)
    }
    // Keeps the model's field order predictable, which also improves quality.
    out.propertyOrdering = Object.keys(s.properties)
  }
  if (s.required) out.required = s.required
  return out
}

// Both providers are told to emit JSON, but a stray ```json fence still happens.
function parseJsonish(text) {
  const cleaned = String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```$/, '')
    .trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    // Last resort: grab the outermost {...} block.
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) return JSON.parse(cleaned.slice(start, end + 1))
    throw new Error('Model did not return valid JSON.')
  }
}

/**
 * Ask the live model for one JSON object matching `schema`.
 *
 * @param {object}   opts
 * @param {string}   opts.system   System prompt / persona.
 * @param {string}   opts.prompt   The actual request.
 * @param {object}   opts.schema   JSON Schema for the reply (use obj/str/arr above).
 * @param {Array}    [opts.files]  Attachments: [{ mimeType, data }] where data is base64.
 * @param {number}   [opts.maxTokens]
 * @param {boolean}  [opts.deeper] Prefer the stronger (slower) Gemini model —
 *                   for once-per-interview work like the analysis and the report.
 *                   Ignored on Claude, which is one model.
 */
export async function generateJson({
  system,
  prompt,
  schema,
  files = [],
  maxTokens = 8000,
  deeper = false,
}) {
  const who = provider()
  if (who === 'demo') throw new Error('No live AI provider configured.')
  return who === 'claude'
    ? claudeJson({ system, prompt, schema, files, maxTokens })
    : geminiJson({ system, prompt, schema, files, maxTokens, deeper })
}

async function claudeJson({ system, prompt, schema, files, maxTokens }) {
  const content = []
  for (const file of files) {
    // Claude reads PDFs directly as document blocks; anything else we've already
    // converted to text upstream.
    if (file.mimeType === 'application/pdf') {
      content.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: file.data },
      })
    }
  }
  content.push({ type: 'text', text: prompt })

  const response = await claude().messages.create({
    model: CLAUDE_MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content }],
    output_config: { format: { type: 'json_schema', schema } },
  })

  if (response.stop_reason === 'refusal') {
    throw new Error('The model declined to answer this request.')
  }
  const block = response.content.find((b) => b.type === 'text')
  if (!block) throw new Error('Empty response from Claude.')
  return parseJsonish(block.text)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 503 (model busy) and 500 clear on their own — a short blind backoff is right.
const RETRY_STATUSES = new Set([429, 500, 503])
const RETRY_DELAYS_MS = [1500, 4000, 9000]

// 429 is different: the free tier is a per-minute request quota, and Google tells
// us exactly how long to wait. Retrying sooner than that is guaranteed to fail
// AND spends more quota, which is what made this look like an endless load.
// So: wait it out only if it's short, otherwise fail fast and let the UI run a
// countdown (see coach.js → rateLimited()).
const RATE_LIMIT_WAIT_CEILING_S = 20

/** Pull the server-specified wait out of a 429 body ("retryDelay": "46s"). */
function parseRetryAfter(bodyText) {
  const fromRetryInfo = bodyText.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/)
  if (fromRetryInfo) return Math.ceil(Number(fromRetryInfo[1]))
  const fromMessage = bodyText.match(/retry in (\d+(?:\.\d+)?)\s*s/i)
  if (fromMessage) return Math.ceil(Number(fromMessage[1]))
  return null
}

/**
 * An error the routes can turn into a 429 with a `retryAfter` for the client.
 * By the time this reaches a caller, every configured model was out of quota.
 */
function rateLimitError(seconds) {
  const wait = seconds || 60
  const err = new Error(
    `Free Gemini quota is used up on both configured models. ` +
      `Try again in about ${wait} second${wait === 1 ? '' : 's'} — or set a different ` +
      `GEMINI_MODEL in .env.`
  )
  err.status = 429
  err.retryAfter = wait
  return err
}

// Try the primary model, then fall back to the secondary if the primary is out
// of quota. Only 429s fall through — a bad schema or key would fail identically
// on both, so there's nothing to gain from retrying those.
async function geminiJson(opts) {
  // `deeper` work starts on the stronger model and degrades to the fast one;
  // everything else does the opposite. Either way both quotas get used.
  const models = opts.deeper ? [...GEMINI_MODELS].reverse() : GEMINI_MODELS
  let lastError
  for (let i = 0; i < models.length; i++) {
    const model = models[i]
    try {
      return await geminiCall(model, opts)
    } catch (err) {
      lastError = err
      const hasFallback = i < models.length - 1
      // Switch models when THIS model is the problem: 429 = its quota is gone,
      // 503 = it's overloaded on Google's side. The other model has its own
      // quota and its own capacity, so it will often answer immediately.
      if ((err?.status === 429 || err?.status === 503) && hasFallback) {
        console.warn(
          `[gemini] ${model} unavailable (${err.status}) — retrying on ${models[i + 1]}`
        )
        continue
      }
      throw err
    }
  }
  throw lastError
}

async function geminiCall(model, { system, prompt, schema, files, maxTokens }) {
  const parts = files.map((file) => ({
    inline_data: { mime_type: file.mimeType, data: file.data },
  }))
  parts.push({ text: prompt })

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      maxOutputTokens: maxTokens,
      responseMimeType: 'application/json',
      responseSchema: toGeminiSchema(schema),
    },
  })

  let res
  let failureBody = ''
  for (let attempt = 0; ; attempt++) {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
        body,
      }
    )
    if (res.ok) break

    // The body can only be read once, and we need it for both the retry
    // decision and the eventual error message.
    failureBody = await res.text().catch(() => '')
    if (!RETRY_STATUSES.has(res.status) || attempt >= RETRY_DELAYS_MS.length) break

    if (res.status === 429) {
      const retryAfter = parseRetryAfter(failureBody)
      // Anything longer than the ceiling is the caller's problem to wait out —
      // holding the HTTP request open for a minute just looks like a hang.
      if (!retryAfter || retryAfter > RATE_LIMIT_WAIT_CEILING_S) {
        console.warn(`[gemini] ${model} 429 — quota exhausted, asking the client to wait ${retryAfter}s`)
        throw rateLimitError(retryAfter)
      }
      console.warn(`[gemini] ${model} 429 — waiting the ${retryAfter}s Google asked for`)
      await sleep((retryAfter + 1) * 1000)
      continue
    }

    console.warn(
      `[gemini] ${res.status} — retrying in ${RETRY_DELAYS_MS[attempt]}ms ` +
        `(attempt ${attempt + 1}/${RETRY_DELAYS_MS.length})`
    )
    await sleep(RETRY_DELAYS_MS[attempt])
  }

  if (!res.ok) {
    console.error('[gemini]', model, res.status, failureBody.slice(0, 600))
    if (res.status === 429) throw rateLimitError(parseRetryAfter(failureBody))
    if (res.status === 503) {
      // Tagged so geminiJson can try the other model instead of surfacing this.
      const err = new Error('The free Gemini tier is busy right now — try again in a moment.')
      err.status = 503
      throw err
    }
    if (res.status === 400 || res.status === 403) {
      throw new Error('Gemini rejected the request — check GEMINI_API_KEY and GEMINI_MODEL in .env.')
    }
    throw new Error('The AI could not answer right now — please try again.')
  }

  const data = await res.json()
  const candidate = data?.candidates?.[0]
  // Skip "thought" parts (thinking models emit them) — we only want the answer.
  const answer = (candidate?.content?.parts || [])
    .filter((part) => !part.thought && typeof part.text === 'string')
    .map((part) => part.text)
    .join('')

  if (!answer.trim()) {
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new Error('The reply was cut off. Try a shorter job description or fewer questions.')
    }
    throw new Error('The AI returned an empty response — please try again.')
  }
  return parseJsonish(answer)
}

/** Clamp a model-supplied 0-100 number — never trust the range blindly. */
export function clamp100(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}
