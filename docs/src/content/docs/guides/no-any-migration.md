---
title: Zero-Any Type Migration
description: Migrating legacy explicit any boundaries to unknown, concrete types, and explicit generics.
---

SVAdmin removed legacy explicit `any` annotations across core packages and tests. This is a type-level breaking upgrade: runtime provider behavior stays unchanged, while callers must narrow `unknown` inputs explicitly.

## Affected Boundaries

- Dynamic provider initializer arguments changed from `any[]` to `unknown[]`.
- `GraphQLDataProviderOptions` and adapter options in `@svadmin/refine-adapter/graphql`, Firebase, and Hasura now accept `unknown` until narrowed by the host application.
- Rich text editor registration interfaces moved from `Component<any>` to `Component<Record<string, unknown>>`.
- UI event handlers and test fixtures enforce strict `unknown` / concrete record typing without escaping through `any`.

## Migration Steps

### 1. Type Dynamic Provider Options

```ts
type GraphQLProviderOptions = {
  url: string;
  headers?: Record<string, string>;
};

const options: GraphQLProviderOptions = loadGraphQLOptions();
await createGraphQLDataProvider(client, options);
```

### 2. Narrow External SDK Clients at the Boundary

```ts
import type { GraphQLClient } from 'graphql-request';

function createProvider(client: GraphQLClient) {
  return createHasuraDataProvider(client);
}
```
