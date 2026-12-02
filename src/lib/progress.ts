import { FIRST_DAY, LAST_DAY } from './time.ts'

// which doors this person already opened. localStorage only, no accounts, no backend.
const KEY = 'vibe-advent-2026:opened'

export function loadOpened(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n) && n >= FIRST_DAY && n <= LAST_DAY) : []
  } catch {
    // private mode / corrupt json: just start fresh
    return []
  }
}

export function saveOpened(days: number[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(days))
  } catch {
    // storage blocked, progress simply wont persist
  }
}
