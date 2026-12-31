<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OpencostFocusIdleAllocationResolutionPolicyInput, {
    DEFAULT_OPENCOST_FOCUS_IDLE_ALLOCATION_RESOLUTION_PRESETS,
    inspectOpencostFocusIdleAllocationResolutionPolicySpec,
    type OpencostAllocationPolicyInspectResult,
    type OpencostAllocationPolicyPresetOption,
  } from '../OpencostFocusIdleAllocationResolutionPolicyInput.svelte';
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

  export interface ProFormOpencostFocusIdleAllocationResolutionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpencostAllocationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowCoarseResolutionOrGpuIdleBleedRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: OpencostAllocationPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'clusterBillingProfile=prod_ai_eks_focus; scrapeResolution=1m; includeIdle=true; shareIdle=true; idleByNode=true; gpuHeterogeneousNodes=true; cloudCostFocusReconciliation=true; maxLabelAggregationKeys=4; carbonEstimatesEnabled=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_OPENCOST_FOCUS_IDLE_ALLOCATION_RESOLUTION_PRESETS,
    placeholder,
    disallowCoarseResolutionOrGpuIdleBleedRisk = false,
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
  }: ProFormOpencostFocusIdleAllocationResolutionPolicyProps = $props();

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
      const res = inspectOpencostFocusIdleAllocationResolutionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowCoarseResolutionOrGpuIdleBleedRisk && res.posture === 'coarse-resolution-short-pod-skew-or-cluster-gpu-idle-bleed-risk') {
        return 'CNCF OpenCost v1.114+ policy rejects coarse 15m/30m scrape resolution, cluster-wide GPU idle cost bleed, or high-cardinality label dimensions.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: OpencostAllocationPolicyInspectResult): void {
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
    <OpencostFocusIdleAllocationResolutionPolicyInput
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
