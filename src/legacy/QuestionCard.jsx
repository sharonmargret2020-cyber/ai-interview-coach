import Avatar from './Avatar'

// Displays the current question with the avatar and a "replay aloud" control.
export default function QuestionCard({ question, index, total, avatarState, onSpeak, speaking }) {
  return (
    <div className="glass animate-fade-up flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:gap-6">
      <div className="flex shrink-0 justify-center sm:justify-start">
        <Avatar state={avatarState} size={104} />
      </div>

      <div className="flex-1">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-300/80">
          <span>
            Question {index + 1} of {total}
          </span>
          <button
            onClick={onSpeak}
            className="ml-auto rounded-lg border border-white/10 px-2 py-1 text-[11px] font-medium text-white/70 transition hover:bg-white/10"
            title="Hear the question aloud"
          >
            {speaking ? '🔊 Speaking…' : '🔈 Replay'}
          </button>
        </div>
        <p className="text-lg font-semibold leading-relaxed sm:text-xl">{question}</p>
      </div>
    </div>
  )
}
