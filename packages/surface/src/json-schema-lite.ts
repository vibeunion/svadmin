/**
 * Fail-closed JSON Schema & TypeBox 1.x runtime validator (`@svadmin/surface`).
 *
 * 使用有界 LRU（基于 `Map` 插入序，零依赖以守住入口体积预算）+ ReDoS 复杂度守卫缓存安全的正则表达式，并将结构与 RFC 格式校验委托给
 * TypeBox 运行时引擎（`typebox/schema` `Check` + `typebox/format` `FormatRegistry`），
 * 对无效日历日期、未知 `format`、`~codec` / `$ref` 与未声明关键字一律执行失败关闭（Fail-Closed）。
 */
import * as FormatRegistry from 'typebox/format';
import { Check as SchemaCheck, type XSchema } from 'typebox/schema';

export interface LiteSchemaIssue {
  readonly instancePath: string;
  readonly keyword: string;
  readonly params?: Record<string, unknown>;
  readonly message: string;
}

const SUPPORTED_SCHEMA_KEYWORDS = /* @__PURE__ */ new Set([
  '~kind', '~optional', '~readonly', '~immutable',
  '$id', '$schema', 'title', 'description', 'default', 'examples', 'readOnly', 'writeOnly', 'deprecated',
  'type', 'const', 'enum', 'anyOf', 'oneOf', 'allOf', 'not',
  'properties', 'required', 'additionalProperties', 'patternProperties', 'minProperties', 'maxProperties',
  'minLength', 'maxLength', 'pattern', 'format',
  'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'multipleOf',
  'items', 'prefixItems', 'additionalItems', 'minItems', 'maxItems', 'uniqueItems',
]);

const NEVER_MATCH_REGEX = /^\b$/u;
const UNKNOWN_FORMAT_PREFIX = '~uf:';

interface CachedRegexEntry {
  readonly regex: RegExp | null;
}

const REGEX_CACHE_MAX = 256;
const regexLruCache = new Map<string, CachedRegexEntry>();

/** `Map` 保持插入序：命中时删除再插入以刷新新鲜度，写入超限时淘汰最旧条目。 */
function regexCacheGet(key: string): CachedRegexEntry | undefined {
  const hit = regexLruCache.get(key);
  if (hit !== undefined) {
    regexLruCache.delete(key);
    regexLruCache.set(key, hit);
  }
  return hit;
}

function regexCacheSet(key: string, value: CachedRegexEntry): void {
  regexLruCache.delete(key);
  if (regexLruCache.size >= REGEX_CACHE_MAX) {
    const oldest = regexLruCache.keys().next();
    if (!oldest.done) regexLruCache.delete(oldest.value);
  }
  regexLruCache.set(key, value);
}

/**
 * 静态扫描不受信任的 JSON Schema `pattern` 正则复杂度，拦截嵌套量词（star-height >= 2）、
 * 反向引用、超大有界重复以及重叠分支量词导致的灾难性回溯（ReDoS）。
 */
export function isSafeRegexPattern(pattern: string): boolean {
  if (pattern.length > 512) return false;
  // 剥离字符类 `[...]` 后扫描嵌套量词（star-height >= 2）、带量词分支、反向引用与超大重复上界
  let stripped = '';
  let inClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern.charAt(i);
    if (ch === '\\') {
      const nxt = pattern[i + 1];
      if (!nxt || (!inClass && ((nxt >= '1' && nxt <= '9') || nxt === 'k'))) return false;
      if (!inClass) stripped += 'a';
      i += 1;
    } else if (inClass) {
      if (ch === ']') { inClass = false; stripped += 'a'; }
    } else if (ch === '[') {
      inClass = true;
    } else {
      stripped += ch;
    }
  }
  if (inClass || /\{\s*(\d+)\s*(?:,\s*(\d*)\s*)?\}/u.test(stripped) && [...stripped.matchAll(/\{\s*(\d+)\s*(?:,\s*(\d*)\s*)?\}/gu)].some((m) => Number(m[1]) > 100 || (m[2] ? Number(m[2]) > 100 || Number(m[2]) < Number(m[1]) : false))) {
    return false;
  }
  const stack: Array<{ rep: boolean; alt: boolean }> = [];
  let prevRep = false;
  for (let i = 0; i < stripped.length; i += 1) {
    const c = stripped.charAt(i);
    if (c === '(') {
      if (stack.length >= 24) return false;
      stack.push({ rep: false, alt: false });
      prevRep = false;
    } else if (c === ')') {
      const g = stack.pop();
      if (!g) return false;
      const q = stripped.slice(i + 1).match(/^(?:[*+]|(?:\{\d*,?\d*\})|\?(?=[*+{]))/u);
      if (q && (g.rep || g.alt)) return false;
      const top = stack[stack.length - 1];
      if (g.rep && top) top.rep = true;
      prevRep = Boolean(g.rep);
    } else if (c === '|') {
      const top = stack[stack.length - 1];
      if (top) top.alt = true;
      prevRep = false;
    } else if (c === '*' || c === '+' || (c === '{' && /^\{\d+(?:,\d*)?\}/u.test(stripped.slice(i)))) {
      if (prevRep) return false;
      const top = stack[stack.length - 1];
      if (top) top.rep = true;
      if (c === '{') i = stripped.indexOf('}', i);
      if (stripped[i + 1] === '?') i += 1;
      prevRep = true;
    } else if (c !== '?') {
      prevRep = false;
    }
  }
  return stack.length === 0;
}

