// ---- AI Interview Coach ------------------------------------------------------
// The resume + job-description flow, in four steps:
//
//   POST /api/coach/analyze        résumé + JD  → role brief, gap analysis, plan
//   POST /api/coach/next-question  brief + transcript → the next adaptive question
//   POST /api/coach/evaluate       question + answer → 5-dimension scorecard
//   POST /api/coach/report         whole transcript → candidate report
//
// Every route runs on whichever provider llm.js picked (Gemini free tier by
// default), and degrades to clearly-labelled canned data when no key is set.
import express from 'express'
import {
  arr,
  bool,
  clamp100,
  generateJson,
  int,
  isDemo,
  obj,
  provider,
  str,
  strArr,
} from './llm.js'

export const coach = express.Router()

// Dimensions we score every answer on. Keys are stable; labels are for the UI.
export const DIMENSIONS = [
  { key: 'relevance', label: 'Relevance' },
  { key: 'clarity', label: 'Clarity' },
  { key: 'technicalKnowledge', label: 'Technical knowledge' },
  { key: 'communication', label: 'Communication' },
  { key: 'confidence', label: 'Confidence & structure' },
]

const QUESTION_TYPES = [
  'behavioral',
  'technical',
  'situational',
  'resume-deep-dive',
  'role-specific',
]

// ---- Input hygiene ----------------------------------------------------------
// Models are billed (or rate-limited) by token, and a pasted job board page can
// be enormous — cap everything on the way in.
const LIMITS = { jd: 14000, resume: 14000, answer: 8000, question: 1200 }

// Rate limits (429) travel to the client with the number of seconds to wait, so
// the UI can show a countdown instead of a dead spinner.
function fail(res, err, fallbackMessage) {
  const status = err?.status === 429 ? 429 : 500
  const body = { error: err?.message || fallbackMessage }
  if (err?.retryAfter) body.retryAfter = err.retryAfter
  res.status(status).json(body)
}

function text(value, max) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, max)
}

// The name the user typed is authoritative. A résumé often shows a different one
// (a full legal name, an old name, or a template the user started from), and
// without this rule the model drifts between the two mid-interview.
function nameRule(name) {
  return name
    ? `THE CANDIDATE'S NAME IS "${name}". Address them only as "${name}". ` +
        `If the résumé shows any other name, ignore it — it is not their name. ` +
        `Never substitute, translate, or invent a different name.`
    : `The candidate gave no name. Never address them by name and never take a ` +
        `name from the résumé — write "you" instead.`
}

function levelLine(level) {
  return level === 'experienced'
    ? 'EXPERIENCED — probe scope, ownership, trade-offs, leadership and measurable impact.'
    : 'FRESHER / entry-level — probe fundamentals, projects, coursework, internships and learning ability. Do not assume years of professional experience.'
}

// One compact plain-text brief, reused as context by every later call so we
// never resend the raw résumé and JD.
function briefText(brief = {}) {
  const role = brief.role || {}
  const candidate = brief.candidate || {}
  const lines = [
    `ROLE: ${role.title || 'Unspecified'}${role.company ? ` at ${role.company}` : ''}`,
    `SENIORITY: ${role.seniority || 'unspecified'}`,
    role.focus ? `ROLE FOCUS: ${role.focus}` : '',
    `MUST-HAVE SKILLS: ${(brief.mustHaveSkills || []).join(', ') || 'n/a'}`,
    `NICE-TO-HAVE SKILLS: ${(brief.niceToHaveSkills || []).join(', ') || 'n/a'}`,
    `KEY RESPONSIBILITIES: ${(brief.keyResponsibilities || []).join('; ') || 'n/a'}`,
    `CANDIDATE: ${candidate.headline || 'n/a'}`,
    `CANDIDATE EXPERIENCE: ${candidate.yearsExperience || 'unspecified'}`,
    `CANDIDATE STRENGTHS VS ROLE: ${(candidate.matchedSkills || []).join(', ') || 'n/a'}`,
    `CANDIDATE GAPS VS ROLE: ${(candidate.missingSkills || []).join(', ') || 'n/a'}`,
    `NOTABLE PROJECTS: ${(candidate.notableProjects || []).join('; ') || 'n/a'}`,
  ]
  return lines.filter(Boolean).join('\n')
}

