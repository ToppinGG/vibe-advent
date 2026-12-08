import { useEffect } from 'react'
import { photoUrl, type Post } from '../lib/gallery.ts'

// full-size look at one picture, with arrows to move through the list. shared by the activity
// galleries and the collage. Escape closes only this viewer, not the day modal under it
export default function Viewer({ posts, index, onIndex, onClose }: { posts: Post[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const p = posts[index]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose() }
      else if (e.key === 'ArrowRight' && index < posts.length - 1) onIndex(index + 1)
      else if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [index, posts.length, onIndex, onClose])
  if (!p) return null
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`Picture by ${p.author}`} onClick={onClose}>
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={photoUrl(p.storage_path)} alt={p.caption ?? `Picture by ${p.author}`} />
        <figcaption>
          <strong>{p.author}</strong>
          {p.caption && <span>{p.caption}</span>}
        </figcaption>
        <div className="row">
          <button type="button" className="btn btn-ghost" disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous picture">Previous</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-ghost" disabled={index >= posts.length - 1} onClick={() => onIndex(index + 1)} aria-label="Next picture">Next</button>
        </div>
      </figure>
    </div>
  )
}
