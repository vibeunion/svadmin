/**
 * Deduplicated `### Types` Prompt Schema Compiler, Strict `?` (Omittable) vs `| null` (Nullable)
 * Signature Formatter, Action-Slot Union Typing (`@ActionA | @ActionB`), and 16 Canonical
 * OpenUI Diagnostic Error Codes (`@svadmin/surface/openui` — Horizon-10 `h10-2`).
 */

import { schemaAllowsNull } from './openui-delta-lexer.js';
import type { OpenUIActionSlotContract } from './openui-compact.js';
import { buildAcyclicContainerUnionTiers } from './openui-nested-containers.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

/**
 * Complete 16 canonical OpenUI diagnostic codes unifying lexer, AST, DAG, render, and tool layers.
 */
export const OPENUI_CANONICAL_ERROR_CODES = Object.freeze([
  'unknown-component',
  'missing-required',
  'null-required',
  'type-mismatch',
  'excess-args',
  'inline-reserved',
  'unknown-function',
  'query-cycle',
  'no-root',
  'parse-failed',
  'parse-exception',
  'runtime-error',
  'render-error',
  'tool-not-found',
  'tool-error',
  'mcp-error',
] as const);

export type OpenUICanonicalErrorCode = (typeof OPENUI_CANONICAL_ERROR_CODES)[number];

export interface OpenUICanonicalDiagnostic {
  readonly code: OpenUICanonicalErrorCode;
  readonly message: string;
  readonly statementId?: string;
  readonly deferUntilStreamEnd?: boolean;
}

const STREAM_END_DEFERRED_CODES = new Set<OpenUICanonicalErrorCode>(['no-root']);

export function createOpenUIDiagnostic(
  code: OpenUICanonicalErrorCode,
  message: string,
  options?: { readonly statementId?: string; readonly isEnumMismatch?: boolean },
): OpenUICanonicalDiagnostic {
  const defer = STREAM_END_DEFERRED_CODES.has(code) || Boolean(options?.isEnumMismatch);
  return {
    code,
    message,
    ...(options?.statementId !== undefined ? { statementId: options.statementId } : {}),
    ...(defer ? { deferUntilStreamEnd: true } : {}),
  };
}

export function filterStreamingOpenUIDiagnostics(
  diagnostics: readonly OpenUICanonicalDiagnostic[],
  isStreaming: boolean,
): readonly OpenUICanonicalDiagnostic[] {
  if (!isStreaming) return diagnostics;
  return diagnostics.filter((d) => !d.deferUntilStreamEnd);
}

/**
 * Detects `query-cycle` dependencies across `Query()` descriptors with `waitFor` edges in O(V+E).
 */
export function detectOpenUIQueryCycles(
  queries: ReadonlyArray<{ readonly id: string; readonly waitFor?: readonly string[] }>,
): readonly OpenUICanonicalDiagnostic[] {
  const byId = new Map(queries.map((q) => [q.id, q.waitFor ?? []]));
  const color = new Map<string, 0 | 1 | 2>();
  const path: string[] = [];
  const issues: OpenUICanonicalDiagnostic[] = [];

  function visit(id: string): void {
    const st = color.get(id) ?? 0;
    if (st === 1) {
      const idx = path.indexOf(id);
      const cycle = [...path.slice(idx >= 0 ? idx : 0), id].join(' -> ');
      issues.push(
        createOpenUIDiagnostic('query-cycle', `Cyclic Query waitFor dependency: ${cycle}`, {
          statementId: id,
        }),
      );
      return;
    }
    if (st === 2) return;
    color.set(id, 1);
    path.push(id);
    for (const dep of byId.get(id) ?? []) {
      if (byId.has(dep)) visit(dep);
    }
    path.pop();
    color.set(id, 2);
  }

  for (const q of queries) {
    if ((color.get(q.id) ?? 0) === 0) visit(q.id);
  }
  return issues;
}

