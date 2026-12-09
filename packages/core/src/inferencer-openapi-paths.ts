/**
 * OpenAPI schema resolution, union/composition merging, pagination envelope unwrapping,
 * and path/operation/parameter/multipart extraction helpers.
 */
import type { FieldDefinition } from './types';

export interface OpenAPISecurityScheme {
  type: string;
  scheme?: string;
  bearerFormat?: string;
  in?: string;
  name?: string;
  description?: string;
}

export type HttpMethodName = 'get' | 'post' | 'put' | 'patch' | 'delete' | 'head' | 'options';

export interface OpenAPISchema {
  openapi?: string;
  swagger?: string;
  info?: { title?: string; version?: string };
  paths?: Record<string, OpenAPIPathItem>;
  parameters?: Record<string, OpenAPIParameter>;
  components?: {
    schemas?: Record<string, OpenAPISchemaObject>;
    parameters?: Record<string, OpenAPIParameter>;
    securitySchemes?: Record<string, OpenAPISecurityScheme>;
  };
  definitions?: Record<string, OpenAPISchemaObject>;
}

export interface OpenAPIPathItem {
  parameters?: Array<OpenAPIParameter | OpenAPIRef>;
  get?: OpenAPIOperation;
  post?: OpenAPIOperation;
  put?: OpenAPIOperation;
  patch?: OpenAPIOperation;
  delete?: OpenAPIOperation;
  head?: OpenAPIOperation;
  options?: OpenAPIOperation;
}

export interface OpenAPIOperation {
  operationId?: string;
  summary?: string;
  tags?: string[];
  parameters?: Array<OpenAPIParameter | OpenAPIRef>;
  requestBody?: {
    required?: boolean;
    content?: Record<string, { schema?: OpenAPISchemaObject | OpenAPIRef }>;
  };
  responses?: Record<string, {
    content?: Record<string, { schema?: OpenAPISchemaObject | OpenAPIRef }>;
  }>;
}

export interface OpenAPIParameter {
  name: string;
  in: string;
  required?: boolean;
  description?: string;
  schema?: OpenAPISchemaObject | OpenAPIRef;
  type?: string;
  format?: string;
  enum?: Array<string | number>;
}

export interface OpenAPISchemaObject {
  type?: string | string[];
  format?: string;
  contentMediaType?: string;
  properties?: Record<string, OpenAPISchemaObject | OpenAPIRef>;
  items?: OpenAPISchemaObject | OpenAPIRef;
  required?: string[];
  enum?: (string | number)[];
  const?: string | number | boolean;
  allOf?: Array<OpenAPISchemaObject | OpenAPIRef>;
  oneOf?: Array<OpenAPISchemaObject | OpenAPIRef>;
  anyOf?: Array<OpenAPISchemaObject | OpenAPIRef>;
  $ref?: string;
  description?: string;
  nullable?: boolean;
}

export interface OpenAPIRef {
  $ref: string;
}

export interface OpenApiParameterInfo {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required: boolean;
  fieldType: FieldDefinition['type'];
  tsType: string;
  description?: string;
  enumValues?: Array<string | number>;
}

export interface OpenApiPaginationEnvelope {
  listKey: 'data' | 'list' | 'items' | 'records';
  totalKey?: string;
  itemSchemaName?: string;
}

export interface OpenApiOperationInfo {
  path: string;
  method: Uppercase<HttpMethodName>;
  operationId?: string;
  summary?: string;
  tags?: string[];
  resourceKey?: string;
  parameters: OpenApiParameterInfo[];
  requestContentType?: string;
  hasMultipartUpload: boolean;
  multipartFields: string[];
  pagination?: OpenApiPaginationEnvelope;
  responseSchemaName?: string;
}

export function isRef(obj: unknown): obj is OpenAPIRef {
  return obj !== null && typeof obj === 'object' && '$ref' in obj && typeof (obj as OpenAPIRef).$ref === 'string';
}