// Only the parts of the transcript the model needs to adapt / grade.
function transcriptText(transcript = [], { withScores = true } = {}) {
  if (!Array.isArray(transcript) || !transcript.length) return '(no questions answered yet)'
  return transcript
    .map((turn, i) => {
      const head = `Q${i + 1} [${turn.area || 'general'}]: ${text(turn.question, LIMITS.question)}`
      const answer = `A${i + 1}: ${text(turn.answer, 1500) || '(skipped)'}`
      if (!withScores || turn.overall == null) return `${head}\n${answer}`
      const perDimension = DIMENSIONS.map(
        (d) => `${d.label} ${turn.scores?.[d.key] ?? '-'}`
      ).join(', ')
      return `${head}\n${answer}\nSCORED ${turn.overall}/100 (${perDimension})`
    })
    .join('\n\n')
}

// ---- 1. Analyse the application --------------------------------------------
const ANALYSIS_SCHEMA = obj({
  role: obj({
    title: str('The job title from the job description.'),
    company: str('Company name if stated, otherwise an empty string.'),
    seniority: str('e.g. "Intern", "Junior", "Mid-level", "Senior", "Lead".'),
    focus: str('One sentence on what this role really centres on day to day.'),
  }),
  mustHaveSkills: strArr('3-8 hard requirements the JD insists on.'),
  niceToHaveSkills: strArr('0-6 preferred-but-optional skills.'),
  keyResponsibilities: strArr('3-6 core responsibilities, each a short phrase.'),
  candidate: obj({
    // No name here on purpose: this headline is fed back as context to every
    // later call, so a name from the résumé would propagate everywhere.
    headline: str(
      "One sentence describing the candidate's profile. Do NOT include any personal " +
        'name — start with "A" or "The candidate".'
    ),
    yearsExperience: str('e.g. "fresher", "~2 years", "6+ years".'),
    matchedSkills: strArr('Required skills the résumé genuinely evidences.'),
    missingSkills: strArr('Required skills the résumé does NOT evidence.'),
    notableProjects: strArr('0-4 projects or achievements worth probing.'),
  }),
  fitScore: int('0-100: how well this résumé matches this JD on paper.'),
  fitSummary: str('2-3 sentences on the fit, naming the biggest gap.'),
  plan: arr(
    obj({
      area: str('The topic this question should cover.'),
      type: str(`One of: ${QUESTION_TYPES.join(', ')}.`),
      difficulty: str('easy | medium | hard'),
      why: str('Why this matters for THIS role and THIS candidate.'),
    }),
    'The interview blueprint, ordered warm-up first, hardest near the end.'
  ),
  openingQuestion: str('The first question, warm and personal, asked out loud.'),
})

coach.post('/analyze', async (req, res) => {
  try {
    const name = text(req.body?.name, 60)
    const level = req.body?.level === 'experienced' ? 'experienced' : 'fresher'
    const jobDescription = text(req.body?.jobDescription, LIMITS.jd)
    const resumeText = text(req.body?.resumeText, LIMITS.resume)
    const resumeFile = req.body?.resumeFile || null
    const questionCount = Math.max(3, Math.min(12, Number(req.body?.questionCount) || 6))

    if (!jobDescription) {
      return res.status(400).json({ error: 'Paste the job description first.' })
    }
    if (!resumeText && !resumeFile?.data) {
      return res.status(400).json({ error: 'Add your résumé — upload a file or paste the text.' })
    }

    if (isDemo()) return res.json(demoAnalysis({ name, level, questionCount }))

    const files = []
    if (resumeFile?.data && resumeFile.mimeType === 'application/pdf') {
      files.push({ mimeType: 'application/pdf', data: resumeFile.data })
    }

    const data = await generateJson({
      files,
      maxTokens: 8000,
      deeper: true, // once per interview — worth the stronger model
      system:
        'You are a senior hiring manager who prepares realistic interviews. You read a ' +
        'job description and a candidate résumé, then plan the interview you would ' +
        'actually run: specific to this role, and specific to this person. You are ' +
        'honest about gaps rather than flattering.',
      prompt:
        `${nameRule(name)}\n` +
        `Candidate level: ${levelLine(level)}\n\n` +
        `=== JOB DESCRIPTION ===\n${jobDescription}\n\n` +
        (resumeText ? `=== RÉSUMÉ (text) ===\n${resumeText}\n\n` : '') +
        (files.length ? '=== RÉSUMÉ (attached PDF — read it) ===\n\n' : '') +
        `Plan exactly ${questionCount} questions in "plan". Order them from warm-up to ` +
        `hardest. Cover the must-have skills, at least one real project from the résumé, ` +
        `and at least one area where the résumé looks weak against the job description. ` +
        `Mix behavioural and role-specific technical questions.\n` +
        `"openingQuestion" must be the first question of the interview, addressed to ` +
        `${name || 'the candidate'} by name, answerable out loud in 1-2 minutes.`,
      schema: ANALYSIS_SCHEMA,
    })

    data.fitScore = clamp100(data.fitScore)
    data.plan = Array.isArray(data.plan) ? data.plan.slice(0, questionCount) : []
    data.questionCount = data.plan.length || questionCount
    data.provider = provider()
    res.json(data)
  } catch (err) {
    console.error('[/api/coach/analyze]', err)
    fail(res, err, 'Could not analyse the application.')
  }
})

