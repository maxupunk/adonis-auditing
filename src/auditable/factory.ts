import {
  afterCreate,
  afterDelete,
  afterUpdate,
  beforeDelete,
  beforeUpdate,
} from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import Audit from '../audit.js'
import {
  E_AUDITABLE_CANNOT_REVERT,
  E_AUDITABLE_INCOMPATIBLE_ATTRIBUTES,
  E_AUDITABLE_LOAD_NULL,
  E_AUDITABLE_WRONG_INSTANCE,
  E_AUDITABLE_WRONG_TYPE,
} from '../errors.js'
import { AuditsCursor } from './cursor.js'
import { getAuditingRuntime } from './runtime.js'
import { diffValues, MASK, maskValues } from '../utils/values.js'
import type { BaseModel } from '@adonisjs/lucid/orm'
import type { LucidModel, ModelAdapterOptions, ModelObject } from '@adonisjs/lucid/types/model'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import type { NormalizeConstructor } from '../utils/normalized_constructor.js'
import type { EventType } from './events.js'
import type { AuditableModelOptions, FieldRules } from '../types.js'

export { AuditsCursor } from './cursor.js'

type AuditableClass = LucidModel & AuditableModelOptions

interface AuditValues {
  oldValues: ModelObject | null
  newValues: ModelObject | null
}

function modelClass(model: InstanceType<LucidModel>): AuditableClass {
  return model.constructor as AuditableClass
}

/**
 * Value stored in `auditable_type`: `static auditableType` or the class name.
 */
function auditableTypeOf(model: InstanceType<LucidModel>): string {
  const Model = modelClass(model)
  return Model.auditableType ?? Model.name
}

/**
 * Ids are persisted as strings: the audits table stores integer, UUID and
 * ULID keys alike, and some drivers (better-sqlite3) would bind numbers as REAL.
 */
function toKey(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value)
}

/**
 * Builds old/new values for an event. Returns `null` when an update has no
 * relevant change, in which case no audit is written.
 */
function buildAuditValues(
  event: EventType,
  before: ModelObject,
  after: ModelObject,
  rules: FieldRules,
  fullSnapshot: boolean
): AuditValues | null {
  switch (event) {
    case 'create':
      return { oldValues: null, newValues: maskValues(after, rules.hidden) }
    case 'delete':
      return { oldValues: maskValues(before, rules.hidden), newValues: null }
    case 'update': {
      const diff = diffValues(before, after, rules.ignored)
      if (!diff) return null
      if (!fullSnapshot) {
        return {
          oldValues: maskValues(diff.oldValues, rules.hidden),
          newValues: maskValues(diff.newValues, rules.hidden),
        }
      }
      return {
        oldValues: maskValues({ ...after, ...before }, rules.hidden),
        newValues: maskValues(after, rules.hidden),
      }
    }
  }
}

/**
 * Query options for reading/writing a model's audits. Audits join the model's
 * transaction only when it runs on the audits connection (`Audit.connection`,
 * bound by the provider), so a rollback also discards them and reads see
 * uncommitted audits. A transaction on another connection is never reused.
 */
function auditClient(model: InstanceType<LucidModel>): ModelAdapterOptions {
  const trx = model.$trx
  if (trx && trx.connectionName === Audit.connection) {
    return { client: trx }
  }
  return {}
}

/**
 * Restores a JSON-decoded value to the column's runtime type.
 */
function hydrate(Model: LucidModel, key: string, value: unknown): unknown {
  const type = Model.$getColumn(key)?.meta?.type
  if (typeof value === 'string' && (type === 'datetime' || type === 'date')) {
    return DateTime.fromISO(value)
  }
  return value
}

