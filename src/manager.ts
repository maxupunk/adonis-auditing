import { AsyncLocalStorage } from 'node:async_hooks'
import { HttpContext } from '@adonisjs/core/http'
import type { ApplicationService, LoggerService } from '@adonisjs/core/types'
import type { FieldRules } from './utils/values.js'
import type {
  AuditableModelOptions,
  AuditContext,
  AuditingService,
  AuditUser,
  ResolvedAuditingConfig,
} from './types.js'

/**
 * `undefined` means "read the current request from AsyncLocalStorage".
 */
type ContextArg = HttpContext | null | undefined

export default class AuditingManager implements AuditingService {
  readonly #hidden: ReadonlySet<string>
  readonly #ignored: ReadonlySet<string>
  readonly #fieldRules = new WeakMap<object, FieldRules>()
  readonly #metadataByRequest = new WeakMap<HttpContext, Promise<Record<string, unknown>>>()
  readonly #scoped = new AsyncLocalStorage<Partial<AuditContext>>()
  readonly #warnOnMissingContext: boolean
  #missingContextWarned = false

  constructor(
    protected config: ResolvedAuditingConfig,
    protected logger: LoggerService,
    protected app: ApplicationService
  ) {
    this.#hidden = new Set(config.hiddenFields)
    this.#ignored = new Set(config.ignoredFieldsOnUpdate)
    // Only warn in the web environment, console commands have no HTTP context.
    this.#warnOnMissingContext = app.getEnvironment() === 'web'
  }

  /**
   * Current HttpContext, warning once when AsyncLocalStorage is disabled.
   */
  protected getContext(ctx?: ContextArg, silent = false): HttpContext | null {
    if (ctx !== undefined) return ctx
    const current = HttpContext.get()
    if (!current && !silent && this.#warnOnMissingContext && !this.#missingContextWarned) {
      this.#missingContextWarned = true
      this.logger.warn('Cannot get current context, did you forget to enable asyncLocalStorage?')
    }
    return current ?? null
  }

  /**
   * Runs `callback` with an explicit audit context: every audit written inside
   * it (including in awaited code) uses the given user, tenant and metadata.
   * Missing keys still come from the HTTP request, when there is one.
   * Use it in commands, jobs and seeders, where there is no HTTP context.
   */
  withContext<T>(context: Partial<AuditContext>, callback: () => T): T {
    const parent = this.#scoped.getStore()
    return this.#scoped.run({ ...parent, ...context }, callback)
  }

  async getAuditContext(ctx?: ContextArg): Promise<AuditContext> {
    const scoped = this.#scoped.getStore()
    const context = this.getContext(ctx, scoped !== undefined)
    if (!context && !scoped) return { user: null, tenantId: null, metadata: {} }

    const [user, tenantId, metadata] = await Promise.all([
      scoped && 'user' in scoped ? (scoped.user ?? null) : this.getUserForContext(context),
      scoped && 'tenantId' in scoped
        ? (scoped.tenantId ?? null)
        : this.getTenantIdForContext(context),
      this.getMetadataForContext(context),
    ])
    return {
      user,
      tenantId,
      metadata: scoped?.metadata ? { ...metadata, ...scoped.metadata } : metadata,
    }
  }

  async getUserForContext(ctx?: ContextArg): Promise<AuditUser | null> {
    const context = this.getContext(ctx)
    if (!context) return null

    try {
      return await this.config.userResolver.resolve(context)
    } catch (error) {
      this.logger.warn('Failed to resolve user for audit context', error)
      return null
    }
  }

  async getTenantIdForContext(ctx?: ContextArg): Promise<number | string | null> {
    if (!this.config.tenantResolver) return null
    const context = this.getContext(ctx)
    if (!context) return null

    try {
      const result = await this.config.tenantResolver.resolve(context)
      return result?.id ?? null
    } catch (error) {
      this.logger.warn('Failed to resolve tenant for audit context', error)
      return null
    }
  }

  /**
   * Metadata is request-scoped (ip, url, user agent...), so it is resolved
   * once per request and shared by every audit written during it.
   */
  getMetadataForContext(ctx?: ContextArg): Promise<Record<string, unknown>> {
    const context = this.getContext(ctx)
    if (!context) return Promise.resolve({})

    let metadata = this.#metadataByRequest.get(context)
    if (!metadata) {
      metadata = this.#resolveMetadata(context)
      this.#metadataByRequest.set(context, metadata)
    }
    return metadata
  }

  async #resolveMetadata(ctx: HttpContext): Promise<Record<string, unknown>> {
    const entries = Object.entries(this.config.resolvers)
    if (entries.length === 0) return {}

    const results = await Promise.allSettled(entries.map(([, resolver]) => resolver.resolve(ctx)))

    const metadata: Record<string, unknown> = {}
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        metadata[entries[index][0]] = result.value
      } else {
        this.logger.warn('Failed to resolve auditing metadata', result.reason)
      }
    })
    return metadata
  }

  getFieldRules(model: AuditableModelOptions): FieldRules {
    let rules = this.#fieldRules.get(model)
    if (!rules) {
      rules = {
        hidden: mergeSets(this.#hidden, model.auditHiddenFields),
        ignored: mergeSets(this.#ignored, model.auditIgnoredFields),
      }
      this.#fieldRules.set(model, rules)
    }
    return rules
  }

  getConnection(): string | undefined {
    return this.config.connection
  }

  isFullSnapshotOnUpdate(): boolean {
    return this.config.fullSnapshotOnUpdate
  }

  getIgnoredFieldsOnUpdate(): string[] {
    return this.config.ignoredFieldsOnUpdate
  }

  getHiddenFields(): string[] {
    return this.config.hiddenFields
  }
}

function mergeSets(base: ReadonlySet<string>, extra?: string[]): ReadonlySet<string> {
  return extra?.length ? new Set([...base, ...extra]) : base
}
