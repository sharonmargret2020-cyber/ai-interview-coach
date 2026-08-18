import { useEffect, useRef, useState } from 'react'
import { fetchTutorReply } from '../api'
import { CATEGORIES } from '../data/categories'

// "Ask anything" AI tutor chat, powered by Google Gemini's free tier.
// Ask unlimited prep/coding questions about the chosen role.
export default function Tutor({ role, level, messages, setMessages, onBack }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const scrollRef = useRef(null)
  const meta = CATEGORIES.find((c) => c.name === role)

  // Auto-scroll to the newest message.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  const starters = [
    `What topics should I study most for a ${role} interview?`,
    `Ask me a practice ${role} question and wait for my answer.`,
    `Explain a common ${role} concept I should know, with an example.`,
  ]

  async function send(text) {
    const trimmed = (text ?? input).trim()
    if (!trimmed || loading) return
    setError(null)
    const nextHistory = [...messages, { role: 'user', text: trimmed }]
    setMessages(nextHistory)
    setInput('')
    setLoading(true)
    try {
      const { reply } = await fetchTutorReply({ role, level, history: nextHistory })
      setMessages((prev) => [...prev, { role: 'model', text: reply }])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-up space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-xs text-white/40 hover:text-white/70">
          ← Back
        </button>
        <span className="text-xs uppercase tracking-widest text-white/40">AI tutor</span>
      </div>

      <div className="glass flex items-center gap-3 p-5">
        <span className="text-3xl">{meta?.emoji || '💬'}</span>
        <div>
          <h2 className="text-xl font-extrabold leading-tight">{role} tutor</h2>
          <p className="text-xs text-white/50">
            Ask anything — concepts, coding, practice questions. Powered by Gemini (free).
          </p>
        </div>
      </div>

      {/* Chat window */}
      <div ref={scrollRef} className="glass max-h-[55vh] min-h-[280px] space-y-3 overflow-y-auto p-5">
        {messages.length === 0 && !loading && (
          <div className="space-y-3">
            <p className="text-sm text-white/60">
              👋 Hi! I'm your {role} prep tutor. Try one of these to start:
            </p>
            <div className="flex flex-col gap-2">
              {starters.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-left text-sm text-white/80 transition hover:bg-white/10"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-violet-500/30 text-white'
                  : 'border border-white/10 bg-black/20 text-white/85'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-2.5 text-sm text-white/50">
              <span className="animate-pulse">Tutor is thinking…</span>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-4 py-3 text-sm text-pink-200">
          {error}
        </div>
      )}

      {/* Input */}
      <div className="glass flex items-end gap-2 p-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          rows={2}
          placeholder="Ask the tutor anything about this role… (Enter to send, Shift+Enter for new line)"
          className="flex-1 resize-none rounded-xl border border-white/10 bg-black/20 p-3 text-sm leading-relaxed outline-none transition focus:border-violet-400/50"
        />
        <button className="btn-primary" disabled={loading || !input.trim()} onClick={() => send()}>
          Send
        </button>
      </div>
    </div>
  )
}
