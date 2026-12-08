import { useEffect, useRef, useState } from 'react'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'

// ok so the ornament is drawn in local coords (origin = center of the body) so every shape,
// pattern and finish can ignore where it sits on the canvas
const COLORS = [
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Ruby', c: '#d6303f' },
  { n: 'Pine', c: '#1f6b4a' },
  { n: 'Emerald', c: '#18a06b' },
  { n: 'Teal', c: '#1b8a94' },
  { n: 'Sky', c: '#4b9fd8' },
  { n: 'Midnight', c: '#1d3b73' },
  { n: 'Plum', c: '#6b2f7a' },
  { n: 'Rose', c: '#d9738f' },
  { n: 'Copper', c: '#b8693a' },
  { n: 'Gold', c: '#c9a24a' },
  { n: 'Silver', c: '#aeb6bd' },
  { n: 'Ivory', c: '#eadfc6' },
  { n: 'Charcoal', c: '#2b2f36' },
]
const ACCENTS = [
  { n: 'Snow', c: '#fff7e0' },
  { n: 'Gold', c: '#e6c35a' },
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Pine', c: '#1f6b4a' },
  { n: 'Midnight', c: '#1d3b73' },
  { n: 'Rose', c: '#f08fa8' },
  { n: 'Mint', c: '#8fe0bd' },
  { n: 'Ink', c: '#16161a' },
]
const SHAPES = ['Round', 'Oval', 'Teardrop', 'Star', 'Heart', 'Diamond'] as const
const PATTERNS = ['None', 'Candy cane', 'Stripes', 'Dots', 'Stars', 'Snowflakes', 'Diamonds', 'Chevron', 'Plaid', 'Hearts', 'Holly', 'Trees', 'Swirls'] as const
const FINISH = ['Glossy', 'Matte', 'Glitter', 'Frosted', 'Metallic', 'Ombre'] as const
const CAPS = [
  { n: 'Gold', a: '#8a6a22', b: '#f1d98a', c: '#c9a24a' },
  { n: 'Silver', a: '#6c747c', b: '#eef2f5', c: '#aeb6bd' },
  { n: 'Copper', a: '#7a3d1c', b: '#f0b48a', c: '#b8693a' },
]
type Shape = (typeof SHAPES)[number]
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

// body outline per shape. returns the path and how far above the center the hanging point sits
function bodyPath(shape: Shape, R: number): { p: Path2D; top: number } {
  const p = new Path2D()
  if (shape === 'Round') {
    p.arc(0, 0, R, 0, 6.283)
    return { p, top: -R }
  }
  if (shape === 'Oval') {
    p.ellipse(0, 0, R * 0.82, R * 1.12, 0, 0, 6.283)
    return { p, top: -R * 1.12 }
  }
  if (shape === 'Teardrop') {
    p.moveTo(0, -R * 1.4)
    p.bezierCurveTo(R * 0.2, -R * 0.9, R, -R * 0.6, R, R * 0.15)
    p.bezierCurveTo(R, R * 0.7, R * 0.55, R * 1.05, 0, R * 1.05)
    p.bezierCurveTo(-R * 0.55, R * 1.05, -R, R * 0.7, -R, R * 0.15)
    p.bezierCurveTo(-R, -R * 0.6, -R * 0.2, -R * 0.9, 0, -R * 1.4)
    p.closePath()
    return { p, top: -R * 1.4 }
  }
  if (shape === 'Star') {
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? R * 0.6 : R * 1.3
      const a = (i * Math.PI) / 5 - Math.PI / 2
      p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + R * 0.08)
    }
    p.closePath()
    return { p, top: -R * 1.22 }
  }
  if (shape === 'Heart') {
    p.moveTo(0, R * 1.05)
    p.bezierCurveTo(-R * 0.2, R * 0.85, -R * 1.1, R * 0.35, -R * 1.1, -R * 0.3)
    p.bezierCurveTo(-R * 1.1, -R * 0.85, -R * 0.35, -R * 1.0, 0, -R * 0.5)
    p.bezierCurveTo(R * 0.35, -R * 1.0, R * 1.1, -R * 0.85, R * 1.1, -R * 0.3)
    p.bezierCurveTo(R * 1.1, R * 0.35, R * 0.2, R * 0.85, 0, R * 1.05)
    p.closePath()
    return { p, top: -R * 0.52 }
  }
  p.moveTo(0, -R * 1.35)
  p.lineTo(R * 0.8, 0)
  p.lineTo(0, R * 1.35)
  p.lineTo(-R * 0.8, 0)
  p.closePath()
  return { p, top: -R * 1.35 }
}

