import { useCallback, useEffect, useState } from 'react'
import { friendly, submitScore, topScores, type Game, type Score } from '../lib/gallery.ts'
import { fmtTime } from '../lib/timer.ts'
import NameField from './NameField.tsx'

const TITLE: Record<Game, string> = { spot: 'Spot the Difference', puzzle: 'Christmas Puzzle', wordsearch: 'Word Search' }
const NAME_KEY = 'vibe-advent-2026:name'
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

// leaderboard of the fastest people + the form to save your own time once you finish.
// `seconds` is the final time (null while the game is still running)
export default function ScoreBox({ game, seconds }: { game: Game; seconds: number | null }) {
  const [rows, setRows] = useState<Score[] | null>(null)
  const [err, setErr] = useState('')
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) ?? '' } catch { return '' } })
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle')
  const [saved, setSaved] = useState('')

  const load = useCallback(() => {
    topScores(game).then((r) => { setRows(r); setErr('') }).catch((e) => setErr(friendly(e)))
  }, [game])
  useEffect(load, [load])
  // a new run (e.g. "Shuffle again") opens the form again
  useEffect(() => { if (seconds === null) setState('idle') }, [seconds])

  const save = async () => {
    if (seconds === null || !name.trim()) return
    setState('busy')
    setErr('')
    try {
      await submitScore(game, name, seconds)
      setSaved(name.trim())
      setState('saved')
      load()
    } catch (e) {
      setErr(friendly(e))
      setState('idle')
    }
  }
  const remember = (v: string) => { setName(v); try { localStorage.setItem(NAME_KEY, v) } catch { /* not saved */ } }

  const mine = rows ? rows.findIndex((r) => same(r.author, saved || name)) : -1
  const top = (rows ?? []).slice(0, 10)

  return (
    <section className="board" aria-label={`Fastest times, ${TITLE[game]}`}>
      <h3 className="gallery-h">Fastest times</h3>
      {seconds !== null && state !== 'saved' && (
        <div className="board-form">
          <NameField label={`Your name for the leaderboard (${fmtTime(seconds)})`} value={name} onChange={remember} />
          <button type="button" className="btn" disabled={!name.trim() || state === 'busy'} onClick={save}>{state === 'busy' ? 'Saving...' : 'Save my time'}</button>
        </div>
      )}
      {state === 'saved' && (
        <p className="note" role="status">
          Saved! {mine >= 0 ? `You are #${mine + 1} with your best time of ${fmtTime(rows![mine].seconds)}.` : 'Your time is in.'}
        </p>
      )}
      {err && <p className="note" role="alert">{err}</p>}
      {!err && rows === null && <p className="note">Loading...</p>}
      {rows && rows.length === 0 && <p className="note">No times yet. Be the first one on the board.</p>}
      {top.length > 0 && (
        <ol className="board-list">
          {top.map((r, i) => (
            <li key={r.author} className={`${i < 3 ? `top top${i + 1}` : ''}${saved && same(r.author, saved) ? ' me' : ''}`}>
              <span className="rank">{i + 1}</span>
              <span className="who">{r.author}</span>
              <span className="time">{fmtTime(r.seconds)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
