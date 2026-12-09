import type { FieldDefinition, ResourceDefinition } from '@svadmin/core';
import type {
  OpenApiOperationInfo,
  OpenApiPaginationEnvelope,
  OpenApiParameterInfo,
} from '@svadmin/core/inferencer-openapi';
import {
  emitOpenApiSchemaType,
  escapeSingleQuoted,
  formatPropertyKey,
  renderSecuritySchemesSection,
  toPascalCase,
  toSafeIdentifier,
  type OpenApiValidatorKind,
  type SchemaEmitContext,
} from './openapi-codegen-emit';
import {
  extractSecuritySchemesFromSpec,
  findOperationIoSchemas,
  getSpecSchemasMap,
  resolveOpenApiDocumentRefs,
  type OpenApiJsonSchema,
  type OpenApiSecuritySchemeConfig,
} from './openapi-schema-resolver';

export type { OpenApiValidatorKind };

export interface MockSeedField {
  key: string;
  type?: string;
}

export interface MockSeedResource {
  name: string;
  fields: MockSeedField[];
}

export interface OpenApiCodegenOptions {
  validator?: OpenApiValidatorKind;
  customOperations?: OpenApiOperationInfo[];
  spec?: Record<string, unknown>;
  specBaseDir?: string;
  externalDocs?: Record<string, Record<string, unknown>>;
  securitySchemes?: OpenApiSecuritySchemeConfig[];
}

interface ResourceOpenApiMeta {
  operations?: OpenApiOperationInfo[];
  pagination?: OpenApiPaginationEnvelope;
  uploadFields?: string[];
  hasMultipartUpload?: boolean;
  parameters?: {
    query?: OpenApiParameterInfo[];
    path?: OpenApiParameterInfo[];
    header?: OpenApiParameterInfo[];
  };
}

interface ResolvedResourcePaths {
  collectionPath: string;
  rawItemPath: string;
  itemPathTemplate: string;
  updateMethod: 'put' | 'patch';
  listReturnType: string;
  listKey: string;
  totalKey: string;
  hasUpload: boolean;
}

interface CustomOperationEntry {
  methodName: string;
  interfaceName: string;
  operation: OpenApiOperationInfo;
  requestTsType?: string;
  responseTsType: string;
}

export const GENERATED_MARKER_START = '// @svadmin-generated:start';
export const GENERATED_MARKER_END = '// @svadmin-generated:end';

const IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export { formatPropertyKey };

function fieldTsType(field: FieldDefinition): string {
  if (field.type === 'number' || field.type === 'currency' || field.type === 'percent') return 'number';
  if (field.type === 'boolean') return 'boolean';
  if (field.type === 'tags' || field.type === 'images') return 'string[]';
  if (field.type === 'file') return 'File | Blob | string';
  if (field.type === 'json') return 'Record<string, unknown>';
  if (field.type === 'select' && field.options && field.options.length > 0) {
    return field.options
      .map((opt) => (typeof opt.value === 'number' ? String(opt.value) : `'${escapeSingleQuoted(String(opt.value))}'`))
      .join(' | ');
  }
  return 'string';
}

function idTsTypeForResource(res: ResourceDefinition): string {
  const pk = res.primaryKey || 'id';
  const idField = res.fields.find((f) => f.key === pk) ?? res.fields.find((f) => f.key === 'id');
  if (!idField) return 'string';
  if (idField.type === 'number' || idField.type === 'currency' || idField.type === 'percent') return 'number';
  if (idField.type === 'relation') return 'string | number';
  return 'string';
}

function typeboxExprForField(field: FieldDefinition, strictContract = false): string {
  if (field.type === 'number' || field.type === 'currency' || field.type === 'percent') return 'Type.Number()';
  if (field.type === 'boolean') return 'Type.Boolean()';
  if (field.type === 'tags' || field.type === 'images') return 'Type.Array(Type.String())';
  if (field.type === 'relation') return 'Type.Union([Type.String(), Type.Number()])';
  if (field.type === 'select' && field.options && field.options.length > 0) {
    const literals = field.options
      .map((opt) => `Type.Literal(${typeof opt.value === 'number' ? String(opt.value) : `'${escapeSingleQuoted(String(opt.value))}'`})`)
      .join(', ');
    return `Type.Union([${literals}])`;
  }
  if (field.type === 'json') {
    return strictContract ? 'Type.Object({}, { additionalProperties: false })' : 'Type.Record(Type.String(), Type.Unknown())';
  }
  if (field.type === 'email') return strictContract ? 'Type.String()' : "Type.String({ format: 'email' })";
  if (field.type === 'url') return strictContract ? 'Type.String()' : "Type.String({ format: 'uri' })";
  if (field.type === 'date') return strictContract ? 'Type.String()' : "Type.String({ format: 'date-time' })";
  return 'Type.String()';
}

