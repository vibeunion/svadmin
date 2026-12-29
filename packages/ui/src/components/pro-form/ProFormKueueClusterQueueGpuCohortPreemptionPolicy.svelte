<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KueueClusterQueueGpuCohortPreemptionPolicyInput, {
    DEFAULT_KUEUE_CLUSTER_QUEUE_GPU_COHORT_PREEMPTION_PRESETS,
    inspectKueueClusterQueueGpuCohortPreemptionPolicySpec,
    type KueueClusterQueueInspectResult,
    type KueueClusterQueuePresetOption,
  } from '../KueueClusterQueueGpuCohortPreemptionPolicyInput.svelte';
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

  export interface ProFormKueueClusterQueueGpuCohortPreemptionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KueueClusterQueuePresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedBorrowingOrMissingTasDeadlockRisk?: boolean | undefined;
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
      | ((spec: string, analysis: KueueClusterQueueInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'clusterQueueCohort=kueue-h200-training-prod; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KUEUE_CLUSTER_QUEUE_GPU_COHORT_PREEMPTION_PRESETS,
    placeholder,
    disallowUnboundedBorrowingOrMissingTasDeadlockRisk = false,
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
  }: ProFormKueueClusterQueueGpuCohortPreemptionPolicyProps = $props();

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
      const res = inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnboundedBorrowingOrMissingTasDeadlockRisk && res.posture === 'unbounded-borrowing-starvation-or-missing-tas-gang-deadlock-risk') {
        return 'Kueue ClusterQueue policy rejects disabled cohort reclamation, unbounded borrowing starvation, or missing TAS gang-scheduling topology isolation.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: KueueClusterQueueInspectResult): void {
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
    <KueueClusterQueueGpuCohortPreemptionPolicyInput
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
