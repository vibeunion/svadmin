import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates a NestJS CRUD data provider using the official `@refinedev/nestjsx-crud` package.
 * Requires `@refinedev/nestjsx-crud` to be installed.
 */
export async function createNestjsxCrudDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/nestjsx-crud');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'NestJS CRUD',
    packageName: '@refinedev/nestjsx-crud',
  });
  return createRefineAdapter(init(...args));
}
