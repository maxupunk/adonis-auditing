# General configuration

Auditing configuration is located in the `config/auditing.ts` file. By default, the file looks like this:

```typescript
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
})
```

## User resolver
User resolver, under the `userResolver` key, is a special resolver that is used to resolve the user who is responsible for the action. By default, it is set to `() => import('#audit_resolvers/user_resolver')`. You can change it to your custom resolver if needed.

## Resolvers
Resolvers, under the `resolvers` key, are used to resolve complementary metadata for the audit log. By default, there are three resolvers: `ip_address`, `user_agent`, and `url`. You can add your custom resolvers if needed.

Metadata resolvers run **once per HTTP request**: every audit written during the same request reuses the result. All resolvers (user, tenant and metadata) are built through the IoC container, so they can use `@inject()`.

## Connection
By default audits are written to Lucid's default connection. Use `connection` to store them elsewhere:

```ts
export default defineConfig({
  // ...
  connection: 'audit_db',
})
```

When an audited model is saved inside a transaction on the same connection as the audits, the audit joins that transaction: a rollback discards it, and `audit:*` events are only emitted after the commit. A transaction on any other connection is never reused: the audit is written on the audits connection. For nested transactions (savepoints), events are emitted when the savepoint is released.

## Update events options

### fullSnapshotOnUpdate
When `fullSnapshotOnUpdate` is set to `true`, update events will store full snapshots of the model in `oldValues` and `newValues` (including unchanged attributes like `id`). When `false` (default), only the changed attributes are stored for update events.

Example:
```ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: { /* ... */ },
  fullSnapshotOnUpdate: true,
})
```

Notes:
- This option does not affect create/delete events.
- Useful when you want self-contained audit entries without having to re-fetch model state for context.

### ignoredFieldsOnUpdate
Use `ignoredFieldsOnUpdate` to provide a list of attribute names that should be ignored when computing the diff for update events (e.g. timestamps like `updatedAt`). If only ignored fields change, then no audit is created for that update. If there are changes in non-ignored fields, the ignored ones will not appear in the update diff.

Example:
```ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: { /* ... */ },
  ignoredFieldsOnUpdate: ['updatedAt', 'lastSeenAt'],
})
```

Default values:
- `fullSnapshotOnUpdate`: `false`
- `ignoredFieldsOnUpdate`: `[]`

### hiddenFields
Use `hiddenFields` to provide a list of attribute names whose values must be masked in the persisted audits. When a key is listed here, its value will be stored as the literal string "******" in `oldValues`/`newValues` for all events (create, update, delete). This helps prevent leaking sensitive information (e.g., passwords, tokens, secrets) while still preserving the audit trail structure.

Example:
```ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: { /* ... */ },
  hiddenFields: ['password', 'token'],
})
```

Notes:
- Masking happens after diff/snapshot computation. The set of keys included in each audit entry remains the same; only values for the listed keys are replaced by "******".
- This option applies to `create`, `update` (both diff and full snapshot modes), and `delete` events.

Default values:
- `hiddenFields`: `[]`

## Multitenancy
The tenant stored in `tenant_id` is resolved in this order:

1. `tenantResolver` (from the HTTP context), when configured and it returns a tenant;
2. the `tenantId` property of the audited model instance (persisted or not).

```ts
export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  tenantResolver: () => import('#audit_resolvers/tenant_resolver'),
  // ...
})
```

The `tenant_id` column is created by the default migration. If you upgrade from a version without it:

```ts
this.schema.alterTable('audits', (table) => {
  table.integer('tenant_id').nullable() // or table.string() if tenants use UUID/ULID
})
```

## Auditing outside HTTP requests
Commands, queue jobs and seeders have no HTTP context, so the user and tenant are `null` by default. Provide them explicitly with `withContext`; every audit written inside the callback (including awaited code) uses them:

```ts
import auditing from 'adonis-auditing/services/main'

await auditing.withContext(
  { user: { id: '1', type: 'System' }, metadata: { source: 'import' } },
  () => Book.createMany(rows)
)
```

Keys you leave out are still resolved from the HTTP request when there is one.
