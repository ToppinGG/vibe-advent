// which format sits behind each door. 12 doors, one per voted format, Dec 13 to Dec 24.
// the last door (Dec 24) is Santa's letter. change a line here and the whole page follows.
// slot = the id the content tables in content.ts / the activities are keyed by (kept from the first draft).
import { FORMATS, type Format } from './formats.ts'
import { FIRST_DAY } from '../lib/time.ts'

const SCHEDULE: { key: string; slot: number }[] = [
  { key: 'trivia', slot: 1 }, // 13
  { key: 'spot', slot: 2 }, // 14
  { key: 'riddle', slot: 3 }, // 15
  { key: 'sphere', slot: 4 }, // 16
  { key: 'playlist', slot: 5 }, // 17
  { key: 'snowman', slot: 6 }, // 18
  { key: 'puzzle', slot: 7 }, // 19
  { key: 'wordsearch', slot: 8 }, // 20
  { key: 'tree', slot: 9 }, // 21
  { key: 'meme', slot: 13 }, // 22
  { key: 'gingerbread', slot: 12 }, // 23
  { key: 'santa', slot: 25 }, // 24
]

export interface Day {
  /** calendar day of December (13 to 24) */
  day: number
  /** content key for the activity */
  slot: number
  format: Format
}

export const CALENDAR: Day[] = SCHEDULE.map(({ key, slot }, i) => {
  const format = FORMATS[key]
  if (!format) throw new Error(`unknown format "${key}" on door ${i + 1}`)
  return { day: FIRST_DAY + i, slot, format }
})

export const entryForDay = (day: number): Day | null => CALENDAR.find((d) => d.day === day) ?? null
