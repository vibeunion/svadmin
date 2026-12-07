import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates a Medusa data provider using the official `@refinedev/medusa` package.
 * Requires `@refinedev/medusa` to be installed.
 */
export async function createMedusaDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/medusa');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'Medusa data',
    packageName: '@refinedev/medusa',
    missingMessage: 'No Medusa data provider initializer was found',
  });
  return createRefineAdapter(init(...args));
}
