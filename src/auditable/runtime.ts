import { RuntimeException } from '@adonisjs/core/exceptions'
import type { EmitterService, LoggerService } from '@adonisjs/core/types'
import type { AuditingService } from '../types.js'

/**
 * Services the auditable mixin depends on. Bound by the AuditingProvider,
 * which keeps models decoupled from the application container.
 */
export interface AuditingRuntime {
  manager: AuditingService
  emitter: EmitterService
  logger: LoggerService
}

export type AuditingRuntimeResolver = () => Promise<AuditingRuntime>

let factory: AuditingRuntimeResolver | null = null
let cached: Promise<AuditingRuntime> | null = null

export function bindAuditingRuntime(resolver: AuditingRuntimeResolver) {
  factory = resolver
  cached = null
}

/**
 * Unbinds the runtime. When a resolver is given, only unbinds if it is still
 * the bound one, so an app shutting down never unbinds another app's runtime.
 */
export function unbindAuditingRuntime(resolver?: AuditingRuntimeResolver) {
  if (resolver && resolver !== factory) return
  factory = null
  cached = null
}

/**
 * Resolves the runtime once and reuses it for every subsequent audit.
 */
export function getAuditingRuntime(): Promise<AuditingRuntime> {
  if (!factory) {
    return Promise.reject(
      new RuntimeException(
        'Auditing is not ready. Register "adonis-auditing/auditing_provider" in adonisrc.ts and boot the app before saving auditable models'
      )
    )
  }
  if (!cached) {
    cached = factory().catch((error) => {
      cached = null
      throw error
    })
  }
  return cached
}
