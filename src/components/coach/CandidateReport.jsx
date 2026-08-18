import { useState } from 'react'
import Avatar from '../Avatar'
import DimensionScores, { ScoreRing } from './DimensionScores'
import { DIMENSIONS, scoreColor, scoreLabel } from '../../data/dimensions'

function Section({ title, icon, children }) {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-white/60">
        <span className="text-base">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  )
}

function AreaCard({ item, tone }) {
  const good = tone === 'good'
  return (
    <div
      className={`rounded-2xl border p-4 ${
        good ? 'border-emerald-400/25 bg-emerald-400/[0.07]' : 'border-rose-400/25 bg-rose-400/[0.07]'
      }`}
    >
      <div className={`text-sm font-bold ${good ? 'text-emerald-200' : 'text-rose-200'}`}>
        {good ? '✓' : '↗'} {item.area}
      </div>
      {item.evidence && <p className="mt-1 text-sm leading-relaxed text-white/70">{item.evidence}</p>}
    </div>
  )
}

// Plain-text version of the report, so it can be pasted into notes or a doc.
function reportToText(report, brief, transcript) {
  const lines = [
    `INTERVIEW REPORT — ${brief.role?.title || 'Role'}${
      brief.role?.company ? ` at ${brief.role.company}` : ''
    }`,
    `Overall score: ${report.overallScore}/100 — ${report.verdict || ''}`,
    report.readiness ? `Readiness: ${report.readiness}` : '',
    '',
    'SCORES BY DIMENSION',
    ...DIMENSIONS.map((d) => `  ${d.label}: ${report.dimensionAverages?.[d.key] ?? '-'}/100`),
    '',
    'STRONG AREAS',
    ...(report.strongAreas || []).map((a) => `  + ${a.area} — ${a.evidence}`),
    '',
    'WEAK AREAS',
    ...(report.weakAreas || []).map((a) => `  - ${a.area} — ${a.evidence}`),
    '',
    'QUESTIONS YOU STRUGGLED WITH',
    ...(report.struggledQuestions || []).flatMap((q) => [
      `  Q: ${q.question}`,
      `     Why it fell short: ${q.whatWentWrong}`,
      `     Next time: ${q.fixIt}`,
    ]),
    '',
    'SUGGESTED IMPROVEMENTS',
    ...(report.improvements || []).map((i, n) => `  ${n + 1}. ${i}`),
    '',
    'TOPICS TO STUDY',
    ...(report.studyTopics || []).flatMap((t) => [
      `  • ${t.topic} — ${t.why}`,
      `     Practice: ${t.practice}`,
    ]),
    '',
    'BEFORE THE REAL INTERVIEW',
    ...(report.nextSteps || []).map((s) => `  □ ${s}`),
    '',
    'PER-QUESTION SCORES',
    ...transcript
      .filter((t) => t.overall != null)
      .map((t, i) => `  Q${i + 1} (${t.overall}/100) ${t.question}`),
    '',
    report.closingNote || '',
  ]
  return lines.filter((line) => line !== undefined).join('\n')
}

