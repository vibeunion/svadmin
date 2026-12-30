<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KueueMultiKueueTopologyAwareAdmissionPolicyInput, {
    DEFAULT_KUEUE_MULTIKUEUE_TOPOLOGY_AWARE_ADMISSION_PRESETS,
    inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec,
    type KueueMultiKueuePolicyInspectResult,
    type KueueMultiKueuePolicyPresetOption,
  } from '../KueueMultiKueueTopologyAwareAdmissionPolicyInput.svelte';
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

  export interface ProFormKueueMultiKueueTopologyAwareAdmissionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KueueMultiKueuePolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnvalidatedKubeConfigPathOrTasDeadlockRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: KueueMultiKueuePolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'clusterQueueProfile=mk-gpu-train-prod; dispatcherMode=Incremental; incrementalStepSize=3; kubeConfigLocationType=Secret; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=180; cve202610840RbacHardened=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_KUEUE_MULTIKUEUE_TOPOLOGY_AWARE_ADMISSION_PRESETS,
    placeholder,
    disallowUnvalidatedKubeConfigPathOrTasDeadlockRisk = false,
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
  }: ProFormKueueMultiKueueTopologyAwareAdmissionPolicyProps = $props();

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
      const res = inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnvalidatedKubeConfigPathOrTasDeadlockRisk && res.posture === 'unvalidated-kubeconfig-path-tas-deadlock-or-cve2026-10840-risk') {
        return 'Kueue MultiKueue policy rejects unvalidated kubeConfig Path, TAS 0s recovery deadlock, >1.5x manager quota oversubscription, or CVE-2026-10840 RBAC exposure.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: KueueMultiKueuePolicyInspectResult): void {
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
    <KueueMultiKueueTopologyAwareAdmissionPolicyInput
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
