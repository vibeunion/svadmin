import fs from 'node:fs';
import path from 'node:path';
import type { FieldDefinition, ResourceDefinition } from '@svadmin/core';
import { singularizeResourceName } from './mock-route-matcher';
import { parseYamlLite } from './yaml-lite';

export interface OpenApiSecuritySchemeConfig {
  key: string;
  type: 'http' | 'apiKey' | 'oauth2' | 'openIdConnect' | string;
  scheme?: string;
  bearerFormat?: string;
  in?: 'header' | 'query' | 'cookie' | string;
  name?: string;
  openIdConnectUrl?: string;
  flows?: Record<string, {
    authorizationUrl?: string;
    tokenUrl?: string;
    refreshUrl?: string;
    scopes?: Record<string, string>;
  }>;
  description?: string;
}

export interface OpenApiJsonSchema {
  type?: string | string[];
  format?: string;
  title?: string;
  description?: string;
  nullable?: boolean;
  const?: string | number | boolean;
  enum?: Array<string | number>;
  'x-enumNames'?: string[];
  'x-enum-varnames'?: string[];
  properties?: Record<string, OpenApiJsonSchema>;
  required?: string[];
  additionalProperties?: boolean | OpenApiJsonSchema;
  items?: OpenApiJsonSchema;
  allOf?: OpenApiJsonSchema[];
  oneOf?: OpenApiJsonSchema[];
  anyOf?: OpenApiJsonSchema[];
  discriminator?: {
    propertyName: string;
    mapping?: Record<string, string>;
  };
  $ref?: string;
  'x-svadmin-circular'?: boolean;
  [key: string]: unknown;
}