function zodExprForField(field: FieldDefinition): string {
  if (field.type === 'number' || field.type === 'currency' || field.type === 'percent') return 'z.number()';
  if (field.type === 'boolean') return 'z.boolean()';
  if (field.type === 'tags' || field.type === 'images') return 'z.array(z.string())';
  if (field.type === 'relation') return 'z.union([z.string(), z.number()])';
  if (field.type === 'json') return 'z.record(z.string(), z.unknown())';
  if (field.type === 'email') return 'z.string().email()';
  if (field.type === 'url') return 'z.string().url()';
  if (field.type === 'select' && field.options && field.options.length > 0) {
    const allStrings = field.options.every((opt) => typeof opt.value === 'string');
    if (allStrings) {
      const values = field.options.map((opt) => `'${escapeSingleQuoted(String(opt.value))}'`).join(', ');
      return `z.enum([${values}])`;
    }
    const literals = field.options
      .map((opt) => `z.literal(${typeof opt.value === 'number' ? String(opt.value) : `'${escapeSingleQuoted(String(opt.value))}'`})`)
      .join(', ');
    return `z.union([${literals}])`;
  }
  return 'z.string()';
}

function readOpenApiMeta(res: ResourceDefinition): ResourceOpenApiMeta {
  const raw = res.meta?.['openapi'];
  return raw && typeof raw === 'object' ? (raw as ResourceOpenApiMeta) : {};
}

function findMatchingSpecSchema(
  res: ResourceDefinition,
  specSchemas: Record<string, OpenApiJsonSchema>,
): OpenApiJsonSchema | undefined {
  const candidates = [
    res.label,
    res.name,
    res.name.endsWith('s') ? res.name.slice(0, -1) : res.name,
    toPascalCase(res.name),
  ];
  for (const name of candidates) {
    if (name && specSchemas[name]) return specSchemas[name];
  }
  const lowerCandidates = new Set(candidates.map((c) => c.toLowerCase()));
  for (const [key, val] of Object.entries(specSchemas)) {
    if (lowerCandidates.has(key.toLowerCase())) return val;
  }
  return undefined;
}

function renderDtoInterfaces(
  res: ResourceDefinition,
  schemaCtx: SchemaEmitContext,
): {
  dtoBlock: string;
  fieldExprs: Map<string, { tsType: string; typeboxExpr: string; zodExpr: string }>;
} {
  const pascal = toPascalCase(res.name);
  const pk = res.primaryKey || 'id';
  const rawSchema = findMatchingSpecSchema(res, schemaCtx.specSchemas);
  const schemaProps = rawSchema?.properties ?? {};
  const fieldExprs = new Map<string, { tsType: string; typeboxExpr: string; zodExpr: string }>();

  const lines = res.fields.map((field) => {
    const optional = field.required || field.key === pk ? '' : '?';
    const propSchema = schemaProps[field.key];
    if (propSchema) {
      const emitted = emitOpenApiSchemaType(propSchema, `${pascal}${toPascalCase(field.key)}`, schemaCtx);
      fieldExprs.set(field.key, emitted);
      return `  ${formatPropertyKey(field.key)}${optional}: ${emitted.tsType};`;
    }
    return `  ${formatPropertyKey(field.key)}${optional}: ${fieldTsType(field)};`;
  });

  // Include extra nested/object properties declared in schema even if inferencer omitted them
  for (const [propKey, propSchema] of Object.entries(schemaProps)) {
    if (res.fields.some((f) => f.key === propKey)) continue;
    const reqSet = new Set(rawSchema?.required ?? []);
    const optional = reqSet.has(propKey) || propKey === pk ? '' : '?';
    const emitted = emitOpenApiSchemaType(propSchema, `${pascal}${toPascalCase(propKey)}`, schemaCtx);
    fieldExprs.set(propKey, emitted);
    lines.push(`  ${formatPropertyKey(propKey)}${optional}: ${emitted.tsType};`);
  }

  const meta = readOpenApiMeta(res);
  const queryParams = meta.parameters?.query ?? [];
  const seenQuery = new Set<string>();
  const queryLines = queryParams.flatMap((p) => {
    if (seenQuery.has(p.name)) return [];
    seenQuery.add(p.name);
    return [`  ${formatPropertyKey(p.name)}${p.required ? '' : '?'}: ${p.tsType};`];
  });
  const listParamsType = queryLines.length > 0
    ? `\n\nexport interface ${pascal}ListParams {\n${queryLines.join('\n')}\n  [key: string]: unknown;\n}`
    : `\n\nexport type ${pascal}ListParams = Record<string, unknown>;`;

  const envelopeType = meta.pagination
    ? `\n\nexport interface ${pascal}ListResponse {\n  ${formatPropertyKey(meta.pagination.listKey)}: ${pascal}Dto[];\n  ${formatPropertyKey(meta.pagination.totalKey ?? 'total')}: number;\n}`
    : '';

  return {
    dtoBlock: `export interface ${pascal}Dto {\n${lines.join('\n')}\n}\n\nexport type Create${pascal}Input = Omit<${pascal}Dto, '${escapeSingleQuoted(pk)}'>;\nexport type Update${pascal}Input = Partial<Create${pascal}Input>;${listParamsType}${envelopeType}`,
    fieldExprs,
  };
}

