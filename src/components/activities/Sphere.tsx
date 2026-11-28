import { useEffect, useRef, useState } from 'react'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'

const COLORS = [
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Pine', c: '#1f6b4a' },
  { n: 'Midnight', c: '#1d3b73' },
  { n: 'Gold', c: '#c9a24a' },
  { n: 'Silver', c: '#aeb6bd' },
  { n: 'Ivory', c: '#eadfc6' },
]
const PATTERNS = ['None', 'Stripes', 'Dots', 'Stars', 'Snowflakes', 'Diamonds'] as const
const FINISH = ['Glossy', 'Matte', 'Glitter'] as const
type Pattern = (typeof PATTERNS)[number]
type Finish = (typeof FINISH)[number]

// lighten/darken a hex color, amt -1..1
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
function rng(seed: number) {
  let a = seed
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
}

export default function Sphere() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [color, setColor] = useState(COLORS[0].c)
  const [pattern, setPattern] = useState<Pattern>('Stars')
  const [finish, setFinish] = useState<Finish>('Glossy')
  const [name, setName] = useState('VIBE 2026')
  const [assets, setAssets] = useState<{ bg: HTMLImageElement; flakes: HTMLImageElement[] } | null>(null)

  useEffect(() => {
    let live = true
    Promise.all([
      loadImage('/img/hero.jpg'),
      document.fonts.load('600 40px "Fraunces Variable"'),
      ...['f01', 'f04', 'f08'].map((f) => loadImage(`/img/flakes/${f}.png`)),
    ]).then(([bg, , ...fl]) => live && setAssets({ bg: bg as HTMLImageElement, flakes: fl as HTMLImageElement[] }))
    return () => { live = false }
  }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !assets) return
    const ctx = cv.getContext('2d')!
    const W = cv.width
    const H = cv.height
    const cx = W / 2
    const cy = 420
    const R = 205

    // backdrop: the real snowy firs, darkened so the ornament pops
    drawCover(ctx, assets.bg, 0, 0, W, H)
    ctx.fillStyle = 'rgba(8,22,16,0.55)'
    ctx.fillRect(0, 0, W, H)

    // string
    ctx.strokeStyle = '#d9c68f'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(cx, 0)
    ctx.lineTo(cx, cy - R - 60)
    ctx.stroke()

    // soft shadow under the ball
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.filter = 'blur(14px)'
    ctx.beginPath()
    ctx.ellipse(cx + 14, cy + R + 22, R * 0.78, 20, 0, 0, 6.283)
    ctx.fill()
    ctx.restore()

    // ball body + pattern, clipped to the circle
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, 6.283)
    ctx.clip()
    let g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R * 1.05)
    g.addColorStop(0, shade(color, 0.35))
    g.addColorStop(0.55, color)
    g.addColorStop(1, shade(color, -0.55))
    ctx.fillStyle = g
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2)

    const ink = shade(color, color === '#eadfc6' || color === '#aeb6bd' || color === '#c9a24a' ? -0.55 : 0.75)
    ctx.fillStyle = ink
    ctx.strokeStyle = ink
    ctx.globalAlpha = 0.9
    if (pattern === 'Stripes') {
      for (let k = -6; k <= 6; k++) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(-0.35)
        ctx.fillRect(k * 56 - 10, -R * 1.4, 20, R * 2.8)
        ctx.restore()
      }
    } else if (pattern === 'Dots') {
      for (let r = -4; r <= 4; r++)
        for (let c = -4; c <= 4; c++) {
          ctx.beginPath()
          ctx.arc(cx + c * 58 + (r % 2 ? 29 : 0), cy + r * 50, 10, 0, 6.283)
          ctx.fill()
        }
    } else if (pattern === 'Stars') {
      const star = (x: number, y: number, s: number) => {
        ctx.beginPath()
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 ? s * 0.45 : s
          const a = (i * Math.PI) / 5 - Math.PI / 2
          ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        }
        ctx.closePath()
        ctx.fill()
      }
      for (let r = -3; r <= 3; r++)
        for (let c = -3; c <= 3; c++) star(cx + c * 78 + (r % 2 ? 39 : 0), cy + r * 68, 16)
    } else if (pattern === 'Snowflakes') {
      ctx.globalAlpha = 0.85
      ctx.globalCompositeOperation = 'screen'
      const pts: [number, number, number, number][] = [[-70, -60, 110, 0], [75, -10, 80, 1], [-40, 85, 95, 2], [100, 100, 60, 0], [-120, 20, 55, 1], [10, -140, 60, 2]]
      for (const [dx, dy, s, k] of pts) ctx.drawImage(assets.flakes[k], cx + dx - s / 2, cy + dy - s / 2, s, s)
      ctx.globalCompositeOperation = 'source-over'
    } else if (pattern === 'Diamonds') {
      ctx.lineWidth = 3
      for (let r = -5; r <= 5; r++)
        for (let c = -5; c <= 5; c++) {
          const x = cx + c * 60 + (r % 2 ? 30 : 0)
          const y = cy + r * 52
          ctx.beginPath()
          ctx.moveTo(x, y - 22); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 22); ctx.lineTo(x - 18, y); ctx.closePath()
          ctx.stroke()
        }
    }
    ctx.globalAlpha = 1

    if (finish === 'Glitter') {
      const rnd = rng(7)
      for (let i = 0; i < 900; i++) {
        const a = rnd() * 6.283
        const d = Math.sqrt(rnd()) * R
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(255,240,180,0.8)'
        ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * 2.2, 1 + rnd() * 2.2)
      }
    }

    // name band
    if (name.trim()) {
      ctx.fillStyle = 'rgba(0,0,0,0.0)'
      ctx.font = '600 44px "Fraunces Variable", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 8
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'
      ctx.strokeText(name.trim().slice(0, 18), cx, cy + 10)
      ctx.fillStyle = '#fff7e0'
      ctx.fillText(name.trim().slice(0, 18), cx, cy + 10)
    }

    // light: edge darkening + glossy window + rim
    g = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, R)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.5)')
    ctx.fillStyle = g
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
    if (finish !== 'Matte') {
      ctx.save()
      ctx.filter = 'blur(6px)'
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.beginPath()
      ctx.ellipse(cx - R * 0.38, cy - R * 0.5, R * 0.3, R * 0.17, -0.7, 0, 6.283)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.beginPath()
      ctx.arc(cx + R * 0.45, cy + R * 0.5, 7, 0, 6.283)
      ctx.fill()
    }
    ctx.restore()

    // cap + hook
    const capGrad = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0)
    capGrad.addColorStop(0, '#8a6a22'); capGrad.addColorStop(0.45, '#f1d98a'); capGrad.addColorStop(1, '#7a5a1c')
    ctx.fillStyle = capGrad
    ctx.fillRect(cx - 36, cy - R - 44, 72, 34)
    ctx.fillStyle = '#c9a24a'
    ctx.fillRect(cx - 44, cy - R - 16, 88, 14)
    ctx.strokeStyle = '#f1d98a'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(cx, cy - R - 56, 14, 0, 6.283)
    ctx.stroke()
  }, [assets, color, pattern, finish, name])

  return (
    <div className="act">
      <p>Design your own ornament, then save it as a picture.</p>
      <canvas ref={ref} width={600} height={700} className="art-canvas" aria-label="Your ornament" />
      <div className="ctl">
        <fieldset>
          <legend>Color</legend>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c.c} type="button" className={`sw${color === c.c ? ' on' : ''}`} style={{ background: c.c }} aria-label={c.n} aria-pressed={color === c.c} onClick={() => setColor(c.c)} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Pattern</legend>
          <div className="chips">
            {PATTERNS.map((p) => (
              <button key={p} type="button" className={`chip${pattern === p ? ' on' : ''}`} aria-pressed={pattern === p} onClick={() => setPattern(p)}>{p}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Finish</legend>
          <div className="chips">
            {FINISH.map((p) => (
              <button key={p} type="button" className={`chip${finish === p ? ' on' : ''}`} aria-pressed={finish === p} onClick={() => setFinish(p)}>{p}</button>
            ))}
          </div>
        </fieldset>
        <label className="lbl">
          Text on the ornament
          <input className="field" value={name} maxLength={18} onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="button" className="btn" onClick={() => ref.current && download(ref.current, 'vibe-ornament.png')}>Save picture</button>
      </div>
    </div>
  )
}
