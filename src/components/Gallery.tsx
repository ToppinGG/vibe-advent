import { useCallback, useEffect, useState } from 'react'
import { isAdmin } from '../lib/admin.ts'
import { friendly, listPosts, photoUrl, setHidden, type Kind, type Post } from '../lib/gallery.ts'

const WHAT: Record<Kind, string> = { tree: 'trees', meme: 'memes', gingerbread: 'gingerbread houses' }
const MOD_KEY = 'vibe-advent-2026:modkey'

// what the team shared. `refresh` changes when somebody just uploaded, so the grid reloads
export default function Gallery({ kind, refresh }: { kind: Kind; refresh: number }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<Post | null>(null)
  const admin = isAdmin()

  const load = useCallback(() => {
    listPosts(kind).then((p) => { setPosts(p); setErr('') }).catch((e) => setErr(friendly(e)))
  }, [kind])
  useEffect(load, [load, refresh])

  // Escape closes the viewer without closing the whole day modal
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(null) }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])

  const hide = async (p: Post) => {
    let key = sessionStorage.getItem(MOD_KEY) ?? ''
    if (!key) key = window.prompt('Moderation key (from advent.settings in Supabase)') ?? ''
    if (!key) return
    try {
      await setHidden(p.id, key, true)
      sessionStorage.setItem(MOD_KEY, key)
      setOpen(null)
      load()
    } catch (e) {
      sessionStorage.removeItem(MOD_KEY)
      setErr(friendly(e))
    }
  }

  return (
    <section className="gallery" aria-label={`Shared ${WHAT[kind]}`}>
      <h3 className="gallery-h">What the team shared</h3>
      {err && <p className="note">{err}</p>}
      {!err && posts === null && <p className="note">Loading...</p>}
      {posts && posts.length === 0 && <p className="note">No {WHAT[kind]} yet. Be the first one.</p>}
      {posts && posts.length > 0 && (
        <ul className="gal-grid">
          {posts.map((p) => (
            <li key={p.id}>
              <button type="button" className="gal-item" onClick={() => setOpen(p)} aria-label={`Open ${p.author}'s picture`}>
                <img src={photoUrl(p.thumb_path)} alt={p.caption ?? `${kind} by ${p.author}`} loading="lazy" />
                <span className="gal-by">{p.author}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <div className="viewer" role="dialog" aria-modal="true" aria-label={`Picture by ${open.author}`} onClick={() => setOpen(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={photoUrl(open.storage_path)} alt={open.caption ?? `${kind} by ${open.author}`} />
            <figcaption>
              <strong>{open.author}</strong>
              {open.caption && <span>{open.caption}</span>}
            </figcaption>
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(null)}>Close</button>
              {admin && <button type="button" className="btn btn-ghost" onClick={() => hide(open)}>Hide (admin)</button>}
            </div>
          </figure>
        </div>
      )}
    </section>
  )
}
