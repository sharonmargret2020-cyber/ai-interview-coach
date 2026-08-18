// Tiny score sound effects synthesized with the Web Audio API — no audio files.
// A short, pleasant cue plays when feedback arrives, varying by score band.

let ctx
function audio() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  // Browsers start the context suspended until a user gesture; submitting an
  // answer is a gesture, so this resume succeeds.
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// Play one note: a frequency that fades in quickly and rings out smoothly.
function tone(ac, freq, startOffset, duration, peak = 0.18, type = 'sine') {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  osc.connect(gain)
  gain.connect(ac.destination)
  const t = ac.currentTime + startOffset
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.start(t)
  osc.stop(t + duration + 0.05)
}

// score >= 80 → triumphant rising arpeggio
// score >= 60 → pleasant two-note "nice"
// score <  60 → gentle descending "keep going" (not harsh)
export function playScoreSound(score) {
  const ac = audio()
  if (!ac) return
  if (score >= 80) {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ac, f, i * 0.1, 0.3, 0.18))
  } else if (score >= 60) {
    tone(ac, 523.25, 0, 0.22, 0.16)
    tone(ac, 783.99, 0.12, 0.3, 0.16)
  } else {
    tone(ac, 392.0, 0, 0.26, 0.14, 'triangle')
    tone(ac, 311.13, 0.15, 0.34, 0.14, 'triangle')
  }
}
