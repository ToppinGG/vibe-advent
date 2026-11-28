import { useEffect, useRef } from 'react'

// falling snow on a canvas. the big flakes are REAL photos of snow crystals (wilson bentley, 1900s),
// the small ones are soft dots. three depth layers: far = small/slow/blurry, near = big/fast.
const FLAKES = ['f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'f07', 'f08']

interface P {
  x: number
  y: number
  r: number
  vy: number
  sway: number
  phase: number
  rot: number
  vr: number
  img: number // -1 = dot
  a: number
}

export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current!
    const ctx = cv.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const imgs = FLAKES.map((n) => {
      const i = new Image()
      i.src = `/img/flakes/${n}.png`
      return i
    })
    let w = 0
    let h = 0
    let dpr = 1
    let parts: P[] = []
    let raf = 0
    let last = performance.now()

    const make = (fresh: boolean): P => {
      const depth = Math.random() // 0 far, 1 near
      const photo = depth > 0.55 && Math.random() < 0.55
      return {
        x: Math.random() * w,
        y: fresh ? Math.random() * h : -40,
        r: photo ? 7 + depth * 20 : 0.9 + depth * 2.4,
        vy: 14 + depth * 46,
        sway: 10 + Math.random() * 26,
        phase: Math.random() * 6.28,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.9,
        img: photo ? Math.floor(Math.random() * FLAKES.length) : -1,
        a: photo ? 0.5 + depth * 0.35 : 0.35 + depth * 0.5,
      }
    }

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      cv.width = w * dpr
      cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(150, Math.max(50, (w * h) / 12000)))
      parts = Array.from({ length: n }, () => make(true))
    }
    size()
    window.addEventListener('resize', size)

    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.y += p.vy * dt
        p.rot += p.vr * dt
        const x = p.x + Math.sin(t / 1000 + p.phase) * p.sway
        if (p.y > h + 40) Object.assign(p, make(false))
        ctx.globalAlpha = p.a
        if (p.img >= 0 && imgs[p.img].complete && imgs[p.img].naturalWidth) {
          ctx.save()
          ctx.translate(x, p.y)
          ctx.rotate(p.rot)
          ctx.drawImage(imgs[p.img], -p.r, -p.r, p.r * 2, p.r * 2)
          ctx.restore()
        } else if (p.img < 0) {
          ctx.beginPath()
          ctx.arc(x, p.y, p.r, 0, 6.283)
          ctx.fillStyle = '#fff'
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(draw)
    }

    if (reduce) {
      // one still frame, no motion
      draw(performance.now())
      cancelAnimationFrame(raf)
    } else {
      raf = requestAnimationFrame(draw)
    }
    const vis = () => {
      if (document.hidden) cancelAnimationFrame(raf)
      else if (!reduce) {
        last = performance.now()
        raf = requestAnimationFrame(draw)
      }
    }
    document.addEventListener('visibilitychange', vis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}
