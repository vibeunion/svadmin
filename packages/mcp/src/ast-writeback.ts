/**
 * `@svadmin/mcp` — GPUI 片段生成与基于 Acorn 的确定性 AST 回写工具。
 *
 * 在不依赖正则脆弱替换的前提下，定位资源定义对象字面量（支持纯 JS 对象与 `.svelte` `<script>` 内声明），
 * 通过 `acorn` 获取精确源码字符偏移并应用可逆、格式友好的增量补丁。
 */
import * as acorn from 'acorn';
import type { ResourcePatchAction } from '@svadmin/devtools';

export interface AstWritebackFieldSpec {
  readonly key: string;
  readonly label?: string;
  readonly type?: string;
  readonly required?: boolean;
}

export interface DeterministicAstPatchInput {
  readonly sourceCode: string;
  readonly resource: string;
  readonly action: ResourcePatchAction;
  readonly field?: string | undefined;
  readonly column?: string | undefined;
  readonly value?: unknown;
}

export interface DeterministicAstPatchResult {
  readonly applied: boolean;
  readonly patchedCode: string;
  readonly changeSummary: string;
  readonly editsCount: number;
  readonly reason?: string;
}

interface TextEdit {
  readonly start: number;
  readonly end: number;
  readonly replacement: string;
}

type AcornValueNode = acorn.Node & {
  type: string;
  properties?: AcornNode[];
  elements?: (AcornNode | null)[];
  value?: unknown;
  raw?: string;
};

type AcornNode = acorn.Node & {
  type: string;
  computed?: boolean;
  properties?: AcornNode[];
  elements?: (AcornNode | null)[];
  key?: AcornNode & { name?: string; value?: unknown };
  value?: AcornValueNode;
};

function applyEdits(source: string, edits: readonly TextEdit[]): string {
  const ordered = [...edits].sort((a, b) => b.start - a.start);
  let out = source;
  for (const edit of ordered) {
    out = out.slice(0, edit.start) + edit.replacement + out.slice(edit.end);
  }
  return out;
}

function getPropertyKeyName(prop: AcornNode): string | null {
  if (prop.type !== 'Property' || prop.computed === true || !prop.key) return null;
  if (prop.key.type === 'Identifier' && typeof prop.key.name === 'string') return prop.key.name;
  if (prop.key.type === 'Literal' && typeof prop.key.value === 'string') return prop.key.value;
  return null;
}

function findObjectProp(objNode: AcornNode, name: string): AcornNode | null {
  const props = objNode.properties ?? [];
  for (const prop of props) {
    if (getPropertyKeyName(prop) === name) return prop;
  }
  return null;
}

function collectBalancedObjectSpans(source: string): { readonly start: number; readonly end: number }[] {
  const spans: { readonly start: number; readonly end: number }[] = [];
  const braceStack: number[] = [];
  let quote: string | null = null;
  const templateBraceDepths: number[] = [];
  let escaped = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (quote === '`') {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '$' && source[i + 1] === '{') {
        templateBraceDepths.push(braceStack.length);
        braceStack.push(-1);
        quote = null;
        i += 1;
      } else if (ch === '`') {
        quote = null;
      }
      continue;
    }
    if (quote !== null) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '\'' || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') i += 1;
    } else if (ch === '/' && source[i + 1] === '*') {
      const endComment = source.indexOf('*/', i + 2);
      if (endComment < 0) break;
      i = endComment + 1;
    } else if (ch === '{') {
      braceStack.push(i);
    } else if (ch === '}') {
      const start = braceStack.pop();
      if (start === -1) {
        templateBraceDepths.pop();
        quote = '`';
      } else if (start !== undefined) {
        spans.push({ start, end: i + 1 });
      }
    }
  }
  return spans;
}

