import type { Component } from 'svelte';
import { valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
import { Type, type Static, type TObject, type TSchema } from 'typebox';
import { closeContractSchema, createExactSchemaValidator, type SafeSchema } from '@svadmin/core/schema';
import { definedOptions } from '@svadmin/core/options';
import ValidatedField from './ValidatedField.svelte';

export interface FieldDisplayProps {
  value: unknown;
  options?: { label: string; value: string | number }[] | undefined;
  valueEnum?: ValueEnumMap | undefined;
  resourceName?: string | undefined;
  fieldProps?: Record<string, unknown> | undefined;
}

export type FieldComponentMap = Readonly<Record<string, Component<FieldDisplayProps>>>;

import TextField from './fields/TextField.svelte';
import BooleanField from './fields/BooleanField.svelte';
import ImageField from './fields/ImageField.svelte';
import ImagesField from './fields/ImagesField.svelte';
import TagField from './fields/TagField.svelte';
import DateField from './fields/DateField.svelte';
import DateRangeField from './fields/DateRangeField.svelte';
import EmailField from './fields/EmailField.svelte';
import UrlField from './fields/UrlField.svelte';
import SelectField from './fields/SelectField.svelte';
import MultiSelectField from './fields/MultiSelectField.svelte';
import RelationField from './fields/RelationField.svelte';
import JsonField from './fields/JsonField.svelte';
import RichTextField from './fields/RichTextField.svelte';
import NumberField from './fields/NumberField.svelte';
import CurrencyField from './fields/CurrencyField.svelte';
import PhoneField from './fields/PhoneField.svelte';
import PercentField from './fields/PercentField.svelte';
import RatingField from './fields/RatingField.svelte';
import CodeField from './fields/CodeField.svelte';
import ColorField from './fields/ColorField.svelte';
import AvatarField from './fields/AvatarField.svelte';
import IndexField from './fields/IndexField.svelte';
import ProgressField from './fields/ProgressField.svelte';
import SecondField from './fields/SecondField.svelte';
import CopyField from './fields/CopyField.svelte';
import FileField from './fields/FileField.svelte';
import MarkdownField from './fields/MarkdownField.svelte';
import { jsonValueSchema } from './fields/json-value';
import PasswordField from './fields/PasswordField.svelte';
import ChoiceField from './fields/ChoiceField.svelte';
import DigitRangeField from './fields/DigitRangeField.svelte';

function validatedDisplay<S extends TObject>(
  schema: S,
  component: Component<NoInfer<Static<S>>>,
  project: (input: FieldDisplayProps) => unknown = input => ({ value: input.value }),
): Component<FieldDisplayProps> {
  const validator = createExactSchemaValidator(schema);
  const resolve = (input: FieldDisplayProps): { ok: true; props: Static<S> } | { ok: false } => {
    const props = project(input);
    return validator.Check(props) ? { ok: true, props } : { ok: false };
  };
  // The host owns the reactive validation; evaluating here would only check mount.
  return (internals, input) => ValidatedField(internals, { component, resolve, input });
}

const nullable = <S extends TSchema>(schema: S) => Type.Union([schema, Type.Null(), Type.Undefined()]);
/** TypeBox 1.x removed Type.Date; a Date instance is modelled with Unsafe plus a Refine guard. */
const dateType = Type.Refine(
  Type.Unsafe<globalThis.Date>({ type: 'Date' }),
  (value): value is globalThis.Date => value instanceof globalThis.Date && !Number.isNaN(value.getTime()),
  () => 'Expected Date',
);
const text = nullable(Type.String());
const numeric = nullable(Type.Number());
const scalar = nullable(Type.Union([Type.String(), Type.Number()]));
const date = nullable(Type.Union([Type.String(), Type.Number(), dateType]));
const dateProperty = Type.Optional(Type.Union([Type.String(), Type.Number(), dateType, Type.Null()]));
const choices = Type.Optional(Type.Array(Type.Object({
  label: Type.String(), value: Type.Union([Type.String(), Type.Number()]),
}, { additionalProperties: false })));
const props = <S extends TSchema>(value: S) => Type.Object({ value }, { additionalProperties: false });
const choiceProps = (input: FieldDisplayProps) => {
  const resolvedOptions = input.options && input.options.length > 0
    ? input.options
    : input.valueEnum
      ? valueEnumToOptions(input.valueEnum)
      : undefined;
  return definedOptions({
    value: input.value,
    options: resolvedOptions?.map(({ label, value }) => ({ label, value })),
  });
};
const textDisplay = validatedDisplay(props(text), TextField);
const multiChoiceDisplay = validatedDisplay(Type.Object({
  value: nullable(Type.Array(Type.Union([Type.String(), Type.Number()]))), options: choices,
}), MultiSelectField, choiceProps);
const treeChoiceDisplay = validatedDisplay(Type.Object({
  value: nullable(Type.Union([Type.String(), Type.Number(), Type.Array(Type.Union([Type.String(), Type.Number()]))])),
  options: choices,
}), ChoiceField, choiceProps);
const ratingDisplay = validatedDisplay(props(numeric), RatingField);

  const currencyDisplay = validatedDisplay(props(numeric), CurrencyField);
  const booleanDisplay = validatedDisplay(props(nullable(Type.Boolean())), BooleanField);
  const dateDisplay = validatedDisplay(props(date), DateField);
  const dateWeekDisplay = validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('week') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'week' }),
  );
  const dateMonthDisplay = validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('month') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'month' }),
  );
  const dateQuarterDisplay = validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('quarter') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'quarter' }),
  );
  const dateYearDisplay = validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('year') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'year' }),
  );
  const dateTimeDisplay = validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('datetime') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'datetime' }),
  );
  const dateRangeDisplay = validatedDisplay(props(nullable(Type.Union([
    Type.Tuple([date, date]),
    Type.Object({ start: dateProperty, end: dateProperty, from: dateProperty, to: dateProperty }, { additionalProperties: false }),
  ]))), DateRangeField);
  const dateTimeRangeDisplay = validatedDisplay(
    Type.Object({
      value: nullable(Type.Union([
        Type.Tuple([date, date]),
        Type.Object({ start: dateProperty, end: dateProperty, from: dateProperty, to: dateProperty }, { additionalProperties: false }),
      ])),
      format: Type.Literal('datetime'),
    }, { additionalProperties: false }),
    DateRangeField, input => ({ value: input.value, format: 'datetime' }),
  );
  const timeRangeDisplay = validatedDisplay(
    Type.Object({
      value: nullable(Type.Union([
        Type.Tuple([date, date]),
        Type.Object({ start: dateProperty, end: dateProperty, from: dateProperty, to: dateProperty }, { additionalProperties: false }),
      ])),
      format: Type.Literal('time'),
    }, { additionalProperties: false }),
    DateRangeField, input => ({ value: input.value, format: 'time' }),
  );
  const granularRangeDisplay = (format: 'week' | 'month' | 'quarter' | 'year') => validatedDisplay(
    Type.Object({
      value: nullable(Type.Union([
        Type.Tuple([date, date]),
        Type.Object({ start: dateProperty, end: dateProperty, from: dateProperty, to: dateProperty }, { additionalProperties: false }),
      ])),
      format: Type.Literal(format),
    }, { additionalProperties: false }),
    DateRangeField, input => ({ value: input.value, format }),
  );
  const selectDisplay = validatedDisplay(Type.Object({ value: scalar, options: choices }), SelectField, choiceProps);
  const checkboxDisplay = validatedDisplay(Type.Object({
    value: nullable(Type.Union([Type.Boolean(), Type.Array(Type.Union([Type.String(), Type.Number()]))])),
    options: choices,
  }, { additionalProperties: false }), (internals, input) => (
    Array.isArray(input.value)
      ? MultiSelectField(internals, { value: input.value, ...(input.options ? { options: input.options } : {}) })
      : BooleanField(internals, { value: typeof input.value === 'boolean' ? input.value : undefined })
  ), choiceProps);
  const optionDisplay = validatedDisplay(props(nullable(Type.String())), TextField, (input) => {
    if (Array.isArray(input.value)) {
      const labels = input.value.map((entry) => (
        entry !== null && typeof entry === 'object' && 'label' in entry
          ? String((entry as { label?: unknown }).label ?? '')
          : String(entry ?? '')
      )).filter(Boolean);
      return { value: labels.join(' ') || null };
    }
    if (input.value !== null && typeof input.value === 'object' && 'label' in input.value) {
      return { value: String((input.value as { label?: unknown }).label ?? '') || null };
    }
    if (input.options && input.options.length > 0 && (input.value == null || input.value === '')) {
      return { value: input.options.map((opt) => opt.label).join(' ') };
    }
    return { value: input.value == null || typeof input.value === 'object' ? null : String(input.value) };
  });

