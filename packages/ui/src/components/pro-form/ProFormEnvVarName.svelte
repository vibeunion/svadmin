<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import EnvVarNameInput, {
    DEFAULT_ENV_VAR_NAME_PRESETS,
    type EnvVarNamePresetOption,
    type EnvVarNameValidationResult,
  } from '../EnvVarNameInput.svelte';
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

  export interface ProFormEnvVarNameProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly EnvVarNamePresetOption[] | undefined;
    requireUppercase?: boolean | undefined;
    autoUppercaseOnBlur?: boolean | undefined;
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
      | ((envName: string, analysis: EnvVarNameValidationResult) => void)
      | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('SVADMIN_LOG_LEVEL'),
    presets = DEFAULT_ENV_VAR_NAME_PRESETS,
    requireUppercase = true,
    autoUppercaseOnBlur = true,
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
  }: ProFormEnvVarNameProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentEnv = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'SVADMIN_LOG_LEVEL';
    })(),
  );

  function handleEnvChange(
    nextEnv: string,
    analysis: EnvVarNameValidationResult,
  ): void {
    value = nextEnv;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextEnv);
    onchange?.(nextEnv, analysis);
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
  value={currentEnv}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <EnvVarNameInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentEnv}
      {presets}
      {requireUppercase}
      {autoUppercaseOnBlur}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'POSIX environment variable name'}
      onchange={handleEnvChange}
    />
  {/snippet}
</ProFormFieldShell>
