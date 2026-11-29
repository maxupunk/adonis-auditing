import { configProvider } from '@adonisjs/core'
import type { ApplicationService, ConfigProvider } from '@adonisjs/core/types'
import type { AuditingConfig, LazyResolver, ResolvedAuditingConfig } from './types.js'

/**
 * Config provider that also exposes the audits connection synchronously, so
 * the provider can bind `Audit.connection` at boot without importing resolvers.
 */
export type AuditingConfigProvider = ConfigProvider<ResolvedAuditingConfig> & {
  connection?: string
}

/**
 * Imports a resolver module and builds its default export through the
 * container, so resolvers can rely on dependency injection.
 */
async function makeResolver<T>(app: ApplicationService, importer: LazyResolver<T>): Promise<T> {
  const { default: ResolverClass } = await importer()
  return app.container.make(ResolverClass) as Promise<T>
}

export function defineConfig(config: AuditingConfig): AuditingConfigProvider {
  const provider = configProvider.create<ResolvedAuditingConfig>(async (app) => {
    const [userResolver, tenantResolver, resolverEntries] = await Promise.all([
      makeResolver(app, config.userResolver),
      config.tenantResolver ? makeResolver(app, config.tenantResolver) : null,
      Promise.all(
        Object.entries(config.resolvers ?? {}).map(
          async ([key, importer]) => [key, await makeResolver(app, importer)] as const
        )
      ),
    ])

    return {
      userResolver,
      tenantResolver,
      resolvers: Object.fromEntries(resolverEntries),
      fullSnapshotOnUpdate: config.fullSnapshotOnUpdate ?? false,
      ignoredFieldsOnUpdate: config.ignoredFieldsOnUpdate ?? [],
      hiddenFields: config.hiddenFields ?? [],
      connection: config.connection,
    }
  })
  return { ...provider, connection: config.connection }
}
