# Changelog

## [1.2.0](https://github.com/maxupunk/adonis-auditing/compare/v1.1.8...v1.2.0) (2026-11-30)


### Features

* Add `defineConfig` for auditing, introduce tenant resolver, and implement comprehensive model auditing tests. ([34d4467](https://github.com/maxupunk/adonis-auditing/commit/34d4467c42ad891f79652f076bf9abf2eb795a37))
* add stubs for URL, user agent, user, IP address, and tenant resolvers. ([0ef3678](https://github.com/maxupunk/adonis-auditing/commit/0ef3678b06bdf2bb1939d507514127b0bafc5231))
* **audit:** add update event configuration options ([622a115](https://github.com/maxupunk/adonis-auditing/commit/622a115e7242030b8d448d0d149dccbcea218385))
* **auditing:** add hiddenFields config to mask sensitive data in audits ([726217e](https://github.com/maxupunk/adonis-auditing/commit/726217e6a1ef765bbaa4bb84ee8894227e1ed49d))
* **configure:** ask the id column type for the audits migration ([9084938](https://github.com/maxupunk/adonis-auditing/commit/908493823f3a65b5c7eb422635812aa3b6b5c7d7))
* implement core auditing functionality, resolvers, and tests ([49115a1](https://github.com/maxupunk/adonis-auditing/commit/49115a14206daf2951a882936be8f62d24634329))
* initial commit ([1e21f1f](https://github.com/maxupunk/adonis-auditing/commit/1e21f1f88e0cde447dea5aa9787503f76b9bc0a5))
* **multitenancy:** add tenantId support for audit records ([b32d1c6](https://github.com/maxupunk/adonis-auditing/commit/b32d1c609c4e6487a88823981c4d60cebb0455e1))
* prepare first release ([c7fb2c9](https://github.com/maxupunk/adonis-auditing/commit/c7fb2c903cf59b182bc106d410bd9b787c490ec8))
* update version to 1.2.3, enhance AuditingManager to include application context and improve warning logging in web environment ([e80ca3c](https://github.com/maxupunk/adonis-auditing/commit/e80ca3c7e078350adddcdd6c83e380889dd2c2ef))
* wip ([f7d9b1f](https://github.com/maxupunk/adonis-auditing/commit/f7d9b1f735af730ca28b80d29c1a9c8cd97ea591))
* working dependency injection ([392b27e](https://github.com/maxupunk/adonis-auditing/commit/392b27ef9e6e350a1f4a47fcd6c11f4ded23ba56))


### Bug Fixes

* **audit:** improve JSON parsing with error handling ([37ee3ad](https://github.com/maxupunk/adonis-auditing/commit/37ee3ad697a4ec8374c4539b16f0952edbd37bd8))
* ci maybe ([154f3c5](https://github.com/maxupunk/adonis-auditing/commit/154f3c53e31db696d21bddd85a4da44f8f5d6326))
* ci problem and remove lockfile ([862e708](https://github.com/maxupunk/adonis-auditing/commit/862e708488cf13b55735084b2d4703fa8e1d1b6d))
* compatibility lucid ([5dfcd9b](https://github.com/maxupunk/adonis-auditing/commit/5dfcd9baedc9aa7efc9d6f05f3d9a4d0c076cc46))
* configure step ([8001e80](https://github.com/maxupunk/adonis-auditing/commit/8001e80c0405e7aab7a28812871445b739d9b2b3))
* configure step should be fixed ([74b8ca2](https://github.com/maxupunk/adonis-auditing/commit/74b8ca2bcdd36cfaa3b27291878714e7f7407187))
* configure tsconfig ([928b1d1](https://github.com/maxupunk/adonis-auditing/commit/928b1d1d5632a5cf8626ba7b7d9c7633e0fe3c0b))
* **configure:** use absolute paths in resolver stubs to satisfy validation ([8411882](https://github.com/maxupunk/adonis-auditing/commit/84118822f786ecb5a18f7f4a84a279e9a3a42fd6))
* **configure:** use relative path for audit resolvers to fix Windows file URL issue ([14ca7cc](https://github.com/maxupunk/adonis-auditing/commit/14ca7cc895b24354520d1285db24187cb8b647ed))
* correct ci ([47e3934](https://github.com/maxupunk/adonis-auditing/commit/47e39347ac6981c53b834186b7155b26a3815fc7))
* correct index content ([712b70a](https://github.com/maxupunk/adonis-auditing/commit/712b70a323b241076dba6d31b500df799ce1ae33))
* correct tsconfig path ([4384aa3](https://github.com/maxupunk/adonis-auditing/commit/4384aa3089f54fe0fb3a805bfb3bb991ead6df65))
* correct withAuditable arguments ([d75021d](https://github.com/maxupunk/adonis-auditing/commit/d75021d8e32f068e18649ed7ad7a0b38fe908758))
* correctly export stubs ([717c56f](https://github.com/maxupunk/adonis-auditing/commit/717c56f30095faece90ca35198104026a6496cec))
* debug ([90e011f](https://github.com/maxupunk/adonis-auditing/commit/90e011f997d637163fae313f3af76ea45623c512))
* do not use app service for trait ([877c383](https://github.com/maxupunk/adonis-auditing/commit/877c38327581660fba48ae3819804992ad51e296))
* dynamic import deps ([11a7aa8](https://github.com/maxupunk/adonis-auditing/commit/11a7aa8bdff455083ec7f774a52ac0159f80e723))
* export the configure hook ([9202ad5](https://github.com/maxupunk/adonis-auditing/commit/9202ad5d72f0c8fa74c76cf06572b21f7f63f657))
* lockfile and ci ([b3f4706](https://github.com/maxupunk/adonis-auditing/commit/b3f47066912057dc290b4293f91f57e4b4638c9c))
* properly expose stubs ([673f3dc](https://github.com/maxupunk/adonis-auditing/commit/673f3dcbd2624f8de35a0d607fac6059946db6fb))
* stub style ([b7e2858](https://github.com/maxupunk/adonis-auditing/commit/b7e2858ccc15c07e4a7df20efb2d7e84ed5fd1a4))
* **tests:** update better-sqlite3 and fix Windows path handling ([157fbc5](https://github.com/maxupunk/adonis-auditing/commit/157fbc5d201923eebe15b08ecbbc919acb6e8810))
* treat tsconfig as jsonc ([e8aceb8](https://github.com/maxupunk/adonis-auditing/commit/e8aceb8fb0667ef47843623608deec7f2cd04245))
* unused variable ([5f02202](https://github.com/maxupunk/adonis-auditing/commit/5f02202f913dbd98b69e078e843784229a80f7e5))
* update repository URL format and upgrade dependencies ([d4c5ba9](https://github.com/maxupunk/adonis-auditing/commit/d4c5ba9d41845fb5340b45150a61afa8e3cb1511))
* user resolver typing ([d5a2d98](https://github.com/maxupunk/adonis-auditing/commit/d5a2d98377455708bea9d62e6b4eeee9ec10d774))
* wrong auditing service import ([38dc765](https://github.com/maxupunk/adonis-auditing/commit/38dc765ea3d9dff7647f0edf88697ad04f97dcdf))

## [3.1.0](https://github.com/maxupunk/adonis-auditing/compare/v3.0.0...v3.1.0) (2026-11-30)

### Features

- configure: asks the id column type (`integer` | `string`) and generates the migration with it; `--id-type=integer|string` skips the prompt
- docs: integer ids keep `integer` columns (foreign keys allowed); `string` only when a model, user or tenant uses UUID/ULID

### Bug Fixes

- ci: test workflow installs without a lockfile (`package-lock.json` is not committed)

## [3.0.0](https://github.com/maxupunk/adonis-auditing/releases/tag/v3.0.0) (2026-11-29)

See [UPGRADE.md](UPGRADE.md) for the upgrade checklist.

### Features

- context: `auditing.withContext({ user, tenantId, metadata }, cb)` to audit commands, jobs and seeders
- models: per-model `static auditableType`, `auditHiddenFields` and `auditIgnoredFields`
- config: `connection` option to write audits to a dedicated connection
- audits: `model.audits().query()` returns a query builder (filter / paginate)
- resolvers: built through the IoC container (support `@inject()`)
- exports: public types (`AuditingConfig`, `AuditingService`, `AuditContext`, `IAuditable`...), `AuditsCursor`, `MASK` and `./errors`

### Bug Fixes

- transactions: audits join the model's transaction (rolled back with it) and `audit:*` events fire after commit
- events: a failing listener no longer fails an already persisted `save()`
- revert: uses the latest `update` audit, never writes masked values back, restores dates as `DateTime`
- diff: JSON columns no longer produce false update audits (structural comparison)
- audits(): no eager query, deterministic order (`id` asc)
- metadata: `0`/`false` values are no longer stored as `null`
- runtime: no stale manager/emitter cached across app restarts (tests, HMR)

### Performance

- one HttpContext lookup per save; user, tenant and metadata resolved in parallel
- metadata resolvers memoized per HTTP request
- field rules pre-computed per model; context only resolved when an audit will be written
- migration stub: indexes on `(auditable_type, auditable_id)`, `(user_type, user_id)`, `(tenant_id, created_at)`

### Behavior Changes

- ids (`auditable_id`, `user_id`, `tenant_id`) are stored as strings; the migration stub uses string columns
- `configure` no longer rewrites `tsconfig.json`
- requires Node.js >= 24 (as AdonisJS v7); `@adonisjs/auth` is now an optional peer dependency

## [2.0.0](https://github.com/maxupunk/adonis-auditing/compare/v1.2.6...v2.0.0) (2026-03-01)

### Breaking Changes

- deps: require AdonisJS v7 (Core 7, Auth 10, Lucid 22)

### Dependencies

- deps: update AdonisJS packages to the v7 line
- deps: replace ts-node/@swc/core with @poppinss/ts-exec and add youch
- tooling: update eslint to ^9.9.0

## [1.2.6](https://github.com/maxupunk/adonis-auditing/compare/v1.2.5...v1.2.6) (2026-02-02)

### Features

- config: add fullSnapshotOnUpdate option to store full snapshots on update events
- config: add ignoredFieldsOnUpdate option to ignore fields during update diffs
- config: add hiddenFields option to mask sensitive fields in persisted audits
- multitenancy: automatically copy `tenantId` from audited models into `Audit`

### Behavior Changes

- updates: when only ignored fields change, no audit entry is created
- updates: when fullSnapshotOnUpdate=true, oldValues/newValues include all attributes (including id)

### Breaking Changes

- audits table: requires adding nullable `tenant_id` column to support multitenancy
  - Run a new migration to add `tenant_id` to `audits`.
  - Provided `stubs/migration.stub` updated accordingly.

### Bug Fixes

- tests: ensure event listeners use the Adonis emitter singleton to correctly capture audit events during tests
- tests: fix Windows path handling for the Japa file-system plugin by avoiding absolute root duplication when creating directories
- deps: update dev better-sqlite3 to ^12.2.0 to support Node 24 on Windows and avoid native module ABI mismatch
- configure: use absolute paths in resolver stubs to satisfy Adonis stub validation
- tests: close database connections during cleanup to avoid Windows file lock errors

## [1.1.8](https://github.com/StouderIO/adonis-auditing/compare/v1.1.7...v1.1.8) (2024-09-07)

### Bug Fixes

- compatibility lucid ([5dfcd9b](https://github.com/StouderIO/adonis-auditing/commit/5dfcd9baedc9aa7efc9d6f05f3d9a4d0c076cc46))

## [1.1.7](https://github.com/StouderIO/adonis-auditing/compare/v1.1.6...v1.1.7) (2024-06-12)

### Bug Fixes

- dynamic import deps ([11a7aa8](https://github.com/StouderIO/adonis-auditing/commit/11a7aa8bdff455083ec7f774a52ac0159f80e723))

## [1.1.6](https://github.com/StouderIO/adonis-auditing/compare/v1.1.5...v1.1.6) (2024-06-12)

### Bug Fixes

- ci maybe ([154f3c5](https://github.com/StouderIO/adonis-auditing/commit/154f3c53e31db696d21bddd85a4da44f8f5d6326))

## [1.1.5](https://github.com/StouderIO/adonis-auditing/compare/v1.1.4...v1.1.5) (2024-06-12)

### Bug Fixes

- ci problem and remove lockfile ([862e708](https://github.com/StouderIO/adonis-auditing/commit/862e708488cf13b55735084b2d4703fa8e1d1b6d))

## [1.1.4](https://github.com/StouderIO/adonis-auditing/compare/v1.1.3...v1.1.4) (2024-06-12)

### Bug Fixes

- lockfile and ci ([b3f4706](https://github.com/StouderIO/adonis-auditing/commit/b3f47066912057dc290b4293f91f57e4b4638c9c))

## [1.1.3](https://github.com/StouderIO/adonis-auditing/compare/v1.1.2...v1.1.3) (2024-06-12)

### Bug Fixes

- correct ci ([47e3934](https://github.com/StouderIO/adonis-auditing/commit/47e39347ac6981c53b834186b7155b26a3815fc7))

## [1.1.2](https://github.com/StouderIO/adonis-auditing/compare/v1.1.1...v1.1.2) (2024-06-12)

### Bug Fixes

- wrong auditing service import ([38dc765](https://github.com/StouderIO/adonis-auditing/commit/38dc765ea3d9dff7647f0edf88697ad04f97dcdf))

## [1.1.1](https://github.com/StouderIO/adonis-auditing/compare/v1.1.0...v1.1.1) (2024-04-23)

### Bug Fixes

- export the configure hook ([9202ad5](https://github.com/StouderIO/adonis-auditing/commit/9202ad5d72f0c8fa74c76cf06572b21f7f63f657))

## [1.1.0](https://github.com/StouderIO/adonis-auditing/compare/v1.0.14...v1.1.0) (2024-03-20)

### Features

- working dependency injection ([392b27e](https://github.com/StouderIO/adonis-auditing/commit/392b27ef9e6e350a1f4a47fcd6c11f4ded23ba56))

## [1.0.14](https://github.com/StouderIO/adonis-auditing/compare/v1.0.13...v1.0.14) (2024-03-08)

### Bug Fixes

- correct withAuditable arguments ([d75021d](https://github.com/StouderIO/adonis-auditing/commit/d75021d8e32f068e18649ed7ad7a0b38fe908758))

## [1.0.13](https://github.com/StouderIO/adonis-auditing/compare/v1.0.12...v1.0.13) (2024-03-08)

### Bug Fixes

- do not use app service for trait ([877c383](https://github.com/StouderIO/adonis-auditing/commit/877c38327581660fba48ae3819804992ad51e296))

## [1.0.12](https://github.com/StouderIO/adonis-auditing/compare/v1.0.11...v1.0.12) (2024-03-08)

### Bug Fixes

- properly expose stubs ([673f3dc](https://github.com/StouderIO/adonis-auditing/commit/673f3dcbd2624f8de35a0d607fac6059946db6fb))

## [1.0.11](https://github.com/StouderIO/adonis-auditing/compare/v1.0.10...v1.0.11) (2024-03-08)

### Bug Fixes

- correctly export stubs ([717c56f](https://github.com/StouderIO/adonis-auditing/commit/717c56f30095faece90ca35198104026a6496cec))

## [1.0.10](https://github.com/StouderIO/adonis-auditing/compare/v1.0.9...v1.0.10) (2024-03-08)

### Bug Fixes

- stub style ([b7e2858](https://github.com/StouderIO/adonis-auditing/commit/b7e2858ccc15c07e4a7df20efb2d7e84ed5fd1a4))

## [1.0.9](https://github.com/StouderIO/adonis-auditing/compare/v1.0.8...v1.0.9) (2024-03-07)

### Bug Fixes

- user resolver typing ([d5a2d98](https://github.com/StouderIO/adonis-auditing/commit/d5a2d98377455708bea9d62e6b4eeee9ec10d774))

## [1.0.8](https://github.com/StouderIO/adonis-auditing/compare/v1.0.7...v1.0.8) (2024-03-07)

### Bug Fixes

- unused variable ([5f02202](https://github.com/StouderIO/adonis-auditing/commit/5f02202f913dbd98b69e078e843784229a80f7e5))

## [1.0.7](https://github.com/StouderIO/adonis-auditing/compare/v1.0.6...v1.0.7) (2024-03-07)

### Bug Fixes

- treat tsconfig as jsonc ([e8aceb8](https://github.com/StouderIO/adonis-auditing/commit/e8aceb8fb0667ef47843623608deec7f2cd04245))

## [1.0.6](https://github.com/StouderIO/adonis-auditing/compare/v1.0.5...v1.0.6) (2024-03-07)

### Bug Fixes

- debug ([90e011f](https://github.com/StouderIO/adonis-auditing/commit/90e011f997d637163fae313f3af76ea45623c512))

## [1.0.5](https://github.com/StouderIO/adonis-auditing/compare/v1.0.4...v1.0.5) (2024-03-07)

### Bug Fixes

- correct tsconfig path ([4384aa3](https://github.com/StouderIO/adonis-auditing/commit/4384aa3089f54fe0fb3a805bfb3bb991ead6df65))

## [1.0.4](https://github.com/StouderIO/adonis-auditing/compare/v1.0.3...v1.0.4) (2024-03-07)

### Bug Fixes

- configure tsconfig ([928b1d1](https://github.com/StouderIO/adonis-auditing/commit/928b1d1d5632a5cf8626ba7b7d9c7633e0fe3c0b))

## [1.0.3](https://github.com/StouderIO/adonis-auditing/compare/v1.0.2...v1.0.3) (2024-03-07)

### Bug Fixes

- configure step should be fixed ([74b8ca2](https://github.com/StouderIO/adonis-auditing/commit/74b8ca2bcdd36cfaa3b27291878714e7f7407187))

## [1.0.2](https://github.com/StouderIO/adonis-auditing/compare/v1.0.1...v1.0.2) (2024-03-07)

### Bug Fixes

- configure step ([8001e80](https://github.com/StouderIO/adonis-auditing/commit/8001e80c0405e7aab7a28812871445b739d9b2b3))

## [1.0.1](https://github.com/StouderIO/adonis-auditing/compare/v1.0.0...v1.0.1) (2024-03-07)

### Bug Fixes

- correct index content ([712b70a](https://github.com/StouderIO/adonis-auditing/commit/712b70a323b241076dba6d31b500df799ce1ae33))

## 1.0.0 (2024-03-06)

### Features

- initial commit ([1e21f1f](https://github.com/StouderIO/adonis-auditing/commit/1e21f1f88e0cde447dea5aa9787503f76b9bc0a5))
- prepare first release ([c7fb2c9](https://github.com/StouderIO/adonis-auditing/commit/c7fb2c903cf59b182bc106d410bd9b787c490ec8))
- wip ([f7d9b1f](https://github.com/StouderIO/adonis-auditing/commit/f7d9b1f735af730ca28b80d29c1a9c8cd97ea591))
