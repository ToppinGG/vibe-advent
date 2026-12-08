import { useEffect, useRef, useState } from 'react'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'

// ok so everything is drawn on one canvas with helpers. light comes from the upper left,
// every ball gets a cool blue shadow on the right and the upper ball casts a shadow on the lower one
const HATS = ['None', 'Top hat', 'Beanie', 'Santa hat', 'Antlers', 'Earmuffs'] as const
const ARMS = ['None', 'Down', 'Up', 'Wave'] as const
const EYES = ['Coal', 'Happy', 'Sleepy'] as const
const HOLD = ['None', 'Candy cane', 'Gift'] as const
const BUTTONS = [
  { n: 'Coal', c: '#1c1c20' },
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Gold', c: '#d9b04a' },
  { n: 'Pine', c: '#1f6b4a' },
]
const COLORS = [
  { n: 'Cranberry', c: '#b3262d' },
  { n: 'Pine', c: '#1f6b4a' },
  { n: 'Blue', c: '#2f5fa8' },
  { n: 'Gold', c: '#d9a93a' },
  { n: 'Plum', c: '#6b2f7a' },
  { n: 'Teal', c: '#1b8a94' },
]
type Hat = (typeof HATS)[number]
type Arms = (typeof ARMS)[number]
type Eyes = (typeof EYES)[number]
type Hold = (typeof HOLD)[number]
type Pt = { x: number; y: number }

function rng(seed: number) {
  let a = seed
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
}
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}

// sample a quadratic curve into points
function quad(a: Pt, c: Pt, b: Pt, n = 16): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y })
  }
  return out
}
// a stroke that gets thinner along its length (twigs, antlers)
function limb(ctx: CanvasRenderingContext2D, pts: Pt[], w0: number, w1: number, color: string) {
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.lineWidth = w0 + ((w1 - w0) * i) / (pts.length - 1)
    ctx.beginPath()
    ctx.moveTo(pts[i].x, pts[i].y)
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y)
    ctx.stroke()
  }
}

function ball(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.38, r * 0.08, x + r * 0.05, y + r * 0.05, r * 1.08)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.45, '#f1f6fc')
  g.addColorStop(0.8, '#c3d3e8')
  g.addColorStop(1, '#8da6c9')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 6.283)
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 6.283)
  ctx.clip()
  // cool rim on the shadow side
  const rim = ctx.createRadialGradient(x - r * 0.5, y - r * 0.4, r * 0.7, x, y, r)
  rim.addColorStop(0, 'rgba(120,150,200,0)')
  rim.addColorStop(1, 'rgba(100,130,190,0.35)')
  ctx.fillStyle = rim
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
  // snow grain
  const rnd = rng(seed)
  for (let i = 0; i < 160; i++) {
    const a = rnd() * 6.283
    const d = Math.sqrt(rnd()) * r
    ctx.fillStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.75)' : 'rgba(110,140,190,0.16)'
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.5 + rnd() * 2, 1.5 + rnd() * 2)
  }
  ctx.restore()
}
// soft shadow cast on the ball below
function contact(ctx: CanvasRenderingContext2D, x: number, y: number, rw: number) {
  ctx.save()
  ctx.filter = 'blur(9px)'
  ctx.fillStyle = 'rgba(70,95,140,0.45)'
  ctx.beginPath()
  ctx.ellipse(x, y, rw, rw * 0.22, 0, 0, 6.283)
  ctx.fill()
  ctx.restore()
}

function pompom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const rnd = rng(5)
  ctx.fillStyle = color
  for (let i = 0; i < 14; i++) {
    const a = rnd() * 6.283
    ctx.beginPath()
    ctx.arc(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * 0.62, 0, 6.283)
    ctx.fill()
  }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r * 1.1)
  g.addColorStop(0, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(0,0,0,0.12)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r * 1.05, 0, 6.283)
  ctx.fill()
}

