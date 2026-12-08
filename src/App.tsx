import { useCallback, useEffect, useMemo, useState } from 'react'
import Door, { type DoorState } from './components/Door.tsx'
import DayModal from './components/DayModal.tsx'
import { CALENDAR, entryForDay } from './data/days.ts'
import { DAYS, FIRST_DAY, LAST_DAY, countdown, dayLabel, doorsCount, doorsOpenAt, nextUnlock, parsePreview, unlockAt } from './lib/time.ts'
import { loadOpened, saveOpened } from './lib/progress.ts'
import Snow from './components/Snow.tsx'
import Player from './components/Player.tsx'
import AdminBar from './components/AdminBar.tsx'
import { readAdmin } from './lib/admin.ts'

// ticks every second, but only while the countdown is on screen (before Dec 13)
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
  // admin gate first: ?preview and the admin tools only work for the admin
  const admin = useMemo(() => readAdmin(window.location.search), [])
  const preview = useMemo(() => (admin ? parsePreview(window.location.search) : null), [admin])
  const [sim, setSim] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const realOpen = preview ?? doorsOpenAt(now)
  const openCount = admin && sim !== null ? sim : realOpen
  const beforeStart = openCount === 0
  const tick = useNow(beforeStart && preview === null && sim === null)
  // keep the main clock in sync with the ticking one
  useEffect(() => setNow(tick), [tick])

  // re-check at the next midnight (CR) so a tab left open flips by itself
  useEffect(() => {
    const at = nextUnlock(realOpen)
    if (preview !== null || at === null) return
    const wait = Math.max(1000, at - Date.now() + 500)
    const id = setTimeout(() => setNow(Date.now()), Math.min(wait, 2 ** 31 - 1))
    return () => clearTimeout(id)
  }, [realOpen, preview])

  const [opened, setOpened] = useState<number[]>(loadOpened)
  const [active, setActive] = useState<number | null>(null)
  const [hint, setHint] = useState('')

  // opens a door. in admin mode a locked door opens as a preview and is NOT marked as seen
  const show = useCallback(
    (day: number) => {
      setHint('')
      setActive(day)
      if (day > openCount) return
      setOpened((prev) => {
        if (prev.includes(day)) return prev
        const next = [...prev, day]
        saveOpened(next)
        return next
      })
    },
    [openCount],
  )

  const press = useCallback(
    (day: number) => {
      if (day > openCount && !admin) {
        setHint(`This door opens on ${dayLabel(day)} at 12:00 AM Costa Rica time.`)
        return
      }
      show(day)
    },
    [openCount, admin, show],
  )

  const step = useCallback(
    (delta: number) => {
      if (active === null) return
      const next = Math.min(LAST_DAY, Math.max(FIRST_DAY, active + delta))
      if (next !== active) show(next)
    },
    [active, show],
  )

  const clearProgress = useCallback(() => {
    saveOpened([])
    setOpened([])
  }, [])

  const closeModal = useCallback(() => setActive(null), [])
  const entry = active ? entryForDay(active) : null
  const stateOf = (day: number): DoorState => (day > openCount ? 'locked' : day === openCount ? 'today' : 'open')

  return (
    <div className="page">
      <div className="bg" aria-hidden="true" />
      <Snow />
      <div className="lights" aria-hidden="true">
        {Array.from({ length: 26 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {admin && (
        <AdminBar realOpen={realOpen} sim={sim} openCount={openCount} onSim={setSim} onJump={press} onClearProgress={clearProgress} />
      )}

      <header className="head">
        <div className="logo-plate">
          <img src="/vibe-christmas-logo.png" alt="VIBE" width="640" height="286" />
        </div>
        <div className="head-text">
          <p className="kicker">&quot;VIBE&quot; // Season of surprises</p>
          <h1>Advent Calendar 2026</h1>
          <p className="lead">
            {beforeStart
              ? `The first door opens in ${countdown(unlockAt(FIRST_DAY) - now)}.`
              : openCount >= LAST_DAY
                ? `All ${DAYS} doors are open. Revisit any day you missed.`
                : `${doorsCount(openCount)} of ${DAYS} doors are open. A new one opens every day at midnight.`}
          </p>
          <a className="collage-link" href="/collage">See the team collage</a>
        </div>
      </header>

      <main>
        <h2 className="sr-only">Doors</h2>
        <ol className="grid">
          {CALENDAR.map((d) => (
            <li key={d.day}>
              <Door entry={d} state={stateOf(d.day)} seen={opened.includes(d.day)} onPress={press} peek={admin && d.day > openCount} />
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

      {entry && <DayModal entry={entry} onClose={closeModal} admin={admin ? { notOpen: entry.day > openCount, onStep: step } : undefined} />}
      <Player />
    </div>
  )
}
