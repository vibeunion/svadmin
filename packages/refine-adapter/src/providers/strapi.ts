import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates a Strapi data provider using the official `@refinedev/strapi-v4` package.
 * Requires `@refinedev/strapi-v4` to be installed.
 */
export async function createStrapiDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/strapi-v4');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'Strapi',
    packageName: '@refinedev/strapi-v4',
  });
  return createRefineAdapter(init(...args));
}
