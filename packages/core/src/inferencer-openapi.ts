/**
 * OpenAPI Schema → ResourceDefinition converter
 *
 * Parses an OpenAPI 3.x / Swagger 2.0 JSON schema and generates ResourceDefinition[]
 * by analyzing paths, HTTP methods, parameters, composed schemas, pagination envelopes,
 * multipart/form-data uploads, and security schemes.
 */
import type { FieldDefinition, ResourceDefinition } from './types';
import {
  extractMultipartInfo,
  extractOpenApiOperations,
  extractResourceKeyFromPath,
  extractResponseSchemaTarget,
  isRef,
  mapOpenAPITypeToFieldType,
  normalizeSchemaType,
  resolveSchema,
  unwrapPaginationEnvelope,
  type HttpMethodName,
  type OpenAPIRef,
  type OpenAPISchema,
  type OpenAPISchemaObject,
  type OpenAPISecurityScheme,
  type OpenApiOperationInfo,
  type OpenApiPaginationEnvelope,
  type OpenApiParameterInfo,
} from './inferencer-openapi-paths.js';

export { extractOpenApiOperations };
export type {
  OpenApiOperationInfo,
  OpenApiPaginationEnvelope,
  OpenApiParameterInfo,
};

export interface InferFromOpenAPIOptions {
  /** Only infer resources matching these schema names */
  include?: string[];
  /** Exclude these schema names */
  exclude?: string[];
  /** Custom primary key (default: 'id') */
  primaryKey?: string;
}

interface PathAggregate {
  hasGet: boolean;
  hasPost: boolean;
  hasPut: boolean;
  hasDelete: boolean;
  operations: OpenApiOperationInfo[];
  multipartSchemas: OpenAPISchemaObject[];
  pagination?: OpenApiPaginationEnvelope;
}

function buildFieldsFromObjectSchema(
  resolved: OpenAPISchemaObject,
  spec: OpenAPISchema,
  primaryKey: string,
  searchableQueryParams: Set<string>,
): FieldDefinition[] {
  const fields: FieldDefinition[] = [];
  const requiredFields = new Set(resolved.required ?? []);

  for (const [propName, propSchemaOrRef] of Object.entries(resolved.properties ?? {})) {
    const propSchema = resolveSchema(propSchemaOrRef, spec);
    if (!propSchema) continue;

    const fieldType = mapOpenAPITypeToFieldType(propName, propSchema, spec);

    let relatedResource: string | null = null;
    if (isRef(propSchemaOrRef)) {
      const refName = propSchemaOrRef.$ref.split('/').pop() ?? '';
      relatedResource = refName.toLowerCase() + 's';
    } else if (propName.endsWith('_id') || propName.endsWith('Id')) {
      const base = propName.replace(/_id$|Id$/, '');
      relatedResource = base.endsWith('s') ? base : base + 's';
    }

    const field: FieldDefinition = {
      key: propName,
      label: humanize(propName),
      type: relatedResource ? 'relation' : fieldType,
      required: requiredFields.has(propName),
      sortable: ['text', 'number', 'date'].includes(fieldType),
      searchable: ['text', 'email'].includes(fieldType) || searchableQueryParams.has(propName),
      showInList: propName !== primaryKey && fieldType !== 'textarea' && fieldType !== 'json' && fieldType !== 'file',
      showInForm: propName !== primaryKey,
    };

    if (relatedResource) {
      field.resource = relatedResource;
      field.optionLabel = 'name';
      field.optionValue = 'id';
    }

    if (propSchema.enum) {
      field.options = propSchema.enum.map((v) => ({
        label: String(v).charAt(0).toUpperCase() + String(v).slice(1),
        value: v as string | number,
      }));
    }

    fields.push(field);
  }

  return fields;
}

function mergeMultipartFields(
  fields: FieldDefinition[],
  multipartSchemas: OpenAPISchemaObject[],
  spec: OpenAPISchema,
): void {
  for (const mpSchema of multipartSchemas) {
    if (!mpSchema.properties) continue;
    const reqSet = new Set(mpSchema.required ?? []);
    for (const [propName, propOrRef] of Object.entries(mpSchema.properties)) {
      const resolved = resolveSchema(propOrRef, spec);
      if (!resolved) continue;
      const fieldType = mapOpenAPITypeToFieldType(propName, resolved, spec);
      const existing = fields.find((f) => f.key === propName);
      if (existing) {
        if (fieldType === 'file' || fieldType === 'image' || fieldType === 'images') {
          existing.type = fieldType;
          if (fieldType === 'file') existing.showInList = false;
        }
        if (reqSet.has(propName)) existing.required = true;
      } else {
        fields.push({
          key: propName,
          label: humanize(propName),
          type: fieldType,
          required: reqSet.has(propName),
          sortable: false,
          searchable: false,
          showInList: false,
          showInForm: true,
        });
      }
    }
  }
}

/**
 * Parse an OpenAPI 3.x / Swagger 2.0 JSON schema and produce ResourceDefinition[].
 */
