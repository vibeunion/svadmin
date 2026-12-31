<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CassandraSaiUcsCompactionTombstonePolicyInput, {
    DEFAULT_CASSANDRA_SAI_UCS_COMPACTION_TOMBSTONE_PRESETS,
    inspectCassandraSaiUcsCompactionTombstonePolicySpec,
    type CassandraSaiUcsPolicyInspectResult,
    type CassandraSaiUcsPolicyPresetOption,
  } from '../CassandraSaiUcsCompactionTombstonePolicyInput.svelte';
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

  export interface ProFormCassandraSaiUcsCompactionTombstonePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CassandraSaiUcsPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnsafeExpirationOrTombstoneStormRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: CassandraSaiUcsPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'keyspaceTableProfile=payments_ks.ledger_events; ucsScalingParameters=T4; sstableGrowthLambda=0.333; baseShardCount=4; sstableFormat=bti; saiIndexesPerQueryWarnThreshold=32; saiIndexesPerQueryFailThreshold=64; tombstoneWarnThreshold=1000; tombstoneFailureThreshold=50000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_CASSANDRA_SAI_UCS_COMPACTION_TOMBSTONE_PRESETS,
    placeholder,
    disallowUnsafeExpirationOrTombstoneStormRisk = false,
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
  }: ProFormCassandraSaiUcsCompactionTombstonePolicyProps = $props();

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
      const res = inspectCassandraSaiUcsCompactionTombstonePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnsafeExpirationOrTombstoneStormRisk && res.posture === 'unsafe-sstable-expiration-tombstone-storm-or-unbounded-hints-risk') {
        return 'Apache Cassandra 5.0+ policy rejects unsafe aggressive SSTable expiration, excessive tombstone thresholds, or non-persistent hint windows.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: CassandraSaiUcsPolicyInspectResult): void {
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
    <CassandraSaiUcsCompactionTombstonePolicyInput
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
