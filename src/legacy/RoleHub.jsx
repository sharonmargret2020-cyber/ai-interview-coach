import { CATEGORIES } from '../data/categories'

// The pop-up "prep hub" shown after a role is picked. Holds name + level and
// the feature buttons (interview, notes, tutor, test, notebook).
export default function RoleHub({
  role,
  name,
  setName,
  level,
  setLevel,
  onStartInterview,
  onNotes,
  onTutor,
  onMcq,
  onNotebook,
  onClose,
}) {
  const meta = CATEGORIES.find((c) => c.name === role)
  const canInterview = name.trim().length > 0

  const features = [
    { key: 'notes', icon: '📖', label: 'Study notes', sub: 'Key topics & questions', onClick: onNotes },
    { key: 'tutor', icon: '💬', label: 'AI tutor', sub: 'Ask anything (free)', onClick: onTutor },
    { key: 'mcq', icon: '📝', label: 'Mock test', sub: 'Quick MCQ quiz', onClick: onMcq },
    { key: 'notebook', icon: '📓', label: 'Notebook', sub: 'Download as PDF', onClick: onNotebook },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dim + blur backdrop; click to close */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="glass animate-pop-in relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto p-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{meta?.emoji || '🎯'}</span>
            <div>
              <h2 className="text-2xl font-extrabold leading-tight">{role}</h2>
              <p className="text-xs text-white/50">Your prep hub — choose what to do</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="-mt-1 text-2xl leading-none text-white/40 transition hover:text-white/80"
          >
            ×
          </button>
        </div>

        {/* Name + experience level (used by the interview) */}
        <div className="mt-5 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (used in the interview)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm outline-none transition focus:border-violet-400/60"
          />
          <div className="grid grid-cols-2 gap-2">
            {[
              { k: 'fresher', l: 'Fresher' },
              { k: 'experienced', l: 'Experienced' },
            ].map((o) => (
              <button
                key={o.k}
                onClick={() => setLevel(o.k)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  level === o.k
                    ? 'border-violet-400/70 bg-violet-400/15'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>

        {/* Primary CTA */}
        <button
          className="btn-primary mt-5 w-full text-base"
          disabled={!canInterview}
          onClick={onStartInterview}
        >
          🎤 {canInterview ? 'Start mock interview →' : 'Enter your name to start the interview'}
        </button>

        {/* Feature grid */}
        <div className="mt-3 grid grid-cols-2 gap-3">
          {features.map((f) => (
            <button
              key={f.key}
              onClick={f.onClick}
              className="flex flex-col items-start gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/[0.08] hover:ring-2 hover:ring-violet-400/40"
            >
              <span className="text-2xl">{f.icon}</span>
              <span className="text-sm font-bold">{f.label}</span>
              <span className="text-xs text-white/45">{f.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