function findMatchingObjectLiteral(
  source: string,
  resourceName: string,
): { readonly start: number; readonly end: number; readonly node: AcornNode } | null {
  const spans = collectBalancedObjectSpans(source);
  for (const span of spans) {
    const slice = source.slice(span.start, span.end);
    if (!slice.includes(resourceName)) continue;
    try {
      const parsed = acorn.parse(`(${slice})`, {
        ecmaVersion: 'latest',
        sourceType: 'module',
      }) as unknown as { body: [{ expression: AcornNode }] };
      const expr = parsed.body[0]?.expression;
      if (expr && expr.type === 'ObjectExpression') {
        const nameProp = findObjectProp(expr, 'name');
        if (nameProp && !nameProp.computed && nameProp.value?.value === resourceName) {
          return { start: span.start, end: span.end, node: expr };
        }
      }
    } catch {
      // 跳过非 JS 表达式或包含 TS 类型语法的块，继续匹配其他候选对象
    }
  }
  return null;
}

function findFieldElement(
  arrayNode: { readonly elements?: readonly (AcornNode | null)[] },
  targetKey: string,
): AcornNode | null {
  const elements = arrayNode.elements ?? [];
  for (const el of elements) {
    if (!el || el.type !== 'ObjectExpression') continue;
    const keyProp = findObjectProp(el, 'key') ?? findObjectProp(el, 'field');
    if (keyProp?.value?.value === targetKey) {
      return el;
    }
  }
  return null;
}

function getArrayElementKey(el: AcornNode): string | null {
  if (el.type !== 'ObjectExpression') return null;
  const keyProp = findObjectProp(el, 'key') ?? findObjectProp(el, 'field');
  return typeof keyProp?.value?.value === 'string' ? keyProp.value.value : null;
}

