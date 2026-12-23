export interface InputCountConfig {
  readonly show?: boolean | ((info: { value: string; count: number; maxLength?: number }) => string);
  readonly max?: number;
  readonly strategy?: (value: string) => number;
  readonly exceedFormatter?: (value: string, config: { max: number }) => string;
}

export interface MaxLengthConfig {
  readonly length: number;
  readonly errorOnly?: boolean;
}

export type MaxLengthProp = number | MaxLengthConfig;

export interface InputCountState {
  readonly count: number;
  readonly max: number | undefined;
  readonly exceeded: boolean;
  readonly errorOnly: boolean;
  readonly displayValue: string;
  readonly counterText: string;
  readonly nativeMaxLength: number | undefined;
}

const SegmenterCtor =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function' ? Intl.Segmenter : undefined;
const graphemeSegmenter = SegmenterCtor
  ? new SegmenterCtor(undefined, { granularity: 'grapheme' })
  : undefined;

export function countGraphemes(text: string): number {
  if (!text) return 0;
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text)).length;
  }
  return Array.from(text).length;
}

export function resolveInputCountState(
  rawValue: string | number | null | undefined,
  maxLengthProp?: MaxLengthProp,
  countConfig?: InputCountConfig,
): InputCountState {
  const initialValue = rawValue == null ? '' : String(rawValue);
  const maxLengthValue = typeof maxLengthProp === 'number' ? maxLengthProp : maxLengthProp?.length;
  const errorOnly =
    typeof maxLengthProp === 'object' && maxLengthProp !== null ? Boolean(maxLengthProp.errorOnly) : false;
  const max = countConfig?.max ?? maxLengthValue;
  const strategy = countConfig?.strategy ?? countGraphemes;
  let displayValue = initialValue;
  let count = strategy(initialValue);

  if (max !== undefined && count > max && !errorOnly && countConfig?.exceedFormatter) {
    displayValue = countConfig.exceedFormatter(initialValue, { max });
    count = strategy(displayValue);
  }

  const exceeded = max !== undefined && count > max;
  const nativeMaxLength = errorOnly ? undefined : (maxLengthValue ?? countConfig?.max);
  const show = countConfig?.show;
  const counterText =
    typeof show === 'function'
      ? show({
          value: displayValue,
          count,
          ...(max !== undefined ? { maxLength: max } : {}),
        })
      : max !== undefined
        ? `${count}/${max}`
        : String(count);

  return { count, max, exceeded, errorOnly, displayValue, counterText, nativeMaxLength };
}
