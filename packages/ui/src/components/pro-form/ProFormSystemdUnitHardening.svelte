<script lang="ts">
  import { untrack } from 'svelte';
  import SystemdUnitHardeningInput, {
    DEFAULT_SYSTEMD_UNIT_HARDENING_PRESETS,
    type SystemdUnitHardeningInspectResult,
    type SystemdUnitHardeningPresetOption,
  } from '../SystemdUnitHardeningInput.svelte';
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

  export interface ProFormSystemdUnitHardeningProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly SystemdUnitHardeningPresetOption[] | undefined;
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
      | ((
          directives: string,
          analysis: SystemdUnitHardeningInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_DIRECTIVES =
    'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes; CapabilityBoundingSet=';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_DIRECTIVES),
    presets = DEFAULT_SYSTEMD_UNIT_HARDENING_PRESETS,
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
  }: ProFormSystemdUnitHardeningProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentDirectives = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_DIRECTIVES;
    })(),
  );

  function handleDirectivesChange(
    nextDirectives: string,
    analysis: SystemdUnitHardeningInspectResult,
  ): void {
    value = nextDirectives;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextDirectives);
    onchange?.(nextDirectives, analysis);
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
  value={currentDirectives}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <SystemdUnitHardeningInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentDirectives}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleDirectivesChange}
    />
  {/snippet}
</ProFormFieldShell>
