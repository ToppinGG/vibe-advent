import { useEffect, useRef } from 'react'
import type { Day } from '../data/days.ts'
import { dayLabel } from '../lib/time.ts'
import { CloseIcon } from './icons.tsx'

interface Props {
  entry: Day
  onClose: () => void
}

const KIND_LABEL = { play: 'Play', share: 'Share', watch: 'Watch & listen', letter: 'Letter' } as const

export default function DayModal({ entry, onClose }: Props) {
  const { day, format } = entry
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
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={panelRef}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close" ref={closeRef}>
          <CloseIcon />
        </button>
        <p className="kicker">
          Day {day} // {dayLabel(day)} // {KIND_LABEL[format.kind]}
        </p>
        <h2 id="modal-title" className="modal-title">
          {format.title}
        </h2>
        <p className="modal-blurb">{format.blurb}</p>
        <p className="modal-soon">This surprise is being prepared. Check back soon.</p>
      </div>
    </div>
  )
}