function getCachedRegex(pattern: string): RegExp | null {
  const hit = regexCacheGet(pattern);
  if (hit !== undefined) return hit.regex;

  if (!isSafeRegexPattern(pattern)) {
    regexCacheSet(pattern, { regex: null });
    return null;
  }
  let compiled: RegExp | null;
  try {
    compiled = new RegExp(pattern, 'u');
  } catch {
    try { compiled = new RegExp(pattern); } catch { compiled = null; }
  }
  regexCacheSet(pattern, { regex: compiled });
  return compiled;
}

/**
 * 严格校验 JSON Schema `format`：委托给 TypeBox `FormatRegistry`，并对未知 `format` 失败关闭。
 */
export function matchesFormat(format: string, value: string): boolean {
  return FormatRegistry.Has(format) && FormatRegistry.Test(format, value);
}

type PrepareOutcome =
  | { readonly ok: true; readonly schema: XSchema }
  | { readonly ok: false; readonly issues: LiteSchemaIssue[] };

const isObj = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const escPtr = (s: string): string => s.replaceAll('~', '~0').replaceAll('/', '~1');

function fail(instancePath: string, keyword: string): PrepareOutcome {
  return { ok: false, issues: [{ instancePath, keyword, message: keyword }] };
}

function prepareSafeSchema(rawSchema: unknown, instancePath: string, depth: number): PrepareOutcome {
  if (depth > 64) return fail(instancePath, 'maxDepth');
  if (typeof rawSchema === 'boolean') return rawSchema ? { ok: true, schema: true } : fail(instancePath, 'falseSchema');
  if (!isObj(rawSchema)) return fail(instancePath, 'invalidSchema');

  const schema = rawSchema;
  if ('~codec' in schema || '$ref' in schema || '$dynamicRef' in schema || '$recursiveRef' in schema) {
    return fail(instancePath, 'unsupportedKeyword');
  }
  for (const key of Object.keys(schema)) {
    if (!SUPPORTED_SCHEMA_KEYWORDS.has(key)) return fail(instancePath, 'unsupportedKeyword');
  }

  const kind = schema['~kind'];
  if (kind === 'Never') return { ok: true, schema: { not: {} } };
  if (kind === 'Unknown' || kind === 'Any') return { ok: true, schema: {} };

  const cloned: Record<string, unknown> = { ...schema };

  if ('pattern' in schema) {
    if (typeof schema['pattern'] !== 'string') return fail(instancePath, 'invalidSchema');
    cloned['pattern'] = getCachedRegex(schema['pattern']) ?? NEVER_MATCH_REGEX;
  }

  if ('format' in schema) {
    const fmt = schema['format'];
    if (typeof fmt !== 'string' || fmt.length === 0) return fail(instancePath, 'invalidSchema');
    if (!FormatRegistry.Has(fmt)) {
      const sentinel = `${UNKNOWN_FORMAT_PREFIX}${fmt}`;
      if (!FormatRegistry.Has(sentinel)) FormatRegistry.Set(sentinel, () => false);
      cloned['format'] = sentinel;
    }
  }

  const prepSub = (sub: unknown, subPath = instancePath): PrepareOutcome =>
    typeof sub === 'boolean' ? { ok: true, schema: sub } : prepareSafeSchema(sub, subPath, depth + 1);

  for (const key of ['allOf', 'anyOf', 'oneOf', 'prefixItems', 'items'] as const) {
    const arr = schema[key];
    if (Array.isArray(arr)) {
      const indexed = key === 'prefixItems' || key === 'items';
      const out: XSchema[] = [];
      for (let idx = 0; idx < arr.length; idx += 1) {
        const res = prepSub(arr[idx], indexed ? `${instancePath}/${idx}` : instancePath);
        if (!res.ok) return res;
        out.push(res.schema);
      }
      cloned[key] = out;
    }
  }

  for (const singleKey of ['items', 'not', 'additionalItems', 'additionalProperties'] as const) {
    if (Object.hasOwn(schema, singleKey) && schema[singleKey] !== undefined && !Array.isArray(schema[singleKey])) {
      const res = prepSub(schema[singleKey]);
      if (!res.ok) return res;
      cloned[singleKey] = res.schema;
    }
  }

  if (isObj(schema['properties'])) {
    const nextProps: Record<string, XSchema> = {};
    for (const [k, v] of Object.entries(schema['properties'])) {
      const res = prepSub(v, `${instancePath}/${escPtr(k)}`);
      if (!res.ok) return res;
      nextProps[k] = res.schema;
    }
    cloned['properties'] = nextProps;
  }

  if (isObj(schema['patternProperties'])) {
    const nextPat: Record<string, XSchema> = {};
    for (const [pat, patSchema] of Object.entries(schema['patternProperties'])) {
      if (!getCachedRegex(pat)) return fail(instancePath, 'patternProperties');
      const res = prepSub(patSchema);
      if (!res.ok) return res;
      nextPat[pat] = res.schema;
    }
    cloned['patternProperties'] = nextPat;
  }

  return { ok: true, schema: cloned as XSchema };
}

