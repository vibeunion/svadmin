<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KarpenterNodepoolConsolidationPolicyInput, {
    DEFAULT_KARPENTER_NODEPOOL_CONSOLIDATION_PRESETS,
    inspectKarpenterNodepoolConsolidationPolicySpec,
    type KarpenterNodepoolConsolidationInspectResult,
    type KarpenterNodepoolConsolidationPresetOption,
  } from '../KarpenterNodepoolConsolidationPolicyInput.svelte';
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

  export interface ProFormKarpenterNodepoolConsolidationPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KarpenterNodepoolConsolidationPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedChurnOrDisabledConsolidation?: boolean | undefined;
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
      | ((karpenterSpec: string, analysis: KarpenterNodepoolConsolidationInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KARPENTER_NODEPOOL_CONSOLIDATION_PRESETS,
    placeholder,
    disallowUnboundedChurnOrDisabledConsolidation = false,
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
  }: ProFormKarpenterNodepoolConsolidationPolicyProps = $props();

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

  const builtinKarpenterRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectKarpenterNodepoolConsolidationPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Karpenter NodePool consolidation policy spec.';
      }
      if (
        disallowUnboundedChurnOrDisabledConsolidation &&
        res.posture === 'unbounded-churn-or-disabled-consolidation-risk'
      ) {
        return 'Karpenter policy rejects consolidationPolicy=Never, missing Spot-to-OnDemand fallback, disabled PDB enforcement, or >35% node disruption budget.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinKarpenterRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: KarpenterNodepoolConsolidationInspectResult,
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
    <KarpenterNodepoolConsolidationPolicyInput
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
