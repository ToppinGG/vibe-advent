import { useEffect, useRef, useState } from 'react'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'

const HATS = ['None', 'Top hat', 'Beanie', 'Santa hat'] as const
const SCARVES = [
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Pine', c: '#1f6b4a' },
  { n: 'Blue', c: '#2f5fa8' },
  { n: 'Gold', c: '#c9a24a' },
  { n: 'None', c: '' },
]
type Hat = (typeof HATS)[number]

function rng(seed: number) {
  let a = seed
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
}

export default function Snowman() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [hat, setHat] = useState<Hat>('Top hat')
  const [scarf, setScarf] = useState(SCARVES[0].c)
  const [carrot, setCarrot] = useState(true)
  const [arms, setArms] = useState(true)
  const [name, setName] = useState('')
  const [bg, setBg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    let live = true
    loadImage('/img/sky.jpg').then((i) => live && setBg(i))
    return () => { live = false }
  }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !bg) return
    const ctx = cv.getContext('2d')!
    const W = cv.width
    const H = cv.height
    drawCover(ctx, bg, 0, 0, W, H)

    // snowy ground
    let g = ctx.createLinearGradient(0, H * 0.72, 0, H)
    g.addColorStop(0, '#e9f0f7')
    g.addColorStop(1, '#c4d3e3')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, H * 0.78)
    ctx.bezierCurveTo(W * 0.25, H * 0.7, W * 0.7, H * 0.82, W, H * 0.74)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.fill()

    const cx = W / 2
    const balls: [number, number, number][] = [[cx, H * 0.8, 150], [cx, H * 0.56, 112], [cx, H * 0.38, 80]]
    // shadow
    ctx.save()
    ctx.filter = 'blur(12px)'
    ctx.fillStyle = 'rgba(40,60,90,0.35)'
    ctx.beginPath()
    ctx.ellipse(cx + 22, H * 0.8 + 140, 170, 26, 0, 0, 6.283)
    ctx.fill()
    ctx.restore()

    // arms first so the body overlaps them
    if (arms) {
      ctx.strokeStyle = '#4a3220'
      ctx.lineCap = 'round'
      ctx.lineWidth = 9
      for (const s of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(cx + s * 100, balls[1][1] - 10)
        ctx.quadraticCurveTo(cx + s * 190, balls[1][1] - 40, cx + s * 245, balls[1][1] - 105)
        ctx.stroke()
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(cx + s * 205, balls[1][1] - 52)
        ctx.lineTo(cx + s * 245, balls[1][1] - 40)
        ctx.moveTo(cx + s * 232, balls[1][1] - 80)
        ctx.lineTo(cx + s * 262, balls[1][1] - 92)
        ctx.stroke()
        ctx.lineWidth = 9
      }
    }

    const rnd = rng(11)
    for (const [x, y, r] of balls) {
      g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(0.6, '#e8eff7')
      g.addColorStop(1, '#a9bdd6')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 6.283)
      ctx.fill()
      // snow grain
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 6.283)
      ctx.clip()
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(120,150,190,0.18)'
        ctx.fillRect(x + (rnd() - 0.5) * r * 2, y + (rnd() - 0.5) * r * 2, 2 + rnd() * 2, 2 + rnd() * 2)
      }
      ctx.restore()
    }

    // scarf
    if (scarf) {
      const [x, y, r] = balls[2]
      ctx.fillStyle = scarf
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.78, r * 0.95, 20, 0, 0, 6.283)
      ctx.fill()
      ctx.fillRect(x + 20, y + r * 0.78, 34, 88)
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 20, y + r * 0.78 + 14 + k * 20, 34, 5)
    }

    // face
    const [hx, hy, hr] = balls[2]
    ctx.fillStyle = '#1a1a1a'
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(hx + s * hr * 0.32, hy - hr * 0.18, 8, 0, 6.283)
      ctx.fill()
    }
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      ctx.arc(hx + i * hr * 0.2, hy + hr * 0.32 + i * i * 3.2, 4.5, 0, 6.283)
      ctx.fill()
    }
    if (carrot) {
      ctx.fillStyle = '#e8741d'
      ctx.beginPath()
      ctx.moveTo(hx - 9, hy + 2)
      ctx.lineTo(hx + 78, hy + 16)
      ctx.lineTo(hx - 9, hy + 24)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      ctx.fillRect(hx + 18, hy + 8, 3, 12)
      ctx.fillRect(hx + 40, hy + 11, 3, 10)
    }
    // buttons
    ctx.fillStyle = '#1a1a1a'
    for (const dy of [-18, 14, 46]) {
      ctx.beginPath()
      ctx.arc(cx, balls[1][1] + dy, 9, 0, 6.283)
      ctx.fill()
    }

    // hats
    const top = hy - hr
    if (hat === 'Top hat') {
      ctx.fillStyle = '#16161a'
      ctx.fillRect(hx - 78, top + 18, 156, 14)
      ctx.fillRect(hx - 50, top - 78, 100, 100)
      ctx.fillStyle = '#b3262d'
      ctx.fillRect(hx - 50, top - 6, 100, 14)
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fillRect(hx - 38, top - 74, 16, 90)
    } else if (hat === 'Beanie') {
      ctx.fillStyle = '#2f5fa8'
      ctx.beginPath()
      ctx.arc(hx, top + 40, 84, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#e9eef6'
      ctx.fillRect(hx - 86, top + 30, 172, 26)
      ctx.beginPath()
      ctx.arc(hx, top - 52, 20, 0, 6.283)
      ctx.fill()
    } else if (hat === 'Santa hat') {
      ctx.fillStyle = '#b3262d'
      ctx.beginPath()
      ctx.moveTo(hx - 82, top + 44)
      ctx.quadraticCurveTo(hx - 40, top - 100, hx + 100, top - 10)
      ctx.lineTo(hx + 82, top + 44)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f6f1e4'
      ctx.fillRect(hx - 90, top + 30, 180, 30)
      ctx.beginPath()
      ctx.arc(hx + 102, top - 4, 20, 0, 6.283)
      ctx.fill()
    }

    if (name.trim()) {
      ctx.font = '600 40px "Fraunces Variable", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 7
      ctx.strokeStyle = 'rgba(15,42,32,0.7)'
      ctx.strokeText(name.trim().slice(0, 20), W / 2, H - 28)
      ctx.fillStyle = '#fff7e0'
      ctx.fillText(name.trim().slice(0, 20), W / 2, H - 28)
    }
  }, [bg, hat, scarf, carrot, arms, name])

  return (
    <div className="act">
      <p>Build your own snowman, then save it as a picture.</p>
      <canvas ref={ref} width={640} height={760} className="art-canvas" aria-label="Your snowman" />
      <div className="ctl">
        <fieldset>
          <legend>Hat</legend>
          <div className="chips">
            {HATS.map((h) => <button key={h} type="button" className={`chip${hat === h ? ' on' : ''}`} aria-pressed={hat === h} onClick={() => setHat(h)}>{h}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Scarf</legend>
          <div className="chips">
            {SCARVES.map((s) => <button key={s.n} type="button" className={`chip${scarf === s.c ? ' on' : ''}`} aria-pressed={scarf === s.c} onClick={() => setScarf(s.c)}>{s.n}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Extras</legend>
          <div className="chips">
            <button type="button" className={`chip${carrot ? ' on' : ''}`} aria-pressed={carrot} onClick={() => setCarrot((v) => !v)}>Carrot nose</button>
            <button type="button" className={`chip${arms ? ' on' : ''}`} aria-pressed={arms} onClick={() => setArms((v) => !v)}>Twig arms</button>
          </div>
        </fieldset>
        <label className="lbl">
          Name your snowman
          <input className="field" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="Frosty" />
        </label>
        <button type="button" className="btn" onClick={() => ref.current && download(ref.current, 'vibe-snowman.png')}>Save picture</button>
      </div>
    </div>
  )
}
