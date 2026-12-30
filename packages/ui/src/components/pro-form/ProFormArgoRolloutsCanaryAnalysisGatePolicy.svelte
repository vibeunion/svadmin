<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ArgoRolloutsCanaryAnalysisGatePolicyInput, {
    DEFAULT_ARGO_ROLLOUTS_CANARY_ANALYSIS_GATE_PRESETS,
    inspectArgoRolloutsCanaryAnalysisGatePolicySpec,
    type ArgoRolloutsAnalysisInspectResult,
    type ArgoRolloutsAnalysisPresetOption,
  } from '../ArgoRolloutsCanaryAnalysisGatePolicyInput.svelte';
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

  export interface ProFormArgoRolloutsCanaryAnalysisGatePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly ArgoRolloutsAnalysisPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowAllSecretsExfiltrationOrUnguardedNanRisk?: boolean | undefined;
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
      | ((spec: string, analysis: ArgoRolloutsAnalysisInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'rolloutAnalysisProfile=argo-canary-gateway-slo-prod; metricProvider=prometheus; failureLimit=1; inconclusiveLimit=2; consecutiveSuccessLimit=3; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_ARGO_ROLLOUTS_CANARY_ANALYSIS_GATE_PRESETS,
    placeholder,
    disallowAllSecretsExfiltrationOrUnguardedNanRisk = false,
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
  }: ProFormArgoRolloutsCanaryAnalysisGatePolicyProps = $props();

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
      const res = inspectArgoRolloutsCanaryAnalysisGatePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowAllSecretsExfiltrationOrUnguardedNanRisk && res.posture === 'allsecrets-exfiltration-unguarded-nan-or-disabled-rollback-risk') {
        return 'Argo Rollouts canary analysis policy rejects AllSecrets cross-tenant exposure, unguarded NaN/Inf/empty results, or disabled rollback gates.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: ArgoRolloutsAnalysisInspectResult): void {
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
    <ArgoRolloutsCanaryAnalysisGatePolicyInput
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
