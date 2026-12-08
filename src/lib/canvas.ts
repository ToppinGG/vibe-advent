// small canvas helpers shared by the activities that make pictures
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    i.crossOrigin = 'anonymous'
    i.onload = () => res(i)
    i.onerror = () => rej(new Error(`could not load ${src}`))
    i.src = src
  })
}

export function download(cv: HTMLCanvasElement, name: string) {
  cv.toBlob((b) => {
    if (!b) return
    const url = URL.createObjectURL(b)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }, 'image/png')
}

/** cover-fit an image into a box, like css object-fit: cover */
export function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height)
  const sw = w / s
  const sh = h / s
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

/** wraps text to a max width, returns the lines */
export function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const t = line ? `${line} ${word}` : word
    if (ctx.measureText(t).width > max && line) {
      out.push(line)
      line = word
    } else line = t
  }
  if (line) out.push(line)
  return out
}

/** canvas -> jpeg blob, scaled down to `maxW` wide (keeps the ratio). jpeg because every browser can encode it */
export function toJpeg(cv: HTMLCanvasElement, maxW: number, quality = 0.86): Promise<Blob> {
  const s = Math.min(1, maxW / cv.width)
  const out = document.createElement('canvas')
  out.width = Math.round(cv.width * s)
  out.height = Math.round(cv.height * s)
  const ctx = out.getContext('2d')!
  // jpeg has no alpha: paint a cream background first
  ctx.fillStyle = '#f1e8d4'
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(cv, 0, 0, out.width, out.height)
  return new Promise((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error('could not encode the picture'))), 'image/jpeg', quality))
}
