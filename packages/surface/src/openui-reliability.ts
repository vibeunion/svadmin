/**
 * Line-Level OpenUI Program Micro-Sanitizer & Positional Schema Compatibility Guard
 * (`@svadmin/surface/openui`).
 *
 * Recovers the four dominant streaming generative-UI fault classes without blanking the screen:
 * 1. Missing `root = Surface(...)` declaration (synthesizes `root` from discovered sources/widgets)
 * 2. Reference-graph dangling / orphaned identifiers inside `root` arrays
 * 3. Enum / unit alias drift (e.g. `"%"` -> `"percent"`, `"$"` -> `"currency"`) and out-of-bounds spans
 * 4. Markdown code-fence wrappers and truncated/malformed lines (quarantined per line)
 */

import {
  createCompactOpenUISignatureManifest,
  resolveOpenUIWidgetSignature,
  type CompactWidgetSignature,
} from './openui-compact.js';
import { OPENUI_CONTROL_MACROS } from './openui-controls.js';
import { parseOpenUIStatement, splitBalancedOpenUIStatements } from './openui-streaming.js';
import type { SurfaceCatalog } from './types.js';

export type OpenUISanitizerRepairKind =
  | 'stripped_fence'
  | 'quarantined_line'
  | 'coerced_enum_or_span'
  | 'pruned_dangling_ref'
  | 'synthesized_root';

export interface OpenUISanitizerIssue {
  readonly kind: OpenUISanitizerRepairKind;
  readonly detail: string;
}

export interface SanitizedOpenUIProgramResult {
  readonly program: string;
  readonly issues: readonly OpenUISanitizerIssue[];
  readonly hadRepairs: boolean;
}

