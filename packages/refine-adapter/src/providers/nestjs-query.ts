import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

/**
 * Creates a NestJS Query data provider using the official `@refinedev/nestjs-query` package.
 * Requires `@refinedev/nestjs-query` to be installed.
 */
export async function createNestjsQueryDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/nestjs-query');
  const init = resolveRefineProviderInitializer(pkg, {
    label: 'NestJS Query',
    packageName: '@refinedev/nestjs-query',
  });
  return createRefineAdapter(init(...args));
}
