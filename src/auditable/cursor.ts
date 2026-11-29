import type { ModelQueryBuilderContract } from '@adonisjs/lucid/types/model'
import type Audit from '../audit.js'

type AuditQuery = ModelQueryBuilderContract<typeof Audit, Audit>

/**
 * Lazy, awaitable view over a model's audits. No query runs until it is
 * awaited or one of its methods is called.
 *
 * - `await model.audits()`        all audits, oldest first
 * - `model.audits().first()`      oldest audit
 * - `model.audits().last()`       newest audit
 * - `model.audits().query()`      query builder to filter / paginate
 */
export class AuditsCursor implements Promise<Audit[]> {
  readonly [Symbol.toStringTag] = 'AuditsCursor'

  constructor(private readonly builder: () => AuditQuery) {}

  /** Fresh query builder scoped to the model's audits. */
  query(): AuditQuery {
    return this.builder()
  }

  first(): Promise<Audit | null> {
    return this.query().orderBy('id', 'asc').first()
  }

  last(): Promise<Audit | null> {
    return this.query().orderBy('id', 'desc').first()
  }

  then<TResult1 = Audit[], TResult2 = never>(
    onfulfilled?: ((value: Audit[]) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.query().orderBy('id', 'asc').exec().then(onfulfilled, onrejected)
  }

  catch<TResult = never>(
    onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null
  ): Promise<Audit[] | TResult> {
    return this.then(undefined, onrejected)
  }

  finally(onfinally?: (() => void) | null): Promise<Audit[]> {
    return this.then().finally(onfinally)
  }
}
