import { useEffect, useMemo, useRef, useState } from 'react'
import { WORDSEARCH } from '../../data/content.ts'
import { fmtTime, getBest, saveBest, useStopwatch } from '../../lib/timer.ts'
import ScoreBox from '../ScoreBox.tsx'
import TimerBadge from '../TimerBadge.tsx'

const N = 12
const COLORS = ['#b3262d', '#b08a2e', '#2f7a55', '#2f5fa8', '#a55c9b', '#c96a2b', '#1b8a94', '#7d8a26', '#8c3b4f', '#4f6bb5', '#6b5a2f', '#3a8f9e']
const DIRS: [number, number][] = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]

// seeded rng so every person gets the very same grid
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

// builds the letter grid: longest words first, random spots and directions, then random filler.
// if a seed cannot fit every word it tries the next seed
function buildGrid(): string[] {
  const words = [...WORDSEARCH].map((w) => w.word).sort((a, b) => b.length - a.length)
  for (let seed = 2026; ; seed++) {
    const rnd = mulberry(seed)
    const g: string[] = Array(N * N).fill('')
    let ok = true
    for (const w of words) {
      let placed = false
      for (let t = 0; t < 400 && !placed; t++) {
        const [dr, dc] = DIRS[Math.floor(rnd() * DIRS.length)]
        const r = Math.floor(rnd() * N)
        const c = Math.floor(rnd() * N)
        const er = r + dr * (w.length - 1)
        const ec = c + dc * (w.length - 1)
        if (er < 0 || er >= N || ec < 0 || ec >= N) continue
        let fits = true
        for (let i = 0; i < w.length; i++) {
          const cur = g[(r + dr * i) * N + c + dc * i]
          if (cur !== '' && cur !== w[i]) { fits = false; break }
        }
        if (!fits) continue
        for (let i = 0; i < w.length; i++) g[(r + dr * i) * N + c + dc * i] = w[i]
        placed = true
      }
      if (!placed) { ok = false; break }
    }
    if (!ok) continue
    const abc = 'ABCDEFGHIJKLMNOPRSTUVWY'
    return g.map((ch) => ch || abc[Math.floor(rnd() * abc.length)])
  }
}

// straight line of cell indexes from a to b, or null when they are not on a row, column or diagonal
function line(a: number, b: number): number[] | null {
  const r0 = Math.floor(a / N)
  const c0 = a % N
  const dr = Math.floor(b / N) - r0
  const dc = (b % N) - c0
  if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null
  const len = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr)
  const sc = Math.sign(dc)
  return Array.from({ length: len + 1 }, (_, i) => (r0 + sr * i) * N + c0 + sc * i)
}

