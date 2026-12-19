import type { FieldDefinition, ResourceDefinition } from '@svadmin/core';

/**
 * 面向企业中后台的结构化提示词“词槽模式（Slot Mode）”契约与派生器。
 *
 * 直接从 `ResourceDefinition[]` 自动派生资源选择器、状态枚举筛选器、数值/文本参数词槽，
 * 避免操作员手写模糊自然语言导致模型幻觉资源名或枚举键。
 */

export type PromptSlotKind = 'select' | 'text' | 'number';

export interface PromptSlotOption {
  readonly label: string;
  readonly value: string;
}

export interface PromptSlotSchema {
  readonly key: string;
  readonly label: string;
  readonly kind: PromptSlotKind;
  readonly placeholder?: string;
  readonly options?: readonly PromptSlotOption[];
  readonly defaultValue?: string;
  readonly required?: boolean;
}

export type PromptSlotValues = Readonly<Record<string, string>>;

export interface DerivedResourceSlotPack {
  readonly slots: readonly PromptSlotSchema[];
  readonly initialValues: PromptSlotValues;
}

function normalizeFieldOptions(field: FieldDefinition): readonly PromptSlotOption[] {
  if (!Array.isArray(field.options)) return [];
  return field.options.map((opt) => ({
    label: opt.label,
    value: String(opt.value),
  }));
}

export function deriveResourcePromptSlots(
  resources: readonly ResourceDefinition[],
  activeResource?: string,
): DerivedResourceSlotPack {
  const slots: PromptSlotSchema[] = [];
  const initialValues: Record<string, string> = {};

  const intents: readonly PromptSlotOption[] = [
    { label: 'Inspect & Summarize', value: 'inspect' },
    { label: 'Filter & Diagnose', value: 'filter' },
    { label: 'Build Dashboard Surface', value: 'surface' },
    { label: 'Audit Anomalies', value: 'audit' },
  ];
  slots.push({
    key: 'intent',
    label: 'Intent',
    kind: 'select',
    options: intents,
    defaultValue: 'inspect',
  });
  initialValues['intent'] = 'inspect';

  if (resources.length > 0) {
    const resourceOptions: PromptSlotOption[] = resources.map((res) => ({
      label: res.label || res.name,
      value: res.name,
    }));
    const defaultRes = activeResource && resources.some((r) => r.name === activeResource)
      ? activeResource
      : (resources[0]?.name ?? '');
    slots.push({
      key: 'resource',
      label: 'Resource',
      kind: 'select',
      options: resourceOptions,
      defaultValue: defaultRes,
      required: true,
    });
    initialValues['resource'] = defaultRes;

    const targetRes = resources.find((r) => r.name === defaultRes) ?? resources[0];
    if (targetRes) {
      // 自动提取目标资源上的最多 2 个枚举/状态字段与 1 个优先可搜索/业务数值字段作为行内快捷词槽
      const selectFields = targetRes.fields
        .filter((f) => f.type === 'select' && Array.isArray(f.options) && f.options.length > 0)
        .slice(0, 2);
      for (const field of selectFields) {
        const opts: PromptSlotOption[] = [
          { label: 'Any', value: '' },
          ...normalizeFieldOptions(field),
        ];
        const slotKey = `field:${field.key}`;
        slots.push({
          key: slotKey,
          label: field.label || field.key,
          kind: 'select',
          options: opts,
          defaultValue: '',
        });
        initialValues[slotKey] = '';
      }

      const searchableOrNumeric =
        targetRes.fields.find((f) => f.searchable === true) ??
        targetRes.fields.find((f) => f.key !== 'id' && (f.type === 'number' || f.type === 'currency'));
      if (searchableOrNumeric) {
        const isNum = searchableOrNumeric.type === 'number' || searchableOrNumeric.type === 'currency';
        const slotKey = `query:${searchableOrNumeric.key}`;
        slots.push({
          key: slotKey,
          label: searchableOrNumeric.label || searchableOrNumeric.key,
          kind: isNum ? 'number' : 'text',
          placeholder: isNum ? 'Min value…' : `Filter ${searchableOrNumeric.key}…`,
          defaultValue: '',
        });
        initialValues[slotKey] = '';
      }
    }
  }

  return { slots, initialValues };
}

export interface CompiledSlotPrompt {
  readonly prompt: string;
  readonly activeSlots: Readonly<Record<string, string>>;
}

/**
 * 将结构化词槽状态与用户自由补充文本编译为无歧义的结构化指令，
 * 确保 `formatResult` 统一覆盖全部词槽类型。
 */
export function compilePromptFromSlots(
  slots: readonly PromptSlotSchema[],
  values: PromptSlotValues,
  freeText = '',
): CompiledSlotPrompt {
  const activeSlots: Record<string, string> = {};
  const parts: string[] = [];

  for (const slot of slots) {
    const raw = (values[slot.key] ?? slot.defaultValue ?? '').trim();
    if (!raw) continue;
    activeSlots[slot.key] = raw;
    if (slot.kind === 'select' && slot.options) {
      const matched = slot.options.find((opt) => opt.value === raw);
      parts.push(`[${slot.label}: ${matched ? `${matched.label} (${raw})` : raw}]`);
    } else {
      parts.push(`[${slot.label}: ${raw}]`);
    }
  }

  const trimmedFree = freeText.trim();
  const prefix = parts.join(' ');
  const prompt = prefix && trimmedFree
    ? `${prefix}\n${trimmedFree}`
    : (prefix || trimmedFree);

  return { prompt, activeSlots };
}
