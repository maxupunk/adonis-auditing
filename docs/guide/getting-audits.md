# Getting audits

`Audit` instances can be fetched very easily thanks to the `Auditable` mixin.

## Retrieving audits
Using a `Book` model as an example:

```typescript
const book = await Book.firstOrFail()

// All audits, oldest first
const audits = await book.audits()

// Oldest / newest audit
const first = await book.audits().first()
const last = await book.audits().last()

// Query builder, to filter or paginate
const updates = await book.audits().query().where('event', 'update').paginate(1, 20)
```

`audits()` is lazy: no query runs until it is awaited or one of its methods is called. It runs inside the model's transaction when there is one.

To query the `Audit` model directly, compare ids as strings (the `auditable_id`, `user_id` and `tenant_id` columns are strings, so integer, UUID and ULID keys are all supported):

```ts
import { Audit } from 'adonis-auditing'

await Audit.query().where('auditableType', 'Book').where('auditableId', String(book.id))
```

## Reverting changes
```ts
// Load the values the model had before its latest update, then persist them
await book.revert()
await book.save()

// Load the old or new values of any audit of this model
book.transitionTo(audit, 'old')
```

- `revert()` uses the latest `update` audit and throws `E_AUDITABLE_CANNOT_REVERT` when there is none.
- Masked (`'******'`) values are never written back, and date columns are restored as Luxon `DateTime`.
- `transitionTo()` throws `E_AUDITABLE_WRONG_TYPE`, `E_AUDITABLE_WRONG_INSTANCE`, `E_AUDITABLE_LOAD_NULL` or `E_AUDITABLE_INCOMPATIBLE_ATTRIBUTES` (see `errors` exported by the package).

## Events
Each audit emits `audit:create`, `audit:update` or `audit:delete` with the audit id. Inside a transaction they are emitted after the commit; a failing listener is logged and never fails the save.

```ts
import emitter from '@adonisjs/core/services/emitter'
import { Audit } from 'adonis-auditing'

emitter.on('audit:update', async (id) => {
  const audit = await Audit.findOrFail(id)
})
```

## Audit model
The `Audit` model is a Lucid model that represents the audit table. It has the following columns:

- `id`: The unique identifier of the audit.
- `userId` / `userType`: The user returned by the user resolver (or `withContext`).
- `auditableId`: The identifier of the audited model.
- `auditableType`: The type of the audited model.
- `event`: `create`, `update` or `delete`.
- `oldValues`: The old values of the audited model.
- `newValues`: The new values of the audited model.
- `metadata`: Resolved metadata.
- `tenantId`: Tenant identifier (tenant resolver or the model's `tenantId`).
- `createdAt`: The date and time when the audit was created.
- `updatedAt`: The date and time when the audit was last updated.