function findTrailingCommaIndex(sourceSlice: string, start: number, end: number): number {
  for (let i = start; i < end; i += 1) {
    const ch = sourceSlice[i];
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') continue;
    if (ch === '/' && sourceSlice[i + 1] === '/') {
      while (i < end && sourceSlice[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && sourceSlice[i + 1] === '*') {
      const endComment = sourceSlice.indexOf('*/', i + 2);
      if (endComment < 0 || endComment >= end) return -1;
      i = endComment + 1;
      continue;
    }
    if (ch === ',') return i;
    break;
  }
  return -1;
}

function upsertPropertyEdit(
  objNode: AcornNode,
  offset: number,
  propName: string,
  serializedValue: string,
  sourceSlice: string,
): TextEdit {
  const existing = findObjectProp(objNode, propName);
  if (existing?.value) {
    return {
      start: offset + existing.value.start,
      end: offset + existing.value.end,
      replacement: serializedValue,
    };
  }
  const props = objNode.properties ?? [];
  const lastProp = props[props.length - 1];
  if (lastProp) {
    const commaIdx = findTrailingCommaIndex(sourceSlice, lastProp.end, objNode.end - 1);
    if (commaIdx >= 0) {
      return {
        start: offset + commaIdx + 1,
        end: offset + commaIdx + 1,
        replacement: ` ${propName}: ${serializedValue},`,
      };
    }
    return {
      start: offset + lastProp.end,
      end: offset + lastProp.end,
      replacement: `, ${propName}: ${serializedValue}`,
    };
  }
  return {
    start: offset + objNode.start + 1,
    end: offset + objNode.start + 1,
    replacement: ` ${propName}: ${serializedValue} `,
  };
}

function finalizeAstPatch(
  input: DeterministicAstPatchInput,
  matched: { readonly start: number; readonly end: number },
  edits: readonly TextEdit[],
  changeSummary: string,
): DeterministicAstPatchResult {
  const patchedCode = applyEdits(input.sourceCode, edits);
  const rawObj = input.sourceCode.slice(matched.start, matched.end);
  const relativeEdits = edits.map((edit) => ({
    start: edit.start - matched.start,
    end: edit.end - matched.start,
    replacement: edit.replacement,
  }));
  const patchedObj = applyEdits(rawObj, relativeEdits);
  try {
    acorn.parse(`(${patchedObj})`, { ecmaVersion: 'latest', sourceType: 'module' });
  } catch (err) {
    return {
      applied: false,
      patchedCode: input.sourceCode,
      changeSummary: 'Post-patch syntax check failed',
      editsCount: 0,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
  return {
    applied: true,
    patchedCode,
    changeSummary,
    editsCount: edits.length,
  };
}

const FORBIDDEN_AST_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

/**
 * 基于 `acorn` 对资源定义源码执行确定性 AST 字符偏移回写，并在提交前执行语法复检（Fail-Closed）。
 */
export function applyDeterministicResourceAstPatch(
  input: DeterministicAstPatchInput,
): DeterministicAstPatchResult {
  const matched = findMatchingObjectLiteral(input.sourceCode, input.resource);
  if (!matched) {
    return {
      applied: false,
      patchedCode: input.sourceCode,
      changeSummary: 'No parseable resource object literal found',
      editsCount: 0,
      reason: `Could not locate a JS-parseable object literal with name: "${input.resource}"`,
    };
  }

  // `acorn.parse('(' + slice + ')')` 的 node.start 比 slice 多 1（开括号）
  const baseOffset = matched.start - 1;
  const slice = `(${input.sourceCode.slice(matched.start, matched.end)})`;
  const edits: TextEdit[] = [];

  if (input.action === 'updatePageSize') {
    const pageSize = Number(input.value);
    if (!Number.isFinite(pageSize) || pageSize <= 0 || !Number.isInteger(pageSize)) {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Invalid pageSize value',
        editsCount: 0,
        reason: 'pageSize must be a positive integer',
      };
    }
    edits.push(upsertPropertyEdit(matched.node, baseOffset, 'pageSize', String(pageSize), slice));
    return finalizeAstPatch(input, matched, edits, `Updated ${input.resource}.pageSize to ${pageSize}`);
  }

  const listProp = findObjectProp(matched.node, 'fields') ?? findObjectProp(matched.node, 'columns');
  if (!listProp?.value || listProp.value.type !== 'ArrayExpression') {
    return {
      applied: false,
      patchedCode: input.sourceCode,
      changeSummary: 'Missing fields/columns array literal',
      editsCount: 0,
      reason: `Resource "${input.resource}" does not define a literal fields or columns array`,
    };
  }

  if (input.action === 'reorderColumns') {
    if (!Array.isArray(input.value) || !input.value.every((v): v is string => typeof v === 'string')) {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Invalid column order array',
        editsCount: 0,
        reason: 'reorderColumns expects value to be an array of field/column keys',
      };
    }
    const rawElements = listProp.value.elements ?? [];
    if (rawElements.some((el) => el === null || el.type === 'SpreadElement')) {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Unsafe array elements for reorder',
        editsCount: 0,
        reason: 'reorderColumns cannot reorder sparse arrays or arrays with spread elements',
      };
    }
    const elements = rawElements as AcornNode[];
    const buckets = new Map<string, string[]>();
    const extras: string[] = [];
    for (const el of elements) {
      const rawText = slice.slice(el.start, el.end);
      const key = getArrayElementKey(el);
      if (key !== null) {
        const list = buckets.get(key);
        if (list) list.push(rawText);
        else buckets.set(key, [rawText]);
      } else {
        extras.push(rawText);
      }
    }
    const reordered: string[] = [];
    const consumed = new Set<string>();
    for (const desired of input.value) {
      const rawList = buckets.get(desired);
      if (rawList && !consumed.has(desired)) {
        reordered.push(...rawList);
        consumed.add(desired);
      }
    }
    for (const [key, rawList] of buckets) {
      if (!consumed.has(key)) reordered.push(...rawList);
    }
    reordered.push(...extras);
    edits.push({
      start: baseOffset + listProp.value.start,
      end: baseOffset + listProp.value.end,
      replacement: `[${reordered.join(', ')}]`,
    });
    return finalizeAstPatch(input, matched, edits, `Reordered columns on ${input.resource}`);
  }

  const targetKey = input.column ?? input.field;
  if (!targetKey) {
    return {
      applied: false,
      patchedCode: input.sourceCode,
      changeSummary: 'Missing target field/column key',
      editsCount: 0,
      reason: `${input.action} requires field or column`,
    };
  }
  const fieldNode = findFieldElement(listProp.value, targetKey);
  if (!fieldNode) {
    return {
      applied: false,
      patchedCode: input.sourceCode,
      changeSummary: `Field "${targetKey}" not found`,
      editsCount: 0,
      reason: `Could not find field/column "${targetKey}" in ${input.resource}`,
    };
  }

  if (input.action === 'updateColumnTitle') {
    if (typeof input.value !== 'string') {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Invalid column title value',
        editsCount: 0,
        reason: 'updateColumnTitle requires a string value',
      };
    }
    const labelProp = findObjectProp(fieldNode, 'label') ? 'label' : findObjectProp(fieldNode, 'title') ? 'title' : 'label';
    edits.push(upsertPropertyEdit(fieldNode, baseOffset, labelProp, JSON.stringify(input.value), slice));
    return finalizeAstPatch(input, matched, edits, `Updated ${input.resource}.${targetKey} ${labelProp} to "${input.value}"`);
  }

  if (input.action === 'toggleColumnVisibility') {
    if (typeof input.value !== 'boolean') {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Invalid visibility value',
        editsCount: 0,
        reason: 'toggleColumnVisibility requires a boolean value',
      };
    }
    edits.push(upsertPropertyEdit(fieldNode, baseOffset, 'showInList', String(input.value), slice));
    return finalizeAstPatch(input, matched, edits, `Set ${input.resource}.${targetKey}.showInList = ${String(input.value)}`);
  }

  if (input.action === 'updateField') {
    if (typeof input.value === 'object' && input.value !== null && !Array.isArray(input.value)) {
      const entries = Object.entries(input.value as Record<string, unknown>);
      for (const [propKey, propVal] of entries) {
        if (
          FORBIDDEN_AST_KEYS.has(propKey) ||
          !/^[A-Za-z_$][A-Za-z0-9_$]*$/u.test(propKey) ||
          propVal === undefined
        ) {
          continue;
        }
        const serialized = JSON.stringify(propVal);
        if (serialized === undefined) continue;
        edits.push(upsertPropertyEdit(fieldNode, baseOffset, propKey, serialized, slice));
      }
      if (edits.length === 0) {
        return {
          applied: false,
          patchedCode: input.sourceCode,
          changeSummary: 'No valid properties in updateField',
          editsCount: 0,
          reason: 'updateField requires at least one valid non-reserved property',
        };
      }
    } else if (typeof input.value === 'string') {
      edits.push(upsertPropertyEdit(fieldNode, baseOffset, 'label', JSON.stringify(input.value), slice));
    } else {
      return {
        applied: false,
        patchedCode: input.sourceCode,
        changeSummary: 'Invalid updateField payload',
        editsCount: 0,
        reason: 'updateField expects a string label or plain object of field properties',
      };
    }
    return finalizeAstPatch(input, matched, edits, `Updated ${input.resource}.${targetKey} properties`);
  }

  return {
    applied: false,
    patchedCode: input.sourceCode,
    changeSummary: 'Unsupported action',
    editsCount: 0,
    reason: `Action "${String(input.action)}" is not supported by AST writeback`,
  };
}

