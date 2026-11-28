// which format sits behind each door. THIS IS A PROPOSAL, not final:
// the team voted 12 formats for 25 doors, so the playable ones repeat with fresh content.
// day 25 is the letter. change a line here and the whole page follows.
import { FORMATS, type Format } from './formats.ts'

const SCHEDULE: string[] = [
  'trivia', //  1
  'spot', //  2
  'riddle', //  3
  'sphere', //  4
  'playlist', //  5
  'snowman', //  6
  'puzzle', //  7
  'bingo', //  8
  'tree', //  9
  'trivia', // 10
  'riddle', // 11
  'gingerbread', // 12
  'meme', // 13
  'spot', // 14
  'puzzle', // 15
  'sphere', // 16
  'trivia', // 17
  'riddle', // 18
  'bingo', // 19
  'snowman', // 20
  'playlist', // 21
  'meme', // 22
  'tree', // 23
  'gingerbread', // 24
  'santa', // 25
]

export interface Day {
  day: number
  format: Format
}

export const CALENDAR: Day[] = SCHEDULE.map((key, i) => {
  const format = FORMATS[key]
  if (!format) throw new Error(`unknown format "${key}" on day ${i + 1}`)
  return { day: i + 1, format }
})
