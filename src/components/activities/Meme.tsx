import { useEffect, useRef, useState } from 'react'
import { MEME_PHOTOS } from '../../data/content.ts'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'

const S = 800

function caption(ctx: CanvasRenderingContext2D, text: string, y: number, base: 'top' | 'bottom') {
  const t = text.toUpperCase().trim()
  if (!t) return
  let size = 76
  ctx.font = `800 ${size}px "Hanken Grotesk Variable", Impact, sans-serif`
  while (ctx.measureText(t).width > S - 60 && size > 28) {
    size -= 2
    ctx.font = `800 ${size}px "Hanken Grotesk Variable", Impact, sans-serif`
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = base
  ctx.lineJoin = 'round'
  ctx.lineWidth = size / 5
  ctx.strokeStyle = '#000'
  ctx.strokeText(t, S / 2, y)
  ctx.fillStyle = '#fff'
  ctx.fillText(t, S / 2, y)
}

export default function Meme() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [pick, setPick] = useState(0)
  const [top, setTop] = useState('Me in December')
  const [bottom, setBottom] = useState('Still a tamal short')
  const [img, setImg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    let live = true
    Promise.all([loadImage(MEME_PHOTOS[pick].img), document.fonts.load('800 40px "Hanken Grotesk Variable"')]).then(([i]) => live && setImg(i))
    return () => { live = false }
  }, [pick])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !img) return
    const ctx = cv.getContext('2d')!
    drawCover(ctx, img, 0, 0, S, S)
    caption(ctx, top, 18, 'top')
    caption(ctx, bottom, S - 18, 'bottom')
  }, [img, top, bottom])

  return (
    <div className="act">
      <p>Pick a photo, write your caption and save the meme. Then post it in #vibe-sepo.</p>
      <canvas ref={ref} width={S} height={S} className="art-canvas" aria-label="Your meme" />
      <div className="thumbs">
        {MEME_PHOTOS.map((m, i) => (
          <button key={m.img} type="button" className={pick === i ? 'on' : ''} aria-pressed={pick === i} aria-label={m.label} onClick={() => setPick(i)}>
            <img src={m.img} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <div className="ctl">
        <label className="lbl">Top text<input className="field" value={top} maxLength={48} onChange={(e) => setTop(e.target.value)} /></label>
        <label className="lbl">Bottom text<input className="field" value={bottom} maxLength={48} onChange={(e) => setBottom(e.target.value)} /></label>
        <button type="button" className="btn" onClick={() => ref.current && download(ref.current, 'vibe-meme.png')}>Save meme</button>
      </div>
    </div>
  )
}
