import { useEffect, useMemo, useRef, useState } from 'react'
import Snow from '../components/Snow.tsx'
import Viewer from '../components/Viewer.tsx'
import { listAllPosts, photoUrl, type Kind, type Post } from '../lib/gallery.ts'

const FILTERS: { key: Kind | 'all'; label: string }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'tree', label: 'Trees' },
  { key: 'meme', label: 'Memes' },
  { key: 'gingerbread', label: 'Gingerbread houses' },
]
const TAG: Record<Kind, string> = { tree: 'Tree', meme: 'Meme', gingerbread: 'Gingerbread' }

// a stable small tilt per picture, so the wall does not reshuffle on every refresh
function tilt(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
  return ((Math.abs(h) % 61) - 30) / 10 // -3.0 .. 3.0 degrees
}

export default function Collage() {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [err, setErr] = useState(false)
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const [open, setOpen] = useState<number | null>(null)
  const known = useRef<Set<string>>(new Set())
  const [fresh, setFresh] = useState<Set<string>>(new Set())

  useEffect(() => { document.title = 'Team collage | VIBE Advent' }, [])

  // loads now and every 20 seconds. pictures that were not there before get a "drop in" animation
  useEffect(() => {
    let live = true
    const pull = () => {
      listAllPosts().then((list) => {
        if (!live) return
        const isFirst = known.current.size === 0
        const added = list.filter((p) => !known.current.has(p.id)).map((p) => p.id)
        list.forEach((p) => known.current.add(p.id))
        if (!isFirst && added.length) {
          setFresh(new Set(added))
          setTimeout(() => live && setFresh(new Set()), 2500)
        }
        setPosts(list)
        setErr(false)
      }).catch(() => live && setErr(true))
    }
    pull()
    const id = setInterval(pull, 20000)
    return () => { live = false; clearInterval(id) }
  }, [])

  const shown = useMemo(() => (posts ?? []).filter((p) => filter === 'all' || p.kind === filter), [posts, filter])
  const count = (k: Kind | 'all') => (posts ?? []).filter((p) => k === 'all' || p.kind === k).length

  return (
    <div className="page collage-page">
      <div className="bg" aria-hidden="true" />
      <Snow />
      <header className="collage-head">
        <a className="collage-back" href="/">Back to the calendar</a>
        <p className="kicker">&quot;VIBE&quot; // Advent 2026</p>
        <h1>Team collage</h1>
        <p className="lead">Everything the team shared during the calendar: trees, memes and gingerbread houses.</p>
        <div className="chips" role="group" aria-label="Filter pictures">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" className={`chip${filter === f.key ? ' on' : ''}`} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}{posts ? ` (${count(f.key)})` : ''}
            </button>
          ))}
        </div>
      </header>

      <main className="wall-wrap">
        {err && !posts && <p className="note center">The collage is not available right now. Try again in a moment.</p>}
        {!err && posts === null && <p className="note center">Hanging up the pictures...</p>}
        {posts && shown.length === 0 && (
          <p className="note center">Nothing here yet. The wall fills up as the team shares from the doors of Dec 21, 22 and 23.</p>
        )}
        <ul className="wall">
          {shown.map((p, i) => (
            <li key={p.id} className={fresh.has(p.id) ? 'is-new' : ''} style={{ ['--tilt' as string]: `${tilt(p.id)}deg`, ['--i' as string]: Math.min(i, 24) }}>
              <button type="button" className="polaroid" onClick={() => setOpen(i)} aria-label={`Open ${p.author}'s picture`}>
                <span className="tape" aria-hidden="true" />
                <img src={photoUrl(p.thumb_path)} alt={p.caption ?? `${TAG[p.kind]} by ${p.author}`} loading="lazy" />
                <span className="pol-cap">
                  <strong>{p.author}</strong>
                  <small>{p.caption || TAG[p.kind]}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
      {open !== null && <Viewer posts={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  )
}
