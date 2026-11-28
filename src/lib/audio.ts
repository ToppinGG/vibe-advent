// one audio element for the whole page, outside react, so music never cuts when a modal opens.
// components subscribe with useSyncExternalStore.
import { useSyncExternalStore } from 'react'
import { TRACKS } from '../data/tracks.ts'

export interface PlayerState {
  index: number
  playing: boolean
  time: number
  duration: number
  volume: number
  muted: boolean
}

const VOL_KEY = 'vibe-advent-2026:volume'
let el: HTMLAudioElement | null = null
let state: PlayerState = { index: 0, playing: false, time: 0, duration: 0, volume: 0.6, muted: false }
const subs = new Set<() => void>()

function emit(patch: Partial<PlayerState>) {
  state = { ...state, ...patch }
  subs.forEach((f) => f())
}

function ensure(): HTMLAudioElement {
  if (el) return el
  el = new Audio()
  el.preload = 'none'
  try {
    const v = Number(localStorage.getItem(VOL_KEY))
    if (v > 0 && v <= 1) state = { ...state, volume: v }
  } catch {
    // storage blocked, default volume it is
  }
  el.volume = state.volume
  el.src = `/audio/${TRACKS[0].file}.mp3`
  el.addEventListener('timeupdate', () => emit({ time: el!.currentTime }))
  el.addEventListener('loadedmetadata', () => emit({ duration: el!.duration || 0 }))
  el.addEventListener('play', () => emit({ playing: true }))
  el.addEventListener('pause', () => emit({ playing: false }))
  el.addEventListener('ended', () => player.next())
  return el
}

export const player = {
  toggle() {
    const a = ensure()
    if (a.paused) void a.play().catch(() => emit({ playing: false }))
    else a.pause()
  },
  play(i: number) {
    const a = ensure()
    const idx = (i + TRACKS.length) % TRACKS.length
    a.src = `/audio/${TRACKS[idx].file}.mp3`
    emit({ index: idx, time: 0, duration: 0 })
    void a.play().catch(() => emit({ playing: false }))
  },
  next() {
    player.play(state.index + 1)
  },
  prev() {
    // like every player: past 3 seconds restarts the song, before that goes back
    const a = ensure()
    if (a.currentTime > 3) a.currentTime = 0
    else player.play(state.index - 1)
  },
  seek(t: number) {
    const a = ensure()
    if (Number.isFinite(t)) a.currentTime = Math.max(0, Math.min(t, a.duration || t))
  },
  setVolume(v: number) {
    const a = ensure()
    a.volume = v
    a.muted = false
    emit({ volume: v, muted: false })
    try {
      localStorage.setItem(VOL_KEY, String(v))
    } catch {
      // not persisted, fine
    }
  },
  toggleMute() {
    const a = ensure()
    a.muted = !a.muted
    emit({ muted: a.muted })
  },
}

const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}
export const usePlayer = (): PlayerState => useSyncExternalStore(subscribe, () => state)

export const fmt = (s: number): string => {
  if (!Number.isFinite(s) || s < 0) return '0:00'
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}