function locateSchemaFailures(
  rawSchema: Record<string, unknown>,
  ps: Record<string, unknown>,
  value: unknown,
  path: string,
): LiteSchemaIssue[] {
  const issues: LiteSchemaIssue[] = [];
  const checkKw = (kw: string): boolean => SchemaCheck({ [kw]: ps[kw] } as XSchema, value);
  const subErr = (r: unknown, p: XSchema, v: unknown, subPath: string): void => {
    if (!SchemaCheck(p, v)) issues.push(...collectPreparedIssues(r, p, v, subPath));
  };

  if (Object.hasOwn(ps, 'const') && !checkKw('const')) return [{ instancePath: path, keyword: 'const', message: 'const' }];
  if (Array.isArray(ps['enum']) && !checkKw('enum')) return [{ instancePath: path, keyword: 'enum', message: 'enum' }];
  if (ps['type'] !== undefined && !checkKw('type')) {
    const label = Array.isArray(ps['type']) ? ps['type'].join(' or ') : String(ps['type']);
    return [{ instancePath: path, keyword: 'type', message: `must be ${label}` }];
  }
  if (Array.isArray(ps['allOf'])) {
    const rawArr = (rawSchema['allOf'] as unknown[]) ?? [];
    ps['allOf'].forEach((sub, i) => subErr(rawArr[i], sub as XSchema, value, path));
  }
  for (const kw of ['anyOf', 'oneOf', 'not'] as const) {
    if (Object.hasOwn(ps, kw) && !checkKw(kw)) return [...issues, { instancePath: path, keyword: kw, message: kw }];
  }

  for (const kw of [
    'minLength', 'maxLength', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum',
    'multipleOf', 'minItems', 'maxItems', 'uniqueItems', 'minProperties', 'maxProperties',
  ] as const) {
    if (ps[kw] !== undefined && !checkKw(kw)) issues.push({ instancePath: path, keyword: kw, message: kw });
  }

  if (typeof value === 'string') {
    if (ps['pattern'] instanceof RegExp && !ps['pattern'].test(value)) {
      const pat = String(rawSchema['pattern'] ?? '');
      issues.push({ instancePath: path, keyword: 'pattern', params: { pattern: pat }, message: `must match pattern "${pat}"` });
    }
    if (typeof rawSchema['format'] === 'string' && !matchesFormat(rawSchema['format'], value)) {
      const fmt = rawSchema['format'];
      issues.push({ instancePath: path, keyword: 'format', params: { format: fmt }, message: `must match format "${fmt}"` });
    }
  } else if (Array.isArray(value)) {
    const hasPrefix = Array.isArray(ps['prefixItems']);
    const prefix = hasPrefix ? (ps['prefixItems'] as XSchema[]) : Array.isArray(ps['items']) ? (ps['items'] as XSchema[]) : null;
    if (prefix) {
      const rawPrefix = (rawSchema[hasPrefix ? 'prefixItems' : 'items'] as unknown[]) ?? [];
      for (let i = 0; i < Math.min(value.length, prefix.length); i += 1) {
        const prefixSchema = prefix[i];
        if (prefixSchema === undefined) break;
        subErr(rawPrefix[i], prefixSchema, value[i], `${path}/${i}`);
      }
      const tailKey = hasPrefix ? 'items' : 'additionalItems';
      const tail = ps[tailKey] as XSchema | undefined;
      if (tail !== undefined) {
        for (let i = prefix.length; i < value.length; i += 1) subErr(rawSchema[tailKey], tail, value[i], `${path}/${i}`);
      }
    } else if (ps['items'] !== undefined) {
      for (let i = 0; i < value.length; i += 1) subErr(rawSchema['items'], ps['items'] as XSchema, value[i], `${path}/${i}`);
    }
  } else if (isObj(value)) {
    if (Array.isArray(ps['required'])) {
      const missing = (ps['required'] as unknown[]).filter((r): r is string => typeof r === 'string' && !Object.hasOwn(value, r));
      if (missing.length > 0) {
        issues.push({ instancePath: path, keyword: 'required', params: { requiredProperties: missing }, message: missing[0] ?? 'required' });
      }
    }
    const props = ps['properties'] as Record<string, XSchema> | undefined;
    const rawProps = rawSchema['properties'] as Record<string, unknown> | undefined;
    const patProps = ps['patternProperties'] as Record<string, XSchema> | undefined;
    const rawPatProps = rawSchema['patternProperties'] as Record<string, unknown> | undefined;
    const addProps = ps['additionalProperties'] as XSchema | undefined;

    for (const key of Object.keys(value)) {
      const cPath = `${path}/${escPtr(key)}`;
      const cVal = value[key];
      let matched = false;
      if (props && Object.hasOwn(props, key)) {
        matched = true;
        const propSchema = props[key];
        if (propSchema !== undefined) subErr(rawProps?.[key], propSchema, cVal, cPath);
      }
      if (patProps) {
        for (const [pat, patSub] of Object.entries(patProps)) {
          if (getCachedRegex(pat)?.test(key)) {
            matched = true;
            subErr(rawPatProps?.[pat], patSub, cVal, cPath);
          }
        }
      }
      if (!matched) {
        if (addProps === false) {
          issues.push({ instancePath: path, keyword: 'additionalProperties', params: { additionalProperty: key }, message: key });
        } else if (addProps !== undefined && addProps !== true) {
          subErr(rawSchema['additionalProperties'], addProps, cVal, cPath);
        }
      }
    }
  }

  return issues.length > 0 ? issues : [{ instancePath: path, keyword: 'schema', message: 'schema' }];
}