export interface ResolveOpenApiRefsOptions {
  baseDir?: string;
  rootDir?: string;
  externalDocs?: Record<string, Record<string, unknown>>;
  maxDepth?: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function decodeJsonPointerToken(token: string): string {
  return decodeURIComponent(token.replace(/~1/g, '/').replace(/~0/g, '~'));
}

export function resolveJsonPointer(doc: unknown, pointer: string): unknown {
  if (!pointer || pointer === '#') return doc;
  const normalized = pointer.startsWith('#/') ? pointer.slice(2) : pointer.replace(/^#/, '');
  const parts = normalized.split('/').filter((p) => p.length > 0).map(decodeJsonPointerToken);
  let current: unknown = doc;
  for (const part of parts) {
    if (!isPlainObject(current) && !Array.isArray(current)) return undefined;
    current = Array.isArray(current)
      ? current[Number(part)]
      : current[part];
    if (current === undefined) return undefined;
  }
  return current;
}

function toPascalSegment(raw: string): string {
  return raw
    .replace(/[^A-Za-z0-9]+/gu, ' ')
    .trim()
    .split(/\s+/u)
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join('');
}

function deriveSchemaNameFromRef(ref: string): string {
  const hashIdx = ref.indexOf('#');
  const filePart = hashIdx >= 0 ? ref.slice(0, hashIdx) : ref;
  const pointerPart = hashIdx >= 0 ? ref.slice(hashIdx + 1) : '';
  const tail = pointerPart
    ? pointerPart.split('/').filter(Boolean).pop()
    : path.basename(filePart, path.extname(filePart));
  const cleaned = (tail ?? 'ExternalSchema').replace(/[^A-Za-z0-9_]/gu, '');
  return cleaned || 'ExternalSchema';
}

function deriveDisambiguatedPrefix(relativeFilePath: string): string {
  const normalized = relativeFilePath.replace(/\\/gu, '/');
  const dirSegments = path.posix
    .dirname(normalized)
    .split('/')
    .filter((seg) => seg.length > 0 && seg !== '.' && seg !== '..')
    .map(toPascalSegment)
    .filter(Boolean);
  if (dirSegments.length > 0) {
    return dirSegments.join('');
  }
  const stem = toPascalSegment(path.posix.basename(normalized, path.posix.extname(normalized)));
  return stem || 'Ext';
}

/**
 * 强制校验外部 `$ref` 文件路径必须包含在 `specBaseDir` 边界目录之内，防止 `../../etc/passwd` 目录穿越读取。
 */
function assertContainedRefPath(
  rawFileRef: string,
  anchorDir: string,
  boundaryDir: string,
): { resolvedPath: string; relativeToRoot: string } {
  if (rawFileRef.includes('\0') || path.isAbsolute(rawFileRef) || /^[A-Za-z]:[\\/]/u.test(rawFileRef)) {
    throw new Error(`OpenAPI $ref path traversal blocked: absolute path "${rawFileRef}" is not allowed.`);
  }
  const resolvedBoundary = path.resolve(boundaryDir);
  const resolvedPath = path.resolve(anchorDir, rawFileRef);
  const rel = path.relative(resolvedBoundary, resolvedPath);
  if (
    rel === '..' ||
    rel.startsWith(`..${path.sep}`) ||
    rel.startsWith('../') ||
    path.isAbsolute(rel)
  ) {
    throw new Error(
      `OpenAPI $ref path traversal blocked: "${rawFileRef}" escapes spec base directory "${resolvedBoundary}".`,
    );
  }

  if (fs.existsSync(resolvedBoundary) && fs.existsSync(resolvedPath)) {
    const realBoundary = fs.realpathSync(resolvedBoundary);
    const realTarget = fs.realpathSync(resolvedPath);
    const realRel = path.relative(realBoundary, realTarget);
    if (
      realRel === '..' ||
      realRel.startsWith(`..${path.sep}`) ||
      realRel.startsWith('../') ||
      path.isAbsolute(realRel)
    ) {
      throw new Error(
        `OpenAPI $ref symlink traversal blocked: "${rawFileRef}" escapes spec base directory "${realBoundary}".`,
      );
    }
  }

  return { resolvedPath, relativeToRoot: rel };
}

function loadExternalDocument(
  rawFileRef: string,
  currentDir: string | undefined,
  boundaryDir: string | undefined,
  options: ResolveOpenApiRefsOptions,
  docCache: Map<string, Record<string, unknown>>,
): { doc: Record<string, unknown>; dir?: string; relativeFileKey: string } | null {
  if (/^https?:\/\//iu.test(rawFileRef)) return null;

  // 即使未传入物理 baseDir，仍在虚拟根上执行相对路径穿越检查，确保 `../../etc/passwd` 始终快速失败
  const virtualRoot = boundaryDir ?? '/__svadmin_openapi_spec_root__';
  const virtualAnchor = currentDir ?? virtualRoot;
  const { resolvedPath, relativeToRoot } = assertContainedRefPath(rawFileRef, virtualAnchor, virtualRoot);

  if (options.externalDocs && rawFileRef in options.externalDocs) {
    const provided = options.externalDocs[rawFileRef];
    return provided
      ? {
          doc: provided,
          ...(boundaryDir ? { dir: path.dirname(resolvedPath) } : {}),
          relativeFileKey: relativeToRoot,
        }
      : null;
  }

  if (!boundaryDir) return null;

  if (options.externalDocs && resolvedPath in options.externalDocs) {
    const provided = options.externalDocs[resolvedPath];
    return provided
      ? { doc: provided, dir: path.dirname(resolvedPath), relativeFileKey: relativeToRoot }
      : null;
  }

  const cached = docCache.get(resolvedPath);
  if (cached) {
    return { doc: cached, dir: path.dirname(resolvedPath), relativeFileKey: relativeToRoot };
  }

  if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) return null;
  const rawText = fs.readFileSync(resolvedPath, 'utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    if (/\.ya?ml$/iu.test(resolvedPath)) {
      parsed = parseYamlLite(rawText);
    } else {
      return null;
    }
  }
  if (!isPlainObject(parsed)) return null;
  docCache.set(resolvedPath, parsed);
  return { doc: parsed, dir: path.dirname(resolvedPath), relativeFileKey: relativeToRoot };
}

interface ExternalSchemaSlot {
  canonicalKey: string;
  baseName: string;
  preferredDisambiguatedName: string;
  assignedName: string;
  refTargets: Array<{ holder: Record<string, unknown>; prop: '$ref' | 'x-svadmin-ref' }>;
}

/**
 * Resolve local and external/relative `$ref` entries in an OpenAPI 3.0/3.1 document safely
 * without infinite recursion or path traversal outside `baseDir`. Colliding schema names from
 * different subdirectories (e.g. `./v1/User.yaml` vs `./v2/User.yaml`) are deterministically
 * disambiguated (`V1User`, `V2User`) instead of overwriting each other.
 */
export function resolveOpenApiDocumentRefs(
  rootDoc: Record<string, unknown>,
  options: ResolveOpenApiRefsOptions = {},
): Record<string, unknown> {
  const cloned = structuredClone(rootDoc);
  const components = isPlainObject(cloned['components']) ? cloned['components'] : {};
  const rootSchemas = isPlainObject(components['schemas']) ? components['schemas'] : {};
  components['schemas'] = rootSchemas;
  cloned['components'] = components;

  const boundaryDir = options.rootDir
    ? path.resolve(options.rootDir)
    : options.baseDir
      ? path.resolve(options.baseDir)
      : undefined;
  const startDir = options.baseDir ? path.resolve(options.baseDir) : boundaryDir;

  const initialRootNames = new Set(Object.keys(rootSchemas));
  const usedSchemaNames = new Set(Object.keys(rootSchemas));
  const canonicalToSlot = new Map<string, ExternalSchemaSlot>();
  const baseNameToSlots = new Map<string, ExternalSchemaSlot[]>();

  const allocateUniqueName = (desired: string): string => {
    if (!usedSchemaNames.has(desired)) {
      usedSchemaNames.add(desired);
      return desired;
    }
    let suffix = 2;
    while (usedSchemaNames.has(`${desired}${suffix}`)) {
      suffix += 1;
    }
    const candidate = `${desired}${suffix}`;
    usedSchemaNames.add(candidate);
    return candidate;
  };

  const getOrAllocateExternalSlot = (
    canonicalKey: string,
    baseName: string,
    relativeFileKey: string,
  ): ExternalSchemaSlot => {
    const existing = canonicalToSlot.get(canonicalKey);
    if (existing) return existing;

    const prefix = deriveDisambiguatedPrefix(relativeFileKey);
    const preferredDisambiguatedName = prefix && !baseName.startsWith(prefix)
      ? `${prefix}${baseName}`
      : `${prefix || 'Ext'}${baseName}`;

    const peers = baseNameToSlots.get(baseName) ?? [];
    let assignedName: string;

    if (peers.length === 0 && !initialRootNames.has(baseName) && !usedSchemaNames.has(baseName)) {
      usedSchemaNames.add(baseName);
      assignedName = baseName;
    } else {
      // 若首个同名外部 schema 之前暂用了未加前缀的 `User`，在检测到多子目录冲突时将其同步重命名为 `V1User`
      const firstPeer = peers[0];
      if (firstPeer && firstPeer.assignedName === baseName) {
        usedSchemaNames.delete(baseName);
        const promotedName = allocateUniqueName(firstPeer.preferredDisambiguatedName);
        if (baseName in rootSchemas) {
          rootSchemas[promotedName] = rootSchemas[baseName];
          Reflect.deleteProperty(rootSchemas, baseName);
        }
        firstPeer.assignedName = promotedName;
        for (const target of firstPeer.refTargets) {
          target.holder[target.prop] = `#/components/schemas/${promotedName}`;
        }
      }
      assignedName = allocateUniqueName(preferredDisambiguatedName);
    }

    const slot: ExternalSchemaSlot = {
      canonicalKey,
      baseName,
      preferredDisambiguatedName,
      assignedName,
      refTargets: [],
    };
    peers.push(slot);
    baseNameToSlots.set(baseName, peers);
    canonicalToSlot.set(canonicalKey, slot);
    return slot;
  };

  const docCache = new Map<string, Record<string, unknown>>();
  const maxDepth = options.maxDepth ?? 32;

  const resolveNode = (
    node: unknown,
    currentDoc: Record<string, unknown>,
    currentDir: string | undefined,
    activeRefs: Set<string>,
    depth: number,
  ): unknown => {
    if (depth > maxDepth) return node;
    if (Array.isArray(node)) {
      return node.map((item) => resolveNode(item, currentDoc, currentDir, activeRefs, depth + 1));
    }
    if (!isPlainObject(node)) return node;

    const refValue = node['$ref'];
    if (typeof refValue === 'string' && refValue.length > 0) {
      const hashIdx = refValue.indexOf('#');
      const filePart = hashIdx >= 0 ? refValue.slice(0, hashIdx) : refValue;
      const pointerPart = hashIdx >= 0 ? refValue.slice(hashIdx) : '#';

      let targetDoc = currentDoc;
      let targetDir = currentDir;
      let relativeFileKey = '';
      if (filePart.length > 0) {
        const loaded = loadExternalDocument(filePart, currentDir, boundaryDir, options, docCache);
        if (!loaded) return node;
        targetDoc = loaded.doc;
        targetDir = loaded.dir;
        relativeFileKey = loaded.relativeFileKey;
      }

      const canonicalKey =
        filePart.length > 0
          ? `ext::${relativeFileKey}::${pointerPart}`
          : `local::${currentDir ?? '<root>'}::${pointerPart}`;
      const baseName = deriveSchemaNameFromRef(refValue);
      const externalSlot =
        filePart.length > 0
          ? getOrAllocateExternalSlot(canonicalKey, baseName, relativeFileKey)
          : undefined;
      const effectiveSchemaName = externalSlot ? externalSlot.assignedName : baseName;

      if (activeRefs.has(canonicalKey)) {
        const circularNode: Record<string, unknown> = {
          ...node,
          $ref: `#/components/schemas/${effectiveSchemaName}`,
          'x-svadmin-circular': true,
        };
        externalSlot?.refTargets.push({ holder: circularNode, prop: '$ref' });
        return circularNode;
      }

      const target = resolveJsonPointer(targetDoc, pointerPart);
      if (!isPlainObject(target)) return node;

      const nextActive = new Set(activeRefs);
      nextActive.add(canonicalKey);
      const resolvedTarget = resolveNode(target, targetDoc, targetDir, nextActive, depth + 1);
      if (!isPlainObject(resolvedTarget)) return node;

      if (externalSlot && !(externalSlot.assignedName in rootSchemas)) {
        rootSchemas[externalSlot.assignedName] = structuredClone(resolvedTarget);
      }

      const siblings: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        if (k !== '$ref') {
          siblings[k] = resolveNode(v, currentDoc, currentDir, activeRefs, depth + 1);
        }
      }

      if (Object.keys(siblings).length === 0 && refValue.startsWith('#/components/schemas/')) {
        return {
          ...resolvedTarget,
          'x-svadmin-ref': refValue,
        };
      }

      const materialized: Record<string, unknown> = {
        ...resolvedTarget,
        ...siblings,
        ...(refValue.startsWith('#/components/schemas/')
          ? { 'x-svadmin-ref': refValue }
          : externalSlot
            ? { 'x-svadmin-ref': `#/components/schemas/${externalSlot.assignedName}` }
            : {}),
      };
      if (externalSlot) {
        externalSlot.refTargets.push({ holder: materialized, prop: 'x-svadmin-ref' });
      }
      return materialized;
    }

    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node)) {
      out[key] = resolveNode(val, currentDoc, currentDir, activeRefs, depth + 1);
    }
    return out;
  };

  const result = resolveNode(cloned, cloned, startDir, new Set<string>(), 0) as Record<string, unknown>;
  const resultComponents = isPlainObject(result['components']) ? result['components'] : {};
  const resultSchemas = isPlainObject(resultComponents['schemas']) ? resultComponents['schemas'] : {};
  for (const [key, val] of Object.entries(rootSchemas)) {
    if (!(key in resultSchemas)) {
      resultSchemas[key] = val;
    }
  }
  resultComponents['schemas'] = resultSchemas;
  result['components'] = resultComponents;
  return result;
}

