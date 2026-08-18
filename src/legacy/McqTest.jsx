import { useState } from 'react'
import { getMcqs } from '../data/mcqBank'
import { CATEGORIES } from '../data/categories'
import { playScoreSound } from '../sound'

// Multiple-choice mock test per role. Works fully offline (question bank).
export default function McqTest({ role, soundOn = true, onBack }) {
  const questions = getMcqs(role)
  const meta = CATEGORIES.find((c) => c.name === role)
  const [selected, setSelected] = useState({}) // questionIndex -> chosen option index
  const [submitted, setSubmitted] = useState(false)

  const answeredAll = Object.keys(selected).length === questions.length
  const correct = questions.reduce((acc, q, i) => acc + (selected[i] === q.answer ? 1 : 0), 0)
  const scorePct = Math.round((correct / questions.length) * 100)

  function choose(qi, oi) {
    if (submitted) return
    setSelected((prev) => ({ ...prev, [qi]: oi }))
  }

  function submit() {
    if (!answeredAll) return
    setSubmitted(true)
    if (soundOn) playScoreSound(scorePct)
  }

  function retry() {
    setSelected({})
    setSubmitted(false)
  }

  return (
    <div className="animate-fade-up space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-xs text-white/40 hover:text-white/70">
          ← Back
        </button>
        <span className="text-xs uppercase tracking-widest text-white/40">Mock test</span>
      </div>

      <div className="glass flex items-center gap-3 p-5">
        <span className="text-3xl">{meta?.emoji || '📝'}</span>
        <div>
          <h2 className="text-xl font-extrabold leading-tight">{role} — quick test</h2>
          <p className="text-xs text-white/50">
            {questions.length} multiple-choice questions. Pick an answer for each, then submit.
          </p>
        </div>
      </div>

      {/* Score banner after submitting */}
      {submitted && (
        <div
          className={`glass p-5 text-center ${
            scorePct >= 80
              ? 'text-emerald-300'
              : scorePct >= 60
                ? 'text-amber-300'
                : 'text-pink-300'
          }`}
        >
          <div className="text-4xl font-extrabold">
            {correct} / {questions.length}
          </div>
          <div className="text-sm">
            {scorePct}% —{' '}
            {scorePct >= 80
              ? 'Excellent! You know this well.'
              : scorePct >= 60
                ? 'Good — review the ones you missed.'
                : 'Keep studying — check the explanations below.'}
          </div>
        </div>
      )}

      {/* Questions */}
      <div className="space-y-4">
        {questions.map((q, qi) => (
          <div key={qi} className="glass p-5">
            <div className="mb-3 flex gap-2 font-semibold">
              <span className="text-violet-300">{qi + 1}.</span>
              <span>{q.q}</span>
            </div>
            <div className="space-y-2">
              {q.options.map((opt, oi) => {
                const isChosen = selected[qi] === oi
                const isCorrect = q.answer === oi
                let cls = 'border-white/10 bg-white/5 hover:bg-white/10'
                if (submitted) {
                  if (isCorrect) cls = 'border-emerald-400/50 bg-emerald-400/15 text-emerald-100'
                  else if (isChosen) cls = 'border-pink-400/50 bg-pink-400/15 text-pink-100'
                  else cls = 'border-white/10 bg-white/5 opacity-70'
                } else if (isChosen) {
                  cls = 'border-violet-400/70 bg-violet-400/15'
                }
                return (
                  <button
                    key={oi}
                    onClick={() => choose(qi, oi)}
                    disabled={submitted}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition ${cls}`}
                  >
                    <span className="text-xs font-bold text-white/40">
                      {String.fromCharCode(65 + oi)}
                    </span>
                    <span>{opt}</span>
                    {submitted && isCorrect && <span className="ml-auto text-emerald-300">✓</span>}
                    {submitted && isChosen && !isCorrect && (
                      <span className="ml-auto text-pink-300">✗</span>
                    )}
                  </button>
                )
              })}
            </div>
            {submitted && (
              <p className="mt-3 rounded-lg bg-black/20 px-3 py-2 text-xs leading-relaxed text-white/70">
                💡 {q.explain}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      {!submitted ? (
        <button className="btn-primary w-full" disabled={!answeredAll} onClick={submit}>
          {answeredAll ? 'Submit test →' : `Answer all ${questions.length} to submit`}
        </button>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row">
          <button className="btn-ghost sm:flex-1" onClick={retry}>
            ↺ Retake test
          </button>
          <button className="btn-primary sm:flex-1" onClick={onBack}>
            ← Back to start
          </button>
        </div>
      )}
    </div>
  )
}