// ---- 2. Next (adaptive) question -------------------------------------------
const QUESTION_SCHEMA = obj({
  question: str('The question to ask, spoken aloud by the interviewer.'),
  area: str('Short label for the topic, e.g. "React performance".'),
  type: str(`One of: ${QUESTION_TYPES.join(', ')}.`),
  difficulty: str('easy | medium | hard'),
  isFollowUp: bool('True if this digs into the previous answer.'),
  rationale: str('One sentence: why ask this now, given the last answer.'),
})

coach.post('/next-question', async (req, res) => {
  try {
    const brief = req.body?.brief || {}
    const transcript = Array.isArray(req.body?.transcript) ? req.body.transcript : []
    const total = Math.max(3, Math.min(12, Number(req.body?.totalQuestions) || 6))
    const number = Math.max(1, Math.min(total, transcript.length + 1))
    const name = text(req.body?.name, 60)
    const level = req.body?.level === 'experienced' ? 'experienced' : 'fresher'

    if (isDemo()) return res.json(demoQuestion({ brief, number, total, name }))

    const last = transcript[transcript.length - 1]
    const plannedArea = brief.plan?.[number - 1]

    const data = await generateJson({
      maxTokens: 2000,
      system:
        'You are conducting a live interview. You ask ONE question at a time and you ' +
        'adapt: if the last answer was strong you go deeper or harder; if it was weak, ' +
        'vague or off-topic you either probe for the missing specifics or step back to ' +
        'something more concrete. You never repeat a question already asked, and you ' +
        'never ask two questions at once.',
      prompt:
        `=== INTERVIEW BRIEF ===\n${briefText(brief)}\n\n` +
        `Candidate level: ${levelLine(level)}\n` +
        `${nameRule(name)}\n\n` +
        `=== TRANSCRIPT SO FAR ===\n${transcriptText(transcript)}\n\n` +
        `This is question ${number} of ${total}.\n` +
        (plannedArea
          ? `The plan suggests covering "${plannedArea.area}" (${plannedArea.type}, ` +
            `${plannedArea.difficulty}) — follow it unless the last answer makes a ` +
            `follow-up clearly more valuable.\n`
          : '') +
        (last
          ? `The last answer scored ${last.overall ?? '-'} / 100. ` +
            (Number(last.overall) < 55
              ? 'It was weak — either probe for the concrete detail that was missing, or move to a fairer angle on the same skill.'
              : 'It was solid — raise the difficulty or dig into a specific claim they made.') +
            '\n'
          : '') +
        (number === total
          ? 'This is the final question — make it a strong closing question.\n'
          : '') +
        'Return only the next question.',
      schema: QUESTION_SCHEMA,
    })

    res.json({ ...data, number, total })
  } catch (err) {
    console.error('[/api/coach/next-question]', err)
    fail(res, err, 'Could not generate the next question.')
  }
})