export function inferFromOpenAPI(
  spec: OpenAPISchema,
  options: InferFromOpenAPIOptions = {},
): ResourceDefinition[] {
  const { primaryKey = 'id', include, exclude } = options;
  const schemas = {
    ...(spec.definitions ?? {}),
    ...(spec.components?.schemas ?? {}),
  };
  const resources: ResourceDefinition[] = [];

  const operations = extractOpenApiOperations(spec);
  const pathAggregates = collectPathAggregates(spec, operations);

  // Track pure pagination envelope wrappers that point to another schema so we don't emit phantom resources
  const envelopeWrappers = new Set<string>();
  for (const [schemaName, schemaObj] of Object.entries(schemas)) {
    const env = unwrapPaginationEnvelope(schemaObj as OpenAPISchemaObject | OpenAPIRef, spec);
    if (env?.itemSchemaName && env.itemSchemaName in schemas) {
      envelopeWrappers.add(schemaName);
      const targetKey = env.itemSchemaName.toLowerCase();
      const targetAgg = pathAggregates.get(targetKey) ?? pathAggregates.get(pluralizeKey(targetKey));
      if (targetAgg && !targetAgg.pagination) {
        targetAgg.pagination = env;
      }
    }
  }

  const emittedResourceNames = new Set<string>();

  for (const [schemaName, schemaObj] of Object.entries(schemas)) {
    if (envelopeWrappers.has(schemaName)) continue;
    if (include && !include.includes(schemaName)) continue;
    if (exclude && exclude.includes(schemaName)) continue;

    const resolved = resolveSchema(schemaObj as OpenAPISchemaObject | OpenAPIRef, spec);
    if (!resolved || (!resolved.properties && normalizeSchemaType(resolved.type) !== 'object')) continue;
    if (!resolved.properties) continue;

    const baseName = schemaName.toLowerCase();
    const resourceName = pluralizeKey(baseName);
    const pathInfo = mergePathAggregates(
      pathAggregates.get(baseName),
      baseName === resourceName ? undefined : pathAggregates.get(resourceName),
    );

    const queryParamNames = new Set(
      (pathInfo?.operations ?? [])
        .flatMap((op) => op.parameters)
        .filter((p) => p.in === 'query')
        .map((p) => p.name),
    );

    const fields = buildFieldsFromObjectSchema(resolved, spec, primaryKey, queryParamNames);
    if (pathInfo?.multipartSchemas.length) {
      mergeMultipartFields(fields, pathInfo.multipartSchemas, spec);
    }

    fields.sort((a, b) => {
      if (a.key === primaryKey) return -1;
      if (b.key === primaryKey) return 1;
      return 0;
    });

    const resource: ResourceDefinition = {
      name: resourceName,
      label: schemaName,
      primaryKey,
      fields,
      canCreate: pathInfo?.hasPost ?? true,
      canEdit: pathInfo?.hasPut ?? true,
      canDelete: pathInfo?.hasDelete ?? true,
      canShow: pathInfo?.hasGet ?? true,
    };

    const openapiMeta = buildOpenApiMeta(pathInfo);
    if (openapiMeta) {
      resource.meta = { openapi: openapiMeta };
    }

    emittedResourceNames.add(resourceName);
    resources.push(resource);
  }

  // Fallback: infer resources from inline path schemas when no component schema was defined
  if (spec.paths && Object.keys(schemas).length === 0) {
    for (const [key, agg] of pathAggregates.entries()) {
      const resourceName = pluralizeKey(key);
      if (emittedResourceNames.has(resourceName)) continue;
      if (include && !include.includes(key) && !include.includes(resourceName)) continue;
      if (exclude && (exclude.includes(key) || exclude.includes(resourceName))) continue;

      const inlineSchema = findInlineSchemaForAggregate(spec, agg);
      if (!inlineSchema?.properties && agg.multipartSchemas.length === 0) continue;

      const queryParamNames = new Set(
        agg.operations.flatMap((op) => op.parameters).filter((p) => p.in === 'query').map((p) => p.name),
      );
      const fields = inlineSchema?.properties
        ? buildFieldsFromObjectSchema(inlineSchema, spec, primaryKey, queryParamNames)
        : [];
      if (agg.multipartSchemas.length > 0) {
        mergeMultipartFields(fields, agg.multipartSchemas, spec);
      }
      if (fields.length === 0) continue;

      fields.sort((a, b) => (a.key === primaryKey ? -1 : b.key === primaryKey ? 1 : 0));
      const label = humanize(key.replace(/s$/, ''));
      const resource: ResourceDefinition = {
        name: resourceName,
        label,
        primaryKey,
        fields,
        canCreate: agg.hasPost,
        canEdit: agg.hasPut,
        canDelete: agg.hasDelete,
        canShow: agg.hasGet,
      };
      const openapiMeta = buildOpenApiMeta(agg);
      if (openapiMeta) {
        resource.meta = { openapi: openapiMeta };
      }
      resources.push(resource);
    }
  }

  return resources;
}

function pluralizeKey(baseName: string): string {
  return baseName.endsWith('s') ? baseName : `${baseName}s`;
}

