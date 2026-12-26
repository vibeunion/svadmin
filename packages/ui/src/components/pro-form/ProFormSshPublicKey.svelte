<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import SshPublicKeyInput, {
    DEFAULT_SSH_PUBLIC_KEY_PRESETS,
    type SshPublicKeyInspectionResult,
    type SshPublicKeyPresetOption,
  } from '../SshPublicKeyInput.svelte';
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

  export interface ProFormSshPublicKeyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly SshPublicKeyPresetOption[] | undefined;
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
      | ((publicKey: string, analysis: SshPublicKeyInspectionResult) => void)
      | undefined;
  }

  const DEFAULT_KEY =
    'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIG5vcnRoLXN0YXItZGVwbG95LWtleS1zcGVjaW1lbi0wMQ== deploy@prod-cluster';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_KEY),
    presets = DEFAULT_SSH_PUBLIC_KEY_PRESETS,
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
  }: ProFormSshPublicKeyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentKey = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_KEY;
    })(),
  );

  function handleKeyChange(
    nextKey: string,
    analysis: SshPublicKeyInspectionResult,
  ): void {
    value = nextKey;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextKey);
    onchange?.(nextKey, analysis);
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
  value={currentKey}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <SshPublicKeyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentKey}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'OpenSSH public key'}
      onchange={handleKeyChange}
    />
  {/snippet}
</ProFormFieldShell>