export default function WordSearch() {
  const grid = useMemo(buildGrid, [])
  const [found, setFound] = useState<Record<string, number[]>>({})
  const [anchor, setAnchor] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [drag, setDrag] = useState(false)
  const [hint, setHint] = useState<number | null>(null)
  const [best, setBest] = useState<number | null>(() => getBest('wordsearch'))
  const [record, setRecord] = useState(false)
  const [final, setFinal] = useState<number | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const done = Object.keys(found).length === WORDSEARCH.length
  const clock = useStopwatch(!done)

  useEffect(() => {
    if (!done) return
    const t = clock.elapsed()
    setFinal(t)
    setRecord(saveBest('wordsearch', t))
    setBest(getBest('wordsearch'))
  }, [done])

  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-i]')
    return el ? Number((el as HTMLElement).dataset.i) : null
  }
  const submit = (a: number, b: number) => {
    const path = line(a, b)
    if (!path || path.length < 2) return
    const text = path.map((i) => grid[i]).join('')
    const rev = [...text].reverse().join('')
    const hit = WORDSEARCH.find((w) => !found[w.word] && (w.word === text || w.word === rev))
    if (hit) setFound((f) => ({ ...f, [hit.word]: path }))
  }
  const clear = () => { setAnchor(null); setHover(null); setDrag(false) }

  const down = (e: React.PointerEvent) => {
    if (done) return
    const i = cellAt(e.clientX, e.clientY)
    if (i === null) return
    if (anchor !== null && !drag) {
      // second tap of a tap-tap selection
      submit(anchor, i)
      return clear()
    }
    gridRef.current?.setPointerCapture(e.pointerId)
    setAnchor(i); setHover(i); setDrag(true)
  }
  const move = (e: React.PointerEvent) => {
    if (!drag) return
    const i = cellAt(e.clientX, e.clientY)
    if (i !== null) setHover(i)
  }
  const up = (e: React.PointerEvent) => {
    if (!drag || anchor === null) return
    const i = cellAt(e.clientX, e.clientY) ?? hover
    if (i !== null && i !== anchor) {
      submit(anchor, i)
      return clear()
    }
    // plain tap: keep the first cell lit and wait for the second tap
    setDrag(false)
  }
  // keyboard: Enter on a cell works like a tap
  const key = (i: number, e: React.MouseEvent) => {
    if (e.detail !== 0 || done) return
    if (anchor === null) { setAnchor(i); setHover(i) } else { submit(anchor, i); clear() }
  }
  const askHint = () => {
    const w = WORDSEARCH.find((x) => !found[x.word])
    if (!w) return
    // first letter of the first missing word, found by scanning for the word in the grid lines
    for (let a = 0; a < N * N; a++)
      for (const [dr, dc] of DIRS) {
        const r = Math.floor(a / N) + dr * (w.word.length - 1)
        const c = (a % N) + dc * (w.word.length - 1)
        if (r < 0 || r >= N || c < 0 || c >= N) continue
        const p = line(a, r * N + c)
        if (p && p.map((i) => grid[i]).join('') === w.word) {
          setHint(a)
          clock.addPenalty(10)
          setTimeout(() => setHint(null), 2500)
          return
        }
      }
  }

  const preview = anchor !== null ? (hover !== null ? line(anchor, hover) ?? [anchor] : [anchor]) : []
  const owner = new Map<number, string>()
  for (const [w, cells] of Object.entries(found)) for (const i of cells) owner.set(i, w)
  const order = WORDSEARCH.map((w) => w.word)

  return (
    <div className="act">
      <p>Drag across the letters, or tap the first and the last one. Words can go in any direction.</p>
      <TimerBadge seconds={clock.seconds} done={done} best={best} record={record} />
      <div ref={gridRef} className="ws" role="grid" aria-label="Word search" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={clear}>
        {grid.map((ch, i) => {
          const w = owner.get(i)
          const cls = `wcell${w ? ' found' : ''}${preview.includes(i) ? ' sel' : ''}${hint === i ? ' hint' : ''}`
          return (
            <button key={i} type="button" role="gridcell" data-i={i} className={cls} style={w ? { background: COLORS[order.indexOf(w) % COLORS.length] } : undefined} onClick={(e) => key(i, e)}>
              {ch}
            </button>
          )
        })}
      </div>
      <ul className="wlist" aria-label="Words to find">
        {WORDSEARCH.map((w, k) => (
          <li key={w.word} className={found[w.word] ? 'got' : ''}>
            <span className="wdot" style={{ background: found[w.word] ? COLORS[k % COLORS.length] : 'transparent' }} aria-hidden="true" />
            <span className="wname">{w.word}</span>
            <span className="wmovie">{w.movie}</span>
          </li>
        ))}
      </ul>
      <div className="row">
        <span className="note" role="status">{done ? `All ${WORDSEARCH.length} found in ${fmtTime(clock.seconds)}.` : `${Object.keys(found).length} of ${WORDSEARCH.length} found`}</span>
        {!done && <button type="button" className="btn btn-ghost" onClick={askHint}>Show a first letter (+10s)</button>}
      </div>
      <ScoreBox game="wordsearch" seconds={final} />
    </div>
  )
}
