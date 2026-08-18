import { useCallback, useEffect, useRef, useState } from 'react'
import {
  analyzeApplication,
  evaluateAnswer,
  fetchNextQuestion,
  fetchReport,
  fetchStatus,
} from '../../api'
import { playScoreSound } from '../../sound'
import CoachSetup from './CoachSetup'
import CoachInterview from './CoachInterview'
import CandidateReport from './CandidateReport'

const STEPS = [
  { id: 'setup', label: 'Application' },
  { id: 'interview', label: 'Interview' },
  { id: 'report', label: 'Report' },
]

function StepRail({ phase }) {
  const activeIndex = STEPS.findIndex((step) => step.id === phase)
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold">
      {STEPS.map((step, i) => {
        const done = i < activeIndex
        const active = i === activeIndex
        return (
          <li key={step.id} className="flex items-center gap-2">
            <span
              className={`grid h-6 w-6 place-items-center rounded-full border text-[11px] transition-colors ${
                active
                  ? 'border-fuchsia-300/60 bg-fuchsia-400/20 text-fuchsia-100'
                  : done
                    ? 'border-violet-300/40 bg-violet-400/15 text-violet-200'
                    : 'border-white/10 text-white/30'
              }`}
            >
              {done ? '✓' : i + 1}
            </span>
            <span
              className={
                active ? 'text-white/90' : done ? 'text-violet-200/70' : 'text-white/30'
              }
            >
              {step.label}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={`mx-1 hidden h-px w-8 sm:block ${
                  done ? 'bg-violet-300/40' : 'bg-white/10'
                }`}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}

function ProviderBadge({ provider }) {
  if (!provider) return null
  const map = {
    gemini: { text: 'Live AI · free tier', cls: 'chip-emerald' },
    claude: { text: 'Live AI · Claude', cls: 'chip-emerald' },
    demo: { text: 'Demo data · no AI key', cls: 'chip-amber' },
  }
  const badge = map[provider]
  if (!badge) return null
  return <span className={badge.cls}>{badge.text}</span>
}

// Owns the whole résumé → interview → report flow:
//   setup     upload résumé + job description
//   interview one adaptive question at a time, scored as you go
//   report    the final candidate debrief
export default function Coach() {
  const [phase, setPhase] = useState('setup')
  const [providerName, setProviderName] = useState('')
  const [error, setError] = useState(null) // { message, retryAfter }
  const [cooldown, setCooldown] = useState(0) // seconds left on a rate limit
  const [soundOn, setSoundOn] = useState(true)

  // Application context, fixed once the interview starts.
  const [brief, setBrief] = useState(null)
  const [name, setName] = useState('')
  const [level, setLevel] = useState('fresher')
  const [total, setTotal] = useState(6)

  // Live interview state.
  const [question, setQuestion] = useState(null)
  const [transcript, setTranscript] = useState([]) // [{ question, area, answer, scores, overall, feedback }]
  const [evaluation, setEvaluation] = useState(null)
  const [report, setReport] = useState(null)

  const [analyzing, setAnalyzing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [loadingQuestion, setLoadingQuestion] = useState(false)
  const [building, setBuilding] = useState(false)
  const [speaking, setSpeaking] = useState(false)

  // Requests started in the background while the user reads their scorecard, so
  // "Next question" and "Finish" feel instant instead of waiting on the model.
  const prefetchedQuestion = useRef(null)
  const prefetchedReport = useRef(null)
  // The free tier is a per-minute request quota. Once we've hit it, stop
  // prefetching — a speculative call is exactly what we can't afford.
  const rateLimited = useRef(false)

  const errorRef = useRef(null)

  // Surface a failed request, including how long to wait if we were throttled.
  const showError = useCallback((err) => {
    const retryAfter = Number(err?.retryAfter) || 0
    setError({ message: err?.message || 'Something went wrong.', retryAfter })
    if (retryAfter) {
      setCooldown(retryAfter)
      rateLimited.current = true
    }
  }, [])

  // Tick the cooldown down to zero, one second at a time.
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((s) => Math.max(0, s - 1)), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  // The setup form is tall, so an error above it can land off-screen.
  useEffect(() => {
    if (error && phase === 'setup') {
      errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [error, phase])

  // Show which engine is answering (free Gemini, Claude, or canned demo data).
  useEffect(() => {
    fetchStatus()
      .then((status) => setProviderName(status.provider))
      .catch(() => setProviderName(''))
  }, [])

  // ---- Text-to-speech ------------------------------------------------------
  const speak = useCallback((text) => {
    if (!('speechSynthesis' in window) || !text) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.onstart = () => setSpeaking(true)
    utter.onend = () => setSpeaking(false)
    window.speechSynthesis.speak(utter)
  }, [])

  // Read each new question aloud once.
  const lastSpokenRef = useRef('')
  useEffect(() => {
    if (phase === 'interview' && question?.question && lastSpokenRef.current !== question.question) {
      lastSpokenRef.current = question.question
      speak(question.question)
    }
  }, [phase, question, speak])

  // Never leave a voice talking after we navigate away.
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  useEffect(() => {
    if (phase !== 'interview') window.speechSynthesis?.cancel()
  }, [phase])

  // ---- Flow ----------------------------------------------------------------
  async function start(payload) {
    setAnalyzing(true)
    setError(null)
    try {
      const data = await analyzeApplication(payload)
      const first = data.plan?.[0] || {}
      prefetchedQuestion.current = null
      prefetchedReport.current = null
      setBrief(data)
      setName(payload.name)
      setLevel(payload.level)
      setTotal(data.questionCount || payload.questionCount)
      setTranscript([])
      setEvaluation(null)
      setReport(null)
      setQuestion({
        question: data.openingQuestion,
        area: first.area || 'Background',
        type: first.type || 'behavioral',
        difficulty: first.difficulty || 'easy',
        isFollowUp: false,
      })
      lastSpokenRef.current = ''
      setPhase('interview')
    } catch (err) {
      showError(err)
    } finally {
      setAnalyzing(false)
    }
  }

  async function submitAnswer(answer) {
    setSubmitting(true)
    setError(null)
    window.speechSynthesis?.cancel()
    try {
      const result = await evaluateAnswer({
        brief,
        question: question.question,
        area: question.area,
        answer,
        level,
        name,
      })
      if (soundOn) playScoreSound(result.overall)
      rateLimited.current = false // quota is flowing again

      const turn = {
        question: question.question,
        area: question.area,
        type: question.type,
        answer,
        scores: result.scores,
        overall: result.overall,
        feedback: result,
      }
      const nextTranscript = [...transcript, turn]
      setEvaluation(result)
      setTranscript(nextTranscript)

      // Fire the next request now — by the time the feedback has been read it's
      // usually already resolved, so the next click is instant. Skipped while
      // throttled: a speculative request would just eat the quota.
      if (rateLimited.current) {
        // no prefetch this round
      } else if (nextTranscript.length < total) {
        prefetchedQuestion.current = fetchNextQuestion({
          brief,
          transcript: nextTranscript,
          totalQuestions: total,
          name,
          level,
        }).catch(() => null)
      } else {
        prefetchedReport.current = fetchReport({
          brief,
          transcript: nextTranscript,
          name,
          level,
        }).catch(() => null)
      }
    } catch (err) {
      showError(err)
    } finally {
      setSubmitting(false)
    }
  }

  async function nextQuestion() {
    setLoadingQuestion(true)
    setError(null)
    setEvaluation(null)
    window.speechSynthesis?.cancel()
    try {
      // Use the prefetched question when it worked out; otherwise ask now.
      const pending = prefetchedQuestion.current
      prefetchedQuestion.current = null
      const data =
        (pending && (await pending)) ||
        (await fetchNextQuestion({
          brief,
          transcript,
          totalQuestions: total,
          name,
          level,
        }))
      setQuestion(data)
    } catch (err) {
      showError(err)
      // Put the scorecard back so the button can be retried.
      setEvaluation(transcript[transcript.length - 1]?.feedback ?? null)
    } finally {
      setLoadingQuestion(false)
    }
  }

  async function finish() {
    setBuilding(true)
    setError(null)
    window.speechSynthesis?.cancel()
    try {
      const pending = prefetchedReport.current
      prefetchedReport.current = null
      const data =
        (pending && (await pending)) ||
        (await fetchReport({ brief, transcript, name, level }))
      setReport(data)
      setPhase('report')
    } catch (err) {
      showError(err)
    } finally {
      setBuilding(false)
    }
  }

  function reset() {
    window.speechSynthesis?.cancel()
    prefetchedQuestion.current = null
    prefetchedReport.current = null
    setPhase('setup')
    setBrief(null)
    setQuestion(null)
    setTranscript([])
    setEvaluation(null)
    setReport(null)
    setError(null)
    lastSpokenRef.current = ''
  }

  // While a scorecard is showing, the current question is already in the
  // transcript; while waiting for an answer, it isn't yet.
  const questionNumber = evaluation
    ? Math.max(1, transcript.length)
    : Math.min(total, transcript.length + 1)

  return (
    <div className="space-y-6">
      {/* ---- App header ---- */}
      <header className="flex flex-wrap items-center gap-4">
        <button
          onClick={phase === 'setup' ? undefined : reset}
          className="flex items-center gap-3 text-left"
          title={phase === 'setup' ? '' : 'Start over'}
        >
          <span
            className="grid h-10 w-10 place-items-center rounded-2xl text-lg"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #a855f7 50%, #d946ef)',
              boxShadow: '0 10px 26px -8px rgba(168,85,247,0.8)',
            }}
          >
            🎯
          </span>
          <span>
            <span className="block text-base font-extrabold leading-tight text-brand">
              AI Interview Coach
            </span>
            <span className="block text-[11px] text-white/35">
              résumé + job description → real interview
            </span>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-3">
          <ProviderBadge provider={providerName} />
          <button
            onClick={() => setSoundOn((s) => !s)}
            title={soundOn ? 'Mute score sounds' : 'Unmute score sounds'}
            className="text-base text-white/35 transition hover:text-white/70"
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
        </div>

        <div className="w-full border-t border-white/[0.07] pt-4">
          <StepRail phase={phase} />
        </div>
      </header>

      {/* During the interview the error is rendered next to the button that
          failed instead (see CoachInterview) — up here it would be off-screen. */}
      {error && phase !== 'interview' && (
        <div
          ref={errorRef}
          className="animate-pop-in rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100"
        >
          {error.message}
          {cooldown > 0 && (
            <span className="ml-1 font-semibold">Retrying is worth it in {cooldown}s.</span>
          )}
        </div>
      )}

      {phase === 'setup' && (
        <CoachSetup
          onStart={start}
          loading={analyzing}
          providerName={providerName}
          cooldown={cooldown}
        />
      )}

      {phase === 'interview' && brief && (
        <CoachInterview
          brief={brief}
          name={name}
          level={level}
          question={question}
          questionNumber={questionNumber}
          total={total}
          transcript={transcript}
          evaluation={evaluation}
          submitting={submitting}
          loadingQuestion={loadingQuestion}
          building={building}
          speaking={speaking}
          error={error?.message}
          cooldown={cooldown}
          onSpeak={() => speak(question?.question)}
          onSubmit={submitAnswer}
          onNext={nextQuestion}
          onFinish={finish}
          onQuit={reset}
        />
      )}

      {phase === 'report' && report && brief && (
        <CandidateReport
          report={report}
          brief={brief}
          transcript={transcript}
          onRestart={reset}
        />
      )}
    </div>
  )
}
