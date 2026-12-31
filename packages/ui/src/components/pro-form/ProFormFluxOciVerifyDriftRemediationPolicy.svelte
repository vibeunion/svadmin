<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import FluxOciVerifyDriftRemediationPolicyInput, {
    DEFAULT_FLUX_OCI_VERIFY_DRIFT_REMEDIATION_PRESETS,
    inspectFluxOciVerifyDriftRemediationPolicySpec,
    type FluxOciVerifyPolicyInspectResult,
    type FluxOciVerifyPolicyPresetOption,
  } from '../FluxOciVerifyDriftRemediationPolicyInput.svelte';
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

  export interface ProFormFluxOciVerifyDriftRemediationPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluxOciVerifyPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnverifiedOciForceRecreateOrCve202647680Risk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: FluxOciVerifyPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'reconciliationProfile=flux-prod-clusters; ociVerifyProvider=cosign; trustedRootPinned=true; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=enabled; upgradeRemediationRetries=3; kustomizeConcurrentWorkers=8; sourceControllerCve202647680Patched=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_FLUX_OCI_VERIFY_DRIFT_REMEDIATION_PRESETS,
    placeholder,
    disallowUnverifiedOciForceRecreateOrCve202647680Risk = false,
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
  }: ProFormFluxOciVerifyDriftRemediationPolicyProps = $props();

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
      const res = inspectFluxOciVerifyDriftRemediationPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnverifiedOciForceRecreateOrCve202647680Risk && res.posture === 'unverified-oci-unprotected-prune-force-or-cve2026-47680-risk') {
        return 'Flux CD policy rejects unverified OCI artifacts, global spec.force=true recreation, unprotected stateful spec.prune=true, >=20 kustomize workers, or unpatched CVE-2026-47680.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: FluxOciVerifyPolicyInspectResult): void {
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
    <FluxOciVerifyDriftRemediationPolicyInput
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