function resolveJsonPointer(ref: string, root: OpenAPISchema): unknown {
  const parts = ref
    .replace(/^#\//, '')
    .split('/')
    .map((part) => decodeURIComponent(part.replace(/~1/g, '/').replace(/~0/g, '~')));
  let current: unknown = root;
  for (const part of parts) {
    if (current === null || typeof current !== 'object') return null;
    current = (current as Record<string, unknown>)[part];
    if (current === undefined || current === null) return null;
  }
  return current;
}

function resolveRef(ref: string, root: OpenAPISchema): OpenAPISchemaObject | null {
  const target = resolveJsonPointer(ref, root);
  return target && typeof target === 'object' ? (target as OpenAPISchemaObject) : null;
}

function resolveParameter(paramOrRef: OpenAPIParameter | OpenAPIRef, root: OpenAPISchema): OpenAPIParameter | null {
  if (isRef(paramOrRef)) {
    const target = resolveJsonPointer(paramOrRef.$ref, root);
    return target && typeof target === 'object' ? (target as OpenAPIParameter) : null;
  }
  return paramOrRef;
}

export function normalizeSchemaType(rawType: string | string[] | undefined): string | undefined {
  if (!Array.isArray(rawType)) return rawType;
  return rawType.find((entry) => entry !== 'null') ?? rawType[0];
}

function mergeComposedSchemas(
  schema: OpenAPISchemaObject,
  root: OpenAPISchema,
  seen: Set<string>,
): OpenAPISchemaObject {
  const baseNormalized: OpenAPISchemaObject = schema.const !== undefined && !schema.enum
    ? { ...schema, enum: [schema.const as string | number] }
    : schema;

  if (baseNormalized.allOf && baseNormalized.allOf.length > 0) {
    const mergedProps: Record<string, OpenAPISchemaObject | OpenAPIRef> = { ...(baseNormalized.properties ?? {}) };
    const mergedRequired = new Set<string>(baseNormalized.required ?? []);
    const mergedEnum = new Set<string | number>(baseNormalized.enum ?? []);
    let resolvedType = normalizeSchemaType(baseNormalized.type);
    for (const part of baseNormalized.allOf) {
      const resolvedPart = resolveSchema(part, root, seen);
      if (!resolvedPart) continue;
      const partType = normalizeSchemaType(resolvedPart.type);
      if (partType && partType !== 'null') resolvedType = partType;
      if (resolvedPart.properties) Object.assign(mergedProps, resolvedPart.properties);
      for (const req of resolvedPart.required ?? []) mergedRequired.add(req);
      for (const val of resolvedPart.enum ?? []) mergedEnum.add(val);
    }
    const finalType = resolvedType ?? (Object.keys(mergedProps).length > 0 ? 'object' : undefined);
    return {
      ...baseNormalized,
      ...(finalType !== undefined ? { type: finalType } : {}),
      ...(Object.keys(mergedProps).length > 0 ? { properties: mergedProps } : {}),
      ...(mergedRequired.size > 0 ? { required: [...mergedRequired] } : {}),
      ...(mergedEnum.size > 0 ? { enum: [...mergedEnum] } : {}),
    };
  }

  const union = baseNormalized.oneOf ?? baseNormalized.anyOf;
  if (union && union.length > 0) {
    const resolvedBranches: OpenAPISchemaObject[] = [];
    let hasNullBranch = false;
    for (const item of union) {
      const resolved = resolveSchema(item, root, seen);
      if (!resolved) continue;
      if (normalizeSchemaType(resolved.type) === 'null') {
        hasNullBranch = true;
        continue;
      }
      resolvedBranches.push(resolved);
    }

    if (resolvedBranches.length === 1) {
      const only = resolvedBranches[0];
      if (only) {
        return hasNullBranch ? { ...only, nullable: true } : only;
      }
    }

    if (resolvedBranches.length > 1) {
      const allEnumValues: Array<string | number> = [];
      const everyBranchIsEnum = resolvedBranches.every((branch) => {
        if (branch.enum && branch.enum.length > 0) {
          allEnumValues.push(...branch.enum);
          return true;
        }
        return false;
      });
      if (everyBranchIsEnum && allEnumValues.length > 0) {
        const firstType = normalizeSchemaType(resolvedBranches[0]?.type) ?? 'string';
        return {
          ...baseNormalized,
          type: firstType,
          enum: [...new Set(allEnumValues)],
          ...(hasNullBranch ? { nullable: true } : {}),
        };
      }

      const objectBranches = resolvedBranches.filter(
        (branch) => branch.properties || normalizeSchemaType(branch.type) === 'object',
      );
      if (objectBranches.length > 0 && objectBranches.length === resolvedBranches.length) {
        const mergedProps: Record<string, OpenAPISchemaObject | OpenAPIRef> = { ...(baseNormalized.properties ?? {}) };
        for (const branch of objectBranches) {
          if (!branch.properties) continue;
          for (const [propKey, propVal] of Object.entries(branch.properties)) {
            const existing = mergedProps[propKey];
            if (!existing) {
              mergedProps[propKey] = propVal;
              continue;
            }
            const resolvedExisting = resolveSchema(existing, root, seen);
            const resolvedNext = resolveSchema(propVal, root, seen);
            if (resolvedExisting?.enum && resolvedNext?.enum) {
              mergedProps[propKey] = {
                ...resolvedExisting,
                enum: [...new Set([...resolvedExisting.enum, ...resolvedNext.enum])],
              };
            }
          }
        }
        const firstReq = new Set(objectBranches[0]?.required ?? []);
        for (const branch of objectBranches.slice(1)) {
          const reqSet = new Set(branch.required ?? []);
          for (const key of [...firstReq]) {
            if (!reqSet.has(key)) firstReq.delete(key);
          }
        }
        return {
          ...baseNormalized,
          type: 'object',
          properties: mergedProps,
          required: [...firstReq],
          ...(hasNullBranch ? { nullable: true } : {}),
        };
      }

      const first = resolvedBranches[0];
      if (first) {
        return hasNullBranch ? { ...first, nullable: true } : first;
      }
    }
  }

  return baseNormalized;
}

export function resolveSchema(
  schemaOrRef: OpenAPISchemaObject | OpenAPIRef,
  root: OpenAPISchema,
  seen: Set<string> = new Set(),
): OpenAPISchemaObject | null {
  if (isRef(schemaOrRef)) {
    if (seen.has(schemaOrRef.$ref)) return null;
    const nextSeen = new Set(seen);
    nextSeen.add(schemaOrRef.$ref);
    const target = resolveRef(schemaOrRef.$ref, root);
    return target ? mergeComposedSchemas(target, root, nextSeen) : null;
  }
  return mergeComposedSchemas(schemaOrRef, root, seen);
}

const PAGINATION_LIST_KEYS = ['data', 'list', 'items', 'records'] as const;
const PAGINATION_META_KEYS = new Set([
  'total',
  'totalCount',
  'total_count',
  'count',
  'page',
  'currentPage',
  'current_page',
  'pageSize',
  'page_size',
  'perPage',
  'per_page',
  'limit',
  'offset',
  'totalPages',
  'total_pages',
  'hasMore',
  'has_more',
  'nextCursor',
  'next_cursor',
  'prevCursor',
  'prev_cursor',
  'cursor',
  'success',
  'code',
  'message',
]);

export function unwrapPaginationEnvelope(
  schemaOrRef: OpenAPISchemaObject | OpenAPIRef,
  root: OpenAPISchema,
): OpenApiPaginationEnvelope | null {
  const resolved = resolveSchema(schemaOrRef, root);
  if (!resolved?.properties) return null;
  const props = resolved.properties;
  if ('id' in props || '_id' in props || 'uuid' in props) return null;

  let detectedListKey: OpenApiPaginationEnvelope['listKey'] | undefined;
  let itemSchemaName: string | undefined;

  for (const candidateKey of PAGINATION_LIST_KEYS) {
    const propOrRef = props[candidateKey];
    if (!propOrRef) continue;
    const propResolved = resolveSchema(propOrRef, root);
    if (!propResolved || normalizeSchemaType(propResolved.type) !== 'array' || !propResolved.items) {
      continue;
    }
    detectedListKey = candidateKey;
    if (isRef(propResolved.items)) {
      itemSchemaName = propResolved.items.$ref.split('/').pop();
    }
    break;
  }

  if (!detectedListKey) return null;

  const otherKeys = Object.keys(props).filter((k) => k !== detectedListKey);
  const allOthersAreMeta = otherKeys.every((k) => PAGINATION_META_KEYS.has(k));
  if (!allOthersAreMeta) return null;

  const totalKey = ['total', 'totalCount', 'total_count', 'count'].find((k) => k in props);
  if (!totalKey && otherKeys.length === 0 && !itemSchemaName) return null;

  return {
    listKey: detectedListKey,
    ...(totalKey ? { totalKey } : {}),
    ...(itemSchemaName ? { itemSchemaName } : {}),
  };
}

export function mapOpenAPITypeToFieldType(
  key: string,
  schema: OpenAPISchemaObject,
  root: OpenAPISchema,
): FieldDefinition['type'] {
  const type = normalizeSchemaType(schema.type);
  const { format, contentMediaType } = schema;

  if (schema.enum && schema.enum.length > 0) return 'select';

  if (format === 'binary' || format === 'byte' || Boolean(contentMediaType)) {
    const lk = key.toLowerCase();
    return lk.includes('image') || lk.includes('photo') || lk.includes('avatar') || lk.includes('logo')
      ? 'image'
      : 'file';
  }

  if (type === 'array') {
    if (schema.items) {
      const itemSchema = resolveSchema(schema.items, root);
      if (itemSchema && (itemSchema.format === 'binary' || itemSchema.format === 'byte' || Boolean(itemSchema.contentMediaType))) {
        const lk = key.toLowerCase();
        return lk.includes('image') || lk.includes('photo') || lk.includes('gallery') ? 'images' : 'file';
      }
      if (normalizeSchemaType(itemSchema?.type) === 'string') {
        const lk = key.toLowerCase();
        if (lk.includes('image') || lk.includes('photo')) return 'images';
        return 'tags';
      }
    }
    return 'tags';
  }

  if (type === 'object') return 'json';
  if (type === 'boolean') return 'boolean';
  if (type === 'number' || type === 'integer') return 'number';

  if (type === 'string') {
    if (format === 'date' || format === 'date-time') return 'date';
    if (format === 'email') return 'email';
    if (format === 'uri' || format === 'url') return 'url';
    if (format === 'binary' || format === 'byte') return 'image';

    const lk = key.toLowerCase();
    if (lk.includes('email')) return 'email';
    if (lk.includes('phone') || lk.includes('tel')) return 'phone';
    if (lk.includes('url') || lk.includes('link') || lk.includes('website')) return 'url';
    if (lk.includes('avatar') || lk.includes('image') || lk.includes('photo') || lk.includes('logo')) return 'image';
    if (lk.includes('color') || lk.includes('colour')) return 'color';
    if (lk.includes('description') || lk.includes('content') || lk.includes('body') || lk.includes('bio')) return 'textarea';
    if (lk === 'created_at' || lk === 'updated_at' || lk.endsWith('_at') || lk.endsWith('_date')) return 'date';

    return 'text';
  }

  return 'text';
}

function fieldTypeToTsType(fieldType: FieldDefinition['type'], enumValues?: Array<string | number>): string {
  if (enumValues && enumValues.length > 0) {
    return enumValues.map((v) => (typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "\\'")}'`)).join(' | ');
  }
  if (fieldType === 'number' || fieldType === 'currency' || fieldType === 'percent') return 'number';
  if (fieldType === 'boolean') return 'boolean';
  if (fieldType === 'tags' || fieldType === 'images') return 'string[]';
  if (fieldType === 'json') return 'Record<string, unknown>';
  return 'string';
}

export const HTTP_METHODS: HttpMethodName[] = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

export function extractResourceKeyFromPath(rawPath: string): string | undefined {
  const segments = rawPath.split('/').filter(Boolean);
  const resourceSegment = segments.find((s) => !s.startsWith('{') && !/^v\d+$/i.test(s) && s !== 'api');
  return resourceSegment?.toLowerCase();
}

function parseOperationParameters(
  pathParams: Array<OpenAPIParameter | OpenAPIRef> | undefined,
  opParams: Array<OpenAPIParameter | OpenAPIRef> | undefined,
  root: OpenAPISchema,
): OpenApiParameterInfo[] {
  const merged = new Map<string, OpenAPIParameter>();
  for (const raw of [...(pathParams ?? []), ...(opParams ?? [])]) {
    const resolved = resolveParameter(raw, root);
    if (!resolved || !resolved.name || !resolved.in) continue;
    merged.set(`${resolved.in}:${resolved.name}`, resolved);
  }
  const result: OpenApiParameterInfo[] = [];
  for (const param of merged.values()) {
    const loc = param.in;
    if (loc !== 'query' && loc !== 'path' && loc !== 'header' && loc !== 'cookie') continue;
    const rawSchema: OpenAPISchemaObject | OpenAPIRef = param.schema ?? {
      ...(param.type ? { type: param.type } : { type: 'string' }),
      ...(param.format ? { format: param.format } : {}),
      ...(param.enum ? { enum: param.enum } : {}),
    };
    const resolvedSchema = resolveSchema(rawSchema, root) ?? { type: 'string' };
    const fieldType = mapOpenAPITypeToFieldType(param.name, resolvedSchema, root);
    result.push({
      name: param.name,
      in: loc,
      required: Boolean(param.required || loc === 'path'),
      fieldType,
      tsType: fieldTypeToTsType(fieldType, resolvedSchema.enum),
      ...(param.description ? { description: param.description } : {}),
      ...(resolvedSchema.enum ? { enumValues: resolvedSchema.enum } : {}),
    });
  }
  return result;
}

export function extractResponseSchemaTarget(
  op: OpenAPIOperation,
  root: OpenAPISchema,
): { schemaName?: string; pagination?: OpenApiPaginationEnvelope; inlineSchema?: OpenAPISchemaObject } {
  const responses = op.responses ?? {};
  const successResp = responses['200'] ?? responses['201'] ?? responses['default'];
  const schemaOrRef = successResp?.content?.['application/json']?.schema
    ?? successResp?.content?.['*/*']?.schema;
  if (!schemaOrRef) return {};

  const pagination = unwrapPaginationEnvelope(schemaOrRef, root);
  if (pagination) {
    return {
      pagination,
      ...(pagination.itemSchemaName ? { schemaName: pagination.itemSchemaName } : {}),
    };
  }

  if (isRef(schemaOrRef)) {
    const schemaName = schemaOrRef.$ref.split('/').pop();
    return schemaName ? { schemaName } : {};
  }

  const resolved = resolveSchema(schemaOrRef, root);
  if (!resolved) return {};
  if (normalizeSchemaType(resolved.type) === 'array' && resolved.items) {
    if (isRef(resolved.items)) {
      const schemaName = resolved.items.$ref.split('/').pop();
      return schemaName ? { schemaName } : {};
    }
    const itemResolved = resolveSchema(resolved.items, root);
    return itemResolved ? { inlineSchema: itemResolved } : {};
  }
  return { inlineSchema: resolved };
}

export function extractMultipartInfo(
  op: OpenAPIOperation,
  root: OpenAPISchema,
): { hasMultipartUpload: boolean; multipartFields: string[]; schema?: OpenAPISchemaObject } {
  const content = op.requestBody?.content;
  if (!content) return { hasMultipartUpload: false, multipartFields: [] };
  const multipartSchemaOrRef = content['multipart/form-data']?.schema;
  if (!multipartSchemaOrRef) return { hasMultipartUpload: false, multipartFields: [] };

  const resolved = resolveSchema(multipartSchemaOrRef, root);
  const multipartFields: string[] = [];
  if (resolved?.properties) {
    for (const [key, propOrRef] of Object.entries(resolved.properties)) {
      const prop = resolveSchema(propOrRef, root);
      if (!prop) continue;
      const ft = mapOpenAPITypeToFieldType(key, prop, root);
      if (ft === 'file' || ft === 'image' || ft === 'images') {
        multipartFields.push(key);
      }
    }
  }
  return {
    hasMultipartUpload: true,
    multipartFields,
    ...(resolved ? { schema: resolved } : {}),
  };
}

/** Extract structured HTTP operations, parameters, pagination envelopes, and multipart fields from OpenAPI paths. */
export function extractOpenApiOperations(spec: OpenAPISchema): OpenApiOperationInfo[] {
  if (!spec.paths) return [];
  const operations: OpenApiOperationInfo[] = [];

  for (const [rawPath, pathItem] of Object.entries(spec.paths)) {
    if (!pathItem || typeof pathItem !== 'object') continue;
    const fallbackResourceKey = extractResourceKeyFromPath(rawPath);

    for (const method of HTTP_METHODS) {
      const op = pathItem[method];
      if (!op) continue;

      const parameters = parseOperationParameters(pathItem.parameters, op.parameters, spec);
      const multipart = extractMultipartInfo(op, spec);
      const respTarget = extractResponseSchemaTarget(op, spec);
      const contentTypes = op.requestBody?.content ? Object.keys(op.requestBody.content) : [];
      const requestContentType = multipart.hasMultipartUpload
        ? 'multipart/form-data'
        : contentTypes[0];

      const resourceKey = respTarget.schemaName?.toLowerCase() ?? fallbackResourceKey;

      operations.push({
        path: rawPath,
        method: method.toUpperCase() as Uppercase<HttpMethodName>,
        ...(op.operationId ? { operationId: op.operationId } : {}),
        ...(op.summary ? { summary: op.summary } : {}),
        ...(op.tags ? { tags: op.tags } : {}),
        ...(resourceKey ? { resourceKey } : {}),
        parameters,
        ...(requestContentType ? { requestContentType } : {}),
        hasMultipartUpload: multipart.hasMultipartUpload,
        multipartFields: multipart.multipartFields,
        ...(respTarget.pagination ? { pagination: respTarget.pagination } : {}),
        ...(respTarget.schemaName ? { responseSchemaName: respTarget.schemaName } : {}),
      });
    }
  }

  return operations;
}
