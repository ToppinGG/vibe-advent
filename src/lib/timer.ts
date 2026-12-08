import { useEffect, useRef, useState } from 'react'

// stopwatch for the games. counts while `running` is true, `reset()` goes back to zero.
// `addPenalty` lets a game add seconds (e.g. when someone asks for a hint)
export function useStopwatch(running: boolean) {
  const [ms, setMs] = useState(0)
  const base = useRef(0) // ms banked from earlier runs
  const since = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    since.current = Date.now()
    const id = setInterval(() => setMs(base.current + Date.now() - (since.current ?? Date.now())), 250)
    return () => {
      clearInterval(id)
      if (since.current !== null) base.current += Date.now() - since.current
      since.current = null
      setMs(base.current)
    }
  }, [running])

  return {
    seconds: Math.floor(ms / 1000),
    ms,
    /** exact whole seconds right now, also valid in the same commit where `running` flipped to false */
    elapsed: () => Math.floor((base.current + (since.current !== null ? Date.now() - since.current : 0)) / 1000),
    reset: () => { base.current = 0; since.current = running ? Date.now() : null; setMs(0) },
    addPenalty: (s: number) => { base.current += s * 1000; setMs((m) => m + s * 1000) },
  }
}

export const fmtTime = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// best time per game, kept in this browser only
const key = (game: string) => `vibe-advent-2026:best:${game}`
export function getBest(game: string): number | null {
  try {
    const v = Number(localStorage.getItem(key(game)))
    return Number.isFinite(v) && v > 0 ? v : null
  } catch {
    return null
  }
}
/** saves the time if it beats the old one. returns true when it is a new record */
export function saveBest(game: string, seconds: number): boolean {
  const old = getBest(game)
  if (old !== null && old <= seconds) return false
  try { localStorage.setItem(key(game), String(seconds)) } catch { /* not saved */ }
  return old !== null
}