/** Extract `components.securitySchemes` metadata from an OpenAPI document. */
export function extractSecuritySchemesFromSpec(
  spec: Record<string, unknown> | undefined,
): OpenApiSecuritySchemeConfig[] {
  if (!spec || !isPlainObject(spec['components'])) return [];
  const rawSchemes = spec['components']['securitySchemes'];
  if (!isPlainObject(rawSchemes)) return [];

  const schemes: OpenApiSecuritySchemeConfig[] = [];
  for (const [key, raw] of Object.entries(rawSchemes)) {
    if (!isPlainObject(raw) || typeof raw['type'] !== 'string') continue;
    const flowsValue = raw['flows'];
    const entry: OpenApiSecuritySchemeConfig = {
      key,
      type: raw['type'],
      ...(typeof raw['scheme'] === 'string' ? { scheme: raw['scheme'] } : {}),
      ...(typeof raw['bearerFormat'] === 'string' ? { bearerFormat: raw['bearerFormat'] } : {}),
      ...(typeof raw['in'] === 'string' ? { in: raw['in'] } : {}),
      ...(typeof raw['name'] === 'string' ? { name: raw['name'] } : {}),
      ...(typeof raw['openIdConnectUrl'] === 'string' ? { openIdConnectUrl: raw['openIdConnectUrl'] } : {}),
      ...(typeof raw['description'] === 'string' ? { description: raw['description'] } : {}),
      ...(isPlainObject(flowsValue)
        ? { flows: flowsValue as NonNullable<OpenApiSecuritySchemeConfig['flows']> }
        : {}),
    };
    schemes.push(entry);
  }
  return schemes;
}

