import { useEffect, useRef, useState } from 'react'
import { searchMembers, type Member } from '../lib/gallery.ts'

// name input that suggests teammates while you type (from the list the admin keeps).
// it never blocks: you can always type any name
export default function NameField({ label, value, onChange, maxLength = 40 }: { label: string; value: string; onChange: (v: string) => void; maxLength?: number }) {
  const [hits, setHits] = useState<Member[]>([])
  const [show, setShow] = useState(false)
  const picked = useRef(false)

  useEffect(() => {
    if (picked.current) { picked.current = false; return }
    const t = setTimeout(() => {
      searchMembers(value).then((m) => setHits(m)).catch(() => setHits([]))
    }, 200)
    return () => clearTimeout(t)
  }, [value])

  const pick = (m: Member) => {
    picked.current = true
    onChange(m.name || m.username)
    setHits([])
    setShow(false)
  }

  return (
    <label className="lbl name-field">
      {label}
      <input className="field" value={value} maxLength={maxLength} autoComplete="off" onChange={(e) => { onChange(e.target.value); setShow(true) }} onFocus={() => setShow(true)} onBlur={() => setTimeout(() => setShow(false), 150)} />
      {show && hits.length > 0 && (
        <ul className="suggest" role="listbox">
          {hits.map((m) => (
            <li key={m.username} role="option" aria-selected="false">
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(m)}>
                <strong>{m.name || m.username}</strong>
                {m.name && <span>{m.username}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </label>
  )
}
