<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KvrocksRocksdbSlotMigrationCompactionPolicyInput, {
    DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS,
    inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec,
    type KvrocksRocksdbPolicyInspectResult,
    type KvrocksRocksdbPolicyPresetOption,
  } from '../KvrocksRocksdbSlotMigrationCompactionPolicyInput.svelte';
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

  export interface ProFormKvrocksRocksdbSlotMigrationCompactionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KvrocksRocksdbPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowL0WriteStallOrWalFullResyncRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: KvrocksRocksdbPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'clusterProfile=kvrocks-feature-store-prod; migrateBatchRateLimitMb=16; level0SlowdownWritesTrigger=20; level0StopWritesTrigger=40; blockCacheSizeMb=8192; enableBlobFiles=true; walTtlSeconds=10800; walSizeLimitMb=32768; deprecatedMigrateSpeedUsed=false';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS,
    placeholder,
    disallowL0WriteStallOrWalFullResyncRisk = false,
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
  }: ProFormKvrocksRocksdbSlotMigrationCompactionPolicyProps = $props();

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
      const res = inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowL0WriteStallOrWalFullResyncRisk && res.posture === 'l0-write-stall-deprecated-migrate-speed-or-wal-full-resync-risk') {
        return 'Apache Kvrocks policy rejects deprecated migrate-speed configs, L0 write-stall thresholds, or narrow WAL retention causing replica full-resync storms.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: KvrocksRocksdbPolicyInspectResult): void {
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
    <KvrocksRocksdbSlotMigrationCompactionPolicyInput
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
