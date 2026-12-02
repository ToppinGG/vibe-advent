import assert from 'node:assert/strict'
import { doorsOpenAt, doorsCount, nextUnlock, unlockAt, parsePreview, countdown, DAYS, FIRST_DAY, LAST_DAY } from '../src/lib/time.ts'
import { CALENDAR, entryForDay } from '../src/data/days.ts'

assert.equal(DAYS, 12)
assert.equal(FIRST_DAY, 13)
assert.equal(LAST_DAY, 24)

// Dec 13 00:00 Costa Rica = 06:00 UTC
assert.equal(unlockAt(13), Date.UTC(2026, 11, 13, 6))
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 2, 12)), 0) // today (Dec 2): nothing open
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 13, 5, 59, 59)), 0) // 1s before the first door
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 13, 6, 0, 0)), 13) // exact open
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 14, 5, 59, 59)), 13)
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 14, 6)), 14)
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 24, 6)), 24)
assert.equal(doorsOpenAt(Date.UTC(2027, 0, 15)), 24) // never above Dec 24
// 11:30pm Dec 15 in CR is still day 15 even though UTC already says Dec 16
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 16, 5, 30)), 15)

assert.equal(doorsCount(0), 0)
assert.equal(doorsCount(13), 1)
assert.equal(doorsCount(24), 12)
assert.equal(nextUnlock(0), unlockAt(13))
assert.equal(nextUnlock(13), unlockAt(14))
assert.equal(nextUnlock(24), null)

assert.equal(parsePreview('?preview=7'), 19) // 7 doors open = Dec 19
assert.equal(parsePreview('?preview=1'), 13)
assert.equal(parsePreview('?preview=12'), 24)
assert.equal(parsePreview('?preview=0'), 0)
assert.equal(parsePreview('?preview=13'), null)
assert.equal(parsePreview('?preview=-1'), null)
assert.equal(parsePreview('?preview=abc'), null)
assert.equal(parsePreview('?preview='), null)
assert.equal(parsePreview(''), null)

assert.equal(countdown(0), '')
assert.equal(countdown(-5), '')
assert.equal(countdown(90_061_000), '1d 01:01:01')

assert.equal(CALENDAR.length, 12)
assert.equal(CALENDAR[0].day, 13)
assert.equal(CALENDAR[11].day, 24)
assert.equal(CALENDAR[11].format.key, 'santa') // Dec 24 = the letter
assert.equal(new Set(CALENDAR.map((d) => d.format.key)).size, 12) // the 12 voted formats, no repeats
assert.equal(entryForDay(24)?.format.key, 'santa')
assert.equal(entryForDay(12), null)
console.log('time + calendar tests: all pass')
