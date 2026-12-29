<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import GatewayApiInferencePoolEppKvPolicyInput, {
    DEFAULT_GATEWAY_API_INFERENCE_POOL_EPP_KV_PRESETS,
    inspectGatewayApiInferencePoolEppKvPolicySpec,
    type GatewayApiInferencePoolInspectResult,
    type GatewayApiInferencePoolPresetOption,
  } from '../GatewayApiInferencePoolEppKvPolicyInput.svelte';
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

  export interface ProFormGatewayApiInferencePoolEppKvPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly GatewayApiInferencePoolPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowFailOpenEppOrLegacyInferenceModelMixRisk?: boolean | undefined;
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
      | ((spec: string, analysis: GatewayApiInferencePoolInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'inferencePoolProfile=gw-epp-llm-prod; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_GATEWAY_API_INFERENCE_POOL_EPP_KV_PRESETS,
    placeholder,
    disallowFailOpenEppOrLegacyInferenceModelMixRisk = false,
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
  }: ProFormGatewayApiInferencePoolEppKvPolicyProps = $props();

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
      const res = inspectGatewayApiInferencePoolEppKvPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowFailOpenEppOrLegacyInferenceModelMixRisk && res.posture === 'failopen-epp-shedding-or-legacy-inferencemodel-crd-mix-risk') {
        return 'Gateway API InferencePool policy rejects FailOpen EPP queue overload, negative priority tiers, or legacy InferenceModel CRD mixing.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: GatewayApiInferencePoolInspectResult): void {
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
    <GatewayApiInferencePoolEppKvPolicyInput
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
