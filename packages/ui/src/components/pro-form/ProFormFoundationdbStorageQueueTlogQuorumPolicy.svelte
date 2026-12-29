<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import FoundationdbStorageQueueTlogQuorumPolicyInput, {
    DEFAULT_FOUNDATIONDB_STORAGE_QUEUE_TLOG_QUORUM_PRESETS,
    inspectFoundationdbStorageQueueTlogQuorumPolicySpec,
    type FoundationdbStorageQueueTlogInspectResult,
    type FoundationdbStorageQueueTlogPresetOption,
  } from '../FoundationdbStorageQueueTlogQuorumPolicyInput.svelte';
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

  export interface ProFormFoundationdbStorageQueueTlogQuorumPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly FoundationdbStorageQueueTlogPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowSingleReplicaOrRatekeeperBypassDataLossRisk?: boolean | undefined;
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
      | ((fdbSpec: string, analysis: FoundationdbStorageQueueTlogInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'clusterProfile=fdb-prod-3hall-ledger; redundancyMode=three_data_hall; storageEngine=ssd_redwood_1; coordinatorsCount=5; tlogSpillPolicy=reference_spill_v2; storageHardLimitBytesMb=1536; enforceFiveSecondMvccRatekeeper=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_FOUNDATIONDB_STORAGE_QUEUE_TLOG_QUORUM_PRESETS,
    placeholder,
    disallowSingleReplicaOrRatekeeperBypassDataLossRisk = false,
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
  }: ProFormFoundationdbStorageQueueTlogQuorumPolicyProps = $props();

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
      const res = inspectFoundationdbStorageQueueTlogQuorumPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowSingleReplicaOrRatekeeperBypassDataLossRisk && res.posture === 'single-replica-or-ratekeeper-bypass-data-loss-risk') {
        return 'FoundationDB policy rejects single-replica durability, even coordinator quorum, or Ratekeeper 5s MVCC window bypass.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: FoundationdbStorageQueueTlogInspectResult): void {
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
    <FoundationdbStorageQueueTlogQuorumPolicyInput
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
