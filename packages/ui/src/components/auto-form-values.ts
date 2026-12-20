import type { FieldDefinition } from '@svadmin/core';
import { schemaFormSnapshot } from './json-schema-form-state.js';

export type SchemaFormLayoutType =
  | 'Form'
  | 'ModalForm'
  | 'DrawerForm'
  | 'QueryFilter'
  | 'LightFilter'
  | 'StepsForm'
  | 'Embed';

const focusableFieldSelector = [
  'input:not([type="hidden"])',
  'textarea',
  'select',
  'button',
  '[tabindex]',
].join(', ');

const richTextFieldSelector = '[contenteditable="true"][role="textbox"]';

export function isActionableControl(element: HTMLElement): boolean {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (!(parent instanceof HTMLFieldSetElement) || !parent.disabled) continue;
    const legend = Array.from(parent.children).find((child) => child instanceof HTMLLegendElement);
    if (!legend?.contains(element)) return false;
  }
  return !element.hasAttribute('disabled')
    && !element.matches('input[type="hidden"]')
    && !element.matches(':disabled')
    && !element.closest('[hidden], [inert], [aria-disabled="true"]');
}

export function focusFirstActionableControl(
  field: Element,
  definition?: FieldDefinition,
  useRichText = true,
): boolean {
  if (useRichText && definition?.type === 'richtext') {
    const richText = field.querySelector<HTMLElement>(richTextFieldSelector);
    if (richText && isActionableControl(richText)) {
      richText.focus();
      if (document.activeElement === richText) return true;
    }
  }
  const candidates = field.querySelectorAll<HTMLElement>(focusableFieldSelector);
  for (const candidate of candidates) {
    if (!isActionableControl(candidate)) continue;
    candidate.focus();
    if (document.activeElement === candidate) return true;
  }
  return false;
}

export function scrollFieldIntoView(element: HTMLElement): void {
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

/** 回显阶段先按字段级 `convertValue` 处理，再执行表单级 `convertValues`。 */
export function applyConvertValues(
  fields: readonly FieldDefinition[],
  values: Record<string, unknown>,
  formConvert?: (values: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...values };
  for (const field of fields) {
    if (field.convertValue && Object.prototype.hasOwnProperty.call(next, field.key)) {
      next[field.key] = field.convertValue(next[field.key], next);
    }
  }
  return formConvert ? formConvert(next) : next;
}

export function isPlainTransformRecord(val: unknown): val is Record<string, unknown> {
  if (val === null || typeof val !== 'object' || Array.isArray(val)) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

export function applyFieldTransformResult(
  target: Record<string, unknown>,
  key: string,
  transformed: unknown,
): void {
  if (isPlainTransformRecord(transformed)) {
    Reflect.deleteProperty(target, key);
    Object.assign(target, transformed);
  } else {
    target[key] = transformed;
  }
}

/** 提交阶段先按字段级 `transform` 处理，再执行表单级 `transformValues`。 */
export function applyTransformValues(
  fields: readonly FieldDefinition[],
  values: Record<string, unknown>,
  formTransform?: (values: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...values };
  for (const field of fields) {
    if (field.transform && Object.prototype.hasOwnProperty.call(next, field.key)) {
      applyFieldTransformResult(next, field.key, field.transform(next[field.key], next));
    }
  }
  return formTransform ? formTransform(next) : next;
}

export function formLayoutStyle(labelWidth?: number | string, labelCol?: number): string | undefined {
  if (labelWidth !== undefined && labelWidth !== '') {
    const cssWidth = typeof labelWidth === 'number' ? `${labelWidth}px` : String(labelWidth);
    return `--svadmin-form-label-width:${cssWidth}`;
  }
  if (labelCol !== undefined && labelCol > 0 && labelCol <= 24) {
    const pct = Math.round((labelCol / 24) * 10000) / 100;
    return `--svadmin-form-label-width:${pct}%`;
  }
  return undefined;
}

export function buildFieldLabelMap(fields: readonly FieldDefinition[]): Record<string, string> {
  const labels: Record<string, string> = {};
  for (const field of fields) {
    labels[field.key] = field.label || field.key;
  }
  return labels;
}

/** 提取白名单字段的纯 JSON 隔离草稿快照（不暴露 form.values 内部引用）。 */
export function collectAllowlistedDraftSnapshot(
  draftFields: readonly string[] | undefined,
  formFields: readonly FieldDefinition[],
  values: Record<string, unknown>,
): Record<string, unknown> | undefined {
  if (!draftFields || draftFields.length === 0) return undefined;
  const allowlist = new Set(draftFields);
  const draft: Record<string, unknown> = {};
  for (const field of formFields) {
    if (!allowlist.has(field.key)) continue;
    if (!Object.prototype.hasOwnProperty.call(values, field.key)) continue;
    const value = values[field.key];
    if (value === undefined) continue;
    try {
      draft[field.key] = schemaFormSnapshot({ field: value })['field'];
    } catch {
      continue;
    }
  }
  return draft;
}

/** 校验并提取白名单恢复草稿；存在越界字段或空快照时返回 null。 */
export function parseAllowlistedDraftRestore(
  candidate: Record<string, unknown>,
  draftFields: readonly string[] | undefined,
  formFields: readonly FieldDefinition[],
): Record<string, unknown> | null {
  if (!draftFields || draftFields.length === 0) return null;
  let snapshot: Record<string, unknown>;
  try {
    snapshot = schemaFormSnapshot(candidate);
  } catch {
    return null;
  }
  const allowlist = new Set(draftFields);
  const editable = new Set(formFields.map((field) => field.key));
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(snapshot)) {
    if (!allowlist.has(key) || !editable.has(key)) return null;
    values[key] = value;
  }
  return Object.keys(values).length > 0 ? values : null;
}
