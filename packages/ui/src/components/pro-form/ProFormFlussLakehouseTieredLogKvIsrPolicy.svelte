<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import FlussLakehouseTieredLogKvIsrPolicyInput, {
    DEFAULT_FLUSS_LAKEHOUSE_TIERED_LOG_KV_ISR_PRESETS,
    inspectFlussLakehouseTieredLogKvIsrPolicySpec,
    type FlussLakehousePolicyInspectResult,
    type FlussLakehousePolicyPresetOption,
  } from '../FlussLakehouseTieredLogKvIsrPolicyInput.svelte';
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

  export interface ProFormFlussLakehouseTieredLogKvIsrPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly FlussLakehousePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowSingleReplicaOrUnboundedRocksdbFdRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: FlussLakehousePolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'tableLakehouseProfile=orders_rt_cdc_kv; replicationFactor=3; minInSyncReplicas=2; writerAcks=all; maxLagTimeSec=30; tieredLocalSegments=2; remoteLogTaskIntervalSec=60; datalakeFormat=paimon; datalakeFreshnessSec=180; rocksdbMaxOpenFiles=4096';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_FLUSS_LAKEHOUSE_TIERED_LOG_KV_ISR_PRESETS,
    placeholder,
    disallowSingleReplicaOrUnboundedRocksdbFdRisk = false,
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
  }: ProFormFlussLakehouseTieredLogKvIsrPolicyProps = $props();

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
      const res = inspectFlussLakehouseTieredLogKvIsrPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowSingleReplicaOrUnboundedRocksdbFdRisk && res.posture === 'single-replica-disabled-tiering-or-unbounded-rocksdb-fd-risk') {
        return 'Apache Fluss 1.0 policy rejects RF=1, acks=0, disabled remote tiering (0s), or unbounded RocksDB open files (-1).';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: FlussLakehousePolicyInspectResult): void {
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
    <FlussLakehouseTieredLogKvIsrPolicyInput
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
