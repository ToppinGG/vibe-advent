import assert from 'node:assert/strict'
import { doorsOpenAt, unlockAt, parsePreview, countdown } from '../src/lib/time.ts'
import { CALENDAR } from '../src/data/days.ts'

// Dec 1 00:00 Costa Rica = 06:00 UTC
assert.equal(unlockAt(1), Date.UTC(2026, 11, 1, 6))
assert.equal(doorsOpenAt(Date.UTC(2026, 10, 30, 12)), 0) // Nov 30
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 1, 5, 59, 59)), 0) // 1s before door 1
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 1, 6, 0, 0)), 1) // exact open
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 2, 5, 59, 59)), 1)
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 2, 6)), 2)
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 25, 6)), 25)
assert.equal(doorsOpenAt(Date.UTC(2027, 0, 15)), 25) // never above 25
// 11:30pm Dec 4 in CR is still day 4 even though UTC already says Dec 5
assert.equal(doorsOpenAt(Date.UTC(2026, 11, 5, 5, 30)), 4)

assert.equal(parsePreview('?preview=7'), 7)
assert.equal(parsePreview('?preview=0'), 0)
assert.equal(parsePreview('?preview=26'), null)
assert.equal(parsePreview('?preview=-1'), null)
assert.equal(parsePreview('?preview=abc'), null)
assert.equal(parsePreview('?preview='), null)
assert.equal(parsePreview(''), null)

assert.equal(countdown(0), '')
assert.equal(countdown(-5), '')
assert.equal(countdown(90_061_000), '1d 01:01:01')

assert.equal(CALENDAR.length, 25)
assert.equal(CALENDAR[24].format.key, 'santa')
assert.equal(new Set(CALENDAR.map((d) => d.format.key)).size, 12) // the 12 voted formats
console.log('time + calendar tests: all pass')