const FENCE_WRAPPER_RE = /^\s{0,3}(?:`{3,}|~{3,})[^\n]*$/u;
const NON_WIDGET_HELPERS = new Set([
  'Surface',
  'Source',
  'Query',
  'Mutation',
  'Computed',
  'Param',
  'BindFilter',
  'VisibleWhen',
  'BindAction',
  'TriggerSlot',
]);

const COMMON_ENUM_ALIASES: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.freeze({
  percent: { '%': 'percent', pct: 'percent', percentage: 'percent' },
  currency: { $: 'currency', usd: 'currency', money: 'currency', rmb: 'currency', cny: 'currency', '¥': 'currency' },
  compact: { k: 'compact', m: 'compact', b: 'compact', short: 'compact' },
  number: { num: 'number', numeric: 'number', int: 'number', float: 'number', compact: 'number', k: 'number', m: 'number', short: 'number' },
});

function parseEnumOptionsFromTypeHint(typeHint: string): readonly string[] {
  if (!typeHint.includes('"')) return [];
  const parts = typeHint.split('|').map((s) => s.trim());
  const literals: string[] = [];
  for (const part of parts) {
    if (part.startsWith('"') && part.endsWith('"')) {
      try {
        const val = JSON.parse(part) as unknown;
        if (typeof val === 'string') literals.push(val);
      } catch {
        // ignore non-literal
      }
    }
  }
  return literals;
}

function matchEnumFuzzy(raw: string, allowed: readonly string[]): string | null {
  if (allowed.includes(raw)) return raw;
  const norm = raw.trim().toLowerCase();
  const ciHit = allowed.find((item) => item.toLowerCase() === norm);
  if (ciHit) return ciHit;
  for (const candidate of allowed) {
    const aliasMap = COMMON_ENUM_ALIASES[candidate.toLowerCase()];
    if (aliasMap && aliasMap[norm]) {
      return candidate;
    }
  }
  return null;
}

function serializeArgValue(val: unknown): string {
  if (val && typeof val === 'object' && !Array.isArray(val) && '__ref' in (val as Record<string, unknown>)) {
    return String((val as { __ref: unknown }).__ref);
  }
  if (
    val &&
    typeof val === 'object' &&
    !Array.isArray(val) &&
    (val as Record<string, unknown>)['__openuiActionSequence'] === true
  ) {
    const seq = val as { steps: readonly unknown[] };
    return `Action([${seq.steps.map(serializeArgValue).join(', ')}])`;
  }
  if (
    val &&
    typeof val === 'object' &&
    !Array.isArray(val) &&
    (val as Record<string, unknown>)['__openuiComputed'] === true
  ) {
    const comp = val as { fn: string; args: readonly unknown[] };
    return `${comp.fn}(${comp.args.map(serializeArgValue).join(', ')})`;
  }
  if (
    val &&
    typeof val === 'object' &&
    !Array.isArray(val) &&
    (val as Record<string, unknown>)['__openuiAction'] === true
  ) {
    const inv = val as { action: string; args: readonly unknown[] };
    return `${inv.action}(${inv.args.map((a) => JSON.stringify(a)).join(', ')})`;
  }
  if (Array.isArray(val)) {
    return `[${val.map(serializeArgValue).join(', ')}]`;
  }
  return JSON.stringify(val);
}

function formatCall(lhs: string, callee: string, args: readonly unknown[]): string {
  return `${lhs} = ${callee}(${args.map(serializeArgValue).join(', ')})`;
}

/**
 * Repairs common streaming OpenUI LLM generation faults line-by-line while preserving
 * all valid declarations so a single malformed prop or missing `root` never blanks the canvas.
 */
export function sanitizeOpenUIProgramLines(
  rawInput: string,
  options: { readonly catalog: SurfaceCatalog; readonly defaultTitle?: string },
): SanitizedOpenUIProgramResult {
  const issues: OpenUISanitizerIssue[] = [];
  const signatures = createCompactOpenUISignatureManifest(options.catalog);
  const sigByOpenUi = new Map<string, CompactWidgetSignature>(signatures.map((s) => [s.openUiName, s]));

  const strippedLines: string[] = [];
  for (const line of rawInput.split(/\r?\n/u)) {
    if (FENCE_WRAPPER_RE.test(line)) {
      issues.push({ kind: 'stripped_fence', detail: `Removed Markdown fence line "${line.trim()}"` });
      continue;
    }
    strippedLines.push(line);
  }

  const TOP_LEVEL_DECL_RE = /^\s*(?:root|\$?[A-Za-z_][A-Za-z0-9_]*)\s*=\s*[A-Z][A-Za-z0-9]*\s*\(/u;
  const allStatements: string[] = [];
  let chunkLines: string[] = [];

  const flushChunk = (isFinal: boolean): void => {
    if (chunkLines.length === 0) return;
    const split = splitBalancedOpenUIStatements(chunkLines.join('\n'));
    allStatements.push(...split.completed);
    if (split.pendingBuffer.trim()) {
      issues.push({
        kind: 'quarantined_line',
        detail: `Quarantined ${isFinal ? 'truncated trailing' : 'unbalanced mid-stream'} fragment: "${split.pendingBuffer.slice(0, 48)}"`,
      });
    }
    chunkLines = [];
  };

  for (const line of strippedLines) {
    if (chunkLines.length > 0 && TOP_LEVEL_DECL_RE.test(line)) {
      const probe = splitBalancedOpenUIStatements(chunkLines.join('\n'));
      if (probe.pendingBuffer.trim()) {
        flushChunk(false);
      }
    }
    chunkLines.push(line);
  }
  flushChunk(true);

  const parsedEntries: Array<{ lhs: string; callee: string; args: unknown[] }> = [];
  const definedSources = new Set<string>();
  const definedWidgets = new Set<string>();
  let rootIndex = -1;

  for (const stmtText of allStatements) {
    let parsed: { lhs: string; callee: string; args: readonly unknown[] };
    try {
      parsed = parseOpenUIStatement(stmtText);
    } catch {
      issues.push({
        kind: 'quarantined_line',
        detail: `Quarantined unparseable statement: "${stmtText.slice(0, 60)}"`,
      });
      continue;
    }

    const mutableArgs = [...parsed.args];

    if (parsed.lhs === 'root' && parsed.callee === 'Surface') {
      rootIndex = parsedEntries.length;
      parsedEntries.push({ lhs: parsed.lhs, callee: parsed.callee, args: mutableArgs });
      continue;
    }

    if (parsed.callee === 'Source' || parsed.callee === 'Query') {
      definedSources.add(parsed.lhs);
      parsedEntries.push({ lhs: parsed.lhs, callee: parsed.callee, args: mutableArgs });
      continue;
    }

    if (parsed.lhs.startsWith('$') || NON_WIDGET_HELPERS.has(parsed.callee)) {
      parsedEntries.push({ lhs: parsed.lhs, callee: parsed.callee, args: mutableArgs });
      continue;
    }

    if (OPENUI_CONTROL_MACROS.has(parsed.callee)) {
      definedWidgets.add(parsed.lhs);
      parsedEntries.push({ lhs: parsed.lhs, callee: parsed.callee, args: mutableArgs });
      continue;
    }

    const sig = resolveOpenUIWidgetSignature(sigByOpenUi, parsed.callee);
    if (!sig) {
      issues.push({
        kind: 'quarantined_line',
        detail: `Quarantined unknown component "${parsed.callee}" on "${parsed.lhs}"`,
      });
      continue;
    }

    // Clamp trailing integer columnSpan into 1..12 when out of bounds (e.g. 16 or 0)
    const prevArg = mutableArgs.length >= 2 ? mutableArgs[mutableArgs.length - 2] : undefined;
    const precededBySourcePointer =
      prevArg === null ||
      (typeof prevArg === 'string' && /^[A-Za-z_][A-Za-z0-9_-]*:\//u.test(prevArg.trim())) ||
      (Boolean(prevArg) && typeof prevArg === 'object' && !Array.isArray(prevArg) && 'sourceId' in (prevArg as Record<string, unknown>));
    if (mutableArgs.length > sig.positionalProps.length + 1 || precededBySourcePointer) {
      const lastIdx = mutableArgs.length - 1;
      const lastVal = mutableArgs[lastIdx];
      if (typeof lastVal === 'number' && (lastVal < 1 || lastVal > 12 || !Number.isInteger(lastVal))) {
        const clamped = Math.max(1, Math.min(12, Math.round(lastVal)));
        mutableArgs[lastIdx] = clamped;
        issues.push({
          kind: 'coerced_enum_or_span',
          detail: `Clamped ${parsed.callee} columnSpan ${lastVal} -> ${clamped}`,
        });
      }
    }

    // Fuzzy-normalize positional enum arguments (skipping objects in legacy 4-arg mode)
    const secondArg = mutableArgs[1];
    const isObjectMode = Boolean(secondArg && typeof secondArg === 'object' && !Array.isArray(secondArg));
    if (!isObjectMode) {
      const originalFormatRaw = typeof mutableArgs[2] === 'string' ? mutableArgs[2].trim().toLowerCase() : '';
      sig.positionalProps.forEach((propSpec, propIdx) => {
        const argSlot = propIdx + 1;
        const val = mutableArgs[argSlot];
        if (typeof val !== 'string') return;
        const allowedEnums = parseEnumOptionsFromTypeHint(propSpec.typeHint);
        if (allowedEnums.length === 0) return;
        const coerced = matchEnumFuzzy(val, allowedEnums);
        if (coerced && coerced !== val) {
          mutableArgs[argSlot] = coerced;
          issues.push({
            kind: 'coerced_enum_or_span',
            detail: `Normalized ${parsed.callee}.${propSpec.name} "${val}" -> "${coerced}"`,
          });
        }
      });

      // Auto-supply ISO 4217 currency code when Metric format is "currency" and currency slot was omitted
      if (parsed.callee === 'Metric' && mutableArgs[2] === 'currency') {
        const candidateCurrency = mutableArgs[3];
        if (typeof candidateCurrency !== 'string' || !/^[A-Z]{3}$/u.test(candidateCurrency)) {
          const iso = originalFormatRaw === 'rmb' || originalFormatRaw === 'cny' || originalFormatRaw === '¥' ? 'CNY' : 'USD';
          mutableArgs.splice(3, 0, iso);
          issues.push({
            kind: 'coerced_enum_or_span',
            detail: `Inserted default ISO currency "${iso}" for currency Metric`,
          });
        }
      }

      // Coerce bare string field arrays ["id", "amount"] in ResourceTable into [{ field, label }]
      if (parsed.callee === 'ResourceTable' && Array.isArray(mutableArgs[2]) && mutableArgs[2].some((item) => typeof item === 'string')) {
        mutableArgs[2] = (mutableArgs[2] as unknown[]).map((col) =>
          typeof col === 'string' ? { field: col, label: col } : col,
        );
        issues.push({
          kind: 'coerced_enum_or_span',
          detail: 'Coerced ResourceTable string column list into { field, label } descriptors',
        });
      }
    } else if (secondArg && typeof secondArg === 'object' && !Array.isArray(secondArg)) {
      const patchedObj: Record<string, unknown> = { ...(secondArg as Record<string, unknown>) };
      let mutatedObj = false;
      for (const propSpec of sig.positionalProps) {
        const val = patchedObj[propSpec.name];
        if (typeof val !== 'string') continue;
        const allowedEnums = parseEnumOptionsFromTypeHint(propSpec.typeHint);
        if (allowedEnums.length === 0) continue;
        const coerced = matchEnumFuzzy(val, allowedEnums);
        if (coerced && coerced !== val) {
          patchedObj[propSpec.name] = coerced;
          mutatedObj = true;
          issues.push({
            kind: 'coerced_enum_or_span',
            detail: `Normalized ${parsed.callee}.${propSpec.name} "${val}" -> "${coerced}"`,
          });
        }
      }
      if (mutatedObj) mutableArgs[1] = patchedObj;
    }

    definedWidgets.add(parsed.lhs);
    parsedEntries.push({ lhs: parsed.lhs, callee: parsed.callee, args: mutableArgs });
  }

  if (rootIndex >= 0) {
    const rootEntry = parsedEntries[rootIndex];
    if (rootEntry) {
      const filterValidRefs = (rawArr: unknown, validSet: ReadonlySet<string>, label: string): Array<{ __ref: string }> => {
        if (!Array.isArray(rawArr)) return [...validSet].map((id) => ({ __ref: id }));
        const kept: Array<{ __ref: string }> = [];
        for (const item of rawArr) {
          if (item && typeof item === 'object' && '__ref' in (item as Record<string, unknown>)) {
            const refName = String((item as { __ref: unknown }).__ref);
            if (validSet.has(refName)) {
              kept.push({ __ref: refName });
            } else {
              issues.push({
                kind: 'pruned_dangling_ref',
                detail: `Pruned dangling ${label} reference "${refName}" from root`,
              });
            }
          }
        }
        return kept;
      };

      const surfaceId = typeof rootEntry.args[0] === 'string' && rootEntry.args[0].trim()
        ? rootEntry.args[0]
        : 'recovered_surface';
      const title = typeof rootEntry.args[1] === 'string' && rootEntry.args[1].trim()
        ? rootEntry.args[1]
        : (options.defaultTitle ?? 'Operational Surface');
      const cleanSources = filterValidRefs(rootEntry.args[2], definedSources, 'Source');
      const cleanWidgets = filterValidRefs(rootEntry.args[3], definedWidgets, 'Widget');
      const nextRootArgs: unknown[] = [surfaceId, title, cleanSources, cleanWidgets];
      if (rootEntry.args[4] === 'sm' || rootEntry.args[4] === 'md' || rootEntry.args[4] === 'lg') {
        nextRootArgs.push(rootEntry.args[4]);
      }
      rootEntry.args = nextRootArgs;
    }
  } else if (definedWidgets.size > 0 || definedSources.size > 0) {
    const synthSources = [...definedSources].map((id) => ({ __ref: id }));
    const synthWidgets = [...definedWidgets].map((id) => ({ __ref: id }));
    parsedEntries.unshift({
      lhs: 'root',
      callee: 'Surface',
      args: [
        'recovered_surface',
        options.defaultTitle ?? 'Operational Surface',
        synthSources,
        synthWidgets,
      ],
    });
    issues.push({
      kind: 'synthesized_root',
      detail: `Synthesized missing root = Surface(...) attaching ${synthSources.length} source(s) and ${synthWidgets.length} widget(s)`,
    });
  }

  return {
    program: parsedEntries.map((e) => formatCall(e.lhs, e.callee, e.args)).join('\n'),
    issues,
    hadRepairs: issues.length > 0,
  };
}

export interface OpenUISchemaCompatViolation {
  readonly openUiName: string;
  readonly kind: 'removed_component' | 'reordered_positional_arg' | 'removed_positional_arg' | 'new_required_arg';
  readonly message: string;
}

export interface OpenUISchemaCompatReport {
  readonly compatible: boolean;
  readonly violations: readonly OpenUISchemaCompatViolation[];
}

/**
 * Verifies that evolving widget schemas preserve OpenUI positional argument order so
 * persisted multi-turn transcripts never hydrate misaligned positional slots.
 * Rule: existing positional props must keep their exact index; newly added props must be
 * optional and appended after all baseline props.
 */
export function verifyOpenUISchemaBackwardCompat(
  baseline: readonly CompactWidgetSignature[],
  next: readonly CompactWidgetSignature[],
): OpenUISchemaCompatReport {
  const violations: OpenUISchemaCompatViolation[] = [];
  const nextByName = new Map(next.map((s) => [s.openUiName, s]));

  for (const baseSig of baseline) {
    const nextSig = nextByName.get(baseSig.openUiName);
    if (!nextSig) {
      violations.push({
        openUiName: baseSig.openUiName,
        kind: 'removed_component',
        message: `Component "${baseSig.openUiName}" was removed from catalog`,
      });
      continue;
    }

    for (let i = 0; i < baseSig.positionalProps.length; i += 1) {
      const baseProp = baseSig.positionalProps[i];
      const nextProp = nextSig.positionalProps[i];
      if (!baseProp) continue;
      if (!nextProp) {
        violations.push({
          openUiName: baseSig.openUiName,
          kind: 'removed_positional_arg',
          message: `Positional arg #${i + 1} "${baseProp.name}" on "${baseSig.openUiName}" was removed`,
        });
        continue;
      }
      if (nextProp.name !== baseProp.name) {
        violations.push({
          openUiName: baseSig.openUiName,
          kind: 'reordered_positional_arg',
          message: `Positional arg #${i + 1} on "${baseSig.openUiName}" changed from "${baseProp.name}" to "${nextProp.name}"`,
        });
      }
    }

    for (let j = baseSig.positionalProps.length; j < nextSig.positionalProps.length; j += 1) {
      const added = nextSig.positionalProps[j];
      if (added?.required) {
        violations.push({
          openUiName: baseSig.openUiName,
          kind: 'new_required_arg',
          message: `Appended positional arg #${j + 1} "${added.name}" on "${baseSig.openUiName}" must be optional`,
        });
      }
    }
  }

  return {
    compatible: violations.length === 0,
    violations,
  };
}
