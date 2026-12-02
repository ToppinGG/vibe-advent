// ok so all the date logic lives here, nothing else in the app should touch Date directly.
// costa rica is utc-6 all year (no dst), so 00:00 CR = 06:00 UTC.
export const YEAR = 2026
// 12 doors: Dec 13 to Dec 24 (decided with the team 2026-12-02)
export const FIRST_DAY = 13
export const LAST_DAY = 24
export const DAYS = LAST_DAY - FIRST_DAY + 1
const CR_OFFSET_H = 6
const DAY_MS = 86_400_000

/** instant (ms) when door `day` opens: Dec `day` 00:00 Costa Rica time */
export const unlockAt = (day: number): number => Date.UTC(YEAR, 11, day, CR_OFFSET_H)

/** latest open door as a December day number: 0 before Dec 13, 24 from Dec 24 on */
export function doorsOpenAt(now: number): number {
  const d = Math.floor((now - unlockAt(FIRST_DAY)) / DAY_MS) + FIRST_DAY
  if (d < FIRST_DAY) return 0
  return Math.min(LAST_DAY, d)
}

/** how many of the 12 doors are open when `openDay` is the latest open day */
export const doorsCount = (openDay: number): number => (openDay < FIRST_DAY ? 0 : openDay - FIRST_DAY + 1)

/** when the next door opens after `openDay` (null once everything is open) */
export function nextUnlock(openDay: number): number | null {
  if (openDay >= LAST_DAY) return null
  return unlockAt(openDay < FIRST_DAY ? FIRST_DAY : openDay + 1)
}

/** "?preview=N" lets the admin test: pretends N doors (0 to 12) are open. returns the latest open day, null if absent/invalid */
export function parsePreview(search: string): number | null {
  const raw = new URLSearchParams(search).get('preview')
  if (raw === null || raw.trim() === '') return null
  const n = Number(raw)
  return Number.isInteger(n) && n >= 0 && n <= DAYS ? (n === 0 ? 0 : FIRST_DAY + n - 1) : null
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
