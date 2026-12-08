import { useState } from 'react'
import { toJpeg } from '../lib/canvas.ts'
import { friendly, sharePost, type Kind } from '../lib/gallery.ts'

// "share it with the team" block under a card / meme. uploads the picture to the shared gallery.
// the parent owns the name field because the card itself prints it
export default function ShareBox({ kind, getCanvas, name, ready, onShared }: {
  kind: Kind
  getCanvas: () => HTMLCanvasElement | null
  name: string
  /** false until the person made something worth sharing (e.g. picked a photo) */
  ready: boolean
  onShared: () => void
}) {
  const [caption, setCaption] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [err, setErr] = useState('')
  const hasName = name.trim().length > 0

  const share = async () => {
    const canvas = getCanvas()
    if (!canvas || !hasName) return
    setState('busy')
    setErr('')
    try {
      const [full, thumb] = await Promise.all([toJpeg(canvas, 1200, 0.86), toJpeg(canvas, 420, 0.8)])
      await sharePost({ kind, author: name, caption, full, thumb })
      setState('done')
      setCaption('')
      onShared()
    } catch (e) {
      setErr(friendly(e))
      setState('idle')
    }
  }

  return (
    <div className="share-box">
      <label className="lbl">
        Caption (optional)
        <input className="field" value={caption} maxLength={140} onChange={(e) => { setCaption(e.target.value); if (state === 'done') setState('idle') }} placeholder="Tell us something about it" />
      </label>
      <button type="button" className="btn" disabled={!ready || !hasName || state === 'busy'} onClick={share}>
        {state === 'busy' ? 'Sharing...' : state === 'done' ? 'Shared. Share another' : 'Share with the team'}
      </button>
      <p className="note" role="status">
        {err || (state === 'done' ? 'Done! Your picture is in the gallery below.' : !hasName ? 'Add your name above to share.' : !ready ? 'Make your picture first.' : 'Everyone who opens this calendar will see it.')}
      </p>
    </div>
  )
}
