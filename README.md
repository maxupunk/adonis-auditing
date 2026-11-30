# Adonis Auditing

> **Este é um fork do projeto original [StouderIO/adonis-auditing](https://github.com/StouderIO/adonis-auditing) com melhorias e correções de bugs.**

Audite seus modelos Lucid com facilidade no AdonisJS. Este pacote permite rastrear automaticamente todas as alterações feitas em seus modelos, mantendo um histórico completo de auditoria.

## ✨ Melhorias e Correções

- Correções de bugs relacionados à importação dinâmica de dependências
- Melhorias na configuração e estabilidade do pacote
- Atualizações de compatibilidade com versões mais recentes do AdonisJS
- Novas opções de auditoria em updates: `fullSnapshotOnUpdate` e `ignoredFieldsOnUpdate`

## ✅ Compatibilidade

Compatível com AdonisJS v7 (Core 7, Auth 10 e Lucid 22).

## 🧩 Versões e Tags

- AdonisJS v7: use a série 3.x.x (tag padrão)
- AdonisJS v6: use a tag adonis6 (série 1.x.x)

## 📦 Instalação

Você pode instalar o pacote usando o comando ace do AdonisJS para configuração automática:

```sh
node ace add adonis-auditing
```

Ou instalar manualmente usando seu gerenciador de pacotes favorito:

```sh
# npm
npm install adonis-auditing
node ace configure adonis-auditing

# pnpm
pnpm install adonis-auditing
node ace configure adonis-auditing

# yarn
yarn add adonis-auditing
node ace configure adonis-auditing
```

Para AdonisJS v6:

```sh
# npm
npm install adonis-auditing@adonis6
node ace configure adonis-auditing
```

```sh
# rodar a migration para criar a tabela de auditoria
node ace migration:run
```

### Tipo das colunas de id

O `configure` pergunta qual tipo de chave primária seu projeto usa e gera a migration com ele (`user_id`, `tenant_id` e `auditable_id`):

| Opção              | Quando usar                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `integer` (padrão) | Todos os models auditados, usuários e tenants têm id inteiro. Permite foreign key (ex.: `tenant_id` → `tenants.id`). |
| `string`           | Algum deles usa UUID/ULID. Aceita qualquer chave, mas não permite FK para tabelas de id inteiro.                     |

Sem prompt (CI, scripts): `node ace configure adonis-auditing --id-type=integer` (ou `--id-type=string`).

## 🚀 Uso Básico

Para usar a auditoria em seus modelos, você precisa adicionar o mixin `Auditable` usando o helper `compose`:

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

Após adicionar o mixin, todas as operações de criação, atualização e exclusão serão automaticamente auditadas.

## 🔒 Campos Ocultos (Hidden Fields)

Você pode configurar campos sensíveis que devem ser ocultados nos registros de auditoria (por exemplo, senhas, tokens). O valor original será substituído por `******`. Esta configuração é global; para um model específico use `static auditHiddenFields` (veja abaixo).

Essa configuração deve ser feita no arquivo **`config/auditing.ts`**, que é criado automaticamente após a instalação do pacote.

- `hiddenFields` (string[]; padrão: []): Lista de atributos a serem mascarados nos objetos `oldValues` e `newValues`.

Exemplo de configuração no arquivo `config/auditing.ts`:

```ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
  // Adicione os campos que deseja ocultar aqui
  hiddenFields: ['password', 'token', 'secret'],
})
```

## ⚙️ Configurações de Update

- fullSnapshotOnUpdate (booleano, padrão: false)
  - Quando true, eventos de update armazenam snapshots completos do modelo em `oldValues` e `newValues` (inclui atributos não alterados como `id`).
  - Quando false (padrão), apenas os atributos alterados são armazenados.

- ignoredFieldsOnUpdate (string[]; padrão: [])
  - Lista de atributos a serem ignorados no cálculo de diff de updates (ex.: `updatedAt`).
  - Se apenas campos ignorados mudarem, nenhum audit é criado para o update.
  - Quando campos não ignorados mudam, os ignorados não aparecem no diff.

Exemplo de configuração:

```ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
  fullSnapshotOnUpdate: true,
  ignoredFieldsOnUpdate: ['updatedAt'],
})
```

## 🏢 Multitenancy

O pacote oferece suporte completo a multitenancy com duas formas de capturar o `tenantId`:

### 1. TenantResolver (Recomendado)

O `tenantResolver` permite capturar o `tenantId` diretamente do contexto HTTP (por exemplo, do usuário autenticado):

```ts
// config/auditing.ts
import { defineConfig } from 'adonis-auditing'

export default defineConfig({
  userResolver: () => import('#audit_resolvers/user_resolver'),
  tenantResolver: () => import('#audit_resolvers/tenant_resolver'), // Adicione esta linha
  resolvers: {
    ip_address: () => import('#audit_resolvers/ip_address_resolver'),
    user_agent: () => import('#audit_resolvers/user_agent_resolver'),
    url: () => import('#audit_resolvers/url_resolver'),
  },
})
```

Crie o resolver de tenant:

```ts
// app/audit_resolvers/tenant_resolver.ts
import { HttpContext } from '@adonisjs/core/http'
import { TenantResolver } from 'adonis-auditing'

export default class implements TenantResolver {
  async resolve({ auth }: HttpContext): Promise<{ id: number | string } | null> {
    // Ajuste conforme a estrutura do seu modelo de usuário
    const user = auth.user as { tenantId?: number } | undefined
    return user?.tenantId ? { id: user.tenantId } : null
  }
}
```

### 2. Fallback: TenantId do Modelo

Se o `tenantResolver` não estiver configurado, o pacote copia automaticamente o `tenantId` da instância do modelo (se existir):

```ts
// O campo tenantId do modelo será copiado para o audit
class Book extends compose(BaseModel, Auditable) {
  @column()
  declare id: number

  @column()
  declare tenantId: number // Será copiado para o audit automaticamente
}
```

### Prioridade

1. **tenantResolver**: Se configurado, sempre tem prioridade
2. **model.tenantId**: Usado como fallback se o tenantResolver não estiver configurado ou retornar null

### Migration

Se estiver atualizando de uma versão anterior, adicione a coluna `tenant_id` com o mesmo tipo do id dos seus tenants:

```ts
// Migration de exemplo
this.schema.alterTable('audits', (table) => {
  table.integer('tenant_id').nullable() // ou table.string() se o tenant usar UUID/ULID
})
```

## 🧩 Opções por Model

```ts
export default class User extends compose(BaseModel, Auditable) {
  static auditableType = 'user' // valor salvo em auditable_type (padrão: nome da classe)
  static auditHiddenFields = ['password'] // somados a hiddenFields
  static auditIgnoredFields = ['lastLoginAt'] // somados a ignoredFieldsOnUpdate
}
```

## 🔎 Consultando e Revertendo

```ts
const audits = await book.audits() // todos, do mais antigo ao mais novo
const last = await book.audits().last() // mais recente
const page = await book.audits().query().where('event', 'update').paginate(1, 20)

await book.revert() // carrega os valores anteriores ao último update
await book.save()
```

## 🧵 Transações, Eventos e Contexto fora do HTTP

- Se o model é salvo dentro de uma transação, o audit entra **na mesma transação** (rollback descarta o audit).
- Os eventos `audit:create|update|delete` são emitidos **após o commit**; erro em listener é logado e não quebra o `save()`.
- Em commands, jobs e seeders (sem HttpContext), informe o autor explicitamente:

```ts
import auditing from 'adonis-auditing/services/main'

await auditing.withContext({ user: { id: '1', type: 'System' } }, () => Book.createMany(rows))
```

> Atualizando de uma versão anterior? Veja o [Guia de Implementação e Atualização](UPGRADE.md).

## 📚 Documentação Completa

Para documentação detalhada, configurações avançadas, resolvers personalizados e mais exemplos, acesse a pasta **`docs/`** deste repositório ou consulte os seguintes guias:

- [Introdução](docs/guide/introduction.md)
- [Instalação](docs/guide/installation.md)
- [Configuração do Model](docs/guide/model-setup.md)
- [Configuração Geral](docs/guide/general-configuration.md)
- [Obtendo Auditorias](docs/guide/getting-audits.md)
- [Resolver de Usuário](docs/guide/user-resolver.md)
- [Resolvers de Auditoria](docs/guide/audit-resolvers.md)

## 📄 Licença

MIT

## 🙏 Créditos

Este projeto é baseado no trabalho original de [Xavier Stouder](https://github.com/StouderIO) no repositório [adonis-auditing](https://github.com/StouderIO/adonis-auditing).