function renderValidatorSchemas(
  res: ResourceDefinition,
  validator: OpenApiValidatorKind,
  fieldExprs: ReadonlyMap<string, { tsType: string; typeboxExpr: string; zodExpr: string }>,
): string {
  const pascal = toPascalCase(res.name);
  const pk = res.primaryKey || 'id';

  if (validator === 'zod') {
    const recordProps = res.fields.map((field) => {
      const expr = fieldExprs.get(field.key)?.zodExpr ?? zodExprForField(field);
      const isRequired = field.required || field.key === pk;
      return `  ${formatPropertyKey(field.key)}: ${isRequired ? expr : `${expr}.optional()`},`;
    });
    const createProps = res.fields
      .filter((field) => field.key !== pk)
      .map((field) => {
        const expr = fieldExprs.get(field.key)?.zodExpr ?? zodExprForField(field);
        return `  ${formatPropertyKey(field.key)}: ${field.required ? expr : `${expr}.optional()`},`;
      });
    return `export const ${pascal}Schema = z.object({\n${recordProps.join('\n')}\n});\nexport const Create${pascal}Schema = z.object({\n${createProps.join('\n')}\n});\nexport const Update${pascal}Schema = Create${pascal}Schema.partial();\nexport type ${pascal}SchemaType = z.infer<typeof ${pascal}Schema>;`;
  }

  const recordProps = res.fields.map((field) => {
    const expr = fieldExprs.get(field.key)?.typeboxExpr ?? typeboxExprForField(field);
    const isRequired = field.required || field.key === pk;
    return `  ${formatPropertyKey(field.key)}: ${isRequired ? expr : `Type.Optional(${expr})`},`;
  });
  const createProps = res.fields
    .filter((field) => field.key !== pk)
    .map((field) => {
      const expr = fieldExprs.get(field.key)?.typeboxExpr ?? typeboxExprForField(field);
      return `  ${formatPropertyKey(field.key)}: ${field.required ? expr : `Type.Optional(${expr})`},`;
    });
  const updateProps = res.fields
    .filter((field) => field.key !== pk)
    .map((field) => {
      const expr = fieldExprs.get(field.key)?.typeboxExpr ?? typeboxExprForField(field);
      return `  ${formatPropertyKey(field.key)}: Type.Optional(${expr}),`;
    });

  return `export const ${pascal}Schema = Type.Object({\n${recordProps.join('\n')}\n}, { additionalProperties: false });\nexport const Create${pascal}Schema = Type.Object({\n${createProps.join('\n')}\n}, { additionalProperties: false });\nexport const Update${pascal}Schema = Type.Object({\n${updateProps.join('\n')}\n}, { additionalProperties: false });\nexport type ${pascal}SchemaType = Static<typeof ${pascal}Schema>;`;
}

function renderResourceContract(res: ResourceDefinition): string {
  const camel = toSafeIdentifier(res.name, 'resource');
  const pk = res.primaryKey || 'id';
  const idField = res.fields.find((f) => f.key === pk) ?? res.fields.find((f) => f.key === 'id');
  const idTypeExpr = idField ? typeboxExprForField(idField, true) : 'Type.String()';
  const writableFields = res.fields.filter((f) => f.key !== pk && f.key !== 'id');
  const recordProps = [
    `  id: ${idTypeExpr},`,
    ...writableFields.map((field) => {
      const expr = typeboxExprForField(field, true);
      return `  ${formatPropertyKey(field.key)}: ${field.required ? expr : `Type.Optional(${expr})`},`;
    }),
  ];
  const createProps = writableFields.map((field) => {
    const expr = typeboxExprForField(field, true);
    return `  ${formatPropertyKey(field.key)}: ${field.required ? expr : `Type.Optional(${expr})`},`;
  });
  const updateProps = writableFields.map((field) => (
    `  ${formatPropertyKey(field.key)}: Type.Optional(${typeboxExprForField(field, true)}),`
  ));

  return `export const ${camel}Resource = defineResource('${escapeSingleQuoted(res.name)}', {
  record: Type.Object({\n${recordProps.join('\n')}\n  }, { additionalProperties: false }),
  create: Type.Object({\n${createProps.join('\n')}\n  }, { additionalProperties: false }),
  update: Type.Object({\n${updateProps.join('\n')}\n  }, { additionalProperties: false }),
  delete: Type.Object({ id: ${idTypeExpr} }, { additionalProperties: false }),
});`;
}

