import { useCallback, useEffect, useState } from 'react'
import { friendly, listPosts, photoUrl, type Kind, type Post } from '../lib/gallery.ts'
import Viewer from './Viewer.tsx'

const WHAT: Record<Kind, string> = { tree: 'trees', meme: 'memes', gingerbread: 'gingerbread houses' }

// what the team shared in this activity. `refresh` changes when somebody just uploaded, so the grid reloads
export default function Gallery({ kind, refresh }: { kind: Kind; refresh: number }) {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<number | null>(null)

  const load = useCallback(() => {
    listPosts(kind).then((p) => { setPosts(p); setErr('') }).catch((e) => setErr(friendly(e)))
  }, [kind])
  useEffect(load, [load, refresh])

  return (
    <section className="gallery" aria-label={`Shared ${WHAT[kind]}`}>
      <h3 className="gallery-h">What the team shared</h3>
      {err && <p className="note">{err}</p>}
      {!err && posts === null && <p className="note">Loading...</p>}
      {posts && posts.length === 0 && <p className="note">No {WHAT[kind]} yet. Be the first one.</p>}
      {posts && posts.length > 0 && (
        <ul className="gal-grid">
          {posts.map((p, i) => (
            <li key={p.id}>
              <button type="button" className="gal-item" onClick={() => setOpen(i)} aria-label={`Open ${p.author}'s picture`}>
                <img src={photoUrl(p.thumb_path)} alt={p.caption ?? `${kind} by ${p.author}`} loading="lazy" />
                <span className="gal-by">{p.author}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <a className="gal-all" href="/collage" target="_blank" rel="noreferrer">See everything in the team collage</a>
      {open !== null && posts && <Viewer posts={posts} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  )
}
