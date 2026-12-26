<script lang="ts">
  import { untrack } from 'svelte';
  import WebAuthnPasskeyRelyingPartyInput, {
    DEFAULT_WEBAUTHN_PASSKEY_RP_PRESETS,
    type WebAuthnPasskeyRpInspectResult,
    type WebAuthnPasskeyRpPresetOption,
  } from '../WebAuthnPasskeyRelyingPartyInput.svelte';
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

  export interface ProFormWebAuthnPasskeyRelyingPartyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly WebAuthnPasskeyRpPresetOption[] | undefined;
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
      | ((nextSpec: string, analysis: WebAuthnPasskeyRpInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'rpId=enterprise.internal; origin=https://id.enterprise.internal; userVerification=required; residentKey=required; attestation=direct';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_WEBAUTHN_PASSKEY_RP_PRESETS,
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
  }: ProFormWebAuthnPasskeyRelyingPartyProps = $props();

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

  function handleSpecChange(
    nextSpec: string,
    analysis: WebAuthnPasskeyRpInspectResult,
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
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {fieldProps}
  value={currentSpec}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <WebAuthnPasskeyRelyingPartyInput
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
