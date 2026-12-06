export type ValueEnumStatus = 'default' | 'processing' | 'success' | 'warning' | 'error';

export interface ValueEnumItem {
  text: string;
  status?: ValueEnumStatus | undefined;
  color?: string | undefined;
  disabled?: boolean | undefined;
}

export type ValueEnumMap = Record<string, ValueEnumItem | string>;

export interface NormalizedValueEnumEntry {
  value: string;
  text: string;
  status: ValueEnumStatus;
  color?: string | undefined;
  disabled?: boolean | undefined;
}

const VALID_STATUSES = new Set<ValueEnumStatus>([
  'default',
  'processing',
  'success',
  'warning',
  'error',
]);

/** 将声明式 valueEnum 归一化为标准条目字典。 */
export function normalizeValueEnum(
  valueEnum: ValueEnumMap | undefined,
): Record<string, NormalizedValueEnumEntry> {
  if (!valueEnum) return {};
  const result: Record<string, NormalizedValueEnumEntry> = {};
  for (const [key, raw] of Object.entries(valueEnum)) {
    if (typeof raw === 'string') {
      result[key] = { value: key, text: raw, status: 'default' };
    } else if (raw && typeof raw === 'object') {
      const status = raw.status && VALID_STATUSES.has(raw.status) ? raw.status : 'default';
      result[key] = {
        value: key,
        text: raw.text ?? key,
        status,
        ...(raw.color !== undefined ? { color: raw.color } : {}),
        ...(raw.disabled !== undefined ? { disabled: raw.disabled } : {}),
      };
    }
  }
  return result;
}

/** 按字段值解析对应的 valueEnum 条目（不存在时返回 undefined）。 */
export function resolveValueEnumEntry(
  valueEnum: ValueEnumMap | undefined,
  value: unknown,
): NormalizedValueEnumEntry | undefined {
  if (!valueEnum || value === undefined || value === null) return undefined;
  const key = String(value);
  const raw = valueEnum[key];
  if (raw === undefined) return undefined;
  if (typeof raw === 'string') {
    return { value: key, text: raw, status: 'default' };
  }
  const status = raw.status && VALID_STATUSES.has(raw.status) ? raw.status : 'default';
  return {
    value: key,
    text: raw.text ?? key,
    status,
    ...(raw.color !== undefined ? { color: raw.color } : {}),
    ...(raw.disabled !== undefined ? { disabled: raw.disabled } : {}),
  };
}

/** 将 valueEnum 转为 Select/Filter 通用的 `{ label, value, disabled? }` 选项列表。 */
export function valueEnumToOptions(
  valueEnum: ValueEnumMap | undefined,
): Array<{ label: string; value: string; disabled?: boolean }> {
  const normalized = normalizeValueEnum(valueEnum);
  return Object.values(normalized).map((entry) => ({
    label: entry.text,
    value: entry.value,
    ...(entry.disabled !== undefined ? { disabled: entry.disabled } : {}),
  }));
}