function renderResourceHooks(res: ResourceDefinition): string {
  const pascal = toPascalCase(res.name);
  const camel = toSafeIdentifier(res.name, 'resource');
  const idType = idTsTypeForResource(res);
  return `export function use${pascal}List(params?: {
  pagination?: { current?: number; pageSize?: number; mode?: Pagination['mode']; cursor?: string | null };
  sorters?: ContractSort<${pascal}Dto>[];
  filters?: ContractFilter<${pascal}Dto>[];
  meta?: Record<string, unknown>;
}) {
  return useList({ resource: ${camel}Resource, ...params });
}

export function use${pascal}One(id: ${idType}, options?: { meta?: Record<string, unknown> }) {
  return useOne({ resource: ${camel}Resource, id, ...options });
}

export function use${pascal}Create(options?: { enabled?: boolean }) {
  return useCreate({ resource: ${camel}Resource, ...options });
}

export function use${pascal}Update(id: ${idType}, options?: { enabled?: boolean }) {
  return useUpdate({ resource: ${camel}Resource, id, ...options });
}

export function use${pascal}Delete(
  id: ${idType},
  options?: { enabled?: boolean; undoable?: boolean; undoableTimeout?: number },
) {
  return useDelete({ resource: ${camel}Resource, id, ...options });
}`;
}

function resolveResourcePaths(res: ResourceDefinition, meta: ResourceOpenApiMeta): ResolvedResourcePaths {
  const pascal = toPascalCase(res.name);
  const ops = meta.operations ?? [];
  const listOp = ops.find((op) => op.method === 'GET' && !op.path.includes('{'));
  const itemOp = ops.find((op) => op.path.includes('{') && ['GET', 'PUT', 'PATCH', 'DELETE'].includes(op.method) && op.path.split('/').filter(Boolean).pop()?.startsWith('{'));
  const fallbackItemOp = ops.find((op) => op.path.includes('{'));
  const patchOp = ops.find((op) => op.method === 'PATCH' && op.path.split('/').filter(Boolean).pop()?.startsWith('{'));
  const putOp = ops.find((op) => op.method === 'PUT' && op.path.split('/').filter(Boolean).pop()?.startsWith('{'));
  const collectionPath = listOp?.path ?? `/${res.name}`;
  const rawItemPath = itemOp?.path ?? fallbackItemOp?.path ?? `${collectionPath}/{${res.primaryKey || 'id'}}`;
  const itemPathTemplate = rawItemPath.replace(/\{[^}]+\}/g, '${encodeURIComponent(String(id))}');
  const updateMethod: 'put' | 'patch' = patchOp ? 'patch' : putOp ? 'put' : 'patch';
  const listReturnType = meta.pagination ? `${pascal}ListResponse` : `${pascal}Dto[]`;
  const listKey = meta.pagination?.listKey ?? 'data';
  const totalKey = meta.pagination?.totalKey ?? 'total';
  const hasUpload = Boolean(meta.hasMultipartUpload || res.fields.some((f) => f.type === 'file'));
  return {
    collectionPath,
    rawItemPath,
    itemPathTemplate,
    updateMethod,
    listReturnType,
    listKey,
    totalKey,
    hasUpload,
  };
}

