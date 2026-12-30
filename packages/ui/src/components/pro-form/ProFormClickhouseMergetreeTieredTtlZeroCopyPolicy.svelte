<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ClickhouseMergetreeTieredTtlZeroCopyPolicyInput, {
    DEFAULT_CLICKHOUSE_MERGETREE_TIERED_TTL_ZERO_COPY_PRESETS,
    inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec,
    type ClickhouseMergetreeInspectResult,
    type ClickhouseMergetreePresetOption,
  } from '../ClickhouseMergetreeTieredTtlZeroCopyPolicyInput.svelte';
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

  export interface ProFormClickhouseMergetreeTieredTtlZeroCopyPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly ClickhouseMergetreePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowZeroCopyCorruptionOrUnisolatedRowPolicyRisk?: boolean | undefined;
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
      | ((spec: string, analysis: ClickhouseMergetreeInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'clusterStoragePolicy=ch-otel-nvme-s3-prod; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_CLICKHOUSE_MERGETREE_TIERED_TTL_ZERO_COPY_PRESETS,
    placeholder,
    disallowZeroCopyCorruptionOrUnisolatedRowPolicyRisk = false,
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
  }: ProFormClickhouseMergetreeTieredTtlZeroCopyPolicyProps = $props();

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

  const builtinPolicyRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowZeroCopyCorruptionOrUnisolatedRowPolicyRisk && res.posture === 's3-zero-copy-corruption-or-unisolated-tenant-row-policy-risk') {
        return 'ClickHouse policy rejects S3 zero-copy replication corruption risk or disabled multi-tenant row policy isolation.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: ClickhouseMergetreeInspectResult): void {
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
    <ClickhouseMergetreeTieredTtlZeroCopyPolicyInput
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
