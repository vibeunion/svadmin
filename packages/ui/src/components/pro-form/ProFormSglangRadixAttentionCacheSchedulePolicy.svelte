<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import SglangRadixAttentionCacheSchedulePolicyInput, {
    DEFAULT_SGLANG_RADIX_ATTENTION_CACHE_SCHEDULE_PRESETS,
    inspectSglangRadixAttentionCacheSchedulePolicySpec,
    type SglangRadixAttentionInspectResult,
    type SglangRadixAttentionPresetOption,
  } from '../SglangRadixAttentionCacheSchedulePolicyInput.svelte';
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

  export interface ProFormSglangRadixAttentionCacheSchedulePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly SglangRadixAttentionPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowAggressiveOomOrCrossTenantPrefixLeakRisk?: boolean | undefined;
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
      | ((spec: string, analysis: SglangRadixAttentionInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_SGLANG_RADIX_ATTENTION_CACHE_SCHEDULE_PRESETS,
    placeholder,
    disallowAggressiveOomOrCrossTenantPrefixLeakRisk = false,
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
  }: ProFormSglangRadixAttentionCacheSchedulePolicyProps = $props();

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
      const res = inspectSglangRadixAttentionCacheSchedulePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowAggressiveOomOrCrossTenantPrefixLeakRisk && res.posture === 'aggressive-schedule-oom-or-cross-tenant-prefix-leak-risk') {
        return 'SGLang policy rejects aggressive memory/conservativeness OOM or unnamespaced cross-tenant RadixAttention prefix leak risk.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: SglangRadixAttentionInspectResult): void {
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
    <SglangRadixAttentionCacheSchedulePolicyInput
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
