import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates an Airtable data provider using the official `@refinedev/airtable` package.
 * Requires `@refinedev/airtable` to be installed.
 */
export async function createAirtableDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/airtable');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'Airtable',
    packageName: '@refinedev/airtable',
  });
  return createRefineAdapter(init(...args));
}
