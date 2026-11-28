import { useState } from 'react'
import { RIDDLES } from '../../data/content.ts'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()

export default function Riddle({ day }: { day: number }) {
  const list = RIDDLES[day] ?? RIDDLES[3]
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [state, setState] = useState<'ask' | 'wrong' | 'right' | 'gave'>('ask')
  const [hint, setHint] = useState(false)
  const [solved, setSolved] = useState(0)

  if (i >= list.length) {
    return (
      <div className="act">
        <p className="act-big">
          {solved} / {list.length}
        </p>
        <p>{solved === list.length ? 'Every riddle solved on your own.' : 'Riddles done. Come back tomorrow for more.'}</p>
      </div>
    )
  }
  const r = list[i]
  const next = () => { setI(i + 1); setText(''); setState('ask'); setHint(false) }
  const check = () => {
    const a = norm(text)
    if (!a) return
    if (r.accept.some((k) => a.includes(k))) { setState('right'); setSolved((s) => s + 1) }
    else setState('wrong')
  }
  const over = state === 'right' || state === 'gave'
  return (
    <div className="act">
      <p className="act-step">Riddle {i + 1} of {list.length}</p>
      <h3 className="act-q">{r.q}</h3>
      {!over && (
        <form className="row" onSubmit={(e) => { e.preventDefault(); check() }}>
          <input className="field" value={text} onChange={(e) => { setText(e.target.value); if (state === 'wrong') setState('ask') }} placeholder="Your answer" aria-label="Your answer" autoComplete="off" />
          <button type="submit" className="btn">Check</button>
        </form>
      )}
      {state === 'wrong' && <p className="note bad" role="status">Not yet. Try again or ask for a hint.</p>}
      {hint && !over && <p className="note">Hint: {r.hint}</p>}
      {!over && (
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={() => setHint(true)}>Show hint</button>
          <button type="button" className="btn btn-ghost" onClick={() => setState('gave')}>Reveal answer</button>
        </div>
      )}
      {over && (
        <div className="act-after" role="status">
          <p><strong>{state === 'right' ? 'Correct!' : 'The answer is'}</strong> {r.reveal}.</p>
          <button type="button" className="btn" onClick={next}>{i + 1 === list.length ? 'Finish' : 'Next riddle'}</button>
        </div>
      )}
    </div>
  )
}
