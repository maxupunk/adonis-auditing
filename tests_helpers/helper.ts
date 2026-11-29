import { getActiveTest } from '@japa/runner'
import { join } from 'node:path'
import { IgnitorFactory } from '@adonisjs/core/factories'
import { defineConfig as defineLucidConfig } from '@adonisjs/lucid'
import { defineConfig } from '../src/define_config.js'
import stringHelpers from '@adonisjs/core/helpers/string'
import type { Database } from '@adonisjs/lucid/database'
import type { UserResolver, TenantResolver, Resolver } from '../src/types.js'

class FakeUserResolver implements UserResolver {
  async resolve() {
    return { id: '1', type: 'User' }
  }
}

class FakeTenantResolver implements TenantResolver {
  constructor(private tenantId: number | string | null) {}
  async resolve() {
    return this.tenantId ? { id: this.tenantId } : null
  }
}

class FooResolver implements Resolver {
  async resolve() {
    return 'bar'
  }
}

class FailingUserResolver implements UserResolver {
  async resolve(): Promise<{ id: string; type: string } | null> {
    throw new Error('Resolver explosion!')
  }
}

interface SetupOverrides {
  auditing?: {
    fullSnapshotOnUpdate?: boolean
    ignoredFieldsOnUpdate?: string[]
    hiddenFields?: string[]
    tenantId?: number | string | null
    failingUserResolver?: boolean
  }
}

export async function setupApp(overrides?: SetupOverrides) {
  const test = getActiveTest()
  if (!test) throw new Error('Cannot use "setupApp" outside of a Japa test')

  const { fs } = test.context
  // Ensure the plugin's root exists; use a relative path so it doesn't double-join on Windows
  await fs.mkdir('.', { recursive: true })

  const filename = stringHelpers.slug(test.options.title)

  // Create tenantResolver factory if tenantId is provided
  const tenantResolverConfig =
    overrides?.auditing?.tenantId !== undefined
      ? async () => ({
          default: class extends FakeTenantResolver {
            constructor() {
              super(overrides!.auditing!.tenantId!)
            }
          },
        })
      : undefined

  const ignitor = new IgnitorFactory()
    .withCoreProviders()
    .withCoreConfig()
    .merge({
      config: {
        database: defineLucidConfig({
          connection: 'sqlite',
          connections: {
            sqlite: {
              client: 'better-sqlite3',
              connection: { filename: join(fs.basePath, `db-${filename}.sqlite3`), debug: true },
              useNullAsDefault: true,
            },
            secondary: {
              client: 'better-sqlite3',
              connection: { filename: join(fs.basePath, `db-${filename}-secondary.sqlite3`) },
              useNullAsDefault: true,
            },
          },
        }),
        auditing: defineConfig({
          userResolver: overrides?.auditing?.failingUserResolver
            ? async () => ({ default: FailingUserResolver })
            : async () => ({ default: FakeUserResolver }),
          tenantResolver: tenantResolverConfig,
          resolvers: {
            foo: async () => ({ default: FooResolver }),
          },
          fullSnapshotOnUpdate: overrides?.auditing?.fullSnapshotOnUpdate,
          ignoredFieldsOnUpdate: overrides?.auditing?.ignoredFieldsOnUpdate,
          hiddenFields: overrides?.auditing?.hiddenFields,
        }),
      },
      rcFileContents: {
        providers: [
          () => import('@adonisjs/lucid/database_provider'),
          () => import('../providers/auditing_provider.js'),
        ],
      },
    })
    .create(fs.baseUrl)

  const app = ignitor.createApp('web')
  await app.init()
  await app.boot()

  const db = await app.container.make('lucid.db')
  // Same container-bound emitter the auditing provider hands to the auditable mixin
  const emitter = await app.container.make('emitter')
  const auditing = await app.container.make('auditing.manager')

  test.cleanup(async () => {
    await db.manager.closeAll()
    await app.terminate()
  })

  return { app, db, emitter, auditing }
}

export async function resetTables(db: Database) {
  const test = getActiveTest()
  if (!test) throw new Error('Cannot use "resetTables" outside of a Japa test')

  test.cleanup(async () => {
    await db.connection().schema.dropTableIfExists('users')
    await db.connection().schema.dropTableIfExists('books')
    await db.connection().schema.dropTableIfExists('movies')
    await db.connection().schema.dropTableIfExists('products')
    await db.connection().schema.dropTableIfExists('documents')
    await db.connection().schema.dropTableIfExists('audits')
  })

  await db.connection().schema.createTable('users', (table) => {
    table.increments('id').notNullable()
    table.string('name').unique().notNullable()
    table.timestamps()
  })

  await db.connection().schema.createTable('books', (table) => {
    table.increments('id').notNullable()
    table.string('name').unique().notNullable()
    table.timestamps()
  })

  await db.connection().schema.createTable('movies', (table) => {
    table.increments('id').notNullable()
    table.string('name').unique().notNullable()
    table.timestamps()
  })

  await db.connection().schema.createTable('products', (table) => {
    table.increments('product_id').primary()
    table.string('title').notNullable()
    table.timestamps()
  })

  await db.connection().schema.createTable('documents', (table) => {
    table.increments('id').notNullable()
    table.string('name').notNullable()
    table.json('data').nullable()
    table.timestamp('published_at').nullable()
  })

  // Mirrors stubs/migration.stub
  await db.connection().schema.createTable('audits', (table) => {
    table.increments('id').notNullable()
    table.string('user_type').nullable()
    table.string('user_id').nullable()
    table.string('tenant_id').nullable()
    table.string('event', 16).notNullable()
    table.string('auditable_type').notNullable()
    table.string('auditable_id').notNullable()
    table.jsonb('old_values').nullable()
    table.jsonb('new_values').nullable()
    table.jsonb('metadata').nullable()
    table.timestamp('created_at', { useTz: true })
    table.timestamp('updated_at', { useTz: true })
    table.index(['auditable_type', 'auditable_id'])
    table.index(['user_type', 'user_id'])
    table.index(['tenant_id', 'created_at'])
  })
}
