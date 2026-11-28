import { useState } from 'react'
import { TRIVIA } from '../../data/content.ts'

export default function Trivia({ day }: { day: number }) {
  const qs = TRIVIA[day] ?? TRIVIA[1]
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const done = i >= qs.length

  if (done) {
    const msg = score === qs.length ? 'Perfect. You know your Christmas.' : score >= 3 ? 'Nice work.' : 'Good try. There is always next year.'
    return (
      <div className="act">
        <p className="act-big">
          {score} / {qs.length}
        </p>
        <p>{msg}</p>
        <button type="button" className="btn" onClick={() => { setI(0); setPick(null); setScore(0) }}>
          Play again
        </button>
      </div>
    )
  }
  const q = qs[i]
  const answered = pick !== null
  return (
    <div className="act">
      <p className="act-step">
        Question {i + 1} of {qs.length}
      </p>
      <h3 className="act-q">{q.q}</h3>
      <ul className="opts">
        {q.options.map((o, k) => {
          const cls = !answered ? '' : k === q.answer ? ' ok' : k === pick ? ' bad' : ' dim'
          return (
            <li key={o}>
              <button
                type="button"
                className={`opt${cls}`}
                disabled={answered}
                onClick={() => {
                  setPick(k)
                  if (k === q.answer) setScore((s) => s + 1)
                }}
              >
                {o}
              </button>
            </li>
          )
        })}
      </ul>
      {answered && (
        <div className="act-after" role="status">
          <p>
            <strong>{pick === q.answer ? 'Correct.' : `It was ${q.options[q.answer]}.`}</strong> {q.fact}
          </p>
          <button type="button" className="btn" onClick={() => { setI(i + 1); setPick(null) }}>
            {i + 1 === qs.length ? 'See result' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  )
}
