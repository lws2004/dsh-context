import { describe, test } from 'vitest'
import { cachedSnapshotOf } from '../../../src/host/projectionCacheCompat'

const fail = (message: string): never => { throw new Error(message) }

describe('projection cache compat', () => {
  test('reads 0.3 checkpoint rows filtered by a Set', () => {
    const cache = {
      checkpointRowsForHeader: () => ({
        contextTimeline: { val: { current: 1 }, seq: 7 },
        contextActivity: { val: { days: 2 } },
        ignored: { val: 'x', seq: 10 },
      }),
    }
    const got = cachedSnapshotOf(cache, {}, new Set(['contextTimeline', 'contextActivity']))
    const want = { values: { contextTimeline: { current: 1 }, contextActivity: { days: 2 } }, asOfSeq: 7 }
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`unexpected rows: ${JSON.stringify(got)}`)
  })

  test('reads 0.3 rows filtered by an array', () => {
    const cache = { checkpointRowsForHeader: () => ({ only: { val: 4, seq: 2 } }) }
    const got = cachedSnapshotOf(cache, {}, ['only'])
    const want = { values: { only: 4 }, asOfSeq: 2 }
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`unexpected array rows: ${JSON.stringify(got)}`)
  })

  test('reads all 0.3 rows without a key filter', () => {
    const cache = { checkpointRowsForHeader: () => ({ only: { val: 4, seq: 2 } }) }
    const got = cachedSnapshotOf(cache, {})
    const want = { values: { only: 4 }, asOfSeq: 2 }
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`unexpected unfiltered rows: ${JSON.stringify(got)}`)
  })

  test('returns undefined when 0.3 has no record', () => {
    const missing = cachedSnapshotOf({ checkpointRowsForHeader() {} }, {})
    if (missing !== undefined) fail('expected undefined')
  })

  test('falls back to legacy cachedSnapshot', () => {
    const cache = { cachedSnapshot: () => ({ values: { legacy: true }, asOfSeq: 3 }) }
    const got = cachedSnapshotOf(cache, {})
    const want = { values: { legacy: true }, asOfSeq: 3 }
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`unexpected legacy snapshot: ${JSON.stringify(got)}`)
  })

  test('throws when no supported API exists', () => {
    let message = ''
    try {
      cachedSnapshotOf({}, {})
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    if (!message.includes('no supported read API')) fail(`unexpected message: ${message}`)
  })
})