function collectCustomOperations(
  resources: ResourceDefinition[],
  resolvedPaths: Map<string, ResolvedResourcePaths>,
  extraOperations: OpenApiOperationInfo[],
  resolvedSpec: Record<string, unknown> | undefined,
  schemaCtx: SchemaEmitContext,
): CustomOperationEntry[] {
  const crudSignatures = new Set<string>();
  for (const res of resources) {
    const resolved = resolvedPaths.get(res.name);
    if (!resolved) continue;
    crudSignatures.add(`GET:${resolved.collectionPath}`);
    crudSignatures.add(`POST:${resolved.collectionPath}`);
    crudSignatures.add(`GET:${resolved.rawItemPath}`);
    crudSignatures.add(`PUT:${resolved.rawItemPath}`);
    crudSignatures.add(`PATCH:${resolved.rawItemPath}`);
    crudSignatures.add(`DELETE:${resolved.rawItemPath}`);
  }

  const allOps: OpenApiOperationInfo[] = [...extraOperations];
  for (const res of resources) {
    const meta = readOpenApiMeta(res);
    for (const op of meta.operations ?? []) {
      allOps.push(op);
    }
  }

  const deduped = new Map<string, OpenApiOperationInfo>();
  for (const op of allOps) {
    const sig = `${op.method}:${op.path}`;
    if (crudSignatures.has(sig) || deduped.has(sig)) continue;
    deduped.set(sig, op);
  }

  const usedNames = new Set<string>();
  const entries: CustomOperationEntry[] = [];
  for (const op of deduped.values()) {
    const rawName = op.operationId
      ? toSafeIdentifier(op.operationId, 'callEndpoint')
      : toSafeIdentifier(`${op.method.toLowerCase()}_${op.path.replace(/\{([^}]+)\}/g, 'by_$1')}`, 'callEndpoint');
    let methodName = rawName;
    let suffix = 2;
    while (usedNames.has(methodName)) {
      methodName = `${rawName}${suffix}`;
      suffix++;
    }
    usedNames.add(methodName);
    const pascalOp = toPascalCase(methodName);
    const interfaceName = `${pascalOp}Params`;

    const io = findOperationIoSchemas(resolvedSpec, op.method, op.path);
    const requestTsType = io.requestSchema
      ? emitOpenApiSchemaType(io.requestSchema, `${pascalOp}Request`, schemaCtx).tsType
      : undefined;
    const responseTsType = io.responseSchema
      ? emitOpenApiSchemaType(io.responseSchema, `${pascalOp}Response`, schemaCtx).tsType
      : 'unknown';

    entries.push({
      methodName,
      interfaceName,
      operation: op,
      ...(requestTsType ? { requestTsType } : {}),
      responseTsType,
    });
  }
  return entries;
}

function renderCustomOperationInterfacesAndHelpers(entries: CustomOperationEntry[]): {
  interfaces: string;
  methods: string;
  hooks: string;
} {
  if (entries.length === 0) {
    return { interfaces: '', methods: '', hooks: '' };
  }

  const interfaceBlocks: string[] = [];
  const methodBlocks: string[] = [];
  const hookBlocks: string[] = [];

  for (const entry of entries) {
    const { methodName, interfaceName, operation, requestTsType, responseTsType } = entry;
    const pascalOp = toPascalCase(methodName);
    const pathParams = operation.parameters.filter((p) => p.in === 'path');
    const queryParams = operation.parameters.filter((p) => p.in === 'query');
    const headerParams = operation.parameters.filter((p) => p.in === 'header');
    const hasBody = ['POST', 'PUT', 'PATCH'].includes(operation.method);

    const fields: string[] = [];
    if (pathParams.length > 0) {
      const props = pathParams.map((p) => `${formatPropertyKey(p.name)}: ${p.tsType === 'number' ? 'number | string' : p.tsType}`).join('; ');
      fields.push(`  path: { ${props} };`);
    }
    if (queryParams.length > 0) {
      const props = queryParams.map((p) => `${formatPropertyKey(p.name)}${p.required ? '' : '?'}: ${p.tsType}`).join('; ');
      fields.push(`  query?: { ${props}; [key: string]: unknown };`);
    } else {
      fields.push('  query?: Record<string, unknown>;');
    }
    if (headerParams.length > 0) {
      const props = headerParams.map((p) => `${formatPropertyKey(p.name)}${p.required ? '' : '?'}: string`).join('; ');
      fields.push(`  headers?: { ${props}; [key: string]: string | undefined };`);
    }
    if (hasBody) {
      fields.push(`  body?: ${requestTsType ?? 'Record<string, unknown>'} | FormData;`);
    }

    interfaceBlocks.push(`export interface ${interfaceName} {\n${fields.join('\n')}\n}`);

    const requiresParam = pathParams.length > 0;
    const paramSig = requiresParam ? `params: ${interfaceName}` : `params: ${interfaceName} = {}`;
    const urlTemplate = operation.path.replace(/\{([^}]+)\}/g, (_m, pName: string) => {
      const access = IDENTIFIER_RE.test(pName) ? `params.path.${pName}` : `params.path['${escapeSingleQuoted(pName)}']`;
      return `\${encodeURIComponent(String(${access}))}`;
    });
    const lowerMethod = operation.method.toLowerCase();
    const headerArg = headerParams.length > 0
      ? ', headers: params.headers ? Object.fromEntries(Object.entries(params.headers).filter((entry): entry is [string, string] => typeof entry[1] === \'string\')) : undefined'
      : '';
    const callExpr = hasBody
      ? `client.${lowerMethod === 'post' || lowerMethod === 'put' || lowerMethod === 'patch' ? lowerMethod : 'post'}<TResponse>(\`${urlTemplate}\`, params.body, { params: params.query${headerArg} })`
      : `client.${lowerMethod === 'delete' ? 'delete' : 'get'}<TResponse>(\`${urlTemplate}\`, { params: params.query${headerArg} })`;

    methodBlocks.push(`    ${methodName}: <TResponse = ${responseTsType}>(${paramSig}) =>\n      ${callExpr},`);

    const commandMethod = lowerMethod === 'post' || lowerMethod === 'put' || lowerMethod === 'patch' || lowerMethod === 'delete'
      ? lowerMethod
      : 'get';
    const commandName = `${methodName}Command`;
    const commandHook = commandMethod === 'get'
      ? `export function use${pascalOp}(params?: Record<string, unknown>) {\n  return useCustom({ command: ${commandName}, ...(params ? { input: params } : {}) });\n}`
      : `export function use${pascalOp}() {\n  return useCustomMutation({ command: ${commandName} });\n}`;

    hookBlocks.push(`export const ${commandName} = defineCommand('${escapeSingleQuoted(methodName)}', {
  url: '${escapeSingleQuoted(operation.path)}',
  method: '${commandMethod}',
  input: Type.Object({}, { additionalProperties: false }),
  output: Type.Unknown(),
});

${commandHook}`);
  }

  return {
    interfaces: `${interfaceBlocks.join('\n\n')}\n\n`,
    methods: `\n    operations: {\n${methodBlocks.join('\n')}\n    },`,
    hooks: `\n\n${hookBlocks.join('\n\n')}`,
  };
}

