<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import RedpandaTieredStorageRackAwarenessPolicyInput, {
    DEFAULT_REDPANDA_TIERED_STORAGE_RACK_AWARENESS_PRESETS,
    inspectRedpandaTieredStorageRackAwarenessPolicySpec,
    type RedpandaTieredStorageInspectResult,
    type RedpandaTieredStoragePresetOption,
  } from '../RedpandaTieredStorageRackAwarenessPolicyInput.svelte';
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

  export interface ProFormRedpandaTieredStorageRackAwarenessPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly RedpandaTieredStoragePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowRackBlindOrRelaxedFsyncRisk?: boolean | undefined;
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
      | ((redpandaSpec: string, analysis: RedpandaTieredStorageInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'topicClusterProfile=rp-payments-ledger-prod; cloudStorageMode=read_write; replicationFactor=3; localCacheMaxPercent=70; uploadLagAlertSec=60; enforceRackAwareness=true; writeCachingMode=false';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_REDPANDA_TIERED_STORAGE_RACK_AWARENESS_PRESETS,
    placeholder,
    disallowRackBlindOrRelaxedFsyncRisk = false,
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
  }: ProFormRedpandaTieredStorageRackAwarenessPolicyProps = $props();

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
      const res = inspectRedpandaTieredStorageRackAwarenessPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (
        disallowRackBlindOrRelaxedFsyncRisk &&
        res.posture === 'rack-blind-or-relaxed-fsync-data-loss-risk'
      ) {
        return 'Redpanda Tiered Storage policy rejects disabled rack awareness, relaxed Raft write caching, local-only storage, or >90% NVMe cache cap.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: RedpandaTieredStorageInspectResult,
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
    <RedpandaTieredStorageRackAwarenessPolicyInput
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