export interface DeduplicatedPromptTypesResult {
  readonly signatureLines: readonly string[];
  readonly namedTypes: ReadonlyArray<{ readonly name: string; readonly definition: string }>;
  readonly systemPrompt: string;
}

export interface BuildDeduplicatedOpenUIPromptOptions {
  readonly catalog: SurfaceCatalog;
  readonly policy?: SurfacePolicy;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  /** Minimum occurrences (or explicit `$id` / `tagSchemaId`) before lifting an object shape to `### Types`. Defaults to `1` for nested item objects, `2` for plain objects. */
  readonly minSharedOccurrences?: number;
}

function toPascalIdentifier(raw: string): string {
  return raw
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

function stripNullBranch(schema: Record<string, unknown>): Record<string, unknown> {
  const branches = Array.isArray(schema['anyOf'])
    ? (schema['anyOf'] as Array<Record<string, unknown>>)
    : Array.isArray(schema['oneOf'])
      ? (schema['oneOf'] as Array<Record<string, unknown>>)
      : null;
  if (!branches) return schema;
  const nonNull = branches.filter((b) => b['type'] !== 'null' && b['const'] !== null);
  if (nonNull.length === 1 && nonNull[0]) return nonNull[0];
  if (nonNull.length > 0 && nonNull.length < branches.length) {
    return { anyOf: nonNull };
  }
  return schema;
}

/**
 * Compiles a byte-deterministic OpenUI system prompt that:
 * 1. Separates `?` (omittable optional argument) from `| null` (nullable value, including required-nullable `arg: T | null`);
 * 2. Extracts nested object/array-item schemas and `tagSchemaId` / `$id` types into a deduplicated `### Types` section;
 * 3. Prints literal union/enum values (never TypeScript enum keys) and typed action union slots (`@Set | @Run`);
 * 4. Advertises `LeafUnion` vs `ContainerUnion` acyclic nesting rules (`maxDepth <= 6`).
 */
export function compileDeduplicatedOpenUISystemPrompt(
  options: BuildDeduplicatedOpenUIPromptOptions,
): DeduplicatedPromptTypesResult {
  const { catalog, policy, actionSlots } = options;
  const minShared = options.minSharedOccurrences ?? 2;

  const shapeCounts = new Map<string, { count: number; suggestedName: string; body: string }>();
  const visitingObjects = new WeakSet<object>();

  function renderInlineObjectShape(
    objSchema: Record<string, unknown>,
    hintName: string,
    registerPass: boolean,
  ): string {
    if (visitingObjects.has(objSchema)) return 'object';
    visitingObjects.add(objSchema);
    try {
      const props = (objSchema['properties'] ?? {}) as Record<string, Record<string, unknown>>;
      const keys = Object.keys(props);
      if (keys.length === 0) return 'Record<string, json>';
      const req = new Set<string>(
        Array.isArray(objSchema['required']) ? (objSchema['required'] as string[]) : [],
      );
      const fields = keys.map((k) => {
        const fieldSchema = props[k] ?? {};
        const nullable = schemaAllowsNull(fieldSchema);
        const core = formatTypeExpr(stripNullBranch(fieldSchema), `${hintName}_${k}`, registerPass);
        const withNull = nullable && !core.includes('| null') ? `${core} | null` : core;
        const optMark = req.has(k) ? '' : '?';
        const defVal =
          fieldSchema['default'] !== undefined &&
          (typeof fieldSchema['default'] === 'string' ||
            typeof fieldSchema['default'] === 'number' ||
            typeof fieldSchema['default'] === 'boolean')
            ? ` = ${JSON.stringify(fieldSchema['default'])}`
            : '';
        return `${k}${optMark}: ${withNull}${defVal}`;
      });
      const body = `{ ${fields.join('; ')} }`;
      const explicitTag =
        (typeof objSchema['tagSchemaId'] === 'string' && objSchema['tagSchemaId']) ||
        (typeof objSchema['$id'] === 'string' && objSchema['$id']) ||
        undefined;
      const keySig = explicitTag ? `tag:${explicitTag}` : `shape:${body}`;

      if (registerPass) {
        const prev = shapeCounts.get(keySig);
        if (prev) {
          prev.count += 1;
        } else {
          shapeCounts.set(keySig, {
            count: explicitTag ? minShared : 1,
            suggestedName: toPascalIdentifier(explicitTag ?? hintName) || 'SharedItem',
            body,
          });
        }
      } else {
        const entry = shapeCounts.get(keySig);
        if (entry && entry.count >= minShared) {
          return entry.suggestedName;
        }
      }
      return body;
    } finally {
      visitingObjects.delete(objSchema);
    }
  }

  function formatTypeExpr(
    rawSchema: Record<string, unknown>,
    hintName: string,
    registerPass: boolean,
  ): string {
    if (Array.isArray(rawSchema['enum'])) {
      return (rawSchema['enum'] as unknown[]).map((v) => JSON.stringify(v)).join(' | ');
    }
    if (rawSchema['const'] !== undefined) {
      return JSON.stringify(rawSchema['const']);
    }
    const branches = Array.isArray(rawSchema['anyOf'])
      ? (rawSchema['anyOf'] as Array<Record<string, unknown>>)
      : Array.isArray(rawSchema['oneOf'])
        ? (rawSchema['oneOf'] as Array<Record<string, unknown>>)
        : null;
    if (branches) {
      const parts = branches.map((b, i) => formatTypeExpr(b, `${hintName}Branch${i}`, registerPass));
      return [...new Set(parts)].join(' | ');
    }
    if (rawSchema['type'] === 'array') {
      const items = rawSchema['items'] as Record<string, unknown> | undefined;
      if (!items || typeof items !== 'object') return 'json[]';
      // Lift array-of-objects with >=2 properties directly into ### Types on first use for readability
      if (
        registerPass &&
        items['type'] === 'object' &&
        items['properties'] &&
        Object.keys(items['properties'] as Record<string, unknown>).length >= 2
      ) {
        const inner = renderInlineObjectShape(items, `${hintName}Item`, true);
        const keySig =
          typeof items['tagSchemaId'] === 'string'
            ? `tag:${items['tagSchemaId']}`
            : typeof items['$id'] === 'string'
              ? `tag:${items['$id']}`
              : `shape:${inner}`;
        const hit = shapeCounts.get(keySig);
        if (hit) hit.count = Math.max(hit.count, minShared);
        return `${hit?.suggestedName ?? inner}[]`;
      }
      const itemExpr = formatTypeExpr(items, `${hintName}Item`, registerPass);
      return itemExpr.includes(' | ') ? `(${itemExpr})[]` : `${itemExpr}[]`;
    }
    if (rawSchema['type'] === 'object' || rawSchema['properties']) {
      return renderInlineObjectShape(rawSchema, hintName, registerPass);
    }
    if (typeof rawSchema['type'] === 'string') {
      return rawSchema['type'];
    }
    return 'json';
  }

  function buildWidgetSignatures(registerPass: boolean): string[] {
    const lines: string[] = [];
    for (const widget of catalog.widgets) {
      const openUiName = toPascalIdentifier(widget.type);
      const rawSchema = widget.propsSchema as unknown as Record<string, unknown>;
      const rawProps = (rawSchema['properties'] ?? {}) as Record<string, Record<string, unknown>>;
      const reqSet = new Set<string>(
        Array.isArray(rawSchema['required']) ? (rawSchema['required'] as string[]) : [],
      );
      const ordered = [
        ...Object.keys(rawProps).filter((k) => reqSet.has(k)),
        ...Object.keys(rawProps).filter((k) => !reqSet.has(k)),
      ];
      const args = ordered.map((propName) => {
        const propSchema = rawProps[propName] ?? {};
        const isRequired = reqSet.has(propName);
        const allowsNull = schemaAllowsNull(propSchema);
        const slotContract = actionSlots?.[`${widget.type}.${propName}`] ?? actionSlots?.[propName];
        let typeExpr = slotContract
          ? slotContract.allowedActions.join(' | ')
          : formatTypeExpr(stripNullBranch(propSchema), `${openUiName}_${propName}`, registerPass);
        if (allowsNull && !typeExpr.includes('| null')) {
          typeExpr = `${typeExpr} | null`;
        }
        const optSuffix = isRequired ? '' : '?';
        const staticDefault =
          !isRequired &&
          propSchema['default'] !== undefined &&
          (typeof propSchema['default'] === 'string' ||
            typeof propSchema['default'] === 'number' ||
            typeof propSchema['default'] === 'boolean')
            ? ` = ${JSON.stringify(propSchema['default'])}`
            : '';
        return `${propName}${optSuffix}: ${typeExpr}${staticDefault}`;
      });
      const tail =
        widget.dataKind === 'none'
          ? 'span?: 1..12'
          : 'sourceOrBinding?: string | object | null, span?: 1..12';
      lines.push(`${openUiName}(id: string${args.length > 0 ? `, ${args.join(', ')}` : ''}, ${tail})`);
    }
    return lines;
  }

  // Pass 1: discover shared & array-item object types
  buildWidgetSignatures(true);
  // Ensure unique type identifiers across ### Types
  const usedNames = new Set<string>();
  const namedTypes: Array<{ readonly name: string; readonly definition: string }> = [];
  for (const entry of shapeCounts.values()) {
    if (entry.count < minShared) continue;
    let candidate = entry.suggestedName;
    let suffix = 2;
    while (usedNames.has(candidate)) {
      candidate = `${entry.suggestedName}${suffix}`;
      suffix += 1;
    }
    usedNames.add(candidate);
    entry.suggestedName = candidate;
    namedTypes.push({ name: candidate, definition: entry.body });
  }

  // Pass 2: emit compact widget signatures referencing ### Types
  const signatureLines = buildWidgetSignatures(false);
  const tiers = buildAcyclicContainerUnionTiers(catalog);

  const sections: string[] = [
    'Emit line-oriented OpenUI Lang declarations only (no Markdown fences or arbitrary JS/CSS).',
    'Root syntax: root = Surface(surfaceId, title, [sourceRefs], [widgetRefs], gap?)',
    'Note: `?` denotes an omittable optional argument; `| null` denotes a nullable value (required args without `?` must be provided, passing `null` only if `| null` is listed).',
    '### Components',
    ...signatureLines.map((l) => `  ${l}`),
  ];

  if (namedTypes.length > 0) {
    sections.push('### Types');
    for (const nt of namedTypes) {
      sections.push(`  type ${nt.name} = ${nt.definition}`);
    }
  }

  if (tiers.containerWidgetTypes.length > 0) {
    sections.push(
      `### Layout Nesting (maxDepth <= ${tiers.maxNestingDepth})`,
      `  ContainerUnion: ${tiers.containerWidgetTypes.map(toPascalIdentifier).join(' | ')}`,
      `  LeafUnion: ${tiers.leafWidgetTypes.map(toPascalIdentifier).join(' | ')}`,
    );
  }

  if (actionSlots && Object.keys(actionSlots).length > 0) {
    sections.push('### Action Slots');
    for (const key of Object.keys(actionSlots).sort()) {
      const slot = actionSlots[key];
      if (slot) sections.push(`  ${slot.slotName}: ${slot.allowedActions.join(' | ')}`);
    }
  }

  if (policy) {
    sections.push('### Allowed Resources');
    for (const res of Object.keys(policy.resources).sort()) {
      const rule = policy.resources[res];
      if (!rule) continue;
      const filters = rule.filterFields?.length ? ` filters=[${rule.filterFields.join(',')}]` : '';
      const sorts = rule.sortFields?.length ? ` sorts=[${rule.sortFields.join(',')}]` : '';
      sections.push(
        `  - ${res}: read=[${rule.readFields.join(',')}]${filters}${sorts} maxPage=${rule.maxPageSize ?? 50}`,
      );
    }
  }

  return {
    signatureLines,
    namedTypes,
    systemPrompt: sections.join('\n'),
  };
}
