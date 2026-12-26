<script lang="ts">
  import { untrack } from 'svelte';
  import CspDirectivePolicyInput, {
    DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS,
    type CspDirectivePolicyInspectResult,
    type CspDirectivePolicyPresetOption,
  } from '../CspDirectivePolicyInput.svelte';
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

  export interface ProFormCspDirectivePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CspDirectivePolicyPresetOption[] | undefined;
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
      | ((policy: string, analysis: CspDirectivePolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_CSP = DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS[0]?.policy ?? '';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_CSP),
    presets = DEFAULT_CSP_DIRECTIVE_POLICY_PRESETS,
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
  }: ProFormCspDirectivePolicyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentCsp = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_CSP;
    })(),
  );

  function handleCspChange(
    nextCsp: string,
    analysis: CspDirectivePolicyInspectResult,
  ): void {
    value = nextCsp;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextCsp);
    onchange?.(nextCsp, analysis);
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
  value={currentCsp}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <CspDirectivePolicyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentCsp}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'W3C Content-Security-Policy directive'}
      onchange={handleCspChange}
    />
  {/snippet}
</ProFormFieldShell>
