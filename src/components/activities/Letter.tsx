import { useEffect, useRef, useState } from 'react'
import { SANTA_LETTER as L } from '../../data/content.ts'

// the letter comes in an envelope. steps:
// 0 closed (wax seal waits for a click) -> 1 seal cracks -> 2 flap opens -> 3 letter rises
// -> 4 envelope sinks and the full letter unfolds. every step is css, this only walks the steps.
// how long each step lasts before the next one starts
const STEP_MS = [0, 520, 760, 900]

// sparkles that burst out when the letter appears. fixed numbers so it looks the same every time
const SPARKS = Array.from({ length: 16 }, (_, i) => ({
  x: Math.round(Math.cos((i / 16) * 6.283) * (90 + (i % 3) * 38)),
  y: Math.round(-60 - Math.abs(Math.sin((i / 16) * 6.283)) * (90 + (i % 4) * 30)),
  d: (i % 5) * 0.08,
  s: 7 + (i % 4) * 3,
  star: i % 3 === 0,
}))

export default function Letter() {
  const [step, setStep] = useState(0)
  const timers = useRef<number[]>([])
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const reseal = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setStep(0)
  }
  const start = () => {
    if (step !== 0) return
    if (reduce) return setStep(4)
    setStep(1)
    timers.current.push(
      window.setTimeout(() => setStep(2), STEP_MS[1]),
      window.setTimeout(() => setStep(3), STEP_MS[1] + STEP_MS[2]),
      window.setTimeout(() => setStep(4), STEP_MS[1] + STEP_MS[2] + STEP_MS[3]),
    )
  }

  return (
    <div className="act santa" data-step={step}>
      <div className="env-stage">
        <div className="env" aria-hidden={step === 4}>
          <div className="env-back" />
          <div className="env-flap">
            <div className="env-flap-out" />
            <div className="env-flap-in" />
          </div>
          <div className="env-paper"><span /><span /><span /><span /></div>
          <div className="env-front-wrap"><div className="env-front" /></div>
          <p className="env-addr">To the VIBE team<small>from the North Pole</small></p>
          <button type="button" className="env-seal" onClick={start} disabled={step !== 0} aria-label="Break the wax seal to open the letter">
            <span className="seal-half l"><b>V</b></span>
            <span className="seal-half r"><b>V</b></span>
          </button>
          <div className="sparks" aria-hidden="true">
            {SPARKS.map((p, i) => (
              <i key={i} className={p.star ? 'star' : ''} style={{ ['--x' as string]: `${p.x}px`, ['--y' as string]: `${p.y}px`, animationDelay: `${p.d}s`, width: p.s, height: p.s }} />
            ))}
          </div>
        </div>
        {step === 0 && <p className="env-hint">Tap the wax seal to open your letter.</p>}

        {step >= 4 && (
          <article className="paper" aria-label="Letter from VIBE">
            <header className="paper-head">
              <span className="paper-kicker">VIBE // North Pole Post</span>
              <span className="paper-stamp" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M12 2 4 14h4l-3 6h14l-3-6h4z" /></svg>
              </span>
            </header>
            <p className="paper-date">December 24, 2026</p>
            <p className="paper-to">{L.to}</p>
            {L.body.map((t, i) => (
              <p key={t} className="paper-p" style={{ animationDelay: `${0.45 + i * 0.55}s` }}>{t}</p>
            ))}
            <p className="paper-sign" style={{ animationDelay: `${0.45 + L.body.length * 0.55}s` }}>{L.sign}</p>
            <button type="button" className="btn btn-ghost paper-again" onClick={reseal}>Seal it again</button>
          </article>
        )}
      </div>
    </div>
  )
}
