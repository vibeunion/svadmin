import type { DataProvider } from '@svadmin/core';
import { createRefineAdapter } from '../index';

/**
 * Creates a Firebase data provider wrapping an initialized Refine-compatible
 * Firebase provider instance (e.g. `@refinedev/firebase`).
 */
export function createFirebaseDataProvider(firebaseDataProvider: unknown): DataProvider {
  return createRefineAdapter(firebaseDataProvider);
}
