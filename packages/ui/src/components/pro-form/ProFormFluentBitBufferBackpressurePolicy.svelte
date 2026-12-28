<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import FluentBitBufferBackpressurePolicyInput, {
    DEFAULT_FLUENT_BIT_BUFFER_BACKPRESSURE_PRESETS,
    inspectFluentBitBufferBackpressurePolicySpec,
    type FluentBitBufferBackpressureInspectResult,
    type FluentBitBufferBackpressurePresetOption,
  } from '../FluentBitBufferBackpressurePolicyInput.svelte';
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

  export interface ProFormFluentBitBufferBackpressurePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluentBitBufferBackpressurePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowMemoryOnlyOrOomBackpressureRisk?: boolean | undefined;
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
    onchange?:
      | ((
          fluentBitSpec: string,
          analysis: FluentBitBufferBackpressureInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_FLUENT_BIT_BUFFER_BACKPRESSURE_PRESETS,
    placeholder,
    disallowMemoryOnlyOrOomBackpressureRisk = false,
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
  }: ProFormFluentBitBufferBackpressurePolicyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentSpec = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_SPEC;
    })(),
  );

  const builtinFluentBitRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectFluentBitBufferBackpressurePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Fluent Bit buffer backpressure policy spec.';
      }
      if (
        disallowMemoryOnlyOrOomBackpressureRisk &&
        res.posture === 'memory-only-drop-or-oom-backpressure-risk'
      ) {
        return 'Fluent Bit buffer policy rejects storageType=memory, >1024MB memBufLimitMb, or >512 storageMaxChunksUp.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinFluentBitRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: FluentBitBufferBackpressureInspectResult,
  ): void {
    value = nextSpec;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextSpec);
    onchange?.(nextSpec, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  rules={mergedRules}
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
  value={currentSpec}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <FluentBitBufferBackpressurePolicyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentSpec}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleSpecChange}
    />
  {/snippet}
</ProFormFieldShell>