/** Inspect OpenAPI 3.0 `nullable: true` and 3.1 `type: ['string', 'null']` / `oneOf` null branches. */
export function inspectSchemaType(schema: OpenApiJsonSchema): {
  nonNullTypes: string[];
  isNullable: boolean;
} {
  let isNullable = schema.nullable === true;
  const nonNullTypes: string[] = [];

  if (Array.isArray(schema.type)) {
    for (const item of schema.type) {
      if (item === 'null') {
        isNullable = true;
      } else if (!nonNullTypes.includes(item)) {
        nonNullTypes.push(item);
      }
    }
  } else if (typeof schema.type === 'string') {
    if (schema.type === 'null') {
      isNullable = true;
    } else {
      nonNullTypes.push(schema.type);
    }
  }

  const union = schema.oneOf ?? schema.anyOf;
  if (Array.isArray(union)) {
    for (const branch of union) {
      if (branch.type === 'null' || (Array.isArray(branch.type) && branch.type.includes('null'))) {
        isNullable = true;
      }
    }
  }

  return { nonNullTypes, isNullable };
}

export function getSpecSchemasMap(spec: Record<string, unknown> | undefined): Record<string, OpenApiJsonSchema> {
  if (!spec) return {};
  const definitions = isPlainObject(spec['definitions']) ? spec['definitions'] : {};
  const components = isPlainObject(spec['components']) ? spec['components'] : {};
  const schemas = isPlainObject(components['schemas']) ? components['schemas'] : {};
  return {
    ...(definitions as Record<string, OpenApiJsonSchema>),
    ...(schemas as Record<string, OpenApiJsonSchema>),
  };
}