/** Every dynamic renderer validates its complete projected props before mounting. */
export const builtinDisplayComponents: FieldComponentMap
  & Readonly<Record<FieldDefinition['type'], Component<FieldDisplayProps>>> = Object.freeze({
  text: textDisplay,
  string: textDisplay,
  boolean: booleanDisplay,
  switch: booleanDisplay,
  checkbox: checkboxDisplay,
  option: optionDisplay,
  image: validatedDisplay(props(text), ImageField),
  images: validatedDisplay(props(nullable(Type.Array(Type.String()))), ImagesField),
  tags: validatedDisplay(props(nullable(Type.Union([Type.String(), Type.Array(Type.String())]))), TagField),
  date: dateDisplay,
  dateWeek: dateWeekDisplay,
  dateMonth: dateMonthDisplay,
  dateQuarter: dateQuarterDisplay,
  dateYear: dateYearDisplay,
  datetime: dateTimeDisplay,
  dateTime: dateTimeDisplay,
  time: validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('iso') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'iso' }),
  ),
  daterange: dateRangeDisplay,
  dateRange: dateRangeDisplay,
  dateTimeRange: dateTimeRangeDisplay,
  timeRange: timeRangeDisplay,
  dateWeekRange: granularRangeDisplay('week'),
  dateMonthRange: granularRangeDisplay('month'),
  dateQuarterRange: granularRangeDisplay('quarter'),
  dateYearRange: granularRangeDisplay('year'),
  email: validatedDisplay(props(text), EmailField),
  url: validatedDisplay(props(text), UrlField),
  select: selectDisplay,
  radio: selectDisplay,
  radioButton: selectDisplay,
  multiselect: multiChoiceDisplay,
  'checkbox-group': multiChoiceDisplay,
  'tree-select': treeChoiceDisplay,
  treeselect: treeChoiceDisplay,
  treeSelect: treeChoiceDisplay,
  cascader: multiChoiceDisplay,
  transfer: multiChoiceDisplay,
  relation: validatedDisplay(Type.Object({
    value: scalar, resourceName: Type.Optional(Type.String()),
  }), RelationField, input => definedOptions({ value: input.value, resourceName: input.resourceName })),
  json: validatedDisplay(props(nullable(jsonValueSchema)), JsonField),
  array: validatedDisplay(props(nullable(Type.Array(jsonValueSchema))), JsonField),
  color: validatedDisplay(props(text), ColorField),
  password: validatedDisplay(props(text), PasswordField),
  richtext: validatedDisplay(props(text), RichTextField),
  textarea: textDisplay,
  number: validatedDisplay(props(numeric), NumberField),
  currency: currencyDisplay,
  money: currencyDisplay,
  phone: validatedDisplay(props(scalar), PhoneField),
  percent: validatedDisplay(props(numeric), PercentField),
  rating: ratingDisplay,
  rate: ratingDisplay,
  code: validatedDisplay(props(nullable(jsonValueSchema)), CodeField),
  avatar: validatedDisplay(Type.Object({ src: text }), AvatarField, input => ({ src: input.value })),
  copy: validatedDisplay(props(scalar), CopyField),
  file: validatedDisplay(props(text), FileField),
  markdown: validatedDisplay(props(text), MarkdownField),
  digitRange: validatedDisplay(props(nullable(Type.Tuple([nullable(Type.Number()), nullable(Type.Number())]))), DigitRangeField),
  segmented: validatedDisplay(Type.Object({ value: scalar, options: choices }), SelectField, choiceProps),
  slider: validatedDisplay(props(numeric), NumberField),
  otp: textDisplay,
  fromNow: validatedDisplay(
    Type.Object({ value: date, format: Type.Literal('relative') }, { additionalProperties: false }),
    DateField, input => ({ value: input.value, format: 'relative' }),
  ),
  index: validatedDisplay(props(scalar), IndexField),
  indexBorder: validatedDisplay(
    Type.Object({ value: scalar, bordered: Type.Literal(true) }, { additionalProperties: false }),
    IndexField, input => ({ value: input.value, bordered: true }),
  ),
  progress: validatedDisplay(props(numeric), ProgressField),
  second: validatedDisplay(props(numeric), SecondField),
  jsonCode: validatedDisplay(props(nullable(jsonValueSchema)), CodeField),
});

