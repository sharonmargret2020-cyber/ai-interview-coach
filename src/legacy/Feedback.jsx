// Animated score ring + structured critique returned by the model.
function ScoreRing({ score }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? '#34d399' : score >= 60 ? '#fbbf24' : '#fb7185'

  return (
    <div className="relative grid place-items-center" style={{ width: 132, height: 132 }}>
      <svg width="132" height="132" className="-rotate-90">
        <circle cx="66" cy="66" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
        <circle
          cx="66"
          cy="66"
          r={radius}
          stroke={color}
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-extrabold" style={{ color }}>
          {score}
        </div>
        <div className="text-[10px] uppercase tracking-widest text-white/40">/ 100</div>
      </div>
    </div>
  )
}

function List({ title, items, tone }) {
  const accent = tone === 'good' ? 'text-emerald-300' : 'text-amber-300'
  const icon = tone === 'good' ? '✓' : '↗'
  return (
    <div>
      <h4 className={`mb-2 text-sm font-bold uppercase tracking-wide ${accent}`}>{title}</h4>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-white/80">
            <span className={accent}>{icon}</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Feedback({ feedback, onNext, onReanswer, isLast }) {
  return (
    <div className="glass animate-pop-in space-y-6 p-6">
      {feedback.demo && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-xs leading-relaxed text-amber-200">
          ⚠ <strong>Demo score</strong> — based on answer length only, not on what you
          actually said. Add API credit and set <code>DEMO_MODE=false</code> for true,
          content-aware AI scoring.
        </div>
      )}

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <ScoreRing score={feedback.score} />
        <div className="flex-1">
          <h3 className="text-lg font-bold">Coach feedback</h3>
          <p className="mt-1 text-sm leading-relaxed text-white/70">{feedback.summary}</p>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {feedback.strengths?.length > 0 && (
          <List title="What worked" items={feedback.strengths} tone="good" />
        )}
        {feedback.improvements?.length > 0 && (
          <List title="To improve" items={feedback.improvements} tone="improve" />
        )}
      </div>

      {feedback.sampleAnswer && (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
          <h4 className="mb-2 text-sm font-bold uppercase tracking-wide text-violet-300">
            Model answer
          </h4>
          <p className="text-sm leading-relaxed text-white/75">{feedback.sampleAnswer}</p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        {onReanswer && (
          <button className="btn-ghost sm:w-auto" onClick={onReanswer}>
            ↺ Re-answer
          </button>
        )}
        <button className="btn-primary flex-1" onClick={onNext}>
          {isLast ? 'Finish & see results →' : 'Next question →'}
        </button>
      </div>
    </div>
  )
}
