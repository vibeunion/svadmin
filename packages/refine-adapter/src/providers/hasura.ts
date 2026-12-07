import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates a Hasura data provider using the official `@refinedev/hasura` package.
 * Requires `graphql-request` and `@refinedev/hasura` to be installed.
 */
export async function createHasuraDataProvider(client: unknown, options?: unknown): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/hasura');
  const init = resolveRefineProviderInitializer<[unknown, unknown?]>(pkg, {
    label: 'Hasura data',
    packageName: '@refinedev/hasura',
    missingMessage: 'No Hasura data provider initializer was found',
  });
  return createRefineAdapter(init(client, options));
}
