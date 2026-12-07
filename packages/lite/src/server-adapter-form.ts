import { definedOptions } from '@svadmin/core/options';
import type { ResourceDefinition, FieldDefinition } from '@svadmin/core';
import type { RequestEvent } from '@sveltejs/kit';
import { resourceToTypeBoxSchema } from './schema-generator';
import { isNativeFile, isNonEmptyNativeFile, parseExplicitBoolean, parseTagValues } from './value-normalization';

/**
 * Detects IE11 user agents for applications that maintain a dedicated fallback.
 * This helper does not imply that Svelte 5 or the consuming app supports IE11.
 */
export function isLegacyBrowser(userAgent: string): boolean {
  return /MSIE|Trident|rv:11/.test(userAgent);
}

export interface LegacyRedirectOptions {
  /** Route prefix that contains the standalone SSR Lite application. */
  litePrefix?: string;
  /** Optional route prefix occupied by the modern SPA, for example `/admin`. */
  spaPrefix?: string;
  /** Paths that must remain outside automatic legacy routing. */
  exclude?: string[];
  /** Override the SPA-to-Lite path mapping without changing SPA code. */
  mapPath?: (pathname: string) => string;
  status?: 302 | 307;
}

function normalizeRoutePrefix(prefix: string): string {
  const segments = prefix.split('/').filter(Boolean);
  return segments.length > 0 ? `/${segments.join('/')}` : '/';
}

function pathWithinPrefix(pathname: string, prefix: string): boolean {
  return prefix === '/' || pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function redirectOptions(options: string | LegacyRedirectOptions): Required<
  Pick<LegacyRedirectOptions, 'litePrefix' | 'spaPrefix' | 'exclude' | 'status'>
> & Pick<LegacyRedirectOptions, 'mapPath'> {
  const configured = typeof options === 'string' ? { litePrefix: options } : options;
  return definedOptions({
    litePrefix: normalizeRoutePrefix(configured.litePrefix ?? '/lite'),
    spaPrefix: normalizeRoutePrefix(configured.spaPrefix ?? '/'),
    exclude: (configured.exclude ?? []).map(normalizeRoutePrefix),
    mapPath: configured.mapPath,
    status: configured.status ?? 302,
  });
}

/**
 * Computes a legacy redirect without importing or modifying the modern SPA.
 * This pure helper can be used from non-SvelteKit server middleware.
 */
export function getLegacyRedirectLocation(
  request: Pick<Request, 'method' | 'headers'>,
  url: URL,
  options: string | LegacyRedirectOptions = '/lite',
): string | undefined {
  const configured = redirectOptions(options);
  const userAgent = request.headers.get('user-agent') ?? '';
  const acceptsHtml = request.headers.get('accept')?.includes('text/html') === true;
  const isDocumentRequest = (request.method === 'GET' || request.method === 'HEAD') && acceptsHtml;
  if (!isLegacyBrowser(userAgent) || !isDocumentRequest) return undefined;
  if (pathWithinPrefix(url.pathname, configured.litePrefix)) return undefined;
  if (configured.exclude.some((prefix) => pathWithinPrefix(url.pathname, prefix))) return undefined;
  if (!configured.mapPath
    && configured.spaPrefix !== '/'
    && !pathWithinPrefix(url.pathname, configured.spaPrefix)) return undefined;

  let mappedPath: string;
  if (configured.mapPath) {
    mappedPath = configured.mapPath(url.pathname);
  } else if (configured.spaPrefix !== '/' && pathWithinPrefix(url.pathname, configured.spaPrefix)) {
    mappedPath = url.pathname.slice(configured.spaPrefix.length) || '/';
  } else {
    mappedPath = url.pathname;
  }
  const normalizedMappedPath = mappedPath.startsWith('/') ? mappedPath : `/${mappedPath}`;
  const location = configured.litePrefix === '/'
    ? normalizedMappedPath
    : `${configured.litePrefix}${normalizedMappedPath === '/' ? '' : normalizedMappedPath}`;
  return `${location}${url.search}`;
}

/**
 * Creates an opt-in SvelteKit hook that redirects detected IE11 user agents.
 * Consumers remain responsible for their own transpilation and browser support.
 */
export function createLegacyRedirectHook(options: string | LegacyRedirectOptions = '/lite') {
  const configured = redirectOptions(options);
  return async ({ event, resolve }: { event: RequestEvent; resolve: (event: RequestEvent) => Promise<Response> }) => {
    const location = getLegacyRedirectLocation(event.request, event.url, configured);
    if (location) {
      return new Response(null, {
        status: configured.status,
        headers: {
          Location: location,
          'Cache-Control': 'private, no-store',
          Vary: 'User-Agent',
        },
      });
    }
    return resolve(event);
  };
}

export function readRecordId(submittedId: FormDataEntryValue | null): string | undefined {
  if (typeof submittedId !== 'string' || submittedId.trim().length === 0) return undefined;
  return submittedId.trim();
}

function containsControlCharacter(untrustedRedirect: string): boolean {
  return Array.from(untrustedRedirect).some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 31 || (codePoint >= 127 && codePoint <= 159);
  });
}

