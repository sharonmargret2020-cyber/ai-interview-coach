// Persistent per-session performance bar: average + a mini bar per answered question.
export default function ScoreTracker({ scores, total }) {
  if (scores.length === 0) return null

  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  const avgColor = avg >= 80 ? 'text-emerald-300' : avg >= 60 ? 'text-amber-300' : 'text-pink-300'

  const barColor = (s) =>
    s >= 80 ? 'bg-emerald-400' : s >= 60 ? 'bg-amber-400' : 'bg-pink-400'

  return (
    <div className="glass flex items-center gap-5 px-5 py-4">
      <div className="text-center">
        <div className={`text-2xl font-extrabold ${avgColor}`}>{avg}</div>
        <div className="text-[10px] uppercase tracking-widest text-white/40">avg</div>
      </div>

      <div className="h-10 w-px bg-white/10" />

      <div className="flex flex-1 items-end gap-1.5" style={{ height: 40 }}>
        {Array.from({ length: total }).map((_, i) => {
          const s = scores[i]
          return (
            <div
              key={i}
              className="group relative flex-1 rounded-t bg-white/5"
              style={{ height: '100%' }}
              title={s != null ? `Q${i + 1}: ${s}` : `Q${i + 1}: —`}
            >
              {s != null && (
                <div
                  className={`absolute bottom-0 w-full rounded-t ${barColor(s)} transition-all duration-700`}
                  style={{ height: `${Math.max(8, s)}%` }}
                />
              )}
            </div>
          )
        })}
      </div>

      <div className="text-right text-xs text-white/50">
        {scores.length}/{total}
        <br />
        answered
      </div>
    </div>
  )
}
