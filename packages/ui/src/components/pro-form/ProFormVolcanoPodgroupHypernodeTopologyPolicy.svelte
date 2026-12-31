<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import VolcanoPodgroupHypernodeTopologyPolicyInput, {
    DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS,
    inspectVolcanoPodgroupHypernodeTopologyPolicySpec,
    type VolcanoHypernodePolicyInspectResult,
    type VolcanoHypernodePolicyPresetOption,
  } from '../VolcanoPodgroupHypernodeTopologyPolicyInput.svelte';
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

  export interface ProFormVolcanoPodgroupHypernodeTopologyPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly VolcanoHypernodePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowGangDeadlockOrPreemptionThrashRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: VolcanoHypernodePolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'queueProfile=volcano-llm-pretrain-h200; queuePluginMode=capacity; minMemberQuorum=16; guaranteeDeservedCapabilityOrdered=true; nonInterruptibleReclaimProtected=true; networkTopologyMode=hard; highestTierAllowed=1; binpackWithTopologyEnabled=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS,
    placeholder,
    disallowGangDeadlockOrPreemptionThrashRisk = false,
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
  }: ProFormVolcanoPodgroupHypernodeTopologyPolicyProps = $props();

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
      const res = inspectVolcanoPodgroupHypernodeTopologyPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowGangDeadlockOrPreemptionThrashRisk && res.posture === 'gang-deadlock-preemption-thrash-or-unbounded-tier-risk') {
        return 'CNCF Volcano policy rejects unordered queue quotas, disabled HyperNode network topology, or missing binpack co-scheduling.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: VolcanoHypernodePolicyInspectResult): void {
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
    <VolcanoPodgroupHypernodeTopologyPolicyInput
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
