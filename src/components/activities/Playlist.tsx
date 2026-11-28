import { TRACKS } from '../../data/tracks.ts'
import { player, usePlayer } from '../../lib/audio.ts'

export default function Playlist() {
  const s = usePlayer()
  return (
    <div className="act">
      <p>Eight classic carols, ready to keep you company while you work. The player at the bottom of the page keeps going when you close this window.</p>
      <ol className="tracks">
        {TRACKS.map((t, i) => {
          const on = i === s.index
          return (
            <li key={t.file}>
              <button type="button" className={on ? 'on' : ''} onClick={() => (on ? player.toggle() : player.play(i))} aria-label={`${on && s.playing ? 'Pause' : 'Play'} ${t.title}`}>
                <span className="pl-n">{on && s.playing ? <span className="eq" aria-hidden="true" /> : i + 1}</span>
                <span className="pl-t">{t.title}</span>
                <span className="pl-by">{t.by}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