// ---- 3. Evaluate one answer -------------------------------------------------
const SCORE_SCHEMA = obj({
  scores: obj({
    relevance: int('0-100: did it actually answer the question asked?'),
    clarity: int('0-100: is it easy to follow, concrete and unambiguous?'),
    technicalKnowledge: int('0-100: correctness and depth for this role.'),
    communication: int('0-100: word choice, concision, engagement.'),
    confidence: int('0-100: structure and conviction (STAR, no rambling/hedging).'),
  }),
  summary: str("2-3 sentences on the answer, quoting what they actually said."),
  strengths: strArr('1-3 specific things that worked.'),
  improvements: strArr('1-3 specific, actionable fixes.'),
  missedPoints: strArr('0-3 things a strong candidate would have mentioned.'),
  modelAnswer: str('A concise 4-6 sentence model answer for THIS role.'),
})

coach.post('/evaluate', async (req, res) => {
  try {
    const brief = req.body?.brief || {}
    const question = text(req.body?.question, LIMITS.question)
    const area = text(req.body?.area, 120)
    const answer = text(req.body?.answer, LIMITS.answer)
    const level = req.body?.level === 'experienced' ? 'experienced' : 'fresher'
    const name = text(req.body?.name, 60)

    if (!answer) return res.status(400).json({ error: 'Answer is empty.' })

    if (isDemo()) return res.json(demoEvaluation(answer, level))

    const data = await generateJson({
      maxTokens: 4000,
      system:
        'You are a supportive but strictly honest interview coach. You judge an answer ' +
        'ON ITS CONTENT — relevance, specificity and substance — never on its length. ' +
        'An off-topic, evasive or non-answer ("I don\'t know", "can you hear me") scores ' +
        'under 20 on every dimension no matter how many words it uses. You reference what ' +
        'the candidate actually said. Scale: 50 = borderline, 70 = solid hire signal, ' +
        '90+ = exceptional. Calibrate to the stated experience level.',
      prompt:
        `=== INTERVIEW BRIEF ===\n${briefText(brief)}\n\n` +
        `${nameRule(name)}\n` +
        `Candidate level: ${levelLine(level)}\n\n` +
        `Topic: ${area || 'general'}\n` +
        `QUESTION:\n"""${question}"""\n\n` +
        `CANDIDATE'S ANSWER:\n"""${answer}"""\n\n` +
        'Score every dimension independently — do not give five near-identical numbers ' +
        'unless the answer really is uniform. "technicalKnowledge" for a purely ' +
        'behavioural question should reflect domain awareness shown, not be left blank.',
      schema: SCORE_SCHEMA,
    })

    // Clamp, then derive the headline score in code so it always matches the bars.
    const scores = {}
    for (const d of DIMENSIONS) scores[d.key] = clamp100(data.scores?.[d.key])
    data.scores = scores
    data.overall = clamp100(
      DIMENSIONS.reduce((sum, d) => sum + scores[d.key], 0) / DIMENSIONS.length
    )
    res.json(data)
  } catch (err) {
    console.error('[/api/coach/evaluate]', err)
    fail(res, err, 'Could not evaluate that answer.')
  }
})

// ---- 4. Final candidate report ---------------------------------------------
// All arithmetic (overall + per-dimension averages) is done here in code; the
// model only writes the qualitative half, so the numbers can never drift.
const REPORT_SCHEMA = obj({
  verdict: str('One short line, e.g. "Strong hire signal for this role".'),
  readiness: str('One sentence: how ready they are for this specific job.'),
  strongAreas: arr(
    obj({ area: str('Topic or skill.'), evidence: str('What they said that proved it.') }),
    '2-4 genuine strengths.'
  ),
  weakAreas: arr(
    obj({ area: str('Topic or skill.'), evidence: str('What was missing or wrong.') }),
    '2-4 real weaknesses.'
  ),
  struggledQuestions: arr(
    obj({
      question: str('The question, quoted or closely paraphrased.'),
      whatWentWrong: str('Why the answer fell short.'),
      fixIt: str('Concretely how to answer it next time.'),
    }),
    'The questions they handled worst (0-4).'
  ),
  improvements: strArr('3-6 prioritised, actionable improvements.'),
  studyTopics: arr(
    obj({
      topic: str('What to study.'),
      why: str('Why it matters for THIS job.'),
      practice: str('A concrete practice task or drill.'),
    }),
    '3-6 study topics, most urgent first.'
  ),
  nextSteps: strArr('2-4 things to do before the real interview.'),
  closingNote: str('Two encouraging but honest sentences to finish on.'),
})

