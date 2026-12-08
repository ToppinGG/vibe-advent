import { useEffect, useRef, useState } from 'react'
import { download, drawCover, loadImage } from '../../lib/canvas.ts'
import Gallery from '../Gallery.tsx'
import ShareBox from '../ShareBox.tsx'

const STYLES = ['classic', 'chocolate and candy', 'snowy village', 'tiny and cozy', 'giant castle']
const EXTRAS = ['gumdrops', 'candy canes', 'icing snow', 'string lights', 'a tiny snowman']

// shared by the two "share a photo" days: tree (upload your tree) and gingerbread (prompt + upload the AI result)
export default function PhotoCard({ day, mode }: { day: number; mode: 'tree' | 'gingerbread' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null)
  const [who, setWho] = useState(() => { try { return localStorage.getItem('vibe-advent-2026:name') ?? '' } catch { return '' } })
  const [style, setStyle] = useState(STYLES[0])
  const [extras, setExtras] = useState<string[]>([EXTRAS[0], EXTRAS[1]])
  const [copied, setCopied] = useState(false)
  const [ready, setReady] = useState(false)
  const [tick, setTick] = useState(0)
  const title = mode === 'tree' ? 'Our Christmas tree' : 'Our gingerbread house'

  useEffect(() => { document.fonts.load('600 40px "Fraunces Variable"').then(() => setReady(true)) }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !ready) return
    const ctx = cv.getContext('2d')!
    const W = cv.width
    const H = cv.height
    ctx.fillStyle = '#f1e8d4'
    ctx.fillRect(0, 0, W, H)
    if (photo) drawCover(ctx, photo, 44, 44, W - 88, W - 88)
    else {
      ctx.fillStyle = '#d9cfb8'
      ctx.fillRect(44, 44, W - 88, W - 88)
      ctx.fillStyle = '#7b705a'
      ctx.font = '600 34px "Hanken Grotesk Variable", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('Your photo goes here', W / 2, W / 2)
    }
    ctx.textAlign = 'left'
    ctx.fillStyle = '#9a7a2a'
    ctx.font = '700 22px "Hanken Grotesk Variable", sans-serif'
    ctx.fillText(`VIBE ADVENT 2026  //  DAY ${day}`, 52, W - 44 + 54)
    ctx.fillStyle = '#0f2a20'
    ctx.font = '600 50px "Fraunces Variable", Georgia, serif'
    ctx.fillText(title, 52, W - 44 + 112)
    if (who.trim()) {
      ctx.fillStyle = '#4a5a50'
      ctx.font = '500 28px "Hanken Grotesk Variable", sans-serif'
      ctx.fillText(`by ${who.trim().slice(0, 30)}`, 52, W - 44 + 156)
    }
  }, [photo, who, ready, day, title])

  const onFile = (f?: File) => {
    if (!f) return
    const url = URL.createObjectURL(f)
    loadImage(url).then((i) => { setPhoto(i); URL.revokeObjectURL(url) })
  }
  const prompt = `A detailed ${style} gingerbread house with ${extras.join(', ') || 'lots of candy'}, warm window lights, powdered sugar snow, photographed like a cozy holiday magazine, shallow depth of field.`
  const copy = async (t: string) => {
    try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* clipboard blocked */ }
  }

  return (
    <div className="act">
      {mode === 'gingerbread' && (
        <>
          <p>Step 1: build a prompt. Step 2: paste it in your favorite AI image tool. Step 3: upload the result here to make your card and share it with the team.</p>
          <div className="ctl">
            <fieldset>
              <legend>Style</legend>
              <div className="chips">{STYLES.map((s) => <button key={s} type="button" className={`chip${style === s ? ' on' : ''}`} aria-pressed={style === s} onClick={() => setStyle(s)}>{s}</button>)}</div>
            </fieldset>
            <fieldset>
              <legend>Add</legend>
              <div className="chips">{EXTRAS.map((s) => {
                const on = extras.includes(s)
                return <button key={s} type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => setExtras(on ? extras.filter((x) => x !== s) : [...extras, s])}>{s}</button>
              })}</div>
            </fieldset>
            <p className="promptbox">{prompt}</p>
            <button type="button" className="btn btn-ghost" onClick={() => copy(prompt)}>{copied ? 'Copied' : 'Copy prompt'}</button>
          </div>
        </>
      )}
      {mode === 'tree' && <p>Upload a photo of your Christmas tree and turn it into a card, then share it with the team.</p>}
      <canvas ref={ref} width={800} height={1000} className="art-canvas" aria-label="Your card" />
      <div className="ctl">
        <label className="lbl">
          {mode === 'tree' ? 'Your tree photo' : 'Your AI gingerbread image'}
          <input className="field" type="file" accept="image/*" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        <label className="lbl">
          Your name
          <input className="field" value={who} maxLength={30} onChange={(e) => { setWho(e.target.value); try { localStorage.setItem('vibe-advent-2026:name', e.target.value) } catch { /* not saved */ } }} />
        </label>
        <button type="button" className="btn btn-ghost" disabled={!photo} onClick={() => ref.current && download(ref.current, `vibe-${mode}.png`)}>Save card</button>
        <ShareBox kind={mode} getCanvas={() => ref.current} name={who} ready={!!photo} onShared={() => setTick((t) => t + 1)} />
      </div>
      <Gallery kind={mode} refresh={tick} />
    </div>
  )
}