export function withAuditable() {
  return <T extends NormalizeConstructor<typeof BaseModel>>(superclass: T) => {
    class ModelWithAudit extends superclass {
      /** Overrides the value stored in `auditable_type` (defaults to the class name). */
      static auditableType?: string
      /** Fields masked for this model, on top of the global `hiddenFields`. */
      static auditHiddenFields?: string[]
      /** Fields ignored on update for this model, on top of `ignoredFieldsOnUpdate`. */
      static auditIgnoredFields?: string[]

      /** Attributes snapshot taken before an update/delete. */
      $auditValuesToSave: ModelObject = {}

      audits(): AuditsCursor {
        const type = auditableTypeOf(this)
        // An unsaved model has no audits: `null` matches nothing (auditable_id is NOT NULL)
        const id = toKey(this.$primaryKeyValue) as string
        return new AuditsCursor(() =>
          Audit.query(auditClient(this)).where('auditableType', type).where('auditableId', id)
        )
      }

      /**
       * Loads the old or new values of an audit into the model (without saving).
       * Masked values are skipped so secrets are never overwritten with the mask.
       */
      transitionTo(audit: Audit, valuesType: 'old' | 'new') {
        const type = auditableTypeOf(this)
        if (audit.auditableType !== type) {
          throw new E_AUDITABLE_WRONG_TYPE([type, audit.auditableType])
        }

        const primaryKeyValue = String(this.$primaryKeyValue)
        if (String(audit.auditableId) !== primaryKeyValue) {
          throw new E_AUDITABLE_WRONG_INSTANCE([primaryKeyValue, String(audit.auditableId)])
        }

        const values = valuesType === 'old' ? audit.oldValues : audit.newValues
        if (values === null) {
          throw new E_AUDITABLE_LOAD_NULL([valuesType])
        }

        const Model = modelClass(this)
        const incompatible = Object.keys(values).find((key) => !Model.$hasColumn(key))
        if (incompatible !== undefined) {
          throw new E_AUDITABLE_INCOMPATIBLE_ATTRIBUTES([
            incompatible,
            audit.auditableType,
            incompatible,
          ])
        }

        for (const key in values) {
          if (values[key] === MASK) continue
          this.$attributes[key] = hydrate(Model, key, values[key])
        }
      }

      /**
       * Loads the values the model had before its latest update (without saving).
       */
      async revert() {
        const lastUpdate = await this.audits()
          .query()
          .where('event', 'update')
          .orderBy('id', 'desc')
          .first()
        if (lastUpdate === null) {
          throw new E_AUDITABLE_CANNOT_REVERT()
        }
        this.transitionTo(lastUpdate, 'old')
      }

      $backupAuditValues() {
        this.$auditValuesToSave = { ...this.$original }
      }

      async $audit(event: EventType) {
        const { manager, emitter, logger } = await getAuditingRuntime()
        const Model = modelClass(this)

        const values = buildAuditValues(
          event,
          this.$auditValuesToSave,
          this.$attributes,
          manager.getFieldRules(Model),
          manager.isFullSnapshotOnUpdate()
        )
        if (!values) return

        const { user, tenantId, metadata } = await manager.getAuditContext()
        const modelTenantId = (this as { tenantId?: number | string | null }).tenantId

        const options = auditClient(this)
        const audit = await Audit.create(
          {
            userType: user?.type ?? null,
            userId: user?.id ?? null,
            event,
            auditableType: auditableTypeOf(this),
            auditableId: toKey(this.$primaryKeyValue)!,
            oldValues: values.oldValues,
            newValues: values.newValues,
            metadata,
            // Multitenancy: resolver first, then the model's own tenantId
            tenantId: toKey(tenantId ?? modelTenantId),
          },
          options
        )

        // A failing listener must never fail a save that is already persisted.
        const emit = async () => {
          try {
            await emitter.emit(`audit:${event}`, audit.id)
          } catch (error) {
            logger.warn(`Listener for "audit:${event}" failed`, error)
          }
        }

        // Inside a transaction, listeners only run once the audit is committed.
        if (options.client?.isTransaction) {
          ;(options.client as TransactionClientContract).after('commit', emit)
        } else {
          await emit()
        }
      }

      @beforeUpdate()
      @beforeDelete()
      static snapshotBeforeChange(modelInstance: ModelWithAudit) {
        modelInstance.$backupAuditValues()
      }

      @afterCreate()
      static auditCreate(modelInstance: ModelWithAudit) {
        return modelInstance.$audit('create')
      }

      @afterUpdate()
      static auditUpdate(modelInstance: ModelWithAudit) {
        return modelInstance.$audit('update')
      }

      @afterDelete()
      static auditDelete(modelInstance: ModelWithAudit) {
        return modelInstance.$audit('delete')
      }
    }

    return ModelWithAudit
  }
}
