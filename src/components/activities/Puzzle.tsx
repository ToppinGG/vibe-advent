import { useEffect, useMemo, useState } from 'react'
import { PUZZLES } from '../../data/content.ts'
import { fmtTime, getBest, saveBest, useStopwatch } from '../../lib/timer.ts'
import ScoreBox from '../ScoreBox.tsx'
import TimerBadge from '../TimerBadge.tsx'

const COLS = 4
const ROWS = 3
const N = COLS * ROWS

function shuffled(): number[] {
  const a = Array.from({ length: N }, (_, i) => i)
  do {
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
  } while (a.every((v, i) => v === i))
  return a
}

export default function Puzzle({ day }: { day: number }) {
  const p = PUZZLES[day] ?? PUZZLES[7]
  const [order, setOrder] = useState<number[]>(shuffled)
  const [sel, setSel] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [peek, setPeek] = useState(false)
  const solved = useMemo(() => order.every((v, i) => v === i), [order])
  const [ratio, setRatio] = useState(1.5)
  const [best, setBest] = useState<number | null>(() => getBest('puzzle'))
  const [record, setRecord] = useState(false)
  const [final, setFinal] = useState<number | null>(null)
  const clock = useStopwatch(!solved)

  // clock stops when the puzzle is solved
  useEffect(() => {
    if (!solved) return
    const t = clock.elapsed()
    setFinal(t)
    setRecord(saveBest('puzzle', t))
    setBest(getBest('puzzle'))
  }, [solved])

  useEffect(() => {
    const i = new Image()
    i.onload = () => setRatio(i.naturalWidth / i.naturalHeight)
    i.src = p.img
  }, [p.img])

  const click = (pos: number) => {
    if (solved) return
    if (sel === null) return setSel(pos)
    if (sel === pos) return setSel(null)
    const next = [...order]
    ;[next[sel], next[pos]] = [next[pos], next[sel]]
    setOrder(next)
    setSel(null)
    setMoves((m) => m + 1)
  }
  return (
    <div className="act">
      <p>Click two pieces to swap them. Rebuild the picture: {p.title}. The clock is running.</p>
      <TimerBadge seconds={clock.seconds} done={solved} best={best} record={record} />
      <div className="puzzle" style={{ aspectRatio: String(ratio), gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {order.map((piece, pos) => (
          <button
            key={pos}
            type="button"
            className={`piece${sel === pos ? ' sel' : ''}${solved ? ' done' : ''}`}
            aria-label={`Piece at position ${pos + 1}${sel === pos ? ', selected' : ''}`}
            onClick={() => click(pos)}
            style={{
              backgroundImage: `url(${p.img})`,
              backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${((piece % COLS) / (COLS - 1)) * 100}% ${(Math.floor(piece / COLS) / (ROWS - 1)) * 100}%`,
            }}
          />
        ))}
        {peek && <div className="peek" style={{ backgroundImage: `url(${p.img})` }} aria-hidden="true" />}
      </div>
      <div className="row">
        <span className="note" role="status">{solved ? `Solved in ${fmtTime(clock.seconds)} and ${moves} moves.` : `${moves} moves`}</span>
        <button type="button" className="btn btn-ghost" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onBlur={() => setPeek(false)}>
          Hold to peek
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => { setOrder(shuffled()); setMoves(0); setSel(null); setRecord(false); setFinal(null); clock.reset() }}>
          Shuffle again
        </button>
      </div>
      <ScoreBox game="puzzle" seconds={final} />
    </div>
  )
}
