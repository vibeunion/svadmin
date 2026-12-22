/**
 * Zero-dependency, fail-closed JSON Schema & TypeBox 1.x runtime validator (`@svadmin/surface`).
 *
 * Eliminates the ~34 KB Gzip `typebox/compile` (`Type.Script` parser + Draft meta-schemas) bundle
 * footprint from `@svadmin/surface`'s core runtime & streaming entrypoints while preserving 100%
 * fail-closed validation semantics on `SurfaceSpec` and widget `propsSchema` definitions.
 */

export interface LiteSchemaIssue {
  readonly instancePath: string;
  readonly keyword: string;
  readonly params?: Record<string, unknown>;
  readonly message: string;
}

const SUPPORTED_SCHEMA_KEYWORDS = new Set([
  '~kind',
  '~optional',
  '~readonly',
  '~immutable',
  '$id',
  '$schema',
  'title',
  'description',
  'default',
  'examples',
  'readOnly',
  'writeOnly',
  'deprecated',
  'type',
  'const',
  'enum',
  'anyOf',
  'oneOf',
  'allOf',
  'not',
  'properties',
  'required',
  'additionalProperties',
  'patternProperties',
  'minProperties',
  'maxProperties',
  'minLength',
  'maxLength',
  'pattern',
  'format',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'multipleOf',
  'items',
  'prefixItems',
  'additionalItems',
  'minItems',
  'maxItems',
  'uniqueItems',
]);

function escapeJsonPointer(token: string): string {
  return token.replaceAll('~', '~0').replaceAll('/', '~1');
}

function deepJsonEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!deepJsonEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const ak = Object.keys(ao);
  const bk = Object.keys(bo);
  if (ak.length !== bk.length) return false;
  for (const k of ak) {
    if (!Object.hasOwn(bo, k) || !deepJsonEqual(ao[k], bo[k])) return false;
  }
  return true;
}

function matchesJsonType(typeName: string, value: unknown): boolean {
  switch (typeName) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'integer':
      return typeof value === 'number' && Number.isInteger(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'null':
      return value === null;
    case 'array':
      return Array.isArray(value);
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value);
    default:
      return false;
  }
}

function matchesFormat(format: string, value: string): boolean {
  if (format === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value);
  if (format === 'uri' || format === 'url') {
    try {
      const parsed = new URL(value);
      return Boolean(parsed.protocol);
    } catch {
      return false;
    }
  }
  if (format === 'uuid') {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value);
  }
  if (format === 'date') return /^\d{4}-\d{2}-\d{2}$/u.test(value);
  if (format === 'date-time') return !Number.isNaN(Date.parse(value));
  return true;
}

const regexCache = new Map<string, RegExp | null>();
function getCachedRegex(pattern: string): RegExp | null {
  if (regexCache.has(pattern)) return regexCache.get(pattern) ?? null;
  try {
    const compiled = new RegExp(pattern, 'u');
    regexCache.set(pattern, compiled);
    return compiled;
  } catch {
    try {
      const fallback = new RegExp(pattern);
      regexCache.set(pattern, fallback);
      return fallback;
    } catch {
      regexCache.set(pattern, null);
      return null;
    }
  }
}

/**
 * Validates `value` against a JSON Schema / TypeBox 1.x schema object, collecting detailed
 * AJV/TypeBox-compatible `LiteSchemaIssue` diagnostics. Fails closed on transforms (`~codec`),
 * unresolved `$ref`, or unknown schema constraint keywords.
 */
