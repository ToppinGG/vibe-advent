import { useState } from 'react'
import { TRACKS } from '../data/tracks.ts'
import { fmt, player, usePlayer } from '../lib/audio.ts'

function Ico({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={d} />
    </svg>
  )
}
const I = {
  play: 'M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  next: 'M6 5.6v12.8a.8.8 0 0 0 1.3.6l8.2-6.4a.8.8 0 0 0 0-1.2L7.3 5a.8.8 0 0 0-1.3.6zM17 5h2v14h-2z',
  prev: 'M18 5.6v12.8a.8.8 0 0 1-1.3.6L8.5 12.6a.8.8 0 0 1 0-1.2L16.7 5a.8.8 0 0 1 1.3.6zM5 5h2v14H5z',
  vol: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2zM17.8 5.7a9 9 0 0 1 0 12.6l-1.4-1.4a7 7 0 0 0 0-9.8z',
  mute: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15 9.4l1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z',
  list: 'M4 6h12v2H4zM4 11h12v2H4zM4 16h8v2H4zM18 6v9.3a2.7 2.7 0 1 0 2 2.6V8h2V6z',
}

// floating bar, bottom of the screen. the full playlist opens upward.
export default function Player() {
  const s = usePlayer()
  const [open, setOpen] = useState(false)
  const t = TRACKS[s.index]
  const pct = s.duration ? (s.time / s.duration) * 100 : 0

  return (
    <div className={`player${open ? ' player-open' : ''}`} role="region" aria-label="Christmas music player">
      {open && (
        <ol className="player-list">
          {TRACKS.map((tr, i) => (
            <li key={tr.file}>
              <button type="button" className={i === s.index ? 'on' : ''} onClick={() => player.play(i)} aria-current={i === s.index || undefined}>
                <span className="pl-n">{i === s.index && s.playing ? <span className="eq" aria-hidden="true" /> : i + 1}</span>
                <span className="pl-t">{tr.title}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="player-bar">
        <button type="button" className="pbtn" onClick={() => player.prev()} aria-label="Previous song">
          <Ico d={I.prev} />
        </button>
        <button type="button" className="pbtn pbtn-main" onClick={() => player.toggle()} aria-label={s.playing ? 'Pause' : 'Play'}>
          <Ico d={s.playing ? I.pause : I.play} size={22} />
        </button>
        <button type="button" className="pbtn" onClick={() => player.next()} aria-label="Next song">
          <Ico d={I.next} />
        </button>
        <div className="player-info">
          <span className="player-title">{t.title}</span>
          <div className="player-seek">
            <span className="tn">{fmt(s.time)}</span>
            <input
              type="range"
              min={0}
              max={Math.max(1, Math.floor(s.duration))}
              value={Math.floor(s.time)}
              onChange={(e) => player.seek(Number(e.target.value))}
              aria-label="Seek"
              style={{ ['--p' as string]: `${pct}%` }}
            />
            <span className="tn">{fmt(s.duration)}</span>
          </div>
        </div>
        <button type="button" className="pbtn pbtn-vol" onClick={() => player.toggleMute()} aria-label={s.muted ? 'Unmute' : 'Mute'}>
          <Ico d={s.muted || s.volume === 0 ? I.mute : I.vol} />
        </button>
        <input
          className="player-volume"
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={s.muted ? 0 : s.volume}
          onChange={(e) => player.setVolume(Number(e.target.value))}
          aria-label="Volume"
          style={{ ['--p' as string]: `${(s.muted ? 0 : s.volume) * 100}%` }}
        />
        <button type="button" className={`pbtn${open ? ' pbtn-on' : ''}`} onClick={() => setOpen((o) => !o)} aria-label="Show playlist" aria-expanded={open}>
          <Ico d={I.list} />
        </button>
      </div>
    </div>
  )
}