export function readEnumNames(schema: OpenApiJsonSchema): string[] | undefined {
  const raw = schema['x-enumNames'] ?? schema['x-enum-varnames'];
  if (!Array.isArray(raw) || raw.some((item) => typeof item !== 'string')) return undefined;
  return raw as string[];
}

export function findOperationIoSchemas(
  spec: Record<string, unknown> | undefined,
  method: string,
  opPath: string,
): { requestSchema?: OpenApiJsonSchema; responseSchema?: OpenApiJsonSchema } {
  if (!spec || !isPlainObject(spec['paths'])) return {};
  const pathItem = spec['paths'][opPath];
  if (!isPlainObject(pathItem)) return {};
  const op = pathItem[method.toLowerCase()];
  if (!isPlainObject(op)) return {};

  let requestSchema: OpenApiJsonSchema | undefined;
  if (isPlainObject(op['requestBody']) && isPlainObject(op['requestBody']['content'])) {
    const content = op['requestBody']['content'];
    const jsonMedia = content['application/json'] ?? Object.values(content)[0];
    if (isPlainObject(jsonMedia) && isPlainObject(jsonMedia['schema'])) {
      requestSchema = jsonMedia['schema'] as OpenApiJsonSchema;
    }
  }

  let responseSchema: OpenApiJsonSchema | undefined;
  if (isPlainObject(op['responses'])) {
    const responses = op['responses'];
    const okResp = responses['200'] ?? responses['201'] ?? responses['202'] ?? responses['default'];
    if (isPlainObject(okResp) && isPlainObject(okResp['content'])) {
      const content = okResp['content'];
      const jsonMedia = content['application/json'] ?? Object.values(content)[0];
      if (isPlainObject(jsonMedia) && isPlainObject(jsonMedia['schema'])) {
        responseSchema = jsonMedia['schema'] as OpenApiJsonSchema;
      }
    }
  }

  return {
    ...(requestSchema ? { requestSchema } : {}),
    ...(responseSchema ? { responseSchema } : {}),
  };
}