const customDisplayComponents = new Map<string, Component<FieldDisplayProps>>();

/** Custom renderers receive only values proven by their closed schema. */
export function registerDisplayComponent<const S extends TSchema>(
  fieldType: string,
  schema: S & SafeSchema<S>,
  component: Component<{ value: Static<NoInfer<S>> }>,
): void {
  if (!fieldType.trim()) throw new TypeError('A field type is required');
  const validator = createExactSchemaValidator<S>(closeContractSchema<S>(schema));
  const resolve = (input: FieldDisplayProps): { ok: true; props: { value: Static<S> } } | { ok: false } => {
    const value = input.value;
    return validator.Check(value) ? { ok: true, props: { value } } : { ok: false };
  };
  customDisplayComponents.set(fieldType, (internals, input) => ValidatedField(internals, { component, resolve, input }));
}

/**
 * Get the display component for a field type.
 * Custom components take precedence over built-in ones.
 * Returns undefined if no component is registered for the type.
 */
export function getDisplayComponent(fieldType: string): Component<FieldDisplayProps> | undefined {
  return customDisplayComponents.get(fieldType)
    ?? (Object.hasOwn(builtinDisplayComponents, fieldType) ? builtinDisplayComponents[fieldType] : undefined);
}

/**
 * Check if a field type has a display component (custom or built-in).
 */
