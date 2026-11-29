import type { HttpContext } from '@adonisjs/core/http'
import type { FieldRules } from './utils/values.js'

export type { FieldRules } from './utils/values.js'

/**
 * Lazily imported module exporting a resolver class as default.
 * Resolver classes are constructed through the IoC container, so they
 * can use `@inject()` to receive dependencies.
 */
export type LazyResolver<T> = () => Promise<{ default: new (...args: any[]) => T }>

export interface AuditUser {
  id: string
  type: string
}

export interface UserResolver {
  resolve(ctx: HttpContext): Promise<AuditUser | null>
}

/**
 * Interface for resolving the tenant ID from the HTTP context.
 * Implement this to capture multitenancy information in audit records.
 */
export interface TenantResolver {
  resolve(ctx: HttpContext): Promise<{ id: number | string } | null>
}

export interface Resolver {
  resolve(ctx: HttpContext): Promise<unknown>
}

export interface AuditingConfig {
  userResolver: LazyResolver<UserResolver>
  /**
   * Optional tenant resolver for multitenancy support.
   * When configured, the resolved tenant ID is stored in the tenant_id column.
   */
  tenantResolver?: LazyResolver<TenantResolver>
  /**
   * Metadata resolvers. Each result is stored under its key in the `metadata`
   * column. They run once per HTTP request and are reused by every audit
   * created during that request.
   */
  resolvers?: Record<string, LazyResolver<Resolver>>
  /**
   * When true, update events will store full snapshots (all attributes) in oldValues/newValues.
   * When false (default), only the changed attributes are stored for updates.
   */
  fullSnapshotOnUpdate?: boolean
  /**
   * List of attribute names to ignore when computing changed fields on updates
   * (e.g. timestamps or derived columns like updatedAt)
   */
  ignoredFieldsOnUpdate?: string[]
  /**
   * List of attribute names that should be masked in audit payloads (oldValues/newValues)
   * The stored value will be the string '******'.
   */
  hiddenFields?: string[]
  /**
   * Database connection used to write audits. Defaults to Lucid's default connection.
   * Audits always join the audited model's transaction when it runs on this connection.
   */
  connection?: string
}

export interface ResolvedAuditingConfig {
  userResolver: UserResolver
  tenantResolver: TenantResolver | null
  resolvers: Record<string, Resolver>
  fullSnapshotOnUpdate: boolean
  ignoredFieldsOnUpdate: string[]
  hiddenFields: string[]
  connection?: string
}

/**
 * Everything resolved from the current HTTP request for one audit.
 */
export interface AuditContext {
  user: AuditUser | null
  tenantId: number | string | null
  metadata: Record<string, unknown>
}

/**
 * Per-model overrides, declared as static properties on an auditable model.
 */
export interface AuditableModelOptions {
  /** Value stored in `auditable_type`. Defaults to the class name. */
  auditableType?: string
  /** Extra fields masked for this model, merged with the global `hiddenFields`. */
  auditHiddenFields?: string[]
  /** Extra fields ignored on update for this model, merged with `ignoredFieldsOnUpdate`. */
  auditIgnoredFields?: string[]
}

export interface AuditingService {
  /**
   * Runs `callback` with an explicit audit context (commands, jobs, seeders).
   * Keys left out are still resolved from the HTTP request, when there is one.
   */
  withContext<T>(context: Partial<AuditContext>, callback: () => T): T
  /** Resolves user, tenant and metadata at once for the current request. */
  getAuditContext(ctx?: HttpContext | null): Promise<AuditContext>
  getUserForContext(ctx?: HttpContext | null): Promise<AuditUser | null>
  getTenantIdForContext(ctx?: HttpContext | null): Promise<number | string | null>
  getMetadataForContext(ctx?: HttpContext | null): Promise<Record<string, unknown>>
  /** Field rules for a model class (global config merged with its static options). */
  getFieldRules(model: AuditableModelOptions): FieldRules
  getConnection(): string | undefined
  isFullSnapshotOnUpdate(): boolean
  getIgnoredFieldsOnUpdate(): string[]
  getHiddenFields(): string[]
}