function collectPreparedIssues(rawSchema: unknown, prepared: XSchema, value: unknown, path: string): LiteSchemaIssue[] {
  if (typeof prepared === 'boolean') {
    return prepared ? [] : [{ instancePath: path, keyword: 'falseSchema', message: 'falseSchema' }];
  }
  return locateSchemaFailures(isObj(rawSchema) ? rawSchema : {}, prepared as Record<string, unknown>, value, path);
}

export function validateLiteJsonSchema(rawSchema: unknown, value: unknown, instancePath = '', depth = 0): LiteSchemaIssue[] {
  const prepared = prepareSafeSchema(rawSchema, instancePath, depth);
  if (!prepared.ok) return prepared.issues;
  if ((rawSchema as Record<string, unknown> | null)?.['~kind'] === 'Never') {
    return [{ instancePath, keyword: 'never', message: 'never' }];
  }
  return SchemaCheck(prepared.schema, value) ? [] : collectPreparedIssues(rawSchema, prepared.schema, value, instancePath);
}

export function checkLiteJsonSchema(schema: unknown, value: unknown): boolean {
  const prepared = prepareSafeSchema(schema, '', 0);
  if (!prepared.ok || (schema as Record<string, unknown> | null)?.['~kind'] === 'Never') return false;
  return SchemaCheck(prepared.schema, value);
}
