// The five dimensions every answer is scored on. Keys must match the server
// (server/coach.js → DIMENSIONS); labels and hints are UI-only.
export const DIMENSIONS = [
  {
    key: 'relevance',
    label: 'Relevance',
    icon: '🎯',
    hint: 'Did you actually answer the question that was asked?',
  },
  {
    key: 'clarity',
    label: 'Clarity',
    icon: '💡',
    hint: 'Concrete and easy to follow, with no vague hand-waving.',
  },
  {
    key: 'technicalKnowledge',
    label: 'Technical knowledge',
    icon: '🧠',
    hint: 'Correctness and depth for this specific role.',
  },
  {
    key: 'communication',
    label: 'Communication',
    icon: '🗣️',
    hint: 'Word choice, concision and how engaging you sound.',
  },
  {
    key: 'confidence',
    label: 'Confidence & structure',
    icon: '🧱',
    hint: 'A structured story (STAR) told with conviction — no rambling.',
  },
]

// Shared colour scale so the ring, bars and report all agree.
export function scoreColor(score) {
  if (score >= 80) return '#34d399' // emerald
  if (score >= 60) return '#fbbf24' // amber
  if (score >= 40) return '#fb923c' // orange
  return '#fb7185' // rose
}

export function scoreLabel(score) {
  if (score >= 80) return 'Strong'
  if (score >= 60) return 'Solid'
  if (score >= 40) return 'Needs work'
  return 'Weak'
}
