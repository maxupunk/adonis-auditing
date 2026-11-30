import { test } from '@japa/runner'
import { AceFactory } from '@adonisjs/core/factories'
import Configure from '@adonisjs/core/commands/configure'
import type { FileSystem } from '@japa/file-system'
import { ID_TYPE_PROMPT } from '../configure.js'

const PACKAGE = 'adonis-auditing'

/**
 * Minimal AdonisJS app on disk and an ace kernel that resolves this package
 * from source, so the real `configure` hook runs.
 */
async function setupConfigure(fs: FileSystem, args: string[] = []) {
  await fs.create('package.json', JSON.stringify({ name: 'app', type: 'module' }, null, 2))
  await fs.create('adonisrc.ts', 'export default defineConfig({})')
  await fs.create('tsconfig.json', JSON.stringify({ compilerOptions: {} }))

  const ace = await new AceFactory().make(fs.baseUrl, {
    importer: (path) => (path === PACKAGE ? import('../index.js') : import(path)),
  })
  await ace.app.init()
  ace.ui.switchMode('raw')

  const command = await ace.create(Configure, [PACKAGE, ...args])
  return { command }
}

async function readMigration(fs: FileSystem) {
  const [file] = await fs.readDir('database/migrations')
  return fs.contents(`database/migrations/${file.path.split(/[\\/]/).pop()}`)
}

test.group('Configure', (group) => {
  group.each.timeout(20000)

  test('--id-type=integer creates integer id columns', async ({ fs, assert }) => {
    const { command } = await setupConfigure(fs, ['--id-type=integer'])
    await command.exec()
    command.assertSucceeded()

    const migration = await readMigration(fs)
    assert.include(migration, "table.integer('user_id').nullable()")
    assert.include(migration, "table.integer('tenant_id').nullable()")
    assert.include(migration, "table.integer('auditable_id').notNullable()")
    assert.notInclude(migration, '{{')

    await assert.fileExists('config/auditing.ts')
    await assert.fileContains('package.json', '#audit_resolvers/*')
  })

  test('--id-type=string creates string id columns', async ({ fs, assert }) => {
    const { command } = await setupConfigure(fs, ['--id-type=string'])
    await command.exec()
    command.assertSucceeded()

    const migration = await readMigration(fs)
    assert.include(migration, "table.string('user_id').nullable()")
    assert.include(migration, "table.string('tenant_id').nullable()")
    assert.include(migration, "table.string('auditable_id').notNullable()")
  })

  test('asks the id type when the flag is missing', async ({ fs, assert }) => {
    const { command } = await setupConfigure(fs)
    command.prompt.trap(ID_TYPE_PROMPT).replyWith('string')

    await command.exec()
    command.assertSucceeded()

    assert.include(await readMigration(fs), "table.string('auditable_id').notNullable()")
  })

  test('rejects an invalid --id-type', async ({ fs, assert }) => {
    const { command } = await setupConfigure(fs, ['--id-type=uuid'])
    await command.exec()

    command.assertFailed()
    await assert.fileNotExists('config/auditing.ts')
  })
})
