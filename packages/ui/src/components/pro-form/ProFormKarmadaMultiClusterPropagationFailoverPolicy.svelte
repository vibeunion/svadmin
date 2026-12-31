<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KarmadaMultiClusterPropagationFailoverPolicyInput, {
    DEFAULT_KARMADA_MULTI_CLUSTER_PROPAGATION_FAILOVER_PRESETS,
    inspectKarmadaMultiClusterPropagationFailoverPolicySpec,
    type KarmadaPropagationPolicyInspectResult,
    type KarmadaPropagationPolicyPresetOption,
  } from '../KarmadaMultiClusterPropagationFailoverPolicyInput.svelte';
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

  export interface ProFormKarmadaMultiClusterPropagationFailoverPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KarmadaPropagationPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowImmediatePurgeSplitBrainOrUnpreservedStatefulRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: KarmadaPropagationPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'propagationProfile=karmada-multicluster-prod; purgeMode=Gracefully; gracePeriodSeconds=300; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=true; minAvailableClusters=2; clusterTaintTolerationSec=120; conflictResolutionMode=Abort';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KARMADA_MULTI_CLUSTER_PROPAGATION_FAILOVER_PRESETS,
    placeholder,
    disallowImmediatePurgeSplitBrainOrUnpreservedStatefulRisk = false,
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
  }: ProFormKarmadaMultiClusterPropagationFailoverPolicyProps = $props();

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
      const res = inspectKarmadaMultiClusterPropagationFailoverPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowImmediatePurgeSplitBrainOrUnpreservedStatefulRisk && res.posture === 'immediate-purge-split-brain-or-unpreserved-stateful-risk') {
        return 'CNCF Karmada policy rejects purgeMode=Immediately split-brain eviction, preserveResourcesOnDeletion=false stateful data loss, or <15s failover grace windows.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: KarmadaPropagationPolicyInspectResult): void {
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
    <KarmadaMultiClusterPropagationFailoverPolicyInput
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