export interface MockSeedField {
  key: string;
  type?: string;
  required?: boolean;
  enum?: Array<string | number>;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  example?: unknown;
  fields?: MockSeedField[];
}

export interface MockSeedResource {
  name: string;
  fields: MockSeedField[];
}

function findMatchingResourceSchema(
  res: ResourceDefinition,
  specSchemas: Record<string, OpenApiJsonSchema>,
): OpenApiJsonSchema | undefined {
  const singular = singularizeResourceName(res.name);
  const candidates = [res.label, res.name, singular];
  for (const name of candidates) {
    if (name && specSchemas[name]) return specSchemas[name];
  }
  const lowerCandidates = new Set(candidates.filter(Boolean).map((c) => c.toLowerCase()));
  for (const [key, val] of Object.entries(specSchemas)) {
    if (lowerCandidates.has(key.toLowerCase())) return val;
  }
  return undefined;
}

function mapSchemaPropertyType(propSchema: OpenApiJsonSchema): string {
  const { nonNullTypes } = inspectSchemaType(propSchema);
  const primary = nonNullTypes[0];
  if (primary === 'integer' || primary === 'number') return 'number';
  if (primary === 'boolean') return 'boolean';
  if (primary === 'array') return 'array';
  if (primary === 'object') return 'json';
  if (propSchema.format === 'email') return 'email';
  if (propSchema.format === 'uri' || propSchema.format === 'url') return 'url';
  if (propSchema.format === 'date' || propSchema.format === 'date-time') return 'date';
  if (Array.isArray(propSchema.enum) && propSchema.enum.length > 0) return 'select';
  return 'text';
}

function buildSeedFieldsFromJsonSchema(schema: OpenApiJsonSchema | undefined): MockSeedField[] | undefined {
  const objSchema = schema?.properties ? schema : (schema?.items?.properties ? schema.items : undefined);
  if (!objSchema?.properties) return undefined;
  const requiredSet = new Set(objSchema.required ?? []);
  const nested: MockSeedField[] = [];
  for (const [key, prop] of Object.entries(objSchema.properties)) {
    const subFields = buildSeedFieldsFromJsonSchema(prop);
    const enumValues = Array.isArray(prop.enum) && prop.enum.length > 0 ? [...prop.enum] : undefined;
    const minVal = typeof prop['minimum'] === 'number' ? prop['minimum'] : undefined;
    const maxVal = typeof prop['maximum'] === 'number' ? prop['maximum'] : undefined;
    const patternVal = typeof prop['pattern'] === 'string' ? prop['pattern'] : undefined;
    const exampleVal = prop['example'] !== undefined
      ? prop['example']
      : (Array.isArray(prop['examples']) && prop['examples'].length > 0 ? prop['examples'][0] : undefined);

    nested.push({
      key,
      type: mapSchemaPropertyType(prop),
      ...(requiredSet.has(key) ? { required: true } : {}),
      ...(enumValues ? { enum: enumValues } : {}),
      ...(minVal !== undefined ? { minimum: minVal } : {}),
      ...(maxVal !== undefined ? { maximum: maxVal } : {}),
      ...(patternVal !== undefined ? { pattern: patternVal } : {}),
      ...(exampleVal !== undefined ? { example: exampleVal } : {}),
      ...(subFields && subFields.length > 0 ? { fields: subFields } : {}),
    });
  }
  return nested.length > 0 ? nested : undefined;
}

