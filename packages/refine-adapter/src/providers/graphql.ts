import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

export type GraphQLDataProviderOptions = unknown;

/**
 * Creates a GraphQL data provider using the official `@refinedev/graphql` package.
 * Requires `@refinedev/graphql` to be installed.
 */
export async function createGraphQLDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/graphql');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'GraphQL data',
    packageName: '@refinedev/graphql',
    missingMessage: 'No GraphQL data provider initializer was found',
  });
  return createRefineAdapter(init(...args));
}
