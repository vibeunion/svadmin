<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import FluidDatasetTieredCacheFuseRecoveryPolicyInput, {
    DEFAULT_FLUID_DATASET_TIERED_CACHE_FUSE_RECOVERY_PRESETS,
    inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec,
    type FluidDatasetPolicyInspectResult,
    type FluidDatasetPolicyPresetOption,
  } from '../FluidDatasetTieredCacheFuseRecoveryPolicyInput.svelte';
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

  export interface ProFormFluidDatasetTieredCacheFuseRecoveryPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly FluidDatasetPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowShmOomOrDisabledFuseRecoveryRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: FluidDatasetPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'datasetRuntimeProfile=llm_weights_s3_alluxio; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=32; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_FLUID_DATASET_TIERED_CACHE_FUSE_RECOVERY_PRESETS,
    placeholder,
    disallowShmOomOrDisabledFuseRecoveryRisk = false,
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
  }: ProFormFluidDatasetTieredCacheFuseRecoveryPolicyProps = $props();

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
      const res = inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowShmOomOrDisabledFuseRecoveryRisk && res.posture === 'shm-oom-headroom-breach-or-disabled-fuse-recovery-risk') {
        return 'CNCF Fluid v1.0+ policy rejects tight /dev/shm headroom near container limit or disabled CSI FUSE self-healing.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: FluidDatasetPolicyInspectResult): void {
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
    <FluidDatasetTieredCacheFuseRecoveryPolicyInput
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
