import { useCallback, useEffect, useMemo, useState } from 'react'
import Door, { type DoorState } from './components/Door.tsx'
import DayModal from './components/DayModal.tsx'
import { CALENDAR } from './data/days.ts'
import { countdown, dayLabel, doorsOpenAt, parsePreview, unlockAt } from './lib/time.ts'
import { loadOpened, saveOpened } from './lib/progress.ts'
import Snow from './components/Snow.tsx'
import Player from './components/Player.tsx'

// ticks every second, but only while the countdown is on screen (before Dec 1)
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    setNow(Date.now())
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return now
}

export default function App() {
  const preview = useMemo(() => parsePreview(window.location.search), [])
  const [now, setNow] = useState(() => Date.now())
  const openCount = preview ?? doorsOpenAt(now)
  const beforeStart = openCount === 0
  const tick = useNow(beforeStart && preview === null)
  // keep the main clock in sync with the ticking one
  useEffect(() => setNow(tick), [tick])

  // re-check at the next midnight (CR) so a tab left open flips by itself
  useEffect(() => {
    if (preview !== null || openCount >= 25) return
    const wait = Math.max(1000, unlockAt(openCount + 1) - Date.now() + 500)
    const id = setTimeout(() => setNow(Date.now()), Math.min(wait, 2 ** 31 - 1))
    return () => clearTimeout(id)
  }, [openCount, preview])

  const [opened, setOpened] = useState<number[]>(loadOpened)
  const [active, setActive] = useState<number | null>(null)
  const [hint, setHint] = useState('')

  const press = useCallback(
    (day: number) => {
      if (day > openCount) {
        setHint(`Door ${day} opens on ${dayLabel(day)} at 12:00 AM Costa Rica time.`)
        return
      }
      setHint('')
      setActive(day)
      setOpened((prev) => {
        if (prev.includes(day)) return prev
        const next = [...prev, day]
        saveOpened(next)
        return next
      })
    },
    [openCount],
  )

  const closeModal = useCallback(() => setActive(null), [])
  const entry = active ? CALENDAR[active - 1] : null
  const stateOf = (day: number): DoorState => (day > openCount ? 'locked' : day === openCount && openCount < 26 ? 'today' : 'open')

  return (
    <div className="page">
      <div className="bg" aria-hidden="true" />
      <Snow />
      {preview !== null && (
        <p className="preview-bar" role="status">
          Preview mode: showing {preview} door{preview === 1 ? '' : 's'} open. Remove ?preview from the address to see the real calendar.
        </p>
      )}

      <header className="head">
        <div className="logo-plate">
          <img src="/vibe-logo.png" alt="VIBE" width="160" height="96" />
        </div>
        <div className="head-text">
          <p className="kicker">&quot;VIBE&quot; // Season of surprises</p>
          <h1>Advent Calendar 2026</h1>
          <p className="lead">
            {beforeStart
              ? `The first door opens in ${countdown(unlockAt(1) - now)}.`
              : openCount >= 25
                ? 'All 25 doors are open. Revisit any day you missed.'
                : `${openCount} of 25 doors are open. A new one opens every day at midnight.`}
          </p>
        </div>
      </header>

      <main>
        <h2 className="sr-only">Doors</h2>
        <ol className="grid">
          {CALENDAR.map((d) => (
            <li key={d.day}>
              <Door entry={d} state={stateOf(d.day)} seen={opened.includes(d.day)} onPress={press} />
            </li>
          ))}
        </ol>
        <p className="hint" role="status" aria-live="polite">
          {hint}
        </p>
      </main>

      <footer className="foot">
        <p>Doors open at 12:00 AM Costa Rica time.</p>
        <p className="credits">
          Photos: Wikimedia Commons (public domain and CC0), snow crystals by Wilson Bentley, The Metropolitan Museum of Art. Music: United States Air Force bands, public domain.
        </p>
      </footer>

      {entry && <DayModal entry={entry} onClose={closeModal} />}
      <Player />
    </div>
  )
}
