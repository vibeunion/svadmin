<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import TimezoneInput, {
    DEFAULT_IANA_TIMEZONE_PRESETS,
    type TimezonePresetOption,
    type TimezoneValidationResult,
  } from '../TimezoneInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormTimezoneProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly TimezonePresetOption[] | undefined;
    referenceDateMs?: number | undefined;
    placeholder?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((zone: string, validation: TimezoneValidationResult) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('Asia/Singapore'),
    presets = DEFAULT_IANA_TIMEZONE_PRESETS,
    referenceDateMs = 1_735_689_600_000,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormTimezoneProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentZone = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'Asia/Singapore';
    })(),
  );

  function handleTimezoneChange(nextZone: string, validation: TimezoneValidationResult): void {
    value = nextZone;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextZone);
    onchange?.(nextZone, validation);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentZone}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <TimezoneInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentZone}
      {presets}
      {referenceDateMs}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'IANA timezone identifier'}
      onchange={handleTimezoneChange}
    />
  {/snippet}
</ProFormFieldShell>
