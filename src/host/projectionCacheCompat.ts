import type { ProjectedBlock } from './faces'

type ProjectionCache030 = {
  checkpointRowsForHeader?(header: unknown): Record<string, { val: unknown; seq?: number }> | undefined
}

type ProjectionCacheLegacy = {
  cachedSnapshot?(header: unknown, keys?: ReadonlySet<string> | readonly string[]): ProjectedBlock | undefined
}

export function cachedSnapshotOf(
  cache: unknown,
  header: unknown,
  keys?: ReadonlySet<string> | readonly string[],
): ProjectedBlock | undefined {
  const typed = cache as ProjectionCache030 & ProjectionCacheLegacy
  if (typeof typed.checkpointRowsForHeader === 'function') {
    const rows = typed.checkpointRowsForHeader(header)
    if (rows === undefined) return undefined
    const keySet = keys === undefined
      ? undefined
      : typeof (keys as ReadonlySet<string>).has === 'function'
        ? keys as ReadonlySet<string>
        : new Set(keys as readonly string[])
    const values: Record<string, unknown> = {}
    let asOfSeq = 0
    for (const [key, row] of Object.entries(rows)) {
      if (keySet !== undefined && !keySet.has(key)) continue
      values[key] = row.val
      if (typeof row.seq === 'number') asOfSeq = Math.max(asOfSeq, row.seq)
    }
    return { values, asOfSeq }
  }
  if (typeof typed.cachedSnapshot === 'function') return typed.cachedSnapshot(header, keys)
  throw new Error('dsh-context: projection cache has no supported read API')
}