coach.post('/report', async (req, res) => {
  try {
    const brief = req.body?.brief || {}
    const transcript = Array.isArray(req.body?.transcript) ? req.body.transcript : []
    const level = req.body?.level === 'experienced' ? 'experienced' : 'fresher'
    const name = text(req.body?.name, 60)

    const answered = transcript.filter((t) => t.overall != null)
    if (!answered.length) {
      return res.status(400).json({ error: 'Answer at least one question first.' })
    }

    const stats = scoreStats(answered)

    if (isDemo()) return res.json({ ...demoReport(brief), ...stats, demo: true })

    const data = await generateJson({
      maxTokens: 8000,
      deeper: true, // the report is the deliverable — use the stronger model
      system:
        'You are writing the interview debrief a hiring manager would actually write, ' +
        'addressed to the candidate. You are specific and evidence-based: every strength ' +
        'and weakness cites something from the transcript. You are honest about a weak ' +
        'performance rather than encouraging by default.',
      prompt:
        `=== INTERVIEW BRIEF ===\n${briefText(brief)}\n\n` +
        `${nameRule(name)}\n` +
        `Candidate level: ${levelLine(level)}\n` +
        `Measured overall score: ${stats.overallScore}/100.\n` +
        `Per-dimension averages: ${DIMENSIONS.map(
          (d) => `${d.label} ${stats.dimensionAverages[d.key]}`
        ).join(', ')}.\n\n` +
        `=== FULL TRANSCRIPT WITH SCORES ===\n${transcriptText(answered)}\n\n` +
        'Write the debrief. Stay consistent with the measured scores above — do not ' +
        'invent a different overall verdict from the numbers. Pick struggledQuestions ' +
        'from the lowest-scoring answers only.',
      schema: REPORT_SCHEMA,
    })

    res.json({ ...data, ...stats })
  } catch (err) {
    console.error('[/api/coach/report]', err)
    fail(res, err, 'Could not build the report.')
  }
})

// Deterministic maths for the report card.
function scoreStats(answered) {
  const dimensionAverages = {}
  for (const d of DIMENSIONS) {
    const values = answered.map((t) => Number(t.scores?.[d.key]) || 0)
    dimensionAverages[d.key] = clamp100(
      values.reduce((a, b) => a + b, 0) / (values.length || 1)
    )
  }
  const overallScore = clamp100(
    answered.reduce((sum, t) => sum + (Number(t.overall) || 0), 0) / answered.length
  )
  const ranked = [...answered].sort((a, b) => (a.overall ?? 0) - (b.overall ?? 0))
  return {
    overallScore,
    dimensionAverages,
    answeredCount: answered.length,
    bestQuestion: ranked.length ? ranked[ranked.length - 1].question : '',
    worstQuestion: ranked.length ? ranked[0].question : '',
  }
}

// ---- Canned demo data (no keys configured) ---------------------------------
function demoAnalysis({ name, level, questionCount }) {
  const who = name || 'there'
  const plan = [
    { area: 'Background & motivation', type: 'behavioral', difficulty: 'easy', why: 'Warm-up and check role motivation.' },
    { area: 'Core technical skill', type: 'technical', difficulty: 'medium', why: 'The top must-have in the job description.' },
    { area: 'Project deep-dive', type: 'resume-deep-dive', difficulty: 'medium', why: 'Verify the strongest résumé claim.' },
    { area: 'Collaboration', type: 'behavioral', difficulty: 'medium', why: 'Every role needs evidence of teamwork.' },
    { area: 'Problem solving under pressure', type: 'situational', difficulty: 'hard', why: 'Tests judgement, not recall.' },
    { area: 'Growth areas', type: 'role-specific', difficulty: 'hard', why: 'Probes the gap between résumé and JD.' },
  ].slice(0, questionCount)

  return {
    demo: true,
    provider: 'demo',
    role: {
      title: 'Sample Role',
      company: '',
      seniority: level === 'experienced' ? 'Mid-level' : 'Junior',
      focus: 'Demo mode — no AI read your résumé or job description.',
    },
    mustHaveSkills: ['(demo) core skill', '(demo) tooling', '(demo) communication'],
    niceToHaveSkills: ['(demo) nice-to-have'],
    keyResponsibilities: ['(demo) ship features', '(demo) work with stakeholders'],
    candidate: {
      headline: 'Demo profile — add a Gemini key for a real, free analysis.',
      yearsExperience: level === 'experienced' ? '3+ years' : 'fresher',
      matchedSkills: ['(demo) matched skill'],
      missingSkills: ['(demo) gap'],
      notableProjects: ['(demo) project'],
    },
    fitScore: 62,
    fitSummary:
      'This is placeholder data. Add a free GEMINI_API_KEY to .env and restart to get a ' +
      'real résumé-vs-job-description analysis.',
    plan,
    questionCount: plan.length,
    openingQuestion: `Hi ${who}! To start, walk me through your background and why this role interests you.`,
  }
}

