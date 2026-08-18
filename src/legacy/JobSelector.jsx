import { useState } from 'react'
import { CATEGORIES } from '../data/categories'
import Avatar from './Avatar'

// Landing screen: a full-width two-column hero (fills the page) + a big role grid.
// Clicking a role opens the prep "hub" pop-up (handled by the parent).
export default function JobSelector({ onPickRole, onOpenCoach }) {
  const [custom, setCustom] = useState('')

  return (
    <div className="flex min-h-[82vh] items-center">
      <div className="grid w-full items-center gap-12 lg:grid-cols-2">
        {/* Left: brand / hero */}
        <div className="animate-fade-up text-center lg:text-left">
          <div className="flex justify-center lg:justify-start">
            <Avatar state="idle" size={132} />
          </div>
          <h1 className="mt-8 text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Mock Interview
            <br />
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-sky-300 bg-clip-text text-transparent">
              Bot
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-white/65 lg:mx-0">
            Pick a role to open your personal prep hub — a realistic AI mock interview, study
            notes, an ask-anything tutor, a quick test, and a downloadable notebook.
          </p>
          <ul className="mx-auto mt-8 max-w-md space-y-3 text-left text-base text-white/60">
            <li className="flex items-center gap-3"><span className="text-xl">🎤</span> Realistic AI interview with instant scoring</li>
            <li className="flex items-center gap-3"><span className="text-xl">💬</span> Free AI tutor — ask anything, even coding</li>
            <li className="flex items-center gap-3"><span className="text-xl">📓</span> Download your prep as a notebook PDF</li>
          </ul>

          {/* Headline feature: interview built from your own résumé + a real job ad */}
          <button
            onClick={onOpenCoach}
            className="animate-pop-in mx-auto mt-8 flex w-full max-w-md items-center gap-4 rounded-2xl border border-violet-400/30 bg-gradient-to-r from-violet-500/20 via-fuchsia-500/15 to-sky-500/15 p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:ring-2 hover:ring-violet-400/60 lg:mx-0"
          >
            <span className="text-3xl">🎯</span>
            <span className="flex-1">
              <span className="block text-base font-bold">AI Interview Coach</span>
              <span className="block text-xs leading-snug text-white/55">
                Upload your résumé + a job description — get questions for that exact role, an
                interview that adapts to your answers, and a scored candidate report.
              </span>
            </span>
            <span className="text-xl text-violet-200">→</span>
          </button>
        </div>

        {/* Right: role picker */}
        <div className="glass animate-fade-up p-7 sm:p-8">
          <h2 className="text-2xl font-bold">Choose your role</h2>
          <p className="mb-6 mt-1 text-sm text-white/45">Click a role to open its prep hub.</p>

          <div className="grid grid-cols-2 gap-4">
            {CATEGORIES.map((cat, i) => (
              <button
                key={cat.name}
                onClick={() => onPickRole(cat.name)}
                style={{ animationDelay: `${i * 40}ms` }}
                className="animate-pop-in flex flex-col items-start gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:bg-white/[0.09] hover:ring-2 hover:ring-violet-400/50"
              >
                <span className="text-3xl">{cat.emoji}</span>
                <span className="text-base font-semibold leading-tight">{cat.name}</span>
                <span className="text-xs leading-snug text-white/45">{cat.blurb}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-2">
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && custom.trim()) onPickRole(custom.trim())
              }}
              placeholder="…or type a custom role"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none transition focus:border-violet-400/60"
            />
            <button
              className="btn-primary shrink-0"
              disabled={!custom.trim()}
              onClick={() => onPickRole(custom.trim())}
            >
              Go
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