function renderDataProviderMapper(
  resources: ResourceDefinition[],
  resolvedPaths: Map<string, ResolvedResourcePaths>,
  hasSecuritySchemes: boolean,
): string {
  const cases = resources.map((res) => {
    const resolved = resolvedPaths.get(res.name);
    const listKey = resolved?.listKey ?? 'data';
    const totalKey = resolved?.totalKey ?? 'total';
    const clientAccess = IDENTIFIER_RE.test(res.name)
      ? `api.${res.name}`
      : `api['${escapeSingleQuoted(res.name)}']`;
    return `      case '${escapeSingleQuoted(res.name)}': {
        const res = await ${clientAccess}.list(queryParams);
        if (Array.isArray(res)) return { data: res, total: res.length };
        const envelope = res as unknown as Record<string, unknown>;
        const rows = Array.isArray(envelope['${escapeSingleQuoted(listKey)}'])
          ? (envelope['${escapeSingleQuoted(listKey)}'] as Record<string, unknown>[])
          : [];
        const total = typeof envelope['${escapeSingleQuoted(totalKey)}'] === 'number'
          ? (envelope['${escapeSingleQuoted(totalKey)}'] as number)
          : rows.length;
        return { data: rows, total };
      }`;
  }).join('\n');

  const routeMap = resources.map((res) => {
    const resolved = resolvedPaths.get(res.name);
    const collectionPath = resolved?.collectionPath ?? `/${res.name}`;
    const itemTemplate = resolved?.itemPathTemplate ?? `${collectionPath}/\${encodeURIComponent(String(id))}`;
    const updateMethod = resolved?.updateMethod ?? 'patch';
    return `  '${escapeSingleQuoted(res.name)}': { collection: '${escapeSingleQuoted(collectionPath)}', item: (id: string | number) => \`${itemTemplate}\`, updateMethod: '${updateMethod}' as const },`;
  }).join('\n');

  const dpSig = hasSecuritySchemes
    ? 'export function createOpenApiDataProvider(baseUrl = \'/api\', auth?: ApiClientAuthConfig): DataProvider {\n  const api = createApiClient(baseUrl, auth);'
    : 'export function createOpenApiDataProvider(baseUrl = \'/api\'): DataProvider {\n  const api = createApiClient(baseUrl);';

  return `const RESOURCE_ROUTES = {\n${routeMap}\n} as const;

${dpSig}
  const resolveRoute = (resource: string) => {
    const found = RESOURCE_ROUTES[resource as keyof typeof RESOURCE_ROUTES];
    if (found) return found;
    return {
      collection: \`/\${resource}\`,
      item: (id: string | number) => \`/\${resource}/\${encodeURIComponent(String(id))}\`,
      updateMethod: 'patch' as const,
    };
  };

  return {
    getApiUrl: () => baseUrl,
    async getList({ resource, pagination, sorters, filters, meta }) {
      const current = pagination?.current ?? 1;
      const pageSize = pagination?.pageSize ?? 20;
      const queryParams: Record<string, unknown> = {
        current,
        pageSize,
        page: current,
        ...(sorters && sorters.length > 0 ? { sort: sorters.map((s) => \`\${s.field}:\${s.order}\`).join(',') } : {}),
        ...(filters && filters.length > 0 ? { filters: JSON.stringify(filters) } : {}),
        ...(meta ?? {}),
      };
      switch (resource) {
${cases}
      default: {
        const route = resolveRoute(resource);
        const res = await api.client.get<unknown>(route.collection, { params: queryParams });
        if (Array.isArray(res)) return { data: res as Record<string, unknown>[], total: res.length };
        const envelope = (res && typeof res === 'object' ? res : {}) as Record<string, unknown>;
        const rows = Array.isArray(envelope['data']) ? (envelope['data'] as Record<string, unknown>[]) : [];
        const total = typeof envelope['total'] === 'number' ? envelope['total'] : rows.length;
        return { data: rows, total };
      }
      }
    },
    async getOne({ resource, id }) {
      const data = await api.client.get<Record<string, unknown>>(resolveRoute(resource).item(id));
      return { data };
    },
    async create({ resource, variables }) {
      const data = await api.client.post<Record<string, unknown>>(resolveRoute(resource).collection, variables);
      return { data };
    },
    async update({ resource, id, variables }) {
      const route = resolveRoute(resource);
      const data = await api.client[route.updateMethod]<Record<string, unknown>>(route.item(id), variables);
      return { data };
    },
    async deleteOne({ resource, id }) {
      const data = await api.client.delete<Record<string, unknown>>(resolveRoute(resource).item(id));
      return { data: data ?? { id } };
    },
    async custom({ url, method, payload, query, headers }) {
      const data = await api.client(url, {
        method: method.toUpperCase(),
        ...(payload !== undefined ? { data: payload } : {}),
        ...(query !== undefined ? { params: query } : {}),
        ...(headers !== undefined ? { headers } : {}),
      });
      return { data };
    },
  };
}`;
}

