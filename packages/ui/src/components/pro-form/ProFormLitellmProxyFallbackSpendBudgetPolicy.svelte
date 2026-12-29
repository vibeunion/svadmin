<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import LitellmProxyFallbackSpendBudgetPolicyInput, {
    DEFAULT_LITELLM_PROXY_FALLBACK_SPEND_BUDGET_PRESETS,
    inspectLitellmProxyFallbackSpendBudgetPolicySpec,
    type LitellmProxyFallbackSpendBudgetInspectResult,
    type LitellmProxyFallbackSpendBudgetPresetOption,
  } from '../LitellmProxyFallbackSpendBudgetPolicyInput.svelte';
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

  export interface ProFormLitellmProxyFallbackSpendBudgetPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly LitellmProxyFallbackSpendBudgetPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowRunawaySpendOrCacheBleed?: boolean | undefined;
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
      | ((litellmSpec: string, analysis: LitellmProxyFallbackSpendBudgetInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_LITELLM_PROXY_FALLBACK_SPEND_BUDGET_PRESETS,
    placeholder,
    disallowRunawaySpendOrCacheBleed = false,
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
  }: ProFormLitellmProxyFallbackSpendBudgetPolicyProps = $props();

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

  const builtinLitellmRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectLitellmProxyFallbackSpendBudgetPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid LiteLLM proxy fallback & spend-budget policy spec.';
      }
      if (
        disallowRunawaySpendOrCacheBleed &&
        res.posture === 'runaway-spend-retry-storm-or-cache-bleed-risk'
      ) {
        return 'LiteLLM policy rejects unisolated cross-tenant prompt caching, >$50k/day virtual-key budget, >5 retries, or <5s upstream cooldown.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinLitellmRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: LitellmProxyFallbackSpendBudgetInspectResult,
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
    <LitellmProxyFallbackSpendBudgetPolicyInput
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
