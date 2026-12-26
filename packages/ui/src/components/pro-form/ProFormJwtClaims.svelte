<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import JwtClaimsInspectorInput, {
    DEFAULT_JWT_SAMPLE_PRESETS,
    type JwtPresetOption,
    type JwtStructureInspectionResult,
  } from '../JwtClaimsInspectorInput.svelte';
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

  export interface ProFormJwtClaimsProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly JwtPresetOption[] | undefined;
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
      | ((token: string, analysis: JwtStructureInspectionResult) => void)
      | undefined;
  }

  const defaultSample = DEFAULT_JWT_SAMPLE_PRESETS[0]?.token ?? '';

  let {
    name,
    label,
    tooltip,
    value = $bindable(defaultSample),
    presets = DEFAULT_JWT_SAMPLE_PRESETS,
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
  }: ProFormJwtClaimsProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentJwt = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : defaultSample;
    })(),
  );

  function handleJwtChange(
    nextJwt: string,
    analysis: JwtStructureInspectionResult,
  ): void {
    value = nextJwt;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextJwt);
    onchange?.(nextJwt, analysis);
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
  value={currentJwt}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <JwtClaimsInspectorInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentJwt}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'RFC 7519 JWT token'}
      onchange={handleJwtChange}
    />
  {/snippet}
</ProFormFieldShell>
