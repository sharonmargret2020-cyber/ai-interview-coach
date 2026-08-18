// ---- LEGACY / NOT MOUNTED ---------------------------------------------------
// The old "classic mode" routes: role-based question generation, length-based
// demo feedback, and the standalone Gemini tutor chat. Removed from the app when
// it became a single-purpose AI Interview Coach; kept here because nothing is in
// version control yet.
//
// To bring any of it back:
//   1. in server/index.js:  import { classic } from './legacy/classic.js'
//                           app.use('/api', classic)
//   2. restore the matching UI from src/legacy/ (see src/legacy/README.md)
//
// Note: the Coach's own routes do NOT depend on anything in this file.
import express from 'express'
import Anthropic from '@anthropic-ai/sdk'
import { DEMO_MODE } from '../llm.js'

export const classic = express.Router()

const MODEL = 'claude-opus-5'
const client = DEMO_MODE ? null : new Anthropic()

// A clean first name for greetings; falls back to "there" if none was given.
function firstName(name) {
  const n = (name || '').trim().split(/\s+/)[0]
  return n ? n.replace(/[^\p{L}\p{N}'-]/gu, '').slice(0, 30) || 'there' : 'there'
}

function demoQuestions(category, level, name, count) {
  const who = firstName(name)
  const fresher = [
    `Hi ${who}! To start, tell me a bit about yourself and why you're interested in ${category}.`,
    `What ${category} projects or coursework have you done, ${who}? Walk me through one.`,
    `Tell me about a time you had to learn something new quickly. How did you approach it?`,
    `Why do you want to begin your career in ${category}?`,
    `Describe a team project from college or an internship — what was your role?`,
    `What's one strength you'd bring to an entry-level ${category} role, ${who}?`,
    `Where would you like to grow in your first couple of years on the job?`,
  ]
  const experienced = [
    `Hi ${who}! To start, give me a quick overview of your background in ${category}.`,
    `Walk me through the most challenging ${category} project you've led, ${who}. What was your specific impact?`,
    `Tell me about a time you disagreed with a stakeholder. How did you handle it?`,
    `Describe a decision you made that had real business impact.`,
    `How do you mentor or guide more junior teammates, ${who}?`,
    `Tell me about a project that didn't go to plan. What did you change afterward?`,
    `Where do you want to take your ${category} career next?`,
  ]
  const pool = level === 'experienced' ? experienced : fresher
  return { questions: pool.slice(0, Math.max(1, Math.min(count, pool.length))) }
}

function demoFeedback(answer, level) {
  const words = answer.trim().split(/\s+/).filter(Boolean).length
  // DEMO scoring is length-based only — it CANNOT judge what was actually said.
  const score = Math.round(Math.max(20, Math.min(90, 22 + words * 1.6)))
  const tooShort = words < 12
  const expFlavor =
    level === 'experienced'
      ? 'Interviewers at this level expect specific scope, ownership, and measurable impact.'
      : 'For an entry-level role, a clear, structured story with what you did and learned goes a long way.'
  return {
    demo: true,
    score,
    summary: tooShort
      ? `This answer is too short to evaluate well. ${expFlavor}`
      : `A reasonable, on-topic answer. ${expFlavor}`,
    strengths: tooShort
      ? ['You responded directly.']
      : ['Good level of detail.', 'You stayed relevant to the question.'],
    improvements: tooShort
      ? ['Give a concrete example using STAR: Situation, Task, Action, Result.', 'Aim for 45–90 seconds of spoken content.']
      : ['Lead with the outcome so it lands faster.', 'Quantify the result where you can (numbers, %, time saved).'],
    sampleAnswer:
      'In my last role, our release pipeline kept failing on Fridays (Situation). I was asked to make deploys reliable (Task). ' +
      'I added automated checks and a rollback step, and documented the process for the team (Action). ' +
      'Failed Friday deploys dropped from about one a week to near zero, and the team shipped with more confidence (Result). ' +
      'It taught me that small, well-tested safeguards beat heroic last-minute fixes.',
  }
}

function parseJson(response) {
  const block = response.content.find((b) => b.type === 'text')
  if (!block) throw new Error('No text content in model response')
  return JSON.parse(block.text)
}

// ---- 1. Generate interview questions for a role -------------------------------
classic.post('/questions', async (req, res) => {
  try {
    const {
      category = 'Software Engineering',
      level = 'fresher',
      name = '',
      count = 5,
    } = req.body || {}
    const who = firstName(name)

    if (DEMO_MODE) return res.json(demoQuestions(category, level, name, count))

    const levelGuidance =
      level === 'experienced'
        ? 'The candidate is EXPERIENCED — ask about leadership, scope, trade-offs, ownership, and measurable impact.'
        : 'The candidate is a FRESHER (entry-level / new graduate) — focus on fundamentals, projects, coursework, internships, and learning ability. Avoid assuming years of professional experience.'

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system:
        'You are an experienced hiring manager who runs realistic mock interviews. ' +
        'You write sharp, role-specific questions a real interviewer would actually ask — ' +
        'a mix of behavioral and role-specific technical questions, ordered from warm-up to harder.',
      messages: [
        {
          role: 'user',
          content:
            `Generate exactly ${count} interview questions for a "${category}" role. ` +
            `${levelGuidance} ` +
            `Address the candidate by their first name ("${who}") in the first question and ` +
            `occasionally elsewhere, so it feels personal. ` +
            `Each question must be self-contained and answerable out loud in 1-3 minutes. ` +
            `Do not number them or add commentary — just the questions.`,
        },
      ],
      output_config: {
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            properties: { questions: { type: 'array', items: { type: 'string' } } },
            required: ['questions'],
            additionalProperties: false,
          },
        },
      },
    })

    res.json(parseJson(response))
  } catch (err) {
    console.error('[/api/questions]', err)
    res.status(500).json({ error: 'Failed to generate questions.' })
  }
})

