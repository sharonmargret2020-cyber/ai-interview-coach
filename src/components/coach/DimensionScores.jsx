import { DIMENSIONS, scoreColor, scoreLabel } from '../../data/dimensions'

// Big animated ring for the headline score.
export function ScoreRing({ score, size = 132 }) {
  const stroke = size / 13
  const radius = size / 2 - stroke
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = scoreColor(score)

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-extrabold" style={{ color, fontSize: size / 4 }}>
          {score}
        </div>
        <div className="text-[10px] uppercase tracking-widest text-white/40">/ 100</div>
      </div>
    </div>
  )
}

// One labelled bar per dimension.
export function DimensionBar({ dimension, score }) {
  const color = scoreColor(score)
  return (
    <div title={dimension.hint}>
      <div className="mb-1 flex items-baseline gap-2 text-xs">
        <span>{dimension.icon}</span>
        <span className="font-semibold text-white/75">{dimension.label}</span>
        <span className="ml-auto font-bold" style={{ color }}>
          {score}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full"
          style={{
            width: `${score}%`,
            background: color,
            transition: 'width 0.9s ease-out',
          }}
        />
      </div>
    </div>
  )
}

/**
 * The five-dimension scorecard. Pass `scores` keyed by dimension key, and
 * optionally an `overall` to show the ring alongside.
 */
export default function DimensionScores({ scores = {}, overall, compact = false }) {
  return (
    <div className={`flex flex-col gap-5 ${compact ? '' : 'sm:flex-row sm:items-center sm:gap-7'}`}>
      {overall != null && !compact && (
        <div className="flex flex-col items-center gap-1">
          <ScoreRing score={overall} />
          <span className="text-xs font-semibold" style={{ color: scoreColor(overall) }}>
            {scoreLabel(overall)}
          </span>
        </div>
      )}
      <div className="grid flex-1 gap-3 sm:grid-cols-2">
        {DIMENSIONS.map((dimension) => (
          <DimensionBar
            key={dimension.key}
            dimension={dimension}
            score={Math.max(0, Math.min(100, Number(scores[dimension.key]) || 0))}
          />
        ))}
      </div>
    </div>
  )
}