export function toSafeLocalRedirect(submittedRedirect: FormDataEntryValue | null | undefined): string | undefined {
  if (typeof submittedRedirect !== 'string'
    || !submittedRedirect.startsWith('/')
    || submittedRedirect.startsWith('//')) {
    return undefined;
  }
  if (submittedRedirect.includes('\\') || containsControlCharacter(submittedRedirect)) {
    return undefined;
  }

  const base = new URL('https://svadmin.local');
  try {
    const target = new URL(submittedRedirect, base);
    if (target.origin !== base.origin) return undefined;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    // Malformed untrusted redirect input is intentionally treated as no redirect.
    return undefined;
  }
}

interface ValidationIssue {
  path: readonly PropertyKey[];
  message: string;
}

function formatValidationErrors(issues: readonly ValidationIssue[]): Record<string, string[]> {
  const errors: Record<string, string[]> = {};

  for (const issue of issues) {
    const root = issue.path[0];
    const field = typeof root === 'string' || typeof root === 'number' ? String(root) : '_form';
    const messages = errors[field] ?? [];
    if (!messages.includes(issue.message)) messages.push(issue.message);
    errors[field] = messages;
  }

  return errors;
}

export function validateFormVariables(
  resource: ResourceDefinition,
  mode: 'create' | 'edit',
  values: Record<string, unknown>,
):
  | { success: true; data: Record<string, unknown> }
  | {
      success: false;
      failure: {
        success: false;
        error: string;
        values: Record<string, unknown>;
        errors: Record<string, string[]>;
      };
    } {
  const schema = resourceToTypeBoxSchema(resource, mode);
  if (schema.Check(values)) return { success: true, data: schema.Decode(values) };

  return {
    success: false,
    failure: {
      success: false,
      error: 'Validation failed',
      values: formValuesForResponse(resource.fields, values),
      errors: formatValidationErrors([...schema.Errors(values)].map((issue) => ({
        path: issue.path.split('/').filter(Boolean),
        message: issue.message,
      }))),
    },
  };
}

export function formValuesForResponse(
  fields: FieldDefinition[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const responseValues: Record<string, unknown> = {};

  for (const field of fields) {
    if (field.type === 'password' || !(field.key in values)) continue;
    const value = values[field.key];

    if (field.type === 'array' && Array.isArray(value)) {
      responseValues[field.key] = value.map((row) => {
        if (typeof row !== 'object' || row === null || Array.isArray(row)) return row;
        return formValuesForResponse(
          field.subFields ?? [],
          row as Record<string, unknown>,
        );
      });
      continue;
    }
    if (isNativeFile(value)) continue;
    responseValues[field.key] = Array.isArray(value)
      ? value.filter((entry) => !isNativeFile(entry))
      : value;
  }

  return responseValues;
}

export function formDataToObject(
  formData: FormData,
  fields: FieldDefinition[],
): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.showInForm === false) continue;

    if (field.type === 'array') {
      obj[field.key] = parseArrayField(formData, field);
      continue;
    }

    if (field.type === 'multiselect') {
      const values = formData.getAll(field.key);
      if (values.length > 0) {
        obj[field.key] = values.map((v) => String(v));
      }
      continue;
    }

    if (field.type === 'tags') {
      obj[field.key] = parseTagValues(formData.getAll(field.key));
      continue;
    }

    if (field.type === 'images') {
      const values = formData
        .getAll(field.key)
        .filter((value) => !isNativeFile(value) || isNonEmptyNativeFile(value));
      if (values.length > 0) obj[field.key] = values;
      continue;
    }

    const raw = formData.get(field.key);
    if (raw === null) {
      if (field.type === 'boolean') obj[field.key] = false;
      continue;
    }

    // Don't coerce File objects, but ignore empty native file inputs
    if (isNativeFile(raw)) {
      if (isNonEmptyNativeFile(raw)) {
        obj[field.key] = raw;
      }
      continue;
    }

    const strRaw = String(raw);

    switch (field.type) {
      case 'number':
        if (strRaw.trim() !== '') {
          const numberValue = Number(strRaw);
          obj[field.key] = Number.isNaN(numberValue) ? strRaw : numberValue;
        }
        break;
      case 'boolean':
        obj[field.key] = parseExplicitBoolean(strRaw) ?? strRaw;
        break;
      case 'json':
        try {
          obj[field.key] = strRaw ? JSON.parse(strRaw) : null;
        } catch {
          obj[field.key] = strRaw; // Let TypeBox handle validation errors
        }
        break;
      default:
        obj[field.key] = strRaw;
    }
  }
  return obj;
}

