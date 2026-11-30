# Guia de Implementação e Atualização

Resumo prático para instalar o `adonis-auditing` do zero ou atualizar um projeto existente para a versão refatorada.

**Requisitos:** Node.js ≥ 24, AdonisJS v7 (Core 7, Lucid 22). `@adonisjs/auth` é opcional (só usado pelos resolvers gerados).

---

## 1. Implementação (projeto novo)

```sh
node ace add adonis-auditing   # instala, registra o provider, gera config, migration e resolvers
# pergunta o tipo de id (integer | string); sem prompt: --id-type=integer
node ace migration:run
```

```ts
// app/models/book.ts
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, column } from '@adonisjs/lucid/orm'
import { Auditable } from 'adonis-auditing'

export default class Book extends compose(BaseModel, Auditable) {
  @column({ isPrimary: true }) declare id: number
  @column() declare title: string
}
```

Pronto: `create`, `update` e `delete` feitos pelo model passam a ser auditados.

Checklist opcional:

| O quê                      | Onde                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| Mascarar segredos          | `hiddenFields` no `config/auditing.ts` ou `static auditHiddenFields` no model |
| Não auditar `updatedAt`    | `ignoredFieldsOnUpdate: ['updatedAt']` ou `static auditIgnoredFields`         |
| Nome estável no histórico  | `static auditableType = 'book'` (evita quebra ao renomear a classe)           |
| Multitenancy               | descomente `tenantResolver` no config (ou exponha `tenantId` no model)        |
| Banco separado para audits | `connection: 'audit_db'` no config                                            |
| Commands / jobs / seeders  | `auditing.withContext({ user }, () => ...)`                                   |

---

## 2. Atualização (projeto existente)

### Passo 1: atualizar o pacote

```sh
npm install adonis-auditing@latest
```

O `config/auditing.ts` existente continua válido e não precisa mudar.

### Passo 2: migration de upgrade (recomendada)

Mantenha o tipo atual das colunas de id e crie os índices. Sem os índices, `model.audits()` e `revert()` fazem full scan.

- **Ids inteiros** (models auditados, usuários e tenants): continue com `integer`. O pacote envia o id como texto e o banco converte, e as foreign keys continuam valendo.
- **Algum id UUID/ULID**: converta as três colunas para `string` (descomente as linhas abaixo). Remova antes as FKs que apontem para tabelas de id inteiro.

```sh
node ace make:migration upgrade_audits_table
```

```ts
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('audits', (table) => {
      // Só se algum id for UUID/ULID:
      // table.string('user_id').nullable().alter()
      // table.string('tenant_id').nullable().alter()
      // table.string('auditable_id').notNullable().alter()

      table.index(['auditable_type', 'auditable_id'])
      table.index(['user_type', 'user_id'])
      table.index(['tenant_id', 'created_at'])
    })
  }

  async down() {
    this.schema.alterTable('audits', (table) => {
      table.dropIndex(['auditable_type', 'auditable_id'])
      table.dropIndex(['user_type', 'user_id'])
      table.dropIndex(['tenant_id', 'created_at'])
    })
  }
}
```

> Se a tabela já tiver um desses índices, remova a linha correspondente. O `down()` não desfaz a conversão para `string`.

### Passo 3: revisar as mudanças de comportamento

| Antes                                                    | Agora                                                                                                 | Ação                                                                          |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Audit gravado fora da transação do model                 | Audit entra na **mesma transação** (rollback o descarta)                                              | nenhuma                                                                       |
| Evento `audit:*` emitido antes do commit                 | Emitido **após o commit**; não é emitido em rollback                                                  | em transação aninhada (savepoint), o evento sai quando o savepoint é liberado |
| Transação de outra conexão era ignorada                  | Continua ignorada: o audit só entra na transação se ela for da conexão dos audits                     | nenhuma                                                                       |
| Erro em listener quebrava o `save()`                     | Erro é logado e o `save()` continua                                                                   | nenhuma                                                                       |
| `revert()` usava o último audit de qualquer tipo         | Usa o último `update`; sem update lança `E_AUDITABLE_CANNOT_REVERT`                                   | trate o erro se chamar `revert()` logo após um `create`                       |
| `revert()`/`transitionTo()` gravavam `'******'` no campo | Valores mascarados são ignorados; datas voltam como `DateTime`                                        | nenhuma                                                                       |
| `await model.audits()` sem ordem definida                | Ordenado por `id` asc; lazy (só consulta quando usado)                                                | nenhuma                                                                       |
| Ids gravados no tipo original                            | `auditableId`, `userId` e `tenantId` enviados como **string** (o banco converte em colunas `integer`) | com colunas `string`, use `String(id)` em consultas diretas ao `Audit`        |
| Resolvers criados com `new`                              | Criados pelo **container IoC** (aceitam `@inject()`)                                                  | nenhuma                                                                       |
| Metadata (ip, url, user agent) resolvida a cada audit    | Resolvida **uma vez por request**                                                                     | resolvers de metadata não devem depender de estado que muda durante o request |
| `configure` reescrevia o `tsconfig.json`                 | Só registra `#audit_resolvers/*` no `package.json`                                                    | nenhuma                                                                       |
| Colunas JSON geravam diff falso                          | Comparação estrutural (sem falso positivo)                                                            | nenhuma                                                                       |

### Passo 4: validar

```sh
node ace migration:run
npm test
```

Smoke test: crie, edite e exclua um registro auditado e confira `await registro.audits()`.

---

## 3. Referência rápida da API

```ts
import { Audit, Auditable, defineConfig, errors, MASK } from 'adonis-auditing'
import auditing from 'adonis-auditing/services/main'

await book.audits()                                   // Audit[] (mais antigo → mais novo)
await book.audits().first() / .last()                 // mais antigo / mais recente
book.audits().query().where('event', 'update')        // query builder (filtros, paginate)
await book.revert(); await book.save()                // desfaz o último update
book.transitionTo(audit, 'old' | 'new')               // carrega valores de um audit específico

await auditing.withContext({ user, tenantId, metadata }, () => fn())  // contexto fora do HTTP
```

**Não é auditado:** `Model.query().update()/delete()` e queries raw, porque não disparam hooks do model.

---

## 4. O que mudou internamente (para mantenedores)

- **SRP/DRY:**
  - `src/utils/values.ts` reúne funções puras de comparação, máscara e diff.
  - `buildAuditValues` concentra a regra por evento.
  - Os hooks duplicados viraram um único snapshot (`@beforeUpdate @beforeDelete`).
- **DIP:**
  - O provider injeta `manager`, `emitter` e `logger` via `src/auditable/runtime.ts`.
  - O mixin não importa mais services dinamicamente a cada save.
  - O registro é desfeito no `shutdown`, o que é seguro para testes e HMR.
- **Performance:**
  - Um único `HttpContext.get()` por save.
  - User, tenant e metadata resolvidos em paralelo (`Promise.all`).
  - Metadata memoizada por request (`WeakMap`).
  - Regras de campos pré-computadas por model.
  - O audit só resolve o contexto quando há algo a gravar.
  - Índices na migration.
- **Testes:** 38 casos. Cobrem transação (commit, rollback e outra conexão), eventos pós-commit, `withContext`, opções por model, JSON e datas, memoização e helpers puros.
- **Tooling:**
  - `.gitattributes` (LF).
  - Workflow de CI (`lint`, `typecheck`, testes).
  - `engines.node >= 24`.
  - Export `./errors`.
  - `@adonisjs/auth` como peer opcional.
