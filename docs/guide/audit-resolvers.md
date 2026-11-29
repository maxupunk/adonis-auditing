# Audit Resolvers

A resolver is a class that implements `Resolver` interface.

Each resolver must expose a `resolve` method that takes an [HttpContext](https://docs.adonisjs.com/guides/http-context) instance and returns a `Promise` of `unknown`.

Resolvers run once per HTTP request; their results are stored in the `metadata` column of every audit created during that request, under the resolver's key. A failing resolver is logged and skipped. Resolvers are built through the IoC container, so they can use `@inject()` to receive dependencies.

## Default resolver
The package comes with three default resolvers:
* `UrlResolver`: Resolves the URL of the request.
* `IpAddressResolver`: Resolves the IP address of the request.
* `UserAgentResolver`: Resolves the user agent of the request.

## Custom resolver

You can create your own resolver by implementing the `Resolver` interface.

```typescript
import type { HttpContext } from '@adonisjs/core/http'
import type { Resolver } from 'adonis-auditing'

export default class RandomResolver implements Resolver {
  async resolve(ctx: HttpContext) {
    return Math.random() * 100
  }
}
```

## Register a custom resolver
To register a custom resolver, you must add it to the `resolvers` object in the `config/auditing.ts` file.
Please refer to the [General Configuration](/guide/general-configuration.html#resolvers) section for more information.

