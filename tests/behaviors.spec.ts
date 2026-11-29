import { test } from '@japa/runner'
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import { resetTables, setupApp } from '../tests_helpers/helper.js'
import Audit from '../src/audit.js'
import { withAuditable } from '../src/auditable/factory.js'
import { diffValues, isSameValue, maskValues, MASK } from '../src/utils/values.js'

function defineBook() {
  class Book extends compose(BaseModel, withAuditable()) {
    @column()
    declare id: number

    @column()
    declare name: string
  }
  return Book
}

test.group('Value helpers', () => {
  test('isSameValue compares by value', ({ assert }) => {
    assert.isTrue(isSameValue(1, 1))
    assert.isFalse(isSameValue(1, '1'))
    assert.isFalse(isSameValue(null, {}))
    assert.isTrue(isSameValue(new Date(5), new Date(5)))
    assert.isTrue(isSameValue(DateTime.fromMillis(5), DateTime.fromMillis(5)))
    assert.isTrue(isSameValue({ a: [1, 2] }, { a: [1, 2] }))
    assert.isFalse(isSameValue({ a: 1 }, { a: 2 }))
  })

  test('maskValues masks hidden keys and returns a copy', ({ assert }) => {
    const source = { a: 1, b: 2 }
    const masked = maskValues(source, new Set(['b']))
    assert.deepEqual(masked, { a: 1, b: MASK })
    assert.notStrictEqual(maskValues(source, new Set()), source)
  })

  test('diffValues returns only relevant changes', ({ assert }) => {
    assert.isNull(diffValues({ a: 1 }, { a: 1 }, new Set()))
    assert.isNull(diffValues({ a: 1 }, { a: 2 }, new Set(['a'])))
    assert.deepEqual(diffValues({ a: 1, b: 1 }, { a: 2, b: 1 }, new Set()), {
      oldValues: { a: 1 },
      newValues: { a: 2 },
    })
  })
})

test.group('Auditable behaviors', (group) => {
  group.each.timeout(10000)

  test('audit is rolled back with the model transaction', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    const trx = await db.transaction()
    const book = new Book()
    book.name = 'Rolled back'
    book.useTransaction(trx)
    await book.save()
    await trx.rollback()

    assert.lengthOf(await Audit.query().where('auditableType', 'Book'), 0)
  })

  test('audit is committed with the model transaction', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    await db.transaction(async (trx) => {
      await Book.create({ name: 'Committed' }, { client: trx })
    })

    assert.lengthOf(await Audit.query().where('auditableType', 'Book'), 1)
  })

  test('audits() is lazy and ordered', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    const unsaved = new Book()
    assert.lengthOf(await unsaved.audits(), 0)

    const book = await Book.create({ name: 'A' })
    book.name = 'B'
    await book.save()

    const audits = await book.audits()
    assert.deepEqual(
      audits.map((audit) => audit.event),
      ['create', 'update']
    )
    assert.equal((await book.audits().first())!.event, 'create')
    assert.equal((await book.audits().last())!.event, 'update')
    assert.lengthOf(await book.audits().query().where('event', 'update'), 1)
  })

  test('revert without any update throws E_AUDITABLE_CANNOT_REVERT', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    const book = await Book.create({ name: 'Only created' })
    await assert.rejects(() => book.revert(), /Cannot revert, missing audit/)
  })

  test('revert never writes the mask into hidden fields', async ({ assert }) => {
    const { db } = await setupApp({ auditing: { hiddenFields: ['name'] } })
    await resetTables(db)
    const Book = defineBook()

    const book = await Book.create({ name: 'Secret v1' })
    book.name = 'Secret v2'
    await book.save()

    await book.revert()
    assert.equal(book.name, 'Secret v2')
  })

  test('JSON columns do not produce false diffs and datetimes are restored', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)

    class Document extends compose(BaseModel, withAuditable()) {
      @column()
      declare id: number

      @column()
      declare name: string

      @column({ prepare: (value) => JSON.stringify(value), consume: (value) => JSON.parse(value) })
      declare data: Record<string, unknown>

      @column.dateTime()
      declare publishedAt: DateTime | null
    }

    const publishedAt = DateTime.fromISO('2026-01-01T10:00:00.000Z')
    const doc = await Document.create({ name: 'v1', data: { tags: ['a'] }, publishedAt })

    // Same content, new reference: not a change
    doc.data = { tags: ['a'] }
    await doc.save()
    assert.lengthOf(await doc.audits(), 1)

    doc.publishedAt = DateTime.fromISO('2026-02-01T10:00:00.000Z')
    await doc.save()
    await doc.revert()
    assert.isTrue(DateTime.isDateTime(doc.publishedAt))
    assert.isTrue(doc.publishedAt!.equals(publishedAt))
  })

  test('a failing audit listener does not fail the save', async ({ assert }) => {
    const { db, emitter } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    emitter.on('audit:create', () => {
      throw new Error('listener explosion')
    })

    const book = await Book.create({ name: 'Survives' })
    assert.isDefined(book.id)
    assert.lengthOf(await book.audits(), 1)
  })

  test('per-model options: auditableType, hidden and ignored fields', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)

    class Product extends compose(BaseModel, withAuditable()) {
      static table = 'products'
      static auditableType = 'catalog.product'
      static auditHiddenFields = ['title']
      static auditIgnoredFields = ['updatedAt']

      @column({ isPrimary: true })
      declare productId: number

      @column()
      declare title: string

      @column.dateTime({ autoCreate: true, autoUpdate: true })
      declare updatedAt: DateTime
    }

    const product = await Product.create({ title: 'Keyboard' })
    const created = await product.audits().first()
    assert.equal(created!.auditableType, 'catalog.product')
    assert.equal(created!.newValues!.title, MASK)

    product.title = 'Mouse'
    await product.save()
    const updated = await product.audits().last()
    assert.deepEqual(Object.keys(updated!.newValues!), ['title'])
  })
})

