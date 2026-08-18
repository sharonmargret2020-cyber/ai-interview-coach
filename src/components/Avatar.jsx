// Pure-CSS animated interviewer avatar. No images, no libraries.
// `state` drives the expression:
//   'idle'      → gentle float + blinking
//   'speaking'  → animated mouth bars (talking)
//   'listening' → pulsing rings (mic is hot)
//   'thinking'  → bouncing dots
export default function Avatar({ state = 'idle', size = 132 }) {
  const speaking = state === 'speaking'
  const listening = state === 'listening'
  const thinking = state === 'thinking'

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* Pulsing rings while listening */}
      {listening && (
        <>
          <span className="absolute inset-0 rounded-full bg-fuchsia-500/30 animate-pulse-ring" />
          <span
            className="absolute inset-0 rounded-full bg-fuchsia-500/20 animate-pulse-ring"
            style={{ animationDelay: '0.5s' }}
          />
        </>
      )}

      {/* Face */}
      <div
        className="relative grid place-items-center rounded-full animate-float"
        style={{
          width: size,
          height: size,
          // Violet → purple → fuchsia, matching the app theme (no blue).
          background: 'linear-gradient(135deg, #7c3aed, #a855f7 52%, #d946ef)',
          boxShadow: '0 18px 50px -12px rgba(168,85,247,0.75), inset 0 -8px 24px rgba(0,0,0,0.28)',
        }}
      >
        {/* Eyes */}
        <div className="flex gap-5" style={{ marginTop: -size * 0.08 }}>
          {[0, 1].map((i) => (
            <span
              key={i}
              className="block rounded-full bg-white animate-blink"
              style={{
                width: size * 0.12,
                height: size * 0.12,
                transformOrigin: 'center',
                animationDelay: `${i * 0.1}s`,
              }}
            />
          ))}
        </div>

        {/* Mouth area */}
        <div
          className="absolute flex items-end justify-center gap-1"
          style={{ bottom: size * 0.22, height: size * 0.18 }}
        >
          {thinking ? (
            // Thinking dots
            [0, 1, 2].map((i) => (
              <span
                key={i}
                className="block rounded-full bg-white/90 animate-bounce"
                style={{ width: size * 0.07, height: size * 0.07, animationDelay: `${i * 0.15}s` }}
              />
            ))
          ) : speaking ? (
            // Talking bars
            [0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="block rounded-full bg-white animate-talk"
                style={{
                  width: size * 0.05,
                  height: size * 0.14,
                  transformOrigin: 'center',
                  animationDelay: `${i * 0.12}s`,
                }}
              />
            ))
          ) : (
            // Calm closed smile
            <span
              className="block rounded-full bg-white/90"
              style={{ width: size * 0.28, height: size * 0.045 }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
