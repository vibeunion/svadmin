<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PemCertificateChainInput, {
    DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS,
    type PemCertificateChainInspectResult,
    type PemCertificateChainPresetOption,
  } from '../PemCertificateChainInput.svelte';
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

  export interface ProFormPemCertificateChainProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly PemCertificateChainPresetOption[] | undefined;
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
      | ((pem: string, analysis: PemCertificateChainInspectResult) => void)
      | undefined;
  }

  const DEFAULT_PEM = DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS[0]?.pem ?? '';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_PEM),
    presets = DEFAULT_PEM_CERTIFICATE_CHAIN_PRESETS,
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
  }: ProFormPemCertificateChainProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentPem = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_PEM;
    })(),
  );

  function handlePemChange(
    nextPem: string,
    analysis: PemCertificateChainInspectResult,
  ): void {
    value = nextPem;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextPem);
    onchange?.(nextPem, analysis);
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
  value={currentPem}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <PemCertificateChainInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentPem}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'RFC 7468 PEM certificate chain'}
      onchange={handlePemChange}
    />
  {/snippet}
</ProFormFieldShell>