function buildSeedFieldFromDefinition(
  field: FieldDefinition,
  propSchema: OpenApiJsonSchema | undefined,
  requiredInSchema: boolean,
): MockSeedField {
  const looseField = field as FieldDefinition & { pattern?: unknown; example?: unknown };
  const enumFromField = field.options && field.options.length > 0
    ? field.options.map((opt) => opt.value)
    : undefined;
  const enumFromSchema = propSchema && Array.isArray(propSchema.enum) && propSchema.enum.length > 0
    ? [...propSchema.enum]
    : undefined;
  const enumValues = enumFromSchema ?? enumFromField;

  const minVal = typeof propSchema?.['minimum'] === 'number' ? propSchema['minimum'] : field.min;
  const maxVal = typeof propSchema?.['maximum'] === 'number' ? propSchema['maximum'] : field.max;
  const patternVal = typeof propSchema?.['pattern'] === 'string'
    ? propSchema['pattern']
    : (typeof looseField.pattern === 'string' ? looseField.pattern : undefined);
  const exampleVal = propSchema?.['example'] !== undefined
    ? propSchema['example']
    : (Array.isArray(propSchema?.['examples']) && propSchema['examples'].length > 0
      ? propSchema['examples'][0]
      : looseField.example);

  const nestedFromSchema = buildSeedFieldsFromJsonSchema(propSchema);
  const nestedFromField = field.subFields && field.subFields.length > 0
    ? field.subFields.map((sub) => buildSeedFieldFromDefinition(sub, undefined, false))
    : undefined;
  const nestedFields = nestedFromSchema ?? nestedFromField;

  return {
    key: field.key,
    type: field.type,
    ...(field.required === true || requiredInSchema ? { required: true } : {}),
    ...(enumValues ? { enum: enumValues } : {}),
    ...(minVal !== undefined ? { minimum: minVal } : {}),
    ...(maxVal !== undefined ? { maximum: maxVal } : {}),
    ...(patternVal !== undefined ? { pattern: patternVal } : {}),
    ...(exampleVal !== undefined ? { example: exampleVal } : {}),
    ...(nestedFields && nestedFields.length > 0 ? { fields: nestedFields } : {}),
  };
}

/** Build the `svadmin.schema.json` payload while preserving JSON Schema constraints and nested object fields. */
export function buildMockSeedPayload(
  resources: ResourceDefinition[],
  spec?: Record<string, unknown>,
): { resources: MockSeedResource[] } {
  const specSchemas = getSpecSchemasMap(spec);
  return {
    resources: resources.map((res): MockSeedResource => {
      const rawSchema = findMatchingResourceSchema(res, specSchemas);
      const schemaProps = rawSchema?.properties ?? {};
      const requiredSet = new Set(rawSchema?.required ?? []);
      const seenKeys = new Set<string>();
      const fields: MockSeedField[] = [];

      for (const f of res.fields) {
        seenKeys.add(f.key);
        fields.push(buildSeedFieldFromDefinition(f, schemaProps[f.key], requiredSet.has(f.key)));
      }

      const extraProps = buildSeedFieldsFromJsonSchema(rawSchema) ?? [];
      for (const extraField of extraProps) {
        if (!seenKeys.has(extraField.key)) {
          fields.push(extraField);
        }
      }

      return {
        name: res.name,
        fields,
      };
    }),
  };
}
