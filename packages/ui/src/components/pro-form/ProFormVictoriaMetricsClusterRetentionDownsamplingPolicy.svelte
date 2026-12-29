<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import VictoriaMetricsClusterRetentionDownsamplingPolicyInput, {
    DEFAULT_VICTORIAMETRICS_CLUSTER_RETENTION_DOWNSAMPLING_PRESETS,
    inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec,
    type VictoriaMetricsClusterRetentionDownsamplingInspectResult,
    type VictoriaMetricsClusterRetentionDownsamplingPresetOption,
  } from '../VictoriaMetricsClusterRetentionDownsamplingPolicyInput.svelte';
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

  export interface ProFormVictoriaMetricsClusterRetentionDownsamplingPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly VictoriaMetricsClusterRetentionDownsamplingPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowCardinalityOomOrDisabledDedup?: boolean | undefined;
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
          victoriametricsSpec: string,
          analysis: VictoriaMetricsClusterRetentionDownsamplingInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_VICTORIAMETRICS_CLUSTER_RETENTION_DOWNSAMPLING_PRESETS,
    placeholder,
    disallowCardinalityOomOrDisabledDedup = false,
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
  }: ProFormVictoriaMetricsClusterRetentionDownsamplingPolicyProps = $props();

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

  const builtinVictoriaMetricsRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid VictoriaMetrics cluster retention & downsampling policy spec.';
      }
      if (
        disallowCardinalityOomOrDisabledDedup &&
        res.posture === 'cardinality-oom-or-disabled-dedup-downsample-risk'
      ) {
        return 'VictoriaMetrics policy rejects disabled high-cardinality label drop, zero deduplication interval, inverted downsampling tiers, or >25M series per tenant.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinVictoriaMetricsRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: VictoriaMetricsClusterRetentionDownsamplingInspectResult,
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
    <VictoriaMetricsClusterRetentionDownsamplingPolicyInput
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
