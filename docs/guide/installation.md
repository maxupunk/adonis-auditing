# Installation

Compatible with AdonisJS v7 (Core 7, Auth 10, and Lucid 22). For AdonisJS v6, use tag adonis6 (1.x.x).

The Adonis Auditing package is available on [npm](https://www.npmjs.com/package/adonis-auditing). 
You can install it using the following ace command to automagically configure it:
```sh
node ace add adonis-auditing
```

Alternatively, you can install it manually using your favorite package manager and running the configure command:
::: code-group

```sh [npm]
npm install adonis-auditing
node ace configure adonis-auditing
```
```sh [pnpm]
pnpm install adonis-auditing
node ace configure adonis-auditing
```
```sh [yarn]
yarn add adonis-auditing
node ace configure adonis-auditing
```
:::

For AdonisJS v6:

```sh
npm install adonis-auditing@adonis6
node ace configure adonis-auditing
```

## Id column type

`configure` asks which primary key type your project uses and generates the migration with it (`user_id`, `tenant_id` and `auditable_id`):

| Option | When to use |
| --- | --- |
| `integer` (default) | Every audited model, user and tenant has an integer id. Allows foreign keys (e.g. `tenant_id` → `tenants.id`). |
| `string` | Any of them uses UUID/ULID. Fits any key, but no foreign key to integer-id tables. |

Non-interactive (CI, scripts):

```sh
node ace configure adonis-auditing --id-type=integer   # or --id-type=string
```
