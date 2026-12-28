<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ThanosCompactorDownsamplingRetentionPolicyInput, {
    DEFAULT_THANOS_COMPACTOR_DOWNSAMPLING_RETENTION_PRESETS,
    inspectThanosCompactorDownsamplingRetentionPolicySpec,
    type ThanosCompactorDownsamplingRetentionInspectResult,
    type ThanosCompactorDownsamplingRetentionPresetOption,
  } from '../ThanosCompactorDownsamplingRetentionPolicyInput.svelte';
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

  export interface ProFormThanosCompactorDownsamplingRetentionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly ThanosCompactorDownsamplingRetentionPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedRawBlocksOrDedupDisabled?: boolean | undefined;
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
      | ((thanosSpec: string, analysis: ThanosCompactorDownsamplingRetentionInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_THANOS_COMPACTOR_DOWNSAMPLING_RETENTION_PRESETS,
    placeholder,
    disallowUnboundedRawBlocksOrDedupDisabled = false,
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
  }: ProFormThanosCompactorDownsamplingRetentionPolicyProps = $props();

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

  const builtinThanosRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectThanosCompactorDownsamplingRetentionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Thanos Compactor downsampling retention policy spec.';
      }
      if (
        disallowUnboundedRawBlocksOrDedupDisabled &&
        res.posture === 'unbounded-raw-blocks-or-dedup-disabled-risk'
      ) {
        return 'Thanos policy rejects disabled vertical compaction deduplication, non-monotonic retention tiers, >60d raw retention, or single-worker compaction.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinThanosRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: ThanosCompactorDownsamplingRetentionInspectResult,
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
    <ThanosCompactorDownsamplingRetentionPolicyInput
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
