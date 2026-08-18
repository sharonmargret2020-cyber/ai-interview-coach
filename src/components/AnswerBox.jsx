import { useEffect, useState } from 'react'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'

// Textarea + voice dictation. Spoken words stream into the same text the user
// can also type/edit, so voice and keyboard mix freely.
//
// `blockedFor` is seconds left on an API rate limit — submitting during it would
// just fail again and spend more quota, so the button waits it out.
export default function AnswerBox({ onSubmit, submitting, initialText = '', blockedFor = 0 }) {
  const [text, setText] = useState(initialText)
  const { supported, listening, transcript, interim, error, start, stop, reset } =
    useSpeechRecognition()

  // Fold finalized speech into the editable answer, then clear the hook buffer.
  useEffect(() => {
    if (transcript) {
      setText((prev) => (prev ? prev.trim() + ' ' : '') + transcript)
      reset()
    }
  }, [transcript, reset])

  const toggleMic = () => (listening ? stop() : start())

  const handleSubmit = () => {
    if (listening) stop()
    const answer = (text + (interim ? ' ' + interim : '')).trim()
    if (answer) onSubmit(answer)
  }

  return (
    <div className="glass animate-fade-up p-5">
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Type your answer here — or tap the mic and speak it."
          className="w-full resize-none rounded-2xl border border-white/10 bg-black/20 p-4 text-[15px] leading-relaxed outline-none transition focus:border-violet-400/50"
        />
        {/* Live interim words while speaking */}
        {listening && interim && (
          <span className="pointer-events-none absolute bottom-4 left-4 right-4 truncate text-sm italic text-fuchsia-300/70">
            {interim}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {supported ? (
          <button
            onClick={toggleMic}
            className={`btn ${
              listening
                ? 'bg-fuchsia-500/90 text-white shadow-[0_0_0_4px_rgba(217,70,239,0.28)]'
                : 'btn-ghost'
            }`}
          >
            <span className={listening ? 'animate-pulse' : ''}>🎙️</span>
            {listening ? 'Listening… tap to stop' : 'Speak answer'}
          </button>
        ) : (
          <span className="text-xs text-white/40">
            Voice input isn’t supported in this browser — try Chrome or Edge.
          </span>
        )}

        <span className="ml-auto text-xs text-white/40">
          {text.trim().split(/\s+/).filter(Boolean).length} words
        </span>

        <button
          className="btn-primary"
          disabled={submitting || !text.trim() || blockedFor > 0}
          onClick={handleSubmit}
        >
          {submitting
            ? 'Evaluating…'
            : blockedFor > 0
              ? `Ready in ${blockedFor}s`
              : 'Submit answer'}
        </button>
      </div>

      {error && error !== 'no-speech' && (
        <p className="mt-3 text-xs text-rose-300/80">
          Mic error: {error === 'not-allowed' ? 'microphone permission denied.' : error}
        </p>
      )}
    </div>
  )
}
