import { isDeepStrictEqual } from 'node:util'
import type { ModelObject } from '@adonisjs/lucid/types/model'

/**
 * Placeholder persisted in place of hidden attributes.
 */
export const MASK = '******'

/**
 * Pre-computed field rules applied to a model's audit payloads.
 */
export interface FieldRules {
  hidden: ReadonlySet<string>
  ignored: ReadonlySet<string>
}

interface LuxonLike {
  isLuxonDateTime: true
  equals(other: unknown): boolean
}

function isLuxonLike(value: object): value is LuxonLike {
  return 'isLuxonDateTime' in value && typeof (value as LuxonLike).equals === 'function'
}

/**
 * Value equality used to compute update diffs. Handles primitives, `Date`,
 * Luxon `DateTime` and plain objects/arrays (JSON columns) without producing
 * false positives when only the reference changed.
 */
export function isSameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return false
  }
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  if (isLuxonLike(a) && isLuxonLike(b)) return a.equals(b)
  // JSON columns: structural comparison, independent of key order
  return isDeepStrictEqual(a, b)
}

/**
 * Returns a shallow copy of `values` with hidden keys replaced by {@link MASK}.
 * Always returns a new object, so callers can safely persist it.
 */
export function maskValues(values: ModelObject, hidden: ReadonlySet<string>): ModelObject {
  if (hidden.size === 0) return { ...values }

  const masked: ModelObject = {}
  for (const key in values) {
    masked[key] = hidden.has(key) ? MASK : values[key]
  }
  return masked
}

/**
 * Computes the changed attributes between two snapshots, skipping ignored keys.
 * Returns `null` when nothing relevant changed.
 */
export function diffValues(
  before: ModelObject,
  after: ModelObject,
  ignored: ReadonlySet<string>
): { oldValues: ModelObject; newValues: ModelObject } | null {
  const oldValues: ModelObject = {}
  const newValues: ModelObject = {}
  let changed = false

  const visit = (key: string) => {
    if (ignored.has(key)) return
    if (!isSameValue(before[key], after[key])) {
      oldValues[key] = before[key]
      newValues[key] = after[key]
      changed = true
    }
  }

  for (const key in after) visit(key)
  for (const key in before) if (!(key in after)) visit(key)

  return changed ? { oldValues, newValues } : null
}