function mergePathAggregates(
  primary: PathAggregate | undefined,
  secondary: PathAggregate | undefined,
): PathAggregate | undefined {
  if (!primary) return secondary;
  if (!secondary) return primary;
  const operations = [...primary.operations];
  for (const op of secondary.operations) {
    if (!operations.includes(op)) operations.push(op);
  }
  const multipartSchemas = [...primary.multipartSchemas];
  for (const schema of secondary.multipartSchemas) {
    if (!multipartSchemas.includes(schema)) multipartSchemas.push(schema);
  }
  return {
    hasGet: primary.hasGet || secondary.hasGet,
    hasPost: primary.hasPost || secondary.hasPost,
    hasPut: primary.hasPut || secondary.hasPut,
    hasDelete: primary.hasDelete || secondary.hasDelete,
    operations,
    multipartSchemas,
    ...(primary.pagination ?? secondary.pagination
      ? { pagination: primary.pagination ?? secondary.pagination }
      : {}),
  };
}

function buildOpenApiMeta(pathInfo: PathAggregate | undefined): Record<string, unknown> | undefined {
  if (!pathInfo || pathInfo.operations.length === 0) return undefined;
  const uploadFields = [...new Set(pathInfo.operations.flatMap((op) => op.multipartFields))];
  const parameters = pathInfo.operations.flatMap((op) => op.parameters);
  return {
    operations: pathInfo.operations,
    ...(pathInfo.pagination ? { pagination: pathInfo.pagination } : {}),
    ...(uploadFields.length > 0 ? { uploadFields, hasMultipartUpload: true } : {}),
    ...(parameters.length > 0
      ? {
          parameters: {
            query: parameters.filter((p) => p.in === 'query'),
            path: parameters.filter((p) => p.in === 'path'),
            header: parameters.filter((p) => p.in === 'header'),
          },
        }
      : {}),
  };
}

function findInlineSchemaForAggregate(spec: OpenAPISchema, agg: PathAggregate): OpenAPISchemaObject | undefined {
  if (!spec.paths) return undefined;
  for (const opInfo of agg.operations) {
    const pathItem = spec.paths[opInfo.path];
    const op = pathItem?.[opInfo.method.toLowerCase() as HttpMethodName];
    if (!op) continue;
    const resp = extractResponseSchemaTarget(op, spec);
    if (resp.inlineSchema?.properties) return resp.inlineSchema;
    const jsonReq = op.requestBody?.content?.['application/json']?.schema;
    if (jsonReq) {
      const resolvedReq = resolveSchema(jsonReq, spec);
      if (resolvedReq?.properties) return resolvedReq;
    }
  }
  return undefined;
}

function collectPathAggregates(
  spec: OpenAPISchema,
  operations: OpenApiOperationInfo[],
): Map<string, PathAggregate> {
  const result = new Map<string, PathAggregate>();
  if (!spec.paths) return result;

  for (const opInfo of operations) {
    const keys = new Set<string>();
    const pathKey = extractResourceKeyFromPath(opInfo.path);
    if (pathKey) keys.add(pathKey);
    if (opInfo.responseSchemaName) keys.add(opInfo.responseSchemaName.toLowerCase());
    if (opInfo.resourceKey) keys.add(opInfo.resourceKey);

    const pathItem = spec.paths[opInfo.path];
    const rawOp = pathItem?.[opInfo.method.toLowerCase() as HttpMethodName];
    const mpInfo = rawOp ? extractMultipartInfo(rawOp, spec) : undefined;

    for (const key of keys) {
      const existing = result.get(key) ?? {
        hasGet: false,
        hasPost: false,
        hasPut: false,
        hasDelete: false,
        operations: [],
        multipartSchemas: [],
      };

      if (opInfo.method === 'GET') existing.hasGet = true;
      if (opInfo.method === 'POST') existing.hasPost = true;
      if (opInfo.method === 'PUT' || opInfo.method === 'PATCH') existing.hasPut = true;
      if (opInfo.method === 'DELETE') existing.hasDelete = true;

      if (!existing.operations.includes(opInfo)) {
        existing.operations.push(opInfo);
      }
      if (opInfo.pagination && !existing.pagination) {
        existing.pagination = opInfo.pagination;
      }
      if (mpInfo?.schema) {
        existing.multipartSchemas.push(mpInfo.schema);
      }
      result.set(key, existing);
    }
  }

  return result;
}

function humanize(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Extract authentication security schemes declared in an OpenAPI 3.x document. */
export function extractOpenApiSecuritySchemes(
  spec: OpenAPISchema,
): Array<OpenAPISecurityScheme & { key: string }> {
  const schemes = spec.components?.securitySchemes;
  if (!schemes || typeof schemes !== 'object') return [];
  return Object.entries(schemes).map(([key, scheme]) => ({
    key,
    type: scheme.type,
    ...(scheme.scheme !== undefined ? { scheme: scheme.scheme } : {}),
    ...(scheme.bearerFormat !== undefined ? { bearerFormat: scheme.bearerFormat } : {}),
    ...(scheme.in !== undefined ? { in: scheme.in } : {}),
    ...(scheme.name !== undefined ? { name: scheme.name } : {}),
    ...(scheme.description !== undefined ? { description: scheme.description } : {}),
  }));
}
