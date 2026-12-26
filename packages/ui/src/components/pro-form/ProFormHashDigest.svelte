<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import HashDigestInput, {
    DEFAULT_HASH_DIGEST_PRESETS,
    type HashDigestPresetOption,
    type HashDigestValidationResult,
  } from '../HashDigestInput.svelte';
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

  export interface ProFormHashDigestProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly HashDigestPresetOption[] | undefined;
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
      | ((digest: string, validation: HashDigestValidationResult) => void)
      | undefined;
  }

  const DEFAULT_DIGEST =
    'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_DIGEST),
    presets = DEFAULT_HASH_DIGEST_PRESETS,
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
  }: ProFormHashDigestProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentDigest = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_DIGEST;
    })(),
  );

  function handleDigestChange(
    nextDigest: string,
    validation: HashDigestValidationResult,
  ): void {
    value = nextDigest;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextDigest);
    onchange?.(nextDigest, validation);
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
  value={currentDigest}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <HashDigestInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentDigest}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Cryptographic artifact hash digest'}
      onchange={handleDigestChange}
    />
  {/snippet}
</ProFormFieldShell>
