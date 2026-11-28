import { useMemo, useState } from 'react'
import { BINGO_POOL } from '../../data/content.ts'

// tiny seeded rng so the same day always gives the same card for everybody
function mulberry(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const LINES: number[][] = [
  ...Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => r * 5 + c)),
  ...Array.from({ length: 5 }, (_, c) => Array.from({ length: 5 }, (_, r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
]

export default function Bingo({ day }: { day: number }) {
  const key = `vibe-advent-2026:bingo:${day}`
  const card = useMemo(() => {
    const rnd = mulberry(day * 7919)
    const pool = [...BINGO_POOL].sort(() => rnd() - 0.5).slice(0, 24)
    pool.splice(12, 0, 'FREE')
    return pool
  }, [day])
  const [marked, setMarked] = useState<number[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(raw) ? raw : [12]
    } catch {
      return [12]
    }
  })
  const set = new Set([12, ...marked])
  const lines = LINES.filter((l) => l.every((i) => set.has(i)))
  const full = set.size === 25

  const toggle = (i: number) => {
    if (i === 12) return
    const next = set.has(i) ? marked.filter((m) => m !== i) : [...marked, i]
    setMarked(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* not saved */ }
  }
  return (
    <div className="act">
      <p>Mark each square when it happens to you during the day. Get five in a row.</p>
      <div className="bingo" role="grid" aria-label="Bingo card">
        {card.map((t, i) => {
          const inLine = lines.some((l) => l.includes(i))
          return (
            <button key={i} type="button" role="gridcell" aria-pressed={set.has(i)} className={`bcell${set.has(i) ? ' on' : ''}${inLine ? ' line' : ''}${i === 12 ? ' free' : ''}`} onClick={() => toggle(i)}>
              {t}
            </button>
          )
        })}
      </div>
      <p className="note" role="status">
        {full ? 'Full card! Legendary December.' : lines.length ? `Bingo! ${lines.length} line${lines.length > 1 ? 's' : ''} complete.` : `${set.size - 1} of 24 squares marked.`}
      </p>
    </div>
  )
}
