import { getNotes } from '../data/roleNotes'
import { CATEGORIES } from '../data/categories'

// Study-notes screen: curated prep notes for a role (overview, topics, common
// questions, tips). Works fully offline / in Demo Mode.
export default function RoleNotes({ role, onBack }) {
  const notes = getNotes(role)
  const meta = CATEGORIES.find((c) => c.name === role)

  return (
    <div className="animate-fade-up space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-xs text-white/40 hover:text-white/70">
          ← Back
        </button>
        <span className="text-xs uppercase tracking-widest text-white/40">Study notes</span>
      </div>

      <div className="glass flex items-center gap-4 p-6">
        <span className="text-4xl">{meta?.emoji || '📖'}</span>
        <div>
          <h2 className="text-2xl font-extrabold leading-tight">{role}</h2>
          <p className="mt-1 text-sm leading-relaxed text-white/65">{notes.overview}</p>
        </div>
      </div>

      {/* Topics to know */}
      <div className="glass p-6">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-violet-300">
          Key topics to know
        </h3>
        <div className="space-y-5">
          {notes.topics.map((topic) => (
            <div key={topic.title}>
              <h4 className="mb-2 font-semibold">{topic.title}</h4>
              <ul className="space-y-1.5">
                {topic.points.map((p, i) => (
                  <li key={i} className="flex gap-2 text-sm text-white/75">
                    <span className="text-violet-300/80">•</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Common questions */}
      <div className="glass p-6">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-sky-300">
          Common interview questions
        </h3>
        <ul className="space-y-2">
          {notes.questions.map((q, i) => (
            <li key={i} className="flex gap-3 text-sm text-white/80">
              <span className="font-bold text-sky-300/70">{i + 1}.</span>
              <span>{q}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Tips */}
      <div className="glass p-6">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-emerald-300">
          Quick tips
        </h3>
        <ul className="space-y-2">
          {notes.tips.map((t, i) => (
            <li key={i} className="flex gap-2 text-sm text-white/80">
              <span className="text-emerald-300">✓</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>

      <button className="btn-ghost w-full" onClick={onBack}>
        ← Back to start
      </button>
    </div>
  )
}
