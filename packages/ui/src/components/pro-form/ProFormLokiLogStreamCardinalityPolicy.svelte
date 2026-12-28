<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import LokiLogStreamCardinalityPolicyInput, {
    DEFAULT_LOKI_LOG_STREAM_CARDINALITY_PRESETS,
    inspectLokiLogStreamCardinalityPolicySpec,
    type LokiLogStreamCardinalityInspectResult,
    type LokiLogStreamCardinalityPresetOption,
  } from '../LokiLogStreamCardinalityPolicyInput.svelte';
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

  export interface ProFormLokiLogStreamCardinalityPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly LokiLogStreamCardinalityPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowStreamExplosionRisk?: boolean | undefined;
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
          lokiSpec: string,
          analysis: LokiLogStreamCardinalityInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'tenantId=prod-observability; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_LOKI_LOG_STREAM_CARDINALITY_PRESETS,
    placeholder,
    disallowStreamExplosionRisk = false,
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
  }: ProFormLokiLogStreamCardinalityPolicyProps = $props();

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

  const builtinLokiRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectLokiLogStreamCardinalityPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Loki log stream cardinality policy spec.';
      }
      if (
        disallowStreamExplosionRisk &&
        res.posture === 'stream-explosion-or-unbounded-label-oom-risk'
      ) {
        return 'Loki cardinality policy rejects >100k streams, >24 label names, or >128MB/s unthrottled tenant ingestion.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinLokiRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: LokiLogStreamCardinalityInspectResult,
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
    <LokiLogStreamCardinalityPolicyInput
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
