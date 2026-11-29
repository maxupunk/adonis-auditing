import type ConfigureCommand from '@adonisjs/core/commands/configure'
import { readFile, writeFile } from 'node:fs/promises'
import { stubsRoot } from './stubs/main.js'

const RESOLVER_STUBS = [
  'ip_address_resolver',
  'user_agent_resolver',
  'url_resolver',
  'user_resolver',
  'tenant_resolver',
] as const

const IMPORT_ALIAS = '#audit_resolvers/*'
const IMPORT_TARGET = './app/audit_resolvers/*.js'

/**
 * Registers the `#audit_resolvers/*` subpath import. TypeScript (NodeNext)
 * and Node both resolve it from package.json, so tsconfig.json is untouched.
 */
async function registerImportAlias(command: ConfigureCommand) {
  const packageJsonPath = command.app.makePath('package.json')
  const raw = await readFile(packageJsonPath, 'utf-8')
  const packageJson = JSON.parse(raw)
  if (packageJson.imports?.[IMPORT_ALIAS]) return

  packageJson.imports = { ...packageJson.imports, [IMPORT_ALIAS]: IMPORT_TARGET }
  const indent = raw.match(/^[ \t]+(?=")/m)?.[0] ?? 2
  await writeFile(packageJsonPath, JSON.stringify(packageJson, null, indent) + '\n', 'utf-8')
}

export async function configure(command: ConfigureCommand) {
  const codemods = await command.createCodemods()

  await codemods.makeUsingStub(stubsRoot, 'migration.stub', { time: Date.now() })
  await codemods.makeUsingStub(stubsRoot, 'config.stub', {})

  await codemods.updateRcFile((transformer) => {
    transformer.addProvider('adonis-auditing/auditing_provider')
    transformer.setDirectory('audit_resolvers', 'app/audit_resolvers')
  })

  for (const stub of RESOLVER_STUBS) {
    await codemods.makeUsingStub(stubsRoot, `resolvers/${stub}.stub`, {})
  }

  try {
    await registerImportAlias(command)
  } catch (error) {
    command.logger.warning(
      `Could not register "${IMPORT_ALIAS}" in package.json imports, add it manually: ` +
        (error instanceof Error ? error.message : String(error))
    )
  }
}
