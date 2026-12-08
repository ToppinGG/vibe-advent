import { useEffect, useRef } from 'react'
import type { Day } from '../data/days.ts'
import { FIRST_DAY, LAST_DAY, dayLabel } from '../lib/time.ts'
import { CloseIcon } from './icons.tsx'
import Activity from './Activity.tsx'

// header photo per format, all real photos from /public/img
const BANNER: Record<string, string> = {
  trivia: 'lights', riddle: 'sky', wordsearch: 'cookies', puzzle: 'sky', playlist: 'lights', santa: 'santa',
  sphere: 'baubles', snowman: 'sky', spot: 'tree', meme: 'cookies', tree: 'tree', gingerbread: 'ginger',
}

interface Props {
  entry: Day
  onClose: () => void
  /** admin only: shown when the door is not open yet, plus day-to-day navigation */
  admin?: { notOpen: boolean; onStep: (delta: number) => void }
}

const KIND_LABEL = { play: 'Play', share: 'Share', watch: 'Watch & listen', letter: 'Letter' } as const

export default function DayModal({ entry, onClose, admin }: Props) {
  const { day, slot, format } = entry
  const closeRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      // tiny focus trap so tab doesnt wander off behind the dialog
      if (e.key === 'Tab' && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex]:not([tabindex="-1"])')
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [onClose])

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={panelRef}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close" ref={closeRef}>
          <CloseIcon />
        </button>
        {admin && (
          <div className="modal-admin" role="note">
            <span>
              Admin preview{admin.notOpen ? `: this door opens ${dayLabel(day)} at 12:00 AM Costa Rica time` : ': this door is already open'}
            </span>
            <span className="modal-admin-nav">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => admin.onStep(-1)} disabled={day <= FIRST_DAY}>
                Prev day
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => admin.onStep(1)} disabled={day >= LAST_DAY}>
                Next day
              </button>
            </span>
          </div>
        )}
        <div className="modal-banner" style={{ backgroundImage: `url(/img/${BANNER[format.key] ?? 'hero'}.jpg)` }} aria-hidden="true" />
        <p className="kicker">
          {dayLabel(day)} // {KIND_LABEL[format.kind]}
        </p>
        <h2 id="modal-title" className="modal-title">
          {format.title}
        </h2>
        <p className="modal-blurb">{format.blurb}</p>
        <Activity key={day} format={format.key} day={day} slot={slot} />
      </div>
    </div>
  )
}
