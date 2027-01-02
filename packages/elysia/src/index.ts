// @svadmin/elysia — Elysia DataProvider + type utilities

export { createElysiaDataProvider } from './data-provider';
export type {
  ElysiaDataProviderOptions,
  ElysiaListContext,
  ElysiaResourceAdapter,
  ElysiaResourceContext,
  ElysiaResourceMatcher,
} from './data-provider';
export type { InferResourceMap } from './types';
export {
  createElysiaSchemaValidator,
  createStandardSchemaValidator,
  isStandardSchema,
  readElysiaModels,
  readStandardSchemaResult,
} from './standard-schema';
export type {
  ElysiaModelRegistryHost,
  ElysiaRawValidator,
  ElysiaSchemaValidatorFactory,
  SafeElysiaModelValidator,
  StandardParseFailure,
  StandardParseResult,
  StandardParseSuccess,
  StandardSchemaV1Like,
  StandardValidationError,
} from './standard-schema';
