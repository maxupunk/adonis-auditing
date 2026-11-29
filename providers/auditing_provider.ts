import { RuntimeException } from '@adonisjs/core/exceptions'
import { configProvider } from '@adonisjs/core'
import Audit from '../src/audit.js'
import AuditingManager from '../src/manager.js'
import {
  bindAuditingRuntime,
  unbindAuditingRuntime,
  type AuditingRuntimeResolver,
} from '../src/auditable/runtime.js'
import type { AuditingConfigProvider } from '../src/define_config.js'
import type { ApplicationService } from '@adonisjs/core/types'
import type { AuditingService, ResolvedAuditingConfig } from '../src/types.js'
// Loads the `'lucid.db'` container binding type (needed by isolated dts builds)
import type {} from '@adonisjs/lucid/database_provider'

declare module '@adonisjs/core/types' {
  export interface ContainerBindings {
    'auditing.manager': AuditingService
  }
}

export default class AuditingProvider {
  #runtime?: AuditingRuntimeResolver

  constructor(protected app: ApplicationService) {}

  register() {
    this.app.container.singleton('auditing.manager', async () => {
      const auditingConfig = this.app.config.get<AuditingConfigProvider>('auditing')
      const config = await configProvider.resolve<ResolvedAuditingConfig>(this.app, auditingConfig)

      if (!config) {
        throw new RuntimeException(
          'Invalid config exported from "config/auditing.ts" file. Make sure to use the defineConfig method'
        )
      }

      const logger = await this.app.container.make('logger')
      return new AuditingManager(config, logger, this.app)
    })
  }

  /**
   * Hands the auditable mixin a lazy accessor to its dependencies. Nothing is
   * resolved until the first audit, so resolvers are not imported at boot.
   */
  async boot() {
    const { container } = this.app
    // Effective audits connection (configured one, else Lucid's primary), so
    // a model transaction is only joined when it runs on that same connection.
    // (all providers are registered before boot, so provider order does not matter)
    const configured = this.app.config.get<AuditingConfigProvider | undefined>('auditing')
    const db = container.hasBinding('lucid.db') ? await container.make('lucid.db') : undefined
    Audit.connection = configured?.connection ?? db?.primaryConnectionName

    this.#runtime = async () => {
      const [manager, emitter, logger] = await Promise.all([
        container.make('auditing.manager'),
        container.make('emitter'),
        container.make('logger'),
      ])
      return { manager, emitter, logger }
    }
    bindAuditingRuntime(this.#runtime)
  }

  async shutdown() {
    unbindAuditingRuntime(this.#runtime)
  }
}
