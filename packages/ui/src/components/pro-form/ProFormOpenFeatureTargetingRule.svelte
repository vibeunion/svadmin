<script lang="ts">
  import { untrack } from 'svelte';
  import OpenFeatureTargetingRuleInput, {
    DEFAULT_OPENFEATURE_TARGETING_RULE_PRESETS,
    type OpenFeatureTargetingInspectResult,
    type OpenFeatureTargetingPresetOption,
  } from '../OpenFeatureTargetingRuleInput.svelte';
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

  export interface ProFormOpenFeatureTargetingRuleProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenFeatureTargetingPresetOption[] | undefined;
    placeholder?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((rule: string, analysis: OpenFeatureTargetingInspectResult) => void)
      | undefined;
  }

  const DEFAULT_RULE =
    'flag=checkout.v3-settlement; contextKey=targetingKey; defaultVariant=control; weights=control:85,treatment:15';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_RULE),
    presets = DEFAULT_OPENFEATURE_TARGETING_RULE_PRESETS,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    fieldProps,
    onchange,
  }: ProFormOpenFeatureTargetingRuleProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentRule = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_RULE;
    })(),
  );

  function handleRuleChange(
    nextRule: string,
    analysis: OpenFeatureTargetingInspectResult,
  ): void {
    value = nextRule;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextRule);
    onchange?.(nextRule, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {fieldProps}
  value={currentRule}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <OpenFeatureTargetingRuleInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentRule}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleRuleChange}
    />
  {/snippet}
</ProFormFieldShell>
