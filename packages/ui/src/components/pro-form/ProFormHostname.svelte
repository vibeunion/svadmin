<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import HostnameInput, {
    DEFAULT_HOSTNAME_PRESETS,
    type HostnamePresetOption,
    type HostnameValidationResult,
  } from '../HostnameInput.svelte';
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

  export interface ProFormHostnameProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly HostnamePresetOption[] | undefined;
    allowWildcard?: boolean | undefined;
    allowSingleLabel?: boolean | undefined;
    allowUnderscoreLabels?: boolean | undefined;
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
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((hostname: string, analysis: HostnameValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('api.gateway.example.com'),
    presets = DEFAULT_HOSTNAME_PRESETS,
    allowWildcard = true,
    allowSingleLabel = true,
    allowUnderscoreLabels = false,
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
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormHostnameProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentHost = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'api.gateway.example.com';
    })(),
  );

  function handleHostChange(
    nextHost: string,
    analysis: HostnameValidationResult,
  ): void {
    value = nextHost;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextHost);
    onchange?.(nextHost, analysis);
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
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentHost}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <HostnameInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentHost}
      {presets}
      {allowWildcard}
      {allowSingleLabel}
      {allowUnderscoreLabels}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'RFC 1123 DNS hostname'}
      onchange={handleHostChange}
    />
  {/snippet}
</ProFormFieldShell>
