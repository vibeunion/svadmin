<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CrossplaneCompositionFunctionRevisionDriftPolicyInput, {
    DEFAULT_CROSSPLANE_COMPOSITION_FUNCTION_REVISION_DRIFT_PRESETS,
    inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec,
    type CrossplaneCompositionPolicyInspectResult,
    type CrossplaneCompositionPolicyPresetOption,
  } from '../CrossplaneCompositionFunctionRevisionDriftPolicyInput.svelte';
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

  export interface ProFormCrossplaneCompositionFunctionRevisionDriftPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CrossplaneCompositionPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowOrphanOverrideOrEmptyManagementPauseRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: CrossplaneCompositionPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'compositionPipelineProfile=aws_rds_aurora_pipeline; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update; deletionPolicy=Orphan; hasInitProviderBlock=true; maxReconcileRate=10; kubeClientQps=50; kubeClientBurst=100';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_CROSSPLANE_COMPOSITION_FUNCTION_REVISION_DRIFT_PRESETS,
    placeholder,
    disallowOrphanOverrideOrEmptyManagementPauseRisk = false,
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
  }: ProFormCrossplaneCompositionFunctionRevisionDriftPolicyProps = $props();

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
      const res = inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowOrphanOverrideOrEmptyManagementPauseRisk && res.posture === 'management-delete-overrides-orphan-or-empty-pause-risk') {
        return 'CNCF Crossplane v1.20/v2.0+ policy rejects Delete/* overriding deletionPolicy=Orphan, LateInitialize+initProvider clash, or paused empty managementPolicies.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: CrossplaneCompositionPolicyInspectResult): void {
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
    <CrossplaneCompositionFunctionRevisionDriftPolicyInput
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