function parseArrayField(
  formData: FormData,
  field: FieldDefinition,
): Record<string, unknown>[] {
  const escapedKey = field.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const entryPattern = new RegExp(`^${escapedKey}\\[(\\d+)\\]\\[([^\\]]+)\\]$`);
  const rows = new Map<number, Map<string, FormDataEntryValue[]>>();

  for (const [name, value] of formData.entries()) {
    const match = entryPattern.exec(name);
    if (!match) continue;
    const index = Number(match[1]);
    const key = match[2];
    if (!Number.isSafeInteger(index) || index < 0 || !key) continue;
    const row = rows.get(index) ?? new Map<string, FormDataEntryValue[]>();
    const values = row.get(key) ?? [];
    values.push(value);
    row.set(key, values);
    rows.set(index, row);
  }

  const result: Record<string, unknown>[] = [];
  for (const [, entries] of [...rows.entries()].sort(([a], [b]) => a - b)) {
    if (isChecked(entries.get('_delete'))) continue;

    const item: Record<string, unknown> = {};
    let hasMeaningfulValue = false;
    for (const subField of field.subFields ?? []) {
      const rawValues = entries.get(subField.key) ?? [];
      if (subField.type === 'boolean') {
        const rawValue = rawValues.at(-1);
        const value = rawValue === undefined
          ? false
          : parseExplicitBoolean(rawValue) ?? rawValue;
        item[subField.key] = value;
        hasMeaningfulValue ||= value !== false;
        continue;
      }
      if (rawValues.length === 0) continue;
      const value = coerceFieldValues(subField, rawValues);
      if (value === undefined) continue;
      item[subField.key] = value;
      hasMeaningfulValue ||= isMeaningfulValue(value);
    }

    if (hasMeaningfulValue) result.push(item);
  }
  return result;
}

function isChecked(values: FormDataEntryValue[] | undefined): boolean {
  return (values ?? []).some((value) => {
    if (typeof value !== 'string') return false;
    return value === 'on' || value === 'true' || value === '1';
  });
}

function isMeaningfulValue(value: unknown): boolean {
  if (value == null || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  if (isNativeFile(value)) return isNonEmptyNativeFile(value);
  return true;
}

function coerceFieldValues(
  field: FieldDefinition,
  rawValues: FormDataEntryValue[],
): unknown {
  if (field.type === 'multiselect') {
    return rawValues.filter((value): value is string => typeof value === 'string');
  }
  if (field.type === 'images') {
    const uploadedFiles = rawValues.filter(isNonEmptyNativeFile);
    if (uploadedFiles.length > 0) return uploadedFiles;

    const retainedReferences = rawValues.filter(
      (value): value is string => typeof value === 'string' && value.trim().length > 0,
    );
    return retainedReferences.length > 0 ? retainedReferences : undefined;
  }
  if (field.type === 'file' || field.type === 'image') {
    for (let index = rawValues.length - 1; index >= 0; index -= 1) {
      const value = rawValues[index];
      if (isNonEmptyNativeFile(value)) return value;
    }

    for (let index = rawValues.length - 1; index >= 0; index -= 1) {
      const value = rawValues[index];
      if (typeof value === 'string' && value.trim().length > 0) return value;
    }
    return undefined;
  }

  const raw = rawValues.at(-1);
  if (raw === undefined) return undefined;
  if (isNativeFile(raw)) {
    return isNonEmptyNativeFile(raw) ? raw : undefined;
  }

  switch (field.type) {
    case 'number':
      if (raw.trim() === '') return undefined;
      return Number.isNaN(Number(raw)) ? raw : Number(raw);
    case 'boolean':
      return parseExplicitBoolean(raw) ?? raw;
    case 'tags':
      return parseTagValues(rawValues);
    case 'json':
      try {
        return raw ? JSON.parse(raw) : null;
      } catch {
        return raw;
      }
    default:
      return raw;
  }
}
