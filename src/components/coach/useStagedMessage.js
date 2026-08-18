import { useEffect, useState } from 'react'

/**
 * Cycles through `stages` while `active` is true, stopping on the last one.
 *
 * Model calls take a few seconds; narrating what is happening makes the wait
 * read as work rather than as a hang. Resets whenever `active` goes false.
 */
export function useStagedMessage(active, stages, intervalMs = 2600) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!active) {
      setIndex(0)
      return
    }
    const timer = setInterval(
      () => setIndex((i) => Math.min(i + 1, stages.length - 1)),
      intervalMs
    )
    return () => clearInterval(timer)
  }, [active, stages.length, intervalMs])

  return stages[Math.min(index, stages.length - 1)]
}
