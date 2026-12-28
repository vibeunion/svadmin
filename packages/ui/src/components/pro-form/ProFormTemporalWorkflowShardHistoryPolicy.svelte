<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import TemporalWorkflowShardHistoryPolicyInput, {
    DEFAULT_TEMPORAL_WORKFLOW_SHARD_HISTORY_PRESETS,
    inspectTemporalWorkflowShardHistoryPolicySpec,
    type TemporalWorkflowShardHistoryInspectResult,
    type TemporalWorkflowShardHistoryPresetOption,
  } from '../TemporalWorkflowShardHistoryPolicyInput.svelte';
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

  export interface ProFormTemporalWorkflowShardHistoryPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly TemporalWorkflowShardHistoryPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedHistoryOrShardContentionRisk?: boolean | undefined;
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
      | ((temporalSpec: string, analysis: TemporalWorkflowShardHistoryInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_TEMPORAL_WORKFLOW_SHARD_HISTORY_PRESETS,
    placeholder,
    disallowUnboundedHistoryOrShardContentionRisk = false,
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
  }: ProFormTemporalWorkflowShardHistoryPolicyProps = $props();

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

  const builtinTemporalRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectTemporalWorkflowShardHistoryPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Temporal shard & history policy spec.';
      }
      if (
        disallowUnboundedHistoryOrShardContentionRisk &&
        res.posture === 'unbounded-history-or-low-shard-contention-risk'
      ) {
        return 'Temporal policy rejects continueAsNewEnforced=false, numHistoryShards<1024, maxHistoryEvents>35000, or >45s sticky timeout.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinTemporalRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: TemporalWorkflowShardHistoryInspectResult,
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
    <TemporalWorkflowShardHistoryPolicyInput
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
