import { useEffect, useRef, useState } from 'react'
import { SPOT, type Diff } from '../../data/content.ts'
import { loadImage } from '../../lib/canvas.ts'
import { getBest, saveBest, useStopwatch } from '../../lib/timer.ts'
import ScoreBox from '../ScoreBox.tsx'
import TimerBadge from '../TimerBadge.tsx'

const W = 560

function altered(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, diffs: Diff[]) {
  ctx.drawImage(img, 0, 0, w, h)
  for (const d of diffs) {
    const x = d.x * w
    const y = d.y * h
    const r = d.r * w
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 6.283)
    ctx.clip()
    if (d.op === 'tint') {
      ctx.globalCompositeOperation = 'color'
      ctx.fillStyle = d.color ?? '#3b82f6'
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    } else if (d.op === 'cover' && d.from) {
      // clone stamp: paste a patch from somewhere else in the same photo
      ctx.drawImage(img, d.from[0] * w - r, d.from[1] * h - r, r * 2, r * 2, x - r, y - r, r * 2, r * 2)
    } else if (d.op === 'mirror') {
      ctx.translate(x, 0)
      ctx.scale(-1, 1)
      ctx.translate(-x, 0)
      ctx.drawImage(img, 0, 0, w, h)
    } else if (d.op === 'shift') {
      ctx.drawImage(img, (d.dx ?? 0) * w, (d.dy ?? 0) * h, w, h)
    }
    ctx.restore()
  }
}

export default function Spot({ day }: { day: number }) {
  const cfg = SPOT[day] ?? SPOT[2]
  const a = useRef<HTMLCanvasElement>(null)
  const b = useRef<HTMLCanvasElement>(null)
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [found, setFound] = useState<number[]>([])
  const [misses, setMisses] = useState(0)
  const [flash, setFlash] = useState<{ x: number; y: number; side: 'a' | 'b' } | null>(null)
  const [best, setBest] = useState<number | null>(() => getBest('spot'))
  const [record, setRecord] = useState(false)
  const [final, setFinal] = useState<number | null>(null)
  const all = found.length === cfg.diffs.length
  const clock = useStopwatch(dims !== null && !all)

  // time stops when the last difference is found. keep it as the best if it beats the old one
  useEffect(() => {
    if (!all) return
    const t = clock.elapsed()
    setFinal(t)
    setRecord(saveBest('spot', t))
    setBest(getBest('spot'))
  }, [all])

  useEffect(() => {
    let live = true
    loadImage(cfg.img).then((img) => {
      if (!live || !a.current || !b.current) return
      const h = Math.round((W * img.naturalHeight) / img.naturalWidth)
      for (const cv of [a.current, b.current]) { cv.width = W; cv.height = h }
      a.current.getContext('2d')!.drawImage(img, 0, 0, W, h)
      altered(b.current.getContext('2d')!, img, W, h, cfg.diffs)
      setDims({ w: W, h })
    })
    return () => { live = false }
  }, [cfg])

  const press = (e: React.MouseEvent<HTMLDivElement>, side: 'a' | 'b') => {
    if (!dims || found.length === cfg.diffs.length) return
    const box = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - box.left) / box.width
    const ny = (e.clientY - box.top) / box.height
    const hit = cfg.diffs.findIndex((d, i) => !found.includes(i) && Math.hypot((nx - d.x) * dims.w, (ny - d.y) * dims.h) <= d.r * dims.w * 1.5)
    if (hit >= 0) setFound((f) => [...f, hit])
    else {
      setMisses((m) => m + 1)
      setFlash({ x: nx, y: ny, side })
      setTimeout(() => setFlash(null), 450)
    }
  }
  // a hint costs 10 seconds
  const hint = () => {
    const i = cfg.diffs.findIndex((_, k) => !found.includes(k))
    if (i >= 0) {
      setFound((f) => [...f, i])
      clock.addPenalty(10)
    }
  }
  const marks = (side: 'a' | 'b') => (
    <>
      {found.map((i) => (
        <span key={i} className="ring" style={{ left: `${cfg.diffs[i].x * 100}%`, top: `${cfg.diffs[i].y * 100}%`, width: `${cfg.diffs[i].r * 2 * 130}%`, aspectRatio: '1' }} />
      ))}
      {flash && flash.side === side && <span className="miss" style={{ left: `${flash.x * 100}%`, top: `${flash.y * 100}%` }} />}
    </>
  )
  return (
    <div className="act">
      <p>{cfg.diffs.length} things are different in the picture on the right. Click on them, on either picture. The clock is running.</p>
      <TimerBadge seconds={clock.seconds} done={all} best={best} record={record} />
      <div className="spot">
        {(['a', 'b'] as const).map((s) => (
          <div key={s} className="spot-box" onClick={(e) => press(e, s)} role="presentation">
            <canvas ref={s === 'a' ? a : b} aria-label={s === 'a' ? 'Original picture' : 'Picture with differences'} />
            {marks(s)}
          </div>
        ))}
      </div>
      <div className="row">
        <span className="note" role="status">{all ? `All ${cfg.diffs.length} found in ${Math.floor(clock.seconds / 60)}:${String(clock.seconds % 60).padStart(2, '0')} with ${misses} wrong click${misses === 1 ? '' : 's'}.` : `${found.length} of ${cfg.diffs.length} found`}</span>
        {!all && <button type="button" className="btn btn-ghost" onClick={hint}>Show one (+10s)</button>}
      </div>
      <ScoreBox game="spot" seconds={final} />
    </div>
  )
}
