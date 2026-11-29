# Model Setup

Setting up the model for auditing is a simple process.
You only need to add the `Auditable` mixin using the `compose` helper to extends the model with the auditing features.

To install the package and all its dependencies, please refer to the [Installation](/guide/installation) section.

```typescript
import { DateTime } from 'luxon'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { compose } from '@adonisjs/core/helpers'
import { Auditable } from 'adonis-auditing'

export default class Book extends compose(BaseModel, Auditable) {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare title: string

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
```

## Ignored fields during updates
If your model has fields that change frequently and should not trigger an audit (like `updatedAt`), configure them in `config/auditing.ts` using `ignoredFieldsOnUpdate`. When only ignored fields change, no audit will be created for that update. When non-ignored fields change, the ignored ones are excluded from the diff.

See [General configuration > Update events options](/guide/general-configuration#update-events-options) for details.

## Per-model options
Static properties tune auditing for one model, on top of the global config:

```ts
export default class User extends compose(BaseModel, Auditable) {
  // Value stored in auditable_type (default: the class name).
  // Set it explicitly to keep history stable across class renames.
  static auditableType = 'user'
  // Masked as '******' for this model, merged with the global hiddenFields
  static auditHiddenFields = ['password', 'rememberMeToken']
  // Ignored on update for this model, merged with ignoredFieldsOnUpdate
  static auditIgnoredFields = ['updatedAt', 'lastLoginAt']
}
```

## What is not audited
Audits are written by model hooks, so operations that skip hooks are **not** audited: query-builder updates/deletes (`Book.query().where(...).update()` / `.delete()`) and raw queries. Use model instances (`save()`, `delete()`, `Model.create()`, `createMany()`) for audited changes.

## Multitenancy
If your model tracks multitenancy using a `tenantId` property (for example, models extending a `TenantBaseModel`), the auditing system copies `tenantId` from the model instance to the `Audit` record, unless a configured `tenantResolver` returns a tenant first.

The default migration already creates a nullable `tenant_id` column.

Notes:
- You do not need to persist `tenantId` on the audited model for the copy to happen; a non-persisted property on the instance is sufficient.
- If you do persist `tenantId` on your model, remember to add the corresponding column on the model's table as well.