/**
 * Generate typed DTO interfaces, named enums, discriminated unions, validation schemas (TypeBox or Zod),
 * `@svadmin/core` `defineResource` contracts and CRUD hooks, security scheme client config,
 * custom endpoint helpers/hooks, and a `DataProvider` mapper from inferred OpenAPI resources.
 */
export function generateOpenApiClient(
  resources: ResourceDefinition[],
  options: OpenApiCodegenOptions = {},
): string {
  const validator: OpenApiValidatorKind = options.validator ?? 'typebox';
  const resolvedSpec = options.spec
    ? resolveOpenApiDocumentRefs(options.spec, {
        ...(options.specBaseDir ? { baseDir: options.specBaseDir } : {}),
        ...(options.externalDocs ? { externalDocs: options.externalDocs } : {}),
      })
    : undefined;

  const specSchemas = getSpecSchemasMap(resolvedSpec);
  const schemaCtx: SchemaEmitContext = {
    validator,
    specSchemas,
    declarations: [],
    schemaDeclarations: [],
    emittedTypes: new Map<string, string>(),
    activeNames: new Set<string>(),
  };

  // Pre-emit standalone component schemas (enums, discriminated unions, nested objects)
  const resourceSchemaNames = new Set(resources.map((r) => toPascalCase(r.name)));
  for (const [schemaName, schemaObj] of Object.entries(specSchemas)) {
    const pascalName = toPascalCase(schemaName);
    if (resourceSchemaNames.has(pascalName) || resourceSchemaNames.has(`${pascalName}s`)) continue;
    const isEnumOrUnion = Boolean(schemaObj.enum || schemaObj.oneOf || schemaObj.anyOf);
    if (isEnumOrUnion) {
      emitOpenApiSchemaType(schemaObj, schemaName, schemaCtx, { emitNamedRoot: true });
    }
  }

  const resolvedPaths = new Map<string, ResolvedResourcePaths>();
  for (const res of resources) {
    resolvedPaths.set(res.name, resolveResourcePaths(res, readOpenApiMeta(res)));
  }

  const dtoResults = resources.map((res) => ({ res, ...renderDtoInterfaces(res, schemaCtx) }));
  const dtos = dtoResults.map((d) => d.dtoBlock).join('\n\n');
  const schemas = dtoResults
    .map((d) => renderValidatorSchemas(d.res, validator, d.fieldExprs))
    .join('\n\n');
  const contracts = resources.map(renderResourceContract).join('\n\n');
  const hooks = resources.map(renderResourceHooks).join('\n\n');

  const customOps = collectCustomOperations(
    resources,
    resolvedPaths,
    options.customOperations ?? [],
    resolvedSpec,
    schemaCtx,
  );
  const renderedCustom = renderCustomOperationInterfacesAndHelpers(customOps);

  const securitySchemes = options.securitySchemes ?? extractSecuritySchemesFromSpec(resolvedSpec);
  const securitySection = renderSecuritySchemesSection(securitySchemes);

  const methods = resources.map((res) => {
    const pascal = toPascalCase(res.name);
    const idType = idTsTypeForResource(res);
    const resolved = resolvedPaths.get(res.name) ?? resolveResourcePaths(res, readOpenApiMeta(res));
    const uploadMethod = resolved.hasUpload
      ? `\n    upload: (payload: File | Blob | FormData | Record<string, unknown>) =>\n      client.upload<${pascal}Dto>('${escapeSingleQuoted(resolved.collectionPath)}', payload),`
      : '';
    return `  ${formatPropertyKey(res.name)}: {
    list: (params?: ${pascal}ListParams) =>
      client.get<${resolved.listReturnType}>('${escapeSingleQuoted(resolved.collectionPath)}', { params }),
    getOne: (id: ${idType}) =>
      client.get<${pascal}Dto>(\`${resolved.itemPathTemplate}\`),
    create: (data: Create${pascal}Input) =>
      client.post<${pascal}Dto>('${escapeSingleQuoted(resolved.collectionPath)}', data),
    update: (id: ${idType}, data: Update${pascal}Input) =>
      client.${resolved.updateMethod}<${pascal}Dto>(\`${resolved.itemPathTemplate}\`, data),
    remove: (id: ${idType}) =>
      client.delete<void>(\`${resolved.itemPathTemplate}\`),${uploadMethod}
    /** Typings helper for ${pascal} record keys */
    resourceName: '${escapeSingleQuoted(res.name)}' as const,
  }`;
  });

  const validatorImports = validator === 'zod'
    ? "import { z } from 'zod';\nimport { Type } from 'typebox';"
    : "import { Type, type Static } from 'typebox';";

  const hasCustomHooks = customOps.length > 0;
  const coreImports = [
    'createRequestClient',
    ...(hasCustomHooks ? ['defineCommand'] : []),
    'defineResource',
    'useCreate',
    ...(hasCustomHooks ? ['useCustom', 'useCustomMutation'] : []),
    'useDelete',
    'useList',
    'useOne',
    'useUpdate',
    'type ContractFilter',
    'type ContractSort',
    'type DataProvider',
    'type Pagination',
  ].join(',\n  ');

  const extraDeclarations = schemaCtx.declarations.length > 0
    ? `${schemaCtx.declarations.join('\n\n')}\n\n`
    : '';
  const extraSchemaDeclarations = schemaCtx.schemaDeclarations.length > 0
    ? `${schemaCtx.schemaDeclarations.join('\n\n')}\n\n`
    : '';
  const clientSig = securitySchemes.length > 0
    ? 'export function createApiClient(baseUrl = \'/api\', auth?: ApiClientAuthConfig) {'
    : 'export function createApiClient(baseUrl = \'/api\') {';
  const clientInit = securitySchemes.length > 0
    ? securitySection.interceptorSetup
    : '  const client = createRequestClient({ baseURL: baseUrl });';

  const dataProviderBlock = renderDataProviderMapper(resources, resolvedPaths, securitySchemes.length > 0);

  return `// Auto-generated by @svadmin/create OpenAPI codegen
${GENERATED_MARKER_START}
${validatorImports}
import {
  ${coreImports},
} from '@svadmin/core';

${securitySection.declarations}${extraDeclarations}${dtos}

${extraSchemaDeclarations}${schemas}

${contracts}

${renderedCustom.interfaces}${clientSig}
${clientInit}
  return {
    client,
${methods.join(',\n')}${renderedCustom.methods}
  };
}

${dataProviderBlock}

${hooks}${renderedCustom.hooks}
${GENERATED_MARKER_END}
`;
}

/** Serialize inferred resources into a `svadmin.schema.json` manifest consumed by `svadmin mock`. */
export function buildSchemaSeedJson(resources: ResourceDefinition[]): string {
  const payload = {
    resources: resources.map((res): MockSeedResource => ({
      name: res.name,
      fields: res.fields.map((f) => ({ key: f.key, type: f.type })),
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}