function starAt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? s * 0.45 : s
    const a = (i * Math.PI) / 5 - Math.PI / 2
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}
function heartAt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.9)
  ctx.bezierCurveTo(x - s * 0.2, y + s * 0.7, x - s, y + s * 0.3, x - s, y - s * 0.25)
  ctx.bezierCurveTo(x - s, y - s * 0.75, x - s * 0.3, y - s * 0.85, x, y - s * 0.4)
  ctx.bezierCurveTo(x + s * 0.3, y - s * 0.85, x + s, y - s * 0.75, x + s, y - s * 0.25)
  ctx.bezierCurveTo(x + s, y + s * 0.3, x + s * 0.2, y + s * 0.7, x, y + s * 0.9)
  ctx.fill()
}
function treeAt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  for (let k = 0; k < 3; k++) {
    const w = s * (1 - k * 0.22)
    const ty = y - s + k * s * 0.55
    ctx.beginPath()
    ctx.moveTo(x, ty)
    ctx.lineTo(x + w * 0.7, ty + s * 0.8)
    ctx.lineTo(x - w * 0.7, ty + s * 0.8)
    ctx.closePath()
    ctx.fill()
  }
  ctx.fillRect(x - s * 0.1, y + s * 0.7, s * 0.2, s * 0.35)
}
function hollyAt(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, leaf: string, berry: string) {
  ctx.fillStyle = leaf
  for (const d of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(x + d * s * 0.5, y, s * 0.62, s * 0.26, d * 0.5, 0, 6.283)
    ctx.fill()
  }
  ctx.fillStyle = berry
  for (const [dx, dy] of [[-0.18, 0.18], [0.18, 0.2], [0, 0.42]] as const) {
    ctx.beginPath()
    ctx.arc(x + dx * s, y + dy * s, s * 0.17, 0, 6.283)
    ctx.fill()
  }
}