export default function Snowman() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [hat, setHat] = useState<Hat>('Top hat')
  const [hatColor, setHatColor] = useState(COLORS[0].c)
  const [scarf, setScarf] = useState<string>(COLORS[0].c)
  const [striped, setStriped] = useState(true)
  const [arms, setArms] = useState<Arms>('Wave')
  const [eyes, setEyes] = useState<Eyes>('Coal')
  const [buttons, setButtons] = useState(BUTTONS[0].c)
  const [hold, setHold] = useState<Hold>('None')
  const [carrot, setCarrot] = useState(true)
  const [cheeks, setCheeks] = useState(true)
  const [glasses, setGlasses] = useState(false)
  const [name, setName] = useState('')
  const [bg, setBg] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    let live = true
    Promise.all([loadImage('/img/sky.jpg'), document.fonts.load('600 40px "Fraunces Variable"')]).then(([i]) => live && setBg(i))
    return () => { live = false }
  }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !bg) return
    const ctx = cv.getContext('2d')!
    const W = cv.width
    const H = cv.height
    const cx = W / 2
    ctx.clearRect(0, 0, W, H)
    ctx.setLineDash([])
    drawCover(ctx, bg, 0, 0, W, H)
    // keep the sky a bit calmer so the white snowman pops
    ctx.fillStyle = 'rgba(10,25,50,0.25)'
    ctx.fillRect(0, 0, W, H)

    // ground: back hill + front hill, both with a cool shadow side and sparkle
    const hill = (y0: number, c1: string, c2: string, k: number) => {
      const g = ctx.createLinearGradient(0, y0, 0, H)
      g.addColorStop(0, c1)
      g.addColorStop(1, c2)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, y0 + 20)
      ctx.bezierCurveTo(W * 0.25, y0 - 40 * k, W * 0.7, y0 + 50 * k, W, y0 - 10)
      ctx.lineTo(W, H)
      ctx.lineTo(0, H)
      ctx.fill()
    }
    hill(H * 0.7, '#dfe9f4', '#b9cbe0', 1)
    hill(H * 0.8, '#f2f7fc', '#cddcec', -1)
    const rnd = rng(3)
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.5})`
      const s = 1 + rnd() * 2.4
      ctx.fillRect(rnd() * W, H * 0.74 + rnd() * H * 0.26, s, s)
    }

    // body geometry
    const br = 150
    const mr = 108
    const hr = 80
    const by = H * 0.775
    const my = by - br * 0.92 - mr * 0.5
    const hy = my - mr * 0.88 - hr * 0.48
    const hx = cx

    // ground shadow
    ctx.save()
    ctx.filter = 'blur(12px)'
    ctx.fillStyle = 'rgba(55,80,125,0.4)'
    ctx.beginPath()
    ctx.ellipse(cx + 30, by + br * 0.92, br * 1.15, 26, 0, 0, 6.283)
    ctx.fill()
    ctx.restore()

    // arms go behind the body
    const shoulders = [-1, 1].map((s) => ({ s, p: { x: cx + s * mr * 0.86, y: my - mr * 0.05 } }))
    const poses: Record<Arms, [number[], number[]][]> = {
      None: [],
      Down: [[[70, 30], [150, 105]], [[70, 30], [150, 105]]],
      Up: [[[70, -20], [150, -125]], [[70, -20], [150, -125]]],
      Wave: [[[70, 30], [150, 105]], [[80, -30], [160, -135]]],
    }
    const hands: Pt[] = []
    poses[arms].forEach((pose, i) => {
      const { s, p } = shoulders[i]
      const end = { x: p.x + s * pose[1][0], y: p.y + pose[1][1] }
      const ctrl = { x: p.x + s * pose[0][0], y: p.y + pose[0][1] }
      const pts = quad(p, ctrl, end)
      limb(ctx, pts, 11, 5, '#4a3220')
      ctx.globalAlpha = 0.35
      limb(ctx, pts.map((q) => ({ x: q.x - 1.5, y: q.y - 1.5 })), 3.5, 1.5, '#a07a50')
      ctx.globalAlpha = 1
      // little twigs
      for (const [t, dir, len] of [[0.58, -1, 40], [0.82, 1, 30]] as const) {
        const q = pts[Math.round(t * (pts.length - 1))]
        const d = end.y < p.y ? -1 : 1
        const tip = { x: q.x + s * len * 0.8, y: q.y + d * len * 0.55 * dir * -1 + (dir > 0 ? 0 : -len * 0.3) }
        limb(ctx, [q, { x: (q.x + tip.x) / 2, y: (q.y + tip.y) / 2 - 3 }, tip], 5, 2, '#4a3220')
      }
      hands.push(end)
    })

    // the three balls, bottom to top, each shadowing the one under it
    ball(ctx, cx, by, br, 11)
    contact(ctx, cx, my + mr * 0.9, mr * 0.78)
    ball(ctx, cx, my, mr, 22)
    contact(ctx, hx, hy + hr * 0.92, hr * 0.7)
    ball(ctx, hx, hy, hr, 33)

    // buttons
    for (const dy of [-34, 6, 46]) {
      const y = my + dy
      ctx.fillStyle = 'rgba(40,60,100,0.25)'
      ctx.beginPath(); ctx.arc(cx + 2, y + 3, 11, 0, 6.283); ctx.fill()
      ctx.fillStyle = buttons
      ctx.beginPath(); ctx.arc(cx, y, 10.5, 0, 6.283); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.beginPath(); ctx.arc(cx - 3.5, y - 4, 3, 0, 6.283); ctx.fill()
    }

    // face
    const ex = hr * 0.32
    const ey = hy - hr * 0.12
    if (cheeks) {
      for (const s of [-1, 1]) {
        const g = ctx.createRadialGradient(hx + s * hr * 0.55, hy + hr * 0.16, 1, hx + s * hr * 0.55, hy + hr * 0.16, 20)
        g.addColorStop(0, 'rgba(240,120,130,0.55)')
        g.addColorStop(1, 'rgba(240,120,130,0)')
        ctx.fillStyle = g
        ctx.fillRect(hx + s * hr * 0.55 - 22, hy + hr * 0.16 - 22, 44, 44)
      }
    }
    ctx.strokeStyle = '#1c1c20'
    ctx.fillStyle = '#1c1c20'
    for (const s of [-1, 1]) {
      const x = hx + s * ex
      if (eyes === 'Coal') {
        ctx.beginPath(); ctx.arc(x, ey, 8.5, 0, 6.283); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.8)'
        ctx.beginPath(); ctx.arc(x - 2.5, ey - 3, 2.6, 0, 6.283); ctx.fill()
        ctx.fillStyle = '#1c1c20'
      } else {
        ctx.lineWidth = 5
        ctx.lineCap = 'round'
        ctx.beginPath()
        if (eyes === 'Happy') ctx.arc(x, ey + 5, 9, Math.PI * 1.1, Math.PI * 1.9)
        else ctx.arc(x, ey - 4, 9, Math.PI * 0.12, Math.PI * 0.88)
        ctx.stroke()
      }
    }
    if (glasses) {
      ctx.lineWidth = 4
      ctx.strokeStyle = '#2b2b30'
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.arc(hx + s * ex, ey, 20, 0, 6.283); ctx.stroke()
        ctx.fillStyle = 'rgba(180,220,255,0.18)'
        ctx.fill()
      }
      ctx.beginPath(); ctx.moveTo(hx - ex + 20, ey); ctx.lineTo(hx + ex - 20, ey); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(hx - ex - 20, ey); ctx.lineTo(hx - hr * 0.9, ey - 4); ctx.moveTo(hx + ex + 20, ey); ctx.lineTo(hx + hr * 0.9, ey - 4); ctx.stroke()
    }
    // coal smile
    ctx.fillStyle = '#1c1c20'
    for (let t = -2; t <= 2; t++) {
      const k = t / 2
      ctx.beginPath()
      ctx.arc(hx + k * hr * 0.46, hy + hr * 0.46 - k * k * hr * 0.16, 4.8 - Math.abs(k) * 0.6, 0, 6.283)
      ctx.fill()
    }
    // nose
    if (carrot) {
      const ng = ctx.createLinearGradient(hx, hy, hx + 30, hy + 40)
      ng.addColorStop(0, '#ffa64d')
      ng.addColorStop(1, '#d9560f')
      ctx.fillStyle = ng
      ctx.beginPath()
      ctx.moveTo(hx - 9, hy + 2)
      ctx.quadraticCurveTo(hx - 12, hy + 14, hx + 4, hy + hr * 0.62)
      ctx.quadraticCurveTo(hx + 14, hy + 12, hx + 9, hy + 2)
      ctx.quadraticCurveTo(hx, hy - 3, hx - 9, hy + 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(120,40,0,0.35)'
      ctx.lineWidth = 1.6
      for (const k of [0.3, 0.52]) {
        ctx.beginPath()
        ctx.moveTo(hx - 8 + k * 6, hy + 8 + k * 32)
        ctx.lineTo(hx + 7 - k * 6, hy + 8 + k * 32)
        ctx.stroke()
      }
    } else {
      ctx.fillStyle = '#1c1c20'
      ctx.beginPath(); ctx.arc(hx, hy + 12, 6, 0, 6.283); ctx.fill()
    }

    // scarf: a wrapped band at the neck + knot + two tails
    const neckY = hy + hr * 0.82
    const bandW = hr * 0.88
    const c2 = shade(scarf, 0.7)
    const wrap = (lw: number, col: string, dash: number[]) => {
      ctx.setLineDash(dash)
      ctx.strokeStyle = col
      ctx.lineWidth = lw
      ctx.lineCap = 'butt'
      ctx.beginPath()
      ctx.ellipse(hx, neckY, bandW, 17, 0, 0.04 * Math.PI, 0.96 * Math.PI)
      ctx.stroke()
      ctx.setLineDash([])
    }
    wrap(26, shade(scarf, -0.45), [])
    wrap(24, scarf, [])
    if (striped) wrap(24, c2, [10, 20])
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.ellipse(hx, neckY + 11, bandW, 17, 0, 0.06 * Math.PI, 0.94 * Math.PI); ctx.stroke()
    const kx = hx + bandW * 0.55
    const ky = neckY + 20
    const tail = (dx: number, dy: number, w: number, len: number, bend: number) => {
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(kx + dx, ky + dy)
      ctx.bezierCurveTo(kx + dx + bend * 0.2, ky + dy + len * 0.4, kx + dx + bend, ky + dy + len * 0.7, kx + dx + bend + 2, ky + dy + len)
      ctx.lineTo(kx + dx + bend + 2 + w, ky + dy + len - 4)
      ctx.bezierCurveTo(kx + dx + bend + w, ky + dy + len * 0.7, kx + dx + w + bend * 0.2, ky + dy + len * 0.4, kx + dx + w, ky + dy)
      ctx.closePath()
      ctx.clip()
      ctx.fillStyle = scarf
      ctx.fillRect(kx - 40, ky - 10, 140, 160)
      if (striped) {
        ctx.fillStyle = c2
        for (let y = ky + dy + 10; y < ky + dy + len + 20; y += 22) ctx.fillRect(kx - 40, y, 140, 10)
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)'
      ctx.fillRect(kx + dx + w * 0.7, ky - 10, 40, 160)
      ctx.restore()
      // fringe
      ctx.strokeStyle = scarf
      ctx.lineWidth = 2
      for (let f = 0; f < 5; f++) {
        ctx.beginPath()
        ctx.moveTo(kx + dx + bend + 3 + f * (w / 5), ky + dy + len - 4)
        ctx.lineTo(kx + dx + bend + 3 + f * (w / 5), ky + dy + len + 9)
        ctx.stroke()
      }
    }
    tail(-4, 2, 30, 86, 8)
    tail(14, 0, 28, 62, -4)
    ctx.fillStyle = shade(scarf, -0.15)
    ctx.beginPath(); ctx.ellipse(kx + 10, ky, 21, 16, 0.2, 0, 6.283); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath(); ctx.ellipse(kx + 5, ky - 5, 10, 5, 0.2, 0, 6.283); ctx.fill()

    // hats, drawn around the top of the head
    const top = hy - hr
    if (hat === 'Top hat') {
      ctx.save()
      ctx.translate(hx, top + 26)
      ctx.rotate(-0.1)
      ctx.fillStyle = '#121216'
      ctx.beginPath(); ctx.ellipse(0, 0, 98, 18, 0, 0, 6.283); ctx.fill()
      ctx.fillStyle = '#1c1c22'
      ctx.fillRect(-58, -92, 116, 92)
      ctx.beginPath(); ctx.ellipse(0, 0, 58, 11, 0, 0, Math.PI); ctx.fill()
      ctx.fillStyle = '#2a2a32'
      ctx.beginPath(); ctx.ellipse(0, -92, 58, 12, 0, 0, 6.283); ctx.fill()
      ctx.fillStyle = hatColor
      ctx.fillRect(-58, -26, 116, 22)
      ctx.beginPath(); ctx.ellipse(0, -4, 58, 11, 0, 0, Math.PI); ctx.fill()
      ctx.fillStyle = '#e6c35a'
      ctx.fillRect(-13, -29, 26, 28)
      ctx.fillStyle = hatColor
      ctx.fillRect(-8, -24, 16, 18)
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(-44, -88, 14, 84)
      // holly sprig
      ctx.fillStyle = '#1f6b4a'
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.ellipse(40 + d * 9, -30, 11, 5, d * 0.5, 0, 6.283); ctx.fill() }
      ctx.fillStyle = '#d6303f'
      for (const dx of [-3, 3]) { ctx.beginPath(); ctx.arc(40 + dx, -27, 4, 0, 6.283); ctx.fill() }
      ctx.restore()
    } else if (hat === 'Beanie') {
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(hx, top + 32, hr * 0.98, hr * 0.95, 0, Math.PI, 0)
      ctx.clip()
      ctx.fillStyle = hatColor
      ctx.fillRect(hx - 100, top - 70, 200, 120)
      ctx.fillStyle = shade(hatColor, 0.55)
      for (let k = 0; k < 3; k++) ctx.fillRect(hx - 100, top - 2 + k * 18 - 20, 200, 8)
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(hx + 30, top - 70, 80, 140)
      ctx.restore()
      ctx.fillStyle = '#f2f5fa'
      ctx.beginPath(); ctx.roundRect(hx - hr * 1.02, top + 18, hr * 2.04, 30, 10); ctx.fill()
      ctx.strokeStyle = 'rgba(100,120,160,0.35)'
      ctx.lineWidth = 2
      for (let x = hx - hr + 6; x < hx + hr; x += 11) { ctx.beginPath(); ctx.moveTo(x, top + 21); ctx.lineTo(x, top + 45); ctx.stroke() }
      pompom(ctx, hx, top - 52, 24, '#f6f8fc')
    } else if (hat === 'Santa hat') {
      ctx.fillStyle = '#c4222b'
      ctx.beginPath()
      ctx.moveTo(hx - hr * 0.98, top + 40)
      ctx.bezierCurveTo(hx - hr * 0.9, top - 70, hx + 10, top - 100, hx + 100, top - 8)
      ctx.bezierCurveTo(hx + 120, top + 8, hx + 126, top + 22, hx + 112, top + 38)
      ctx.lineTo(hx + hr * 0.98, top + 40)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,0.16)'
      ctx.beginPath()
      ctx.moveTo(hx + 20, top - 70)
      ctx.bezierCurveTo(hx + 80, top - 60, hx + 120, top - 10, hx + 118, top + 36)
      ctx.lineTo(hx + 80, top + 40)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#f6f8fc'
      ctx.beginPath(); ctx.roundRect(hx - hr * 1.05, top + 22, hr * 2.1, 34, 17); ctx.fill()
      pompom(ctx, hx + 112, top + 40, 20, '#f6f8fc')
    } else if (hat === 'Antlers') {
      ctx.save()
      for (const s of [-1, 1]) {
        const root = { x: hx + s * hr * 0.55, y: top + 14 }
        const mainPts = quad(root, { x: root.x + s * 24, y: root.y - 50 }, { x: root.x + s * 62, y: root.y - 108 })
        limb(ctx, mainPts, 11, 5, '#6b4a2b')
        for (const [t, dx, dy] of [[0.4, 40, -26], [0.72, 32, -34]] as const) {
          const q = mainPts[Math.round(t * 16)]
          limb(ctx, quad(q, { x: q.x + s * dx * 0.5, y: q.y + dy * 0.2 }, { x: q.x + s * dx, y: q.y + dy }, 8), 8, 3.5, '#6b4a2b')
        }
      }
      ctx.fillStyle = '#b3262d'
      ctx.beginPath(); ctx.roundRect(hx - hr * 0.95, top + 24, hr * 1.9, 14, 7); ctx.fill()
      ctx.restore()
    } else if (hat === 'Earmuffs') {
      ctx.strokeStyle = '#2b2b30'
      ctx.lineWidth = 9
      ctx.lineCap = 'round'
      ctx.beginPath(); ctx.arc(hx, hy, hr * 1.02, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke()
      for (const s of [-1, 1]) pompom(ctx, hx + s * hr * 1.0, hy - 6, 30, hatColor)
    }

    // held item
    const hand = hands[arms === 'Wave' ? 1 : hands.length - 1]
    if (hand && hold !== 'None') {
      if (hold === 'Candy cane') {
        ctx.lineCap = 'round'
        const hook = { x: hand.x, y: hand.y - 96 }
        ctx.strokeStyle = '#f6f8fc'
        ctx.lineWidth = 12
        ctx.beginPath(); ctx.moveTo(hand.x, hand.y + 14); ctx.lineTo(hook.x, hook.y); ctx.arc(hook.x - 15, hook.y, 15, 0, -Math.PI * 0.95, true); ctx.stroke()
        ctx.strokeStyle = '#c4222b'
        ctx.setLineDash([9, 13])
        ctx.beginPath(); ctx.moveTo(hand.x, hand.y + 14); ctx.lineTo(hook.x, hook.y); ctx.arc(hook.x - 15, hook.y, 15, 0, -Math.PI * 0.95, true); ctx.stroke()
        ctx.setLineDash([])
      } else {
        const gx = hand.x - 22
        const gy = hand.y - 10
        ctx.fillStyle = hatColor
        ctx.fillRect(gx, gy, 44, 38)
        ctx.fillStyle = 'rgba(0,0,0,0.15)'
        ctx.fillRect(gx + 30, gy, 14, 38)
        ctx.fillStyle = '#f0d27a'
        ctx.fillRect(gx + 18, gy, 8, 38)
        ctx.fillRect(gx, gy + 15, 44, 8)
        ctx.strokeStyle = '#f0d27a'
        ctx.lineWidth = 4
        ctx.beginPath(); ctx.ellipse(gx + 15, gy - 4, 8, 6, -0.5, 0, 6.283); ctx.ellipse(gx + 29, gy - 4, 8, 6, 0.5, 0, 6.283); ctx.stroke()
      }
    }

    // falling snow in front
    const fr = rng(99)
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.35 + fr() * 0.55})`
      ctx.beginPath()
      ctx.arc(fr() * W, fr() * H * 0.9, 1.2 + fr() * 3, 0, 6.283)
      ctx.fill()
    }

    // name ribbon
    const label = name.trim().slice(0, 20)
    if (label) {
      ctx.font = '600 34px "Fraunces Variable", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const w = Math.max(160, ctx.measureText(label).width + 56)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.beginPath(); ctx.roundRect(cx - w / 2 + 3, H - 74 + 4, w, 50, 25); ctx.fill()
      ctx.fillStyle = '#f6efd9'
      ctx.beginPath(); ctx.roundRect(cx - w / 2, H - 74, w, 50, 25); ctx.fill()
      ctx.strokeStyle = '#b3262d'
      ctx.lineWidth = 2.5
      ctx.setLineDash([2, 7])
      ctx.lineCap = 'round'
      ctx.beginPath(); ctx.roundRect(cx - w / 2 + 6, H - 68, w - 12, 38, 19); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#0f2a20'
      ctx.fillText(label, cx, H - 48)
    }
  }, [bg, hat, hatColor, scarf, striped, arms, eyes, buttons, hold, carrot, cheeks, glasses, name])

  const chips = <T extends string>(list: readonly T[], cur: T, set: (v: T) => void) =>
    list.map((v) => <button key={v} type="button" className={`chip${cur === v ? ' on' : ''}`} aria-pressed={cur === v} onClick={() => set(v)}>{v}</button>)
  const sw = (list: { n: string; c: string }[], cur: string, set: (v: string) => void) => (
    <div className="swatches">
      {list.map((c) => <button key={c.c} type="button" className={`sw${cur === c.c ? ' on' : ''}`} style={{ background: c.c }} aria-label={c.n} aria-pressed={cur === c.c} onClick={() => set(c.c)} />)}
    </div>
  )

  return (
    <div className="act">
      <p>Build your own snowman, then save it as a picture.</p>
      <canvas ref={ref} width={640} height={760} className="art-canvas" aria-label="Your snowman" />
      <div className="ctl">
        <fieldset><legend>Hat</legend><div className="chips">{chips(HATS, hat, setHat)}</div></fieldset>
        <fieldset><legend>Hat color</legend>{sw(COLORS, hatColor, setHatColor)}</fieldset>
        <fieldset><legend>Scarf color</legend>{sw(COLORS, scarf, setScarf)}</fieldset>
        <fieldset>
          <legend>Face</legend>
          <div className="chips">
            {chips(EYES, eyes, setEyes)}
            <button type="button" className={`chip${carrot ? ' on' : ''}`} aria-pressed={carrot} onClick={() => setCarrot((v) => !v)}>Carrot nose</button>
            <button type="button" className={`chip${cheeks ? ' on' : ''}`} aria-pressed={cheeks} onClick={() => setCheeks((v) => !v)}>Rosy cheeks</button>
            <button type="button" className={`chip${glasses ? ' on' : ''}`} aria-pressed={glasses} onClick={() => setGlasses((v) => !v)}>Glasses</button>
          </div>
        </fieldset>
        <fieldset><legend>Arms</legend><div className="chips">{chips(ARMS, arms, setArms)}</div></fieldset>
        <fieldset><legend>Holding</legend><div className="chips">{chips(HOLD, hold, setHold)}</div></fieldset>
        <fieldset>
          <legend>Buttons and scarf</legend>
          {sw(BUTTONS, buttons, setButtons)}
          <div className="chips">
            <button type="button" className={`chip${striped ? ' on' : ''}`} aria-pressed={striped} onClick={() => setStriped((v) => !v)}>Striped scarf</button>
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
