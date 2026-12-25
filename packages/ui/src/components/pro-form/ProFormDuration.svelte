<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import DurationInput, {
    DEFAULT_DURATION_PRESETS,
    type DurationPresetOption,
    type DurationUnit,
  } from '../DurationInput.svelte';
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

  export interface ProFormDurationProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: number | undefined;
    defaultUnit?: DurationUnit | undefined;
    minMs?: number | undefined;
    maxMs?: number | undefined;
    presets?: readonly DurationPresetOption[] | undefined;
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
    onchange?: ((milliseconds: number, canonical: string) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable(30_000),
    defaultUnit = 's',
    minMs,
    maxMs,
    presets = DEFAULT_DURATION_PRESETS,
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
  }: ProFormDurationProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentDurationMs = $derived<number>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : 30_000;
    })(),
  );

  function handleDurationChange(nextMs: number, canonical: string): void {
    value = nextMs;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextMs);
    onchange?.(nextMs, canonical);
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
  value={currentDurationMs}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <DurationInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentDurationMs}
      {defaultUnit}
      {...(minMs !== undefined ? { minMs } : {})}
      {...(maxMs !== undefined ? { maxMs } : {})}
      {presets}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Duration value'}
      onchange={handleDurationChange}
    />
  {/snippet}
</ProFormFieldShell>
