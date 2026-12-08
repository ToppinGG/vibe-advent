import { fmtTime } from '../lib/timer.ts'

// small clock shown above the games. `done` freezes the look and shows the best time next to it
export default function TimerBadge({ seconds, done, best, record }: { seconds: number; done: boolean; best: number | null; record?: boolean }) {
  return (
    <div className={`timer${done ? ' done' : ''}`} role="timer" aria-live="off">
      <svg className="timer-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l3 2M9 2h6" />
      </svg>
      <span className="timer-val">{fmtTime(seconds)}</span>
      {best !== null && <span className="timer-best">Best {fmtTime(best)}</span>}
      {record && <span className="timer-rec">New record</span>}
    </div>
  )
}