test.group('AuditingManager', (group) => {
  group.each.timeout(10000)

  test('resolves the audit context in one call and memoizes metadata per request', async ({
    assert,
  }) => {
    const { app, auditing } = await setupApp()
    const { HttpContextFactory } = await import('@adonisjs/core/factories/http')

    const ctx = new HttpContextFactory().create()
    const first = await auditing.getAuditContext(ctx)
    assert.deepEqual(first, {
      user: { id: '1', type: 'User' },
      tenantId: null,
      metadata: { foo: 'bar' },
    })

    // Same request: the metadata promise is reused
    assert.strictEqual(auditing.getMetadataForContext(ctx), auditing.getMetadataForContext(ctx))
    // Another request: resolved again
    const other = new HttpContextFactory().create()
    assert.notStrictEqual(
      auditing.getMetadataForContext(other),
      auditing.getMetadataForContext(ctx)
    )

    // No HTTP context available (e.g. console): empty context, no throw
    assert.deepEqual(await auditing.getAuditContext(null), {
      user: null,
      tenantId: null,
      metadata: {},
    })
    assert.isDefined(app)
  })
})

test.group('Explicit audit context and transactional events', (group) => {
  group.each.timeout(10000)

  test('withContext sets user, tenant and metadata outside HTTP', async ({ assert }) => {
    const { db, auditing } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    const book = await auditing.withContext(
      { user: { id: '42', type: 'Admin' }, tenantId: 7, metadata: { source: 'seeder' } },
      () => Book.create({ name: 'Seeded' })
    )

    const audit = await book.audits().first()
    assert.equal(audit!.userId, '42')
    assert.equal(audit!.userType, 'Admin')
    assert.equal(audit!.tenantId, 7)
    assert.deepEqual(audit!.metadata, { source: 'seeder' })

    // Outside the scope the context is gone
    book.name = 'Updated'
    await book.save()
    assert.isNull((await book.audits().last())!.userId)
  })

  test('resolved tenant takes priority over the model tenantId', async ({ assert }) => {
    const { db, auditing } = await setupApp()
    await resetTables(db)

    class TenantBook extends compose(BaseModel, withAuditable()) {
      static table = 'books'
      @column()
      declare id: number
      @column()
      declare name: string
      declare tenantId: number
    }

    const book = new TenantBook()
    book.name = 'Scoped'
    book.tenantId = 1
    await auditing.withContext({ tenantId: 99 }, () => book.save())
    assert.equal((await book.audits().first())!.tenantId, 99)
  })

  test('events wait for commit and are skipped on rollback', async ({ assert }) => {
    const { db, emitter } = await setupApp()
    await resetTables(db)
    const Book = defineBook()

    const seen: number[] = []
    emitter.on('audit:create', (id) => {
      seen.push(id)
    })

    const rolledBack = await db.transaction()
    await Book.create({ name: 'Nope' }, { client: rolledBack })
    await rolledBack.rollback()
    assert.deepEqual(seen, [])

    const committed = await db.transaction()
    await Book.create({ name: 'Yes' }, { client: committed })
    assert.deepEqual(seen, [], 'not emitted before commit')
    await committed.commit()
    await new Promise((resolve) => setImmediate(resolve))
    assert.lengthOf(seen, 1)
    assert.isNotNull(await Audit.find(seen[0]), 'listener can read the committed audit')
  })
})

test.group('Connections and resolver failures', (group) => {
  group.each.timeout(10000)

  test('a transaction on another connection is not reused for audits', async ({ assert }) => {
    const { db } = await setupApp()
    await resetTables(db)

    const secondary = db.connection('secondary')
    await secondary.schema.dropTableIfExists('notes')
    await secondary.schema.createTable('notes', (table) => {
      table.increments('id')
      table.string('body')
    })

    class Note extends compose(BaseModel, withAuditable()) {
      static connection = 'secondary'
      @column({ isPrimary: true })
      declare id: number
      @column()
      declare body: string
    }

    // The audits table only exists on the primary connection
    await secondary.transaction(async (trx) => {
      const note = await Note.create({ body: 'hello' }, { client: trx })
      assert.lengthOf(await note.audits(), 1)
    })

    assert.lengthOf(await Audit.query().where('auditableType', 'Note'), 1)
    await secondary.schema.dropTableIfExists('notes')
  })

  test('a failing user resolver yields a null user within a request', async ({ assert }) => {
    const { auditing } = await setupApp({ auditing: { failingUserResolver: true } })
    const { HttpContextFactory } = await import('@adonisjs/core/factories/http')

    const context = await auditing.getAuditContext(new HttpContextFactory().create())
    assert.isNull(context.user)
    assert.deepEqual(context.metadata, { foo: 'bar' })
  })
})