export default function CandidateReport({ report, brief, transcript, onRestart }) {
  const [copied, setCopied] = useState(false)
  const answered = transcript.filter((t) => t.overall != null)

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportToText(report, brief, transcript))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Headline */}
      <div className="glass-lift animate-fade-up flex flex-col items-center gap-6 p-8 text-center sm:flex-row sm:text-left">
        <Avatar state="idle" size={110} />
        <div className="flex-1">
          <h2 className="text-3xl font-extrabold">Candidate report</h2>
          <p className="mt-1 text-sm text-white/50">
            {brief.role?.title || 'Interview'}
            {brief.role?.company ? ` · ${brief.role.company}` : ''} ·{' '}
            {answered.length} question{answered.length === 1 ? '' : 's'} answered
          </p>
          <p
            className="mt-3 text-lg font-bold"
            style={{ color: scoreColor(report.overallScore) }}
          >
            {report.verdict || scoreLabel(report.overallScore)}
          </p>
          {report.readiness && (
            <p className="mt-1 text-sm leading-relaxed text-white/70">{report.readiness}</p>
          )}
        </div>
        <div className="flex flex-col items-center gap-1">
          <ScoreRing score={report.overallScore} size={148} />
          <span className="text-xs uppercase tracking-widest text-white/40">overall</span>
        </div>
      </div>

      {report.demo && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
          ⚠ <strong>Demo report</strong> — placeholder text, not AI analysis. Add a free{' '}
          <code>GEMINI_API_KEY</code> to <code>.env</code> and restart for a real debrief.
        </div>
      )}

      {/* Dimension averages */}
      <div className="glass space-y-4 p-6">
        <Section title="Scores by dimension" icon="📊">
          <DimensionScores scores={report.dimensionAverages || {}} compact />
        </Section>
      </div>

      {/* Strong / weak */}
      <div className="glass space-y-6 p-6">
        {report.strongAreas?.length > 0 && (
          <Section title="Strong areas" icon="💪">
            <div className="grid gap-3 sm:grid-cols-2">
              {report.strongAreas.map((item, i) => (
                <AreaCard key={i} item={item} tone="good" />
              ))}
            </div>
          </Section>
        )}
        {report.weakAreas?.length > 0 && (
          <Section title="Weak areas" icon="🩹">
            <div className="grid gap-3 sm:grid-cols-2">
              {report.weakAreas.map((item, i) => (
                <AreaCard key={i} item={item} tone="weak" />
              ))}
            </div>
          </Section>
        )}
      </div>

      {/* Struggled questions */}
      {report.struggledQuestions?.length > 0 && (
        <div className="glass p-6">
          <Section title="Questions you struggled with" icon="🧩">
            <div className="space-y-4">
              {report.struggledQuestions.map((item, i) => (
                <div key={i} className="panel p-4">
                  <p className="text-sm font-semibold text-white/90">“{item.question}”</p>
                  <p className="mt-2 text-sm text-rose-200/80">
                    <span className="font-semibold">What went wrong: </span>
                    {item.whatWentWrong}
                  </p>
                  <p className="mt-1.5 text-sm text-emerald-200/85">
                    <span className="font-semibold">Next time: </span>
                    {item.fixIt}
                  </p>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {/* Improvements + study plan */}
      <div className="glass space-y-6 p-6">
        {report.improvements?.length > 0 && (
          <Section title="Suggested improvements" icon="🛠️">
            <ol className="space-y-2">
              {report.improvements.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm text-white/80">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-violet-500/25 text-[11px] font-bold text-violet-200">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {report.studyTopics?.length > 0 && (
          <Section title="Topics to study next" icon="📚">
            <div className="grid gap-3 sm:grid-cols-2">
              {report.studyTopics.map((topic, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-violet-400/20 bg-violet-400/[0.07] p-4"
                >
                  <div className="text-sm font-bold text-violet-100">{topic.topic}</div>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{topic.why}</p>
                  {topic.practice && (
                    <p className="mt-2 text-xs leading-relaxed text-fuchsia-200/80">
                      <span className="font-semibold">Drill: </span>
                      {topic.practice}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>
        )}

        {report.nextSteps?.length > 0 && (
          <Section title="Before the real interview" icon="✅">
            <ul className="space-y-2">
              {report.nextSteps.map((step, i) => (
                <li key={i} className="flex gap-2 text-sm text-white/80">
                  <span className="text-white/35">□</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      {/* Per-question breakdown */}
      <div className="glass p-6">
        <Section title="Every answer, scored" icon="🗒️">
          <div className="space-y-3">
            {answered.map((turn, i) => (
              <details key={i} className="panel p-4">
                <summary className="flex cursor-pointer items-center gap-3 text-sm">
                  <span
                    className="grid h-8 w-10 shrink-0 place-items-center rounded-lg text-xs font-bold"
                    style={{
                      color: scoreColor(turn.overall),
                      background: `${scoreColor(turn.overall)}1a`,
                    }}
                  >
                    {turn.overall}
                  </span>
                  <span className="flex-1 font-medium text-white/85">{turn.question}</span>
                </summary>
                <div className="mt-4 space-y-4">
                  <DimensionScores scores={turn.scores} compact />
                  <div>
                    <h5 className="mb-1 text-xs font-bold uppercase tracking-wide text-white/45">
                      Your answer
                    </h5>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/65">
                      {turn.answer}
                    </p>
                  </div>
                  {turn.feedback?.summary && (
                    <p className="text-sm leading-relaxed text-white/70">{turn.feedback.summary}</p>
                  )}
                </div>
              </details>
            ))}
          </div>
        </Section>
      </div>

      {report.closingNote && (
        <p className="px-2 text-center text-sm italic leading-relaxed text-white/60">
          {report.closingNote}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button className="btn-ghost sm:w-auto" onClick={copyReport}>
          {copied ? '✓ Copied' : '⧉ Copy report as text'}
        </button>
        <button className="btn-primary flex-1" onClick={onRestart}>
          Run another interview →
        </button>
      </div>
    </div>
  )
}