export function validateLiteJsonSchema(
  rawSchema: unknown,
  value: unknown,
  instancePath = '',
  depth = 0,
): LiteSchemaIssue[] {
  if (depth > 64) {
    return [{ instancePath, keyword: 'maxDepth', message: 'schema validation depth exceeded' }];
  }
  if (typeof rawSchema === 'boolean') {
    return rawSchema
      ? []
      : [{ instancePath, keyword: 'falseSchema', message: 'boolean schema is false' }];
  }
  if (!rawSchema || typeof rawSchema !== 'object' || Array.isArray(rawSchema)) {
    return [{ instancePath, keyword: 'invalidSchema', message: 'invalid schema definition' }];
  }

  const schema = rawSchema as Record<string, unknown>;

  // Fail closed on TypeBox codecs/transforms, unresolved $ref, or unsupported constraint keywords
  if ('~codec' in schema || '$ref' in schema) {
    return [{ instancePath, keyword: 'unsupportedKeyword', message: 'transforms and $ref are not allowed' }];
  }
  for (const key of Object.keys(schema)) {
    if (!SUPPORTED_SCHEMA_KEYWORDS.has(key)) {
      return [{ instancePath, keyword: 'unsupportedKeyword', message: `unsupported schema keyword '${key}'` }];
    }
  }

  // TypeBox `Type.Never()` encodes `{ not: {} }`
  const kind = schema['~kind'];
  if (kind === 'Never') {
    return [{ instancePath, keyword: 'never', message: 'value matched Never schema' }];
  }
  if (kind === 'Unknown' || kind === 'Any') {
    return [];
  }

  const issues: LiteSchemaIssue[] = [];

  if (Object.hasOwn(schema, 'const')) {
    if (!deepJsonEqual(value, schema['const'])) {
      issues.push({
        instancePath,
        keyword: 'const',
        message: 'must be equal to constant',
      });
      return issues;
    }
  }

  if (Array.isArray(schema['enum'])) {
    const allowed = schema['enum'] as unknown[];
    if (!allowed.some((item) => deepJsonEqual(value, item))) {
      issues.push({
        instancePath,
        keyword: 'enum',
        message: 'must be equal to one of the allowed values',
      });
      return issues;
    }
  }

  const schemaType = schema['type'];
  if (typeof schemaType === 'string') {
    if (!matchesJsonType(schemaType, value)) {
      issues.push({
        instancePath,
        keyword: 'type',
        message: `must be ${schemaType}`,
      });
      return issues;
    }
  } else if (Array.isArray(schemaType)) {
    const ok = schemaType.some((t) => typeof t === 'string' && matchesJsonType(t, value));
    if (!ok) {
      issues.push({
        instancePath,
        keyword: 'type',
        message: `must be ${schemaType.join(' or ')}`,
      });
      return issues;
    }
  }

  if (Array.isArray(schema['allOf'])) {
    for (const sub of schema['allOf']) {
      issues.push(...validateLiteJsonSchema(sub, value, instancePath, depth + 1));
    }
  }

  if (Array.isArray(schema['anyOf'])) {
    const branches = schema['anyOf'] as unknown[];
    const matched = branches.some((sub) => validateLiteJsonSchema(sub, value, instancePath, depth + 1).length === 0);
    if (!matched) {
      issues.push({
        instancePath,
        keyword: 'anyOf',
        message: 'must match a schema in anyOf',
      });
      return issues;
    }
  }

  if (Array.isArray(schema['oneOf'])) {
    const branches = schema['oneOf'] as unknown[];
    let matchCount = 0;
    for (const sub of branches) {
      if (validateLiteJsonSchema(sub, value, instancePath, depth + 1).length === 0) {
        matchCount += 1;
      }
    }
    if (matchCount !== 1) {
      issues.push({
        instancePath,
        keyword: 'oneOf',
        message: 'must match exactly one schema in oneOf',
      });
      return issues;
    }
  }

  if (Object.hasOwn(schema, 'not')) {
    if (validateLiteJsonSchema(schema['not'], value, instancePath, depth + 1).length === 0) {
      issues.push({
        instancePath,
        keyword: 'not',
        message: 'must NOT be valid',
      });
      return issues;
    }
  }

  // String constraints
  if (typeof value === 'string') {
    const charLen = [...value].length;
    if (typeof schema['minLength'] === 'number' && charLen < schema['minLength']) {
      issues.push({
        instancePath,
        keyword: 'minLength',
        message: `must NOT have fewer than ${schema['minLength']} characters`,
      });
    }
    if (typeof schema['maxLength'] === 'number' && charLen > schema['maxLength']) {
      issues.push({
        instancePath,
        keyword: 'maxLength',
        message: `must NOT have more than ${schema['maxLength']} characters`,
      });
    }
    if (typeof schema['pattern'] === 'string') {
      const re = getCachedRegex(schema['pattern']);
      if (!re || !re.test(value)) {
        issues.push({
          instancePath,
          keyword: 'pattern',
          message: `must match pattern "${schema['pattern']}"`,
        });
      }
    }
    if (typeof schema['format'] === 'string' && !matchesFormat(schema['format'], value)) {
      issues.push({
        instancePath,
        keyword: 'format',
        message: `must match format "${schema['format']}"`,
      });
    }
  }

  // Numeric constraints
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      issues.push({ instancePath, keyword: 'type', message: 'must be a finite number' });
      return issues;
    }
    if (typeof schema['minimum'] === 'number' && value < schema['minimum']) {
      issues.push({ instancePath, keyword: 'minimum', message: `must be >= ${schema['minimum']}` });
    }
    if (typeof schema['maximum'] === 'number' && value > schema['maximum']) {
      issues.push({ instancePath, keyword: 'maximum', message: `must be <= ${schema['maximum']}` });
    }
    if (typeof schema['exclusiveMinimum'] === 'number' && value <= schema['exclusiveMinimum']) {
      issues.push({ instancePath, keyword: 'exclusiveMinimum', message: `must be > ${schema['exclusiveMinimum']}` });
    }
    if (typeof schema['exclusiveMaximum'] === 'number' && value >= schema['exclusiveMaximum']) {
      issues.push({ instancePath, keyword: 'exclusiveMaximum', message: `must be < ${schema['exclusiveMaximum']}` });
    }
    if (typeof schema['multipleOf'] === 'number' && schema['multipleOf'] > 0) {
      const quotient = value / schema['multipleOf'];
      if (Math.abs(quotient - Math.round(quotient)) > 1e-9) {
        issues.push({ instancePath, keyword: 'multipleOf', message: `must be multiple of ${schema['multipleOf']}` });
      }
    }
  }

  // Array & Tuple constraints
  if (Array.isArray(value)) {
    if (typeof schema['minItems'] === 'number' && value.length < schema['minItems']) {
      issues.push({ instancePath, keyword: 'minItems', message: `must NOT have fewer than ${schema['minItems']} items` });
    }
    if (typeof schema['maxItems'] === 'number' && value.length > schema['maxItems']) {
      issues.push({ instancePath, keyword: 'maxItems', message: `must NOT have more than ${schema['maxItems']} items` });
    }
    if (schema['uniqueItems'] === true) {
      for (let i = 0; i < value.length; i += 1) {
        for (let j = i + 1; j < value.length; j += 1) {
          if (deepJsonEqual(value[i], value[j])) {
            issues.push({ instancePath, keyword: 'uniqueItems', message: 'must NOT have duplicate items' });
            i = value.length;
            break;
          }
        }
      }
    }

    const prefixItems = Array.isArray(schema['prefixItems'])
      ? (schema['prefixItems'] as unknown[])
      : Array.isArray(schema['items'])
        ? (schema['items'] as unknown[])
        : null;

    if (prefixItems) {
      for (let idx = 0; idx < Math.min(value.length, prefixItems.length); idx += 1) {
        issues.push(...validateLiteJsonSchema(prefixItems[idx], value[idx], `${instancePath}/${idx}`, depth + 1));
      }
      const tailSchema = Array.isArray(schema['prefixItems'])
        ? schema['items']
        : schema['additionalItems'];
      if (tailSchema !== undefined && value.length > prefixItems.length) {
        for (let idx = prefixItems.length; idx < value.length; idx += 1) {
          issues.push(...validateLiteJsonSchema(tailSchema, value[idx], `${instancePath}/${idx}`, depth + 1));
        }
      }
    } else if (schema['items'] !== undefined) {
      for (let idx = 0; idx < value.length; idx += 1) {
        issues.push(...validateLiteJsonSchema(schema['items'], value[idx], `${instancePath}/${idx}`, depth + 1));
      }
    }
  }

  // Object & Record constraints
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);

    if (typeof schema['minProperties'] === 'number' && keys.length < schema['minProperties']) {
      issues.push({ instancePath, keyword: 'minProperties', message: `must NOT have fewer than ${schema['minProperties']} properties` });
    }
    if (typeof schema['maxProperties'] === 'number' && keys.length > schema['maxProperties']) {
      issues.push({ instancePath, keyword: 'maxProperties', message: `must NOT have more than ${schema['maxProperties']} properties` });
    }

    if (Array.isArray(schema['required'])) {
      const missing = (schema['required'] as unknown[]).filter(
        (req): req is string => typeof req === 'string' && !Object.hasOwn(obj, req),
      );
      if (missing.length > 0) {
        issues.push({
          instancePath,
          keyword: 'required',
          params: { requiredProperties: missing },
          message: `must have required property '${missing[0]}'`,
        });
      }
    }

    const properties =
      schema['properties'] && typeof schema['properties'] === 'object' && !Array.isArray(schema['properties'])
        ? (schema['properties'] as Record<string, unknown>)
        : null;
    const patternProperties =
      schema['patternProperties'] &&
      typeof schema['patternProperties'] === 'object' &&
      !Array.isArray(schema['patternProperties'])
        ? (schema['patternProperties'] as Record<string, unknown>)
        : null;
    const additionalProps = schema['additionalProperties'];

    for (const key of keys) {
      const childPath = `${instancePath}/${escapeJsonPointer(key)}`;
      const childVal = obj[key];
      let matchedDefined = false;

      if (properties && Object.hasOwn(properties, key)) {
        matchedDefined = true;
        issues.push(...validateLiteJsonSchema(properties[key], childVal, childPath, depth + 1));
      }

      if (patternProperties) {
        for (const [pat, patSchema] of Object.entries(patternProperties)) {
          const re = getCachedRegex(pat);
          if (!re) {
            issues.push({ instancePath: childPath, keyword: 'patternProperties', message: 'invalid key pattern' });
            matchedDefined = true;
          } else if (re.test(key)) {
            matchedDefined = true;
            issues.push(...validateLiteJsonSchema(patSchema, childVal, childPath, depth + 1));
          }
        }
      }

      if (!matchedDefined) {
        if (additionalProps === false) {
          issues.push({
            instancePath,
            keyword: 'additionalProperties',
            params: { additionalProperty: key },
            message: 'must NOT have additional properties',
          });
        } else if (additionalProps !== undefined && additionalProps !== true) {
          issues.push(...validateLiteJsonSchema(additionalProps, childVal, childPath, depth + 1));
        }
      }
    }
  }

  return issues;
}

export function checkLiteJsonSchema(schema: unknown, value: unknown): boolean {
  return validateLiteJsonSchema(schema, value).length === 0;
}