function escapeScriptJson(value: unknown, space?: number): string {
  return JSON.stringify(value, null, space).replace(/<\/script/giu, '<\\/script');
}

/**
 * 为 `@svadmin/gpui` 生成零 DOM 依赖的 Svelte 5 桌面资源组件片段。
 */
export function renderGpuiResourceComponentSnippet(
  resourceName: string,
  fields: readonly AstWritebackFieldSpec[],
  options: { readonly label?: string; readonly idKey?: string } = {},
): string {
  const title = options.label ?? resourceName;
  const serializedFields = escapeScriptJson(
    fields.map((field) => ({
      key: field.key,
      label: field.label ?? field.key,
      type: field.type ?? 'text',
      ...(field.required !== undefined ? { required: field.required } : {}),
    })),
    2,
  );
  return `<script lang="ts">
  import { defineAdminConfig } from '@svadmin/core/kernel';
  import { GpuiAdminApp } from '@svadmin/gpui';
  import type { DataProvider } from '@svadmin/core/kernel';

  let { dataProvider }: { dataProvider: DataProvider } = $props();

  const config = defineAdminConfig({
    name: ${escapeScriptJson(title)},
    providers: { dataProvider },
    resources: [
      {
        name: ${escapeScriptJson(resourceName)},
        label: ${escapeScriptJson(title)},
        ${options.idKey && options.idKey !== 'id' ? `primaryKey: ${escapeScriptJson(options.idKey)},\n        ` : ''}fields: ${serializedFields.replaceAll('\n', '\n        ')},
      },
    ],
  });
</script>

<GpuiAdminApp {config} />
`;
}