// ---- 2. Score and critique a candidate's answer -------------------------------
classic.post('/feedback', async (req, res) => {
  try {
    const {
      category = 'this role',
      level = 'fresher',
      question = '',
      answer = '',
    } = req.body || {}

    if (!answer.trim()) return res.status(400).json({ error: 'Answer is empty.' })
    if (DEMO_MODE) return res.json(demoFeedback(answer, level))

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system:
        'You are a supportive but honest interview coach. You evaluate answers the way a ' +
        'real interviewer would, using the STAR method where relevant. Be specific and ' +
        'actionable: reference what the candidate actually said. Judge the answer ON ITS ' +
        'CONTENT — relevance, specificity, and substance — not its length. An off-topic, ' +
        'evasive, or non-answer (e.g. "can you hear me", "I don\'t know") must score very ' +
        'low (under 20) regardless of how many words it uses. Calibrate to the candidate\'s ' +
        'experience level. Score strictly but fairly on a 0-100 scale ' +
        '(50 = borderline, 70 = solid hire signal, 90+ = exceptional).',
      messages: [
        {
          role: 'user',
          content:
            `Role: ${category}\n` +
            `Candidate experience level: ${level === 'experienced' ? 'Experienced' : 'Fresher (entry-level)'}\n\n` +
            `Interview question:\n"""${question}"""\n\n` +
            `Candidate's answer:\n"""${answer}"""\n\n` +
            `Evaluate this answer for relevance and substance, calibrated to the experience ` +
            `level above. The "sampleAnswer" should be a concise model answer ` +
            `(4-6 sentences) showing how a strong candidate would respond.`,
        },
      ],
      output_config: {
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            properties: {
              score: { type: 'integer' },
              summary: { type: 'string' },
              strengths: { type: 'array', items: { type: 'string' } },
              improvements: { type: 'array', items: { type: 'string' } },
              sampleAnswer: { type: 'string' },
            },
            required: ['score', 'summary', 'strengths', 'improvements', 'sampleAnswer'],
            additionalProperties: false,
          },
        },
      },
    })

    const data = parseJson(response)
    data.score = Math.max(0, Math.min(100, Number(data.score) || 0))
    res.json(data)
  } catch (err) {
    console.error('[/api/feedback]', err)
    res.status(500).json({ error: 'Failed to evaluate answer.' })
  }
})

// ---- 3. AI tutor — free "ask anything" prep bot (Google Gemini) ---------------
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash'

classic.post('/tutor', async (req, res) => {
  try {
    const { role = 'this role', level = 'fresher', history = [] } = req.body || {}

    if (!GEMINI_API_KEY) {
      return res.status(400).json({
        error:
          'AI tutor is off — add a free Google Gemini key to GEMINI_API_KEY in .env and ' +
          'restart. Get one (no card needed) at https://aistudio.google.com/app/apikey',
      })
    }

    const levelText = level === 'experienced' ? 'an experienced' : 'a fresher (entry-level)'
    const system =
      `You are a friendly, expert interview-prep tutor helping ${levelText} candidate ` +
      `prepare for a "${role}" interview. Answer their questions clearly and practically — ` +
      `including coding questions with short examples when relevant. Keep answers focused, ` +
      `well-structured, and encouraging. Use simple language a beginner can follow.`

    const contents = (Array.isArray(history) ? history : [])
      .filter((m) => m && m.text && m.text.trim())
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text }],
      }))

    if (!contents.length) return res.status(400).json({ error: 'No message to answer.' })

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
        }),
      }
    )

    if (!r.ok) {
      const detail = await r.text().catch(() => '')
      console.error('[/api/tutor] Gemini error', r.status, detail)
      return res.status(500).json({
        error: 'The tutor could not answer right now. Double-check your Gemini key and try again.',
      })
    }

    const data = await r.json()
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim() ||
      'Sorry, I had trouble answering that — please try rephrasing.'

    res.json({ reply })
  } catch (err) {
    console.error('[/api/tutor]', err)
    res.status(500).json({ error: 'The tutor could not answer right now.' })
  }
})