export default function Sphere() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [color, setColor] = useState(COLORS[0].c)
  const [accent, setAccent] = useState(ACCENTS[0].c)
  const [shape, setShape] = useState<Shape>('Round')
  const [pattern, setPattern] = useState<Pattern>('Stars')
  const [finish, setFinish] = useState<Finish>('Glossy')
  const [cap, setCap] = useState(CAPS[0])
  const [bow, setBow] = useState(false)
  const [band, setBand] = useState(false)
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
    const cy = 430
    const R = 170
    const { p: body, top } = bodyPath(shape, R)

    // backdrop: the real snowy firs, darkened so the ornament pops
    drawCover(ctx, assets.bg, 0, 0, W, H)
    ctx.fillStyle = 'rgba(8,22,16,0.55)'
    ctx.fillRect(0, 0, W, H)

    // string
    ctx.strokeStyle = '#d9c68f'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(cx, 0)
    ctx.lineTo(cx, cy + top - 64)
    ctx.stroke()

    ctx.save()
    ctx.translate(cx, cy)

    // soft shadow under the ornament
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.35)'
    ctx.filter = 'blur(14px)'
    ctx.beginPath()
    ctx.ellipse(14, R * 1.3, R * 0.7, 18, 0, 0, 6.283)
    ctx.fill()
    ctx.restore()

    // body, clipped to its outline
    ctx.save()
    ctx.clip(body)
    let g: CanvasGradient
    if (finish === 'Ombre') {
      g = ctx.createLinearGradient(0, -R * 1.4, 0, R * 1.2)
      g.addColorStop(0, shade(color, 0.15))
      g.addColorStop(1, accent)
    } else if (finish === 'Metallic') {
      g = ctx.createLinearGradient(-R, -R, R, R)
      g.addColorStop(0, shade(color, 0.55))
      g.addColorStop(0.3, shade(color, -0.25))
      g.addColorStop(0.5, shade(color, 0.7))
      g.addColorStop(0.75, shade(color, -0.4))
      g.addColorStop(1, shade(color, 0.2))
    } else {
      g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.2)
      g.addColorStop(0, shade(color, 0.35))
      g.addColorStop(0.55, color)
      g.addColorStop(1, shade(color, -0.55))
    }
    ctx.fillStyle = g
    ctx.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2)

    // pattern
    ctx.fillStyle = accent
    ctx.strokeStyle = accent
    ctx.globalAlpha = 0.92
    if (pattern === 'Stripes') {
      for (let k = -8; k <= 8; k++) {
        ctx.save()
        ctx.rotate(-0.35)
        ctx.fillRect(k * 56 - 10, -R * 1.9, 20, R * 3.8)
        ctx.restore()
      }
    } else if (pattern === 'Candy cane') {
      ctx.save()
      ctx.rotate(-0.7)
      for (let k = -8; k <= 8; k++) ctx.fillRect(k * 64 - 16, -R * 2, 32, R * 4)
      ctx.restore()
    } else if (pattern === 'Dots') {
      for (let r = -5; r <= 5; r++)
        for (let c = -5; c <= 5; c++) {
          ctx.beginPath()
          ctx.arc(c * 58 + (r % 2 ? 29 : 0), r * 50, 10, 0, 6.283)
          ctx.fill()
        }
    } else if (pattern === 'Stars') {
      for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) starAt(ctx, c * 78 + (r % 2 ? 39 : 0), r * 68, 16)
    } else if (pattern === 'Hearts') {
      for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) heartAt(ctx, c * 74 + (r % 2 ? 37 : 0), r * 64, 15)
    } else if (pattern === 'Trees') {
      for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) treeAt(ctx, c * 84 + (r % 2 ? 42 : 0), r * 84, 24)
    } else if (pattern === 'Holly') {
      for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) hollyAt(ctx, c * 90 + (r % 2 ? 45 : 0), r * 80, 26, accent, '#d6303f')
    } else if (pattern === 'Snowflakes') {
      ctx.globalAlpha = 0.85
      ctx.globalCompositeOperation = 'screen'
      const pts: [number, number, number, number][] = [[-70, -60, 110, 0], [75, -10, 80, 1], [-40, 85, 95, 2], [100, 100, 60, 0], [-120, 20, 55, 1], [10, -140, 60, 2]]
      for (const [dx, dy, s, k] of pts) ctx.drawImage(assets.flakes[k], dx - s / 2, dy - s / 2, s, s)
      ctx.globalCompositeOperation = 'source-over'
    } else if (pattern === 'Diamonds') {
      ctx.lineWidth = 3
      for (let r = -6; r <= 6; r++)
        for (let c = -6; c <= 6; c++) {
          const x = c * 60 + (r % 2 ? 30 : 0)
          const y = r * 52
          ctx.beginPath()
          ctx.moveTo(x, y - 22); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 22); ctx.lineTo(x - 18, y); ctx.closePath()
          ctx.stroke()
        }
    } else if (pattern === 'Chevron') {
      ctx.lineWidth = 16
      ctx.lineJoin = 'miter'
      for (let k = -8; k <= 8; k++) {
        ctx.beginPath()
        ctx.moveTo(-R * 1.5, k * 46 - 50)
        ctx.lineTo(0, k * 46 + 10)
        ctx.lineTo(R * 1.5, k * 46 - 50)
        ctx.stroke()
      }
    } else if (pattern === 'Plaid') {
      ctx.globalAlpha = 0.5
      for (let k = -4; k <= 4; k++) {
        ctx.fillRect(k * 70 - 14, -R * 1.6, 28, R * 3.2)
        ctx.fillRect(-R * 1.6, k * 70 - 14, R * 3.2, 28)
      }
      ctx.globalAlpha = 0.9
      ctx.lineWidth = 3
      for (let k = -4; k <= 4; k++) {
        ctx.beginPath(); ctx.moveTo(k * 70 + 26, -R * 1.6); ctx.lineTo(k * 70 + 26, R * 1.6); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(-R * 1.6, k * 70 + 26); ctx.lineTo(R * 1.6, k * 70 + 26); ctx.stroke()
      }
    } else if (pattern === 'Swirls') {
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      for (let r = -3; r <= 3; r++)
        for (let c = -3; c <= 3; c++) {
          const x = c * 100 + (r % 2 ? 50 : 0)
          const y = r * 86
          ctx.beginPath()
          ctx.arc(x, y, 26, 0.3, 4.6)
          ctx.arc(x + 10, y + 4, 12, 4.6, 7.4)
          ctx.stroke()
        }
    }
    ctx.globalAlpha = 1

    // finishes that live on the surface
    if (finish === 'Glitter') {
      const rnd = rng(7)
      for (let i = 0; i < 1100; i++) {
        const a = rnd() * 6.283
        const d = Math.sqrt(rnd()) * R * 1.3
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(255,240,180,0.8)'
        ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1 + rnd() * 2.2, 1 + rnd() * 2.2)
      }
    } else if (finish === 'Frosted') {
      const rnd = rng(21)
      for (let i = 0; i < 1400; i++) {
        const y = R * 1.2 - Math.pow(rnd(), 2.2) * R * 1.4
        ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`
        ctx.fillRect((rnd() - 0.5) * R * 2.4, y, 1 + rnd() * 2.6, 1 + rnd() * 2.6)
      }
      const fg = ctx.createLinearGradient(0, R * 0.3, 0, R * 1.3)
      fg.addColorStop(0, 'rgba(255,255,255,0)')
      fg.addColorStop(1, 'rgba(255,255,255,0.45)')
      ctx.fillStyle = fg
      ctx.fillRect(-R * 1.4, 0, R * 2.8, R * 1.5)
    }

    // optional band with the text on it
    if (band) {
      ctx.fillStyle = accent
      ctx.fillRect(-R * 1.5, -28, R * 3, 76)
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(-R * 1.5, -28, R * 3, 5)
      ctx.fillRect(-R * 1.5, 43, R * 3, 5)
    }

    // text
    if (name.trim()) {
      ctx.font = '600 44px "Fraunces Variable", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const t = name.trim().slice(0, 18)
      if (band) {
        ctx.fillStyle = accent === '#fff7e0' || accent === '#e6c35a' || accent === '#8fe0bd' ? '#1a1a1a' : '#fff7e0'
        ctx.fillText(t, 0, 12)
      } else {
        ctx.lineWidth = 8
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'
        ctx.strokeText(t, 0, 10)
        ctx.fillStyle = '#fff7e0'
        ctx.fillText(t, 0, 10)
      }
    }

    // light: edge darkening + glossy window
    g = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 1.35)
    g.addColorStop(0, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(0,0,0,0.5)')
    ctx.fillStyle = g
    ctx.fillRect(-R * 1.6, -R * 1.6, R * 3.2, R * 3.2)
    if (shape === 'Diamond' || shape === 'Star') {
      // facets so the sharp shapes read as cut glass
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'
      ctx.lineWidth = 2
      const pts: [number, number][] = shape === 'Diamond' ? [[0, -R * 1.35], [R * 0.8, 0], [0, R * 1.35], [-R * 0.8, 0]] : Array.from({ length: 5 }, (_, i) => [Math.cos((i * 2 * Math.PI) / 5 - Math.PI / 2) * R * 1.3, Math.sin((i * 2 * Math.PI) / 5 - Math.PI / 2) * R * 1.3 + R * 0.08] as [number, number])
      for (const [x, y] of pts) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke() }
      if (shape === 'Diamond') { ctx.beginPath(); ctx.moveTo(-R * 0.8, 0); ctx.lineTo(R * 0.8, 0); ctx.stroke() }
    }
    if (finish !== 'Matte') {
      ctx.save()
      ctx.filter = 'blur(6px)'
      ctx.fillStyle = 'rgba(255,255,255,0.55)'
      ctx.beginPath()
      ctx.ellipse(-R * 0.38, -R * 0.5, R * 0.3, R * 0.17, -0.7, 0, 6.283)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = 'rgba(255,255,255,0.8)'
      ctx.beginPath()
      ctx.arc(R * 0.45, R * 0.5, 7, 0, 6.283)
      ctx.fill()
    }
    ctx.restore() // end clip

    // cap + hook
    const cg = ctx.createLinearGradient(-40, 0, 40, 0)
    cg.addColorStop(0, cap.a); cg.addColorStop(0.45, cap.b); cg.addColorStop(1, cap.a)
    ctx.fillStyle = cg
    ctx.fillRect(-36, top - 40, 72, 34)
    ctx.fillStyle = cap.c
    ctx.fillRect(-44, top - 12, 88, 14)
    ctx.strokeStyle = cap.b
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, top - 52, 14, 0, 6.283)
    ctx.stroke()

    // bow on the cap
    if (bow) {
      const by = top - 14
      ctx.fillStyle = '#b3262d'
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(0, by)
        ctx.bezierCurveTo(s * 40, by - 52, s * 96, by - 40, s * 88, by + 4)
        ctx.bezierCurveTo(s * 80, by + 36, s * 30, by + 20, 0, by)
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0, by + 4)
        ctx.lineTo(s * 28, by + 62)
        ctx.lineTo(s * 8, by + 58)
        ctx.lineTo(s * -6, by + 20)
        ctx.fill()
      }
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.beginPath(); ctx.arc(0, by, 15, 0, 6.283); ctx.fill()
      ctx.fillStyle = '#d6303f'
      ctx.beginPath(); ctx.arc(0, by, 13, 0, 6.283); ctx.fill()
    }
    ctx.restore()
  }, [assets, color, accent, shape, pattern, finish, cap, bow, band, name])

  return (
    <div className="act">
      <p>Design your own ornament, then save it as a picture.</p>
      <canvas ref={ref} width={600} height={720} className="art-canvas" aria-label="Your ornament" />
      <div className="ctl">
        <fieldset>
          <legend>Shape</legend>
          <div className="chips">
            {SHAPES.map((s) => <button key={s} type="button" className={`chip${shape === s ? ' on' : ''}`} aria-pressed={shape === s} onClick={() => setShape(s)}>{s}</button>)}
          </div>
        </fieldset>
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
            {PATTERNS.map((p) => <button key={p} type="button" className={`chip${pattern === p ? ' on' : ''}`} aria-pressed={pattern === p} onClick={() => setPattern(p)}>{p}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Pattern color</legend>
          <div className="swatches">
            {ACCENTS.map((c) => (
              <button key={c.c} type="button" className={`sw${accent === c.c ? ' on' : ''}`} style={{ background: c.c }} aria-label={c.n} aria-pressed={accent === c.c} onClick={() => setAccent(c.c)} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Finish</legend>
          <div className="chips">
            {FINISH.map((p) => <button key={p} type="button" className={`chip${finish === p ? ' on' : ''}`} aria-pressed={finish === p} onClick={() => setFinish(p)}>{p}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Cap and extras</legend>
          <div className="chips">
            {CAPS.map((c) => <button key={c.n} type="button" className={`chip${cap.n === c.n ? ' on' : ''}`} aria-pressed={cap.n === c.n} onClick={() => setCap(c)}>{c.n} cap</button>)}
            <button type="button" className={`chip${bow ? ' on' : ''}`} aria-pressed={bow} onClick={() => setBow((v) => !v)}>Bow</button>
            <button type="button" className={`chip${band ? ' on' : ''}`} aria-pressed={band} onClick={() => setBand((v) => !v)}>Name band</button>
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
