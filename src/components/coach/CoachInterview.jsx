import { useState } from 'react'
import Avatar from '../Avatar'
import AnswerBox from '../AnswerBox'
import DimensionScores from './DimensionScores'
import { useStagedMessage } from './useStagedMessage'
import { scoreColor, scoreLabel } from '../../data/dimensions'

const SCORING_STAGES = [
  'Reading your answer…',
  'Checking it against the question that was asked…',
  'Scoring clarity, depth and structure…',
  'Writing your feedback…',
]

const NEXT_STAGES = [
  'Thinking about how that went…',
  'Choosing what to probe next…',
  'Writing the question…',
]

const REPORT_STAGES = [
  'Reading back through the whole interview…',
  'Working out your strongest and weakest areas…',
  'Picking the questions that cost you most…',
  'Writing your improvement plan…',
  'Almost there — putting the report together…',
]

const TYPE_TONES = {
  behavioral: 'chip-violet',
  technical: 'chip-fuchsia',
  situational: 'chip-violet',
  'resume-deep-dive': 'chip-fuchsia',
  'role-specific': 'chip-violet',
}

function List({ title, items, tone }) {
  if (!items?.length) return null
  const accent =
    tone === 'good' ? 'text-emerald-300' : tone === 'miss' ? 'text-rose-300' : 'text-amber-300'
  const icon = tone === 'good' ? '✓' : tone === 'miss' ? '✕' : '↗'
  return (
    <div>
      <h4 className={`mb-2 text-xs font-bold uppercase tracking-wide ${accent}`}>{title}</h4>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm leading-relaxed text-white/80">
            <span className={accent}>{icon}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Collapsible "what this interview is based on" card.
function RoleBrief({ brief }) {
  const [open, setOpen] = useState(false)
  const candidate = brief.candidate || {}
  const fit = Math.max(0, Math.min(100, Number(brief.fitScore) || 0))

  return (
    <div className="glass p-5">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 text-left">
        <span className="text-xl">🗂️</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">
            {brief.role?.title || 'Role brief'}
            {brief.role?.company ? ` · ${brief.role.company}` : ''}
          </div>
          <div className="text-xs text-white/45">
            {brief.role?.seniority || '—'} · résumé-to-job fit{' '}
            <strong style={{ color: scoreColor(fit) }}>{fit}/100</strong>
          </div>
        </div>
        <span className="shrink-0 text-xs text-violet-200/60">{open ? 'Hide ▲' : 'Details ▼'}</span>
      </button>

      {open && (
        <div className="animate-fade-up mt-4 space-y-4 border-t border-white/10 pt-4 text-sm">
          {brief.role?.focus && <p className="text-white/70">{brief.role.focus}</p>}
          {brief.fitSummary && <p className="text-white/60">{brief.fitSummary}</p>}
          {candidate.headline && (
            <p className="text-white/60">
              <span className="font-semibold text-white/85">Your profile: </span>
              {candidate.headline}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <List title="You match" items={candidate.matchedSkills} tone="good" />
            <List title="Gaps vs this job" items={candidate.missingSkills} tone="miss" />
          </div>
          {brief.mustHaveSkills?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-white/45">
                Must-have skills
              </h4>
              <div className="flex flex-wrap gap-2">
                {brief.mustHaveSkills.map((skill, i) => (
                  <span key={i} className="chip-violet">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Progress bar + one pill per question, coloured once it's been scored.
function Progress({ transcript, total, questionNumber }) {
  const answered = transcript.filter((t) => t.overall != null).length
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold uppercase tracking-widest text-violet-200/70">
          Question {questionNumber} of {total}
        </span>
        <span className="text-white/35">{answered} answered</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${(answered / total) * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: total }).map((_, i) => {
          const turn = transcript[i]
          const done = turn?.overall != null
          const current = i + 1 === questionNumber
          return (
            <span
              key={i}
              title={turn?.question || `Question ${i + 1}`}
              className="grid h-7 min-w-7 place-items-center rounded-lg border px-1.5 text-[11px] font-bold transition-colors"
              style={{
                borderColor: done
                  ? scoreColor(turn.overall)
                  : current
                    ? 'rgba(217,70,239,0.6)'
                    : 'rgba(255,255,255,0.1)',
                color: done
                  ? scoreColor(turn.overall)
                  : current
                    ? '#f0abfc'
                    : 'rgba(255,255,255,0.3)',
                background: done
                  ? `${scoreColor(turn.overall)}1a`
                  : current
                    ? 'rgba(217,70,239,0.12)'
                    : 'transparent',
              }}
            >
              {done ? turn.overall : i + 1}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default function CoachInterview({
  brief,
  name,
  level,
  question,
  questionNumber,
  total,
  transcript,
  evaluation,
  submitting,
  loadingQuestion,
  speaking,
  onSpeak,
  onSubmit,
  onNext,
  onFinish,
  onQuit,
  building,
  error,
  cooldown = 0,
}) {
  const isLast = questionNumber >= total
  const avatarState = submitting || loadingQuestion ? 'thinking' : speaking ? 'speaking' : 'idle'
  const scoringStage = useStagedMessage(submitting, SCORING_STAGES)
  const nextStage = useStagedMessage(loadingQuestion, NEXT_STAGES)
  const reportStage = useStagedMessage(building, REPORT_STAGES, 3200)

  // Shown right above whichever button just failed — an error at the top of the
  // page is invisible from down here.
  const notice = error && (
    <div className="animate-pop-in rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100">
      <div className="flex items-start gap-2">
        <span className="text-base leading-none">⚠</span>
        <div>
          <p>{error}</p>
          {cooldown > 0 && (
            <p className="mt-1 text-xs text-rose-200/80">
              Your answer is still here — the button unlocks in{' '}
              <strong className="font-semibold">{cooldown}s</strong>. Nothing is lost.
            </p>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      {/* Session line */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-white/40">
          {name ? `${name} · ` : ''}
          {level === 'experienced' ? 'Experienced' : 'Fresher'} ·{' '}
          {brief.role?.title || 'interview'} in progress
        </p>
        <button onClick={onQuit} className="text-xs text-white/35 transition hover:text-rose-200">
          ✕ End session
        </button>
      </div>

      <RoleBrief brief={brief} />

      <div className="glass p-5">
        <Progress transcript={transcript} total={total} questionNumber={questionNumber} />
      </div>

      {/* Current question */}
      <div className="glass-lift animate-fade-up flex flex-col gap-5 p-6 sm:flex-row sm:gap-6">
        <div className="halo flex shrink-0 justify-center sm:justify-start">
          <Avatar state={avatarState} size={100} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {question?.area && <span className="chip-violet">{question.area}</span>}
            {question?.type && (
              <span className={TYPE_TONES[question.type] || 'chip-violet'}>
                {question.type.replace(/-/g, ' ')}
              </span>
            )}
            {question?.difficulty && (
              <span className={question.difficulty === 'hard' ? 'chip-rose' : 'chip-amber'}>
                {question.difficulty}
              </span>
            )}
            {question?.isFollowUp && <span className="chip-fuchsia">follow-up</span>}
            <button
              onClick={onSpeak}
              className="ml-auto rounded-lg border border-violet-300/20 px-2 py-1 text-[11px] font-medium text-violet-100/70 transition hover:bg-violet-400/15 hover:text-white"
              title="Hear the question aloud"
            >
              {speaking ? '🔊 Speaking…' : '🔈 Replay'}
            </button>
          </div>

          {loadingQuestion ? (
            <div className="space-y-3">
              <div className="shimmer relative h-5 w-4/5 overflow-hidden rounded bg-white/[0.08]" />
              <div className="shimmer relative h-5 w-3/5 overflow-hidden rounded bg-white/[0.08]" />
              <p className="text-xs text-violet-100/70">{nextStage}</p>
            </div>
          ) : (
            <p className="text-lg font-semibold leading-relaxed sm:text-xl">{question?.question}</p>
          )}
        </div>
      </div>

      {/* Answer, or the scorecard once evaluated */}
      {evaluation ? (
        <div className="glass animate-pop-in space-y-6 p-6">
          {evaluation.demo && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs leading-relaxed text-amber-200">
              ⚠ <strong>Demo score</strong> — based on answer length only. Add a free{' '}
              <code>GEMINI_API_KEY</code> to <code>.env</code> for real, content-aware scoring.
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold">
              Scorecard —{' '}
              <span style={{ color: scoreColor(evaluation.overall) }}>
                {scoreLabel(evaluation.overall)}
              </span>
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-white/70">{evaluation.summary}</p>
          </div>

          <DimensionScores scores={evaluation.scores} overall={evaluation.overall} />

          <div className="grid gap-6 sm:grid-cols-2">
            <List title="What worked" items={evaluation.strengths} tone="good" />
            <List title="To improve" items={evaluation.improvements} tone="improve" />
          </div>

          {evaluation.missedPoints?.length > 0 && (
            <List title="You missed" items={evaluation.missedPoints} tone="miss" />
          )}

          {evaluation.modelAnswer && (
            <div className="panel p-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-fuchsia-300">
                Model answer
              </h4>
              <p className="text-sm leading-relaxed text-white/75">{evaluation.modelAnswer}</p>
            </div>
          )}

          {notice}

          {/* The report is the slowest single call — show that it's working. */}
          {building && (
            <div className="space-y-2">
              <div className="loading-bar" />
              <p className="text-center text-xs text-violet-100/75">{reportStage}</p>
            </div>
          )}

          <button
            className="btn-primary w-full"
            onClick={isLast ? onFinish : onNext}
            disabled={loadingQuestion || building || cooldown > 0}
          >
            {cooldown > 0
              ? `Ready in ${cooldown}s`
              : isLast
                ? building
                  ? 'Building your report…'
                  : 'Finish & see my report →'
                : loadingQuestion
                  ? 'Loading…'
                  : 'Next question →'}
          </button>
        </div>
      ) : (
        !loadingQuestion && (
          <div className="space-y-3">
            <AnswerBox
              key={questionNumber}
              onSubmit={onSubmit}
              submitting={submitting}
              blockedFor={cooldown}
            />
            {submitting && (
              <div className="glass space-y-2 p-4">
                <div className="loading-bar" />
                <p className="text-center text-xs text-violet-100/75">{scoringStage}</p>
              </div>
            )}
            {notice}
          </div>
        )
      )}
    </div>
  )
}
