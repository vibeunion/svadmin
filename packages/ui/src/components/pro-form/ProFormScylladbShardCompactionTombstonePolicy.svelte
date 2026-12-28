<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ScylladbShardCompactionTombstonePolicyInput, {
    DEFAULT_SCYLLADB_SHARD_COMPACTION_TOMBSTONE_PRESETS,
    inspectScylladbShardCompactionTombstonePolicySpec,
    type ScylladbShardCompactionTombstoneInspectResult,
    type ScylladbShardCompactionTombstonePresetOption,
  } from '../ScylladbShardCompactionTombstonePolicyInput.svelte';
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

  export interface ProFormScylladbShardCompactionTombstonePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly ScylladbShardCompactionTombstonePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowTombstoneOomOrHotspotRisk?: boolean | undefined;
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
          scylladbSpec: string,
          analysis: ScylladbShardCompactionTombstoneInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_SCYLLADB_SHARD_COMPACTION_TOMBSTONE_PRESETS,
    placeholder,
    disallowTombstoneOomOrHotspotRisk = false,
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
  }: ProFormScylladbShardCompactionTombstonePolicyProps = $props();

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

  const builtinScylladbRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectScylladbShardCompactionTombstonePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid ScyllaDB shard compaction & tombstone policy spec.';
      }
      if (
        disallowTombstoneOomOrHotspotRisk &&
        res.posture === 'tombstone-oom-or-shard-hotspot-risk'
      ) {
        return 'ScyllaDB shard policy rejects >100k tombstone thresholds, >64 per-shard SSTables, or <24h gcGraceSeconds.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinScylladbRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: ScylladbShardCompactionTombstoneInspectResult,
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
    <ScylladbShardCompactionTombstonePolicyInput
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
