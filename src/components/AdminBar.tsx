import { CALENDAR } from '../data/days.ts'
import { FIRST_DAY, LAST_DAY, dayLabel, doorsCount } from '../lib/time.ts'

interface Props {
  realOpen: number
  sim: number | null
  openCount: number
  onSim: (n: number | null) => void
  onJump: (day: number) => void
  onClearProgress: () => void
}

// sticky strip for the admin: jump to any day, fake the date, wipe progress
export default function AdminBar({ realOpen, sim, openCount, onSim, onJump, onClearProgress }: Props) {
  return (
    <aside className="admin" aria-label="Admin tools">
      <p className="admin-tag">Admin preview</p>

      <label className="admin-field">
        <span>Open any day</span>
        <select
          value=""
          onChange={(e) => {
            const d = Number(e.target.value)
            if (d) onJump(d)
          }}
        >
          <option value="">Choose a day...</option>
          {CALENDAR.map((d) => (
            <option key={d.day} value={d.day}>
              {dayLabel(d.day)}: {d.format.title}
              {d.day > openCount ? ' (not open yet)' : ''}
            </option>
          ))}
        </select>
      </label>

      <label className="admin-field admin-sim">
        <span>
          Pretend it is Dec {openCount === 0 ? FIRST_DAY - 1 : openCount} <em>({doorsCount(openCount)} open{sim === null ? ', real date' : ''})</em>
        </span>
        <input
          type="range"
          min={FIRST_DAY - 1}
          max={LAST_DAY}
          value={openCount === 0 ? FIRST_DAY - 1 : openCount}
          onChange={(e) => {
            const v = Number(e.target.value)
            onSim(v < FIRST_DAY ? 0 : v)
          }}
          aria-label="Doors open"
        />
      </label>

      <div className="admin-actions">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onSim(null)} disabled={sim === null}>
          Real date ({doorsCount(realOpen)})
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClearProgress}>
          Clear my progress
        </button>
        <a className="btn btn-ghost btn-sm" href="?exit">
          Exit admin
        </a>
      </div>
    </aside>
  )
}