export function hasDisplayComponent(fieldType: string): boolean {
  return getDisplayComponent(fieldType) !== undefined;
}

export type RemoteFieldOption = { label: string; value: string | number; disabled?: boolean | undefined };
export type RemoteOptionsRequest = (params?: Record<string, unknown>) => Promise<readonly RemoteFieldOption[]>;

export function scheduleRemoteOptionsLoad(
  request: RemoteOptionsRequest | undefined,
  params: Record<string, unknown> | undefined,
  dependencies: readonly string[] | undefined,
  getDepValue: ((dep: string) => unknown) | undefined,
  debounceTime: number | undefined,
  onLoaded: (options: readonly RemoteFieldOption[]) => void,
  onClear?: () => void,
): () => void {
  if (!request) { onClear?.(); return () => {}; }
  let cancelled = false;
  const merged: Record<string, unknown> = { ...(params ?? {}) };
  if (dependencies && getDepValue) {
    for (const dep of dependencies) merged[dep] = getDepValue(dep);
  }
  const run = () => {
    void request(merged).then((res) => {
      if (!cancelled && Array.isArray(res)) onLoaded(res);
    }).catch(() => {});
  };
  const delay = Math.max(0, debounceTime ?? 0);
  if (delay === 0) { run(); return () => { cancelled = true; }; }
  const timer = setTimeout(run, delay);
  return () => { cancelled = true; clearTimeout(timer); };
}

export function normalizeValueType(valueType?: string): string {
  switch (valueType) {
    case 'treeSelect':
      return 'tree-select';
    case 'dateRange':
      return 'daterange';
    case 'dateTime':
      return 'datetime';
    case 'switch':
      return 'boolean';
    case 'digit':
      return 'number';
    default:
      return valueType ?? 'text';
  }
}
