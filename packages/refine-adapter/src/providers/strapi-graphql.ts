import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';
import { resolveRefineProviderInitializer } from '../resolve-initializer';

export type StrapiGraphQLDataProviderArgs = unknown[];

const STRAPI_GRAPHQL_KEYS = ['createDataProvider', 'default', 'dataProvider', 'DataProvider'] as const;

export function resolveInitializer(pkg: unknown): (...args: unknown[]) => unknown {
  return resolveRefineProviderInitializer(pkg, {
    label: 'Strapi GraphQL',
    packageName: '@refinedev/strapi-graphql',
    keys: STRAPI_GRAPHQL_KEYS,
    missingMessage: '[svadmin] Failed to resolve @refinedev/strapi-graphql. Ensure the package is installed correctly.',
  });
}

/**
 * Creates a Strapi GraphQL data provider from the official
 * `@refinedev/strapi-graphql` package. Requires the package in the host app.
 */
export async function createStrapiGraphQLDataProvider(...args: unknown[]): Promise<DataProvider> {
  const pkg: unknown = await import('@refinedev/strapi-graphql');
  const init = resolveInitializer(pkg);
  return createRefineAdapter(init(...args));
}
