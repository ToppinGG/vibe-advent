import type { Day } from '../data/days.ts'
import { dayLabel } from '../lib/time.ts'
import { CheckIcon, LockIcon } from './icons.tsx'

export type DoorState = 'locked' | 'today' | 'open'

interface Props {
  entry: Day
  state: DoorState
  seen: boolean
  onPress: (day: number) => void
  /** admin only: a locked door that can still be opened for preview */
  peek?: boolean
}

export default function Door({ entry, state, seen, onPress, peek }: Props) {
  const { day, format } = entry
  const locked = state === 'locked' && !peek
  const label = locked
    ? `Day ${day}, locked. Opens ${dayLabel(day)}`
    : `Day ${day}, ${format.title}${peek ? ', admin preview' : seen ? ', already opened' : ''}`

  return (
    <button
      type="button"
      className={`door door-${peek ? 'peek' : state}${seen ? ' door-seen' : ''}`}
      aria-label={label}
      aria-disabled={locked || undefined}
      onClick={() => onPress(day)}
    >
      <span className="door-face">
        <span className="door-num">{day}</span>
        {!locked && (
          <span className="door-title" aria-hidden="true">
            {format.title}
          </span>
        )}
        {locked ? (
          <span className="door-meta" aria-hidden="true">
            <LockIcon />
          </span>
        ) : (
          <span className="door-meta" aria-hidden="true">
            {state === 'today' && <span className="door-tag">Today</span>}
            {peek && <span className="door-tag">Preview</span>}
            {seen && <CheckIcon />}
          </span>
        )}
      </span>
    </button>
  )
}
