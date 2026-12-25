<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import EndpointInput, {
    DEFAULT_ENDPOINT_PRESETS,
    type EndpointPresetOption,
    type EndpointValidationResult,
  } from '../EndpointInput.svelte';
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

  export interface ProFormEndpointProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    placeholder?: string | undefined;
    requireTls?: boolean | undefined;
    disallowPrivateHosts?: boolean | undefined;
    presets?: readonly EndpointPresetOption[] | undefined;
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
    onchange?: ((url: string, validation: EndpointValidationResult) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('https://hooks.enterprise.example/v1/events'),
    placeholder,
    requireTls = false,
    disallowPrivateHosts = true,
    presets = DEFAULT_ENDPOINT_PRESETS,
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
  }: ProFormEndpointProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentUrl = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'https://hooks.enterprise.example/v1/events';
    })(),
  );

  function handleUrlChange(nextUrl: string, validation: EndpointValidationResult): void {
    value = nextUrl;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextUrl);
    onchange?.(nextUrl, validation);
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
  wrapperCol={wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentUrl}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <EndpointInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentUrl}
      {...(placeholder !== undefined ? { placeholder } : {})}
      {requireTls}
      {disallowPrivateHosts}
      {presets}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Upstream or webhook endpoint URL'}
      onchange={handleUrlChange}
    />
  {/snippet}
</ProFormFieldShell>
