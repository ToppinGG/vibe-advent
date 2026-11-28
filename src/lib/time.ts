// ok so all the date logic lives here, nothing else in the app should touch Date directly.
// costa rica is utc-6 all year (no dst), so 00:00 CR = 06:00 UTC.
export const YEAR = 2026
export const DAYS = 25
const CR_OFFSET_H = 6
const DAY_MS = 86_400_000

/** instant (ms) when door `day` opens: Dec `day` 00:00 Costa Rica time */
export const unlockAt = (day: number): number => Date.UTC(YEAR, 11, day, CR_OFFSET_H)

/** how many doors are open at `now`: 0 before Dec 1, 25 from Dec 25 on */
export function doorsOpenAt(now: number): number {
  const d = Math.floor((now - unlockAt(1)) / DAY_MS) + 1
  return Math.min(DAYS, Math.max(0, d))
}

/** "?preview=N" lets the team test: pretends N doors are open. null if absent/invalid */
export function parsePreview(search: string): number | null {
  const raw = new URLSearchParams(search).get('preview')
  if (raw === null || raw.trim() === '') return null
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 && n <= DAYS ? n : null
}

/** "5d 03:12:09" style countdown, or '' when already past */
export function countdown(ms: number): string {
  if (ms <= 0) return ''
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${d}d ${hh}:${mm}:${ss}`
}

const MONTH = 'Dec'
export const dayLabel = (day: number): string => `${MONTH} ${day}`