function demoQuestion({ brief, number, total, name }) {
  const planned = brief?.plan?.[number - 1]
  const who = name || 'there'
  const pool = [
    `Hi ${who}! Tell me about yourself and why this role interests you.`,
    'Which part of this job description matches your strongest skill, and what have you built with it?',
    'Walk me through a project you are proud of — what was your specific contribution?',
    'Tell me about a time you disagreed with a teammate. How did it end?',
    'A deadline is at risk and something is broken. Talk me through your first hour.',
    'Which requirement in this job are you weakest on, and what is your plan for it?',
  ]
  return {
    demo: true,
    question: pool[(number - 1) % pool.length],
    area: planned?.area || 'General',
    type: planned?.type || 'behavioral',
    difficulty: planned?.difficulty || 'medium',
    isFollowUp: false,
    rationale: 'Demo mode — questions are canned, not adapted to your answers.',
    number,
    total,
  }
}

function demoEvaluation(answer, level) {
  const words = answer.trim().split(/\s+/).filter(Boolean).length
  // DEMO scoring is length-based only — it cannot judge what was actually said.
  const base = Math.round(Math.max(20, Math.min(88, 22 + words * 1.6)))
  const jitter = (offset) => clamp100(base + offset)
  const scores = {
    relevance: jitter(2),
    clarity: jitter(-3),
    technicalKnowledge: jitter(-6),
    communication: jitter(0),
    confidence: jitter(-2),
  }
  const overall = clamp100(
    DIMENSIONS.reduce((sum, d) => sum + scores[d.key], 0) / DIMENSIONS.length
  )
  const tooShort = words < 12
  return {
    demo: true,
    scores,
    overall,
    summary: tooShort
      ? 'This answer is too short to evaluate. (Demo mode scores answer length only.)'
      : 'Demo mode: these numbers come from answer length, not from what you said. Add a free GEMINI_API_KEY for real, content-aware scoring.',
    strengths: tooShort ? ['You responded.'] : ['Reasonable level of detail.'],
    improvements: [
      'Use STAR: Situation, Task, Action, Result.',
      'Quantify the result — numbers, %, time saved.',
      level === 'experienced' ? 'Make your own scope and ownership explicit.' : 'Say what you personally learned.',
    ],
    missedPoints: [],
    modelAnswer:
      'In my last project our deploys kept failing (Situation). I owned making them ' +
      'reliable (Task). I added automated checks and a rollback step, then documented it ' +
      'for the team (Action). Failed deploys went from about one a week to near zero, and ' +
      'the team shipped with more confidence (Result).',
  }
}

function demoReport(brief) {
  return {
    verdict: 'Demo report — not based on AI analysis',
    readiness:
      'Add a free GEMINI_API_KEY to .env and restart to get a real, evidence-based debrief.',
    strongAreas: [{ area: 'Engagement', evidence: 'You completed the full interview.' }],
    weakAreas: [
      { area: 'Specificity', evidence: 'Demo mode cannot inspect what you actually said.' },
    ],
    struggledQuestions: [],
    improvements: [
      'Answer in STAR format so every story has a result.',
      'Quantify impact wherever you can.',
      `Re-read the ${brief?.role?.title || 'job'} description and prepare one story per requirement.`,
    ],
    studyTopics: [
      {
        topic: 'The must-have skills in your target job description',
        why: 'Interviewers probe the requirements list almost line by line.',
        practice: 'Write one 90-second story per requirement, then say it out loud.',
      },
    ],
    nextSteps: ['Add a free Gemini key for real scoring.', 'Re-run this interview.'],
    closingNote:
      'Nice work finishing the run. Turn on real AI scoring and do it again — that is where the useful feedback starts.',
  }
}
