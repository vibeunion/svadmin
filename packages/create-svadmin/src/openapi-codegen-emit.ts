import {
  inspectSchemaType,
  readEnumNames,
  type OpenApiJsonSchema,
  type OpenApiSecuritySchemeConfig,
} from './openapi-schema-resolver';

export type OpenApiValidatorKind = 'typebox' | 'zod';

const IDENTIFIER_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function escapeSingleQuoted(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/** Format an object/interface property key, quoting non-identifier OpenAPI field names safely. */
export function formatPropertyKey(key: string): string {
  return IDENTIFIER_RE.test(key) ? key : `'${escapeSingleQuoted(key)}'`;
}

export function toSafeIdentifier(raw: string, fallback = 'item'): string {
  const parts = raw.split(/[^A-Za-z0-9_$]+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  const first = parts[0] ?? fallback;
  const camel = first.charAt(0).toLowerCase() + first.slice(1)
    + parts.slice(1).map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
  return /^[A-Za-z_$]/.test(camel) ? camel : `op${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}

export function toPascalCase(name: string): string {
  const parts = name
    .split(/[^A-Za-z0-9_$]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
  const joined = parts.join('') || 'Resource';
  return /^[A-Za-z_$]/.test(joined) ? joined : `Resource${joined}`;
}

function toEnumMemberName(rawName: string, index: number): string {
  const cleaned = rawName
    .split(/[^A-Za-z0-9_$]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  if (!cleaned) return `Value${index}`;
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : `Value${cleaned}`;
}

export interface SchemaEmitContext {
  validator: OpenApiValidatorKind;
  specSchemas: Record<string, OpenApiJsonSchema>;
  declarations: string[];
  schemaDeclarations: string[];
  emittedTypes: Map<string, string>;
  activeNames: Set<string>;
}

export interface EmittedSchemaTypes {
  tsType: string;
  typeboxExpr: string;
  zodExpr: string;
  isNullable: boolean;
}

function wrapNullable(result: EmittedSchemaTypes): EmittedSchemaTypes {
  const tsType = result.tsType.includes(' | null') || result.tsType === 'null'
    ? result.tsType
    : result.tsType.includes(' | ')
      ? `(${result.tsType}) | null`
      : `${result.tsType} | null`;
  const typeboxExpr = result.typeboxExpr.includes('Type.Null()')
    ? result.typeboxExpr
    : `Type.Union([${result.typeboxExpr}, Type.Null()])`;
  const zodExpr = result.zodExpr.endsWith('.nullable()')
    ? result.zodExpr
    : `${result.zodExpr}.nullable()`;
  return { tsType, typeboxExpr, zodExpr, isNullable: true };
}

function literalExprs(val: string | number | boolean): { ts: string; tb: string; zod: string } {
  if (typeof val === 'number' || typeof val === 'boolean') {
    const lit = String(val);
    return { ts: lit, tb: `Type.Literal(${lit})`, zod: `z.literal(${lit})` };
  }
  const escaped = `'${escapeSingleQuoted(String(val))}'`;
  return { ts: escaped, tb: `Type.Literal(${escaped})`, zod: `z.literal(${escaped})` };
}

function resolveRefName(schema: OpenApiJsonSchema): string | undefined {
  const ref = typeof schema['$ref'] === 'string'
    ? schema['$ref']
    : typeof schema['x-svadmin-ref'] === 'string'
      ? schema['x-svadmin-ref']
      : undefined;
  if (!ref) return undefined;
  const tail = ref.split('/').filter(Boolean).pop();
  return tail ? toPascalCase(tail) : undefined;
}

function emitEnumDeclaration(
  enumName: string,
  values: Array<string | number>,
  enumNames: string[] | undefined,
  ctx: SchemaEmitContext,
): EmittedSchemaTypes {
  if (!ctx.emittedTypes.has(enumName)) {
    ctx.emittedTypes.set(enumName, enumName);
    if (enumNames && enumNames.length === values.length) {
      const usedMembers = new Set<string>();
      const members = values.map((val, idx) => {
        let member = toEnumMemberName(enumNames[idx] ?? `Item${idx}`, idx);
        while (usedMembers.has(member)) {
          member = `${member}_${idx}`;
        }
        usedMembers.add(member);
        const lit = typeof val === 'number' ? String(val) : `'${escapeSingleQuoted(String(val))}'`;
        return `  ${member} = ${lit},`;
      });
      ctx.declarations.push(`export enum ${enumName} {\n${members.join('\n')}\n}`);
    } else {
      const unionMembers = values.map((v) => literalExprs(v).ts).join(' | ');
      const constItems = values.map((v) => literalExprs(v).ts).join(', ');
      ctx.declarations.push(
        `export type ${enumName} = ${unionMembers};\nexport const ${enumName}Values = [${constItems}] as const;`,
      );
    }

    const tbLiterals = values.map((v) => literalExprs(v).tb).join(', ');
    const tbExpr = values.length === 1 ? tbLiterals : `Type.Union([${tbLiterals}])`;
    const allStrings = values.every((v) => typeof v === 'string');
    const zodExpr = allStrings
      ? `z.enum([${values.map((v) => literalExprs(v).ts).join(', ')}])`
      : values.length === 1
        ? literalExprs(values[0] as string | number).zod
        : `z.union([${values.map((v) => literalExprs(v).zod).join(', ')}])`;

    if (ctx.validator === 'zod') {
      ctx.schemaDeclarations.push(`export const ${enumName}Schema = ${zodExpr};`);
    } else {
      ctx.schemaDeclarations.push(`export const ${enumName}Schema = ${tbExpr};`);
    }
  }

  return {
    tsType: enumName,
    typeboxExpr: `${enumName}Schema`,
    zodExpr: `${enumName}Schema`,
    isNullable: false,
  };
}

function emitPrimitiveSchema(typeName: string, schema: OpenApiJsonSchema): EmittedSchemaTypes {
  if (typeName === 'integer' || typeName === 'number') {
    return { tsType: 'number', typeboxExpr: 'Type.Number()', zodExpr: 'z.number()', isNullable: false };
  }
  if (typeName === 'boolean') {
    return { tsType: 'boolean', typeboxExpr: 'Type.Boolean()', zodExpr: 'z.boolean()', isNullable: false };
  }
  if (typeName === 'string') {
    if (schema.format === 'binary') {
      return {
        tsType: 'File | Blob | string',
        typeboxExpr: 'Type.String()',
        zodExpr: 'z.union([z.instanceof(Blob), z.string()])',
        isNullable: false,
      };
    }
    const tb = schema.format === 'email'
      ? "Type.String({ format: 'email' })"
      : schema.format === 'uri'
        ? "Type.String({ format: 'uri' })"
        : schema.format === 'date-time'
          ? "Type.String({ format: 'date-time' })"
          : 'Type.String()';
    const zd = schema.format === 'email'
      ? 'z.string().email()'
      : schema.format === 'uri'
        ? 'z.string().url()'
        : 'z.string()';
    return { tsType: 'string', typeboxExpr: tb, zodExpr: zd, isNullable: false };
  }
  return {
    tsType: 'unknown',
    typeboxExpr: 'Type.Unknown()',
    zodExpr: 'z.unknown()',
    isNullable: false,
  };
}

function mergeAllOfSchema(schema: OpenApiJsonSchema): OpenApiJsonSchema {
  if (!Array.isArray(schema.allOf) || schema.allOf.length === 0) return schema;
  const props: Record<string, OpenApiJsonSchema> = { ...(schema.properties ?? {}) };
  const required = new Set<string>(schema.required ?? []);
  for (const part of schema.allOf) {
    if (part.properties) Object.assign(props, part.properties);
    for (const req of part.required ?? []) required.add(req);
  }
  const mergedType = schema.type ?? (Object.keys(props).length > 0 ? 'object' : undefined);
  return {
    ...schema,
    ...(mergedType !== undefined ? { type: mergedType } : {}),
    properties: props,
    required: [...required],
  };
}

/**
 * Convert an OpenAPI 3.0/3.1 JSON Schema node into strongly typed TypeScript types
 * and matching TypeBox / Zod validator expressions, emitting named interfaces, enums,
 * and discriminated unions into `ctx`.
 */
export function emitOpenApiSchemaType(
  rawSchema: OpenApiJsonSchema,
  suggestedName: string,
  ctx: SchemaEmitContext,
  options: { emitNamedRoot?: boolean } = {},
): EmittedSchemaTypes {
  const refPascal = resolveRefName(rawSchema);
  const typeName = refPascal ?? toPascalCase(suggestedName);

  if (rawSchema['x-svadmin-circular']) {
    return {
      tsType: typeName,
      typeboxExpr: 'Type.Unknown()',
      zodExpr: `z.lazy((): z.ZodTypeAny => ${typeName}Schema)`,
      isNullable: inspectSchemaType(rawSchema).isNullable,
    };
  }

  const schema = mergeAllOfSchema(rawSchema);
  const { nonNullTypes, isNullable } = inspectSchemaType(schema);

  if (schema.const !== undefined) {
    const lit = literalExprs(schema.const);
    const base: EmittedSchemaTypes = { tsType: lit.ts, typeboxExpr: lit.tb, zodExpr: lit.zod, isNullable: false };
    return isNullable ? wrapNullable(base) : base;
  }

  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    const enumNames = readEnumNames(schema);
    if (refPascal || enumNames || options.emitNamedRoot) {
      const emitted = emitEnumDeclaration(typeName, schema.enum, enumNames, ctx);
      return isNullable ? wrapNullable(emitted) : emitted;
    }
    const tsType = schema.enum.map((v) => literalExprs(v).ts).join(' | ');
    const tbLits = schema.enum.map((v) => literalExprs(v).tb).join(', ');
    const tb = schema.enum.length === 1 ? tbLits : `Type.Union([${tbLits}])`;
    const allStrings = schema.enum.every((v) => typeof v === 'string');
    const zd = allStrings
      ? `z.enum([${schema.enum.map((v) => literalExprs(v).ts).join(', ')}])`
      : schema.enum.length === 1
        ? literalExprs(schema.enum[0] as string | number).zod
        : `z.union([${schema.enum.map((v) => literalExprs(v).zod).join(', ')}])`;
    const base: EmittedSchemaTypes = { tsType, typeboxExpr: tb, zodExpr: zd, isNullable: false };
    return isNullable ? wrapNullable(base) : base;
  }

  const unionBranches = schema.oneOf ?? schema.anyOf;
  if (Array.isArray(unionBranches) && unionBranches.length > 0) {
    const nonNullBranches = unionBranches.filter(
      (b) => !(b.type === 'null' || (Array.isArray(b.type) && b.type.includes('null') && inspectSchemaType(b).nonNullTypes.length === 0)),
    );
    const discProp = schema.discriminator?.propertyName;
    const discMapping = schema.discriminator?.mapping;

    const emittedBranches = nonNullBranches.map((branch, idx) => {
      const branchRef = resolveRefName(branch);
      const branchName = branchRef ?? `${typeName}Variant${idx + 1}`;
      let effectiveBranch = branch;
      if (discProp && branch.properties) {
        const mappedDiscVal = discMapping
          ? Object.entries(discMapping).find(([, targetRef]) => resolveRefName({ $ref: targetRef }) === branchRef)?.[0]
          : undefined;
        const propDef = branch.properties[discProp];
        if (mappedDiscVal && propDef && propDef.const === undefined && !propDef.enum) {
          effectiveBranch = {
            ...branch,
            properties: {
              ...branch.properties,
              [discProp]: { ...propDef, const: mappedDiscVal },
            },
            required: [...new Set([...(branch.required ?? []), discProp])],
          };
        }
      }
      return emitOpenApiSchemaType(effectiveBranch, branchName, ctx, { emitNamedRoot: true });
    });

    const tsUnion = emittedBranches.map((b) => b.tsType).join(' | ') || 'unknown';
    const tbUnion = emittedBranches.length === 1
      ? (emittedBranches[0]?.typeboxExpr ?? 'Type.Unknown()')
      : `Type.Union([${emittedBranches.map((b) => b.typeboxExpr).join(', ')}])`;

    const canUseZodDiscriminated = Boolean(discProp)
      && emittedBranches.length >= 2
      && nonNullBranches.every((b) => {
        const p = b.properties?.[discProp ?? ''];
        const hasMapping = discMapping
          ? Object.values(discMapping).some((ref) => resolveRefName({ $ref: ref }) === resolveRefName(b))
          : false;
        return Boolean(b.properties && (p?.const !== undefined || (p?.enum && p.enum.length === 1) || hasMapping));
      });

    const zdUnion = emittedBranches.length === 1
      ? (emittedBranches[0]?.zodExpr ?? 'z.unknown()')
      : canUseZodDiscriminated && discProp
        ? `z.discriminatedUnion('${escapeSingleQuoted(discProp)}', [${emittedBranches.map((b) => b.zodExpr).join(', ')}])`
        : `z.union([${emittedBranches.map((b) => b.zodExpr).join(', ')}])`;

    if (refPascal || options.emitNamedRoot) {
      if (!ctx.emittedTypes.has(typeName)) {
        ctx.emittedTypes.set(typeName, typeName);
        ctx.declarations.push(`export type ${typeName} = ${tsUnion};`);
        ctx.schemaDeclarations.push(
          ctx.validator === 'zod'
            ? `export const ${typeName}Schema = ${zdUnion};`
            : `export const ${typeName}Schema = ${tbUnion};`,
        );
      }
      const named: EmittedSchemaTypes = {
        tsType: typeName,
        typeboxExpr: `${typeName}Schema`,
        zodExpr: `${typeName}Schema`,
        isNullable: false,
      };
      return isNullable ? wrapNullable(named) : named;
    }

    const inlineUnion: EmittedSchemaTypes = { tsType: tsUnion, typeboxExpr: tbUnion, zodExpr: zdUnion, isNullable: false };
    return isNullable ? wrapNullable(inlineUnion) : inlineUnion;
  }

  if (nonNullTypes.includes('array') || schema.items) {
    const itemSchema = schema.items ?? {};
    const itemType = emitOpenApiSchemaType(itemSchema, `${typeName}Item`, ctx);
    const wrappedTs = itemType.tsType.includes(' | ')
      ? `Array<${itemType.tsType}>`
      : `${itemType.tsType}[]`;
    const base: EmittedSchemaTypes = {
      tsType: wrappedTs,
      typeboxExpr: `Type.Array(${itemType.typeboxExpr})`,
      zodExpr: `z.array(${itemType.zodExpr})`,
      isNullable: false,
    };
    return isNullable ? wrapNullable(base) : base;
  }

  if (nonNullTypes.includes('object') || schema.properties || schema.additionalProperties) {
    if (schema.properties && Object.keys(schema.properties).length > 0) {
      if (ctx.activeNames.has(typeName)) {
        const recursiveRef: EmittedSchemaTypes = {
          tsType: typeName,
          typeboxExpr: 'Type.Unknown()',
          zodExpr: `z.lazy((): z.ZodTypeAny => ${typeName}Schema)`,
          isNullable: false,
        };
        return isNullable ? wrapNullable(recursiveRef) : recursiveRef;
      }

      if (!ctx.emittedTypes.has(typeName)) {
        ctx.emittedTypes.set(typeName, typeName);
        ctx.activeNames.add(typeName);
        const reqSet = new Set(schema.required ?? []);
        const tsProps: string[] = [];
        const tbProps: string[] = [];
        const zdProps: string[] = [];

        for (const [propKey, propSchema] of Object.entries(schema.properties)) {
          const propType = emitOpenApiSchemaType(propSchema, `${typeName}${toPascalCase(propKey)}`, ctx);
          const isReq = reqSet.has(propKey);
          const formattedKey = formatPropertyKey(propKey);
          tsProps.push(`  ${formattedKey}${isReq ? '' : '?'}: ${propType.tsType};`);
          tbProps.push(`  ${formattedKey}: ${isReq ? propType.typeboxExpr : `Type.Optional(${propType.typeboxExpr})`},`);
          zdProps.push(`  ${formattedKey}: ${isReq ? propType.zodExpr : `${propType.zodExpr}.optional()`},`);
        }
        ctx.activeNames.delete(typeName);

        ctx.declarations.push(`export interface ${typeName} {\n${tsProps.join('\n')}\n}`);
        if (ctx.validator === 'zod') {
          ctx.schemaDeclarations.push(`export const ${typeName}Schema = z.object({\n${zdProps.join('\n')}\n});`);
        } else {
          ctx.schemaDeclarations.push(`export const ${typeName}Schema = Type.Object({\n${tbProps.join('\n')}\n}, { additionalProperties: false });`);
        }
      }

      const namedObj: EmittedSchemaTypes = {
        tsType: typeName,
        typeboxExpr: `${typeName}Schema`,
        zodExpr: `${typeName}Schema`,
        isNullable: false,
      };
      return isNullable ? wrapNullable(namedObj) : namedObj;
    }

    if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
      const valType = emitOpenApiSchemaType(schema.additionalProperties, `${typeName}Value`, ctx);
      const base: EmittedSchemaTypes = {
        tsType: `Record<string, ${valType.tsType}>`,
        typeboxExpr: `Type.Record(Type.String(), ${valType.typeboxExpr})`,
        zodExpr: `z.record(z.string(), ${valType.zodExpr})`,
        isNullable: false,
      };
      return isNullable ? wrapNullable(base) : base;
    }

    const genericRecord: EmittedSchemaTypes = {
      tsType: 'Record<string, unknown>',
      typeboxExpr: 'Type.Record(Type.String(), Type.Unknown())',
      zodExpr: 'z.record(z.string(), z.unknown())',
      isNullable: false,
    };
    return isNullable ? wrapNullable(genericRecord) : genericRecord;
  }

  if (nonNullTypes.length > 1) {
    const parts = nonNullTypes.map((t) => emitPrimitiveSchema(t, schema));
    const multi: EmittedSchemaTypes = {
      tsType: parts.map((p) => p.tsType).join(' | '),
      typeboxExpr: `Type.Union([${parts.map((p) => p.typeboxExpr).join(', ')}])`,
      zodExpr: `z.union([${parts.map((p) => p.zodExpr).join(', ')}])`,
      isNullable: false,
    };
    return isNullable ? wrapNullable(multi) : multi;
  }

  const single = emitPrimitiveSchema(nonNullTypes[0] ?? 'string', schema);
  return isNullable ? wrapNullable(single) : single;
}

export function renderSecuritySchemesSection(
  schemes: readonly OpenApiSecuritySchemeConfig[],
): { declarations: string; interceptorSetup: string } {
  if (schemes.length === 0) {
    return { declarations: '', interceptorSetup: '' };
  }

  const serializedMeta = JSON.stringify(
    Object.fromEntries(schemes.map((s) => [s.key, s])),
    null,
    2,
  );

  const authFields: string[] = [
    '  headers?: Record<string, string>;',
  ];
  const hasBearer = schemes.some((s) => s.type === 'http' && s.scheme?.toLowerCase() === 'bearer');
  const hasBasic = schemes.some((s) => s.type === 'http' && s.scheme?.toLowerCase() === 'basic');
  const apiKeySchemes = schemes.filter((s) => s.type === 'apiKey');
  const hasOAuth2 = schemes.some((s) => s.type === 'oauth2' || s.type === 'openIdConnect');

  if (hasBearer) {
    authFields.push('  bearerToken?: string | (() => string | Promise<string>);');
  }
  if (hasBasic) {
    authFields.push('  basicAuth?: { username: string; password: string };');
  }
  if (apiKeySchemes.length > 0) {
    authFields.push('  apiKey?: string | (() => string | Promise<string>);');
    const keyEntries = apiKeySchemes
      .map((s) => `${formatPropertyKey(s.key)}?: string | (() => string | Promise<string>)`)
      .join('; ');
    authFields.push(`  apiKeys?: { ${keyEntries} };`);
  }
  if (hasOAuth2) {
    authFields.push('  oauth2?: { accessToken?: string | (() => string | Promise<string>); scopes?: string[] };');
  }

  const declarations = `export const API_SECURITY_SCHEMES = ${serializedMeta} as const;

export interface ApiClientAuthConfig {
${authFields.join('\n')}
}

async function resolveAuthToken(value: string | (() => string | Promise<string>) | undefined): Promise<string | undefined> {
  if (typeof value === 'function') return value();
  return value;
}

async function buildAuthRequestOverrides(auth?: ApiClientAuthConfig): Promise<{
  headers: Record<string, string>;
  query: Record<string, string>;
}> {
  const headers: Record<string, string> = { ...(auth?.headers ?? {}) };
  const query: Record<string, string> = {};
  if (!auth) return { headers, query };
  const authRecord = auth as Record<string, unknown>;

  const bearer = await resolveAuthToken(authRecord['bearerToken'] as string | (() => string | Promise<string>) | undefined);
  if (bearer) {
    headers['Authorization'] = \`Bearer \${bearer}\`;
  }

  const basic = authRecord['basicAuth'] as { username?: string; password?: string } | undefined;
  if (basic?.username !== undefined && basic?.password !== undefined) {
    const encoded = typeof btoa === 'function'
      ? btoa(\`\${basic.username}:\${basic.password}\`)
      : Buffer.from(\`\${basic.username}:\${basic.password}\`).toString('base64');
    headers['Authorization'] = \`Basic \${encoded}\`;
  }

  const oauth = authRecord['oauth2'] as { accessToken?: string | (() => string | Promise<string>) } | undefined;
  const oauthToken = await resolveAuthToken(oauth?.accessToken);
  if (oauthToken && !headers['Authorization']) {
    headers['Authorization'] = \`Bearer \${oauthToken}\`;
  }

  const apiKeys = authRecord['apiKeys'] as Record<string, string | (() => string | Promise<string>) | undefined> | undefined;
  const sharedApiKey = await resolveAuthToken(authRecord['apiKey'] as string | (() => string | Promise<string>) | undefined);
  for (const scheme of Object.values(API_SECURITY_SCHEMES)) {
    if (scheme.type !== 'apiKey' || !('name' in scheme) || typeof scheme.name !== 'string') continue;
    const schemeKeyVal = await resolveAuthToken(apiKeys?.[scheme.key]) ?? sharedApiKey;
    if (!schemeKeyVal) continue;
    if (scheme.in === 'query') {
      query[scheme.name] = schemeKeyVal;
    } else if (scheme.in === 'header') {
      headers[scheme.name] = schemeKeyVal;
    }
  }

  return { headers, query };
}\n\n`;

  const interceptorSetup = `  const client = createRequestClient({
    baseURL: baseUrl,
    ...(auth ? {
      requestInterceptors: [
        async (url, config) => {
          const authOverrides = await buildAuthRequestOverrides(auth);
          return {
            url,
            options: {
              ...config,
              headers: { ...authOverrides.headers, ...(config.headers ?? {}) },
              ...(Object.keys(authOverrides.query).length > 0
                ? { params: { ...authOverrides.query, ...(config.params ?? {}) } }
                : {}),
            },
          };
        },
      ],
    } : {}),
  });`;

  return { declarations, interceptorSetup };
}
